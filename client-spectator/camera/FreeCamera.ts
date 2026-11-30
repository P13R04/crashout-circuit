/** Calcule la pose de la caméra libre dans le repère de la scène 3D. */
import { LOGICAL_H, LOGICAL_W } from '../../server/layout.js';
import type { CameraShot } from '../../client-shared/race3d/cameras.js';

export type FlightDirection = 'forward' | 'back' | 'left' | 'right' | 'up' | 'down';

const PRECISION_FACTOR = .3;

export class FreeCamera {
  private x = LOGICAL_W / 2;
  private z = LOGICAL_H + 220;
  private height = 430;
  private yaw = -Math.PI / 2;
  private pitch = -.55;

  /** Replace la caméra face au circuit. */
  reset(): void {
    this.x = LOGICAL_W / 2;
    this.z = LOGICAL_H + 220;
    this.height = 430;
    this.yaw = -Math.PI / 2;
    this.pitch = -.55;
  }

  /** Oriente le regard en limitant l'inclinaison avant le retournement de la caméra. */
  look(dx: number, dy: number): void {
    this.yaw = (this.yaw + dx * .005) % (2 * Math.PI);
    this.pitch = Math.max(-1.48, Math.min(1.48, this.pitch - dy * .005));
  }

  /** Change l'altitude tout en gardant la caméra au-dessus du sol. */
  lift(amount: number, precise = false): void {
    this.height = Math.max(30, Math.min(1600, this.height + amount * (precise ? PRECISION_FACTOR : 1)));
  }

  /** Avance selon le cap et utilise le temps écoulé pour une vitesse indépendante du framerate. */
  move(keys: ReadonlySet<FlightDirection>, deltaMs: number, precise = false): void {
    const forward = Number(keys.has('forward')) - Number(keys.has('back'));
    const right = Number(keys.has('right')) - Number(keys.has('left'));
    const up = Number(keys.has('up')) - Number(keys.has('down'));
    const distance = Math.max(0, Math.min(deltaMs, 50)) * .44;
    const step = distance / Math.max(1, Math.hypot(forward, right, up));
    const horizontal = step * (precise ? PRECISION_FACTOR : 1);
    const cos = Math.cos(this.yaw), sin = Math.sin(this.yaw);
    this.x = Math.max(-650, Math.min(LOGICAL_W + 650, this.x + horizontal * (forward * cos - right * sin)));
    this.z = Math.max(-650, Math.min(LOGICAL_H + 650, this.z + horizontal * (forward * sin + right * cos)));
    this.lift(step * .4 * up, precise);
  }

  /** Retourne le point de vue et la direction visée par le moteur WebGL. */
  shot(): CameraShot {
    const horizontal = Math.cos(this.pitch) * 100;
    return {
      eye: [this.x, this.height, this.z],
      target: [this.x + Math.cos(this.yaw) * horizontal, this.height + Math.sin(this.pitch) * 100,
        this.z + Math.sin(this.yaw) * horizontal],
      fov: 60, far: 4800, top: false,
    };
  }
}
