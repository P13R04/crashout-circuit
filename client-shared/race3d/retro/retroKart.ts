/** Assemble le kart 3D à facettes du thème Rétro 64 et y installe le pilote de l’équipe. */
import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshLambertMaterial, TorusGeometry } from 'three';
import type { BufferGeometry } from 'three';
import type { Team } from '../../../server/types.js';
import { buildRetroDriver } from './retroDrivers.js';

type XYZ = [number, number, number];

/** Les roues communes sont grossies pour obtenir les pneus ballons du kart. */
export const RETRO_WHEEL_SCALE: XYZ = [1.22, 1.22, 1.6];

/** Ajoute caisse, moteur, aileron et pilote ; les roues restent celles que le modèle anime déjà. */
export function buildRetroKart(design: Group, team: Team, paint: MeshLambertMaterial, carbon: MeshLambertMaterial,
  alloy: MeshLambertMaterial): void {
  const white = new MeshLambertMaterial({ color: 0xfff6e4, flatShading: true });
  const add = (shape: BufferGeometry, material: MeshLambertMaterial, position: XYZ): Mesh => {
    const mesh = new Mesh(shape, material);
    mesh.position.set(...position);
    design.add(mesh);
    return mesh;
  };
  const box = (size: XYZ, position: XYZ, material: MeshLambertMaterial) => add(new BoxGeometry(...size), material, position);

  box([30, 3, 13], [-1, 5, 0], carbon);
  for (const z of [-7, 7]) box([13, 5, 4], [0, 7, z], paint);
  // Un cylindre à six pans couché forme le capot biseauté.
  const nose = add(new CylinderGeometry(3.2, 6.2, 15, 6), paint, [12, 7.5, 0]);
  nose.rotation.z = -Math.PI / 2;
  nose.scale.set(.7, 1, 1.15);
  box([3, 3, 17], [20, 5, 0], white);
  box([8, 7, 11], [-14, 9, 0], alloy);
  for (const z of [-4, 4]) {
    const pipe = add(new CylinderGeometry(1.7, 2.1, 10, 7), white, [-20, 10, z]);
    pipe.rotation.z = Math.PI / 2.4;
  }
  box([5, 1.6, 23], [-19, 15, 0], paint);
  for (const z of [-7, 7]) box([2, 5, 1.4], [-18, 12, z], carbon);
  box([3, 8, 11], [-9.5, 10.5, 0], carbon);
  const wheel = add(new TorusGeometry(3.6, .8, 5, 10), carbon, [6.5, 13, 0]);
  wheel.rotation.y = Math.PI / 2;
  buildRetroDriver(design, team, paint);
}
