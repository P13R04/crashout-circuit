/** Réalisation automatique des incidents à partir des instantanés reçus par le spectateur. */
import type { RaceIncident, RaceViewState } from '../../server/protocol/raceView.js';
import type { Team, Vec2 } from '../../server/types.js';
import type { CarPose } from '../../client-shared/raceMap/objects2d.js';
import type { CameraShot } from '../../client-shared/race3d/cameras.js';
import { interpolateCar } from '../../client-shared/raceMap/raceFrames.js';
import { roadsidePosition } from './TravellingCamera.js';

const BEFORE_MS = 1400;
const AFTER_MS = 850;
const LIVE_MS = 950;
const REPLAY_SPEED = .65;
const ANGLES = 2;

type Frame = { state: RaceViewState; t: number };
type Poses = Record<Team, CarPose>;
type Clip = { incident: RaceIncident; frames: Frame[]; position: Vec2; elapsed: number };

export type IncidentView = {
  state: RaceViewState;
  poses: Poses;
  shot: CameraShot;
  now: number;
  incident: RaceIncident;
  angle: number;
};

const labels: Record<RaceIncident['kind'], string> = {
  wall: 'Choc contre un mur', fall: 'Sortie de piste', electric: 'Choc électrique', stone: 'Impact du lance-pierre',
};

export function incidentCaption(view: IncidentView): string {
  const team = view.incident.team === 'A' ? 'Cyan' : 'Rose';
  const stage = view.angle ? `Ralenti ${view.angle}/${ANGLES}` : 'Direct';
  return `${stage} · ${labels[view.incident.kind]} · ${team}`;
}

function clipFrame(frames: readonly Frame[], now: number): { state: RaceViewState; poses: Poses } {
  const nextIndex = frames.findIndex(frame => frame.t >= now);
  const after = nextIndex < 0 ? frames.at(-1)! : frames[nextIndex];
  const before = nextIndex > 0 ? frames[nextIndex - 1] : after;
  const fraction = before !== after ? (now - before.t) / (after.t - before.t) : 0;
  return {
    state: now < after.t ? before.state : after.state,
    poses: {
      A: interpolateCar(before.state.cars.A, after.state.cars.A, fraction),
      B: interpolateCar(before.state.cars.B, after.state.cars.B, fraction),
    },
  };
}

function incidentShot(clip: Clip, pose: CarPose, angle: number): CameraShot {
  const target: CameraShot['target'] = [pose.pos.x, 7, pose.pos.y];
  if (angle === 2) {
    const x = Math.cos(pose.angle), y = Math.sin(pose.angle);
    return { eye: [pose.pos.x - 84 * x - 33 * y, 28, pose.pos.y - 84 * y + 33 * x],
      target, fov: 52, far: 3200, top: false };
  }
  const { x, y } = clip.position;
  return { eye: [x, angle ? 92 : 54, y], target, fov: 50, far: 3400, top: false };
}

export class IncidentDirector {
  private history: Frame[] = [];
  private clips: Clip[] = [];
  private lastDraw: number | null = null;

  /** Oublie les ralentis en attente tout en gardant l'historique pour le prochain incident. */
  clearClips(): void {
    this.clips = [];
    this.lastDraw = null;
  }

  /** Conserve les images récentes et complète les extraits encore en cours d'enregistrement. */
  record(state: RaceViewState, t: number): void {
    if (!state.track || !['RACE', 'PAUSED', 'RESULT'].includes(state.phase)) {
      this.history = [];
      this.clearClips();
      return;
    }
    if (t <= (this.history.at(-1)?.t ?? -Infinity)) return;
    const frame = { state, t };
    this.history.push(frame);
    while (this.history[0].t < t - 5000) this.history.shift();
    for (const clip of this.clips) {
      if ((clip.frames.at(-1)?.t ?? -Infinity) < clip.incident.t + AFTER_MS) clip.frames.push(frame);
    }
  }

  /** Donne le direct au dernier incident, avec reprise des angles sautés ensuite. */
  incident(incident: RaceIncident, state: RaceViewState): void {
    if (!state.track || (state.soloTest && incident.team === 'B')) return;
    const car = state.cars[incident.team];
    const position = roadsidePosition(state.track, { ...car, pos: incident }, false);
    const frames = this.history.filter(frame => frame.t >= incident.t - BEFORE_MS && frame.t <= incident.t + AFTER_MS);
    const interrupted = this.clips.at(-1);
    if (interrupted) interrupted.elapsed = Math.max(LIVE_MS, interrupted.elapsed);
    this.clips.push({ incident, frames, position, elapsed: 0 });
    this.lastDraw = null;
  }

  /** Retourne le plan direct ou l'angle de ralenti courant, avec ses données historiques. */
  view(state: RaceViewState, poses: Poses, now: number, time: number): IncidentView | null {
    const delta = this.lastDraw === null || state.phase === 'PAUSED' ? 0 : Math.min(100, Math.max(0, time - this.lastDraw));
    this.lastDraw = time;
    const active = this.clips.at(-1);
    if (active) active.elapsed += delta;
    while (this.clips.length) {
      const clip = this.clips.at(-1)!;
      const { incident, frames, elapsed } = clip;
      const ready = (frames.at(-1)?.t ?? -Infinity) >= incident.t + AFTER_MS;
      if (elapsed < LIVE_MS || !ready) {
        if (elapsed >= 2 * LIVE_MS) { this.clips.pop(); continue; }
        return { state, poses, now, incident, angle: 0, shot: incidentShot(clip, poses[incident.team], 0) };
      }
      const start = frames[0].t;
      const end = Math.min(incident.t + AFTER_MS, frames.at(-1)!.t);
      const duration = Math.max(300, end - start);
      const offset = (elapsed - LIVE_MS) * REPLAY_SPEED;
      const angle = 1 + Math.floor(offset / duration);
      if (angle > ANGLES) { this.clips.pop(); continue; }

      const at = Math.min(end, start + offset % duration);
      const sample = clipFrame(frames, at);
      return { ...sample, now: at, incident, angle, shot: incidentShot(clip, sample.poses[incident.team], angle) };
    }
    return null;
  }
}
