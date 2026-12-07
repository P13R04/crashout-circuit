/**
 * Peint la pelouse en damier à gros pixels qui sert de sol au thème Rétro 64.
 * Liens : client-table/themes/neon/neon.ts.
 * Référencé par client-table/themes/ThemeWorld.ts.
 */
import { noise } from '../neon/neon.js';

const CHECK = 120;
const BLOCK = 8;

/** Compose une fois les carreaux de gazon, leur grain en blocs et les petites fleurs. */
export function paintRetroFloor(c: CanvasRenderingContext2D): void {
  for (let y = 0; y < 1080; y += CHECK) for (let x = 0; x < 1920; x += CHECK) {
    c.fillStyle = (x + y) / CHECK % 2 ? '#3c9a38' : '#44a93d';
    c.fillRect(x, y, CHECK, CHECK);
  }
  for (let y = 0; y < 1080; y += BLOCK) for (let x = 0; x < 1920; x += BLOCK) {
    const grain = noise(x * 3.1 + y * 17.7);
    if (grain < .76) continue;
    c.fillStyle = grain > .9 ? '#b9ee5a2e' : '#0b4a2133';
    c.fillRect(x, y, BLOCK, BLOCK);
  }
  for (let i = 0; i < 190; i++) {
    const x = Math.floor(noise(i * 29) * 478) * 4, y = Math.floor(noise(i * 53) * 268) * 4;
    c.fillStyle = ['#fff35c', '#ffffff', '#ff7d6b'][i % 3];
    c.fillRect(x - 3, y, 10, 4); c.fillRect(x, y - 3, 4, 10);
    c.fillStyle = '#e07b19'; c.fillRect(x, y, 4, 4);
  }
}
