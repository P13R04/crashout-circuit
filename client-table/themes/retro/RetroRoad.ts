/**
 * Peint la piste du thème Rétro 64 : bas-côtés de terre, bitume à gros pixels, grands vibreurs et départ.
 * Liens : server/types.ts, client-table/themes/RaceGrid.ts, client-table/themes/retro/RetroPixels.ts.
 * Référencé par client-table/themes/circuit/CircuitTrack.ts.
 */
import type { TrackGeometry } from '../../../server/types.js';
import { racingGrid } from '../RaceGrid.js';
import { pixelWash } from './RetroPixels.js';

/** Désigne le contexte Canvas 2D partagé par les fonctions de dessin du module. */
type Ctx = CanvasRenderingContext2D;
/** Dessine une bande élargie autour de la ligne centrale, fournie par le cache de piste. */
export type Band = (ctx: Ctx, color: string, extra: number) => void;

const ASPHALT = ['#00000000', '#00000000', '#ffffff16', '#0000001c', '#2a1f5014'];

/** Trace la ligne parallèle à la piste située à la fraction demandée de sa demi-largeur. */
function lane(surface: Ctx, track: TrackGeometry, ratio: number): void {
  const c = track.centerline, n = c.length;
  surface.beginPath();
  /** Décale chaque point le long de la normale locale de la piste. */
  c.forEach((p, i) => {
    const a = c[(i - 1 + n) % n], b = c[(i + 1) % n], d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const offset = ratio * track.widths[i] / 2;
    const x = p.x - (b.y - a.y) / d * offset, y = p.y + (b.x - a.x) / d * offset;
    if (i) surface.lineTo(x, y); else surface.moveTo(x, y);
  });
  surface.closePath();
}

/** Peint le bitume sur sa couche de masque pour que les détails ne dépassent jamais de la chaussée. */
function asphalt(surface: Ctx, track: TrackGeometry, band: Band): void {
  band(surface, '#7d7f8c', 0);
  surface.globalCompositeOperation = 'source-atop';
  pixelWash(surface, 'asphalt', 4, ASPHALT);
  surface.lineJoin = 'round';
  for (const ratio of [-.42, .42]) {
    lane(surface, track, ratio);
    surface.strokeStyle = '#3d3b4c33'; surface.lineWidth = 9; surface.stroke();
  }
  lane(surface, track, 0);
  surface.strokeStyle = '#ffe9a066'; surface.lineWidth = 3; surface.setLineDash([22, 26]); surface.stroke();
  surface.setLineDash([]);
  surface.strokeStyle = '#fffdf0cc'; surface.lineWidth = 2;
  for (const points of racingGrid(track)) {
    surface.beginPath();
    /** Relie les points d’une case de la grille de départ. */
    points.forEach((p, i) => { if (i) surface.lineTo(p.x, p.y); else surface.moveTo(p.x, p.y); });
    surface.stroke();
  }
  surface.globalCompositeOperation = 'source-over';
}

/** Pose les gros vibreurs rouges et blancs avec leur liseré sombre et leur reflet. */
function curbs(ctx: Ctx, edges: Path2D[]): void {
  ctx.lineCap = 'butt'; ctx.lineJoin = 'round';
  for (const edge of edges) {
    ctx.setLineDash([]);
    ctx.strokeStyle = '#3b2a2c'; ctx.lineWidth = 17; ctx.stroke(edge);
    ctx.strokeStyle = '#fff8ea'; ctx.lineWidth = 13; ctx.stroke(edge);
    ctx.strokeStyle = '#e8262b'; ctx.setLineDash([22, 22]); ctx.stroke(edge); ctx.setLineDash([]);
    ctx.strokeStyle = '#ffffff4d'; ctx.lineWidth = 2.5; ctx.stroke(edge);
  }
}

/** Compose les bas-côtés, le bitume masqué puis les vibreurs de la couche de piste statique. */
export function paintRetroRoad(ctx: Ctx, surface: Ctx, track: TrackGeometry, edges: Path2D[], band: Band): void {
  ctx.save(); ctx.translate(3, 8); band(ctx, '#11331c66', 30); ctx.restore();
  band(ctx, '#8a5a2e', 26);
  band(ctx, '#d9a858', 20);
  asphalt(surface, track, band);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(surface.canvas, 0, 0); ctx.restore();
  curbs(ctx, edges);
}

/** Plante un poteau de départ coiffé d’un petit fanion à damier. */
function startPost(ctx: Ctx, x: number, side: number): void {
  ctx.save(); ctx.translate(x, 0); ctx.scale(side, 1);
  ctx.fillStyle = '#2a1d1d55'; ctx.beginPath(); ctx.ellipse(4, 7, 11, 7, 0, 0, Math.PI * 2); ctx.fill();
  for (let col = 0; col < 4; col++) for (let row = 0; row < 3; row++) {
    ctx.fillStyle = (col + row) % 2 ? '#1b1820' : '#fffdf2';
    ctx.fillRect(4 + col * 5, -15 + row * 5, 5, 5);
  }
  for (const [radius, color] of [[8, '#1b1820'], [6.5, '#ffd93b'], [3.5, '#e8262b']] as const) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

/** Dessine un grand damier de départ à trois rangées et ses deux poteaux hors de la chaussée. */
export function paintRetroFinish(ctx: Ctx, angle: number, x: number, y: number, half: number): void {
  const cells = Math.max(2, Math.round(half * 2 / 11)), size = half * 2 / cells;
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = '#1b1820'; ctx.fillRect(-half, -18, half * 2, 36);
  for (let col = 0; col < cells; col++) for (let row = 0; row < 3; row++) {
    ctx.fillStyle = (col + row) % 2 ? '#1b1820' : '#fffdf2';
    ctx.fillRect(-half + col * size, -16.5 + row * 11, size, 11);
  }
  for (const side of [-1, 1]) startPost(ctx, side * (half + 17), side);
  ctx.restore();
}
