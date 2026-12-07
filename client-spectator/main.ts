/** Coordonne le plan de la table, les caméras 3D partagées et les réactions du public. */
import { StateSync } from '../client-shared/net.js';
import { RaceFrames } from '../client-shared/raceMap/raceFrames.js';
import { SceneSlot } from '../client-shared/race3d/SceneSlot.js';
import type { RaceViewState } from '../server/protocol/raceView.js';
import type { Team } from '../server/types.js';
import type { ThemeId } from '../server/protocol/theme.js';
import type { EmoteMsg } from '../server/protocol/emotes.js';
import { SpectatorConnection } from './spectatorConnection.js';
import { IncidentDirector } from './camera/IncidentDirector.js';
import { VictoryOrbit } from './camera/VictoryOrbit.js';
import { RaceScreen, raceMessage } from './ui/RaceScreen.js';
import { RaceScoreboard } from './ui/RaceScoreboard.js';
import { TravellingCamera } from './camera/TravellingCamera.js';
import { ShotTransition } from './camera/ShotTransition.js';
import { FreeCamera } from './camera/FreeCamera.js';
import { SpectatorCamera } from './camera/SpectatorCamera.js';
import { attachCameraControls } from './camera/freeCamControls.js';
import { SpectatorPlan } from './renderer/SpectatorPlan.js';
import { drawSpectatorEmotes } from './renderer/emoteLayer.js';
import { CameraControlsUI } from './ui/CameraControls.js';
import { EmoteDock } from './ui/EmoteDock.js';
import { AudienceVote } from './ui/AudienceVote.js';
import type { CameraMode, SpectatorView } from './spectatorState.js';

const canvas = document.querySelector<HTMLCanvasElement>('#spectator-canvas')!;
const ctx = canvas.getContext('2d')!;
const sync = new StateSync();
const frames = new RaceFrames();
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const interactive = document.body.dataset.spectatorView !== 'grand-prix';
const view: SpectatorView = {
  state: null, mode: interactive ? 'director' : 'travelling', followTeam: 'A', connected: false, sceneStatus: 'idle', sceneFailed: false,
  now: () => sync.now(), status: 'CONNEXION', emotes: [],
};
const camera = new SpectatorCamera();
const free = new FreeCamera();
const travelling = new TravellingCamera();
const director = new IncidentDirector();
const replayIndicator = document.querySelector<HTMLElement>('#replay-indicator')!;
const shotFade = document.querySelector<HTMLElement>('#shot-fade')!;
const transition = new ShotTransition();
const plan = new SpectatorPlan();
const raceScreen = new RaceScreen();
const scoreboard = new RaceScoreboard();
let victory: { orbit: VictoryOrbit; since: number } | null = null;
let lastRaceFrameTheme: ThemeId | null = null;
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

const controls = interactive ? new CameraControlsUI({
  onSelectCamera: select,
  onResetFree: () => free.reset(),
  onThemeChange: id => { theme = id; controls?.setThemeName(theme ?? view.state?.theme); },
}, theme) : null;

const connection = new SpectatorConnection({
  frame: ({ state, t }) => {
    view.state = sync.apply(state, t);
    frames.update(view.state, t);
    director.record(view.state, t);
    scoreboard.sync(view.state);
    dock?.recordRace(view.state, t);
    if (state.soloTest && view.followTeam === 'B') select(view.mode, 'A');
    controls?.setThemeName(theme ?? state.theme);
    dock?.setSolo(state.soloTest);
    controls?.sync(view);
  },
  incident: incident => {
    dock?.pushIncident(incident);
    if (usesIncidentReplay(view.mode) && view.state) director.incident(incident, view.state);
  },
  emote: receiveEmote,
  status: (connected, status) => {
    if (!connected) director.clearClips();
    view.connected = connected;
    view.status = status;
    controls?.sync(view);
    dock?.tick(connected);
  },
}, interactive);

const dock = interactive ? new EmoteDock((emote, target) => {
  void connection.send(emote, target).catch(() => dock?.showRefusal());
}) : null;
const audience = interactive ? new AudienceVote((poll, bonus) => connection.vote(poll, bonus)) : null;

