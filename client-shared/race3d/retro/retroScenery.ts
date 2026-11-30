/** Construit les arbres, la montgolfière et les collines à facettes du thème Rétro 64. */
import { ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, Mesh, MeshLambertMaterial, SphereGeometry } from 'three';
import type { BufferGeometry } from 'three';
import type { Plot } from '../venue/layout.js';
import type { Prop } from '../ambience/props.js';

function flat(color: number): MeshLambertMaterial {
  return new MeshLambertMaterial({ color, flatShading: true });
}

function put(root: Group, shape: BufferGeometry, material: MeshLambertMaterial, x: number, y: number, z: number): Mesh {
  const mesh = new Mesh(shape, material);
  mesh.position.set(x, y, z);
  root.add(mesh);
  return mesh;
}

/** Plante un bosquet de trois arbres boules de tailles différentes. */
function grove(index: number): Prop {
  const root = new Group(), bark = flat(0x8a5230), leaf = flat(0x2f9a35), light = flat(0x5cc83f);
  const trunk = new CylinderGeometry(3.2, 4.4, 20, 6), crown = new IcosahedronGeometry(17, 0);
  for (const [i, [x, z]] of ([[-26, 8], [3, -12], [27, 11]] as const).entries()) {
    const size = .75 + ((index + i) % 3) * .2;
    put(root, trunk, bark, x, 10, z);
    const top = put(root, crown, i === index % 3 ? light : leaf, x, 20 + 13 * size, z);
    top.scale.setScalar(size);
    top.rotation.y = index + i;
  }
  return { root, animate: () => {} };
}

/** Suspend une montgolfière à fuseaux qui monte et descend lentement. */
function balloon(): Prop {
  const root = new Group(), floating = new Group();
  const paints = [flat(0xe3282d), flat(0xffd23c), flat(0x2f7be8), flat(0xfff6e4), flat(0x37b34a)];
  // Une couche de couleur par fuseau, pour des bandes franches sans texture.
  for (let slice = 0; slice < 10; slice++) {
    const part = new SphereGeometry(27, 1, 8, slice * Math.PI / 5, Math.PI / 5);
    put(floating, part, paints[slice % paints.length], 0, 80, 0);
  }
  put(floating, new CylinderGeometry(11, 5, 14, 10, 1, true), paints[0], 0, 52, 0);
  put(floating, new CylinderGeometry(6, 5, 8, 6), flat(0x8a5230), 0, 35, 0);
  root.add(floating);
  put(root, new CylinderGeometry(38, 40, 2, 14), flat(0xe2b765), 0, 1, 0);
  return { root, animate: time => { floating.position.y = Math.sin(time / 1400) * 7; floating.rotation.y = time / 9000; } };
}

export function retroProp(kind: Plot['kind'], index: number): Prop {
  return kind === 'landmark' ? balloon() : grove(index);
}

/** Entoure le terrain de collines pointues et arrondies visibles à l’horizon. */
export function retroHorizon(): Group {
  const root = new Group(), paints = [flat(0xb87a42), flat(0x4fae42), flat(0x8a5a36), flat(0x6cc84c)];
  const peak = new ConeGeometry(1, 1, 7), mound = new SphereGeometry(1, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2);
  for (let i = 0; i < 26; i++) {
    const angle = i / 26 * Math.PI * 2, reach = 1 + (i % 3) * .1;
    const x = 960 + Math.cos(angle) * 1650 * reach, z = 540 + Math.sin(angle) * 1250 * reach;
    const width = 170 + (i * 47) % 130, height = 110 + (i * 83) % 170;
    const pointed = i % 3 === 0;
    const hill = put(root, pointed ? peak : mound, paints[i % paints.length], x, pointed ? height / 2 : 0, z);
    hill.scale.set(width, pointed ? height : height * .72, width);
  }
  return root;
}
