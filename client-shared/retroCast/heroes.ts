/**
 * Dessine les portraits de face des deux pilotes parodiques : Marius le plombier et la princesse Brioche.
 * Chaque portrait tient dans un rayon d’environ 50 unités autour de l’origine.
 * Liens : client-shared/retroCast/brush.ts.
 * Référencé par client-shared/retroCast/cast.ts.
 */
import { eye, inked, oval, poly, stroke, type Ctx } from './brush.js';

const SKIN = '#ffc99a';

/** Dessine la salopette, les épaules à la couleur de l’équipe et les gros boutons jaunes. */
function overalls(c: Ctx, team: string): void {
  oval(c, 0, 44, 36, 20, team);
  poly(c, [[-18, 52], [-15, 27], [15, 27], [18, 52]], '#2748c4');
  for (const x of [-10, 10]) { oval(c, x, 37, 4.2, 4.2, '#ffd93b', 1.5); oval(c, x - 1.2, 35.8, 1.2, 1.2, '#fff6b0', 0); }
}

/** Compose la tête ronde, les oreilles, les favoris et le regard sous de gros sourcils. */
function plumberFace(c: Ctx): void {
  for (const x of [-27, 27]) { oval(c, x, 3, 7, 9, SKIN); oval(c, x, 3, 3, 4.5, '#eda878', 0); }
  oval(c, 0, 2, 27, 26, SKIN);
  for (const side of [-1, 1]) {
    poly(c, [[side * 26, -12], [side * 18, -10], [side * 20, 5], [side * 24, 12], [side * 28, 2]], '#4a2616');
    eye(c, side * 8, -5, 5.6, 8.6, '#2f7be8');
    stroke(c, [side * 3, -15], [side * 10, -20], [side * 17, -14], 3.4, '#2b160d');
  }
}

/** Étale la moustache démesurée à festons, signature de la parodie, sous un nez en patate. */
function moustache(c: Ctx): void {
  c.beginPath();
  c.moveTo(0, 12);
  c.bezierCurveTo(14, 5, 28, 9, 40, 1);
  c.bezierCurveTo(40, 14, 34, 18, 29, 16);
  c.quadraticCurveTo(27, 25, 19, 21);
  c.quadraticCurveTo(14, 29, 8, 22);
  c.quadraticCurveTo(3, 27, 0, 20);
  c.quadraticCurveTo(-3, 27, -8, 22);
  c.quadraticCurveTo(-14, 29, -19, 21);
  c.quadraticCurveTo(-27, 25, -29, 16);
  c.bezierCurveTo(-34, 18, -40, 14, -40, 1);
  c.bezierCurveTo(-28, 9, -14, 5, 0, 12);
  c.closePath(); inked(c, '#2b160d', 1.5);
  oval(c, 0, 8, 12.5, 10, '#ffae84');
  oval(c, -4, 4.5, 4, 2.6, '#ffd6bd', 0);
}

/** Visse la casquette bombée, sa visière et son écusson à clé à molette. */
function cap(c: Ctx, team: string): void {
  c.beginPath();
  c.moveTo(-29, -13);
  c.bezierCurveTo(-34, -52, 34, -52, 29, -13);
  c.quadraticCurveTo(0, -24, -29, -13);
  c.closePath(); inked(c, team, 2);
  stroke(c, [-21, -33], [-12, -43], [2, -43], 3, '#ffffff77');
  c.beginPath();
  c.moveTo(-28, -13);
  c.quadraticCurveTo(0, -27, 28, -13);
  c.quadraticCurveTo(0, -17, -28, -13);
  c.closePath(); inked(c, team, 2);
  oval(c, 0, -31, 9.5, 9, '#ffffff', 1.5);
  stroke(c, [-4, -27], [0, -31], [3, -34], 3.2, '#c9372c');
  oval(c, 3.4, -34.4, 3.4, 3.4, '#c9372c', 0);
  poly(c, [[3.4, -34.4], [4.6, -39.4], [8.4, -35.6]], '#ffffff', 0);
}

