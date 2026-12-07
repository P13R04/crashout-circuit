/** Dessine le décor, le revêtement et les voitures de la table pour le public. */
import type { RaceViewState } from '../../server/protocol/raceView.js';
import type { MapCamera } from '../../client-shared/raceMap/camera2d.js';
import type { CarPose } from '../../client-shared/raceMap/objects2d.js';
import type { Team } from '../../server/types.js';
import { TEAM_COLOR } from '../../client-table/view.js';
import { ThemeWorld } from '../../client-table/themes/ThemeWorld.js';
import { VoidBackdrop } from '../../client-table/themes/neon/VoidBackdrop.js';
import { ScrapBackdrop } from '../../client-table/themes/scrap/ScrapBackdrop.js';
import { NeonTrack } from '../../client-table/themes/neon/NeonTrack.js';
import { ScrapTrack } from '../../client-table/themes/scrap/ScrapTrack.js';
import { CircuitTrack } from '../../client-table/themes/circuit/CircuitTrack.js';
import { NeonVehicles } from '../../client-table/themes/neon/NeonVehicles.js';
import { themeLook } from '../../client-table/themes/themes.js';

function worldFor(theme: RaceViewState['theme']) {
  if (theme === 'scrap') return { backdrop: new ScrapBackdrop(), track: new ScrapTrack() };
  if (theme === 'neon') return { backdrop: new VoidBackdrop(), track: new NeonTrack() };
  return { backdrop: new ThemeWorld(theme), track: new CircuitTrack(theme) };
}

export class SpectatorPlan {
  private readonly layer = document.createElement('canvas');
  private readonly ctx = this.layer.getContext('2d')!;
  private theme: RaceViewState['theme'] = 'classic';
  private world = worldFor(this.theme);
  private cars = new NeonVehicles(this.theme);

  draw(ctx: CanvasRenderingContext2D, camera: MapCamera, state: RaceViewState, poses: Record<Team, CarPose>,
    now: number, reduced: boolean, hovered: Team | null): void {
    if (!state.track) return;
    if (state.theme !== this.theme) {
      this.theme = state.theme;
      this.world = worldFor(this.theme);
      this.cars = new NeonVehicles(this.theme);
    }
    const { logicalWidth: width, logicalHeight: height } = state.params;
    if (this.layer.width !== width) this.layer.width = width;
    if (this.layer.height !== height) this.layer.height = height;
    const time = reduced ? 0 : now % 3_600_000;
    const { backdrop, track } = this.world;
    if (backdrop instanceof ThemeWorld) backdrop.draw(this.ctx, time, reduced, false, state.track, 'race');
    else backdrop.draw(this.ctx, time, reduced, false);
    track.draw(this.ctx, state.track, state.trackVersion, time, reduced);

    ctx.fillStyle = themeLook(this.theme).bottom;
    ctx.fillRect(0, 0, camera.width, camera.height);
    ctx.save();
    ctx.translate(camera.width / 2, camera.height / 2);
    ctx.rotate(camera.rotation);
    ctx.scale(camera.scale, camera.scale);
    ctx.translate(-camera.center.x, -camera.center.y);
    ctx.drawImage(this.layer, 0, 0);
    this.drawCars(ctx, state, poses, now, time, reduced, hovered);
    ctx.restore();
  }

  /** Dessine les tracés validés sur une carte centrée, au fur et à mesure de la préparation. */
  drawDraft(ctx: CanvasRenderingContext2D, state: RaceViewState, width: number, height: number): void {
    const { logicalWidth, logicalHeight } = state.params;
    const scale = .9 * Math.min(width / logicalWidth, height / logicalHeight);
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.scale(scale, scale);
    ctx.translate(-logicalWidth / 2, -logicalHeight / 2);
    ctx.fillStyle = themeLook(state.theme).bottom;
    ctx.fillRect(0, 0, logicalWidth, logicalHeight);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 8;
    for (const team of ['A', 'B'] as const) {
      const points = state.draft?.strokes[team];
      if (!points?.length) continue;
      ctx.strokeStyle = TEAM_COLOR[team];
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (const point of points) ctx.lineTo(point.x, point.y);
      ctx.stroke();
    }
    ctx.fillStyle = '#e7f4f8';
    for (const anchor of state.draft?.anchors ?? []) {
      ctx.beginPath();
      ctx.arc(anchor.x, anchor.y, 12, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawCars(ctx: CanvasRenderingContext2D, state: RaceViewState, poses: Record<Team, CarPose>,
    now: number, time: number, reduced: boolean, hovered: Team | null): void {
    for (const team of state.soloTest ? ['A'] as const : ['A', 'B'] as const) {
      const car = { ...state.cars[team], ...poses[team], team };
      this.cars.draw(ctx, car, time, now, reduced, []);
      if (team !== hovered) continue;
      ctx.strokeStyle = TEAM_COLOR[team];
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(car.pos.x, car.pos.y, 28, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}
