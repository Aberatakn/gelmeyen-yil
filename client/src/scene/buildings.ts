/** Kasabanın binaları: ahşap ve taş duvar, kar yüklü çatı, içi ışıklı pencereler. */
import * as THREE from 'three';
import { BUILDING_DEPTH, type Building } from '../../../shared/map.ts';
import { ICONS } from '../art/icons.ts';
import { Kit, MATS } from './kit.ts';
import { S, box, cyl, glowSprite, mat, mesh, rbox, rng, snowMat, sph, textTexture } from './mat.ts';

export const D = BUILDING_DEPTH * S;
export interface BuiltBuilding { group: THREE.Group; hw: number; height: number; z: number; x: number; id: string; mats: THREE.Material[]; smoke?: THREE.Vector3; lights: THREE.Vector3[]; setPower(on: boolean): void }

const paneTex = textTexture(256, 320, x => {
  const g = x.createRadialGradient(128, 210, 10, 128, 170, 210); g.addColorStop(0, '#fff2c4'); g.addColorStop(0.45, '#ffbf5c'); g.addColorStop(1, '#c65a1e'); x.fillStyle = g; x.fillRect(0, 0, 256, 320);
  x.fillStyle = 'rgba(150,40,34,.85)'; x.beginPath(); x.moveTo(0, 0); x.lineTo(92, 0); x.quadraticCurveTo(74, 130, 8, 215); x.lineTo(0, 215); x.fill(); x.beginPath(); x.moveTo(256, 0); x.lineTo(164, 0); x.quadraticCurveTo(182, 130, 248, 215); x.lineTo(256, 215); x.fill();
  x.fillStyle = 'rgba(60,28,20,.75)'; for (const [y, w] of [[205, 34], [232, 46], [262, 60]]) { x.beginPath(); x.moveTo(128, y - 34); x.lineTo(128 + w, y + 14); x.lineTo(128 - w, y + 14); x.fill(); } x.fillRect(120, 270, 16, 26); x.fillRect(0, 292, 256, 28);
});
const iconTex = new Map<string, THREE.Texture>();
/** SVG simgeleri 3B sahnede kullanmak için bir kez doku hâline getirir. */
export async function loadIconTextures() {
  await Promise.all(Object.entries(ICONS).map(([k, svg]) => new Promise<void>(res => {
    const im = new Image(); im.onload = () => { iconTex.set(k, textTexture(192, 192, x => x.drawImage(im, 0, 0, 192, 192))); res(); }; im.onerror = () => res(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  })));
}
export const iconTexture = (k: string) => iconTex.get(k) ?? iconTex.get('question')!;

const signIcon: Record<string, string> = { archive: 'book', workshop: 'gear', tower: 'clock', townhall: 'letter', observatory: 'star', bakery: 'cookie', infirmary: 'heart', post: 'letter', museum: 'penguin', station: 'bell' };
const shade = (c: string, l: number) => '#' + new THREE.Color(c).offsetHSL(0, 0, l).getHexString();

export function building(b: Building): BuiltBuilding {
  const g = new THREE.Group(), w = b.w * S, tower = b.style === 'tower'; g.position.set(b.x * S, 0, b.y * S);
  const wallH = tower ? 8.6 : b.style === 'columns' ? 3.7 : b.style === 'dome' ? 3.1 : 2.9, r = rng(b.x * 7 + b.y);
  const stone = tower || b.style === 'columns' || b.style === 'dome';
  const wallM = mat(b.wall, { bump: stone ? 'stone' : b.id === 'infirmary' ? 'plaster' : 'wood', rep: stone ? 0.34 : 0.42 }).clone(), roofM = mat(b.roof, { bump: 'wood', rep: 0.55, rough: 0.9 }).clone();
  const snowM = snowMat.clone(); snowM.onBeforeCompile = snowMat.onBeforeCompile; const kitM = MATS.soft.clone(), paneM = new THREE.MeshStandardMaterial({ map: paneTex, emissive: '#ffffff', emissiveMap: paneTex, emissiveIntensity: 1.5, roughness: 0.3 });
  const kit = new Kit(), snow = new Kit(), panes: THREE.BufferGeometry[] = [], lights: THREE.Vector3[] = [], cz = -D / 2, dark = shade(b.wall, -0.2), trim = shade(b.roof, 0.05);
  const uv = (geo: THREE.BufferGeometry, k = 1) => { const p = geo.attributes.position, n = geo.attributes.normal, u = geo.attributes.uv; for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); u.setXY(i, (ax > 0.6 ? p.getZ(i) : p.getX(i)) * k, (ay > 0.8 ? p.getZ(i) : p.getY(i)) * k); } return geo; };
  const sm = (geo: THREE.BufferGeometry, p: [number, number, number], rot: [number, number, number] = [0, 0, 0], s: [number, number, number] | number = 1) => snow.add(geo, '#ffffff', p, rot, s);

  // Gövde + temel + kar birikintisi
  g.add(mesh(uv(box(w, wallH, D)), wallM, [0, wallH / 2, cz]));
  kit.add(rbox(w + 0.16, 0.36, D + 0.16, 0.06), '#5c5f69', [0, 0.18, cz]);
  for (let i = 0; i < 9; i++) { const x = -w / 2 + (i + 0.5) * (w / 9) + (r() - 0.5) * 0.3; if (Math.abs(x) > 0.75) sm(sph(0.34, 14), [x, 0.03, 0.12], [0, 0, 0], [1.4, 0.55 + r() * 0.4, 0.8]); }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) sm(sph(0.4, 12), [s * (w / 2 + 0.1), 0.02, -0.5 - i * 0.9], [0, 0, 0], [0.8, 0.6 + r() * 0.4, 1.4]);
  if (!stone) for (const s of [-1, 1]) { kit.add(rbox(0.2, wallH, 0.2, 0.03), dark, [s * (w / 2 - 0.02), wallH / 2, 0]); kit.add(rbox(w + 0.1, 0.16, 0.12, 0.03), dark, [0, wallH - 0.1 + (s > 0 ? 0 : -wallH * 0.52), 0.02]); }

  const win = (x: number, y: number, ww = 0.72, hh = 0.95, z = 0) => {
    kit.add(rbox(ww + 0.2, hh + 0.2, 0.14, 0.03), '#f3e6cc', [x, y, z + 0.02]);
    const p = new THREE.PlaneGeometry(ww, hh); p.translate(x, y, z + 0.1); panes.push(p);
    kit.add(rbox(0.05, hh, 0.05, 0.01), '#f3e6cc', [x, y, z + 0.12]).add(rbox(ww, 0.05, 0.05, 0.01), '#f3e6cc', [x, y + hh * 0.12, z + 0.12]).add(rbox(ww + 0.32, 0.09, 0.26, 0.03), '#e2cfa8', [x, y - hh / 2 - 0.12, z + 0.12]);
    sm(rbox(ww + 0.34, 0.12, 0.27, 0.05), [x, y - hh / 2 - 0.03, z + 0.14]); sm(rbox(ww + 0.26, 0.09, 0.16, 0.04), [x, y + hh / 2 + 0.14, z + 0.06]);
    if (y < 3) lights.push(new THREE.Vector3(x, y, z + 0.7));
  };
  const door = (x = 0, dw = 1.0, dh = 1.75) => {
    kit.add(rbox(dw + 0.28, dh + 0.18, 0.18, 0.04), '#f3e6cc', [x, dh / 2 + 0.09, 0.03]).add(rbox(dw, dh, 0.12, 0.03), trim, [x, dh / 2, 0.1]);
    for (const [ox, oy] of [[-0.23, 0.42], [0.23, 0.42], [-0.23, -0.35], [0.23, -0.35]]) kit.add(rbox(0.33, 0.52, 0.04, 0.02), shade(b.roof, -0.05), [x + ox * dw, dh / 2 + oy, 0.165]);
    kit.add(sph(0.05, 10), '#ffc04a', [x + dw * 0.38, dh * 0.45, 0.2]).add(rbox(dw + 0.5, 0.14, 0.6, 0.04), '#6d707a', [x, 0.07, 0.34]);
    for (let i = 0; i < 14; i++) { const a = i * 0.4488; kit.add(sph(0.075, 7), i % 2 ? '#2f7d5b' : '#246048', [x + Math.cos(a) * 0.23, dh * 0.72 + Math.sin(a) * 0.23, 0.2]); if (i % 4 === 0) kit.add(sph(0.04, 7), '#d8453f', [x + Math.cos(a) * 0.23, dh * 0.72 + Math.sin(a) * 0.23, 0.29]); }
    for (const s of [-1, 1]) kit.add(sph(0.08, 8), '#d8453f', [x + s * 0.08, dh * 0.72 - 0.25, 0.27], [0, 0, 0], [1.2, 0.8, 0.6]);
    sm(rbox(dw + 0.3, 0.12, 0.24, 0.05), [x, dh + 0.24, 0.06]);
  };
  /** Kar saçağı: çatı kenarından taşan yuvarlak kar ve buz sarkıtları. */
  const eave = (x0: number, x1: number, y: number, z: number) => {
    const n = Math.max(3, Math.round(Math.abs(x1 - x0) / 0.42));
    for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; sm(sph(0.21, 12), [x, y, z], [0, 0, 0], [1.25, 0.72 + r() * 0.5, 0.95]); if (r() > 0.35) kit.add(new THREE.ConeGeometry(0.045, 0.22 + r() * 0.4, 7), '#cfeaf8', [x + 0.1, y - 0.24, z + 0.02], [Math.PI, 0, 0]); }
  };

  let height = wallH;
  if (b.style === 'gable' || b.style === 'awning') {
    const front = b.style === 'gable', span = front ? w : D, rise = front ? 1.9 : 1.6, over = 0.42, half = span / 2 + over, len = Math.hypot(half, rise * (half / (span / 2))), ang = Math.atan2(rise, span / 2), depth = (front ? D : w) + 0.7; height = wallH + rise;
    const roof = new THREE.Group(); roof.position.set(0, wallH, cz); if (!front) roof.rotation.y = Math.PI / 2;
    if (true) { const sh = new THREE.Shape([new THREE.Vector2(-span / 2, 0), new THREE.Vector2(span / 2, 0), new THREE.Vector2(0, rise)]); const e = new THREE.ExtrudeGeometry(sh, { depth: front ? D : w, bevelEnabled: false }); e.translate(0, 0, -(front ? D : w) / 2); roof.add(mesh(uv(e), wallM)); }
    for (const s of [-1, 1]) {
      const cx = (s * half) / 2, cy = rise - (half * Math.tan(ang)) / 2;
      roof.add(mesh(uv(rbox(len, 0.16, depth, 0.03)), roofM, [cx, cy + 0.06, 0], [0, 0, -s * ang])); roof.add(mesh(rbox(len * 0.97, 0.26, depth + 0.02, 0.12), snowM, [cx + s * 0.02 + s * Math.sin(ang) * 0.17, cy + 0.06 + Math.cos(ang) * 0.17, 0], [0, 0, -s * ang]));
    }
    roof.add(mesh(new THREE.CapsuleGeometry(0.2, depth - 0.3, 6, 14), snowM, [0, rise + 0.24, 0], [Math.PI / 2, 0, 0], [1.3, 1, 0.9])); g.add(roof);
    if (front) { for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const k = i / 8; sm(sph(0.17, 10), [s * half * (1 - k), wallH + rise - half * (1 - k) * Math.tan(ang) + 0.16, 0.36], [0, 0, 0], [1.1, 0.8 + r() * 0.4, 0.8]); } kit.add(new THREE.TorusGeometry(0.33, 0.06, 8, 24), '#f3e6cc', [0, wallH + rise * 0.42, 0.05]); const c = new THREE.CircleGeometry(0.3, 24); c.translate(0, wallH + rise * 0.42, 0.06); panes.push(c); }
    else eave(-w / 2 - 0.25, w / 2 + 0.25, wallH - 0.26, 0.42);
    const chx = w * 0.28; kit.add(rbox(0.6, 1.7, 0.6, 0.04), '#8a4a3c', [chx, wallH + 1.25, cz - 0.5]).add(rbox(0.74, 0.16, 0.74, 0.03), '#6d3a30', [chx, wallH + 2.1, cz - 0.5]); sm(rbox(0.78, 0.2, 0.78, 0.09), [chx, wallH + 2.26, cz - 0.5]);
  }
  if (b.style === 'gable') { door(0); win(-w * 0.31, 1.45); win(w * 0.31, 1.45); }
  if (b.style === 'awning') {
    door(b.id === 'station' ? 0 : w * 0.27); const xs = b.id === 'station' ? [-w * 0.32, w * 0.32] : [-w * 0.17]; for (const x of xs) win(x, 1.35, b.id === 'station' ? 1.1 : 2.3, 1.15);
    const n = Math.round(w / 0.36); for (let i = 0; i < n; i++) kit.add(rbox(w / n, 0.05, 1.0, 0.02), i % 2 ? '#fff4dc' : b.id === 'station' ? '#3f7a6a' : '#d8453f', [-w / 2 + (i + 0.5) * (w / n), 2.32, 0.46], [0.42, 0, 0]);
    sm(rbox(w + 0.05, 0.14, 0.72, 0.06), [0, 2.47, 0.3], [0.42, 0, 0]);
    if (b.id === 'bakery') { for (let i = 0; i < 3; i++) kit.add(new THREE.CapsuleGeometry(0.1, 0.42, 4, 10), '#d79a55', [-w * 0.33 + i * 0.35, 0.72, 0.52], [0, 0, 1.2]); kit.add(rbox(1.5, 0.5, 0.5, 0.04), '#8a5a3c', [-w * 0.24, 0.42, 0.5]); }
  }
  if (b.style === 'columns') {
    height = wallH + 1.8; door(0, 1.3, 2.1); win(-w * 0.35, 1.5, 0.8, 1.2); win(w * 0.35, 1.5, 0.8, 1.2);
    for (const x of [-0.45, -0.18, 0.18, 0.45]) { kit.add(cyl(0.17, 0.2, wallH - 0.3, 16), '#efe5d2', [x * w, wallH / 2, 0.55]).add(rbox(0.52, 0.18, 0.52, 0.03), '#efe5d2', [x * w, wallH - 0.2, 0.55]).add(rbox(0.5, 0.2, 0.5, 0.03), '#efe5d2', [x * w, 0.25, 0.55]); }
    kit.add(rbox(w + 0.5, 0.36, D + 1.3, 0.05), '#efe5d2', [0, wallH + 0.1, cz + 0.4]); const sh = new THREE.Shape([new THREE.Vector2(-w / 2 - 0.25, 0), new THREE.Vector2(w / 2 + 0.25, 0), new THREE.Vector2(0, 1.4)]); const e = new THREE.ExtrudeGeometry(sh, { depth: D + 1.1, bevelEnabled: false }); e.translate(0, wallH + 0.26, -D + 0.02); g.add(mesh(uv(e), roofM));
    const L = Math.hypot(w / 2 + 0.25, 1.4), a = Math.atan2(1.4, w / 2 + 0.25); for (const s of [-1, 1]) g.add(mesh(rbox(L + 0.2, 0.28, D + 1.3, 0.12), snowM, [(s * (w / 2 + 0.25)) / 2, wallH + 1.1, cz + 0.42], [0, 0, -s * a])); kit.add(sph(0.33, 20), '#ffc04a', [0, wallH + 0.8, 1.1], [0, 0, 0], [1, 1, 0.3]); eave(-w / 2 - 0.2, w / 2 + 0.2, wallH + 0.34, 1.12);
  }
  if (b.style === 'dome') {
    height = wallH + 2.4; door(0); win(-w * 0.32, 1.5); win(w * 0.32, 1.5); kit.add(rbox(w + 0.3, 0.26, D + 0.3, 0.05), '#d6dbe0', [0, wallH, cz]); const R = Math.min(w, D) * 0.48;
    g.add(mesh(new THREE.SphereGeometry(R, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat('#5f86a0', { rough: 0.35, metal: 0.6 }).clone(), [0, wallH + 0.1, cz])); g.add(mesh(new THREE.SphereGeometry(R + 0.12, 32, 14, 0, Math.PI * 2, 0, 0.95), snowM, [0, wallH + 0.14, cz]));
    kit.add(rbox(0.6, 0.12, R, 0.02), '#1c2436', [0, wallH + R * 0.75, cz + R * 0.55], [0.85, 0, 0]).add(cyl(0.2, 0.26, 1.9, 18), '#d9a441', [0, wallH + R * 0.95, cz + R * 0.8], [0.95, 0, 0]).add(cyl(0.3, 0.3, 0.2, 18), '#8a6428', [0, wallH + R * 0.95 + 0.55, cz + R * 0.8 + 0.78], [0.95, 0, 0]); eave(-w / 2, w / 2, wallH + 0.16, 0.14);
  }
  if (tower) {
    height = 13.6; door(0, 1.3, 2.2); win(-1.4, 3.6, 0.6, 1.1); win(1.4, 3.6, 0.6, 1.1); win(0, 4.6, 0.6, 1.1);
    for (const s of [-1, 1]) for (let i = 0; i < 12; i++) kit.add(rbox(0.55, 0.42, 0.5, 0.05), i % 2 ? '#9aa3ae' : '#868f9b', [s * (w / 2 - 0.05), 0.5 + i * 0.7, -0.12]);
    kit.add(rbox(w + 0.55, 0.4, D + 0.55, 0.06), '#99a2ad', [0, wallH, cz]); sm(rbox(w + 0.6, 0.18, D + 0.6, 0.08), [0, wallH + 0.26, cz]); eave(-w / 2 - 0.25, w / 2 + 0.25, wallH + 0.2, 0.3);
    kit.add(new THREE.TorusGeometry(1.36, 0.17, 12, 48), '#d9a441', [0, 6.75, 0.08]);
    g.add(mesh(uv(box(w * 0.86, 2.0, D * 0.86)), wallM, [0, wallH + 1.2, cz]));
    for (const x of [-1, 0, 1]) { kit.add(rbox(0.86, 1.3, 0.1, 0.03), '#1b2130', [x * 1.2, wallH + 1.1, cz + D * 0.43 + 0.02]); kit.add(sph(0.3, 18), '#d9a441', [x * 1.2, wallH + 1.1, cz + D * 0.43 + 0.1], [0, 0, 0], [1, 1.1, 0.6]).add(cyl(0.18, 0.36, 0.3, 18), '#d9a441', [x * 1.2, wallH + 0.88, cz + D * 0.43 + 0.1]); }
    const P = w * 0.66; g.add(mesh(new THREE.ConeGeometry(P, 3.3, 4), roofM, [0, wallH + 3.8, cz], [0, Math.PI / 4, 0], [1, 1, 0.82])); g.add(mesh(new THREE.ConeGeometry(P * 0.8, 2.5, 4), snowM, [0, wallH + 4.38, cz], [0, Math.PI / 4, 0], [1, 1, 0.82])); eave(-w / 2 + 0.05, w / 2 - 0.05, wallH + 2.25, 0.02);
    kit.add(cyl(0.04, 0.05, 1.3, 8), '#d9a441', [0, wallH + 5.9, cz]).add(sph(0.16, 14), '#d9a441', [0, wallH + 5.6, cz]); clockFace(g);
  }
  // Tabela
  if (!tower) {
    const sx = -w / 2 + 0.5, sy = b.style === 'columns' ? 2.75 : 2.62, sz = b.style === 'columns' ? 1.0 : 0.62; kit.add(rbox(0.07, 0.07, sz + 0.35, 0.02), '#3a2a26', [sx, sy + 0.42, sz / 2]).add(rbox(0.86, 0.86, 0.09, 0.05), '#5a3a28', [sx, sy - 0.06, sz]); sm(rbox(0.9, 0.12, 0.16, 0.05), [sx, sy + 0.42, sz]);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.66), new THREE.MeshStandardMaterial({ map: iconTexture(signIcon[b.id]), transparent: true, roughness: 0.7, emissive: '#ffffff', emissiveMap: iconTexture(signIcon[b.id]), emissiveIntensity: 0.22 })); p.position.set(sx, sy - 0.06, sz + 0.06); g.add(p);
  }
  // Saçakta renkli ampul dizisi
  const bulbs = new Kit(), cols = ['#ff5a4a', '#ffc04a', '#58d08a', '#5ab8ff', '#ff8ad0'], ly = b.style === 'columns' ? wallH - 0.42 : tower ? 2.9 : wallH - 0.52, lz = b.style === 'columns' ? 0.86 : b.style === 'awning' ? 0.98 : 0.24, n = Math.round(w / 0.4);
  for (let i = 0; i <= n; i++) bulbs.add(sph(0.062, 8), cols[i % 5], [-w / 2 + (w * i) / n, ly - Math.abs(Math.sin((i / n) * Math.PI * 3)) * 0.16 - (b.style === 'awning' ? 0.45 : 0), lz], [0, 0, 0], [1, 1.35, 1], 2.4);
  const bulbM = MATS.glow.clone(), bulbMesh = bulbs.build(bulbM, false); g.add(bulbMesh);

  const pk = new Kit(); panes.forEach(p => pk.add(p, '#ffffff')); const pm = pk.build(paneM, false); g.add(pm, kit.build(kitM), snow.build(snowM));
  // Pencereden kara vuran sıcak ışık
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.15, 3.6), new THREE.MeshBasicMaterial({ map: spillTex, color: '#ff9a3c', transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false })); spill.rotation.x = -Math.PI / 2; spill.position.set(0, 0.14, 1.85); spill.renderOrder = 2; g.add(spill);
  const halo = glowSprite('#ff9a3c', w * 1.1, 0.14); halo.position.set(0, 1.6, 0.8); g.add(halo);

  const mats = [wallM, roofM, snowM, kitM, paneM, bulbM];
  return {
    group: g, hw: w / 2, height, x: b.x * S, z: b.y * S, id: b.id, mats, lights: lights.length ? [new THREE.Vector3(b.x * S, 1.7, b.y * S + 1.1)] : [], smoke: b.style === 'gable' || b.id === 'bakery' ? new THREE.Vector3(b.x * S + w * 0.28, wallH + 2.4, b.y * S + cz - 0.5) : undefined,
    setPower(on) { paneM.emissiveIntensity = on ? 1.5 : 0.1; paneM.color.set(on ? '#ffffff' : '#3a4658'); spill.visible = halo.visible = on; bulbM.color.setScalar(on ? 1 : 0.13); },
  };
}
const spillTex = textTexture(256, 256, x => { const g = x.createRadialGradient(128, 20, 5, 128, 40, 200); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); const h = x.createLinearGradient(0, 0, 256, 0); h.addColorStop(0, '#000'); h.addColorStop(0.2, 'rgba(0,0,0,0)'); h.addColorStop(0.8, 'rgba(0,0,0,0)'); h.addColorStop(1, '#000'); x.fillStyle = h; x.fillRect(0, 0, 256, 256); });

