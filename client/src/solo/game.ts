/** Solo mod, 1. Bölüm: Sessiz Meydan. Sunucu gerekmez; her aşamada localStorage'a kaydeder. */
import * as THREE from 'three';
import { DECEMBER, PRINT_SPOTS } from '../../../shared/map.ts';
import { ECHO } from '../../../shared/puzzles.ts';
import { T } from '../../../shared/i18n/index.ts';
import type { ItemView } from '../../../shared/types.ts';
import { audio } from '../audio.ts';
import { icon } from '../art/icons.ts';
import { playMini } from '../minigames/basic.ts';
import { deducePanel, gearsPanel, orderPanel, sokoPanel } from '../minigames/puzzles.ts';
import { Kit, MATS } from '../scene/kit.ts';
import { S, cyl, sph } from '../scene/mat.ts';
import { World } from '../scene/world.ts';
import { btn, el, poiName, say, t } from '../ui/dom.ts';
import { choose, clearDialogs, talk } from '../ui/dialog.ts';
import { Hud } from '../ui/hud.ts';
import { panel, stack, toast } from '../ui/panel.ts';
import { Echo } from './echo.ts';

const KEY = 'gy.solo.v1', FROZEN = ['tobias', 'rosa', 'doctor', 'gertrude', 'rudi', 'frigo'], BOXES = ['stage', 'museum', 'well'];
const STAGES = ['wake', 'gears', 'square', 'deduce', 'soko', 'choice', 'workshop', 'echo', 'music', 'prints', 'end'] as const; type Stage = (typeof STAGES)[number];
interface Save { stage: Stage; seen: string[]; sub: number; socks: number[]; choice: Record<string, string>; ms: number }
const fresh = (): Save => ({ stage: 'wake', seen: [], sub: 0, socks: [], choice: {}, ms: 0 });
export const hasSolo = () => !!localStorage.getItem(KEY);
export const clearSolo = () => localStorage.removeItem(KEY);

