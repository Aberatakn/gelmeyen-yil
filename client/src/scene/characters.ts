/** Karakterler: iri kafalı, atkılı, hafif şaşkın. Hepsi kodla modellenir. */
import * as THREE from 'three';
import { roleById } from '../../../shared/roles.ts';
import { Kit, MATS } from './kit.ts';
import { cyl, rbox, sph } from './mat.ts';

export interface Look { coat: string; accent: string; hat: string; skin: string; hair: string; beard?: boolean; belly?: number; tall?: number; apron?: string; glasses?: boolean; bun?: boolean }
export interface Rig {
  root: THREE.Group; bob: THREE.Group; head: THREE.Object3D; armL?: THREE.Object3D; armR?: THREE.Object3D; legL?: THREE.Object3D; legR?: THREE.Object3D;
  height: number; kind: 'person' | 'goose' | 'deer' | 'snowman' | 'bird';
}
export const NPC_LOOK: Record<string, Look> = {
  tobias: { coat: '#7a2f45', accent: '#ffc04a', hat: 'top', skin: '#f0c39b', hair: '#e9e4da', beard: true, belly: 1.35 },
  rosa: { coat: '#d8453f', accent: '#fff4dc', hat: 'chef', skin: '#c98d62', hair: '#3a211a', apron: '#fff4dc', bun: true, belly: 1.12 },
  mirko: { coat: '#4f6b57', accent: '#e8a13a', hat: 'goggles', skin: '#e9b48b', hair: '#b9b2a6', beard: true, apron: '#8a5a3c', glasses: true },
  doctor: { coat: '#eef4f2', accent: '#3d9a8b', hat: 'ushanka', skin: '#8a5a3c', hair: '#20140f', glasses: true },
  ada: { coat: '#2f7f86', accent: '#ffb84a', hat: 'beanie', skin: '#e9b48b', hair: '#8a3f22' },
  december: { coat: '#26304a', accent: '#b8323a', hat: 'stovepipe', skin: '#d9dfe6', hair: '#f4f6f8', beard: true, tall: 1.28, belly: 0.82 },
};

const lathe = (pts: [number, number][], n = 24) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n);

