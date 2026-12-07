/** Place une caméra fixe au bord de la piste et alterne les voitures filmées. */
import type { Team, TrackGeometry, Vec2 } from '../../server/types.js';
import type { CameraShot } from '../../client-shared/race3d/cameras.js';
import type { CarPose } from '../../client-shared/raceMap/objects2d.js';
import { clearance } from '../../client-shared/race3d/venue/layout.js';

const SHOT_MS = 4000;
const AIM_HEIGHT = 7;

type RaceCars = Record<Team, CarPose & { speed: number }>;

/** Choisit un point en amont du passage de la voiture, selon son cap et sa vitesse. */
function upcomingIndex(track: TrackGeometry, car: RaceCars[Team], lookAhead: boolean): number {
  const points = track.centerline;
  let index = 0, best = Infinity;
  for (const [i, point] of points.entries()) {
    const distance = Math.hypot(point.x - car.pos.x, point.y - car.pos.y);
    if (distance >= best) continue;
    best = distance;
    index = i;
  }
  if (!lookAhead) return index;
  const next = points[(index + 1) % points.length];
  const dot = (next.x - points[index].x) * Math.cos(car.angle) + (next.y - points[index].y) * Math.sin(car.angle);
  const direction = dot < 0 ? -1 : 1;
  let lead = Math.max(90, Math.min(340, Math.abs(car.speed) * 1.5));
  for (let i = 0; i < points.length && lead > 0; i++) {
    const adjacent = (index + direction + points.length) % points.length;
    lead -= Math.hypot(points[index].x - points[adjacent].x, points[index].y - points[adjacent].y);
    index = adjacent;
  }
  return index;
}

/** Écarte les placements qui empiètent sur une autre portion de chaussée. */
export function roadsidePosition(track: TrackGeometry, car: RaceCars[Team], lookAhead = true): Vec2 {
  const index = upcomingIndex(track, car, lookAhead);
  const middle = track.centerline[index];
  let best = middle, bestGap = -Infinity;
  for (const setback of [95, 155, 220]) {
    for (const edge of [track.outerEdge[index], track.innerEdge[index]]) {
      const dx = edge.x - middle.x, dy = edge.y - middle.y;
      const length = Math.hypot(dx, dy) || 1;
      const point = { x: edge.x + dx / length * setback, y: edge.y + dy / length * setback };
      const gap = clearance(point.x, point.y, track.centerline, track.widths);
      if (gap >= 45) return point;
      if (gap > bestGap) { best = point; bestGap = gap; }
    }
  }
  return best;
}

export class TravellingCamera {
  private position: Vec2 | null = null;
  private team: Team = 'A';
  private elapsed = 0;
  private lastFrame: number | null = null;

  /** Équipe cadrée par le dernier plan. */
  get focusedTeam(): Team { return this.team; }

  /** Prépare un nouveau plan à partir de l'équipe choisie. */
  reset(team: Team = 'A'): void {
    this.position = null;
    this.team = team;
    this.elapsed = 0;
    this.lastFrame = null;
  }

  /** Conserve le pied de caméra et vise exactement la pose interpolée de la voiture. */
  shot(track: TrackGeometry, cars: RaceCars, time: number, racing: boolean, solo: boolean): CameraShot {
    if (racing && this.lastFrame !== null) this.elapsed += Math.min(Math.max(time - this.lastFrame, 0), 100);
    this.lastFrame = time;
    if (solo && this.team === 'B') this.reset('A');
    if (!this.position || this.elapsed >= SHOT_MS) {
      if (this.position && !solo) this.team = this.team === 'A' ? 'B' : 'A';
      this.position = roadsidePosition(track, cars[this.team]);
      this.elapsed = 0;
    }

    const car = cars[this.team];
    const { x, y } = this.position;
    const range = Math.hypot(car.pos.x - x, car.pos.y - y);
    const fov = Math.max(20, Math.min(54, Math.atan2(98, range) * 360 / Math.PI));
    return { eye: [x, 55, y], target: [car.pos.x, AIM_HEIGHT, car.pos.y], fov, far: 3400, top: false };
  }
}
