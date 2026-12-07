/** Diffuse l’état réduit en SSE aux spectateurs connectés, avec cache de géométrie par connexion. */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';
import { isEmoteId, isEmoteTarget, type EmoteMsg } from '../protocol/emotes.js';
import { SpectatorEmotes } from './spectator/spectatorEmotes.js';
import { AudienceBallot } from './spectator/AudienceBallot.js';
import { isAudienceBonus, type AudienceBonus, type AudiencePoll } from '../protocol/audience.js';
import { readJson, sameOrigin } from './spectatorSwitch.js';
import type { RaceIncident, RaceViewState } from '../protocol/raceView.js';
import type { GameState, FeedbackMsg } from '../types.js';
import { config } from '../config.js';
import { spectatorState } from './spectatorState.js';

const INCIDENTS = new Map<string, RaceIncident['kind']>([
  ['wallHit', 'wall'], ['fall', 'fall'], ['electricHit', 'electric'], ['stoneHit', 'stone'],
]);

type Listener = { id: string; voter: string; interactive: boolean; res: ServerResponse;
  trackVersion: number; phase: GameState['phase'] | null };

export class SpectatorStream {
  private readonly listeners = new Set<Listener>();
  private readonly emotes = new SpectatorEmotes();
  private readonly ballot = new AudienceBallot();
  enabled: boolean;

  constructor(enabled: boolean, private readonly state: () => GameState, private readonly room: () => string,
    private readonly draft: () => RaceViewState['draft'] = () => undefined,
    private readonly applyBonus: (bonus: AudienceBonus) => void = () => {}) {
    this.enabled = enabled;
    setInterval(this.tick, 1000 / Math.max(1, Math.min(30, config.spectatorHz))).unref();
    setInterval(() => {
      for (const { res } of this.listeners) if (!res.writableNeedDrain) res.write(': connexion\n\n');
    }, 15000).unref();
  }

  /** Nombre de spectateurs actuellement connectés. */
  get count(): number { return this.listeners.size; }

  /** Ouvre ou ferme les flux de course ; fermer déconnecte aussitôt les spectateurs présents. */
  setEnabled(on: boolean): void {
    this.enabled = on;
    if (on) return;
    this.ballot.clear();
    for (const { id, res } of this.listeners) {
      this.emotes.forget(id);
      res.end();
    }
    this.listeners.clear();
  }

