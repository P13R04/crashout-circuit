/** Assemble le kart 3D à facettes du thème Rétro 64 et son pilote à grosse tête. */
import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshLambertMaterial, SphereGeometry, TorusGeometry } from 'three';
import type { BufferGeometry } from 'three';

type XYZ = [number, number, number];

/** Les roues communes sont grossies pour obtenir les pneus ballons du kart. */
export const RETRO_WHEEL_SCALE: XYZ = [1.22, 1.22, 1.6];

/** Ajoute caisse, moteur et pilote ; les roues restent celles que le modèle anime déjà. */
export function buildRetroKart(design: Group, paint: MeshLambertMaterial, carbon: MeshLambertMaterial,
  alloy: MeshLambertMaterial): void {
  const white = new MeshLambertMaterial({ color: 0xfff6e4, flatShading: true });
  const yellow = new MeshLambertMaterial({ color: 0xffd23c, flatShading: true });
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
    const pipe = add(new CylinderGeometry(1.7, 2.1, 10, 7), white, [-20, 11, z]);
    pipe.rotation.z = Math.PI / 2.4;
  }
  box([3, 9, 12], [-8, 11, 0], paint);

  // Pilote : combinaison claire, bras tendus vers le volant et casque surdimensionné.
  box([6, 8, 9], [-4, 12, 0], white);
  for (const z of [-4.5, 4.5]) {
    box([9, 2.4, 2.4], [1, 13, z], white);
    add(new SphereGeometry(1.9, 6, 4), yellow, [6, 13, z * .75]);
  }
  const wheel = add(new TorusGeometry(3.6, .8, 5, 10), carbon, [6.5, 13, 0]);
  wheel.rotation.y = Math.PI / 2;
  add(new SphereGeometry(6.2, 9, 7), paint, [-4, 20.5, 0]);
  box([9, 1.4, 2.6], [-4.6, 26.5, 0], white);
  box([2.2, 3.4, 8.4], [1.4, 20.5, 0], carbon);
}
