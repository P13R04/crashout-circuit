/**
 * Panneau d'émotes spectateur façon chat Twitch en mode émote seule, avec choix de cible et fil en direct.
 * Liens : server/protocol/emotes.ts, server/types.ts, client-spectator/spectatorState.ts.
 */
import { EMOTES, type EmoteId, type EmoteTarget } from '../../server/protocol/emotes.js';
import type { EmoteMsg } from '../../server/protocol/emotes.js';

const TARGET_CHIPS: readonly { target: EmoteTarget; label: string; team: 'A' | 'B' }[] = [
  { target: 'A', label: 'Éq. Cyan', team: 'A' },
  { target: 'A-pilot', label: 'Pil. Cyan', team: 'A' },
  { target: 'A-copilot', label: 'Cop. Cyan', team: 'A' },
  { target: 'B', label: 'Éq. Rose', team: 'B' },
  { target: 'B-pilot', label: 'Pil. Rose', team: 'B' },
  { target: 'B-copilot', label: 'Cop. Rose', team: 'B' },
];

const TARGET_NAMES: Record<EmoteTarget, string> = {
  A: 'Équipe Cyan',
  'A-pilot': 'Pilote Cyan',
  'A-copilot': 'Copilote Cyan',
  B: 'Équipe Rose',
  'B-pilot': 'Pilote Rose',
  'B-copilot': 'Copilote Rose',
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
  private readonly toggleBtn = document.getElementById('emote-toggle') as HTMLButtonElement;
  private readonly targetsEl = document.getElementById('emote-targets')!;
  private readonly gridEl = document.getElementById('emote-grid')!;
  private readonly feedEl = document.getElementById('emote-feed')!;
  private readonly statusEl = document.getElementById('emote-cooldown')!;
  private readonly targetButtons = new Map<EmoteTarget, HTMLButtonElement>();
  private readonly emoteButtons: HTMLButtonElement[] = [];

  private currentTarget: EmoteTarget = 'A';
  private connected = false;
  private refusedUntil = 0;
  private tokens = 3;
  private updatedAt = performance.now();

  constructor(private readonly onSend: (emote: EmoteId, target: EmoteTarget) => void) {
    if (matchMedia('(max-width: 820px)').matches) {
      this.dock.classList.add('collapsed');
      this.toggleBtn.setAttribute('aria-expanded', 'false');
    }
    this.toggleBtn.addEventListener('click', () => {
      const collapsed = this.dock.classList.toggle('collapsed');
      this.toggleBtn.setAttribute('aria-expanded', String(!collapsed));
    });

    for (const chip of TARGET_CHIPS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'target-chip';
      btn.dataset.team = chip.team;
      btn.textContent = chip.label;
      btn.addEventListener('click', () => this.setTarget(chip.target));
      this.targetsEl.append(btn);
      this.targetButtons.set(chip.target, btn);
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
  setTarget(target: EmoteTarget): void {
    this.currentTarget = target;
    for (const [key, btn] of this.targetButtons) {
      const active = key === target;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    }
  }

  /** Masque les cibles de l'équipe rose lors d'un essai solo. */
  setSolo(solo: boolean): void {
    for (const [target, button] of this.targetButtons) button.hidden = solo && target.startsWith('B');
    if (solo && this.currentTarget.startsWith('B')) this.setTarget('A');
  }

  showRefusal(): void { this.refusedUntil = performance.now() + 1500; }

  /** Ajoute une émote diffusée par le serveur dans le fil de chat émote seule. */
  pushFeed(msg: EmoteMsg): void {
    const row = document.createElement('div');
    row.className = 'feed-item';
    row.dataset.team = msg.target.startsWith('A') ? 'A' : 'B';
    const icon = document.createElement('span');
    icon.className = 'feed-emoji';
    icon.textContent = EMOTES[msg.emote];
    const dest = document.createElement('span');
    dest.className = 'feed-target';
    dest.textContent = `→ ${TARGET_NAMES[msg.target]}`;
    row.append(icon, dest);
    this.feedEl.append(row);
    while (this.feedEl.childElementCount > 10) this.feedEl.firstElementChild?.remove();
    this.feedEl.scrollTop = this.feedEl.scrollHeight;
  }

  /** Actualise l'état de recharge des boutons selon le réservoir local. */
  tick(connected: boolean, now = performance.now()): void {
    this.connected = connected;
    this.tokens = Math.min(3, this.tokens + (now - this.updatedAt) / 1000);
    this.updatedAt = now;
    const ready = connected && this.tokens >= 1;
    for (const btn of this.emoteButtons) btn.disabled = !ready;
    if (!connected) this.statusEl.textContent = 'Hors ligne';
    else if (now < this.refusedUntil) this.statusEl.textContent = 'Envoi refusé';
    else if (this.tokens < 1) this.statusEl.textContent = 'Recharge…';
    else this.statusEl.textContent = `${Math.floor(this.tokens)}/3 prêtes`;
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
