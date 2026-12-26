/** Oyun dünyası: sahne, kamera, oyuncu hareketi, başkaları, etkileşim. Ekip ve solo aynı dünyayı kullanır. */
import * as THREE from 'three';
import { PLAYER_R, SOCK_SPOTS, ZONES, blocked, type Rect, type Zone } from '../../../shared/map.ts';
import { FX, type ItemView } from '../../../shared/types.ts';
import { iconTexture } from './buildings.ts';
import { animate, makeRig, type Rig } from './characters.ts';
import { Bits, Footprints, Post, Snowfall, sky, type Quality } from './fx.ts';
import { S, glowSprite, tickMaterials, seeThrough } from './mat.ts';
import { cellarRoom, towerRoom, workshopRoom } from './rooms.ts';
import { town, type ZoneView } from './town.ts';

export interface Actor {
  id: string; rig: Rig; x: number; y: number; tx: number; ty: number; dir: number; tdir: number; moving: boolean; speed: number; bits: number; hat: string; carry: string[]; throwAt: number; lift: number; tilt: number; frozen: boolean;
  label: HTMLElement; bubble: HTMLElement | null; bubbleUntil: number; hatS?: THREE.Sprite; carryS: THREE.Sprite[]; blob: THREE.Mesh; phase: number; hp?: number; keep: boolean;
}
export interface Hooks {
  interact(id: string): void; throwAt(dx: number, dy: number): void; ability(): void; moved(x: number, y: number, dir: number, moving: boolean): void; near(id: string | null): void; usable(id: string): boolean; step(): void;
}
const V = new THREE.Vector3();
const dampA = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

export class World {
  renderer: THREE.WebGLRenderer; scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(36, 1, 0.5, 420); post!: Post; quality: Quality = 'high';
  zone: Zone = ZONES.town; view!: ZoneView; private zones = new Map<string, ZoneView>(); hooks: Hooks | null = null;
  me: Actor | null = null; actors = new Map<string, Actor>(); extraSolids: Rect[] = []; locked = false; attract = true; frozen = false; private frozenK = 0; flash = 0; speedMul = 1; time = 0;
  private sun = new THREE.DirectionalLight('#8fb4ff', 1.5); private hemi = new THREE.HemisphereLight('#7ea6e0', '#5b6b8c', 0.95); private pool: THREE.PointLight[] = []; private snow!: Snowfall; prints = new Footprints(); bits = new Bits(); private skyV = sky();
  private keys = new Set<string>(); stick = { x: 0, y: 0 }; private zoom = 1; private look = new THREE.Vector3(30, 0, 26); private items = new Map<string, { g: THREE.Group; x: number; y: number }>(); private marks = new Map<string, THREE.Group>(); private targets: { id: string; mine: boolean }[] = []; private near: string | null = null; private smokeT = 0; private acc = 0; layer: HTMLElement; private arrows = new Map<string, HTMLElement>(); private frame = 0; private slowFrames = 0; onQuality?: (q: Quality) => void; onWalk?: () => void; private pad = document.createElement('div'); private ray = new THREE.Raycaster(); dashUntil = 0; private lastDir = 0;

