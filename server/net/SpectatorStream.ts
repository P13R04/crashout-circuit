/** Diffuse l’état réduit en SSE aux spectateurs connectés, avec cache de géométrie par connexion. */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';
import { isEmoteId, isEmoteTarget, type EmoteMsg } from '../protocol/emotes.js';
import { SpectatorEmotes } from './spectator/spectatorEmotes.js';
import { readJson, sameOrigin } from './spectatorSwitch.js';
import type { GameState } from '../types.js';
import { config } from '../config.js';
import { spectatorState } from './spectatorState.js';

type Listener = { id: string; res: ServerResponse; trackVersion: number; phase: GameState['phase'] | null };

export class SpectatorStream {
  private readonly listeners = new Set<Listener>();
  private readonly emotes = new SpectatorEmotes();
  enabled: boolean;

  constructor(enabled: boolean, private readonly state: () => GameState, private readonly room: () => string) {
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
    for (const { id, res } of this.listeners) {
      this.emotes.forget(id);
      res.end();
    }
    this.listeners.clear();
  }

  connect(req: IncomingMessage, res: ServerResponse, room: string | null): void {
    if (!this.enabled || room !== this.room()) { res.writeHead(404).end(); return; }
    if (req.method !== 'GET') { res.writeHead(405, { Allow: 'GET' }).end(); return; }
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no', Connection: 'keep-alive',
    });
    res.flushHeaders();
    res.write('retry: 1500\n\n');
    const listener: Listener = { id: randomUUID(), res, trackVersion: -1, phase: null };
    this.listeners.add(listener);
    res.write('event: viewer\ndata: ' + JSON.stringify(listener.id) + '\n\n');
    res.once('close', () => {
      this.listeners.delete(listener);
      this.emotes.forget(listener.id);
    });
    this.tick(listener);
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
    if (!sender || !body) { res.writeHead(403).end(); return; }
    if (!isEmoteId(body.emote) || !isEmoteTarget(body.target)
      || (this.state().soloTest && body.target.startsWith('B'))) { res.writeHead(400).end(); return; }
    const msg = this.emotes.accept(sender.id, body, Date.now());
    if (!msg) { res.writeHead(429).end(); return; }
    const event = 'event: emote\ndata: ' + JSON.stringify(msg) + '\n\n';
    for (const { res: stream } of this.listeners) {
      if (!stream.writableNeedDrain && !stream.destroyed) stream.write(event);
    }
    deliver(msg);
    res.writeHead(204).end();
  }

  private tick = (joining?: Listener): void => {
    if (!this.listeners.size) return;
    const state = this.state(), t = Date.now();
    let full = '', delta = '';
    for (const listener of joining ? [joining] : this.listeners) {
      const { res } = listener;
      if (res.writableNeedDrain || res.destroyed) continue;
      if (listener.phase !== state.phase) {
        res.write('event: phase\ndata: ' + JSON.stringify({ phase: state.phase }) + '\n\n');
        if (state.phase === 'RESULT') res.write('event: result\ndata: ' + JSON.stringify({ winner: state.winner }) + '\n\n');
      }
      const complete = listener.trackVersion !== state.trackVersion;
      const event = complete ? full ||= this.encode(t, state, true) : delta ||= this.encode(t, state, false);
      res.write(event);
      listener.trackVersion = state.trackVersion;
      listener.phase = state.phase;
    }
  };

  private encode(t: number, state: GameState, track: boolean): string {
    return 'event: race\ndata: ' + JSON.stringify({ t, state: spectatorState(state, track) }) + '\n\n';
  }
}
