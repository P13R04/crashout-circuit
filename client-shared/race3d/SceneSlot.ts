/** Charge le moteur à la demande et rend la vue 2D disponible si WebGL est perdu. */
import type { RaceViewState } from '../../server/protocol/raceView.js';
import type { Team, Vec2 } from '../../server/types.js';
import type { CarPose } from '../raceMap/objects2d.js';
import type { CameraMode, CameraShot } from './cameras.js';
import type { RaceScene } from './RaceScene.js';

export type SceneFailure = 'module' | 'webgl' | 'render';

export class SceneSlot {
  readonly canvas = document.createElement('canvas');
  private scene: RaceScene | null = null;
  private loading = false;
  private closed = false;
  failed = false;

  constructor(private readonly fallback: (reason: SceneFailure) => void) {
    this.canvas.hidden = true;
    this.canvas.setAttribute('aria-label', 'Circuit en 3D');
    this.canvas.addEventListener('webglcontextlost', this.contextLost);
  }

  draw(state: RaceViewState, poses: Record<Team, CarPose>, mode: CameraMode | CameraShot, team: Team, now: number, reduced: boolean): boolean {
    if (this.failed) return false;
    if (this.scene) {
      this.canvas.hidden = false;
      try {
        return this.scene.draw(state, poses, mode, team, now, reduced);
      } catch (error) {
        this.fail('render', error);
        return false;
      }
    }
    if (!this.loading) {
      this.loading = true;
      void import('./RaceScene.js').then(({ RaceScene: Renderer }) => {
        if (this.closed || this.failed) return;
        try {
          this.scene = new Renderer(this.canvas);
        } catch (error) {
          this.fail('webgl', error);
        }
      }, error => this.fail('module', error));
    }
    return false;
  }

  hide(): void { this.canvas.hidden = true; }

  /** Projette une voiture dans le dernier cadrage affiché. */
  projectCar = (team: Team): Vec2 | null => this.scene?.projectCar(team) ?? null;

  close(): void {
    this.closed = true;
    this.canvas.removeEventListener('webglcontextlost', this.contextLost);
    this.scene?.dispose();
    this.scene = null;
  }

  private contextLost = (): void => this.fail('webgl');

  private fail(reason: SceneFailure, error?: unknown): void {
    if (this.closed || this.failed) return;
    if (error) console.error('Crashout Circuit — scène 3D', error);
    this.failed = true;
    this.hide();
    this.scene?.dispose();
    this.scene = null;
    this.fallback(reason);
  }
}
