/** Données publiques utiles au rendu de la course, indépendantes du transport. */
import type { Car, GameParams, GameState, Tangible, Team, Vec2 } from './gameState.js';
import type { AudiencePoll } from './audience.js';

export type RaceCar = Pick<Car, 'pos' | 'angle' | 'speed' | 'lap' | 'hp' | 'disabled' | 'respawnUntil' | 'boostUntil' | 'ghostUntil' | 'invulnUntil' | 'stunUntil'>;
export type RaceViewState = Pick<GameState, 'phase' | 'theme' | 'soloTest' | 'track' | 'trackVersion' | 'pausedAt' | 'winner'
  | 'sessionStartAt' | 'raceDeadline' | 'walls' | 'arcs' | 'boostGates' | 'stones' | 'pickups'> & {
  cars: Record<Team, RaceCar>;
  audiencePoll?: AudiencePoll | null;
  draft?: { anchors: [Vec2, Vec2] | null; strokes: Record<Team, readonly Vec2[] | null> };
  tangibles: Record<number, Pick<Tangible, 'x' | 'y' | 'kind' | 'active' | 'status'>>;
  params: Pick<GameParams, 'logicalWidth' | 'logicalHeight' | 'wallWidthPx' | 'stoneRadiusPx' | 'lapsToWin' | 'hpMax'>;
};

/** Événement horodaté destiné à la réalisation spectateur. */
export type RaceIncident = { t: number; team: Team; kind: 'wall' | 'fall' | 'electric' | 'stone'; x: number; y: number };
