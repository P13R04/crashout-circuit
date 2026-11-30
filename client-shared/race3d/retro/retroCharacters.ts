/** Construit en 3D le château, les panneaux de personnages et les habitants du décor Rétro 64. */
import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial } from 'three';
import type { BufferGeometry, Material } from 'three';
import { paintMedallion } from '../../retroCast/cast.js';
import { paintGrumpBlock, paintPlant, paintRaleur, paintReferee } from '../../retroCast/critters.js';
import type { Prop } from '../ambience/props.js';
import { cutout, drawingTexture, panel } from './retroCutouts.js';

export function flat(color: number): MeshLambertMaterial {
  return new MeshLambertMaterial({ color, flatShading: true });
}

export function put(root: Group, shape: BufferGeometry, material: Material, x: number, y: number, z: number): Mesh {
  const mesh = new Mesh(shape, material);
  mesh.position.set(x, y, z);
  root.add(mesh);
  return mesh;
}

/** Dresse un panneau à deux faces sur ses poteaux, avec le portrait du personnage demandé. */
export function sign(index: number): Prop {
  const root = new Group(), wood = flat(0x8a5230);
  for (const x of [-18, 18]) put(root, new BoxGeometry(5, 30, 4), wood, x, 15, 0);
  const map = drawingTexture(160, 3, ctx => paintMedallion(ctx, index));
  for (const side of [1, -1]) {
    const face = panel(map, 74);
    face.position.set(0, 55, side * 2.4);
    face.rotation.y = side > 0 ? 0 : Math.PI;
    root.add(face);
  }
  return { root, animate: () => {} };
}

/** Élève une tour ronde coiffée d’un toit conique rouge et d’une boule dorée. */
function tower(root: Group, x: number, z: number, radius: number, height: number): void {
  put(root, new CylinderGeometry(radius, radius, height, 10), flat(0xfff0dc), x, height / 2, z);
  put(root, new ConeGeometry(radius * 1.35, radius * 2.4, 10), flat(0xe8434a), x, height + radius * 1.2, z);
  put(root, new CylinderGeometry(2.4, 2.4, 4, 8), flat(0xffd93b), x, height + radius * 2.4 + 2, z);
}

/** Construit le château de la princesse avec son vitrail à son effigie. */
export function castle(): Prop {
  const root = new Group(), wall = flat(0xffdfc4);
  put(root, new BoxGeometry(100, 48, 44), wall, 0, 24, 0);
  for (let x = -44; x <= 44; x += 22) put(root, new BoxGeometry(11, 9, 46), wall, x, 52, 0);
  for (const x of [-56, 56]) tower(root, x, 0, 17, 64);
  tower(root, 0, 8, 22, 96);
  const glass = drawingTexture(160, 3, ctx => paintMedallion(ctx, 1));
  for (const side of [1, -1]) {
    const window = panel(glass, 34);
    window.position.set(0, 74, 8 + side * 23);
    window.rotation.y = side > 0 ? 0 : Math.PI;
    root.add(window);
    put(root, new BoxGeometry(22, 28, 2), flat(0x7a4320), 0, 14, side * 22.6);
    for (const x of [-32, 32]) put(root, new BoxGeometry(11, 17, 2), flat(0x3a4fa8), x, 27, side * 22.4);
  }
  return { root, animate: () => {} };
}

/** Fait tomber le bloc grognon, dont les quatre côtés portent le même visage vexé. */
export function grumpBlock(): Prop {
  const root = new Group(), block = new Group();
  const face = new MeshBasicMaterial({ map: drawingTexture(112, 0, paintGrumpBlock), alphaTest: .4 });
  const stone = flat(0x7f89a8);
  const cube = new Mesh(new BoxGeometry(44, 44, 44), [face, face, stone, stone, face, face]);
  block.add(cube);
  for (const x of [-14, 0, 14]) put(block, new ConeGeometry(6, 10, 4), flat(0xaeb6cc), x, 27, 0);
  root.add(block);
  put(root, new CylinderGeometry(34, 38, 2, 12), flat(0xc9a877), 0, 1, 0);
  return { root, animate: time => {
    const phase = (time % 4200) / 4200;
    const height = phase < .55 ? 1 : phase < .62 ? 1 - (phase - .55) / .07 : phase < .76 ? 0 : (phase - .76) / .24;
    block.position.y = 24 + height * 40;
  } };
}

/** Plante des tuyaux verts : une plante vorace claque des dents et un râleur fait les cent pas. */
export function pipes(): Prop {
  const root = new Group(), green = flat(0x2fc447), dark = flat(0x1f9435);
  for (const [x, z, size] of [[0, 0, 1], [-34, 14, .65]] as const) {
    put(root, new CylinderGeometry(12 * size, 12 * size, 22 * size, 12), dark, x, 11 * size, z);
    put(root, new CylinderGeometry(16 * size, 16 * size, 8 * size, 12), green, x, 24 * size, z);
  }
  const maps = [.1, .9].map(open => drawingTexture(84, -26, ctx => paintPlant(ctx, open)));
  const plant = cutout(maps[0], 46);
  plant.position.set(0, 46, 0);
  plant.userData.spareMaps = maps;
  const walker = cutout(drawingTexture(60, -1, ctx => paintRaleur(ctx, 0)), 25);
  root.add(plant, walker);
  return { root, animate: time => {
    plant.material.map = maps[Math.floor(time / 330) % 2];
    plant.position.y = 46 + Math.sin(time / 520) * 3;
    walker.position.set(28 + Math.sin(time / 1300) * 15, 12 + Math.abs(Math.sin(time / 160)) * 3, -18);
  } };
}

/** Fait flotter Père Nimbus et son feu de départ au-dessus de la ligne. */
export function referee(x: number, z: number): Prop {
  const root = new Group();
  const bird = cutout(drawingTexture(122, -3, ctx => paintReferee(ctx, .12)), 62);
  root.add(bird);
  root.position.set(x, 0, z);
  return { root, animate: time => { bird.position.y = 66 + Math.sin(time / 520) * 5; } };
}
