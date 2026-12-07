/**
 * Réunit la distribution parodique du thème Rétro 64 et le panneau rond qui présente un personnage.
 * Les personnages sont des dessins originaux : aucun nom, logo ou fichier d’un jeu existant n’est repris.
 * Liens : client-shared/retroCast/heroes.ts, client-shared/retroCast/rivals.ts, client-shared/raceMap/objects2d.ts.
 * Référencé par client-table/themes/retro/RetroLandmarks.ts, client-shared/race3d/retro/retroCharacters.ts.
 */
import { CAR_COLORS } from '../raceMap/objects2d.js';
import { oval, TAU, type Ctx } from './brush.js';
import { paintBrioche, paintMarius } from './heroes.js';
import { paintBernard, paintBougon, paintChampignol, paintGlouton } from './rivals.js';

/** Associe chaque personnage à son portrait et à la couleur du fond de son panneau. */
export const CAST = [
  { name: 'Marius', sky: '#ffd93b', paint: (c: Ctx) => paintMarius(c, CAR_COLORS.A) },
  { name: 'Princesse Brioche', sky: '#9fe6ff', paint: (c: Ctx) => paintBrioche(c, CAR_COLORS.B) },
  { name: 'Champignol', sky: '#66c8ff', paint: paintChampignol },
  { name: 'Glouton', sky: '#ffb347', paint: paintGlouton },
  { name: 'Bougon', sky: '#c77dff', paint: paintBougon },
  { name: 'Gros Bernard', sky: '#8be36a', paint: paintBernard },
] as const;

/** Dessine un panneau rond de rayon 70 : fond en rayons de soleil, cadre de bois et portrait du personnage. */
export function paintMedallion(c: Ctx, index: number): void {
  const member = CAST[index % CAST.length];
  oval(c, 5, 8, 72, 72, '#0f3d1d66', 0);
  oval(c, 0, 0, 72, 72, '#a8602c', 3);
  oval(c, 0, 0, 62, 62, member.sky, 2.4);
  c.fillStyle = '#ffffff55';
  for (let ray = 0; ray < 12; ray++) {
    c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 60, ray * TAU / 12, (ray + .5) * TAU / 12); c.closePath(); c.fill();
  }
  c.save(); c.scale(1.02, 1.02); c.translate(0, 1); member.paint(c); c.restore();
  for (let stud = 0; stud < 8; stud++) {
    const a = (stud + .5) * TAU / 8;
    oval(c, Math.cos(a) * 67, Math.sin(a) * 67, 3, 3, '#ffd93b', 1);
  }
}
