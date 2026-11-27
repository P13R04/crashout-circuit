/** Coordonne le plan de la table, les caméras 3D partagées et les réactions du public. */
import { StateSync } from '../client-shared/net.js';
import { RaceFrames } from '../client-shared/raceMap/raceFrames.js';
import { SceneSlot } from '../client-shared/race3d/SceneSlot.js';
import type { RaceViewState } from '../server/protocol/raceView.js';
import type { Team } from '../server/types.js';
import type { ThemeId } from '../server/protocol/theme.js';
import type { EmoteMsg } from '../server/protocol/emotes.js';
import { SpectatorConnection } from './spectatorConnection.js';
import { TravellingCamera } from './camera/TravellingCamera.js';
import { FreeCamera } from './camera/FreeCamera.js';
import { SpectatorCamera } from './camera/SpectatorCamera.js';
import { attachCameraControls } from './camera/freeCamControls.js';
import { SpectatorPlan } from './renderer/SpectatorPlan.js';
import { drawSpectatorEmotes } from './renderer/emoteLayer.js';
import { CameraControlsUI } from './ui/CameraControls.js';
import { EmoteDock } from './ui/EmoteDock.js';
import type { CameraMode, SpectatorView } from './spectatorState.js';

const canvas = document.querySelector<HTMLCanvasElement>('#spectator-canvas')!;
const ctx = canvas.getContext('2d')!;
const sync = new StateSync();
const frames = new RaceFrames();
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const view: SpectatorView = {
  state: null, mode: 'travelling', followTeam: 'A', connected: false, sceneStatus: 'idle', sceneFailed: false,
  now: () => sync.now(), status: 'CONNEXION', emotes: [],
};
const camera = new SpectatorCamera();
const free = new FreeCamera();
const travelling = new TravellingCamera();
const plan = new SpectatorPlan();
const scene = new SceneSlot(reason => {
  view.sceneFailed = true;
  view.sceneStatus = reason;
  select('plan');
});
scene.canvas.id = 'spectator-webgl';
canvas.after(scene.canvas);
const viewport = () => ({ w: Math.max(1, innerWidth), h: Math.max(1, innerHeight) });
let theme: ThemeId | null = null;
const modes = { pov: 'cockpit', tps: 'chase', overview: 'overview' } as const;

const controls = new CameraControlsUI({
  onSelectCamera: select,
  onResetFree: () => free.reset(),
  onThemeChange: id => { theme = id; controls.setThemeName(theme ?? view.state?.theme); },
}, theme);

const connection = new SpectatorConnection({
  frame: ({ state, t }) => {
    view.state = sync.apply(state, t);
    frames.update(view.state, t);
    if (state.soloTest && view.followTeam === 'B') select(view.mode, 'A');
    controls.setThemeName(theme ?? state.theme);
    dock.setSolo(state.soloTest);
    controls.sync(view);
  },
  emote: receiveEmote,
  status: (connected, status) => {
    view.connected = connected;
    view.status = status;
    controls.sync(view);
    dock.tick(connected);
  },
});

const dock = new EmoteDock((emote, target) => {
  void connection.send(emote, target).catch(() => dock.showRefusal());
});

const updateCamera = attachCameraControls(canvas, view, camera, free, { onModeChange: select, viewport, poses: currentPoses });
requestAnimationFrame(draw);
void connection.open().catch(() => {
  view.status = 'SERVEUR INJOIGNABLE';
  controls.sync(view);
});

/** Change uniquement la caméra de ce spectateur. */
function select(mode: CameraMode, team = view.followTeam): void {
  if (view.state?.soloTest) team = 'A';
  if (mode !== 'plan' && (!view.state?.track || view.sceneFailed)) return;
  camera.hoverTeam = null;
  if (view.followTeam !== team || mode === 'pov') dock.setTarget(team);
  if (mode === 'travelling' && view.mode !== mode) travelling.reset(team);
  view.mode = mode;
  view.followTeam = team;
  controls.sync(view);
}

function currentPoses() {
  const state = view.state!;
  const now = state.phase === 'PAUSED' ? state.pausedAt : sync.now();
  return reduced.matches ? state.cars : frames.poses(now);
}

function receiveEmote(msg: EmoteMsg): void {
  dock.pushFeed(msg);
  view.emotes.push({ emote: msg.emote, target: msg.target, at: performance.now(), dur: 2400, seed: Math.random() * 100 });
  if (view.emotes.length > 24) view.emotes.shift();
}

/** Partage le rendu 3D du pilote et garde un plan utilisable pendant le chargement. */
function draw(nowPerf: number): void {
  requestAnimationFrame(draw);
  dock.tick(view.connected, nowPerf);
  updateCamera(nowPerf);
  if (!view.state?.track || document.hidden) {
    if (!view.state?.track) travelling.reset(view.followTeam);
    canvas.hidden = true;
    scene.hide();
    return;
  }
  const state = theme && theme !== view.state.theme ? { ...view.state, theme } : view.state;
  const poses = currentPoses();
  const now = state.phase === 'PAUSED' ? state.pausedAt : sync.now();
  const vp = viewport();
  const ratio = Math.min(2, devicePixelRatio || 1);
  const width = Math.round(vp.w * ratio), height = Math.round(vp.h * ratio);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  ctx.setTransform(canvas.width / vp.w, 0, 0, canvas.height / vp.h, 0, 0);
  ctx.clearRect(0, 0, vp.w, vp.h);

  const { mode, followTeam } = view;
  const rendered3D = mode !== 'plan'
    && scene.draw(state, poses, spectatorShot(mode, state, poses, nowPerf, now), followTeam, now, reduced.matches);
  if (!rendered3D) scene.hide();
  if (!view.sceneFailed) {
    const status = mode === 'plan' ? 'idle' : rendered3D ? 'ready' : 'loading';
    if (status !== view.sceneStatus) {
      view.sceneStatus = status;
      controls.sync(view);
    }
  }
  canvas.hidden = false;
  canvas.style.pointerEvents = view.mode === 'plan' || view.mode === 'free' ? '' : 'none';
  const map = rendered3D ? null : camera.transform(vp);
  if (map) plan.draw(ctx, map, state, poses, now, reduced.matches, camera.hoverTeam);
  drawSpectatorEmotes(ctx, view, poses, map, vp, nowPerf, reduced.matches);
}

/** Sélectionne le cadrage de la scène et fournit les poses interpolées au travelling. */
function spectatorShot(mode: Exclude<CameraMode, 'plan'>, state: RaceViewState, poses: ReturnType<typeof currentPoses>,
  time: number, serverTime: number) {
  if (mode === 'free') return free.shot();
  if (mode !== 'travelling') return modes[mode];
  const cars = { A: { ...poses.A, speed: state.cars.A.speed }, B: { ...poses.B, speed: state.cars.B.speed } };
  return travelling.shot(state.track!, cars, time, state.phase === 'RACE' && serverTime >= state.sessionStartAt, state.soloTest);
}
