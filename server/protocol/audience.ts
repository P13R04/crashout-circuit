/** Options de participation du public et état diffusé à l'interface de vote. */
export const AUDIENCE_BONUSES = {
  boost: { label: 'Boost du public', detail: 'Une charge à activer par chaque copilote.' },
  challenge: { label: 'Défi de pilotage', detail: 'Un boost pour chaque voiture qui termine le secteur sans choc.' },
  blur: { label: 'Brouillage', detail: 'Chaque pilote est brouillé une seconde au même repère.' },
  ambience: { label: 'Ambiance', detail: 'Le thème visuel change pour toute la course.' },
} as const;

export type AudienceBonus = keyof typeof AUDIENCE_BONUSES;

export interface AudiencePoll {
  raceId: string;
  round: number;
  closesAt: number;
  paused: boolean;
  options: AudienceBonus[];
  counts: Record<AudienceBonus, number>;
  result: { bonus: AudienceBonus | null; round: number } | null;
}

/** Vérifie une option reçue dans un bulletin. */
export function isAudienceBonus(value: unknown): value is AudienceBonus {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(AUDIENCE_BONUSES, value);
}

export interface AudienceCarEffects {
  boostExpiries: number[];
  challenges: number;
  challenge: 'clean' | 'hit' | null;
  blurPending: number;
  blurUntil: number;
}

export const AUDIENCE_SECTOR = { start: 1, finish: 2 } as const;
