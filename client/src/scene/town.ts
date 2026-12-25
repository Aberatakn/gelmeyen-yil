/** Kasaba: arazi, orman, büyük çam, fenerler, gölet, ışık zincirleri. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ZONES, poi } from '../../../shared/map.ts';
import { building, iconTexture, type BuiltBuilding } from './buildings.ts';
import { Kit, MATS } from './kit.ts';
import { S, addSparkle, box, cyl, glowSprite, mat, mesh, rbox, rng, snowMat, sph, textTexture, letSeeThrough } from './mat.ts';

export interface LightSrc { p: THREE.Vector3; color: string; power: number; range: number; on: boolean }
export interface Fader { hide?: THREE.Object3D[]; x: number; z: number; hw: number; height: number; depth: number; mats: THREE.Material[]; o: number }
export interface ZoneView {
  group: THREE.Group; lights: LightSrc[]; faders: Fader[]; height(x: number, z: number): number; update(t: number, dt: number): void;
  setLamps?(on: boolean[]): void; setTree?(slots: (string | null)[], glow: number): void; setPower?(id: string, on: boolean): void; ropes?: Map<string, THREE.Object3D>; smoke?: THREE.Vector3[]; doors?: THREE.Object3D[]; plates?: THREE.Object3D[]; indoor: boolean;
}
const Z = ZONES.town, W = Z.w * S, H = Z.h * S;

/* Patikalar: [x1,y1,x2,y2] harita pikseli */
const hub: [number, number] = [960, 850];
const paths: [number, number, number, number][] = [
  [960, 850, 960, 420], [960, 640, 640, 420], [640, 420, 330, 400], [960, 640, 1290, 420], [1290, 420, 1650, 400], [1650, 400, 1780, 420], [960, 780, 440, 725], [960, 780, 1490, 725], [1490, 725, 1760, 600],
  [960, 850, 480, 980], [480, 980, 270, 1045], [960, 850, 1420, 960], [1420, 960, 1650, 1055], [960, 850, 960, 1090], [960, 1090, 1130, 1290], [1130, 1290, 1400, 1325], [960, 1090, 700, 1000], [700, 1000, 480, 1170],
].map(p => p as [number, number, number, number]);
function pathDist(x: number, y: number) { let m = 1e9; for (const [a, b, c, d] of paths) { const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))); m = Math.min(m, Math.hypot(x - a - t * (c - a), y - b - t * (d - b))); } return m; }
const noise = (x: number, z: number) => Math.sin(x * 0.55 + 1.3) * Math.cos(z * 0.47) * 0.5 + Math.sin(x * 1.21 + z * 0.9) * 0.27 + Math.sin(z * 1.9 - x * 0.7) * 0.13;
const sstep = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export function townHeight(x: number, z: number): number {
  const px = x / S, py = z / S, plaza = Math.hypot((px - hub[0]) / 1.25, py - hub[1] + 60), pond = Math.hypot((px - 480) / 200, (py - 1230) / 98);
  const free = sstep(22, 85, pathDist(px, py)) * sstep(210, 300, plaza) * sstep(1, 1.5, pond);
  const out = Math.max(-x, x - W, -z, z - H, 0);
  return free * (0.2 + noise(x, z) * 0.2) - (1 - sstep(0.92, 1.06, pond)) * 0.12 + sstep(0, 26, out) * 7 + (out > 0 ? noise(x * 0.3, z * 0.3) * Math.min(3, out * 0.25) : 0);
}

