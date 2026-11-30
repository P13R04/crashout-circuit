/** Applique à chaque voiture la même règle pour les événements votés par le public. */
import { config } from '../../config.js';
import { AUDIENCE_SECTOR, type AudienceBonus } from '../../protocol/audience.js';
import { THEMES } from '../../protocol/theme.js';
import type { Car } from '../../types.js';
import type { GameRules } from '../GameRules.js';

/** Distribue l'événement sans utiliser la position, le rang ou les PV des équipes. */
export function applyAudienceBonus(rules: GameRules, bonus: AudienceBonus): void {
  const state = rules.state;
  if (bonus === 'ambience') {
    const current = THEMES.findIndex(theme => theme.id === state.theme);
    state.theme = THEMES[(current + 1) % THEMES.length].id;
    return;
  }
  for (const car of Object.values(state.cars)) {
    if (state.soloTest && car.team === 'B') continue;
    const effect = car.audience ??= { boostExpiries: [], challenges: 0, challenge: null, blurPending: 0, blurUntil: 0 };
    const checkpoints = state.track?.checkpoints.length ?? 0;
    if (bonus === 'boost' && checkpoints) effect.boostExpiries.push(progress(car, checkpoints) + checkpoints);
    if (bonus === 'challenge') effect.challenges++;
    if (bonus === 'blur') effect.blurPending++;
  }
}

/** Active une charge depuis POWER lorsque la voiture est prête à l'utiliser. */
export function activateAudienceBoost(rules: GameRules, car: Car, now: number): boolean {
  const charges = car.audience?.boostExpiries;
  if (!charges?.length || car.disabled || car.respawnUntil > now || car.boostUntil > now) return false;
  charges.shift();
  boost(rules, car, now);
  return true;
}

/** Déclenche les événements de passage et expire les charges après un tour de progression. */
export function crossAudienceCheckpoint(rules: GameRules, car: Car, checkpoint: number, now: number): void {
  const effect = car.audience;
  if (!effect) return;
  const position = progress(car, rules.state.track!.checkpoints.length);
  effect.boostExpiries = effect.boostExpiries.filter(expiry => expiry > position);
  if (checkpoint === AUDIENCE_SECTOR.start && effect.blurPending > 0) {
    effect.blurPending--;
    effect.blurUntil = now + 1000;
  }
  if (checkpoint === AUDIENCE_SECTOR.start && effect.challenges > 0) {
    effect.challenges--;
    effect.challenge = 'clean';
  }
  if (checkpoint === AUDIENCE_SECTOR.finish && effect.challenge) {
    if (effect.challenge === 'clean') boost(rules, car, now);
    effect.challenge = null;
  }
}

/** Numérote les passages validés en tenant compte de la ligne qui incrémente le tour. */
function progress(car: Car, checkpoints: number): number {
  return car.lap * checkpoints + (car.checkpointIndex + checkpoints - 1) % checkpoints;
}

/** Invalide le secteur en cours lorsqu'une voiture subit un choc ou une chute. */
export function interruptAudienceChallenge(car: Car): void {
  if (car.audience?.challenge) car.audience.challenge = 'hit';
}

/** Utilise le même effet d'accélération que les portails de la course. */
function boost(rules: GameRules, car: Car, now: number): void {
  car.boostK = car.boostUntil > now ? Math.max(car.boostK, 0.6) : 0.6;
  car.boostUntil = Math.max(car.boostUntil, now + config.boostDurationS * 1000);
  rules.host.feedback('boostHit', car.pos.x, car.pos.y, car.team);
}
