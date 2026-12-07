/**
 * Fournit les primitives de dessin à gros contour partagées par les personnages parodiques du thème Rétro 64.
 * Référencé par les autres modules de client-shared/retroCast/ et client-table/themes/retro/.
 */

/** Désigne le contexte Canvas 2D partagé par les fonctions de dessin du module. */
export type Ctx = CanvasRenderingContext2D;
export const TAU = Math.PI * 2;
export const INK = '#1b1420';

/** Remplit puis cerne le chemin courant ; une épaisseur nulle supprime le contour. */
export function inked(c: Ctx, fill: string, line: number): void {
  c.fillStyle = fill; c.fill();
  if (line > 0) { c.strokeStyle = INK; c.lineWidth = line; c.stroke(); }
}

/** Dessine un ovale cerné, éventuellement incliné. */
export function oval(c: Ctx, x: number, y: number, rx: number, ry: number, fill: string, line = 2, tilt = 0): void {
  c.beginPath(); c.ellipse(x, y, rx, ry, tilt, 0, TAU); inked(c, fill, line);
}

/** Dessine un polygone cerné à partir de ses sommets. */
export function poly(c: Ctx, points: readonly (readonly [number, number])[], fill: string, line = 2): void {
  c.beginPath();
  /** Relie les sommets successifs du polygone. */
  points.forEach(([x, y], i) => { if (i) c.lineTo(x, y); else c.moveTo(x, y); });
  c.closePath(); inked(c, fill, line);
}

/** Trace une courbe d’un seul tenant, pour les sourires, les sourcils et les cils. */
export function stroke(c: Ctx, from: readonly [number, number], bend: readonly [number, number],
  to: readonly [number, number], width: number, color = INK): void {
  c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round';
  c.beginPath(); c.moveTo(from[0], from[1]); c.quadraticCurveTo(bend[0], bend[1], to[0], to[1]); c.stroke();
}

/** Dessine un grand œil brillant de dessin animé avec son iris. */
export function eye(c: Ctx, x: number, y: number, rx: number, ry: number, iris: string): void {
  oval(c, x, y, rx, ry, '#ffffff', 1.5);
  oval(c, x, y + ry * .14, rx * .62, ry * .64, iris, 0);
  oval(c, x, y + ry * .2, rx * .32, ry * .36, INK, 0);
  oval(c, x - rx * .22, y - ry * .14, rx * .22, ry * .18, '#ffffff', 0);
}
