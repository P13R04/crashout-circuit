/**
 * Dessine le kart du thème Rétro 64 vu de dessus, son pilote et son échappement de dessin animé.
 * Liens : server/types.ts, client-table/themes/neon/neon.ts, client-table/themes/retro/RetroDrivers.ts.
 * Référencé par client-table/themes/neon/NeonVehicles.ts.
 */
import type { Team } from '../../../server/types.js';
import { plate } from '../neon/neon.js';
import { paintDriver } from './RetroDrivers.js';

/** Désigne le contexte Canvas 2D partagé par les fonctions de dessin du module. */
type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const INK = '#16131c';
/** Grossit le dessin seul, pour reconnaître le pilote autour de la table ; les collisions ne changent pas. */
const KART_SCALE = 1.35;

/** Dessine un polygone plein à contour sombre, comme une facette de modèle peu détaillé. */
function facet(c: Ctx, points: readonly (readonly [number, number])[], fill: string, outline = true): void {
  c.beginPath();
  /** Relie les sommets successifs de la facette. */
  points.forEach(([x, y], i) => { if (i) c.lineTo(x, y); else c.moveTo(x, y); });
  c.closePath(); c.fillStyle = fill; c.fill();
  if (outline) { c.strokeStyle = INK; c.lineWidth = .7; c.stroke(); }
}

/** Dessine un disque plein, éventuellement cerné. */
function disc(c: Ctx, x: number, y: number, radius: number, fill: string, outline = false): void {
  c.beginPath(); c.arc(x, y, radius, 0, TAU); c.fillStyle = fill; c.fill();
  if (outline) { c.strokeStyle = INK; c.lineWidth = .7; c.stroke(); }
}

/** Pose les quatre pneus ballons, plus larges à l’arrière, avec leurs crampons et leurs moyeux jaunes. */
function wheels(c: Ctx): void {
  c.fillStyle = '#8d929c'; c.fillRect(-9, -7, 2, 14); c.fillRect(6.5, -7, 1.6, 14);
  for (const [x, w, h] of [[-12, 8.4, 5], [4.4, 6.4, 4.2]] as const) for (const side of [-1, 1]) {
    const y = side < 0 ? -10 : 10 - h;
    plate(c, x, y, w, h, 1.7, '#24222b', INK);
    c.fillStyle = '#565360';
    for (let dx = 1.2; dx < w - 1; dx += 1.9) c.fillRect(x + dx, y + .7, .8, h - 1.4);
    plate(c, x + w / 2 - 1.5, side < 0 ? y - .1 : y + h - 1.4, 3, 1.5, .7, '#ffd93b');
  }
}

/** Assemble la caisse : plancher, pontons, capot biseauté et pare-chocs, en aplats clairs et sombres. */
function chassis(c: Ctx, color: string): void {
  plate(c, -10, -4.6, 18, 9.2, 2, '#4a4754', INK);
  for (const side of [-1, 1]) {
    facet(c, [[-4, side * 3.4], [4.5, side * 3.4], [3, side * 6.4], [-3, side * 6.4]], color);
  }
  facet(c, [[3, -5], [8, -4.6], [13.4, -2.2], [13.4, 2.2], [8, 4.6], [3, 5]], color);
  // Une moitié éclairée et une moitié ombrée imitent le rendu à facettes des consoles d’époque.
  facet(c, [[3.4, -4.5], [8, -4.1], [12.8, -2], [12.8, -.4], [3.4, -.4]], '#ffffff55', false);
  facet(c, [[3.4, 1.6], [12.8, 1.2], [12.8, 2], [8, 4.1], [3.4, 4.5]], '#00000040', false);
  plate(c, 12.6, -5.4, 1.8, 10.8, .9, '#e7e9ef', INK);
}

/** Ajoute le bloc moteur arrière et ses deux sorties d’échappement chromées. */
function engine(c: Ctx, color: string): void {
  plate(c, -12.4, -4, 4.6, 8, 1, '#9aa0ac', INK);
  c.fillStyle = '#555a66'; for (let y = -3; y < 3; y += 2) c.fillRect(-11.8, y, 3.4, .8);
  for (const y of [-3.2, 3.2]) { plate(c, -14.4, y - 1.2, 3.4, 2.4, 1.1, '#dfe3ea', INK); disc(c, -13.6, y, .7, INK); }
  plate(c, -8.4, -4.6, 2.4, 9.2, 1, color, INK);
}

/** Fixe un large aileron arrière à la couleur de l’équipe, lisible quel que soit le pilote. */
function spoiler(c: Ctx, color: string): void {
  plate(c, -13.8, -8.2, 3.6, 16.4, 1.4, color, INK);
  c.fillStyle = '#ffffff66'; c.fillRect(-13.1, -7.2, .9, 14.4);
}

/** Repère l’équipe sur une pastille blanche du capot : un losange pour A, deux barres pour B. */
function teamBadge(c: Ctx, team: Team): void {
  disc(c, 11, 0, 2.5, '#fffdf2', true);
  if (team === 'A') facet(c, [[11, -1.7], [12.7, 0], [11, 1.7], [9.3, 0]], INK, false);
  else { c.fillStyle = INK; c.fillRect(9.7, -1.5, .9, 3); c.fillRect(11.4, -1.5, .9, 3); }
}

/** Compose le kart complet dans l’enveloppe commune aux véhicules, nez vers les x positifs. */
export function paintRetroKart(c: Ctx, team: Team, color: string): void {
  c.lineJoin = 'round';
  c.save(); c.scale(KART_SCALE, KART_SCALE);
  wheels(c);
  chassis(c, color);
  engine(c, color);
  spoiler(c, color);
  teamBadge(c, team);
  paintDriver(c, team, color);
  c.restore();
}

/** Dessine les flammes à trois couleurs et les étincelles du turbo. */
function turboFlame(c: Ctx, time: number): void {
  const flicker = 1 + .18 * Math.sin(time / 38);
  for (const y of [-3.2, 3.2]) {
    for (const [reach, half, fill] of [[17, 2.9, '#ff6a1f'], [11.5, 2, '#ffd93b'], [6, 1.1, '#8fe8ff']] as const) {
      facet(c, [[-14, y - half], [-14 - reach * flicker, y], [-14, y + half]], fill, false);
    }
  }
  for (let i = 0; i < 6; i++) {
    const age = (time / 190 + i / 6) % 1, side = i % 2 ? -1 : 1;
    c.fillStyle = i % 3 ? '#ffd93b' : '#6fd6ff';
    c.fillRect(-12 - age * 22, side * (9 + age * 7) - 1, 2.2 * (1 - age) + .6, 2.2 * (1 - age) + .6);
  }
}

/** Lâche des bouffées rondes cernées derrière le kart, et des flammes pendant une accélération. */
export function drawRetroExhaust(c: Ctx, speed: number, boosted: boolean, time: number, alpha: number): void {
  c.save(); c.scale(KART_SCALE, KART_SCALE);
  if (boosted) turboFlame(c, time);
  if (speed > .12) {
    for (let i = 0; i < 4; i++) {
      const age = (time / (boosted ? 240 : 430) + i / 4) % 1, side = i % 2 ? -1 : 1;
      const x = -(boosted ? 29 : 17) - age * (boosted ? 30 : 20), y = side * (3.2 + age * 4), radius = 1.5 + age * 2.8;
      c.globalAlpha = alpha * (1 - age) * .85;
      disc(c, x, y, radius, '#f4f1ea');
      c.strokeStyle = '#8b8794'; c.lineWidth = .6; c.stroke();
    }
  }
  c.restore();
}
