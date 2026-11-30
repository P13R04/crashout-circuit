/**
 * Dessine les portraits de face des seconds rôles parodiques : Champignol, Glouton, Bougon et Gros Bernard.
 * Chaque portrait tient dans un rayon d’environ 50 unités autour de l’origine.
 * Liens : client-shared/retroCast/brush.ts.
 * Référencé par client-shared/retroCast/cast.ts.
 */
import { eye, inked, oval, poly, stroke, type Ctx } from './brush.js';

/** Champignol, supporter surexcité au chapeau à pois, qui crie plus qu’il ne parle. */
export function paintChampignol(c: Ctx): void {
  oval(c, 0, 40, 22, 17, '#2748c4');
  poly(c, [[-9, 27], [9, 27], [6, 54], [-6, 54]], '#fff1d8');
  for (const x of [-16, 16]) stroke(c, [x, 28], [x * .8, 40], [x * .75, 52], 3, '#ffd93b');
  oval(c, 0, 15, 22, 20, '#ffe0c0');
  for (const x of [-8, 8]) { oval(c, x, 11, 3.4, 6.6, '#1b1420', 0); oval(c, x - 1, 8.6, 1.2, 2, '#ffffff', 0); }
  oval(c, 0, 25, 9, 7, '#8c1f2b', 1.5); oval(c, 0, 28.5, 5.5, 3, '#ff7b86', 0);
  c.beginPath();
  c.moveTo(-44, 2);
  c.bezierCurveTo(-52, -56, 52, -56, 44, 2);
  c.quadraticCurveTo(36, 13, 22, 5);
  c.quadraticCurveTo(0, -7, -22, 5);
  c.quadraticCurveTo(-36, 13, -44, 2);
  c.closePath(); inked(c, '#fffaf0', 2.4);
  oval(c, 0, -25, 15, 14, '#e8262b', 1.5);
  for (const side of [-1, 1]) oval(c, side * 33, -8, 9, 11, '#e8262b', 1.5, side * .35);
}

/** Glouton, dinosaure vert qui avale tout ce qui dépasse de son assiette. */
export function paintGlouton(c: Ctx): void {
  for (const [x, y] of [[-26, -20], [-33, -5], [-34, 12]] as const) oval(c, x, y, 9, 7, '#ff7a1f');
  oval(c, 4, 38, 22, 18, '#3fb83c'); oval(c, 8, 42, 13, 14, '#fff8e4', 1.5);
  oval(c, -2, -6, 29, 28, '#4cc943');
  for (const x of [-11, 10]) { oval(c, x, -32, 11, 15, '#4cc943'); eye(c, x, -31, 7.4, 11, '#1f6fd0'); }
  oval(c, 12, 8, 33, 21, '#5fd652');
  for (const x of [20, 33]) oval(c, x, -2, 2.4, 3.2, '#1f6a2a', 0);
  oval(c, -6, 17, 16, 12, '#fffaf0', 1.5);
  stroke(c, [-8, 14], [14, 30], [38, 11], 2.6);
  oval(c, 25, 29, 7, 12, '#ff5c74', 1.8, -.35);
  stroke(c, [23, 22], [25, 29], [27, 35], 1.4, '#a81f3c');
}

/** Pose les cornes, la crinière rousse et la carapace à pointes du roi Bougon. */
function bougonMane(c: Ctx): void {
  oval(c, 0, 30, 44, 24, '#2f8a37');
  for (const [x, y] of [[-35, 22], [35, 22], [-24, 42], [24, 42]] as const) {
    poly(c, [[x - 6, y + 4], [x + (x < 0 ? -9 : 9), y - 12], [x + 6, y + 4]], '#fff3d0', 1.8);
  }
  for (const side of [-1, 1]) poly(c, [[side * 18, -22], [side * 45, -33], [side * 39, -50], [side * 32, -35], [side * 10, -30]], '#fff3d0');
  poly(c, [[-30, -8], [-24, -34], [-14, -26], [-8, -50], [1, -31], [12, -46], [16, -26], [27, -34], [30, -8]], '#ff6a1f');
}

/** Bougon, roi à carapace qui râle avant même le départ. */
export function paintBougon(c: Ctx): void {
  bougonMane(c);
  oval(c, 0, -2, 27, 25, '#f2c23c');
  poly(c, [[-26, -9], [-18, -25], [0, -20], [18, -25], [26, -9], [0, -4]], '#4a9a3a');
  for (const side of [-1, 1]) {
    eye(c, side * 10, -5, 6, 6.4, '#c81f1f');
    poly(c, [[side * 1, -7], [side * 20, -20], [side * 21, -12], [side * 3, -3]], '#d9441a', 1.5);
  }
  oval(c, 0, 16, 25, 16, '#ffe0a0');
  for (const x of [-6, 6]) oval(c, x, 8, 2.6, 2, '#7a4a14', 0);
  c.beginPath(); c.moveTo(-18, 16); c.quadraticCurveTo(0, 10, 18, 16); c.quadraticCurveTo(0, 36, -18, 16); c.closePath(); inked(c, '#7a1a24', 2);
  for (const x of [-12, 12]) poly(c, [[x - 4, 15], [x, 24], [x + 4, 14]], '#ffffff', 1.2);
  poly(c, [[-20, 31], [20, 31], [17, 38], [-17, 38]], '#26202c', 1.5);
  for (const x of [-12, 0, 12]) poly(c, [[x - 3.4, 38], [x, 30], [x + 3.4, 38]], '#d9dde6', 1.2);
}

/** Gros Bernard, gorille costaud et très fier de sa cravate à banane. */
export function paintBernard(c: Ctx): void {
  oval(c, 0, 40, 40, 22, '#7a4320'); oval(c, 0, 40, 21, 17, '#d9a066', 1.5);
  for (const x of [-30, 30]) { oval(c, x, -6, 9, 11, '#7a4320'); oval(c, x, -6, 4.5, 6.5, '#d9a066', 0); }
  oval(c, 0, -8, 29, 29, '#7a4320');
  poly(c, [[-8, -32], [2, -50], [5, -38], [14, -45], [10, -30]], '#7a4320');
  for (const x of [-10, 10]) oval(c, x, -9, 12.5, 13, '#d9a066', 0);
  for (const x of [-8, 8]) eye(c, x, -11, 5.4, 7, '#3b2110');
  stroke(c, [-20, -21], [0, -14], [20, -21], 5, '#57290f');
  oval(c, 0, 13, 27, 18, '#e9b47c');
  for (const x of [-6, 6]) oval(c, x, 6, 3.4, 2.4, '#57290f', 0);
  stroke(c, [-17, 16], [0, 31], [17, 16], 2.8);
  poly(c, [[-5, 31], [5, 31], [10, 50], [0, 57], [-10, 50]], '#e8262b', 1.8);
  stroke(c, [-4, 40], [-3, 50], [5, 47], 3.6, '#ffd93b');
}
