/**
 * Affiche les émotes reçues des spectateurs au-dessus des voitures et devant les postes concernés sur la table.
 * Liens : server/protocol/emotes.ts, server/layout.ts, client-table/view.ts, client-table/renderer/Renderer.ts.
 */
import { EMOTES } from '../../server/protocol/emotes.js';
import { localToWorld, panelOf, type Role } from '../../server/layout.js';
import type { Team } from '../../server/types.js';
import { TEAM_COLOR, type FloatingEmote, type View } from '../view.js';
import type { Ctx } from './rendererTypes.js';

/** Déduit l'équipe visée par une cible d'émote. */
function targetTeam(target: FloatingEmote['target']): Team {
  return target.startsWith('A') ? 'A' : 'B';
}

/** Extrait le rôle éventuel lorsqu'une émote vise un poste précis. */
function targetRole(target: FloatingEmote['target']): Role | null {
  if (target.endsWith('-pilot')) return 'pilot';
  if (target.endsWith('-copilot')) return 'copilot';
  return null;
}

/** Dessine une bulle d'émote lisible avec halo d'équipe. */
function drawBadge(ctx: Ctx, x: number, y: number, rot: number, symbol: string, color: string, alpha: number, scale: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#07111ee0';
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.font = '28px system-ui, "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(symbol, 0, 2);
  ctx.restore();
}

/** Met à jour et dessine toutes les émotes encore actives sur la table. */
export function drawEmotes(ctx: Ctx, view: View, nowMs = performance.now()): void {
  if (!view.emotes.length) return;
  view.emotes = view.emotes.filter(item => nowMs - item.start < item.dur);
  const state = view.state;
  const onTrack = !!state && ['READY', 'RACE', 'PAUSED'].includes(state.phase);

  for (const item of view.emotes) {
    const k = Math.max(0, Math.min(1, (nowMs - item.start) / item.dur));
    const alpha = k < 0.14 ? k / 0.14 : k > 0.72 ? (1 - k) / 0.28 : 1;
    const scale = k < 0.14 ? 0.55 + (k / 0.14) * 0.55 : 1 + Math.sin(k * Math.PI) * 0.08;
    const rise = view.reducedMotion ? 16 : k * 64;
    const wobble = view.reducedMotion ? 0 : Math.sin(k * Math.PI * 3 + item.seed) * 10;
    const team = targetTeam(item.target);
    const role = targetRole(item.target);
    const color = TEAM_COLOR[team];
    const symbol = EMOTES[item.emote];

    if (onTrack && state && !state.cars[team].disabled) {
      const car = state.cars[team];
      drawBadge(ctx, car.pos.x + wobble, car.pos.y - 44 - rise * 0.75, 0, symbol, color, alpha, role ? scale * 0.85 : scale);
    }

    if (role || !onTrack || !state || state.cars[team].disabled) {
      const panel = panelOf(team, role ?? 'pilot');
      const offsetX = ((item.seed % 5) - 2) * 26 + wobble * 0.5;
      const anchor = localToWorld(panel, offsetX, -104 - rise);
      drawBadge(ctx, anchor.x, anchor.y, panel.rot, symbol, color, alpha, scale);
    }
  }
}
