/**
 * Catalogue des émotes que les spectateurs peuvent adresser aux joueurs, et validation de leurs destinataires.
 * Liens : server/protocol/messages.ts, server/net/spectatorEmotes.ts.
 * Partagé avec les clients : seuls les identifiants circulent sur le réseau, chaque interface choisit son rendu.
 */
import type { SeatId, Team } from './gameState.js';

/** Associe chaque émote autorisée au pictogramme affiché par défaut. */
export const EMOTES = {
  fire: '🔥',
  clap: '👏',
  laugh: '😂',
  wow: '😮',
  skull: '💀',
  heart: '❤️',
  bolt: '⚡',
  flag: '🏁',
} as const;

/** Identifie une émote du catalogue. */
export type EmoteId = keyof typeof EMOTES;

/** Désigne une équipe entière ou un seul poste comme destinataire d'une émote. */
export type EmoteTarget = Team | SeatId;

const TARGETS: readonly EmoteTarget[] = ['A', 'B', 'A-pilot', 'A-copilot', 'B-pilot', 'B-copilot'];

/** Vérifie qu'une valeur reçue du réseau est une émote du catalogue. */
export function isEmoteId(value: unknown): value is EmoteId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(EMOTES, value);
}

/** Vérifie qu'une valeur reçue du réseau désigne une équipe ou un poste existant. */
export function isEmoteTarget(value: unknown): value is EmoteTarget {
  return typeof value === 'string' && (TARGETS as readonly string[]).includes(value);
}

/** Réaction validée et horodatée par le serveur. */
export interface EmoteMsg { type: 'Emote'; t: number; emote: EmoteId; target: EmoteTarget }
