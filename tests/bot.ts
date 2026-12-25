/** Gerçek Socket.IO istemcisiyle oynayan bot. Yalnızca kendi ekranında gördüğü bilgiyi kullanır; ipuçlarını botlar "konuşarak" (Crew) paylaşır. */
import { io, type Socket } from 'socket.io-client';
import { ZONES, blocked, poi } from '../shared/map.ts';
import { DIALS, LAMP_SYMBOLS, TREE_ITEMS, treeBroken } from '../shared/puzzles.ts';
import type { Ack, Fx, PosMsg, View } from '../shared/types.ts';

const Z = ZONES.town, G = 16, W = Math.ceil(Z.w / G), H = Math.ceil(Z.h / G);
const free = Array.from({ length: W * H }, (_, i) => !blocked(Z, (i % W) * G, Math.floor(i / W) * G, [], 12));
const cell = (x: number, y: number) => Math.round(y / G) * W + Math.round(x / G);
function nearestFree(c: number) { if (free[c]) return c; for (let r = 1; r < 8; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (free[c + dy * W + dx]) return c + dy * W + dx; return c; }
export function path(ax: number, ay: number, bx: number, by: number) {
  const s = nearestFree(cell(ax, ay)), e = nearestFree(cell(bx, by)), from = new Map([[s, -1]]); let fr = [s];
  while (fr.length && !from.has(e)) { const nx: number[] = []; for (const c of fr) for (const m of [1, -1, W, -W]) if (free[c + m] && !from.has(c + m)) { from.set(c + m, c); nx.push(c + m); } fr = nx; }
  const out: { x: number; y: number }[] = []; for (let c = e; c !== -1 && c !== undefined; c = from.get(c)!) out.unshift({ x: (c % W) * G, y: Math.floor(c / W) * G });
  return out;
}
export const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
export class Crew { clues = new Map<string, string>(); bots: Bot[] = []; claimed = new Set<string>(); /** Odada insan varsa onun ipuçlarını göremeyiz: eksikleri tahmin et. */ guess = false; }

export class Bot {
  sock!: Socket; view!: View; pos: PosMsg = { p: [], s: [] }; x = 0; y = 0; token = ''; id = ''; code = ''; fx: Fx[] = []; stop = false; bytes = 0; /** Duvar içinde görülen kardan adam sayısı (0 olmalı). */ stuckMen = 0;
  constructor(readonly url: string, readonly name: string, readonly crew: Crew) { crew.bots.push(this); }
  async connect(ev: 'create' | 'join', d: object = {}): Promise<Ack> {
    this.sock = io(this.url, { transports: ['websocket'], forceNew: true });
    this.sock.on('view', v => { this.view = v; for (const c of v.my.clues) this.crew.clues.set(`${c.lamp}.${c.dial}`, c.sym); });
    this.sock.on('pos', (m: PosMsg) => { this.pos = m; for (const s of m.s) if (blocked(Z, s[1], s[2], [], 8)) this.stuckMen++; const me = m.p.find(r => r[0] === this.id); if (me && !this.x) { this.x = me[1]; this.y = me[2]; } });
    this.sock.on('warp', p => { this.x = p.x; this.y = p.y; });
    this.sock.on('fx', f => this.fx.push(f));
    const a: Ack = await this.sock.emitWithAck(ev, { name: this.name, token: this.token, ...d });
    if (a.ok) { this.token = a.token!; this.id = a.id!; this.code = a.code!; }
    return a;
  }
  async act(t: string, d: object = {}): Promise<Ack> {
    try { return await this.sock.timeout(4000).emitWithAck('act', t, d); } catch (e) { if (this.stop) return { ok: false }; throw e; }
  }
  async go(bx: number, by: number, within = 30) {
    for (const p of path(this.x, this.y, bx, by)) {
      if (this.stop) return; if (Math.hypot(this.x - bx, this.y - by) < within) break;
      this.x = p.x; this.y = p.y; this.sock.emit('act', 'move', { x: p.x, y: p.y, dir: 0, m: 1 }); await sleep(58);
    }
    await this.act('move', { x: this.x, y: this.y, dir: 0, m: 0 });
  }
  async use(id: string) { const p = poi('town', id)!; await this.go(p.x, p.y, p.r); return this.act('interact', { id }); }

  async play(until = 'end') {
    const slot = this.crew.bots.indexOf(this);
    while (!this.stop && (!this.view || this.view.phase === 'lobby')) await sleep(50);
    while (!this.stop && this.view.stage !== until && this.view.phase !== 'end') {
      const v = this.view;
      switch (v.stage) {
        case 'gather': if (v.targets.length) await this.use('tobias'); break;
        case 'lamps': {
          const l = [0, 1, 2, 3, 4].map(i => (i + slot) % 5).find(i => !v.lamps[i].on)!; if (l === undefined) break;
          const dials = Array.from({ length: DIALS }, (_, d) => LAMP_SYMBOLS.indexOf(this.crew.clues.get(`${l}.${d}`) as any));
          if (dials.includes(-1)) { if (!this.crew.guess) break; dials.forEach((d, i) => { if (d < 0) dials[i] = Math.floor(Math.random() * LAMP_SYMBOLS.length); }); }
          await this.use('lamp' + l); await this.act('lampTry', { lamp: l, dials }); break;
        }
        case 'vote1': case 'vote2': if (v.vote && v.vote.mine < 0) await this.act('vote', { o: slot % 3 === 0 ? 0 : 1 }); break;
        case 'ornaments': {
          if (v.my && v.players.find(p => p.id === v.me)!.carry.length) { await this.use('tree'); break; }
          const it = v.items.filter(i => !this.crew.claimed.has(i.id)).sort((a, b) => Math.hypot(a.x - this.x, a.y - this.y) - Math.hypot(b.x - this.x, b.y - this.y))[0];
          if (it) { this.crew.claimed.add(it.id); await this.go(it.x, it.y, 40); if (!(await this.act('interact', { id: it.id })).ok) this.crew.claimed.delete(it.id); } break;
        }
        case 'tree': {
          await this.use('tree'); if (slot !== this.crew.bots.findIndex(b => !b.stop)) break;
          const known = new Set(this.crew.bots.filter(b => !b.stop).flatMap(b => b.view.my.rules));
          const perm = (a: string[]): string[][] => (a.length < 2 ? [a] : a.flatMap((x, i) => perm([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p])));
          const fit = perm([...TREE_ITEMS]).filter(p => !treeBroken(p).some(r => known.has(r))), sol = fit[this.crew.guess ? Math.floor(Math.random() * fit.length) : 0];
          for (let i = 0; i < 6 && this.view.stage === 'tree'; i++) await this.act('tree', { slot: i, item: sol[i] }); break;
        }
        case 'cheer': {
          const t = v.my.task; if (!t) break;
          const a = await this.use(t.at); if (a.mini) { await sleep(1700); await this.act('stepDone'); } break;
        }
        case 'strike': {
          const m = [...this.pos.s].sort((a, b) => Math.hypot(a[1] - this.x, a[2] - this.y) - Math.hypot(b[1] - this.x, b[2] - this.y))[0]; if (!m) break;
          if (Math.hypot(m[1] - this.x, m[2] - this.y) > 240) await this.go(m[1], m[2], 170);
          else { await this.act('throw', { dx: m[1] - this.x, dy: m[2] - this.y }); await sleep(390); } break;
        }
        case 'ropes': { const r = 'rope' + (slot % v.targets.length); const p = poi('town', r)!; if (Math.hypot(p.x - this.x, p.y - this.y) > 60) await this.use(r); else await this.act('interact', { id: r }); await sleep(200); break; }
      }
      await sleep(60);
    }
  }
  close() { this.stop = true; this.sock.close(); }
}
