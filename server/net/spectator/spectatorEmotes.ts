/**
 * Valide et limite les émotes des spectateurs avant leur diffusion : catalogue fermé, destinataire existant,
 * cadence par spectateur et plafond commun pour ne pas saturer la table.
 * Liens : server/protocol/emotes.ts, server/net/GameServer.ts.
 */
import { isEmoteId, isEmoteTarget } from '../../protocol/emotes.js';
import type { EmoteMsg } from '../../protocol/emotes.js';

/** Réglages des deux réservoirs : rafale permise et délai de recharge d'une émote. */
export interface EmoteLimits {
  perSpectatorBurst: number;
  perSpectatorRefillMs: number;
  globalBurst: number;
  globalRefillMs: number;
}

/** Une rafale de 3 émotes par spectateur, puis une par seconde ; 12 par seconde au plus pour toute la salle. */
export const DEFAULT_EMOTE_LIMITS: EmoteLimits = {
  perSpectatorBurst: 3,
  perSpectatorRefillMs: 1000,
  globalBurst: 12,
  globalRefillMs: 1000 / 12,
};

/** Réservoir de jetons qui se recharge avec le temps. */
class TokenBucket {
  private tokens: number;
  private updatedAt: number;

  /** Démarre plein pour permettre une première rafale. */
  constructor(private readonly capacity: number, private readonly refillMs: number, now: number) {
    this.tokens = capacity;
    this.updatedAt = now;
  }

  /** Indique si un jeton est disponible, après recharge, sans le consommer. */
  available(now: number): boolean {
    this.tokens = Math.min(this.capacity, this.tokens + (now - this.updatedAt) / this.refillMs);
    this.updatedAt = now;
    return this.tokens >= 1;
  }

  /** Consomme un jeton déjà vérifié par available(). */
  take(): void {
    this.tokens -= 1;
  }
}

/** Filtre les demandes d'émotes et produit le message à diffuser lorsqu'elles sont acceptées. */
export class SpectatorEmotes {
  private readonly perSpectator = new Map<string, TokenBucket>();
  private readonly global: TokenBucket;

  /** Prépare le plafond commun ; les réservoirs individuels naissent au premier envoi. */
  constructor(private readonly limits: EmoteLimits = DEFAULT_EMOTE_LIMITS, now = Date.now()) {
    this.global = new TokenBucket(limits.globalBurst, limits.globalRefillMs, now);
  }

  /** Renvoie l'émote à diffuser, ou null si la demande est invalide ou trop rapprochée. */
  accept(spectator: string, msg: { emote?: unknown; target?: unknown }, now: number): EmoteMsg | null {
    if (!isEmoteId(msg.emote) || !isEmoteTarget(msg.target)) return null;
    const own = this.bucketOf(spectator, now);
    if (!own.available(now) || !this.global.available(now)) return null;
    own.take();
    this.global.take();
    return { type: 'Emote', t: now, emote: msg.emote, target: msg.target };
  }

  /** Oublie le réservoir d'un spectateur déconnecté. */
  forget(spectator: string): void {
    this.perSpectator.delete(spectator);
  }

  /** Retrouve ou crée le réservoir individuel du spectateur. */
  private bucketOf(spectator: string, now: number): TokenBucket {
    let bucket = this.perSpectator.get(spectator);
    if (!bucket) {
      bucket = new TokenBucket(this.limits.perSpectatorBurst, this.limits.perSpectatorRefillMs, now);
      this.perSpectator.set(spectator, bucket);
    }
    return bucket;
  }
}
