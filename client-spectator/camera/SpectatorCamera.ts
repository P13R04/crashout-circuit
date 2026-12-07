/** Cadrage et sélection des voitures dans le plan 2D. */
import type { Team, Vec2 } from '../../server/types.js';
import { LOGICAL_W, LOGICAL_H } from '../../server/layout.js';
import { toWorld, type MapCamera } from '../../client-shared/raceMap/camera2d.js';
import type { CarPose } from '../../client-shared/raceMap/objects2d.js';

export interface ViewportSize { w: number; h: number }
const center = { x: LOGICAL_W / 2, y: LOGICAL_H / 2 };

export class SpectatorCamera {
  hoverTeam: Team | null = null;
  private center = { ...center };
  private zoom = 1;

  /** Adapte le plan à la fenêtre et conserve le cadrage choisi. */
  transform(vp: ViewportSize): MapCamera {
    const scale = Math.min(vp.w / LOGICAL_W, vp.h / LOGICAL_H);
    return {
      center: this.center, width: vp.w, height: vp.h,
      scale: scale * this.zoom, rotation: 0,
    };
  }

  pan(dx: number, dy: number, vp: ViewportSize): void {
    const { scale } = this.transform(vp);
    this.moveCenter(this.center.x - dx / scale, this.center.y - dy / scale);
  }

  /** Conserve le point sous la souris ou le pincement pendant le zoom. */
  zoomAt(factor: number, x: number, y: number, vp: ViewportSize): void {
    const world = this.screenToWorld(x, y, vp);
    this.zoom = Math.max(.55, Math.min(5, this.zoom * factor));
    const { scale } = this.transform(vp);
    this.moveCenter(world.x - (x - vp.w / 2) / scale, world.y - (y - vp.h / 2) / scale);
  }

  private moveCenter(x: number, y: number): void {
    this.center = { x: Math.max(-350, Math.min(LOGICAL_W + 350, x)), y: Math.max(-250, Math.min(LOGICAL_H + 250, y)) };
  }

  screenToWorld(x: number, y: number, vp: ViewportSize): Vec2 {
    return toWorld(this.transform(vp), { x, y });
  }

  /** Cherche la voiture visible la plus proche du point touché. */
  hitTestCar(world: Vec2, cars: Record<Team, CarPose>, solo: boolean): Team | null {
    let best: Team | null = null;
    let distance = 48;
    for (const team of solo ? ['A'] as const : ['A', 'B'] as const) {
      const next = Math.hypot(world.x - cars[team].pos.x, world.y - cars[team].pos.y);
      if (next >= distance) continue;
      best = team;
      distance = next;
    }
    return best;
  }
}