const updateCamera = controls ? attachCameraControls(canvas, view, camera, free, {
  onModeChange: select, onViewStep: direction => controls.step(direction), viewport, poses: currentPoses,
}) : null;
controls?.sync(view);
requestAnimationFrame(draw);
void connection.open().catch(() => {
  view.status = 'SERVEUR INJOIGNABLE';
  controls?.sync(view);
});

/** Change uniquement la caméra de ce spectateur. */
function select(mode: CameraMode, team = view.followTeam): void {
  if (view.state?.soloTest) team = 'A';
  if (mode !== 'plan' && (!view.state?.track || view.sceneFailed)) return;
  camera.hoverTeam = null;
  if (view.followTeam !== team || mode === 'pov') dock?.setTarget(team);
  if (view.mode !== mode) {
    director.clearClips();
    resetShot();
    if (usesIncidentReplay(mode)) travelling.reset(team);
  }
  view.mode = mode;
  view.followTeam = team;
  controls?.sync(view);
}

function currentPoses() {
  const state = view.state!;
  const now = state.phase === 'PAUSED' ? state.pausedAt : sync.now();
  return reduced.matches ? state.cars : frames.poses(now);
}

function receiveEmote(msg: EmoteMsg): void {
  dock?.pushFeed(msg);
  view.emotes.push({ emote: msg.emote, target: msg.target, at: performance.now(), dur: 2400, seed: Math.random() * 100 });
  if (view.emotes.length > 24) view.emotes.shift();
}

/** Peint la scène et affiche les messages de phase sur la même horloge que la course. */
function draw(nowPerf: number): void {
  requestAnimationFrame(draw);
  dock?.tick(view.connected, nowPerf);
  const now = sync.now();
  audience?.sync(view.state?.audiencePoll ?? null, view.state?.phase === 'PAUSED' ? view.state.pausedAt : now, view.connected);
  const message = raceMessage(view, now);
  raceScreen.sync(message);
  if (message || !view.state?.track || view.sceneFailed || document.hidden) resetShot();
  if (!view.connected || document.hidden) {
    canvas.style.pointerEvents = 'none';
    return;
  }

  const snapshot = view.state;
  if (snapshot?.phase !== 'RESULT') victory = null;
  if (snapshot?.phase !== 'RACE' && snapshot?.phase !== 'PAUSED') lastRaceFrameTheme = null;
  if (!snapshot || message?.kind === 'wait') {
    travelling.reset(view.followTeam);
    canvas.hidden = true;
    scene.hide();
    return;
  }
  if (snapshot.phase === 'PAUSED' && lastRaceFrameTheme && (interactive || lastRaceFrameTheme === snapshot.theme)) {
    canvas.style.pointerEvents = 'none';
    return;
  }
  updateCamera?.(nowPerf);

  const state = theme && theme !== snapshot.theme ? { ...snapshot, theme } : snapshot;
  const vp = viewport();
  prepareCanvas(vp);
  if (state.phase === 'MAP') {
    scene.hide();
    canvas.style.pointerEvents = 'none';
    plan.drawDraft(ctx, state, vp.w, vp.h);
    return;
  }
  if (!state.track) { scene.hide(); return; }

  if (interactive && state.phase === 'RESULT' && !victory) victory = { orbit: new VictoryOrbit(state.track), since: nowPerf };
  const elapsed = victory && !reduced.matches ? nowPerf - victory.since : 0;
  const poses = currentPoses();
  const raceNow = state.phase === 'PAUSED' ? state.pausedAt : now;
  const rendered3D = renderRaceView(state, poses, vp, raceNow, nowPerf, elapsed, message?.kind);
  if (!rendered3D) scene.hide();
  const map = rendered3D ? null : victory ? victory.orbit.map(vp, elapsed) : camera.transform(vp);
  if (map) plan.draw(ctx, map, state, poses, raceNow, reduced.matches, camera.hoverTeam);
  canvas.style.pointerEvents = interactive && !message && (view.mode === 'plan' || view.mode === 'free') ? '' : 'none';
  if (interactive && !message) drawSpectatorEmotes(ctx, view, poses, map, rendered3D ? scene.projectCar : null, nowPerf, reduced.matches);
  if (state.phase === 'RACE' || state.phase === 'PAUSED') {
    lastRaceFrameTheme = rendered3D || view.mode === 'plan' || view.sceneFailed ? state.theme : null;
  }
}

