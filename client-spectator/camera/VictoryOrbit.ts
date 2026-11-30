/** Cadre tout le circuit pour la vue aérienne du résultat. */
import type { TrackGeometry } from '../../server/types.js';
import type { CameraShot } from '../../client-shared/race3d/cameras.js';
import type { MapCamera } from '../../client-shared/raceMap/camera2d.js';
import type { ViewportSize } from './SpectatorCamera.js';

export class VictoryOrbit {
  private readonly center;
  private readonly radius;

  constructor(track: TrackGeometry) {
    const edges = [...track.outerEdge, ...track.innerEdge];
    const xs = edges.map(p => p.x), ys = edges.map(p => p.y);
    this.center = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
    this.radius = Math.max(120, ...edges.map(p => Math.hypot(p.x - this.center.x, p.y - this.center.y)));
  }

  /** Donne une vue plongeante et adapte le recul aux fenêtres étroites. */
  shot(vp: ViewportSize, elapsed: number): CameraShot {
    const angle = this.angle(elapsed);
    const halfFov = Math.atan(Math.tan(27 * Math.PI / 180) * Math.min(vp.w / vp.h, 1));
    const distance = this.radius / Math.sin(halfFov) * 1.12;
    const horizontal = distance * .46;
    const { x, y } = this.center;
    return {
      eye: [x + horizontal * Math.cos(angle), distance * Math.sqrt(1 - .46 ** 2), y + horizontal * Math.sin(angle)],
      target: [x, 0, y],
      fov: 54, far: distance + this.radius + 1000, top: false,
    };
  }

  /** Garde l'orbite lisible en vue de dessus si le moteur 3D est indisponible. */
  map(vp: ViewportSize, elapsed: number): MapCamera {
    return { center: this.center, width: vp.w, height: vp.h, rotation: this.angle(elapsed),
      scale: .86 * Math.min(vp.w, vp.h) / (2 * this.radius) };
  }

  private angle(elapsed: number): number {
    return Math.PI / 4 + elapsed * 2 * Math.PI / 44000;
  }
}
