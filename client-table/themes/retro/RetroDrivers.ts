/**
 * Dessine vus de dessus les deux pilotes parodiques assis dans leur kart : Marius et la princesse Brioche.
 * Liens : server/types.ts, client-shared/retroCast/brush.ts.
 * Référencé par client-table/themes/retro/RetroKart.ts.
 */
import type { Team } from '../../../server/types.js';
import { inked, oval, poly, stroke, type Ctx } from '../../../client-shared/retroCast/brush.js';

/** Tend les deux bras vers le volant et pose les gros gants blancs. */
function arms(c: Ctx, sleeve: string): void {
  for (const side of [-1, 1]) stroke(c, [-3, side * 4], [1, side * 5.8], [5, side * 3.7], 2.3, sleeve);
  stroke(c, [6.2, -4], [7.2, 0], [6.2, 4], 1.2);
  for (const side of [-1, 1]) oval(c, 5.8, side * 3.9, 1.6, 1.6, '#ffffff', .6);
}

/** Marius vu de dessus : salopette bleue, casquette à visière, gros nez et moustache qui dépassent. */
function plumber(c: Ctx, color: string): void {
  oval(c, -4.6, 0, 3.4, 5.4, color, .7);
  for (const side of [-1, 1]) stroke(c, [-5.6, side * 2.6], [-3.6, side * 2.7], [-1.8, side * 2.6], 1.5, '#2748c4');
  arms(c, color);
  for (const side of [-1, 1]) {
    oval(c, -2, side * 5.1, 1.5, 1.3, '#ffc99a', .6);
  }
  oval(c, .6, 0, 3.4, 4.2, '#ffc99a', .7);
  for (const side of [-1, 1]) oval(c, 4.1, side * 3, 1.7, 3.4, '#2b160d', .5, side * .55);
  oval(c, 5.6, 0, 2.7, 2.4, '#ffae84', .7);
  oval(c, .9, 0, 2.7, 4.5, color, .7);
  oval(c, -3.2, 0, 5, 5.2, color, .8);
  oval(c, -2.2, 0, 2.2, 2.2, '#ffffff', .6);
  stroke(c, [-3.2, 1], [-2.2, 0], [-1.1, -1], 1, '#c9372c');
  oval(c, -5, -2.7, 1.6, 1, '#ffffff88', 0);
}

/** La princesse Brioche vue de dessus : longue chevelure blonde au vent, couronne d’or et robe. */
function princess(c: Ctx, color: string): void {
  oval(c, -3.4, 0, 4.2, 6.6, color, .7);
  arms(c, '#ffd9b8');
  c.beginPath();
  c.moveTo(1.5, -4.2);
  c.bezierCurveTo(-3, -6.6, -6, -2.6, -9.6, -4.4);
  c.quadraticCurveTo(-7.8, -1.4, -10.6, 0);
  c.quadraticCurveTo(-7.8, 1.4, -9.6, 4.4);
  c.bezierCurveTo(-6, 2.6, -3, 6.6, 1.5, 4.2);
  c.closePath(); inked(c, '#ffd23c', .8);
  stroke(c, [-4, -2.2], [-6.5, -1.4], [-8.4, -3], .8, '#e59a18');
  stroke(c, [-4, 2.2], [-6.5, 1.4], [-8.4, 3], .8, '#e59a18');
  oval(c, .9, 0, 3.5, 3.9, '#ffd9b8', .7);
  oval(c, -1.6, 0, 4, 4.5, '#ffd23c', .8);
  for (const side of [-1, 1]) oval(c, 2.9, side * 1.6, .75, .95, '#2f7be8', 0);
  poly(c, [[-5.4, -3.2], [-.4, -2.6], [-2.2, -1.2], [1, 0], [-2.2, 1.2], [-.4, 2.6], [-5.4, 3.2]], '#ffb300', .7);
  oval(c, -3.6, 0, 1.5, 1.5, '#e8262b', .5);
}

/** Installe le personnage attitré de l’équipe : le plombier pour cyan, la princesse pour rose. */
export function paintDriver(c: Ctx, team: Team, color: string): void {
  if (team === 'A') plumber(c, color); else princess(c, color);
}