export class SoloGame {
  s: Save; private hud: Hud; private echo: Echo | null = null; private since = Date.now(); private pet = 0; private cake: THREE.Object3D | null = null; private idle = 0;
  constructor(private w: World, private onQuit: () => void) {
    try { this.s = { ...fresh(), ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; if (!STAGES.includes(this.s.stage)) this.s = fresh(); } catch { this.s = fresh(); } const first = this.s.stage === 'wake' && !this.s.seen.length; w.clear(); w.attract = false; w.setFrozen(true); audio.play('frozen');
    this.hud = new Hud(w, { notebook: () => this.notebook(), quit: () => this.quit(), extra: () => this.echo?.toggle(), relabel: () => { this.goal(); for (const [id, a] of w.actors) if (id.startsWith('npc:')) a.label.textContent = say(T.names[id.slice(4)]); } }); const z = ({ wake: 'tower', gears: 'tower', echo: 'cellar' } as Record<string, string>)[this.s.stage] ?? 'town'; this.enter(z, z === 'town' && this.s.stage !== 'square' ? [820, 860] : z === 'town' ? [960, 470] : undefined); this.goal(); this.save();
    if (first) setTimeout(() => { audio.fxPlay('cuckoo'); talk('s1.intro'); }, 700); this.pet = window.setInterval(() => { const m = w.me, c = w.actors.get('cuckoo'); if (m && c) { c.tx = m.x - Math.cos(m.tdir) * 26 - Math.sin(m.tdir) * 16; c.ty = m.y + Math.sin(m.tdir) * 26 - Math.cos(m.tdir) * 16; c.tdir = m.tdir; c.lift = 1.15; } }, 60);
  }
  private save(show = false) { this.s.ms += Date.now() - this.since; this.since = Date.now(); localStorage.setItem(KEY, JSON.stringify(this.s)); if (show) toast(t('saved'), 'clock'); }
  quit() { sessionStorage.removeItem('gy.in'); this.save(); this.echo?.destroy(); clearInterval(this.pet); this.setCake(false); this.hud.destroy(); clearDialogs(); while (stack.length) stack[0].close(); this.w.clear(); this.w.setZone('town'); this.w.attract = true; audio.play('menu'); this.onQuit(); }
  private go(st: Stage) { this.s.stage = st; this.s.seen = []; this.s.sub = 0; this.save(true); this.goal(); }

  private enter(zone: string, at?: [number, number]) {
    const w = this.w; this.echo?.destroy(); this.echo = null; for (const id of [...w.actors.keys()]) w.removeActor(id); this.setCake(false); w.setZone(zone); const [x, y] = at ?? [w.zone.spawn.x, w.zone.spawn.y]; w.me = w.addActor('me', 'ada', x, y, ''); w.addActor('cuckoo', 'cuckoo', x - 20, y - 10); w.actors.get('cuckoo')!.lift = 1.15;
    w.hooks = { interact: id => this.interact(id), throwAt: (dx, dy) => { audio.fxPlay('throw'); const m = w.me!; if (!w.view.indoor) w.ball('me', m.x, m.y, dx, dy, false); }, ability: () => {}, moved: () => {}, near: id => this.hud.setNear(id), step: () => audio.fxPlay('step'), usable: id => this.usable(id) };
    if (zone === 'town') { w.view.setLamps?.([true, true, true, true, true]); w.view.setTree?.(['turkey', 'ginger', 'star', 'penguin', 'bell', 'sock'], 0.8); for (const b of w.zone.buildings) w.view.setPower?.(b.id, true); this.people(); } if (zone === 'cellar') this.startEcho(); this.items();
  }
  /** Zaman 23:47'de durduğunda herkes neyin ortasındaysa öyle kaldı. */
  private people() {
    const w = this.w; for (const id of FROZEN) { const p = w.where(id)!, a = w.addActor('npc:' + id, id, p.x, p.y, say(T.names[id])), r = a.rig; a.frozen = true; a.rig.root.traverse(o => { if (o instanceof THREE.Mesh && o.material === MATS.soft) o.material = ice; }); r.head.rotation.set(0, 0, 0);
      if (id === 'tobias') { a.tilt = -0.78; a.lift = 0.42; r.armL!.rotation.set(-1, 0, -1.9); r.armR!.rotation.set(-0.6, 0, 2.2); r.legL!.rotation.x = -1.2; r.legR!.rotation.x = -0.5; } if (id === 'rosa') { a.tdir = 1.35; r.armL!.rotation.set(-1.7, 0, -0.3); r.armR!.rotation.set(-1.5, 0, 0.35); r.head.rotation.x = -0.25; } if (id === 'gertrude') { a.lift = 2.4; a.tdir = 1.1; r.armL!.rotation.z = -1.35; r.armR!.rotation.z = 1.35; a.rig.head.add(new Kit().add(new THREE.TorusGeometry(0.07, 0.022, 6, 14), '#ffd45c', [0, -0.12, 0.36], [0, 0, 0], 1, 2).add(cyl(0.018, 0.018, 0.2, 6), '#ffd45c', [0, -0.27, 0.36], [0, 0, 0], 1, 2).build(MATS.glow, false)); } if (id === 'rudi') { r.head.rotation.x = 0.55; r.head.add(new Kit().add(sph(0.05, 8), '#d9f6ff', [0.02, -0.12, 0.55]).add(sph(0.035, 8), '#d9f6ff', [0.1, -0.18, 0.72]).add(sph(0.045, 8), '#d9f6ff', [-0.08, -0.2, 0.8]).build()); } if (id === 'doctor') { r.armR!.rotation.x = -1.4; r.head.rotation.x = 0.3; } }
    if (this.s.choice.tobias !== 'cake') this.setCake(true); if (this.s.stage === 'prints') this.trail();
  }
  private setCake(on: boolean) { if (this.cake) { this.w.scene.remove(this.cake); this.cake = null; } if (!on) return; const k = new Kit().add(cyl(0.42, 0.44, 0.2, 24), '#fff4dc', [0, 0.18, 0]).add(cyl(0.31, 0.32, 0.18, 24), '#f7b7c0', [0, 0.37, 0]).add(cyl(0.2, 0.21, 0.15, 24), '#fff4dc', [0, 0.53, 0]).add(cyl(0.55, 0.5, 0.05, 24), '#8fa0a8', [0, 0.05, 0]); for (let i = 0; i < 10; i++) k.add(sph(0.045, 8), '#d8453f', [Math.cos(i * 0.628) * 0.37, 0.3, Math.sin(i * 0.628) * 0.37]); this.cake = k.build(); this.cake.position.set(1080 * S, 0, 800 * S - 1.05); this.w.scene.add(this.cake); }
  private items() { const w = this.w; if (w.zone.id !== 'town') { w.setItems([]); return; } const l: ItemView[] = World.socks(this.s.socks); if (this.s.stage === 'prints' && this.s.sub < PRINT_SPOTS.length) l.push({ id: 'print' + this.s.sub, ...PRINT_SPOTS[this.s.sub], k: 'cookie' }); w.setItems(l); }
  private usable(id: string) { if (/^(lamp|rope|tree|mirko)/.test(id)) return false; if (id === 'c_watch') return !!this.echo?.done && this.s.stage === 'echo'; if (id === 'c_up') return false; if (id === 'w_crack') return this.s.stage === 'workshop'; return true; }

  private goal() {
    const s = this.s, seen = s.seen.length; const cur: Partial<Record<Stage, [number, number]>> = { wake: [seen, 3], square: [seen, 6], music: [seen, 3], prints: [s.sub, PRINT_SPOTS.length + 1], echo: [s.sub, 2] }; const g = cur[s.stage]; this.hud.setGoal({ head: t('stepSolo'), text: t('sg_' + s.stage), cur: g?.[0], max: g?.[1] });
    const inShop = this.w.zone.id === 'workshopIn', tg: Record<Stage, string[]> = { wake: ['t_bed', 't_note', 't_window'].filter(x => !s.seen.includes(x)), gears: ['t_door'], square: FROZEN.filter(x => !s.seen.includes(x)), deduce: ['tobias'], soko: ['gertrude'], choice: ['tobias'], workshop: inShop ? [s.sub ? 'w_hatch' : 'w_crack'] : ['workshop'], echo: s.sub >= 2 ? ['c_watch'] : [], music: BOXES.filter(x => !s.seen.includes(x)), prints: s.sub < PRINT_SPOTS.length ? ['print' + s.sub] : ['pond'], end: [] }; this.w.setTargets(tg[s.stage], []);
  }
  private mark(id: string, n: number, next: () => void) { if (this.s.seen.includes(id)) return; this.s.seen.push(id); audio.fxPlay('pick'); this.save(); this.goal(); if (this.s.seen.length >= n) next(); }

  private interact(id: string) {
    const s = this.s, st = s.stage; if (id.startsWith('sock')) { s.socks.push(Number(id.slice(4))); audio.fxPlay('pick'); toast(t(s.socks.length === 12 ? 'sockAll' : 'sockFound', { n: s.socks.length }), 'sock'); this.save(); this.items(); return; }
    if (id.startsWith('print')) { talk('s1.print.' + s.sub, () => { s.sub++; audio.fxPlay('good'); this.save(); this.items(); this.goal(); this.trail(); }); return; }
    if (this.w.zone.id === 'tower') { if (id === 't_door') { if (st === 'gears') gearsPanel(() => { this.go('square'); this.w.flash = 0.5; this.enter('town', [960, 470]); this.goal(); talk('s1.square'); }); else talk('s1.gears'); return; } talk('s1.' + id, () => { if (st === 'wake' && ['t_bed', 't_note', 't_window'].includes(id)) this.mark(id, 3, () => { this.go('gears'); talk('s1.gears'); }); }); return; }
    if (this.w.zone.id === 'workshopIn') { if (id === 'w_exit') { this.enter('town', [640, 430]); this.goal(); return; } if (id === 'w_crack') { if (s.sub) { talk('s1.memory'); return; } orderPanel(() => { this.w.flash = 1; talk('s1.memory', () => { s.sub = 1; this.save(); this.goal(); }); }); return; } if (id === 'w_hatch') { if (st === 'workshop' && s.sub) { audio.fxPlay('door'); this.go('echo'); this.enter('cellar'); this.goal(); talk('s1.cellar'); } else talk('s1.idle.1'); return; } talk('s1.' + id); return; }
    if (id === 'c_watch') { talk('s1.watch', () => { this.w.flash = 1; audio.fxPlay('time'); this.go('music'); this.enter('town', [660, 460]); this.goal(); }); return; }
    if (FROZEN.includes(id)) {
      if (id === 'tobias' && st === 'deduce') { deducePanel(() => { this.go('soko'); talk('s1.soko'); }); return; } if (id === 'gertrude' && st === 'soko') { sokoPanel(() => { audio.fxPlay('win'); this.go('choice'); talk('s1.key'); }); return; }
      if (id === 'tobias' && st === 'choice') { choose('c_tobias', ['c_cake', 'c_pillow'], i => { s.choice.tobias = i ? 'pillow' : 'cake'; if (!i) this.setCake(false); talk('s1.' + s.choice.tobias, () => this.go('workshop')); }); return; } talk('s1.f.' + id, () => { if (s.stage === 'square') this.mark(id, 6, () => { this.go('deduce'); talk('s1.deduce'); }); }); return;
    }
    if (id === 'workshop' && (st === 'workshop' || ['music', 'prints', 'end'].includes(st))) { audio.fxPlay('door'); this.enter('workshopIn'); this.goal(); if (st === 'workshop' && !s.sub) talk('s1.workshop'); return; }
    if (st === 'music' && BOXES.includes(id) && !s.seen.includes(id)) { playMini({ kind: 'memory', icon: 'note', title: poiName(id), level: 2 + s.seen.length }, () => { const n = s.seen.length; this.w.flash = 0.5; this.shiver(); if (n < 2) { this.mark(id, 9, () => {}); talk('s1.box' + (n + 1)); } else { this.mark(id, 3, () => { this.go('prints'); this.items(); this.goal(); this.trail(); talk('s1.prints'); }); } }); return; }
    if (id === 'pond' && st === 'prints' && s.sub >= PRINT_SPOTS.length) { this.finale(); return; }
    if (this.w.zone.buildings.some(b => b.id === id)) talk('s1.idle.2'); else if (T.dialogs['obj.' + id]) talk('obj.' + id); else talk('s1.idle.1');
  }
  /** Müzik kutusu çalınca donmuş kar bir an kıpırdar. */
  private shiver() { this.w.setFrozen(false); audio.fxPlay('time'); setTimeout(() => this.w.setFrozen(true), 700); }
  private trail() { const pts = [{ x: 700, y: 1010 }, ...PRINT_SPOTS, DECEMBER]; for (let i = 0; i <= Math.min(this.s.sub, pts.length - 2); i++) { const a = pts[i], b = pts[i + 1], d = Math.hypot(b.x - a.x, b.y - a.y), an = Math.atan2(b.x - a.x, b.y - a.y), n = Math.floor(d / 17); for (let k = 0; k < n; k++) { const q = k / n, sd = k % 2 ? 5 : -5, x = (a.x + (b.x - a.x) * q + Math.cos(an) * sd) * S, z = (a.y + (b.y - a.y) * q - Math.sin(an) * sd) * S; this.w.prints.put(x, this.w.view.height(x, z), z, an, 1.45); } } }
  private startEcho() { this.echo = new Echo(this.w, this.hud, Math.min(this.s.sub, ECHO.length - 1), lv => { this.s.sub = lv; this.save(true); this.goal(); if (lv === 1) talk('s1.cellar2'); }); if (this.s.sub >= 2) { this.echo.level = 2; this.echo.done = true; } }
  private finale() {
    const w = this.w, a = w.addActor('dec', 'december', DECEMBER.x, DECEMBER.y); a.tdir = 0.4; w.bits.puff(a.x * S, 0.8, a.y * S, 20); talk('s1.december'); choose('c_december', ['c_call', 'c_hide'], i => { this.s.choice.december = i ? 'hide' : 'call'; if (!i) { a.tdir = Math.atan2(w.me!.x - a.x, w.me!.y - a.y); w.bubble('dec', icon('question')); } else { w.setHat(w.me!, 'carrot'); w.me!.tdir = 0; } talk(i ? 's1.hide' : 's1.call', () => { w.bits.puff(a.x * S, 1, a.y * S, 34, 1.5); w.removeActor('dec'); w.flash = 0.6; audio.fxPlay('time'); this.go('end'); this.summary(); }); });
  }
  private summary() { const s = this.s, p = panel(t('chapterDone'), { cls: 'wide' }); audio.fxPlay('win'); p.body.innerHTML = `<div class="awards"><div>${icon('cookie')}<span>${t(s.choice.tobias === 'cake' ? 'sumCake' : 'sumPillow')}</span></div><div>${icon('question')}<span>${t(s.choice.december === 'call' ? 'sumCall' : 'sumHide')}</span></div><div>${icon('sock')}<span>${t('socks')}: ${s.socks.length}/12</span></div><div>${icon('clock')}<span>${t('sumTime', { n: Math.max(1, Math.round(s.ms / 60000)) })}</span></div></div><p class="recap">${t('soonSolo')}</p>`; const r = el('div', 'row'); r.append(btn(t('stay'), 'big', p.close), btn(t('quit'), 'alt', () => { p.close(); this.quit(); })); p.body.append(r); }
  private notebook() { const s = this.s, p = panel(t('notebook')); let h = `<h3>${t('sg_' + s.stage)}</h3>`; if (['square', 'deduce'].includes(s.stage)) h += FROZEN.filter(x => s.stage === 'deduce' || s.seen.includes(x)).map(x => `<p class="rule"><b>${say(T.names[x])}</b><br>${T.dialogs['s1.f.' + x].filter(l => l.who === 'ada').map(l => say(l.text)).join(' ')}</p>`).join(''); h += `<h3>${t('socks')} ${s.socks.length}/12</h3><div class="sockrow">${Array.from({ length: 12 }, (_, i) => icon('sock', s.socks.length > i ? '' : 'dim')).join('')}</div>`; p.body.innerHTML = h; void this.idle; }
}
const ice = MATS.soft.clone(); ice.color.set('#c9e4f5'); ice.roughness = 0.42; ice.emissive.set('#1c3a55'); ice.emissiveIntensity = 0.25;