  connect(req: IncomingMessage, res: ServerResponse, room: string | null, voter: string | null = null, interactive = true): void {
    if (!this.enabled || room !== this.room()) { res.writeHead(404).end(); return; }
    if (req.method !== 'GET') { res.writeHead(405, { Allow: 'GET' }).end(); return; }
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no', Connection: 'keep-alive',
    });
    res.flushHeaders();
    res.write('retry: 1500\n\n');
    const id = randomUUID();
    const ballotId = voter && /^[a-f0-9]{32}$/.test(voter) ? voter : id;
    const listener: Listener = { id, voter: ballotId, interactive, res, trackVersion: -1, phase: null };
    this.listeners.add(listener);
    res.write('event: viewer\ndata: ' + JSON.stringify(listener.id) + '\n\n');
    res.once('close', () => {
      this.listeners.delete(listener);
      this.emotes.forget(listener.id);
    });
    this.tick(listener);
  }

  /** Accepte un bulletin uniquement pour le tour ouvert et une connexion publique active. */
  async vote(req: IncomingMessage, res: ServerResponse, room: string | null): Promise<void> {
    if (!this.enabled || room !== this.room()) { res.writeHead(404).end(); return; }
    if (req.method !== 'POST') { res.writeHead(405, { Allow: 'POST' }).end(); return; }
    if (!sameOrigin(req) || !(req.headers['content-type'] ?? '').startsWith('application/json')) {
      res.writeHead(400).end();
      return;
    }
    const body = await readJson(req) as { viewer?: unknown; raceId?: unknown; round?: unknown; bonus?: unknown } | null;
    if (!this.enabled || room !== this.room()) { res.writeHead(404).end(); return; }
    if (!body || !isAudienceBonus(body.bonus)) { res.writeHead(400).end(); return; }
    const listener = [...this.listeners].find(candidate => candidate.id === body.viewer);
    if (!listener?.interactive) { res.writeHead(403).end(); return; }
    const poll = this.ballot.sync(this.state(), Date.now(), this.applyBonus);
    const accepted = poll && this.ballot.vote(listener.voter, poll, body.raceId, body.round, body.bonus);
    res.writeHead(accepted ? 204 : 409).end();
  }

  /** Relaye une réaction d'un spectateur connecté vers le public et les joueurs. */
  async react(req: IncomingMessage, res: ServerResponse, room: string | null, deliver: (msg: EmoteMsg) => void): Promise<void> {
    if (!this.enabled || room !== this.room()) { res.writeHead(404).end(); return; }
    if (req.method !== 'POST') { res.writeHead(405, { Allow: 'POST' }).end(); return; }
    if (!sameOrigin(req) || !(req.headers['content-type'] ?? '').startsWith('application/json')) {
      res.writeHead(400).end();
      return;
    }
    const body = await readJson(req) as { viewer?: unknown; emote?: unknown; target?: unknown } | null;
    if (!this.enabled || room !== this.room()) { res.writeHead(404).end(); return; }
    const sender = [...this.listeners].find(listener => listener.id === body?.viewer);
    if (!sender?.interactive || !body) { res.writeHead(403).end(); return; }
    if (!isEmoteId(body.emote) || !isEmoteTarget(body.target)
      || (this.state().soloTest && body.target.startsWith('B'))) { res.writeHead(400).end(); return; }
    const msg = this.emotes.accept(sender.id, body, Date.now());
    if (!msg) { res.writeHead(429).end(); return; }
    this.broadcastEvent('emote', msg);
    deliver(msg);
    res.writeHead(204).end();
  }

  /** Publie uniquement les incidents de course, dans l'ordre où ils sont détectés. */
  incident(feedback: FeedbackMsg): void {
    const kind = INCIDENTS.get(feedback.kind);
    if (!kind || !this.listeners.size || this.state().phase !== 'RACE') return;
    const { t, x, y, team } = feedback;
    this.broadcastEvent('incident', { t, x, y, team, kind } satisfies RaceIncident);
  }

  private broadcastEvent(name: 'emote' | 'incident', payload: EmoteMsg | RaceIncident): void {
    const event = 'event: ' + name + '\ndata: ' + JSON.stringify(payload) + '\n\n';
    for (const { res, interactive } of this.listeners) {
      if (name === 'emote' && !interactive) continue;
      if (!res.writableNeedDrain && !res.destroyed) res.write(event);
    }
  }

  private tick = (joining?: Listener): void => {
    if (!this.enabled) return;
    const state = this.state(), t = Date.now();
    const audiencePoll = this.ballot.sync(state, t, this.applyBonus);
    if (!this.listeners.size) return;
    const packets = new Map<number, string>();
    for (const listener of joining ? [joining] : this.listeners) {
      const { res } = listener;
      if (res.writableNeedDrain || res.destroyed) continue;
      if (listener.phase !== state.phase) {
        res.write('event: phase\ndata: ' + JSON.stringify({ phase: state.phase }) + '\n\n');
        if (state.phase === 'RESULT') res.write('event: result\ndata: ' + JSON.stringify({ winner: state.winner }) + '\n\n');
      }
      const complete = listener.trackVersion !== state.trackVersion;
      const key = Number(complete) + 2 * Number(listener.interactive);
      let event = packets.get(key);
      if (!event) {
        event = this.encode(t, state, complete, listener.interactive ? audiencePoll : undefined);
        packets.set(key, event);
      }
      res.write(event);
      listener.trackVersion = state.trackVersion;
      listener.phase = state.phase;
    }
  };

  private encode(t: number, state: GameState, track: boolean, audiencePoll?: AudiencePoll | null): string {
    const view = spectatorState(state, track, state.phase === 'MAP' ? this.draft() : undefined);
    return 'event: race\ndata: ' + JSON.stringify({ t, state: { ...view, audiencePoll } }) + '\n\n';
  }
}
