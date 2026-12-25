/** Ortak malzemeler, kar kaplaması ve kodla üretilen dokular. */
import * as THREE from 'three';

export const S = 1 / 32; // harita pikseli → metre
const cache = new Map<string, THREE.MeshStandardMaterial>();
export function mat(color: string, o: { rough?: number; metal?: number; glow?: number; flat?: boolean; bump?: 'wood' | 'stone' | 'knit' | 'plaster'; rep?: number } = {}): THREE.MeshStandardMaterial {
  const k = color + JSON.stringify(o); let m = cache.get(k); if (m) return m;
  m = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.82, metalness: o.metal ?? 0, flatShading: !!o.flat });
  if (o.glow) { m.emissive.set(color); m.emissiveIntensity = o.glow; }
  if (o.bump) { const t = surface(o.bump).clone(); t.needsUpdate = true; t.repeat.setScalar(o.rep ?? 1); m.map = t; m.bumpMap = t; m.bumpScale = o.bump === 'stone' ? 2.2 : 1.2; }
  cache.set(k, m); return m;
}

function canvas(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const el = document.createElement('canvas'); el.width = w; el.height = h; draw(el.getContext('2d')!); return el;
}
export function rng(seed: number) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }

const surf = new Map<string, THREE.Texture>();
function surface(kind: string): THREE.Texture {
  let t = surf.get(kind); if (t) return t;
  const r = rng(9);
  const c = canvas(512, 512, x => {
    x.fillStyle = '#e8e8e8'; x.fillRect(0, 0, 512, 512);
    if (kind === 'wood') for (let i = 0; i < 8; i++) {
      const v = 200 + r() * 45; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(0, i * 64, 512, 62); x.fillStyle = '#4a4a4a'; x.fillRect(0, i * 64 + 60, 512, 4);
      for (let j = 0; j < 14; j++) { x.strokeStyle = `rgba(70,70,70,${0.1 + r() * 0.2})`; x.beginPath(); const y = i * 64 + r() * 60; x.moveTo(0, y); x.bezierCurveTo(170, y + r() * 10 - 5, 340, y + r() * 10 - 5, 512, y); x.stroke(); }
      const s = r() * 512; x.fillStyle = '#555'; x.fillRect(s, i * 64, 3, 60);
    }
    if (kind === 'stone') { x.fillStyle = '#777'; x.fillRect(0, 0, 512, 512); for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) { const v = 175 + r() * 75; x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.roundRect(i * 118 + (j % 2) * 59 + 3, j * 64 + 3, 112, 58, 9); x.fill(); } }
    if (kind === 'knit') { x.fillStyle = '#aaa'; x.fillRect(0, 0, 512, 512); for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { x.strokeStyle = '#f4f4f4'; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.moveTo(i * 16 + 2, j * 16); x.lineTo(i * 16 + 8, j * 16 + 12); x.lineTo(i * 16 + 14, j * 16); x.stroke(); } }
    if (kind === 'plaster') for (let i = 0; i < 5000; i++) { const v = 205 + r() * 50; x.fillStyle = `rgba(${v},${v},${v},.5)`; x.beginPath(); x.arc(r() * 512, r() * 512, 2 + r() * 9, 0, 7); x.fill(); }
  });
  t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; surf.set(kind, t); return t;
}

/** Kar: üstte ince pırıltı ve gölgede mavi ton. */
export const snowMat = new THREE.MeshPhysicalMaterial({ color: '#eef5fb', roughness: 0.72, sheen: 0.6, sheenColor: new THREE.Color('#9cc7ff'), sheenRoughness: 0.5 });
const uniforms = { uTime: { value: 0 } };
/** Oyuncunun konumu (metre); y < -50 iken geçirgenlik kapalı. */
export const seeThrough = { value: new THREE.Vector3(0, -99, 0) };
export function letSeeThrough<M extends THREE.Material>(m: M): M {
  const before = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r);
    s.uniforms.uSee = seeThrough;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSee;').replace('#include <project_vertex>', '#include <project_vertex>\nvSee = mvPosition.xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSee; uniform vec3 uSee;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      if (uSee.y > -50.) {
        vec3 me = (viewMatrix * vec4(uSee, 1.)).xyz;
        if (vSee.z > me.z + .7) {
          vec3 onRay = vSee * (me.z / vSee.z);
          float hide = 1. - smoothstep(1.3, 2.7, length(onRay.xy - me.xy));
          float n = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715))));
          if (n < hide * .93) discard;
        }
      }`);
  };
  const key = 'see' + m.type; m.customProgramCacheKey = () => key;
  return m;
}
export const tickMaterials = (t: number) => { uniforms.uTime.value = t; };
export function addSparkle(m: THREE.MeshStandardMaterial) {
  m.onBeforeCompile = s => {
    s.uniforms.uTime = uniforms.uTime;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWp; uniform float uTime;
      float h21(vec2 p){p=fract(p*vec2(234.34,435.345));p+=dot(p,p+34.23);return fract(p.x*p.y);}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec2 g=vWp.xz*14.; vec2 id=floor(g); float h=h21(id); float d=length(fract(g)-.5);
        float tw=pow(max(0.,sin(h*90.+uTime*1.3+dot(normalize(cameraPosition-vWp),vec3(40.,17.,33.))*3.)),18.);
        totalEmissiveRadiance+=vec3(.75,.88,1.)*step(.955,h)*tw*smoothstep(.32,.05,d)*1.6; }`);
  };
}
addSparkle(snowMat);

export function glowSprite(color: string, size: number, opacity = 0.55) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.scale.setScalar(size); return s;
}
let gt: THREE.Texture | null = null;
export function glowTex() {
  if (gt) return gt;
  gt = new THREE.CanvasTexture(canvas(128, 128, x => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }));
  return gt;
}
export function textTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) { const t = new THREE.CanvasTexture(canvas(w, h, draw)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

type V3 = [number, number, number];
export function mesh(geo: THREE.BufferGeometry, m: THREE.Material, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: V3 | number = 1) {
  const o = new THREE.Mesh(geo, m); o.position.set(...p); o.rotation.set(...r);
  if (typeof s === 'number') o.scale.setScalar(s); else o.scale.set(...s);
  o.castShadow = o.receiveShadow = true; return o;
}
export const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const rb = new Map<string, THREE.BufferGeometry>();
/** Yumuşak köşeli kutu. */
export function rbox(w: number, h: number, d: number, r = 0.05): THREE.BufferGeometry {
  const k = [w, h, d, r].map(v => v.toFixed(3)).join(); let g = rb.get(k); if (g) return g;
  r = Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
  const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r;
  s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI); s.absarc(-x, -y, r, Math.PI, 1.5 * Math.PI); s.absarc(x, -y, r, 1.5 * Math.PI, 2 * Math.PI);
  g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * r), bevelEnabled: true, bevelSize: 0.0001, bevelThickness: r, bevelSegments: 2, curveSegments: 4 });
  g.translate(0, 0, -(d - 2 * r) / 2); rb.set(k, g); return g;
}
export const cyl = (a: number, b: number, h: number, n = 20) => new THREE.CylinderGeometry(a, b, h, n);
export const sph = (r: number, n = 24) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7));
