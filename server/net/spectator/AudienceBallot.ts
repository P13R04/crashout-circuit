/** Gère les tours de vote à partir du temps écoulé en course. */
import { randomInt, randomUUID } from 'node:crypto';
import type { GameState } from '../../types.js';
import { isPhoneStation } from '../../tableStations.js';
import type { AudienceBonus, AudiencePoll } from '../../protocol/audience.js';

const PERIOD = 30_000;
const OPTIONS: AudienceBonus[] = ['boost', 'challenge', 'blur', 'ambience'];

export class AudienceBallot {
  private race: GameState['cars']['A'] | null = null;
  private raceId = '';
  private round = -1;
  private result: AudiencePoll['result'] = null;
  private readonly votes = new Map<string, AudienceBonus>();

  /** Oublie les bulletins si la séance spectateur est fermée. */
  clear(): void { this.votes.clear(); }

  /** Clôt le vote une seule fois par échéance et prépare le tour suivant. */
  sync(state: GameState, now: number, apply: (bonus: AudienceBonus) => void): AudiencePoll | null {
    const paused = state.phase === 'PAUSED';
    const raceTime = (paused ? state.pausedAt : now) - state.sessionStartAt;
    if ((!paused && state.phase !== 'RACE') || !state.sessionStartAt || raceTime < 0
      || !state.track || state.tutorial || state.sessionMode !== 'race') return null;
    if (this.race !== state.cars.A) {
      this.race = state.cars.A;
      this.raceId = randomUUID();
      this.round = -1;
      this.result = null;
      this.clear();
    }
    const options = OPTIONS.filter(bonus => this.available(bonus, state));
    const round = Math.floor(raceTime / PERIOD);
    if (!paused && round !== this.round) {
      if (this.round >= 0) this.close(options, apply);
      this.round = round;
    }
    if (this.round < 0) return null;
    return { raceId: this.raceId, round: this.round, paused, options, counts: this.counts(), result: this.result,
      closesAt: state.sessionStartAt + (this.round + 1) * PERIOD };
  }

  /** Enregistre un seul choix par spectateur et par fenêtre. */
  vote(voter: string, poll: AudiencePoll, raceId: unknown, round: unknown, bonus: AudienceBonus): boolean {
    if (poll.paused || raceId !== poll.raceId || round !== poll.round || !poll.options.includes(bonus)) return false;
    this.votes.set(voter, bonus);
    return true;
  }

  /** Autorise le brouillage lorsque tous les pilotes ont un écran individuel. */
  private available(bonus: AudienceBonus, state: GameState): boolean {
    if (bonus === 'blur') return isPhoneStation(state, 'A', 'pilot') && (state.soloTest || isPhoneStation(state, 'B', 'pilot'));
    if (bonus === 'challenge') return (state.track?.checkpoints.length ?? 0) >= 3;
    return true;
  }

  /** Compte les bulletins valides pour chaque option. */
  private counts(): AudiencePoll['counts'] {
    const counts = { boost: 0, challenge: 0, blur: 0, ambience: 0 };
    for (const bonus of this.votes.values()) counts[bonus]++;
    return counts;
  }

  /** Tire au sort entre les premiers et passe le tour s'il est vide. */
  private close(options: AudienceBonus[], apply: (bonus: AudienceBonus) => void): void {
    const counts = this.counts();
    const high = Math.max(0, ...options.map(bonus => counts[bonus]));
    const leaders = options.filter(bonus => counts[bonus] === high);
    const bonus = high > 0 ? leaders[randomInt(leaders.length)] : null;
    this.result = { round: this.round, bonus };
    this.clear();
    if (bonus) apply(bonus);
  }
}
