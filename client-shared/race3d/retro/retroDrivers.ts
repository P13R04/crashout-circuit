/** Modèle en volume les deux pilotes parodiques : Marius le plombier et la princesse Brioche. */
import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, Mesh, MeshLambertMaterial, SphereGeometry } from 'three';
import type { BufferGeometry } from 'three';
import type { Team } from '../../../server/types.js';

type XYZ = [number, number, number];
type Add = (shape: BufferGeometry, color: number | MeshLambertMaterial, position: XYZ, scale?: XYZ) => Mesh;

/** Prépare l’ajout d’une pièce à facettes, avec une couleur fixe ou la peinture animée de l’équipe. */
function builder(design: Group): Add {
  const paints = new Map<number, MeshLambertMaterial>();
  return (shape, color, position, scale = [1, 1, 1]) => {
    let material = typeof color === 'number' ? paints.get(color) : color;
    if (!material) {
      material = new MeshLambertMaterial({ color: color as number, flatShading: true });
      paints.set(color as number, material);
    }
    const mesh = new Mesh(shape, material);
    mesh.position.set(...position);
    mesh.scale.set(...scale);
    design.add(mesh);
    return mesh;
  };
}

const ball = (radius: number) => new SphereGeometry(radius, 9, 7);

/** Pose deux grands yeux sur la face avant d’une tête. */
function eyes(add: Add, x: number, y: number): void {
  for (const z of [-2.1, 2.1]) {
    add(ball(1.5), 0xffffff, [x, y, z], [.6, 1.25, 1]);
    add(ball(.8), 0x2f6fd8, [x + .8, y - .1, z], [.5, 1.2, 1]);
  }
}

/** Salopette, casquette à la couleur de l’équipe, gros nez et moustache en deux boudins. */
function plumber(add: Add, paint: MeshLambertMaterial): void {
  add(new BoxGeometry(6, 8, 9), 0x2748c4, [-4, 12, 0]);
  for (const z of [-4.8, 4.8]) {
    add(new BoxGeometry(9, 2.6, 2.6), paint, [1, 13.6, z]);
    add(ball(2.1), 0xffffff, [6, 13.4, z * .75]);
    add(ball(.9), 0xffd93b, [-.8, 14.4, z * .55]);
  }
  add(ball(5.4), 0xffc99a, [-3.5, 21, 0]);
  for (const z of [-5.3, 5.3]) add(ball(1.6), 0xffc99a, [-4, 21, z]);
  add(ball(2.4), 0xffae84, [2.4, 20.2, 0]);
  for (const z of [-2.6, 2.6]) {
    const half = add(ball(2.2), 0x2b160d, [1.2, 18.4, z], [.8, .72, 1.45]);
    half.rotation.x = z < 0 ? -.3 : .3;
  }
  eyes(add, 1.2, 23);
  add(new SphereGeometry(5.9, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), paint, [-3.8, 23.4, 0], [1, .95, 1]);
  add(new CylinderGeometry(4.4, 4.4, .9, 10), paint, [.6, 23.8, 0], [1.05, 1, 1.15]);
  const badge = add(new CylinderGeometry(2.3, 2.3, .6, 10), 0xffffff, [1.5, 26.4, 0]);
  badge.rotation.z = -1.05;
}

/** Robe évasée, longue chevelure blonde visible de dos et couronne surmontée de sa brioche. */
function princess(add: Add, paint: MeshLambertMaterial): void {
  add(new ConeGeometry(7, 11, 9), paint, [-4, 12, 0], [1, 1, 1.1]);
  for (const z of [-5, 5]) {
    add(ball(2.8), paint, [-3, 14.5, z * .85]);
    add(new BoxGeometry(8, 1.8, 1.8), 0xffd9b8, [1.4, 13.5, z]);
    add(ball(1.9), 0xffffff, [6, 13.4, z * .75]);
  }
  add(ball(4.9), 0xffd9b8, [-3.2, 20.6, 0]);
  add(ball(5.7), 0xffd23c, [-4.9, 21.4, 0], [1, 1, 1.08]);
  add(ball(5), 0xffd23c, [-7.4, 16.4, 0], [.7, 1.35, 1.2]);
  eyes(add, 1.2, 20.8);
  add(new CylinderGeometry(3.5, 3, 2.4, 10, 1, true), 0xffb300, [-4, 27.2, 0]);
  for (let i = 0; i < 5; i++) {
    const angle = i * Math.PI * 2 / 5;
    add(new ConeGeometry(1.1, 3.2, 5), 0xffb300, [-4 + Math.cos(angle) * 3.3, 29.8, Math.sin(angle) * 3.3]);
  }
  add(ball(2.6), 0xd98a2b, [-4, 29.2, 0], [1, .75, 1]);
  add(ball(1.4), 0xe9a23c, [-4, 31.2, 0]);
  add(ball(1.1), 0x2f7be8, [-.4, 27.2, 0]);
}

export function buildRetroDriver(design: Group, team: Team, paint: MeshLambertMaterial): void {
  const add = builder(design);
  if (team === 'A') plumber(add, paint);
  else princess(add, paint);
}
