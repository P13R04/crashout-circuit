/**
 * Dessine les grands repères du décor Rétro 64 : le château, les panneaux de personnages et les tuyaux.
 * Liens : client-shared/retroCast/cast.ts, client-shared/retroCast/critters.ts.
 * Référencé par client-table/themes/retro/RetroVenue.ts.
 */
import { oval, poly, stroke, type Ctx } from '../../../client-shared/retroCast/brush.js';
import { paintMedallion } from '../../../client-shared/retroCast/cast.js';
import { paintPipe } from '../../../client-shared/retroCast/critters.js';

/** Élève une tour crénelée coiffée d’un toit conique rouge et de son fanion. */
function tower(c: Ctx, x: number, top: number, width: number, bottom: number): void {
  const half = width / 2;
  poly(c, [[x - half, top], [x + half, top], [x + half, bottom], [x - half, bottom]], '#fff0dc', 2.2);
  c.fillStyle = '#e8c9a8'; c.fillRect(x + half - 8, top + 2, 6, bottom - top - 4);
  poly(c, [[x - half - 7, top + 2], [x, top - width * 1.05], [x + half + 7, top + 2]], '#e8434a', 2.2);
  stroke(c, [x - half * .45, top - 5], [x - 5, top - width * .55], [x - 2, top - width * .78], 3, '#ff8a8f');
  stroke(c, [x, top - width * 1.05], [x, top - width * 1.2], [x, top - width * 1.38], 2);
  poly(c, [[x, top - width * 1.38], [x + 15, top - width * 1.28], [x, top - width * 1.18]], '#ffd93b', 1.4);
  oval(c, x, top + 19, 5, 8, '#3a4fa8', 1.6);
}

/** Construit le château de la princesse, avec son vitrail rond et son pont de pierre. */
export function paintCastle(c: Ctx): void {
  oval(c, 8, 62, 112, 30, '#0f3d1d55', 0);
  oval(c, 0, 56, 108, 28, '#e2b765', 0);
  tower(c, -72, -18, 32, 54);
  tower(c, 72, -18, 32, 54);
  poly(c, [[-62, 4], [62, 4], [62, 58], [-62, 58]], '#ffdfc4', 2.4);
  for (let x = -62; x < 56; x += 20) poly(c, [[x, 4], [x, -6], [x + 11, -6], [x + 11, 4]], '#ffdfc4', 1.8);
  tower(c, 0, -34, 46, 24);
  // Le vitrail rend hommage à la propriétaire des lieux.
  c.save(); c.translate(0, 4); c.scale(.3, .3); paintMedallion(c, 1); c.restore();
  c.beginPath(); c.moveTo(-17, 58); c.lineTo(-17, 40); c.quadraticCurveTo(0, 22, 17, 40); c.lineTo(17, 58); c.closePath();
  c.fillStyle = '#7a4320'; c.fill(); c.strokeStyle = '#1b1420'; c.lineWidth = 2.4; c.stroke();
  poly(c, [[-13, 58], [13, 58], [24, 82], [-24, 82]], '#c9c2d4', 1.8);
  for (const y of [66, 74]) stroke(c, [-17, y], [0, y], [17, y], 1.4, '#8a8396');
  for (const x of [-44, 44]) { oval(c, x, 31, 7, 11, '#3a4fa8', 1.8); stroke(c, [x, 21], [x, 31], [x, 41], 1.4, '#ffd93b'); }
}

/** Plante un panneau publicitaire rond sur ses deux poteaux, avec le portrait demandé. */
export function paintBillboard(c: Ctx, index: number): void {
  for (const x of [-44, 44]) poly(c, [[x - 6, 28], [x + 6, 28], [x + 6, 88], [x - 6, 88]], '#7a4320', 2);
  paintMedallion(c, index);
}

/** Met les deux pilotes vedettes côte à côte au-dessus d’une banderole à damier. */
export function paintHeroes(c: Ctx): void {
  for (const [x, index] of [[-72, 0], [72, 1]] as const) {
    c.save(); c.translate(x, -8); c.scale(.93, .93); paintBillboard(c, index); c.restore();
  }
  poly(c, [[-124, 60], [124, 60], [124, 84], [-124, 84]], '#fffdf2', 2.4);
  for (let col = 0; col < 24; col++) for (let row = 0; row < 2; row++) {
    if ((col + row) % 2) { c.fillStyle = '#1b1820'; c.fillRect(-120 + col * 10, 62 + row * 10, 10, 10); }
  }
}

/** Dispose le grand tuyau de la plante et deux petits tuyaux sur un carré de terre. */
export function paintPipes(c: Ctx): void {
  oval(c, 4, 66, 92, 24, '#0f3d1d55', 0);
  oval(c, 0, 62, 88, 22, '#d9a858', 0);
  for (const x of [-58, 58]) { c.save(); c.translate(x, 36); c.scale(.62, .62); paintPipe(c); c.restore(); }
  c.save(); c.translate(0, 14); paintPipe(c); c.restore();
}

/** Pose le socle fissuré sur lequel le bloc grognon vient s’écraser. */
export function paintBlockBase(c: Ctx): void {
  oval(c, 0, 48, 74, 22, '#8a5a2e', 0);
  oval(c, 0, 45, 66, 18, '#c9a877', 0);
  for (const side of [-1, 1]) {
    stroke(c, [side * 30, 47], [side * 52, 52], [side * 72, 46], 2.2, '#6b4522');
    stroke(c, [side * 44, 50], [side * 50, 60], [side * 62, 62], 1.8, '#6b4522');
  }
}
