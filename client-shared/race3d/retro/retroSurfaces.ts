/** Prépare les textures à gros pixels de la piste et de la pelouse du thème Rétro 64. */
import { CanvasTexture, NearestFilter, RepeatWrapping, SRGBColorSpace } from 'three';

const SIZE = 64;
const BLOCK = 4;

/** Peint un carreau bloc par bloc et garde les pixels nets quand la caméra s’en approche. */
function pixels(shade: (x: number, y: number, grain: number) => string): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d')!;
  let seed = 20260;
  for (let y = 0; y < SIZE; y += BLOCK) {
    for (let x = 0; x < SIZE; x += BLOCK) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      ctx.fillStyle = shade(x, y, (seed >>> 24) / 256);
      ctx.fillRect(x, y, BLOCK, BLOCK);
    }
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.wrapS = map.wrapT = RepeatWrapping;
  map.magFilter = NearestFilter;
  return map;
}

export function retroAsphalt(): CanvasTexture {
  return pixels((_x, _y, grain) => grain > .86 ? '#8d8f9c' : grain < .18 ? '#6c6e7c' : '#7b7d8a');
}

/** Damier de tonte à deux verts, parsemé de rares fleurs. */
export function retroLawn(): CanvasTexture {
  return pixels((x, y, grain) => {
    if (grain > .985) return '#fff35c';
    const light = (x < SIZE / 2) !== (y < SIZE / 2);
    if (grain > .78) return light ? '#62c84a' : '#4db33f';
    return light ? '#4fba41' : '#3d9f36';
  });
}