  constructor(readonly canvas: HTMLCanvasElement, ui: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); const r = this.renderer; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    this.layer = document.createElement('div'); this.layer.id = 'labels'; this.pad.className = 'pad'; this.pad.hidden = true; this.pad.innerHTML = '<i></i>'; ui.append(this.layer, this.pad);
    this.scene.fog = new THREE.FogExp2('#1b3352', 0.0135); this.scene.add(this.sun, this.sun.target, this.hemi, this.bits.group, this.prints.mesh, this.skyV.mesh);
    this.sun.castShadow = true; const c = this.sun.shadow.camera; c.left = c.bottom = -21; c.right = c.top = 21; c.near = 1; c.far = 90; this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.035; this.sun.shadow.radius = 3.2;
    const env = new THREE.Scene(); env.add(new THREE.Mesh(new THREE.SphereGeometry(10, 16, 10), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;void main(){vec3 n=normalize(d);vec3 c=mix(vec3(.55,.42,.34),vec3(.14,.26,.5),smoothstep(-.25,.45,n.y));c+=vec3(2.6,1.4,.55)*pow(max(dot(n,normalize(vec3(.7,.15,.7))),0.),14.);c+=vec3(1.1,1.5,2.2)*pow(max(dot(n,normalize(vec3(-.6,.7,-.3))),0.),20.);gl_FragColor=vec4(c,1.);}' })));
    const pm = new THREE.PMREMGenerator(r); this.scene.environment = pm.fromScene(env, 0.03).texture; this.scene.environmentIntensity = 0.34; pm.dispose();
    for (let i = 0; i < 9; i++) { const l = new THREE.PointLight('#ffb35c', 0, 12, 1.7); this.pool.push(l); this.scene.add(l); }
    addEventListener('resize', () => this.resize()); this.bindInput();
  }
  start(q: Quality) { this.setZone('town'); this.setQuality(q); let last = performance.now(); const loop = (n: number) => { const dt = Math.min(0.05, (n - last) / 1000); this.watchPerf(n - last); last = n; this.update(dt); this.post.render(dt); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
  setQuality(q: Quality) {
    this.quality = q; if (this.snow) this.scene.remove(this.snow.points); this.snow = new Snowfall({ low: 900, medium: 2200, high: 4200 }[q]); this.snow.frozen = this.frozen; this.scene.add(this.snow.points);
    const m = { low: 1024, medium: 2048, high: 4096 }[q]; if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null as never; } this.sun.shadow.mapSize.set(m, m); this.post?.composer.dispose(); this.resizeRenderer(); this.post = new Post(this.renderer, this.scene, this.cam, q); this.resize();
  }
  private dpr() { return Math.min(devicePixelRatio, { low: 1, medium: 1.25, high: 1.6 }[this.quality]); }
  private resizeRenderer() { this.renderer.setPixelRatio(this.dpr()); this.renderer.setSize(innerWidth, innerHeight, false); this.cam.aspect = innerWidth / innerHeight; this.cam.updateProjectionMatrix(); }
  private resize() { this.resizeRenderer(); this.post?.resize(innerWidth, innerHeight, this.dpr()); }
  /** Kare hızı uzun süre düşükse kaliteyi bir kademe indirir; oyun akıcı kalsın. */
  private watchPerf(ms: number) { if (document.hidden || ms > 400 || this.time < 4) return; this.slowFrames = Math.max(0, this.slowFrames + (ms > 40 ? ms / 40 : -0.7)); if (this.slowFrames > 110 && this.quality !== 'low') { this.slowFrames = 0; const q = this.quality === 'high' ? 'medium' : 'low'; this.setQuality(q); this.onQuality?.(q); } }

  setZone(id: string) {
    if (this.view) this.scene.remove(this.view.group); this.zone = ZONES[id]; let v = this.zones.get(id); if (!v) { v = { town, tower: towerRoom, workshopIn: workshopRoom, cellar: cellarRoom }[id]!(); this.zones.set(id, v); }
    this.view = v; this.scene.add(v.group); this.extraSolids = []; const out = !v.indoor; this.sun.intensity = out ? 1.15 : 0.55; this.hemi.intensity = out ? 0.42 : 0.6; this.scene.environmentIntensity = out ? 0.2 : 0.22; if (this.snow) this.snow.points.visible = out; this.prints.mesh.visible = out; (this.scene.fog as THREE.FogExp2).density = out ? 0.0135 : 0; this.skyV.mesh.visible = out; this.scene.background = out ? null : new THREE.Color('#080c16'); this.near = null; this.hooks?.near(null); this.pool.forEach(l => (l.userData.k = null));
  }
  setFrozen(f: boolean) { this.frozen = f; if (this.snow) this.snow.frozen = f; }

  /* ---- Karakterler ---- */
  addActor(id: string, kind: string, x: number, y: number, name = ''): Actor {
    this.removeActor(id); const rig = makeRig(kind), label = document.createElement('div'); label.className = 'label'; label.textContent = name; this.layer.append(label);
    const blob = new THREE.Mesh(new THREE.CircleGeometry(rig.kind === 'bird' ? 0.18 : 0.42, 20), new THREE.MeshBasicMaterial({ color: '#0a1730', transparent: true, opacity: 0.34, depthWrite: false })); blob.rotation.x = -Math.PI / 2; blob.renderOrder = 1; this.scene.add(rig.root, blob);
    const a: Actor = { id, rig, x, y, tx: x, ty: y, dir: 0, tdir: 0, moving: false, speed: 0, bits: 0, hat: '', carry: [], throwAt: -9, lift: 0, tilt: 0, frozen: false, label, bubble: null, bubbleUntil: 0, carryS: [], blob, phase: Math.random() * 6, keep: true }; this.actors.set(id, a); return a;
  }
  removeActor(id: string) { const a = this.actors.get(id); if (!a) return; this.scene.remove(a.rig.root, a.blob); a.rig.root.traverse(o => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); a.label.remove(); a.bubble?.remove(); this.actors.delete(id); if (this.me === a) this.me = null; }
  clear() { for (const id of [...this.actors.keys()]) this.removeActor(id); this.setItems([]); this.setTargets([], []); this.extraSolids = []; this.hooks = null; this.locked = false; this.setFrozen(false); this.bits.group.clear(); this.speedMul = 1; }
  bubble(id: string, html: string, ms = 3200) { const a = this.actors.get(id); if (!a) return; a.bubble?.remove(); const b = document.createElement('div'); b.className = 'bubble'; b.innerHTML = html; this.layer.append(b); a.bubble = b; a.bubbleUntil = performance.now() + ms; }
  setHat(a: Actor, k: string) { if (a.hat === k) return; a.hat = k; if (a.hatS) { a.rig.head.remove(a.hatS); a.hatS = undefined; } if (k) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTexture(k), transparent: true })); s.scale.setScalar(0.72); s.position.y = 0.62; a.rig.head.add(s); a.hatS = s; } }
  setCarry(a: Actor, k: string[]) { if (a.carry.join() === k.join()) return; a.carry = k; a.carryS.forEach(s => a.rig.root.remove(s)); a.carryS = k.map((q, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTexture(q), transparent: true })); s.scale.setScalar(0.66); s.position.set((i - (k.length - 1) / 2) * 0.6, a.rig.height + 0.35, 0); a.rig.root.add(s); return s; }); }

  /* ---- Eşyalar ve hedefler ---- */
  setItems(list: ItemView[]) {
    const ids = new Set(list.map(i => i.id)); for (const [id, it] of this.items) if (!ids.has(id)) { this.scene.remove(it.g); this.items.delete(id); }
    for (const i of list) if (!this.items.has(i.id)) { const g = new THREE.Group(), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTexture(i.k), transparent: true })), h = glowSprite(i.k === 'sock' ? '#ff8a7a' : '#ffd27a', 1.7, 0.42); s.scale.setScalar(0.72); s.position.y = h.position.y = 0.62; g.add(h, s); g.position.set(i.x * S, this.view.height(i.x * S, i.y * S), i.y * S); this.scene.add(g); this.items.set(i.id, { g, x: i.x, y: i.y }); }
  }
  static socks(found: number[]): ItemView[] { return SOCK_SPOTS.flatMap((p, i) => (found.includes(i) ? [] : [{ id: 'sock' + i, x: p.x, y: p.y, k: 'sock' }])); }
  setTargets(shared: string[], mine: string[]) { this.targets = [...shared.map(id => ({ id, mine: false })), ...mine.map(id => ({ id, mine: true }))]; const want = new Set(this.targets.map(t => t.id + (t.mine ? '!' : ''))); for (const [k, m] of this.marks) if (!want.has(k)) { this.scene.remove(m); this.marks.delete(k); this.arrows.get(k)?.remove(); this.arrows.delete(k); } for (const t of this.targets) { const k = t.id + (t.mine ? '!' : ''); if (this.marks.has(k)) continue; const c = t.mine ? '#ff5a4a' : '#ffcf5a', g = new THREE.Group(), m = new THREE.Mesh(new THREE.OctahedronGeometry(0.24), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(0.95) })); m.scale.y = 1.45; g.add(m, glowSprite(c, 1.3, 0.28)); this.scene.add(g); this.marks.set(k, g); const e = document.createElement('div'); e.className = 'arrow' + (t.mine ? ' mine' : ''); this.layer.append(e); this.arrows.set(k, e); } }
  where(id: string): { x: number; y: number; r: number } | null { const p = this.zone.pois.find(q => q.id === id); if (p) return p; const i = this.items.get(id); return i ? { x: i.x, y: i.y, r: 40 } : null; }

  /* ---- Girdi ---- */
  private bindInput() {
    const typing = () => /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName ?? '');
    addEventListener('keydown', e => { if (typing() || e.metaKey || e.ctrlKey) return; const c = e.code; if (/^(Arrow|Space)/.test(c) && !this.attract && !this.locked) e.preventDefault(); if (!e.repeat && !this.locked && !this.attract) { if (c === 'KeyE') this.use(); if (c === 'KeyQ') this.hooks?.ability(); if (c === 'Space') this.throwDir(); } this.keys.add(c); });
    addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => { this.keys.clear(); this.stick = { x: 0, y: 0 }; });
    this.canvas.addEventListener('wheel', e => { this.zoom = Math.max(0.62, Math.min(1.45, this.zoom * (1 + Math.sign(e.deltaY) * 0.07))); }, { passive: true });
    let tid = -1, ox = 0, oy = 0; const knob = (x: number, y: number) => { (this.pad.firstChild as HTMLElement).style.transform = `translate(${x}px,${y}px)`; };
    this.canvas.addEventListener('pointerdown', e => { (document.activeElement as HTMLElement)?.blur?.(); if (this.locked || this.attract) return; if (e.pointerType === 'mouse') { if (e.button === 0) this.throwAtScreen(e.clientX, e.clientY); return; } if (tid < 0) { tid = e.pointerId; ox = e.clientX; oy = e.clientY; this.pad.hidden = false; this.pad.style.transform = `translate(${ox}px,${oy}px)`; knob(0, 0); } });
    addEventListener('pointermove', e => { if (e.pointerId !== tid) return; const dx = e.clientX - ox, dy = e.clientY - oy, l = Math.hypot(dx, dy); this.stick = l < 9 ? { x: 0, y: 0 } : { x: dx / Math.max(l, 46), y: dy / Math.max(l, 46) }; knob(this.stick.x * 46, this.stick.y * 46); if (l > 24) this.onWalk?.(); }); const end = (e: PointerEvent) => { if (e.pointerId === tid) { tid = -1; this.pad.hidden = true; this.stick = { x: 0, y: 0 }; } }; addEventListener('pointerup', end); addEventListener('pointercancel', end);
  }
  use() { if (!this.locked && this.near) this.hooks?.interact(this.near); }
  throwDir() { if (this.me && !this.locked) this.throwV(Math.sin(this.me.tdir), Math.cos(this.me.tdir)); }
  private throwAtScreen(cx: number, cy: number) { if (!this.me) return; this.ray.setFromCamera(new THREE.Vector2((cx / innerWidth) * 2 - 1, 1 - (cy / innerHeight) * 2), this.cam); const p = this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.7), V); if (p) { const dx = p.x / S - this.me.x, dy = p.z / S - this.me.y, l = Math.hypot(dx, dy) || 1; this.throwV(dx / l, dy / l); } }
  private throwV(dx: number, dy: number) { if (!this.me || this.time - this.me.throwAt < 0.4) return; this.me.throwAt = this.time; this.me.tdir = Math.atan2(dx, dy); this.hooks?.throwAt(dx, dy); }
  ball(from: string, x: number, y: number, dx: number, dy: number, big: boolean) { const a = this.actors.get(from); if (a && a !== this.me) { a.throwAt = this.time; a.tdir = Math.atan2(dx, dy); } return this.bits.ball(x * S, 1.15, y * S, dx, dy, big); }
  warp(x: number, y: number) { if (this.me) { this.me.x = this.me.tx = x; this.me.y = this.me.ty = y; } }

  /* ---- Döngü ---- */
  private movePlayer(dt: number) {
    const m = this.me!, k = this.keys, has = (...c: string[]) => c.some(q => k.has(q)); let x = +has('KeyD', 'ArrowRight') - +has('KeyA', 'ArrowLeft') + this.stick.x, y = +has('KeyS', 'ArrowDown') - +has('KeyW', 'ArrowUp') + this.stick.y; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    const dash = this.time < this.dashUntil; if (dash) { x = Math.sin(m.tdir); y = Math.cos(m.tdir); } const go = !this.locked && (l > 0.05 || dash) && !(m.bits & FX.dance && this.time % 2 < 0);
    if (go) { const sp = dash ? 620 : 168 * this.speedMul * (m.bits & FX.speed ? 1.35 : 1) * (m.bits & FX.slow ? 0.45 : 1), nx = m.x + x * sp * dt, ny = m.y + y * sp * dt; if (!blocked(this.zone, nx, m.y, this.extraSolids)) m.x = nx; if (!blocked(this.zone, m.x, ny, this.extraSolids)) m.y = ny; m.tdir = Math.atan2(x, y); m.speed = sp * Math.min(1, l || 1) * S; } else m.speed = 0;
    m.moving = go; this.acc += dt; if (this.acc > 0.066) { this.acc = 0; if (go || this.lastDir !== m.tdir || m.moving !== (this.lastMoving as boolean)) this.hooks?.moved(m.x, m.y, m.tdir, go); this.lastDir = m.tdir; this.lastMoving = go; }
  }
  private lastMoving = false;
  private update(dt: number) {
    this.time += dt; this.frame++; const t = this.time; tickMaterials(this.frozen ? 0 : t); this.skyV.update(t, this.frozen); if (this.me) this.movePlayer(dt); this.view.update(this.frozen ? 3 : t, dt);
    const k = 1 - Math.exp(-dt * 13); let stepped = false;
    for (const a of this.actors.values()) {
      if (a !== this.me) { const d = Math.hypot(a.tx - a.x, a.ty - a.y); if (d > 220) { a.x = a.tx; a.y = a.ty; } const px = a.x, py = a.y; a.x += (a.tx - a.x) * k; a.y += (a.ty - a.y) * k; if (a.moving || d > 3) a.speed = THREE.MathUtils.lerp(a.speed, (Math.hypot(a.x - px, a.y - py) / Math.max(dt, 0.001)) * S, 0.3); else a.speed *= 0.8; }
      a.dir = dampA(a.dir, a.tdir, k); const x = a.x * S, z = a.y * S, y = this.view.height(x, z); a.rig.root.position.set(x, y + a.lift, z); a.rig.root.rotation.set(a.tilt, a.dir, 0); a.blob.position.set(x, y + 0.03, z); a.blob.visible = a.lift < 1;
      const pw = Math.sin(t * (8 + a.speed * 0.9)); if (!a.frozen) animate(a.rig, t, { speed: a.speed, dance: !!(a.bits & FX.dance), stun: !!(a.bits & 32), throwT: t - a.throwAt, phase: a === this.me ? 0 : a.phase });
      if (a.speed > 0.6 && a.rig.kind !== 'bird' && !this.view.indoor) this.prints.step(a.id, x, y, z, a.dir); if (a === this.me && a.speed > 0.6 && Math.abs(pw) < 0.12) stepped = true;
    }
    if (stepped) this.hooks?.step(); for (const [id, it] of this.items) { const p = it.x * 0.1; it.g.children[1].position.y = 0.62 + Math.sin(t * 2.4 + p) * 0.1; if (id.startsWith('item') || id.startsWith('sock')) (it.g.children[0] as THREE.Sprite).material.opacity = 0.34 + Math.sin(t * 3 + p) * 0.14; }
    if (!this.frozen && !this.view.indoor && (this.smokeT -= dt) < 0) { this.smokeT = 0.3; for (const p of this.view.smoke ?? []) this.bits.smoke(p); }
    this.bits.update(dt); this.findNear(); this.camera(dt); this.lighting(); this.fade(dt); this.snow.update(dt, this.look, innerHeight * this.dpr()); this.overlay(); this.frozenK += ((this.frozen ? 1 : 0) - this.frozenK) * Math.min(1, dt * 2); this.flash = Math.max(0, this.flash - dt * 0.9); this.post.set(this.frozenK, this.flash, this.attract ? 0 : 1);
  }
  private findNear() {
    let best: string | null = null, bd = 1e9; if (this.me && this.hooks && !this.locked) { const chk = (id: string, x: number, y: number, r: number, bias = 0) => { const d = Math.hypot(this.me!.x - x, this.me!.y - y) - r + bias; if (d < 0 && d < bd && this.hooks!.usable(id)) { bd = d; best = id; } }; for (const p of this.zone.pois) chk(p.id, p.x, p.y, p.r, this.targets.some(q => q.id === p.id) ? -40 + 0 : 0); for (const [id, i] of this.items) chk(id, i.x, i.y, 42, -30); }
    if (best !== this.near) { this.near = best; this.hooks?.near(best); }
  }
  private camera(dt: number) {
    if (this.attract) { const a = this.time * 0.05; this.look.set(30, 3.6, 21); this.cam.position.set(37.5 + Math.sin(a) * 2.6, 5.6 + Math.sin(this.time * 0.09) * 0.5, 38.5 + Math.cos(a)); this.cam.lookAt(28.4, 5.4, 14); return; }
    const m = this.me; if (m) { V.set(m.x * S, 0.75, m.y * S - 0.4); if (V.distanceTo(this.look) > 14) this.look.copy(V); else this.look.lerp(V, 1 - Math.exp(-dt * 5)); }
    const port = innerWidth < innerHeight ? 1.3 : 1, d = (this.view.indoor ? 13.5 : 17) * this.zoom * port, p = this.view.indoor ? 0.86 : 0.8; const W = this.zone.w * S, cx = this.view.indoor && W < 21 ? THREE.MathUtils.lerp(W / 2, this.look.x, 0.35) : this.look.x; this.cam.position.set(cx, this.look.y + Math.sin(p) * d, this.look.z + Math.cos(p) * d); this.cam.lookAt(cx, this.look.y, this.look.z);
  }
  private lighting() {
    const c = this.attract ? V.set(30, 0, 24) : this.look; this.sun.target.position.set(c.x, 0, c.z); this.sun.position.set(c.x - 17, 27, c.z - 9 + (this.view.indoor ? 18 : 0)); if (this.attract) this.sun.position.z = c.z + 12;
    if (this.frame % 6 === 1) { const near = this.view.lights.filter(l => l.on).map(l => ({ l, d: l.p.distanceToSquared(c) })).sort((a, b) => a.d - b.d).slice(0, this.pool.length); this.pool.forEach((p, i) => { const n = near[i]; if (!n || n.d > 900) { p.intensity = 0; return; } p.position.copy(n.l.p); p.color.set(n.l.color); p.distance = n.l.range; p.userData.w = n.l.power; }); }
    this.pool.forEach((p, i) => { if (p.userData.w && this.frame > 1) p.intensity = (p.userData.w as number) * (this.frozen ? 0.8 : 0.94 + Math.sin(this.time * 9 + i * 7) * 0.035); }); if (this.frame % 6 === 1) { const on = this.view.lights.filter(l => l.on).length; this.pool.forEach((p, i) => { if (i >= on) { p.userData.w = 0; p.intensity = 0; } }); }
  }
  /** Oyuncunun önünü kapatan bina veya çam saydamlaşır. */
  private fade(dt: number) { if (this.me && !this.attract) seeThrough.value.set(this.me.x * S, 0.8, this.me.y * S); else seeThrough.value.y = -99; for (const f of this.view.faders) { let o = 1; if (this.me && !this.attract) { const x = this.me.x * S, z = this.me.y * S; if (z < f.z - f.depth * 0.5 && z > f.z - f.depth - f.height * 1.05 && Math.abs(x - f.x) < f.hw + 0.9) o = 0.22; } if (Math.abs(o - f.o) < 0.004) continue; f.o += (o - f.o) * Math.min(1, dt * 8); f.hide?.forEach(h => (h.visible = f.o > 0.6)); for (const m of f.mats) { const tr = f.o < 0.985; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = tr ? f.o : 1; m.depthWrite = f.o > 0.6; } } }
  private overlay() {
    const w = innerWidth, h = innerHeight, now = performance.now(), put = (e: HTMLElement, x: number, y: number, z: number) => { V.set(x, y, z).project(this.cam); const vis = V.z < 1 && Math.abs(V.x) < 1.1 && Math.abs(V.y) < 1.1; e.style.display = vis ? '' : 'none'; if (vis) e.style.transform = `translate(-50%,-100%) translate(${((V.x + 1) / 2) * w}px,${((1 - V.y) / 2) * h}px)`; };
    for (const a of this.actors.values()) { const x = a.x * S, z = a.y * S, y = this.view.height(x, z) + a.lift + a.rig.height + (a.carry.length ? 0.6 : 0.12); if (this.attract || !a.label.textContent) a.label.style.display = 'none'; else put(a.label, x, y, z); if (a.bubble) { if (now > a.bubbleUntil) { a.bubble.remove(); a.bubble = null; } else put(a.bubble, x, y + 0.42, z); } }
    for (const [k, m] of this.marks) {
      const mine = k.endsWith('!'), id = mine ? k.slice(0, -1) : k, p = this.where(id), e = this.arrows.get(k)!; if (!p) { m.visible = false; e.style.display = 'none'; continue; } m.visible = true; const x = p.x * S, z = p.y * S, top = id.startsWith('item') ? 1.5 : id.startsWith('lamp') ? 4.3 : id === 'tree' ? 3.6 : 2.75; m.position.set(x + (mine ? 0.32 : 0), this.view.height(x, z) + top + Math.sin(this.time * 3.2) * 0.14, z); m.rotation.y = this.time * 1.8;
      V.set(x, 1, z).project(this.cam); const beh = V.z > 1; if (!beh && Math.abs(V.x) < 0.94 && Math.abs(V.y) < 0.9) e.style.display = 'none'; else { e.style.display = ''; const sx = beh ? -V.x : V.x, sy = beh ? -V.y : V.y, q = Math.max(Math.abs(sx) / 0.9, Math.abs(sy) / 0.72), ax = sx / q, ay = sy / q; e.style.transform = `translate(${((ax + 1) / 2) * w - 17}px,${((1 - ay) / 2) * h - 17}px) rotate(${Math.atan2(-sy * h, sx * w)}rad)`; }
    }
  }
}
export { PLAYER_R };
