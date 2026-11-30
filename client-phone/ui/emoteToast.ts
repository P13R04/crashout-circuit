/**
 * Affiche brièvement les émotes des spectateurs adressées au joueur connecté sur téléphone.
 * Liens : server/protocol/emotes.ts, client-shared/seatLabels.ts, client-phone/main.ts.
 */
import { EMOTES } from '../../server/protocol/emotes.js';
import { playerTeam } from '../../client-shared/seatLabels.js';
import type { EmoteMsg } from '../../server/protocol/emotes.js';
import type { SeatId } from '../../server/types.js';

/** Indique si l'émote concerne le poste connecté ou toute la salle avant choix. */
function isRelevant(msg: EmoteMsg, seat: SeatId | null): boolean {
  if (!seat) return false;
  return msg.target === seat || msg.target === playerTeam(seat);
}

/** Gère une pile légère de notifications visuelles non bloquantes en haut de l'écran téléphone. */
export class EmoteToastFeed {
  readonly root = document.createElement('div');

  constructor() {
    this.root.className = 'emote-feed';
    this.root.setAttribute('aria-live', 'polite');
  }

  /** Affiche une émote reçue du serveur lorsqu'elle concerne ce téléphone. */
  push(msg: EmoteMsg, seat: SeatId | null): void {
    if (!isRelevant(msg, seat)) return;
    const item = document.createElement('span');
    item.className = 'emote-pill';
    item.dataset.team = msg.target.startsWith('A') ? 'A' : 'B';
    item.textContent = EMOTES[msg.emote];
    this.root.append(item);
    while (this.root.childElementCount > 6) this.root.firstElementChild?.remove();
    window.setTimeout(() => item.remove(), 2200);
  }
}