/** Dessine Marius, plombier râleur au grand cœur, casquette à la couleur de son équipe. */
export function paintMarius(c: Ctx, team: string): void {
  overalls(c, team);
  plumberFace(c);
  stroke(c, [-8, 25], [0, 33], [8, 25], 2.6);
  moustache(c);
  cap(c, team);
}

/** Déroule la grande chevelure blonde qui retombe derrière les épaules. */
function hair(c: Ctx): void {
  c.beginPath();
  c.moveTo(0, -34);
  c.bezierCurveTo(38, -36, 36, 4, 34, 18);
  c.bezierCurveTo(44, 30, 40, 42, 26, 44);
  c.quadraticCurveTo(30, 34, 20, 28);
  c.lineTo(-20, 28);
  c.quadraticCurveTo(-30, 34, -26, 44);
  c.bezierCurveTo(-40, 42, -44, 30, -34, 18);
  c.bezierCurveTo(-36, 4, -38, -36, 0, -34);
  c.closePath(); inked(c, '#ffd23c', 2);
  stroke(c, [-29, -2], [-32, 22], [-36, 33], 2.4, '#e59a18');
  stroke(c, [29, -2], [32, 22], [36, 33], 2.4, '#e59a18');
}

/** Habille la princesse d’une robe à manches ballons et d’un bijou bleu. */
function gown(c: Ctx, team: string): void {
  for (const x of [-24, 24]) { oval(c, x, 38, 14, 12, team); stroke(c, [x - 7, 33], [x, 29], [x + 7, 33], 2.4, '#ffffff99'); }
  poly(c, [[-19, 54], [-13, 27], [13, 27], [19, 54]], team);
  stroke(c, [-13, 29], [0, 39], [13, 29], 3, '#ffffff');
  oval(c, 0, 40, 4.6, 5.4, '#2f7be8', 1.5); oval(c, -1.4, 38.4, 1.4, 1.8, '#bfe3ff', 0);
}

/** Dessine le visage, la frange, les longs cils et le sourire. */
function princessFace(c: Ctx): void {
  oval(c, 0, 2, 22, 24, '#ffd9b8');
  for (const side of [-1, 1]) {
    eye(c, side * 8.5, 1, 5, 7.4, '#2f7be8');
    stroke(c, [side * 3, -5], [side * 9, -11], [side * 15.5, -6], 2.4);
    for (const dx of [11.5, 13.8]) stroke(c, [side * dx, -6], [side * (dx + 2), -9], [side * (dx + 4.5), -9.5], 1.4);
    oval(c, side * 14, 11, 4.4, 2.8, '#ff8fa866', 0);
    oval(c, side * 23.5, 12, 3.6, 4.6, '#2f7be8', 1.4);
  }
  stroke(c, [-1.5, 10], [0, 12], [1.8, 10], 1.6, '#c9785a');
  poly(c, [[-6.5, 16], [-2, 14.6], [0, 16], [2, 14.6], [6.5, 16], [0, 21]], '#e8365f', 1.2);
  c.beginPath();
  c.moveTo(-23, -2);
  c.bezierCurveTo(-24, -30, 18, -32, 23, -4);
  c.quadraticCurveTo(13, -9, 9, -18);
  c.quadraticCurveTo(-2, -5, -23, -2);
  c.closePath(); inked(c, '#ffd23c', 2);
}

/** Pose la couronne d’or surmontée d’une brioche dorée, clin d’œil de la parodie. */
function crown(c: Ctx): void {
  poly(c, [[-15, -25], [-17, -43], [-8, -35], [0, -46], [8, -35], [17, -43], [15, -25]], '#ffc31f');
  for (const [x, color] of [[-8, '#e8262b'], [0, '#2f7be8'], [8, '#e8262b']] as const) oval(c, x, -30, 2.7, 3.2, color, 1.2);
  oval(c, 0, -48, 9, 6, '#d98a2b', 1.5); oval(c, 0, -54, 5, 4.4, '#e9a23c', 1.5);
  oval(c, -3, -50, 3, 1.6, '#ffd690', 0);
}

/** Dessine la princesse Brioche, qui conduit aussi vite qu’elle cuit. */
export function paintBrioche(c: Ctx, team: string): void {
  hair(c);
  gown(c, team);
  princessFace(c);
  crown(c);
}
