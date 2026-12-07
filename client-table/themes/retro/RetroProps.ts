/**
 * Dessine les objets de paysage du thème Rétro 64 : arbres boules, étang et montgolfière.
 * Liens : client-table/themes/neon/neon.ts.
 * Référencé par client-table/themes/retro/RetroVenue.ts.
 */
import { noise } from '../neon/neon.js';

/** Désigne le contexte Canvas 2D partagé par les fonctions de dessin du module. */
type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

/** Dessine une ellipse pleine. */
export function blob(c: Ctx, x: number, y: number, rx: number, ry: number, fill: string): void {
  c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill();
}

/** Dessine un arbre boule à trois tons avec son ombre portée. */
export function tree(c: Ctx, x: number, y: number, radius: number): void {
  blob(c, x + radius * .35, y + radius * .5, radius, radius * .72, '#0f3d1d66');
  blob(c, x, y, radius, radius, '#17501f');
  blob(c, x - radius * .08, y - radius * .1, radius * .86, radius * .84, '#25832c');
  blob(c, x - radius * .28, y - radius * .3, radius * .5, radius * .46, '#4cc03c');
  blob(c, x - radius * .4, y - radius * .44, radius * .2, radius * .17, '#a6ee62');
}

/** Rassemble quelques arbres de tailles variées et des touffes de fleurs. */
export function grove(c: Ctx, seed: number): void {
  for (let i = 0; i < 26; i++) {
    const x = (noise(seed * 41 + i) - .5) * 170, y = (noise(seed * 67 + i) - .5) * 150;
    blob(c, x, y, 2.6, 2.6, ['#fff35c', '#ffffff', '#ff6b8e'][i % 3]);
    blob(c, x, y, 1, 1, '#e07b19');
  }
  for (const [x, y, r] of [[-38, -26, 29], [34, -34, 23], [6, 8, 34], [-44, 36, 21], [45, 34, 26]] as const) {
    tree(c, x, y, r * (.9 + noise(seed + x) * .2));
  }
}

/** Creuse un étang à berge de sable avec ses nénuphars et ses rochers. */
export function pond(c: Ctx): void {
  blob(c, 0, 0, 92, 66, '#8a5a2e');
  blob(c, 0, -2, 87, 61, '#e2b765');
  blob(c, 0, 0, 74, 49, '#1d6fc4');
  blob(c, -6, -5, 62, 39, '#38a6e8');
  blob(c, -24, -18, 24, 8, '#a5e4ff99');
  for (const [x, y] of [[28, 10], [40, -6], [-30, 20]] as const) {
    blob(c, x, y, 9, 7, '#2f9a3a');
    blob(c, x - 1, y - 1, 3, 2.5, '#ff9ec0');
  }
  for (const [x, y, r] of [[-74, 36, 12], [-60, 47, 8], [78, -30, 10]] as const) {
    blob(c, x, y, r, r * .8, '#6c6674'); blob(c, x - 2, y - 2, r * .6, r * .45, '#b8b2bd');
  }
}

/** Trace l’aire d’envol ronde qui reçoit la montgolfière. */
export function launchPad(c: Ctx): void {
  blob(c, 0, 0, 74, 74, '#8a5a2e'); blob(c, 0, 0, 68, 68, '#e2b765');
  c.strokeStyle = '#fff8ea'; c.lineWidth = 5; c.setLineDash([14, 10]);
  c.beginPath(); c.arc(0, 0, 54, 0, TAU); c.stroke(); c.setLineDash([]);
}

/** Dessine la montgolfière à fuseaux colorés vue de dessus ; sa position est animée par le décor. */
export function balloon(c: Ctx): void {
  for (let i = 0; i < 10; i++) {
    c.fillStyle = ['#e8262b', '#ffd93b', '#2f7be8', '#fff8ea', '#37b34a'][i % 5];
    c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 46, i * TAU / 10, (i + 1) * TAU / 10); c.closePath(); c.fill();
  }
  c.strokeStyle = '#3b2a2c'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 46, 0, TAU); c.stroke();
  blob(c, 0, 0, 8, 8, '#7a3b22');
  blob(c, -17, -19, 14, 9, '#ffffff66');
}
