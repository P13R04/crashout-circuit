/**
 * Affiche les émotes reçues dans le monde 2D (au-dessus de la voiture ciblée) ou en surimpression POV.
 * Liens : server/protocol/emotes.ts, client-table/view.ts, client-spectator/spectatorState.ts.
 */
import { EMOTES } from '../../server/protocol/emotes.js';
import type { Team } from '../../server/types.js';
import { TEAM_COLOR } from '../../client-table/view.js';
import { toScreen, type MapCamera } from '../../client-shared/raceMap/camera2d.js';
import type { CarPose } from '../../client-shared/raceMap/objects2d.js';
import type { ViewportSize } from '../camera/SpectatorCamera.js';
import type { SpectatorView } from '../spectatorState.js';

/** Dessine les bulles d'émotes animées sur le canvas spectateur. */
export function drawSpectatorEmotes(
  ctx: CanvasRenderingContext2D,
  view: SpectatorView,
  cars: Record<Team, CarPose>,
  cam2D: MapCamera | null,
  vp: ViewportSize,
  nowMs: number,
  reduced: boolean,
): void {
  if (!view.emotes.length) return;
  view.emotes = view.emotes.filter(item => nowMs - item.at < item.dur);

  for (const item of view.emotes) {
    const k = Math.max(0, Math.min(1, (nowMs - item.at) / item.dur));
    const alpha = k < 0.14 ? k / 0.14 : k > 0.72 ? (1 - k) / 0.28 : 1;
    const scale = k < 0.15 ? 0.6 + (k / 0.15) * 0.5 : 1;
    const rise = reduced ? 16 : k * 72;
    const wobble = reduced ? 0 : Math.sin(k * Math.PI * 3 + item.seed) * 12;
    const team: Team = item.target.startsWith('A') ? 'A' : 'B';
    const color = TEAM_COLOR[team];
    const symbol = EMOTES[item.emote];

    let sx = team === 'A' ? vp.w * 0.25 : vp.w * 0.75;
    let sy = vp.h * 0.75 - rise;
    if (cam2D && view.state?.track) {
      const p = toScreen(cam2D, cars[team].pos);
      sx = p.x + wobble;
      sy = p.y - 34 - rise;
    } else if (!cam2D) {
      if (team === view.followTeam) {
        sx = vp.w * 0.5 + wobble * 1.4;
        sy = vp.h * 0.24 - rise * 0.5;
      } else {
        sx = vp.w * 0.85 + wobble * 0.6;
        sy = vp.h * 0.28 - rise * 0.5;
      }
    }

    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(scale, scale);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#07111ee6';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.font = '24px system-ui, "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(symbol, 0, 1.5);
    ctx.restore();
  }
}
