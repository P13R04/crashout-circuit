/** Relie les commandes du spectateur à ses caméras 2D et 3D. */
import type { CarPose } from '../../client-shared/raceMap/objects2d.js';
import type { Team } from '../../server/types.js';
import type { CameraMode, SpectatorView } from '../spectatorState.js';
import type { SpectatorCamera, ViewportSize } from './SpectatorCamera.js';
import type { FlightDirection, FreeCamera } from './FreeCamera.js';

export interface CameraControlHooks {
  onModeChange(mode: CameraMode, team?: Team): void;
  onViewStep(direction: -1 | 1): void;
  viewport(): ViewportSize;
  poses(): Record<Team, CarPose>;
}

const flightKeys = new Map<string, FlightDirection>([
  ['z', 'forward'], ['q', 'left'], ['s', 'back'], ['d', 'right'],
  ['w', 'forward'], ['a', 'left'], ['arrowup', 'up'], ['arrowdown', 'down'],
  ['pageup', 'up'], ['pagedown', 'down'],
]);
const modes = new Map<string, CameraMode>([['1', 'plan'], ['2', 'pov'], ['3', 'tps'], ['4', 'free'], ['5', 'director']]);

/** Collecte les entrées locales et avance la caméra libre à chaque image. */
export function attachCameraControls(canvas: HTMLCanvasElement, view: SpectatorView, map: SpectatorCamera,
  free: FreeCamera, hooks: CameraControlHooks): (time: number) => void {
  const held = new Map<string, FlightDirection>();
  let lastFrame = 0;
  let precise = false;
  const pointers = new Map<number, { x: number; y: number; startX: number; startY: number; moved: boolean }>();

  function teamAt(ev: PointerEvent): Team | null {
    if (view.mode !== 'plan' || !view.state?.track || view.sceneFailed) return null;
    const rect = canvas.getBoundingClientRect();
    const world = map.screenToWorld(ev.clientX - rect.left, ev.clientY - rect.top, hooks.viewport());
    return map.hitTestCar(world, hooks.poses(), view.state.soloTest);
  }

  canvas.addEventListener('pointerdown', ev => {
    if (pointers.size >= 2 || ev.button !== 0 || (view.mode !== 'plan' && view.mode !== 'free')) return;
    canvas.setPointerCapture(ev.pointerId);
    pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, startX: ev.clientX, startY: ev.clientY, moved: false });
    if (pointers.size === 2) for (const pointer of pointers.values()) pointer.moved = true;
  });
  canvas.addEventListener('pointermove', ev => {
    const activePointer = pointers.get(ev.pointerId);
    if (!activePointer) {
      map.hoverTeam = teamAt(ev);
      canvas.style.cursor = map.hoverTeam ? 'pointer' : view.mode === 'free' ? 'grab' : '';
      return;
    }
    const { clientX: x, clientY: y } = ev;
    activePointer.moved ||= Math.hypot(x - activePointer.startX, y - activePointer.startY) > 7;
    if (pointers.size === 2) {
      const other = [...pointers.values()].find(pointer => pointer !== activePointer)!;
      const before = Math.hypot(other.x - activePointer.x, other.y - activePointer.y);
      const after = Math.hypot(other.x - x, other.y - y);
      if (view.mode === 'plan' && before > 8 && after > 8) {
        const rect = canvas.getBoundingClientRect();
        map.zoomAt(after / before, (x + other.x) / 2 - rect.left, (y + other.y) / 2 - rect.top, hooks.viewport());
      }
      if (view.mode === 'free') free.lift(before - after, precise);
    } else {
      if (activePointer.moved && view.mode === 'plan') map.pan(x - activePointer.x, y - activePointer.y, hooks.viewport());
      if (view.mode === 'free') free.look(x - activePointer.x, y - activePointer.y);
    }
    activePointer.x = x;
    activePointer.y = y;
    canvas.style.cursor = 'grabbing';
  });
  canvas.addEventListener('pointerup', ev => {
    const released = pointers.get(ev.pointerId);
    pointers.delete(ev.pointerId);
    if (!released || released.moved) return;
    const selected = teamAt(ev);
    if (selected) hooks.onModeChange('pov', selected);
  });
  canvas.addEventListener('lostpointercapture', ev => {
    pointers.delete(ev.pointerId);
    canvas.style.cursor = '';
  });
  canvas.addEventListener('pointerleave', () => { map.hoverTeam = null; });
  canvas.addEventListener('wheel', ev => {
    if (view.mode !== 'free' && view.mode !== 'plan') return;
    ev.preventDefault();
    if (view.mode === 'free') {
      free.lift(-Math.sign(ev.deltaY) * 18, ev.ctrlKey);
      return;
    }
    const rect = canvas.getBoundingClientRect();
    map.zoomAt(ev.deltaY < 0 ? 1.12 : 1 / 1.12, ev.clientX - rect.left, ev.clientY - rect.top, hooks.viewport());
  }, { passive: false });

  window.addEventListener('keydown', ev => {
    precise = ev.ctrlKey;
    if (ev.altKey || ev.metaKey || ev.target instanceof Element
      && ev.target.closest('input, textarea, select, [contenteditable], [role="log"]')) return;
    const key = ev.key.toLowerCase();
    const direction = flightKeys.get(key);
    if (view.mode === 'free' && direction) {
      ev.preventDefault();
      held.set(ev.code || key, direction);
      return;
    }
    if (ev.ctrlKey) return;
    if (key === 'arrowleft' || key === 'arrowright') {
      ev.preventDefault();
      if (!ev.repeat) {
        held.clear();
        hooks.onViewStep(key === 'arrowleft' ? -1 : 1);
      }
      return;
    }
    if (ev.repeat) return;
    const mode = modes.get(key);
    if (mode) {
      held.clear();
      hooks.onModeChange(mode);
    } else if (key === 'c') hooks.onModeChange(view.mode, view.followTeam === 'A' ? 'B' : 'A');
    else if (key === 'r' && view.mode === 'free') free.reset();
  });
  window.addEventListener('keyup', ev => {
    precise = ev.ctrlKey;
    held.delete(ev.code || ev.key.toLowerCase());
  });
  const clearKeys = () => {
    held.clear();
    precise = false;
  };
  window.addEventListener('blur', clearKeys);
  document.addEventListener('visibilitychange', clearKeys);

  return time => {
    if (view.mode !== 'free' || !view.state?.track) held.clear();
    if (held.size) free.move(new Set(held.values()), lastFrame ? time - lastFrame : 0, precise);
    lastFrame = time;
  };
}