function hat(k: Kit, type: string, c: string, accent: string) {
  const y = 0.2;
  switch (type) {
    case 'chef': k.add(cyl(0.31, 0.29, 0.18), '#fffaf0', [0, y + 0.12, 0]); for (let i = 0; i < 6; i++) k.add(sph(0.17, 14), '#fffaf0', [Math.cos(i) * 0.17, y + 0.32, Math.sin(i) * 0.17]); k.add(sph(0.2, 14), '#fffaf0', [0, y + 0.42, 0]); break;
    case 'cap': k.add(sph(0.36), c, [0, 0.08, -0.02], [0, 0, 0], [1, 0.86, 1]); k.add(cyl(0.3, 0.3, 0.035), c, [0, 0.16, 0.2], [0.16, 0, 0], [0.95, 1, 0.9]); k.add(rbox(0.16, 0.11, 0.04), accent, [0, 0.25, 0.3], [-0.35, 0, 0]); break;
    case 'top': case 'stovepipe': { const h = type === 'top' ? 0.36 : 0.66; k.add(cyl(0.46, 0.46, 0.04), '#1e222c', [0, y, 0]); k.add(cyl(0.29, 0.27, h), '#1e222c', [0, y + h / 2, 0]); k.add(cyl(0.285, 0.28, 0.09), accent, [0, y + 0.07, 0]); k.add(sph(0.05, 8), '#3f9a6a', [0.2, y + 0.1, 0.2]); break; }
    case 'hardhat': k.add(sph(0.38), '#f2b830', [0, 0.1, 0], [0, 0, 0], [1, 0.78, 1]); k.add(cyl(0.44, 0.44, 0.035), '#f2b830', [0, 0.12, 0.04]); k.add(rbox(0.08, 0.06, 0.68), '#fff0c0', [0, 0.38, 0]); break;
    case 'beret': k.add(sph(0.4), c, [0.06, 0.24, -0.02], [0, 0, -0.22], [1, 0.38, 1]); k.add(cyl(0.02, 0.02, 0.1, 6), c, [0.1, 0.42, 0]); break;
    case 'ushanka': k.add(cyl(0.36, 0.35, 0.2), c === '#eef4f2' || c === '#e9f1ef' ? '#6b4a35' : c, [0, 0.26, 0]); for (let i = 0; i < 16; i++) k.add(sph(0.09, 8), '#d9c7ae', [Math.cos(i * 0.393) * 0.34, 0.17, Math.sin(i * 0.393) * 0.34]); k.add(sph(0.12, 10), '#d9c7ae', [-0.36, -0.06, 0], [0, 0, 0], [0.7, 1.5, 1]); k.add(sph(0.12, 10), '#d9c7ae', [0.36, -0.06, 0], [0, 0, 0], [0.7, 1.5, 1]); break;
    case 'wizard': k.add(cyl(0.5, 0.5, 0.035), c, [0, y, 0]); k.add(new THREE.ConeGeometry(0.33, 0.55, 20), c, [0, y + 0.27, 0]); k.add(new THREE.ConeGeometry(0.14, 0.3, 12), c, [0.07, y + 0.6, -0.02], [0, 0, -0.55]); for (let i = 0; i < 5; i++) k.add(new THREE.OctahedronGeometry(0.045), accent, [Math.cos(i * 1.3) * (0.29 - i * 0.03), y + 0.1 + i * 0.07, Math.sin(i * 1.3) * (0.29 - i * 0.03)]); break;
    case 'explorer': k.add(cyl(0.52, 0.52, 0.035), '#b99a62', [0, y, 0]); k.add(sph(0.33), '#b99a62', [0, y, 0], [0, 0, 0], [1, 0.75, 1]); k.add(cyl(0.335, 0.335, 0.07), '#5a3a22', [0, y + 0.05, 0]); break;
    case 'goggles': k.add(sph(0.385), c, [0, 0.07, -0.03], [0, 0, 0], [1, 0.9, 1]); for (const s of [-1, 1]) { k.add(new THREE.TorusGeometry(0.095, 0.03, 8, 18), accent, [s * 0.12, 0.25, 0.27], [-0.5, 0, 0]); k.add(cyl(0.09, 0.09, 0.02), '#9fe0ee', [s * 0.12, 0.25, 0.27], [1.07, 0, 0]); } break;
    default: k.add(sph(0.385), c, [0, 0.08, -0.02], [0, 0, 0], [1, 0.95, 1]); k.add(new THREE.TorusGeometry(0.33, 0.075, 10, 26), accent, [0, 0.16, 0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 7; i++) k.add(sph(0.07, 8), accent, [Math.cos(i * 0.9) * 0.05, 0.48 + (i % 3) * 0.03, Math.sin(i * 0.9) * 0.05]);
  }
}

export function person(l: Look): Rig {
  const root = new THREE.Group(), bob = new THREE.Group(), tall = l.tall ?? 1, b = l.belly ?? 1; root.add(bob);
  const body = new Kit();
  body.add(lathe([[0, 0.24], [0.3 * b, 0.24], [0.33 * b, 0.32], [0.3 * b, 0.55], [0.22 * b, 0.8], [0.13, 0.9], [0, 0.92]]), l.coat);
  body.add(new THREE.TorusGeometry(0.31 * b, 0.05, 10, 26), '#fbf6ea', [0, 0.27, 0], [Math.PI / 2, 0, 0]);
  if (l.apron) body.add(lathe([[0.315 * b, 0.32], [0.29 * b, 0.55], [0.235 * b, 0.74]], 16), l.apron, [0, 0, 0.022], [0, 0, 0], [0.99, 1, 1]);
  else for (let i = 0; i < 3; i++) body.add(sph(0.028, 8), l.accent, [0, 0.42 + i * 0.13, (0.325 - i * 0.043) * b]);
  body.add(new THREE.TorusGeometry(0.19, 0.075, 10, 22), l.accent, [0, 0.86, 0.01], [Math.PI / 2, 0, 0]);
  body.add(rbox(0.13, 0.34, 0.055, 0.025), l.accent, [0.13, 0.69, 0.235 * b], [-0.24, 0, 0.1]);
  body.add(rbox(0.13, 0.05, 0.06, 0.02), '#fbf6ea', [0.147, 0.56, 0.268 * b], [-0.24, 0, 0.1]);
  const bm = body.build(); bm.scale.y = tall; bob.add(bm);

  const h = new Kit(), head = new THREE.Group(); head.position.y = 0.92 * tall + 0.27;
  h.add(sph(0.36, 28), l.skin, [0, 0, 0], [0, 0, 0], [1, 0.94, 0.96]);
  h.add(sph(0.37, 22), l.hair, [0, 0.03, -0.055], [0, 0, 0], [1, 0.95, 0.94]);
  if (l.bun) h.add(sph(0.15, 14), l.hair, [0, 0.02, -0.4]);
  for (const s of [-1, 1]) {
    h.add(sph(0.052, 14), '#fff', [s * 0.13, 0.03, 0.312], [0, 0, 0], [1, 1.2, 0.6]);
    h.add(sph(0.034, 12), '#241820', [s * 0.128, 0.025, 0.34], [0, 0, 0], [1, 1.25, 0.6]);
    h.add(sph(0.011, 6), '#fff', [s * 0.128 + 0.012, 0.045, 0.362]);
    h.add(sph(0.055, 10), '#e88a78', [s * 0.21, -0.075, 0.268], [0, 0, 0], [1, 0.6, 0.35]);
    h.add(rbox(0.095, 0.024, 0.03, 0.01), l.beard ? l.hair : '#4a2f2a', [s * 0.13, 0.125, 0.33], [0, 0, s * -0.12]);
    h.add(sph(0.06, 10), l.skin, [s * 0.35, -0.02, 0], [0, 0, 0], [0.5, 1, 0.8]);
    if (l.glasses) h.add(new THREE.TorusGeometry(0.075, 0.013, 6, 20), '#ffc04a', [s * 0.13, 0.025, 0.36]);
  }
  h.add(sph(0.05, 12), new THREE.Color(l.skin).offsetHSL(-0.02, 0.12, -0.06).getStyle(), [0, -0.04, 0.36]);
  if (l.beard) { h.add(sph(0.24, 16), l.hair, [0, -0.22, 0.16], [0.2, 0, 0], [1.05, 0.85, 0.8]); for (const s of [-1, 1]) h.add(sph(0.09, 10), l.hair, [s * 0.08, -0.1, 0.33], [0, 0, s * 0.35], [1.3, 0.6, 0.7]); }
  else h.add(new THREE.TorusGeometry(0.06, 0.012, 6, 14, Math.PI), '#7a3030', [0, -0.12, 0.332], [0.3, 0, Math.PI]);
  const hk = new Kit(); hat(hk, l.hat, l.hat === 'chef' ? '#fff' : l.coat, l.accent); const hm = hk.build(); hm.position.set(0, 0.1, -0.055); hm.rotation.x = -0.12; head.add(h.build(), hm); bob.add(head);

  const limb = (x: number, y: number, len: number, c: string, tip: string, r: number) => {
    const g = new THREE.Group(); g.position.set(x, y, 0);
    const k = new Kit().add(new THREE.CapsuleGeometry(r, len, 5, 12), c, [0, -len / 2, 0]).add(sph(r * 1.28, 12), tip, [0, -len - r * 0.5, r * 0.3], [0, 0, 0], [1, 0.9, 1.25]);
    g.add(k.build()); return g;
  };
  const armL = limb(-0.24 * Math.max(1, b * 0.95), 0.78 * tall, 0.24, l.coat, l.accent, 0.075), armR = limb(0.24 * Math.max(1, b * 0.95), 0.78 * tall, 0.24, l.coat, l.accent, 0.075);
  const legL = limb(-0.12, 0.3, 0.12, '#2b2a36', '#4a3026', 0.085), legR = limb(0.12, 0.3, 0.12, '#2b2a36', '#4a3026', 0.085);
  bob.add(armL, armR); root.add(legL, legR);
  return { root, bob, head, armL, armR, legL, legR, height: 0.92 * tall + 0.95, kind: 'person' };
}

export function goose(): Rig {
  const root = new THREE.Group(), bob = new THREE.Group(), head = new THREE.Group(); root.add(bob);
  const b = new Kit().add(sph(0.34), '#fbfaf4', [0, 0.46, -0.04], [0.2, 0, 0], [0.86, 0.8, 1.2]).add(new THREE.ConeGeometry(0.14, 0.3, 12), '#fbfaf4', [0, 0.56, -0.48], [-1.1, 0, 0])
    .add(new THREE.CapsuleGeometry(0.095, 0.38, 6, 14), '#fbfaf4', [0, 0.84, 0.25], [0.18, 0, 0]).add(new THREE.TorusGeometry(0.12, 0.045, 8, 18), '#2f6db0', [0, 0.72, 0.25], [1.4, 0, 0]);
  bob.add(b.build());
  head.position.set(0, 1.12, 0.3);
  head.add(new Kit().add(sph(0.16), '#fbfaf4', [0, 0, 0], [0, 0, 0], [0.95, 0.95, 1.1]).add(new THREE.ConeGeometry(0.075, 0.24, 12), '#ff9a2e', [0, -0.03, 0.24], [Math.PI / 2, 0, 0], [1.2, 1, 0.7])
    .add(sph(0.024, 8), '#241820', [-0.105, 0.035, 0.1]).add(sph(0.024, 8), '#241820', [0.105, 0.035, 0.1]).add(rbox(0.09, 0.02, 0.02, 0.005), '#3a2a2a', [-0.1, 0.085, 0.11], [0, -0.6, -0.4]).add(rbox(0.09, 0.02, 0.02, 0.005), '#3a2a2a', [0.1, 0.085, 0.11], [0, 0.6, 0.4])
    .add(sph(0.165), '#2f6db0', [0, 0.05, -0.02], [0, 0, 0], [1, 0.8, 1]).add(cyl(0.13, 0.13, 0.02), '#24548a', [0, 0.09, 0.12], [0.15, 0, 0]).add(sph(0.03, 8), '#ffc04a', [0, 0.13, 0.13]).build()); bob.add(head);
  const wing = (s: number) => { const g = new THREE.Group(); g.position.set(s * 0.26, 0.56, 0); g.add(new Kit().add(sph(0.24, 16), '#eceae0', [s * 0.03, -0.06, -0.08], [0.25, 0, 0], [0.24, 0.72, 1.25]).build()); return g; };
  const leg = (s: number) => { const g = new THREE.Group(); g.position.set(s * 0.12, 0.22, 0); g.add(new Kit().add(cyl(0.025, 0.025, 0.2, 8), '#ff9a2e', [0, -0.1, 0]).add(rbox(0.13, 0.03, 0.17, 0.012), '#ff9a2e', [0, -0.2, 0.05]).build()); return g; };
  const armL = wing(-1), armR = wing(1), legL = leg(-1), legR = leg(1); bob.add(armL, armR); root.add(legL, legR);
  return { root, bob, head, armL, armR, legL, legR, height: 1.5, kind: 'goose' };
}
export function deer(): Rig {
  const root = new THREE.Group(), bob = new THREE.Group(), head = new THREE.Group(), f = '#9a6a42'; root.add(bob);
  const b = new Kit().add(new THREE.CapsuleGeometry(0.3, 0.55, 8, 20), f, [0, 0.85, -0.2], [Math.PI / 2, 0, 0]).add(sph(0.26), '#d9b48c', [0, 0.74, -0.15], [0, 0, 0], [0.9, 0.8, 1.4]).add(new THREE.CapsuleGeometry(0.16, 0.36, 6, 14), f, [0, 1.16, 0.32], [0.5, 0, 0]).add(sph(0.09, 10), '#fbf6ea', [0, 1.0, -0.78]);
  for (const [x, z] of [[-0.17, 0.12], [0.17, 0.12], [-0.17, -0.5], [0.17, -0.5]]) b.add(cyl(0.065, 0.05, 0.6, 10), f, [x, 0.36, z]).add(cyl(0.065, 0.07, 0.1, 10), '#3a2620', [x, 0.05, z]);
  b.add(new THREE.TorusGeometry(0.2, 0.07, 10, 20), '#d8453f', [0, 1.13, 0.31], [1.95, 0, 0]).add(sph(0.07, 12), '#ffc04a', [0, 0.95, 0.48]); bob.add(b.build());
  head.position.set(0, 1.5, 0.5);
  const h = new Kit().add(sph(0.23), f, [0, 0, 0]).add(sph(0.17), '#d9b48c', [0, -0.07, 0.2], [0, 0, 0], [0.95, 0.8, 1.1]);
  for (const s of [-1, 1]) {
    h.add(sph(0.05, 12), '#fff', [s * 0.1, 0.05, 0.185]).add(sph(0.032, 10), '#241820', [s * 0.09, 0.045, 0.22]).add(sph(0.1, 10), f, [s * 0.27, 0.06, -0.05], [0, 0, s * 0.4], [1.4, 0.6, 0.4]);
    h.add(cyl(0.024, 0.035, 0.5, 8), '#e8d3ae', [s * 0.2, 0.4, -0.05], [0, 0, s * -0.4]).add(cyl(0.018, 0.024, 0.26, 8), '#e8d3ae', [s * 0.33, 0.45, -0.05], [0, 0, s * -1.2]).add(cyl(0.018, 0.024, 0.2, 8), '#e8d3ae', [s * 0.2, 0.62, 0], [0.3, 0, s * 0.3]).add(sph(0.045, 8), s < 0 ? '#d8453f' : '#3f9a6a', [s * 0.44, 0.45, -0.05]);
  }
  head.add(h.build(), new Kit().add(sph(0.075, 14), '#e8cfa6', [0, -0.03, 0.4], [0, 0, 0], 1, 1.7).build(MATS.glow, false)); bob.add(head);
  return { root, bob, head, height: 2.3, kind: 'deer' };
}
export function snowman(v = 0, boss = false): Rig {
  const root = new THREE.Group(), bob = new THREE.Group(), head = new THREE.Group(), w = '#f3f8fc'; root.add(bob);
  const hatC = ['#d8453f', '#2f7f86', '#7a4a9a', '#e8a13a'][v % 4];
  const b = new Kit().add(sph(0.46), w, [0, 0.4, 0], [0, 0, 0], [1, 0.9, 1]).add(sph(0.34), w, [0, 0.95, 0], [0, 0, 0], [1, 0.92, 1]);
  for (let i = 0; i < 3; i++) b.add(sph(0.04, 8), '#241820', [0, 0.78 + i * 0.13, 0.32 + (i === 1 ? 0.02 : 0)]);
  b.add(new THREE.TorusGeometry(0.22, 0.07, 10, 20), hatC, [0, 1.2, 0], [Math.PI / 2, 0, 0]).add(rbox(0.13, 0.34, 0.05), hatC, [0.16, 1.05, 0.29], [-0.1, 0, 0.12]); bob.add(b.build());
  head.position.y = 1.44;
  const h = new Kit().add(sph(0.27), w).add(new THREE.ConeGeometry(0.055, 0.34, 10), '#ff8a2b', [0, -0.01, 0.38], [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) h.add(sph(0.036, 8), '#241820', [s * 0.095, 0.07, 0.24]).add(rbox(0.12, 0.028, 0.03, 0.01), '#241820', [s * 0.1, 0.145, 0.235], [0, 0, s * 0.4]);
  for (let i = 0; i < 5; i++) h.add(sph(0.018, 6), '#241820', [(i - 2) * 0.05, -0.13 - Math.abs(i - 2) * 0.014, 0.232]);
  if (boss) hat(h, 'cap', '#d8453f', '#ffc04a'); else if (v % 2) h.add(cyl(0.2, 0.24, 0.26), '#8fa0a8', [0.03, 0.31, 0], [0, 0, -0.15]); else hat(h, 'beanie', hatC, '#fff4dc');
  head.add(h.build()); bob.add(head);
  const arm = (s: number) => { const g = new THREE.Group(); g.position.set(s * 0.3, 1.0, 0); g.add(new Kit().add(cyl(0.02, 0.03, 0.55, 6), '#5a3a26', [s * 0.24, 0.1, 0], [0, 0, s * -1.15]).add(cyl(0.012, 0.016, 0.18, 5), '#5a3a26', [s * 0.45, 0.26, 0], [0, 0, s * -0.4]).add(cyl(0.012, 0.016, 0.16, 5), '#5a3a26', [s * 0.5, 0.18, 0], [0, 0, s * -1.7]).build()); return g; };
  const armL = arm(-1), armR = arm(1);
  const sign = new Kit().add(cyl(0.025, 0.025, 0.9, 6), '#8a5a3c', [-0.52, 0.45, 0]).add(rbox(0.62, 0.42, 0.04), '#fff4dc', [-0.52, 0.95, 0]).add(rbox(0.42, 0.05, 0.02, 0.008), '#d8453f', [-0.52, 1.03, 0.03]).add(rbox(0.34, 0.05, 0.02, 0.008), '#d8453f', [-0.52, 0.93, 0.03]).add(sph(0.05, 8), '#d8453f', [-0.4, 0.84, 0.02], [0, 0, 0], [1, 1, 0.3]).build();
  armL.add(sign); bob.add(armL, armR); return { root, bob, head, armL, armR, height: 2.1, kind: 'snowman' };
}
export function cuckoo(): Rig {
  const root = new THREE.Group(), bob = new THREE.Group(), head = new THREE.Group(); root.add(bob); head.position.y = 0.2;
  bob.add(new Kit().add(sph(0.14), '#b8323a', [0, 0.05, 0], [0.3, 0, 0], [0.9, 0.9, 1.2]).add(rbox(0.1, 0.03, 0.2, 0.01), '#7a2230', [0, 0.05, -0.2], [0.4, 0, 0]).add(sph(0.1, 12), '#ffd9a0', [0, 0.02, 0.06]).build());
  const h = new Kit().add(sph(0.12), '#b8323a').add(new THREE.ConeGeometry(0.04, 0.13, 8), '#ffc04a', [0, -0.01, 0.15], [Math.PI / 2, 0, 0]).add(cyl(0.01, 0.01, 0.1, 5), '#7a2230', [0, 0.14, 0], [0.4, 0, 0]);
  for (const s of [-1, 1]) h.add(sph(0.04, 10), '#fff', [s * 0.055, 0.03, 0.08]).add(sph(0.022, 8), '#241820', [s * 0.055, 0.03, 0.112]); head.add(h.build()); bob.add(head);
  const wing = (s: number) => { const g = new THREE.Group(); g.position.set(s * 0.12, 0.08, 0); g.add(new Kit().add(sph(0.12, 10), '#8f2433', [s * 0.07, 0, -0.03], [0, 0, 0], [1.1, 0.2, 0.75]).build()); return g; };
  const armL = wing(-1), armR = wing(1); bob.add(armL, armR); root.scale.setScalar(1.25); return { root, bob, head, armL, armR, height: 0.6, kind: 'bird' };
}

export function makeRig(kind: string): Rig {
  if (kind === 'gertrude') return goose(); if (kind === 'rudi') return deer(); if (kind === 'frigo') return snowman(0, true); if (kind === 'cuckoo') return cuckoo();
  if (kind.startsWith('snow')) return snowman(Number(kind.slice(4)) || 0);
  return person(NPC_LOOK[kind] ?? roleById(kind));
}

/** Tek animasyon işlevi: yürüme, boşta durma, dans, sersemleme. */
export function animate(r: Rig, t: number, o: { speed: number; dance?: boolean; stun?: boolean; throwT?: number; phase?: number }) {
  const p = o.phase ?? 0, w = Math.min(1, o.speed / 4), c = t * (8 + o.speed * 0.9) + p;
  const sw = Math.sin(c) * 0.85 * w, idle = Math.sin(t * 2 + p);
  r.bob.position.y = Math.abs(Math.sin(c)) * 0.07 * w + idle * 0.008; r.bob.rotation.set(w * 0.1, 0, Math.sin(c) * 0.045 * w); r.bob.scale.set(1, 1 + idle * 0.008, 1);
  r.head.rotation.set(idle * 0.02, Math.sin(t * 0.7 + p) * 0.13 * (1 - w), Math.sin(c + 0.6) * 0.05 * w);
  if (r.legL && r.legR) { r.legL.rotation.x = sw; r.legR.rotation.x = -sw; }
  if (r.armL && r.armR) {
    if (r.kind === 'person') { r.armL.rotation.set(-sw * 0.9, 0, -0.28); r.armR.rotation.set(sw * 0.9, 0, 0.28); }
    else if (r.kind === 'bird') { const f = Math.sin(t * 17) * 0.8; r.armL.rotation.z = f; r.armR.rotation.z = -f; r.bob.position.y = Math.sin(t * 3) * 0.06; }
    else { r.armL.rotation.z = idle * 0.08 - sw * 0.25; r.armR.rotation.z = -idle * 0.08 + sw * 0.25; }
  }
  if (o.dance) {
    const d = t * 9 + p; r.bob.position.y = Math.abs(Math.sin(d)) * 0.17; r.bob.rotation.set(0, Math.sin(d / 2) * 0.7, Math.sin(d) * 0.17); r.head.rotation.z = Math.sin(d + 1) * 0.28;
    if (r.armL && r.armR && r.kind === 'person') { r.armL.rotation.z = -1.9 + Math.sin(d) * 0.9; r.armR.rotation.z = 1.9 + Math.sin(d) * 0.9; }
  }
  if (o.stun) { r.head.rotation.y = Math.sin(t * 10) * 0.6; r.bob.rotation.z = Math.sin(t * 7) * 0.14; }
  if (o.throwT !== undefined && o.throwT < 0.35 && r.armR && r.kind === 'person') { const k = o.throwT / 0.35; r.armR.rotation.x = -2.7 + k * 3.4; r.bob.rotation.y = 0.35 - k * 0.7; }
}