function clockFace(g: THREE.Group) {
  const t = textTexture(512, 512, x => {
    const gr = x.createRadialGradient(256, 256, 20, 256, 256, 256); gr.addColorStop(0, '#fff8df'); gr.addColorStop(1, '#ffd98a'); x.fillStyle = gr; x.beginPath(); x.arc(256, 256, 254, 0, 7); x.fill(); x.fillStyle = x.strokeStyle = '#2a2433';
    for (let i = 0; i < 60; i++) { x.save(); x.translate(256, 256); x.rotate((i * Math.PI) / 30); x.fillRect(-(i % 5 ? 2 : 5), -238, i % 5 ? 4 : 10, i % 5 ? 14 : 30); x.restore(); }
    x.font = '700 50px Georgia'; x.textAlign = 'center'; x.textBaseline = 'middle'; ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => { const a = (i * Math.PI) / 6; x.fillText(n, 256 + Math.sin(a) * 178, 256 - Math.cos(a) * 178); });
    const hand = (a: number, l: number, w: number) => { x.save(); x.translate(256, 256); x.rotate(a); x.beginPath(); x.moveTo(-w, 34); x.lineTo(-w, -l * 0.7); x.lineTo(0, -l); x.lineTo(w, -l * 0.7); x.lineTo(w, 34); x.fill(); x.restore(); };
    hand(((23 + 47 / 60) / 12) * Math.PI * 2, 125, 11); hand((47 / 60) * Math.PI * 2, 196, 7); x.fillStyle = '#b8323a'; x.beginPath(); x.arc(256, 256, 19, 0, 7); x.fill();
  });
  const f = new THREE.Mesh(new THREE.CircleGeometry(1.32, 48), new THREE.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.95 })); f.position.set(0, 6.75, 0.1); g.add(f); const s = glowSprite('#ffcf7a', 6.4, 0.3); s.position.set(0, 6.75, 0.5); g.add(s);
}
