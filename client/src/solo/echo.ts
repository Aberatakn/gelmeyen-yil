/** Yankı: hareketini kaydet, zamanı geri sar, geçmişteki kendinle iş birliği yap. */
import * as THREE from 'three';
import { ECHO, ECHO_SECONDS, PLATE_R } from '../../../shared/puzzles.ts';
import type { Rect } from '../../../shared/map.ts';
import { audio } from '../audio.ts';
import type { Hud } from '../ui/hud.ts';
import type { World } from '../scene/world.ts';
import { t } from '../ui/dom.ts';
const HZ = 30;
type Frame = [number, number, number, boolean];
export class Echo {
  level = 0; private rec: Frame[] | null = null; private tape: Frame[] = []; private at = 0; private acc = 0; private raf = 0; private last = performance.now(); private open = [false, false, false]; private msg = ''; done = false;
  constructor(private w: World, private hud: Hud, start: number, private passed: (level: number) => void) { this.level = start; this.reset(); const loop = (n: number) => { const dt = Math.min(0.06, (n - this.last) / 1000); this.last = n; this.tick(dt); this.raf = requestAnimationFrame(loop); }; this.raf = requestAnimationFrame(loop); hud.extra.hidden = false; }
  private lv() { return ECHO[Math.min(this.level, ECHO.length - 1)]; }
  private reset() { const s = this.lv().start; this.w.warp(s.x, s.y); }
  private dropGhost() { this.w.removeActor('ghost'); this.tape = []; this.at = 0; }
  toggle() {
    if (this.done || this.w.locked) return; if (this.rec) { this.play(); return; } this.dropGhost(); this.reset(); this.rec = []; this.acc = 0; audio.fxPlay('tick'); this.w.flash = 0.25;
  }
  private play() {
    this.tape = this.rec!; this.rec = null; this.at = 0; if (this.tape.length < 5) { this.tape = []; return; } audio.fxPlay('time'); this.w.flash = 0.7; this.reset(); const f = this.tape[0], g = this.w.addActor('ghost', 'ada', f[0], f[1]);
    g.rig.root.traverse(o => { if (o instanceof THREE.Mesh) { o.material = new THREE.MeshStandardMaterial({ vertexColors: true, color: '#9ff3ff', emissive: '#3fc8e8', emissiveIntensity: 0.65, transparent: true, opacity: 0.62, depthWrite: true }); o.castShadow = false; } });
  }
  private tick(dt: number) {
    const w = this.w, m = w.me; if (!m) return; const L = this.lv(), hold = w.locked;
    if (!hold) { this.acc += dt; while (this.acc >= 1 / HZ) { this.acc -= 1 / HZ; if (this.rec) { this.rec.push([m.x, m.y, m.tdir, m.moving]); if (this.rec.length >= ECHO_SECONDS * HZ) this.play(); } else if (this.tape.length) this.at = Math.min(this.tape.length - 1, this.at + 1); } }
    const g = w.actors.get('ghost'); if (g && this.tape.length) { const f = this.tape[this.at]; g.tx = f[0]; g.ty = f[1]; g.tdir = f[2]; g.moving = f[3] && this.at < this.tape.length - 1; }
    const on = (p: { x: number; y: number }, a?: { x: number; y: number } | null) => !!a && Math.hypot(a.x - p.x, a.y - p.y) < PLATE_R + 6; const D = ECHO[1].doors, want = [false, false, false]; if (this.done) want.fill(true); else for (const p of L.plates) want[p.door] ||= on(p, m) || on(p, g);
    const inDoor = (d: Rect) => m.x > d.x - 14 && m.x < d.x + d.w + 14 && m.y > d.y - 6 && m.y < d.y + d.h + 6; want.forEach((v, i) => { if (!v && this.open[i] && inDoor(D[i])) v = true; if (v !== this.open[i]) { this.open[i] = v; audio.fxPlay('door'); } const o = w.view.doors?.[i]; if (o) o.position.y += ((v ? -2.25 : 0) - o.position.y) * Math.min(1, dt * 9); });
    w.extraSolids = D.filter((_, i) => !this.open[i]); [ECHO[0].plates[0], ...ECHO[1].plates].forEach((p, i) => { const o = w.view.plates?.[i]; if (o) o.position.y = on(p, m) || on(p, g) ? 0.05 : 0.12; });
    if (!this.done && m.x > L.goalX) { this.rec = null; this.dropGhost(); this.level++; if (this.level >= ECHO.length) this.done = true; audio.fxPlay('good'); this.passed(this.level); }
    const s = this.done ? '' : this.rec ? t('echoRec', { n: Math.ceil(ECHO_SECONDS - this.rec.length / HZ) }) : this.tape.length ? t('echoPlay') : t('echoReady'); if (s !== this.msg) { this.msg = s; this.hud.banner.hidden = !s; this.hud.banner.textContent = s; this.hud.banner.classList.toggle('rec', !!this.rec); this.hud.extra.classList.toggle('rec', !!this.rec); }
  }
  destroy() { cancelAnimationFrame(this.raf); this.w.removeActor('ghost'); this.hud.banner.hidden = this.hud.extra.hidden = true; this.w.extraSolids = []; }
}
