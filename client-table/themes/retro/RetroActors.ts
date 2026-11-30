/**
 * Anime les habitants du décor Rétro 64 : bloc grognon, plante vorace, râleurs, montgolfière, étang et arbitre.
 * Liens : client-shared/retroCast/critters.ts, client-table/themes/retro/RetroProps.ts, server/types.ts.
 * Référencé par client-table/themes/retro/RetroVenue.ts.
 */
import type { TrackGeometry, Vec2 } from '../../../server/types.js';
import { oval, type Ctx } from '../../../client-shared/retroCast/brush.js';
import { paintGrumpBlock, paintPlant, paintRaleur, paintReferee } from '../../../client-shared/retroCast/critters.js';
import { balloon } from './RetroProps.js';

/** Décrit un habitant animé, sa position, son échelle et son retournement vers les joueurs d’en face. */
export interface Actor extends Vec2 { kind: 'block' | 'plant' | 'balloon' | 'pond' | 'referee'; scale: number; turn: number; seed: number; }

/** Fait tomber le bloc d’un coup sec, le laisse écrasé un instant puis le remonte lentement. */
function slam(c: Ctx, t: number): void {
  const phase = (t % 4200) / 4200;
  const height = phase < .55 ? 1 : phase < .62 ? 1 - (phase - .55) / .07 : phase < .76 ? 0 : (phase - .76) / .24;
  const shake = phase > .62 && phase < .68 ? Math.sin(t / 12) * 2.5 : 0;
  oval(c, 0, 46, 46 - height * 12, 12 - height * 3, '#0f2f1866', 0);
  c.save(); c.translate(shake, -height * 34); paintGrumpBlock(c); c.restore();
}

/** Fait marcher deux râleurs de part et d’autre du repère, en sautillant d’un pied sur l’autre. */
function patrol(c: Ctx, t: number, seed: number): void {
  for (const side of [-1, 1]) {
    const x = side * (70 + Math.sin(t / 1300 + seed + side) * 18);
    c.save(); c.translate(x, 66); c.scale(.62, .62); paintRaleur(c, t / 120 + side); c.restore();
  }
}

/** Dessine les ronds dans l’eau qui s’élargissent puis s’effacent. */
function ripples(c: Ctx, t: number): void {
  for (let i = 0; i < 3; i++) {
    const age = (t / 2600 + i / 3) % 1;
    c.save(); c.globalAlpha *= (1 - age) * .7; c.strokeStyle = '#e4f8ff'; c.lineWidth = 2;
    c.beginPath(); c.ellipse(-10, 0, 6 + age * 34, 4 + age * 20, 0, 0, Math.PI * 2);
    c.stroke(); c.restore();
  }
}

/** Dessine l’habitant à sa place en suivant le temps visuel, qui reste à zéro en mouvement réduit. */
export function drawActor(c: Ctx, actor: Actor, t: number): void {
  c.save(); c.translate(actor.x, actor.y); c.rotate(actor.turn); c.scale(actor.scale, actor.scale);
  if (actor.kind === 'block') { slam(c, t); patrol(c, t, actor.seed); }
  else if (actor.kind === 'plant') {
    c.save(); c.translate(0, 15); paintPlant(c, (Math.sin(t / 260) + 1) / 2); c.restore();
    patrol(c, t, actor.seed + 2);
  } else if (actor.kind === 'pond') ripples(c, t);
  else if (actor.kind === 'balloon') {
    const lift = Math.sin(t / 1400 + actor.seed) * 6;
    oval(c, 12, 18 - lift, 34, 27, '#0f3d1d4d', 0);
    c.translate(0, lift - 8); c.rotate(Math.sin(t / 2300) * .12); balloon(c);
  } else {
    c.translate(Math.sin(t / 900) * 5, Math.sin(t / 520) * 4);
    paintReferee(c, Math.sin(t / 700) * .2);
  }
  c.restore();
}

/** Place l’arbitre à côté de la ligne de départ, du côté qui reste dans la table et loin de son centre. */
export function refereeFor(track: TrackGeometry): Actor | null {
  const { pos, normal } = track.startLine;
  let nearest = 0, best = Infinity;
  /** Retrouve la largeur de la chaussée au niveau de la ligne de départ. */
  track.centerline.forEach((p, i) => { const d = Math.hypot(p.x - pos.x, p.y - pos.y); if (d < best) { best = d; nearest = i; } });
  const reach = track.widths[nearest] / 2 + 78;
  const spots = [1, -1].map(/* Propose un emplacement de chaque côté de la chaussée. */ side => ({ x: pos.x + normal.x * reach * side, y: pos.y + normal.y * reach * side }))
    .filter(/* Écarte les emplacements qui sortiraient de la table. */ p => p.x > 190 && p.x < 1730 && p.y > 60 && p.y < 1020)
    .sort(/* Préfère le côté extérieur du circuit, plus dégagé. */ (a, b) => Math.hypot(b.x - 960, b.y - 540) - Math.hypot(a.x - 960, a.y - 540));
  return spots[0] ? { ...spots[0], kind: 'referee', scale: .82, turn: spots[0].y < 540 ? Math.PI : 0, seed: 0 } : null;
}
