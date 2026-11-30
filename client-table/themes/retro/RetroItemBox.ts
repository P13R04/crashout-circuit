/**
 * Dessine la boîte mystère arc-en-ciel qui présente les bonus du thème Rétro 64.
 * L’icône du bonus, dessinée ensuite par l’appelant, reste lisible sur la face claire.
 * Liens : client-shared/retroCast/brush.ts.
 * Référencé par client-table/themes/neon/NeonObjects.ts.
 */
import { poly, type Ctx } from '../../../client-shared/retroCast/brush.js';

/** Fait tourner la boîte, change ses teintes et ajoute sa face claire centrale. */
export function paintItemBox(c: Ctx, time: number, reduced: boolean): void {
  const t = reduced ? 0 : time;
  const hue = Math.round(t / 14) % 360;
  c.save(); c.rotate(Math.PI / 4 + Math.sin(t / 520) * .32);
  const shine = c.createLinearGradient(-15, -15, 15, 15);
  for (let i = 0; i <= 4; i++) shine.addColorStop(i / 4, `hsl(${(hue + i * 80) % 360} 95% 62%)`);
  c.beginPath(); c.roundRect(-15, -15, 30, 30, 5);
  c.fillStyle = shine; c.fill();
  c.strokeStyle = '#ffffff'; c.lineWidth = 2.2; c.stroke();
  // Les arêtes intérieures donnent l’impression d’un cube translucide.
  c.strokeStyle = '#ffffff8c'; c.lineWidth = 1;
  c.beginPath(); c.roundRect(-9, -19, 28, 28, 4); c.stroke();
  c.restore();
  c.beginPath(); c.arc(0, 0, 11.5, 0, Math.PI * 2); c.fillStyle = '#fffdf2e8'; c.fill();
  for (const [x, y, size] of [[-13, -11, 3.4], [14, 9, 2.4]] as const) {
    const s = size * (reduced ? 1 : .7 + .3 * Math.sin(t / 160 + x));
    poly(c, [[x, y - s], [x + s * .3, y - s * .3], [x + s, y], [x + s * .3, y + s * .3], [x, y + s], [x - s * .3, y + s * .3], [x - s, y], [x - s * .3, y - s * .3]], '#ffffff', 0);
  }
}
