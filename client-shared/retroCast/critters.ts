/**
 * Dessine les créatures animées du décor Rétro 64 : bloc grognon, plante vorace, râleurs et arbitre sur nuage.
 * Liens : client-shared/retroCast/brush.ts.
 * Référencé par client-table/themes/retro/RetroVenue.ts, client-shared/race3d/retro/retroCharacters.ts.
 */
import { eye, inked, oval, poly, stroke, TAU, type Ctx } from './brush.js';

/** Bloc de pierre vexé, hérissé de pointes, qui retombe lourdement sur son socle. */
export function paintGrumpBlock(c: Ctx): void {
  for (let i = 0; i < 4; i++) {
    c.save(); c.rotate(i * TAU / 4);
    for (const x of [-24, 0, 24]) poly(c, [[x - 10, -38], [x, -54], [x + 10, -38]], '#aeb6cc', 1.8);
    c.restore();
  }
  poly(c, [[-40, -40], [40, -40], [40, 40], [-40, 40]], '#7f89a8', 2.6);
  poly(c, [[-40, -40], [40, -40], [31, -31], [-31, -31]], '#b7c0da', 0);
  poly(c, [[40, -40], [40, 40], [31, 31], [31, -31]], '#59617c', 0);
  stroke(c, [-31, 20], [-24, 27], [-27, 34], 2, '#59617c');
  stroke(c, [20, -31], [28, -22], [24, -14], 2, '#59617c');
  for (const side of [-1, 1]) {
    eye(c, side * 15, -6, 9, 9, '#2b2f45');
    poly(c, [[side * 2, -9], [side * 29, -27], [side * 31, -17], [side * 4, -2]], '#39405a', 1.5);
  }
  poly(c, [[-22, 14], [22, 14], [26, 30], [-26, 30]], '#2b1c28', 2);
  for (let x = -19; x < 18; x += 9.5) { poly(c, [[x, 14], [x + 9, 14], [x + 4.5, 22]], '#fffdf2', 1); poly(c, [[x, 30], [x + 9, 30], [x + 4.5, 22]], '#fffdf2', 1); }
}

/** Tuyau vert à large collerette, vu de face. */
export function paintPipe(c: Ctx): void {
  poly(c, [[-24, 14], [24, 14], [24, 52], [-24, 52]], '#25a83a', 2.4);
  poly(c, [[-32, 0], [32, 0], [32, 17], [-32, 17]], '#2fc447', 2.4);
  for (const [x, top, height] of [[-24, 3, 11], [-17, 20, 29]] as const) { c.fillStyle = '#a4f08a'; c.fillRect(x, top, 6, height); }
  c.fillStyle = '#12742a'; c.fillRect(13, 3, 12, 11); c.fillRect(9, 20, 10, 29);
}

/** Plante vorace à tête rouge ; l’ouverture varie de 0, bouche close, à 1. */
export function paintPlant(c: Ctx, open: number): void {
  stroke(c, [0, 6], [-9, -10], [0, -24], 7, '#218a2c');
  for (const side of [-1, 1]) oval(c, side * 15, -4, 13, 6.5, '#35b53c', 1.8, side * -.45);
  const gape = .12 + open * .62;
  c.save(); c.translate(0, -36);
  for (const side of [-1, 1]) {
    c.save(); c.rotate(side * gape);
    c.beginPath(); c.arc(0, 0, 25, side < 0 ? Math.PI * .5 : Math.PI * 1.5, side < 0 ? Math.PI * 1.5 : Math.PI * .5); c.closePath(); inked(c, '#e8262b', 2.4);
    for (const [x, y, r] of [[13, -9, 5.4], [14, 11, 4.2], [5, -17, 3]] as const) oval(c, side * x, y, r, r, '#fffaf0', 0);
    for (let y = -19; y < 18; y += 9.5) poly(c, [[0, y], [-side * 6.5, y + 4.5], [0, y + 9]], '#fffdf2', 1.1);
    c.restore();
  }
  c.restore();
}

/** Petit champignon bougon qui fait les cent pas ; le pas alterne ses deux pieds. */
export function paintRaleur(c: Ctx, step: number): void {
  const lift = Math.sin(step) * 3;
  oval(c, -11, 19 - Math.max(0, lift), 10, 6, '#3d2314');
  oval(c, 11, 19 - Math.max(0, -lift), 10, 6, '#3d2314');
  oval(c, 0, 9, 11, 10, '#f0cd9c');
  c.beginPath(); c.moveTo(-23, 6); c.bezierCurveTo(-25, -14, -12, -26, 0, -26); c.bezierCurveTo(12, -26, 25, -14, 23, 6); c.quadraticCurveTo(0, 14, -23, 6); c.closePath(); inked(c, '#a85b28', 2.2);
  for (const side of [-1, 1]) {
    eye(c, side * 7, -5, 4.4, 6.4, '#1b1420');
    stroke(c, [side * 2, -9], [side * 9, -13], [side * 15, -17], 3.2);
  }
  stroke(c, [-8, 7], [0, 2], [8, 7], 2.2);
  for (const x of [-5.5, 5.5]) poly(c, [[x - 2.2, 5], [x, .5], [x + 2.2, 5]], '#fffdf2', 1);
}

/** Compose le nuage souriant qui porte l’arbitre. */
function cloud(c: Ctx): void {
  const puffs = [[-24, 17, 17], [24, 17, 17], [0, 25, 22], [-11, 12, 17], [12, 12, 17]] as const;
  for (const [x, y, r] of puffs) oval(c, x, y, r + 2.4, r + 2.4, '#1b1420', 0);
  for (const [x, y, r] of puffs) oval(c, x, y, r, r, '#ffffff', 0);
  for (const x of [-9, 9]) oval(c, x, 19, 3, 5.4, '#1b1420', 0);
  stroke(c, [-11, 30], [0, 38], [11, 30], 2.4);
}

/** Père Nimbus, vieille tortue à lunettes qui donne le départ depuis son nuage avec un feu au bout d’une perche. */
export function paintReferee(c: Ctx, swing: number): void {
  oval(c, 0, -3, 15, 16, '#3a9a42');
  oval(c, 0, -27, 15, 15, '#f4d06a');
  for (const x of [-6.5, 6.5]) { oval(c, x, -29, 6.4, 6.4, '#dff4ff', 2.2); oval(c, x, -28, 2, 2.6, '#1b1420', 0); }
  stroke(c, [-1, -30], [0, -32], [1, -30], 2);
  stroke(c, [-7, -17], [0, -13], [7, -17], 2);
  stroke(c, [-3, -42], [1, -52], [9, -49], 3, '#fffdf2');
  stroke(c, [12, -7], [26, -28], [44, -37], 3, '#8a5230');
  c.save(); c.translate(44, -37); c.rotate(swing);
  stroke(c, [0, 0], [0, 7], [0, 14], 1.2);
  poly(c, [[-8, 14], [8, 14], [8, 56], [-8, 56]], '#2b2735', 2);
  for (const [y, color] of [[22, '#ff4b3a'], [35, '#ffd93b'], [48, '#4be05a']] as const) oval(c, 0, y, 5.2, 5.2, color, 1.2);
  c.restore();
  cloud(c);
}
