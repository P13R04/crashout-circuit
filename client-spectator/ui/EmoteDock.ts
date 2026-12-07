/**
 * Fil spectateur pour les réactions et événements de course, avec émotes ciblées.
 * Liens : server/protocol/emotes.ts, server/types.ts, client-spectator/spectatorState.ts.
 */
import { EMOTES, type EmoteId, type EmoteMsg } from '../../server/protocol/emotes.js';
import type { RaceIncident, RaceViewState } from '../../server/protocol/raceView.js';
import type { Team } from '../../server/types.js';
import { EmoteDockWindow } from './EmoteDockWindow.js';

const TEAMS = ['A', 'B'] as const;
const TARGET_NAMES: Record<Team, string> = { A: 'Voiture Cyan', B: 'Voiture Rose' };
const MAX_FEED_ITEMS = 40;
const TEAM_NAMES: Record<Team, string> = { A: 'Cyan', B: 'Rose' };
const INCIDENT_LOGS: Record<RaceIncident['kind'], string> = {
  wall: 'Choc contre un mur', fall: 'Sortie de piste', electric: 'Choc électrique', stone: 'Impact du lance-pierre',
};

const EMOTE_NAMES: Record<EmoteId, string> = {
  fire: 'Feu',
  clap: 'Bravo',
  laugh: 'Rire',
  wow: 'Waouh',
  skull: 'Aïe',
  heart: 'Cœur',
  bolt: 'Éclair',
  flag: 'Drapeau',
};

/** Gère le choix de cible, l'envoi limité des émotes et le fil des réactions reçues. */
export class EmoteDock {
  private readonly dock = document.getElementById('emote-dock')!;
  private readonly targetsEl = document.getElementById('emote-targets')!;
  private readonly gridEl = document.getElementById('emote-grid')!;
  private readonly feedEl = document.getElementById('emote-feed')!;
  private readonly statusEl = document.getElementById('emote-cooldown')!;
  private readonly targetButtons = new Map<Team, HTMLButtonElement>();
  private readonly emoteButtons: HTMLButtonElement[] = [];
  private previous: { state: RaceViewState; t: number } | null = null;

  private currentTarget: Team = 'A';
  private connected = false;
  private refusedUntil = 0;
  private tokens = 3;
  private updatedAt = performance.now();

