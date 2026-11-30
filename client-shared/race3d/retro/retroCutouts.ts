/** Transforme les dessins 2D de la distribution Rétro 64 en images plantées dans la scène 3D. */
import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, Sprite, SpriteMaterial } from 'three';
import type { Ctx } from '../../retroCast/brush.js';

/** Peint une fois le dessin dans une texture carrée couvrant `span` unités autour du centre demandé. */
export function drawingTexture(span: number, centerY: number, paint: (ctx: Ctx) => void): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(128, 128);
  ctx.scale(256 / span, 256 / span);
  ctx.translate(0, -centerY);
  paint(ctx);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  return map;
}

/** Image toujours tournée vers la caméra, comme les personnages plats des consoles de l’époque. */
export function cutout(map: CanvasTexture, size: number): Sprite {
  const sprite = new Sprite(new SpriteMaterial({ map, alphaTest: .4 }));
  sprite.scale.set(size, size, 1);
  return sprite;
}

/** Face plane fixe d’un panneau, à orienter par l’appelant. */
export function panel(map: CanvasTexture, size: number): Mesh {
  return new Mesh(new PlaneGeometry(size, size), new MeshBasicMaterial({ map, alphaTest: .4 }));
}
