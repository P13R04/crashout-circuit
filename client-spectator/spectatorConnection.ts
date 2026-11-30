/** Ouvre le flux public de Pierre et envoie les réactions sur la même origine. */
import { readSession } from '../client-shared/sessionInfo.js';
import type { RaceViewState } from '../server/protocol/raceView.js';
import type { EmoteId, EmoteMsg, EmoteTarget } from '../server/protocol/emotes.js';

interface SpectatorEvents {
  frame(packet: { state: RaceViewState; t: number }): void;
  emote(msg: EmoteMsg): void;
  status(connected: boolean, message: string): void;
}

export class SpectatorConnection {
  private stream: EventSource | null = null;
  private viewer = '';
  private roomQuery = '';
  private retry = 0;

  constructor(private readonly events: SpectatorEvents) {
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

  async send(emote: EmoteId, target: EmoteTarget): Promise<void> {
    if (!this.viewer || this.stream?.readyState !== EventSource.OPEN) return;
    const res = await fetch('/api/spectator/emotes' + this.roomQuery, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ viewer: this.viewer, emote, target }),
    });
    if (!res.ok) throw new Error(String(res.status));
  }

  private connect = (): void => {
    this.close();
    const stream = this.stream = new EventSource('/api/spectator' + this.roomQuery);
    stream.addEventListener('viewer', event => {
      this.viewer = JSON.parse(event.data) as string;
      this.events.status(true, 'EN DIRECT');
    });
    stream.addEventListener('race', event => this.events.frame(JSON.parse(event.data)));
    stream.addEventListener('emote', event => this.events.emote(JSON.parse(event.data)));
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