  constructor(private readonly onSend: (emote: EmoteId, target: Team) => void) {
    new EmoteDockWindow(this.dock, () => { this.feedEl.scrollTop = this.feedEl.scrollHeight; });

    for (const team of TEAMS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'target-chip';
      btn.dataset.team = team;
      btn.textContent = TARGET_NAMES[team];
      btn.addEventListener('click', () => this.setTarget(team));
      this.targetsEl.append(btn);
      this.targetButtons.set(team, btn);
    }

    for (const [id, symbol] of Object.entries(EMOTES) as [EmoteId, string][]) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'emote-btn';
      btn.textContent = symbol;
      btn.title = EMOTE_NAMES[id];
      btn.setAttribute('aria-label', `Envoyer ${EMOTE_NAMES[id]}`);
      btn.addEventListener('click', () => this.trySend(id));
      this.gridEl.append(btn);
      this.emoteButtons.push(btn);
    }
    this.setTarget('A');
  }

  /** Change le destinataire affiché des prochaines émotes. */
  setTarget(target: Team): void {
    this.currentTarget = target;
    for (const [key, btn] of this.targetButtons) {
      const active = key === target;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    }
  }

  /** Masque les cibles de l'équipe rose lors d'un essai solo. */
  setSolo(solo: boolean): void {
    this.targetButtons.get('B')!.hidden = solo;
    if (solo && this.currentTarget === 'B') this.setTarget('A');
  }

  showRefusal(): void { this.refusedUntil = performance.now() + 1500; }

  /** Ajoute une réaction diffusée par le serveur. */
  pushFeed(msg: EmoteMsg): void {
    const team = msg.target.startsWith('A') ? 'A' : 'B';
    this.appendRow(EMOTES[msg.emote], TARGET_NAMES[team], team);
  }

  /** Inscrit un incident du direct, quelle que soit la caméra affichée. */
  pushIncident({ kind, team }: RaceIncident): void {
    this.appendRow('💥', `${TEAM_NAMES[team]} · ${INCIDENT_LOGS[kind]}`, team);
  }

  /** Inscrit les tours et changements de phase observés dans les instantanés du direct. */
  recordRace(state: RaceViewState, t: number): void {
    const previous = this.previous;
    this.previous = { state, t };
    if (!previous) return;
    const before = previous.state;
    if (state.phase === 'RACE' && t >= state.sessionStartAt) {
      if (before.phase === 'PAUSED') this.appendRow('▶', 'Reprise de la course');
      else if (before.phase !== 'RACE' || previous.t < before.sessionStartAt) this.appendRow('🚦', 'Départ de la course');
    }
    if (before.phase === 'RACE' && (state.phase === 'RACE' || state.phase === 'RESULT')) {
      for (const team of TEAMS) {
        const lap = state.cars[team].lap;
        if ((state.soloTest && team === 'B') || lap <= before.cars[team].lap) continue;
        this.appendRow('🏁', `${TEAM_NAMES[team]} · Tour ${lap}/${state.params.lapsToWin} terminé`, team);
      }
    }
    if (state.phase === 'PAUSED' && before.phase === 'RACE') this.appendRow('⏸', 'Course en pause');
    if (state.phase === 'RESULT' && before.phase !== 'RESULT') {
      const { winner } = state;
      if (winner === 'A' || winner === 'B') this.appendRow('🏆', `Victoire ${TEAM_NAMES[winner]}`, winner);
      else this.appendRow('🏁', winner === 'draw' ? 'Course terminée · Égalité' : 'Course terminée');
    }
  }

  /** Ajoute une ligne et suit le direct tant que le spectateur est en bas du fil. */
  private appendRow(symbol: string, text: string, team?: Team): void {
    const follow = this.feedEl.scrollHeight - this.feedEl.clientHeight - this.feedEl.scrollTop <= 4;
    const row = document.createElement('div');
    row.className = 'feed-item';
    if (team) row.dataset.team = team;
    const icon = document.createElement('span');
    icon.className = 'feed-emoji';
    icon.textContent = symbol;
    const dest = document.createElement('span');
    dest.className = 'feed-target';
    dest.textContent = text;
    row.append(icon, dest);
    this.feedEl.append(row);
    if (this.feedEl.childElementCount > MAX_FEED_ITEMS) this.feedEl.firstElementChild?.remove();
    if (follow) this.feedEl.scrollTop = this.feedEl.scrollHeight;
  }

  /** Actualise l'état de recharge des boutons selon le réservoir local. */
  tick(connected: boolean, now = performance.now()): void {
    this.connected = connected;
    if (!connected) this.previous = null;
    this.tokens = Math.min(3, this.tokens + (now - this.updatedAt) / 1000);
    this.updatedAt = now;
    const ready = connected && this.tokens >= 1;
    for (const btn of this.emoteButtons) btn.disabled = !ready;
    if (!connected) this.statusEl.textContent = 'Hors ligne';
    else if (now < this.refusedUntil) this.statusEl.textContent = 'Envoi refusé';
    else if (this.tokens < 1) this.statusEl.textContent = 'Recharge…';
    else this.statusEl.textContent = '';
  }

  /** Vérifie la disponibilité locale puis transmet la demande d'émote au serveur. */
  private trySend(emote: EmoteId): void {
    this.tick(this.connected, performance.now());
    if (!this.connected || this.tokens < 1) return;
    this.tokens -= 1;
    this.onSend(emote, this.currentTarget);
    this.tick(this.connected, performance.now());
  }
}