/** Prépare la couche utilisée pour le plan et les réactions. */
function prepareCanvas(vp: ReturnType<typeof viewport>): void {
  const ratio = Math.min(2, devicePixelRatio || 1);
  const width = Math.round(vp.w * ratio), height = Math.round(vp.h * ratio);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  ctx.setTransform(canvas.width / vp.w, 0, 0, canvas.height / vp.h, 0, 0);
  ctx.clearRect(0, 0, vp.w, vp.h);
  canvas.hidden = false;
}

/** Donne la priorité à la grille de départ et à l'orbite de fin de course. */
function renderRaceView(state: RaceViewState, poses: ReturnType<typeof currentPoses>, vp: ReturnType<typeof viewport>,
  now: number, time: number, elapsed: number, screen?: string): boolean {
  if (view.sceneFailed) return false;
  const { mode, followTeam } = view;
  const shot = victory?.orbit.shot(vp, elapsed) ?? (interactive && (screen === 'ready' || screen === 'countdown') ? 'overview' : null);
  const rendered = shot ? scene.draw(state, poses, shot, followTeam, now, reduced.matches)
    : mode !== 'plan' && drawRaceScene(mode, state, poses, followTeam, now, time);
  if (!view.sceneFailed) {
    const status = rendered ? 'ready' : mode === 'plan' && !shot ? 'idle' : 'loading';
    if (status !== view.sceneStatus) {
      view.sceneStatus = status;
      controls?.sync(view);
    }
  }
  return rendered;
}

/** Sélectionne le cadrage de la scène et fournit les poses interpolées au travelling. */
function spectatorShot(mode: Exclude<CameraMode, 'plan'>, state: RaceViewState, poses: ReturnType<typeof currentPoses>,
  time: number, serverTime: number) {
  if (mode === 'free') return free.shot();
  if (!usesIncidentReplay(mode)) return modes[mode];
  const cars = { A: { ...poses.A, speed: state.cars.A.speed }, B: { ...poses.B, speed: state.cars.B.speed } };
  return travelling.shot(state.track!, cars, time, state.phase === 'RACE' && serverTime >= state.sessionStartAt, state.soloTest);
}

/** Affiche le direct ou un instantané historique dans la même scène 3D. */
function drawRaceScene(mode: Exclude<CameraMode, 'plan'>, state: RaceViewState, poses: ReturnType<typeof currentPoses>,
  team: Team, now: number, time: number): boolean {
  const automatic = state.phase === 'RACE' && now >= state.sessionStartAt && usesIncidentReplay(mode);
  const incident = automatic ? director.view(state, poses, now, time, transition.holding && !reduced.matches) : null;
  const shot = incident?.shot ?? spectatorShot(mode, state, poses, time, now);
  if (automatic) {
    const key = incident
      ? `${incident.incident.t}:${incident.incident.team}:${incident.incident.kind}:${incident.angle}`
      : travelling.focusedTeam;
    const fade = transition.frame({ key, incident: !!incident }, time, reduced.matches);
    shotFade.style.opacity = String(fade.opacity);
    if (fade.hold) return true;
  }

  const sample = incident?.state ?? state;
  const displayTheme = interactive ? theme : state.theme;
  const themed = displayTheme && displayTheme !== sample.theme ? { ...sample, theme: displayTheme } : sample;
  const rendered = scene.draw(themed, incident?.poses ?? poses, shot, incident?.incident.team ?? team,
    incident?.now ?? now, reduced.matches);
  if (!rendered) resetShot();
  else replayIndicator.hidden = !incident || incident.angle === 0;
  return rendered;
}

/** Active les plans d'incident pour les deux modes automatiques de bord de piste. */
function usesIncidentReplay(mode: CameraMode): mode is 'travelling' | 'director' {
  return mode === 'travelling' || mode === 'director';
}

/** Retire le fondu et l'indicateur lorsque le plan n'est plus affiché. */
function resetShot(): void {
  transition.reset();
  shotFade.style.opacity = '0';
  replayIndicator.hidden = true;
}