function groundTexture() {
  return textTexture(4096, 3004, x => {
    const k = 4096 / Z.w, r = rng(5); x.scale(k, k); x.fillStyle = '#f0f6fc'; x.fillRect(0, 0, Z.w, Z.h);
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${r() > 0.5 ? '190,214,236' : '255,255,255'},${0.08 + r() * 0.12})`; x.beginPath(); x.ellipse(r() * Z.w, r() * Z.h, 20 + r() * 70, 12 + r() * 34, r() * 3, 0, 7); x.fill(); }
    const cob = (cx: number, cy: number, a: number) => { const v = 118 + r() * 58; x.fillStyle = `rgba(${v + 10},${v},${v + 6},${a})`; x.beginPath(); x.ellipse(cx, cy, 5.4 + r() * 1.6, 4.4 + r() * 1.3, r() * 3, 0, 7); x.fill(); x.fillStyle = `rgba(255,255,255,${0.2 * a})`; x.beginPath(); x.ellipse(cx - 1, cy - 1.4, 3, 1.6, 0, 0, 7); x.fill(); };
    for (const w of [66, 50]) { x.strokeStyle = w === 66 ? 'rgba(196,208,224,.55)' : 'rgba(128,124,140,.6)'; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; for (const p of paths) { const n = Math.ceil(Math.hypot(p[2] - p[0], p[3] - p[1]) / 7); x.fillStyle = w === 66 ? 'rgba(190,204,222,.16)' : 'rgba(118,116,134,.17)'; for (let i = 0; i <= n; i++) { x.beginPath(); x.arc(p[0] + ((p[2] - p[0]) * i) / n + (r() - 0.5) * 9, p[1] + ((p[3] - p[1]) * i) / n + (r() - 0.5) * 9, w * (0.4 + r() * 0.16), 0, 7); x.fill(); } } x.fillStyle = x.strokeStyle; x.beginPath(); x.ellipse(960, 790, w === 66 ? 282 : 262, w === 66 ? 222 : 205, 0, 0, 7); x.fill(); }
    for (let gy = 90; gy < Z.h; gy += 10.5) for (let gx = 0; gx < Z.w; gx += 12.5) { const px = gx + ((gy / 10.5) % 2) * 6 + r() * 2, py = gy + r() * 2, pl = Math.hypot((px - 960) / 262, (py - 790) / 205), d = Math.min(pathDist(px, py) / 27, pl); if (d < 1) { const cover = noise(px * S * 2.4, py * S * 2.4) * 0.5 + 0.5; if (r() > cover * 0.62 + sstep(0.55, 1, d) * 0.6) cob(px, py, 0.95); } }
    for (let ring = 1; ring < 4; ring++) for (let i = 0; i < ring * 22; i++) { const a = (i / (ring * 22)) * Math.PI * 2, c = ['#b8323a', '#e0a13a', '#2f7d6b'][ring - 1]; x.fillStyle = c; x.globalAlpha = 0.62; x.beginPath(); x.ellipse(960 + Math.cos(a) * (62 + ring * 22), 775 + Math.sin(a) * (50 + ring * 18), 5.6, 4.4, a, 0, 7); x.fill(); } x.globalAlpha = 1;
    for (let i = 0; i < 5200; i++) { const a = r() * 7, d = 120 + Math.sqrt(r()) * 200; x.fillStyle = `rgba(240,247,255,${0.25 + r() * 0.4})`; x.beginPath(); x.ellipse(960 + Math.cos(a) * d * 1.15, 790 + Math.sin(a) * d * 0.95, 1 + r() * 4.5, 1 + r() * 3, r() * 3, 0, 7); x.fill(); }
  });
}

/** Çam: her katmanda aşağı sarkan ayrı dallar; yukarı bakan yüzeyler kar tutar. */
function pineGeometry(seed: number, layers = 7, tall = 3.6, rad = 1.15, snow = 1, branches = 11) {
  const r = rng(seed), k = new Kit(), out: THREE.BufferGeometry[] = [], n = new THREE.Vector3(), green = new THREE.Color(), white = new THREE.Color('#f1f8ff'); k.add(cyl(rad * 0.09, rad * 0.15, 1.0, 8), '#5a3a28', [0, 0.4, 0]);
  const paint = (g0: THREE.BufferGeometry, low: number) => {
    const g = g0.index ? g0.toNonIndexed() : g0; g.computeVertexNormals(); const nn = g.attributes.normal, p = g.attributes.position, c = new Float32Array(p.count * 3);
    for (let v = 0; v < p.count; v++) { n.fromBufferAttribute(nn, v); const s = THREE.MathUtils.smoothstep(n.y + Math.sin(p.getX(v) * 9 + p.getZ(v) * 7 + seed) * 0.16, 0.34, 0.66) * snow; green.set('#17503f').lerp(new THREE.Color('#3b8463'), low).lerp(white, s); c[v * 3] = green.r; c[v * 3 + 1] = green.g; c[v * 3 + 2] = green.b; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); out.push(g);
  };
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
  for (let i = 0; i < layers; i++) {
    const f = i / layers, R = rad * (1 - f * 0.86), y = 0.62 + f * tall, cnt = Math.max(5, Math.round(branches * (1 - f * 0.45)));
    const core = new THREE.ConeGeometry(R * 0.62, (tall / layers) * 2.3, 9, 1, true); core.translate(0, y + (tall / layers) * 0.75, 0); paint(core, 0.05);
    for (let j = 0; j < cnt; j++) {
      const a = (j / cnt) * Math.PI * 2 + i * 0.7 + r() * 0.25, L = R * (0.86 + r() * 0.26), w = R * (2.5 / cnt) * 1.12, g = new THREE.ConeGeometry(w, L, 6, 2); g.scale(1, 1, 0.5); g.translate(0, L * 0.42, 0);
      const gp = g.attributes.position; for (let v = 0; v < gp.count; v++) { const t = gp.getY(v) / L; gp.setZ(v, gp.getZ(v) - t * t * L * 0.1); }
      dir.set(Math.cos(a), -0.34 - r() * 0.14, Math.sin(a)).normalize(); const side = new THREE.Vector3().crossVectors(dir, up).normalize(), nrm = new THREE.Vector3().crossVectors(side, dir).normalize(); m.makeBasis(side, dir, nrm); q.setFromRotationMatrix(m); g.applyQuaternion(q); g.translate(Math.cos(a) * R * 0.1, y + r() * 0.05, Math.sin(a) * R * 0.1); paint(g, 0.55 + r() * 0.4);
    }
  }
  const tip = new THREE.ConeGeometry(rad * 0.13, tall * 0.2, 7); tip.translate(0, 0.62 + tall * 1.04, 0); paint(tip, 0.4); return mergeGeometries([k.geometry(), ...out])!;
}

export function town(): ZoneView {
  const g = new THREE.Group(), lights: LightSrc[] = [], faders: Fader[] = [], ropes = new Map<string, THREE.Object3D>(), smoke: THREE.Vector3[] = [], r = rng(42);
  /* Zemin */
  const M = 46, gw = W + M * 2, gh = H + M * 2, geo = new THREE.PlaneGeometry(gw, gh, 300, 260); geo.rotateX(-Math.PI / 2); geo.translate(W / 2, 0, H / 2);
  const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, townHeight(x, z)); uv.setXY(i, THREE.MathUtils.clamp(x / W, 0.001, 0.999), THREE.MathUtils.clamp(1 - z / H, 0.001, 0.999)); } geo.computeVertexNormals();
  const gt = groundTexture(), gm = new THREE.MeshPhysicalMaterial({ map: gt, bumpMap: gt, bumpScale: 1.4, roughness: 0.8, sheen: 0.45, sheenColor: new THREE.Color('#8fbcff'), sheenRoughness: 0.5 }); addSparkle(gm);
  const ground = new THREE.Mesh(geo, gm); ground.receiveShadow = true; g.add(ground);

  /* Orman */
  const pm = letSeeThrough(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide })), geos = [1, 2, 3].map(s => pineGeometry(s * 31, 11, 3.0 + s * 0.4, 1.12 + s * 0.08, 0.95, 19)), far: { x: number; y: number; s: number }[] = [];
  for (let i = 0; i < 420; i++) { const side = r(); let x = -M * 0.8 + r() * (W + M * 1.6), z = -M * 0.8 + r() * (H + M * 1.6); if (x > -1 && x < W + 1 && z > -1 && z < H + 1) { if (side < 0.45) z = -1.5 - r() * 24; else if (side < 0.7) x = -1.5 - r() * 26; else if (side < 0.95) x = W + 1.5 + r() * 26; else z = H + 2 + r() * 6; } if (z > H + 1) continue; far.push({ x: x / S, y: z / S, s: 1.1 + r() * 1.1 }); }
  const near = Z.trees.map(t => ({ ...t, s: t.s * 1.05 })), d = new THREE.Object3D(), farGeos = [4, 5].map(s => pineGeometry(s * 17, 5, 3.5, 1.15, 1, 7));
  const plant = (set: THREE.BufferGeometry[], all: typeof far, shadow: boolean) => set.forEach((pg, gi) => { const list = all.filter((_, i) => i % set.length === gi), im = new THREE.InstancedMesh(pg, pm, list.length); list.forEach((t, i) => { const x = t.x * S, z = t.y * S; d.position.set(x, townHeight(x, z) - 0.1, z); d.rotation.set((r() - 0.5) * 0.06, r() * 6.28, (r() - 0.5) * 0.06); d.scale.set(t.s, t.s * (0.92 + r() * 0.3), t.s); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); im.castShadow = im.receiveShadow = shadow; im.computeBoundingSphere(); g.add(im); }); plant(geos, near, true); plant(farGeos, far, false);

  /* Dağlar */
  const mk = new Kit(); for (let i = 0; i < 26; i++) { const h = 14 + r() * 20, x = -60 + i * 7.2 + r() * 5, z = -52 - r() * 28; mk.add(new THREE.ConeGeometry(h * 0.85, h, 7), '#8ea9c8', [x, h / 2 - 3, z], [0, r() * 6, 0]).add(new THREE.ConeGeometry(h * 0.44, h * 0.5, 7), '#eef5fb', [x, h * 0.76 - 3, z], [0, r() * 6, 0]); } g.add(mk.build(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }), false));

  /* Binalar */
  const bs: BuiltBuilding[] = Z.buildings.map(building); const power = new Map<string, { b: BuiltBuilding; l: LightSrc[] }>();
  for (const b of bs) { g.add(b.group); faders.push({ x: b.x, z: b.z, hw: b.hw, height: b.height, depth: 3.75, mats: b.mats, o: 1 }); if (b.smoke) smoke.push(b.smoke); const l = b.lights.map(v => ({ p: v, color: '#ff9b45', power: 13, range: 8, on: true })); lights.push(...l); power.set(b.id, { b, l }); }

  /* Kıpır kıpır küçük nesneler */
  const props = new Kit(), shiny = new Kit(), snow = new Kit(), glow = new Kit(), at = (id: string) => { const q = poi('town', id)!; return [q.x * S, q.y * S] as const; }, sn = (x: number, y: number, z: number, s: [number, number, number]) => snow.add(sph(1, 14), '#fff', [x, y, z], [0, 0, 0], s);
  { // sahne
    const x = 30, z = 32.2; props.add(cyl(2.45, 2.6, 0.45, 8), '#8a5a3c', [x, 0.22, z], [0, Math.PI / 8, 0]).add(cyl(2.35, 2.35, 0.06, 8), '#c99a68', [x, 0.47, z], [0, Math.PI / 8, 0]);
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 + Math.PI / 8; props.add(cyl(0.07, 0.07, 2.5, 8), '#f3e6cc', [x + Math.cos(a) * 2.2, 1.7, z + Math.sin(a) * 2.2]); for (let j = 0; j < 5; j++) { const b = a + (j / 5) * (Math.PI / 4); glow.add(sph(0.055, 8), ['#ff5a4a', '#ffc04a', '#58d08a', '#5ab8ff', '#ff8ad0'][j], [x + Math.cos(b) * 2.3, 2.84 - Math.sin((j / 5) * Math.PI) * 0.14, z + Math.sin(b) * 2.3], [0, 0, 0], 1, 2.4); } if (i !== 1 && i !== 2) props.add(rbox(1.7, 0.07, 0.07, 0.02), '#f3e6cc', [x + Math.cos(a + Math.PI / 8) * 2.05, 1.05, z + Math.sin(a + Math.PI / 8) * 2.05], [0, -a - Math.PI / 8 + Math.PI / 2, 0]); }
    props.add(new THREE.ConeGeometry(2.8, 1.25, 8), '#a8383b', [x, 3.5, z], [0, Math.PI / 8, 0]); snow.add(new THREE.ConeGeometry(2.5, 1.1, 8), '#fff', [x, 3.78, z], [0, Math.PI / 8, 0]); sn(x, 4.35, z, [0.35, 0.3, 0.35]); shiny.add(sph(0.14), '#d9a441', [x, 4.7, z]);
    props.add(rbox(0.5, 0.9, 0.35, 0.05), '#5a3a28', [x - 1.1, 0.95, z - 0.5]).add(cyl(0.28, 0.28, 0.35), '#b8323a', [x + 1.1, 0.7, z - 0.4]).add(cyl(0.29, 0.29, 0.05), '#fff4dc', [x + 1.1, 0.88, z - 0.4]); lights.push({ p: new THREE.Vector3(x, 2.4, z + 1.2), color: '#ffc27a', power: 16, range: 9, on: true });
  }
  { const [x, z] = [21.87, 30.1]; for (let i = 0; i < 14; i++) { const a = i * 0.4488; props.add(rbox(0.34, 0.75, 0.26, 0.06), i % 2 ? '#8d93a0' : '#787f8d', [x + Math.cos(a) * 0.72, 0.36, z + Math.sin(a) * 0.72], [0, -a + Math.PI / 2, 0]); sn(x + Math.cos(a) * 0.72, 0.76, z + Math.sin(a) * 0.72, [0.2, 0.1, 0.2]); } props.add(cyl(0.6, 0.6, 0.02), '#0b1420', [x, 0.4, z]); for (const s of [-1, 1]) props.add(rbox(0.13, 2.0, 0.13, 0.03), '#6b4a32', [x + s * 0.78, 1.0, z]); props.add(cyl(0.06, 0.06, 1.6, 8), '#5a3a28', [x, 1.55, z], [0, 0, Math.PI / 2]).add(cyl(0.16, 0.13, 0.26), '#8a5a3c', [x, 1.0, z]).add(cyl(0.012, 0.012, 0.45, 5), '#d9c7ae', [x, 1.32, z]); for (const s of [-1, 1]) { props.add(rbox(1.3, 0.07, 1.4, 0.02), '#7a3a35', [x + s * 0.5, 2.15, z], [0, 0, -s * 0.55]); snow.add(rbox(1.25, 0.18, 1.42, 0.08), '#fff', [x + s * 0.5, 2.27, z], [0, 0, -s * 0.55]); } }
  { const [x, z] = [24.68, 12.9]; props.add(rbox(1.15, 1.15, 0.9, 0.12), '#8a4a3c', [x, 0.57, z]).add(rbox(0.5, 1.4, 0.5, 0.05), '#7a4035', [x, 1.75, z - 0.1]); glow.add(new THREE.CircleGeometry(0.3, 20), '#ff8a2b', [x, 0.6, z + 0.455], [0, 0, 0], 1, 3); shiny.add(new THREE.TorusGeometry(0.33, 0.06, 8, 24), '#3a3a42', [x, 0.6, z + 0.46]); sn(x, 1.18, z + 0.2, [0.55, 0.1, 0.25]); for (let i = 0; i < 4; i++) shiny.add(sph(0.1), ['#ff8ad0', '#5ab8ff', '#58d08a', '#ffc04a'][i], [x + 0.75 + (i % 2) * 0.24, 0.1, z + 0.3 + Math.floor(i / 2) * 0.24]); lights.push({ p: new THREE.Vector3(x, 0.9, z + 1.1), color: '#ff7a2e', power: 14, range: 6, on: true }); smoke.push(new THREE.Vector3(x, 2.6, z)); }
  { const [x, z] = [55.6, 12.5]; for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.5; props.add(cyl(0.035, 0.045, 1.25, 7), '#6b4a32', [x + Math.cos(a) * 0.28, 0.58, z + Math.sin(a) * 0.28], [Math.sin(a) * -0.45, 0, Math.cos(a) * 0.45]); } shiny.add(cyl(0.12, 0.16, 1.25, 18), '#d9a441', [x, 1.35, z], [-0.95, 0, 0.25]).add(cyl(0.18, 0.18, 0.12, 18), '#7a5420', [x - 0.14, 1.7, z - 0.48], [-0.95, 0, 0.25]); }
  { const [x, z] = [55, 17.4]; props.add(rbox(0.6, 0.09, 1.7, 0.04), '#c9702e', [x, 0.4, z]).add(rbox(0.6, 0.07, 0.4, 0.03), '#a8383b', [x, 0.62, z - 0.75], [0.9, 0, 0]); for (const s of [-1, 1]) { shiny.add(rbox(0.05, 0.05, 1.8, 0.02), '#b9c4cc', [x + s * 0.26, 0.12, z]).add(new THREE.TorusGeometry(0.22, 0.025, 6, 14, Math.PI), '#b9c4cc', [x + s * 0.26, 0.33, z + 0.9], [0, Math.PI / 2, 0]); for (const q of [-0.5, 0.4]) props.add(cyl(0.025, 0.025, 0.28, 6), '#6b4a32', [x + s * 0.26, 0.25, z + q]); } sn(x, 0.46, z, [0.25, 0.08, 0.6]); props.add(rbox(1.6, 0.08, 2.4, 0.03), '#8a5a3c', [x + 1.6, 0.6, z - 0.2], [0.35, 0, 0]); snow.add(rbox(1.5, 0.16, 2.3, 0.07), '#fff', [x + 1.6, 0.7, z - 0.2], [0.35, 0, 0]); }
  { const [x, z] = [12.8, 31.9]; props.add(cyl(0.07, 0.07, 1, 8), '#3a2a26', [x, 0.5, z]).add(rbox(0.52, 0.5, 0.66, 0.16), '#b8323a', [x, 1.15, z]).add(rbox(0.3, 0.05, 0.02, 0.01), '#fff4dc', [x, 1.22, z + 0.335]).add(rbox(0.05, 0.3, 0.05, 0.01), '#ffc04a', [x + 0.29, 1.35, z]); sn(x, 1.42, z, [0.28, 0.1, 0.34]); }
  { // gar: ray ve kar
    for (let x = -30; x < W + 30; x += 0.7) props.add(rbox(0.22, 0.09, 1.5, 0.02), '#5a4032', [x, 0.05 + Math.max(0, townHeight(x, 42.6)), 42.6]); for (const s of [-0.5, 0.5]) shiny.add(rbox(W + 60, 0.09, 0.07, 0.02), '#9aa7b0', [W / 2, 0.15, 42.6 + s]);
  }
  /* Çitler, banklar, kar topu yığınları, hediyeler */
  const bench = (x: number, z: number, ry: number) => { const c = Math.cos(ry), s = Math.sin(ry), q = (dx: number, dz: number): [number, number] => [x + dx * c + dz * s, z - dx * s + dz * c]; for (const [dz, y, rx] of [[0, 0.45, 0], [0.16, 0.45, 0], [-0.17, 0.75, 1.4]] as const) { const [a, b] = q(0, dz); props.add(rbox(1.5, 0.05, 0.14, 0.02), '#a86b3c', [a, y, b], [rx, ry, 0]); } for (const dx of [-0.6, 0.6]) { const [a, b] = q(dx, 0.02); props.add(rbox(0.07, 0.45, 0.4, 0.02), '#2e3440', [a, 0.22, b], [0, ry, 0]); } sn(x, 0.5, z, [0.55, 0.07, 0.16]); };
  bench(24.8, 21.6, 0.7); bench(35.2, 21.4, -0.7); bench(24.6, 28.2, 2.3); bench(35.5, 28.6, -2.3); bench(20, 36.3, 2.2);
  const gifts: [number, number, number, string, string][] = [[28.2, 24.7, 0.5, '#d8453f', '#ffd45c'], [28.8, 25.2, 0.34, '#2f7f86', '#fff4dc'], [31.7, 24.8, 0.55, '#3f8a5a', '#d8453f'], [32.2, 25.4, 0.32, '#ffc04a', '#b8323a'], [31.1, 25.35, 0.3, '#8a4a9a', '#ffd45c'], [29.4, 25.4, 0.26, '#ff8ad0', '#fff4dc']];
  for (const [x, z, s, c, rb] of gifts) { const a = r() * 0.8; props.add(rbox(s * 1.3, s, s * 1.2, 0.03), c, [x, s / 2, z], [0, a, 0]).add(rbox(s * 1.33, s * 1.02, s * 0.2, 0.01), rb, [x, s / 2, z], [0, a, 0]).add(rbox(s * 0.2, s * 1.02, s * 1.23, 0.01), rb, [x, s / 2, z], [0, a, 0]); for (const q of [-1, 1]) props.add(new THREE.TorusGeometry(s * 0.17, s * 0.05, 6, 14), rb, [x + q * s * 0.14, s * 1.1, z], [0.3, a, q * 0.6]); }
  for (const b of Z.buildings) if (b.style !== 'tower') for (const s of [-1, 1]) { const x = b.x * S + s * (b.w * S / 2 + 0.75), z = b.y * S - 0.1; props.add(new THREE.ConeGeometry(0.36, 1.15, 10), '#246048', [x, 0.85, z]).add(cyl(0.24, 0.19, 0.36, 12), '#a8583c', [x, 0.2, z]); snow.add(new THREE.ConeGeometry(0.2, 0.55, 10), '#fff', [x, 1.2, z]); for (let i = 0; i < 7; i++) glow.add(sph(0.034, 6), ['#ffc04a', '#ff5a4a', '#5ab8ff'][i % 3], [x + Math.cos(i * 2) * (0.32 - i * 0.035), 0.45 + i * 0.12, z + Math.abs(Math.sin(i * 2)) * (0.32 - i * 0.035)], [0, 0, 0], 1, 2.4); }

  /* Gölet */
  const [px, pz] = [15, 38.4], ice = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshPhysicalMaterial({ color: '#7fb4d6', roughness: 0.14, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08, map: textTexture(1024, 512, x => { const q = rng(8), gr = x.createRadialGradient(512, 256, 30, 512, 256, 520); gr.addColorStop(0, '#6fa9cf'); gr.addColorStop(0.7, '#a7d2ea'); gr.addColorStop(1, '#f2faff'); x.fillStyle = gr; x.fillRect(0, 0, 1024, 512); x.strokeStyle = 'rgba(255,255,255,.65)'; for (let i = 0; i < 46; i++) { x.lineWidth = 0.6 + q() * 2.4; let a = q() * 1024, b = q() * 512, th = q() * 7; x.beginPath(); x.moveTo(a, b); for (let j = 0; j < 7; j++) { th += (q() - 0.5) * 1.1; a += Math.cos(th) * 34; b += Math.sin(th) * 20; x.lineTo(a, b); } x.stroke(); } }) }));
  ice.rotation.x = -Math.PI / 2; ice.scale.set(6.1, 3.0, 1); ice.position.set(px, -0.035, pz); ice.receiveShadow = true; g.add(ice); for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.283; sn(px + Math.cos(a) * 6.25, -0.02, pz + Math.sin(a) * 3.12, [0.45 + r() * 0.3, 0.16 + r() * 0.14, 0.36]); }

  /* Fenerler */
  const lamps = [0, 1, 2, 3, 4].map(i => {
    const [x, z0] = at('lamp' + i), z = z0 - 0.37; shiny.add(cyl(0.06, 0.1, 2.7, 12), '#26303c', [x, 1.35, z]).add(cyl(0.2, 0.26, 0.24, 12), '#26303c', [x, 0.12, z]).add(cyl(0.31, 0.2, 0.09, 6), '#26303c', [x, 2.72, z]).add(new THREE.ConeGeometry(0.4, 0.3, 6), '#26303c', [x, 3.42, z]); for (let k = 0; k < 6; k++) shiny.add(cyl(0.017, 0.017, 0.56, 5), '#26303c', [x + Math.cos(k * 1.047) * 0.27, 3.02, z + Math.sin(k * 1.047) * 0.27]); sn(x, 3.52, z, [0.32, 0.12, 0.32]); props.add(rbox(0.36, 0.44, 0.2, 0.04), '#b8323a', [x, 1.15, z + 0.13]); for (let k = 0; k < 3; k++) props.add(sph(0.04, 8), '#ffc04a', [x - 0.1 + k * 0.1, 1.2, z + 0.24]);
    const m = new THREE.MeshBasicMaterial({ color: '#ffd080' }), b = new THREE.Mesh(cyl(0.24, 0.19, 0.5, 6), m); b.position.set(x, 3.02, z); g.add(b); const halo = glowSprite('#ffae4a', 3.6, 0.6); halo.position.set(x, 3.02, z); g.add(halo);
    const pool = glowSprite('#ff9a3c', 1, 0); const spot = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshBasicMaterial({ map: pool.material.map, color: '#ff9a3c', transparent: true, opacity: 0.26, blending: THREE.AdditiveBlending, depthWrite: false })); spot.rotation.x = -Math.PI / 2; spot.position.set(x, 0.26, z); spot.renderOrder = 2; g.add(spot);
    const l: LightSrc = { p: new THREE.Vector3(x, 2.9, z + 0.3), color: '#ffb35c', power: 34, range: 13, on: true }; lights.push(l); return { m, halo, spot, l };
  });

  /* Meydanı çevreleyen ışık zincirleri */
  const poles: [number, number][] = [[21.3, 19.2], [38.7, 19.2], [40.2, 27.4], [37, 34.3], [23, 34.3], [19.8, 27.4]], cols = ['#ff5a4a', '#ffc04a', '#58d08a', '#5ab8ff', '#ff8ad0'], wire = new Kit();
  poles.forEach(([x, z], i) => { props.add(cyl(0.06, 0.08, 4.1, 8), '#6b4a32', [x, 2, z]); for (let k = 0; k < 12; k++) props.add(new THREE.TorusGeometry(0.09, 0.03, 5, 10), k % 2 ? '#d8453f' : '#fff4dc', [x, 0.5 + k * 0.29, z], [Math.PI / 2 + 0.35, 0, 0]); sn(x, 4.1, z, [0.17, 0.12, 0.17]); const [nx, nz] = poles[(i + 1) % poles.length]; for (const [ex, ez, ey] of [[nx, nz, 4], [30, 23.4, 7.2]]) { const len = Math.hypot(ex - x, ez - z), n = Math.round(len / 0.55); let prev: THREE.Vector3 | null = null; for (let j = 0; j <= n; j++) { const f = j / n, v = new THREE.Vector3(x + (ex - x) * f, 4 + (ey - 4) * f - Math.sin(f * Math.PI) * 0.95, z + (ez - z) * f); if (j && j < n) glow.add(sph(0.068, 7), cols[j % 5], [v.x, v.y - 0.08, v.z], [0, 0, 0], [1, 1.3, 1], 2.6); if (prev) { const mid = prev.clone().add(v).multiplyScalar(0.5), dir = v.clone().sub(prev), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize())); wire.add(cyl(0.012, 0.012, dir.length(), 4), '#1c2430', [mid.x, mid.y, mid.z], [e.x, e.y, e.z]); } prev = v; } } });
  g.add(wire.build(MATS.soft, false));

  /* Çan ipleri */
  for (let i = 0; i < 4; i++) { const [x, z] = at('rope' + i), o = new THREE.Group(); o.position.set(x, 0, z); o.add(new Kit().add(cyl(0.032, 0.032, 3.4, 7), '#d9b77a', [0, 2.7, 0]).add(sph(0.1, 10), '#b8323a', [0, 1.02, 0]).add(cyl(0.1, 0.03, 0.24, 10), '#b8323a', [0, 0.86, 0]).build()); props.add(cyl(0.07, 0.09, 4.4, 8), '#6b4a32', [x + 0.4, 2.2, z]).add(rbox(0.7, 0.09, 0.09, 0.02), '#6b4a32', [x + 0.15, 4.32, z]); sn(x + 0.4, 4.42, z, [0.16, 0.1, 0.16]); g.add(o); ropes.set('rope' + i, o); }

  /* Büyük çam */
  const T = new THREE.Group(); T.position.set(30, 0, 23.2); const tm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, side: THREE.DoubleSide }); const trunk = mesh(pineGeometry(7, 19, 8.7, 2.7, 0.3, 34), tm); T.add(trunk);
  const tb = new Kit(), orn = new Kit(); for (let i = 0; i < 230; i++) { const f = i / 230, a = i * 0.62, R = 2.62 * (1 - f * 0.86), y = 1.15 + f * 8.1; tb.add(sph(0.06, 6), cols[i % 5], [Math.cos(a) * R, y, Math.sin(a) * R], [0, 0, 0], 1, 2.8); if (i % 5 === 0) orn.add(sph(0.16, 14), ['#d8453f', '#ffc04a', '#2f7fa8', '#c25b8a'][(i / 5) % 4], [Math.cos(a + 0.5) * R * 1.02, y - 0.12, Math.sin(a + 0.5) * R * 1.02]); }
  const tbM = MATS.glow.clone(), ornMesh = orn.build(MATS.shiny.clone()), bulbs = tb.build(tbM, false); const deco = new THREE.Group(); deco.add(bulbs); T.add(deco, ornMesh); g.add(T); const th = glowSprite('#ffb85c', 10, 0.13); th.position.set(0, 4.5, 0.4); deco.add(th); const tl: LightSrc = { p: new THREE.Vector3(30, 3.4, 26.4), color: '#ffb45e', power: 50, range: 15, on: true }; lights.push(tl);
  const top = new THREE.Mesh(new THREE.OctahedronGeometry(0.42), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd45c').multiplyScalar(2) })); top.position.y = 10.45; deco.add(top); faders.push({ hide: [deco], x: 30, z: 23.8, hw: 2.1, height: 9, depth: 2.4, mats: [tm, ornMesh.material as THREE.Material], o: 1 });
  const slotPos: [number, number, number][] = [[0, 9.3, 0.75], [-0.75, 5.6, 1.75], [0.75, 5.6, 1.75], [-1.35, 2.7, 2.45], [0, 2.55, 2.8], [1.35, 2.7, 2.45]], slots = slotPos.map(v => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false })); s.position.set(...v); s.scale.setScalar(1.25); s.visible = false; deco.add(s); return s; });

  const snowT = snowMat.clone(); snowT.onBeforeCompile = snowMat.onBeforeCompile; g.add(props.build(letSeeThrough(MATS.soft.clone())), shiny.build(letSeeThrough(MATS.metal.clone())), snow.build(letSeeThrough(snowT))); const glowM = MATS.glow.clone(); g.add(glow.build(glowM, false)); let treeGlow = 0;
  return {
    group: g, lights, faders, ropes, smoke, height: townHeight, indoor: false,
    setLamps(on) { on.forEach((v, i) => { const l = lamps[i]; l.l.on = v; l.halo.visible = l.spot.visible = v; l.m.color.set(v ? '#ffd080' : '#26323e').multiplyScalar(v ? 2 : 1); }); },
    setTree(s, gl) { treeGlow = gl; s.forEach((k, i) => { slots[i].visible = !!k; if (k) { slots[i].material.map = iconTexture(k); slots[i].material.needsUpdate = true; } }); ornMesh.visible = gl > 0.15; tl.on = th.visible = gl > 0.5; top.visible = gl > 0.5; },
    setPower(id, on) { const q = power.get(id); if (q) { q.b.setPower(on); q.l.forEach(l => (l.on = on)); } },
    update(t) { tbM.color.setScalar(treeGlow * (0.8 + Math.sin(t * 2.4) * 0.2) + 0.05); glowM.color.setScalar(0.88 + Math.sin(t * 1.7) * 0.12); top.rotation.y = t; },
  };
}
