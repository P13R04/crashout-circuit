/** Ouvre le flux public de Pierre et envoie les réactions sur la même origine. */
import { readSession } from '../client-shared/sessionInfo.js';
import type { RaceIncident, RaceViewState } from '../server/protocol/raceView.js';
import type { EmoteId, EmoteMsg } from '../server/protocol/emotes.js';
import type { Team } from '../server/types.js';
import type { AudienceBonus, AudiencePoll } from '../server/protocol/audience.js';

interface SpectatorEvents {
  frame(packet: { state: RaceViewState; t: number }): void;
  incident(msg: RaceIncident): void;
  emote(msg: EmoteMsg): void;
  status(connected: boolean, message: string): void;
}

export class SpectatorConnection {
  private stream: EventSource | null = null;
  private viewer = '';
  private roomQuery = '';
  private retry = 0;
  private readonly voter: string | null;

  constructor(private readonly events: SpectatorEvents, interactive = true) {
    this.voter = interactive ? ballotIdentity() : null;
    window.addEventListener('pagehide', this.close);
    window.addEventListener('pageshow', event => {
      if (event.persisted && this.roomQuery) this.connect();
    });
  }

  async open(): Promise<void> {
    const info = await readSession();
    const raw = new URLSearchParams(location.search).get('room');
    const room = info.localNetwork ? info.room : raw?.trim().toUpperCase() || info.room;
    if (!info.spectators || room !== info.room) {
      this.events.status(false, 'SÉANCE INDISPONIBLE');
      return;
    }
    this.roomQuery = '?room=' + encodeURIComponent(room);
    this.connect();
  }

  async send(emote: EmoteId, target: Team): Promise<void> {
    if (!this.voter || !this.viewer || this.stream?.readyState !== EventSource.OPEN) return;
    const res = await fetch('/api/spectator/emotes' + this.roomQuery, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ viewer: this.viewer, emote, target }),
    });
    if (!res.ok) throw new Error(String(res.status));
  }

  /** Envoie le choix pour la fenêtre affichée et attend sa confirmation. */
  async vote(poll: AudiencePoll, bonus: AudienceBonus): Promise<void> {
    if (!this.voter || !this.viewer || this.stream?.readyState !== EventSource.OPEN) throw new Error('Hors ligne');
    const res = await fetch('/api/spectator/vote' + this.roomQuery, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ viewer: this.viewer, raceId: poll.raceId, round: poll.round, bonus }),
    });
    if (!res.ok) throw new Error(String(res.status));
  }

  private connect = (): void => {
    this.close();
    const channel = this.voter ? '&voter=' + this.voter : '&view=grand-prix';
    const stream = this.stream = new EventSource('/api/spectator' + this.roomQuery + channel);
    stream.addEventListener('viewer', event => {
      this.viewer = JSON.parse(event.data) as string;
      this.events.status(true, 'EN DIRECT');
    });
    stream.addEventListener('race', event => this.events.frame(JSON.parse(event.data)));
    stream.addEventListener('incident', event => this.events.incident(JSON.parse(event.data)));
    if (this.voter) stream.addEventListener('emote', event => this.events.emote(JSON.parse(event.data)));
    stream.onerror = () => {
      if (this.stream !== stream) return;
      this.viewer = '';
      this.events.status(false, 'RECONNEXION…');
      if (stream.readyState === EventSource.CLOSED) this.retry = window.setTimeout(this.connect, 2000);
    };
  };

  private close = (): void => {
    clearTimeout(this.retry);
    this.viewer = '';
    this.stream?.close();
    this.stream = null;
  };
}

/** Conserve le même bulletin lors d'une reconnexion ou d'un rechargement de l'onglet. */
function ballotIdentity(): string {
  const key = 'crashout-audience-voter';
  const generated = [...crypto.getRandomValues(new Uint8Array(16))]
    .map(byte => byte.toString(16).padStart(2, '0')).join('');
  try {
    const saved = sessionStorage.getItem(key);
    if (saved && /^[a-f0-9]{32}$/.test(saved)) return saved;
    sessionStorage.setItem(key, generated);
  } catch { /* L'identité de la page suffit pour les reconnexions automatiques. */ }
  return generated;
}
