/**
 * Fabrique les petites textures à gros pixels du thème Rétro 64 et les garde en cache.
 * Liens : client-table/themes/neon/neon.ts.
 * Référencé par client-table/themes/retro/RetroRoad.ts.
 */
import { noise } from '../neon/neon.js';

const tiles = new Map<string, HTMLCanvasElement>();
const SIZE = 128;

/** Peint une fois un carreau de blocs dont les teintes sont tirées de façon stable dans la liste fournie. */
function pixelTile(key: string, cell: number, shades: readonly string[]): HTMLCanvasElement {
  let tile = tiles.get(key);
  if (tile) return tile;
  tile = document.createElement('canvas'); tile.width = tile.height = SIZE;
  const c = tile.getContext('2d')!;
  for (let y = 0; y < SIZE; y += cell) for (let x = 0; x < SIZE; x += cell) {
    c.fillStyle = shades[Math.floor(noise(x * 13 + y * 71 + key.length) * shades.length)];
    c.fillRect(x, y, cell, cell);
  }
  tiles.set(key, tile);
  return tile;
}

/** Couvre le canvas logique avec un carreau répété, sans déborder du masque de composition courant. */
export function pixelWash(c: CanvasRenderingContext2D, key: string, cell: number, shades: readonly string[]): void {
  const pattern = c.createPattern(pixelTile(key, cell, shades), 'repeat');
  if (!pattern) return;
  c.save(); c.fillStyle = pattern; c.fillRect(0, 0, 1920, 1080); c.restore();
}
