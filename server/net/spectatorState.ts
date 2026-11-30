/** Limite la diffusion publique aux données de course nécessaires au rendu. */
import type { Car, GameState, Vec2 } from '../types.js';
import type { RaceCar, RaceViewState } from '../protocol/raceView.js';

function carView(car: Car): RaceCar {
  const { pos, angle, speed, lap, hp, disabled, respawnUntil, boostUntil, ghostUntil, invulnUntil, stunUntil } = car;
  return { pos, angle, speed, lap, hp, disabled, respawnUntil, boostUntil, ghostUntil, invulnUntil, stunUntil };
}

/** Allège les tracés publics tout en conservant leurs extrémités. */
function previewStroke(points: readonly Vec2[] | null): readonly Vec2[] | null {
  const maxPoints = 160;
  if (!points || points.length <= maxPoints) return points;
  return Array.from({ length: maxPoints }, (_, index) => points[Math.round(index * (points.length - 1) / (maxPoints - 1))]);
}

export function spectatorState(state: GameState, track: boolean, draft?: RaceViewState['draft']): RaceViewState {
  const { phase, theme, soloTest, trackVersion, pausedAt, winner, sessionStartAt, raceDeadline,
    walls, arcs, boostGates, stones, pickups, params } = state;
  const { logicalWidth, logicalHeight, wallWidthPx, stoneRadiusPx, lapsToWin, hpMax } = params;
  const tangibles: RaceViewState['tangibles'] = {};
  for (const [id, item] of Object.entries(state.tangibles)) {
    const { x, y, kind, active, status } = item;
    if (kind === 'pylon' && status === 'placed') tangibles[Number(id)] = { x, y, kind, active, status };
  }
  return { phase, theme, soloTest, trackVersion, pausedAt, winner, sessionStartAt, raceDeadline,
    draft: draft && { anchors: draft.anchors, strokes: { A: previewStroke(draft.strokes.A), B: previewStroke(draft.strokes.B) } },
    track: track ? state.track : null, walls, arcs, boostGates, stones, pickups, tangibles,
    cars: { A: carView(state.cars.A), B: carView(state.cars.B) },
    params: { logicalWidth, logicalHeight, wallWidthPx, stoneRadiusPx, lapsToWin, hpMax } };
}
