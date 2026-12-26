/** Oda: oyuncular, konum, kartopu, sohbet ve kayıt. Bölüm kuralları chapters/ altında. */
import { randomBytes } from 'node:crypto';
import { FX, type Ack, type Fx, type PosMsg, type View } from '../../shared/types.ts';
import { ROLES, roleById } from '../../shared/roles.ts';
import { ZONES, blocked } from '../../shared/map.ts';
import { MAX_PLAYERS, MIN_PLAYERS } from '../../shared/puzzles.ts';
import { Team1, type Team1State, newTeam1 } from './chapters/team1.ts';

export interface Stats { ball: number; friend: number; item: number; zap: number; sock: number; talk: number; walk: number }
export interface Player {
  id: string; token: string; name: string; role: string; online: boolean; lastSeen: number; joined: number;
  x: number; y: number; dir: number; moving: boolean; lastMove: number;
  task: number; step: number; mini: { at: number; key: string } | null; carry: string[]; stats: Stats;
  fx: { speed: number; slow: number; shield: number; dance: number; dash: number }; hat: string; hatUntil: number;
  nextThrow: number; nextAbility: number; nextChat: number; knock: number;
}
interface Ball { x: number; y: number; dx: number; dy: number; until: number; from: string; big: boolean }
export interface Snowman { id: string; x: number; y: number; hp: number; stun: number; next: number }
interface SaveData { code: string; host: string; phase: View['phase']; startedAt: number; players: Partial<Player>[]; ch: Team1State }

export const HOLD_MS = Number(process.env.HOLD_MS ?? 120_000);
const id = (n: number) => randomBytes(n).toString('hex');
export const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : NaN);
export const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

export class Room {
  players = new Map<string, Player>();
  phase: View['phase'] = 'lobby'; host = ''; startedAt = 0;
  balls: Ball[] = []; snowmen: Snowman[] = [];
  ch: Team1; dirty = true; emptySince = Date.now(); private lastSave = 0; private seats = 0;

  constructor(readonly code: string, private emit: (playerId: string | null, ev: string, data: unknown) => void, private persist: (d: SaveData) => void) {
    this.ch = new Team1(this, newTeam1());
  }

  static restore(d: SaveData, emit: Room['emit'], persist: Room['persist']): Room {
    const r = new Room(d.code, emit, persist);
    r.phase = d.phase; r.host = d.host; r.startedAt = d.startedAt;
    for (const p of d.players) r.players.set(p.id!, { ...r.blank(p.name!, p.role!), ...p, online: false } as Player);
    r.ch = new Team1(r, { ...newTeam1(), ...d.ch });
    r.ch.resume();
    return r;
  }
  save() {
    this.lastSave = Date.now();
    this.persist({
      code: this.code, host: this.host, phase: this.phase, startedAt: this.startedAt, ch: this.ch.s,
      players: [...this.players.values()].map(({ id, token, name, role, x, y, task, step, carry, stats, lastSeen, joined }) =>
        ({ id, token, name, role, x, y, task, step, carry, stats, lastSeen, joined })),
    });
  }

  online() { return [...this.players.values()].filter(p => p.online); }
  /** Rolü dolu sayılanlar: bağlı olanlar + yeri tutulan kısa kopmalar. */
  seated() { const t = Date.now(); return [...this.players.values()].filter(p => p.online || t - p.lastSeen < HOLD_MS); }
  freeRoles() { const used = new Set(this.seated().map(p => p.role)); return ROLES.map(r => r.id).filter(r => !used.has(r)); }

  private blank(name: string, role: string): Player {
    const s = ZONES.town.spawn, a = Math.random() * 6.28;
    return {
      id: id(4), token: id(16), name, role, online: true, lastSeen: Date.now(), joined: Date.now(),
      x: s.x + Math.cos(a) * 60, y: s.y + 20 + Math.sin(a) * 30, dir: 0, moving: false, lastMove: Date.now(),
      task: 0, step: 0, mini: null, carry: [], stats: { ball: 0, friend: 0, item: 0, zap: 0, sock: 0, talk: 0, walk: 0 },
      fx: { speed: 0, slow: 0, shield: 0, dance: 0, dash: 0 }, hat: '', hatUntil: 0, nextThrow: 0, nextAbility: 0, nextChat: 0, knock: 0,
    };
  }

  join(rawName: unknown, role: unknown, token: unknown): Ack {
    const name = String(rawName ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 18) || 'Kardan Biri';
    const old = typeof token === 'string' ? [...this.players.values()].find(p => p.token === token) : undefined;
    if (old) {
      const held = this.seated().includes(old);
      if (!held && this.seated().length >= MAX_PLAYERS) return { ok: false, err: 'full' };
      if (!held && !this.freeRoles().includes(old.role)) { old.role = this.freeRoles()[0]; old.task = 0; old.step = 0; }
      const was = old.online;
      old.online = true; old.name = name; old.lastSeen = old.lastMove = Date.now(); old.mini = null;
      if (!was && this.phase !== 'lobby') this.fx({ t: 'toast', key: 'dropBack', p: { name } });
      this.afterJoin(old); return { ok: true, code: this.code, token: old.token, id: old.id };
    }
    if (this.seated().length >= MAX_PLAYERS) return { ok: false, err: 'full' };
    const free = this.freeRoles();
    if (typeof role === 'string' && role && !free.includes(role)) return { ok: false, err: 'taken' };
    const p = this.blank(name, typeof role === 'string' && role ? role : free[Math.floor(Math.random() * free.length)]);
    this.players.set(p.id, p);
    if (this.phase !== 'lobby') this.fx({ t: 'toast', key: 'dropIn', p: { name }, sfx: 'drop' });
    this.afterJoin(p);
    return { ok: true, code: this.code, token: p.token, id: p.id };
  }
  private afterJoin(p: Player) {
    const h = this.players.get(this.host);
    if (!h || (!h.online && !(this.phase === 'lobby' && this.seated().includes(h)))) this.host = p.id;
    this.ch.roster(); this.dirty = true; this.save();
  }
  /** quit: oyuncu kendisi çıktı. Yoksa bağlantı koptu; telefonda davet göndermek için uygulama değiştirmek de böyle görünür. */
  leave(pid: string, quit = true) {
    const p = this.players.get(pid); if (!p) return;
    p.online = false; p.lastSeen = Date.now(); p.moving = false;
    const lobby = this.phase === 'lobby';
    if (lobby) { if (quit) this.players.delete(pid); }
    else { this.ch.drop(p); this.fx({ t: 'toast', key: 'dropOut', p: { name: p.name } }); }
    if (this.host === pid && (!lobby || quit)) this.host = this.online()[0]?.id ?? pid;
    if (!this.online().length) this.emptySince = Date.now();
    this.ch.roster(); this.dirty = true; this.save();
  }

  fx(f: Fx, to: string | null = null) { this.emit(to, 'fx', f); }

  /** İstemciden gelen her eylem buradan geçer; girdiye güvenilmez. */
  action(pid: string, type: string, d: any): Ack {
    const p = this.players.get(pid); if (!p?.online) return { ok: false };
    d = d && typeof d === 'object' ? d : {};
    const now = Date.now();
    switch (type) {
      case 'role':
        if (this.phase !== 'lobby') return { ok: false };
        if (d.role !== p.role && !this.freeRoles().includes(d.role)) return { ok: false, err: 'taken' };
        p.role = d.role; this.dirty = true; return { ok: true };
      case 'start':
        if (this.phase !== 'lobby' || pid !== this.host || this.online().length < MIN_PLAYERS) return { ok: false };
        this.phase = 'play'; this.startedAt = now; this.ch.enter('gather'); this.save(); return { ok: true };
      case 'replay':
        if (this.phase !== 'end' || pid !== this.host) return { ok: false };
        for (const q of this.players.values()) { q.task = q.step = 0; q.carry = []; q.stats = this.blank('', '').stats; }
        this.ch = new Team1(this, newTeam1()); this.phase = 'play'; this.startedAt = now; this.snowmen = []; this.ch.enter('gather'); return { ok: true };
      case 'chat': {
        const text = String(d.text ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 160);
        if (!text || now < p.nextChat) return { ok: false };
        p.nextChat = now + 500; this.fx({ t: 'chat', from: pid, name: p.name, text }); return { ok: true };
      }
    }
    if (this.phase === 'lobby') return { ok: false };
    switch (type) {
      case 'move': return this.move(p, d, now);
      case 'emote':
        if (!['heart', 'laugh', 'question', 'sleep', 'note', 'turkey'].includes(d.k) || now < p.nextChat) return { ok: false };
        p.nextChat = now + 400; if (d.k === 'note') p.fx.dance = now + 2500;
        this.fx({ t: 'emote', from: pid, k: d.k }); return { ok: true };
      case 'throw': {
        const dx = num(d.dx), dy = num(d.dy), l = Math.hypot(dx, dy);
        if (!(l > 0) || now < p.nextThrow) return { ok: false };
        p.nextThrow = now + 380;
        const b: Ball = { x: p.x, y: p.y, dx: dx / l, dy: dy / l, until: now + 850, from: pid, big: roleById(p.role).passive === 'bigball' };
        this.balls.push(b); this.fx({ t: 'ball', from: pid, x: b.x, y: b.y, dx: b.dx, dy: b.dy, big: b.big }); return { ok: true };
      }
      case 'ability': return this.ability(p, now);
    }
    return this.ch.action(p, type, d);
  }

  private move(p: Player, d: any, now: number): Ack {
    const x = num(d.x), y = num(d.y); if (Number.isNaN(x + y)) return { ok: false };
    const dt = Math.min(1.2, (now - p.lastMove) / 1000 + 0.12), max = (p.fx.dash > now - 500 ? 760 : 330) * dt + 12, l = dist(p, { x, y });
    p.lastMove = now;
    if (l > max || blocked(ZONES.town, x, y, [], 7)) { this.emit(p.id, 'warp', { x: p.x, y: p.y }); return { ok: false }; }
    p.stats.walk += l / 32; p.x = x; p.y = y; p.dir = num(d.dir) || 0; p.moving = !!d.m;
    return { ok: true };
  }

  private ability(p: Player, now: number): Ack {
    const r = roleById(p.role); if (!r.active || now < p.nextAbility) return { ok: false };
    p.nextAbility = now + r.cooldown! * 1000;
    const near = this.online().filter(q => dist(p, q) < 190), men = this.snowmen.filter(s => dist(p, s) < 240);
    switch (r.active) {
      case 'speed': near.forEach(q => (q.fx.speed = now + 9000)); break;
      case 'shield': near.forEach(q => { q.fx.shield = now + 12000; q.fx.slow = 0; }); break;
      case 'dance': near.forEach(q => (q.fx.dance = now + 5000)); men.forEach(s => (s.stun = now + 4500)); break;
      case 'stun': men.forEach(s => (s.stun = now + 5500)); break;
      case 'dash': p.fx.dash = now + 450; break;
      case 'hat': { const hats = ['turkey', 'gift', 'tap', 'cane', 'penguin', 'cookie']; near.forEach(q => { q.hat = hats[Math.floor(Math.random() * hats.length)]; q.hatUntil = now + 60000; }); break; }
      case 'reveal': this.ch.reveal(now + 12000); break;
    }
    this.fx({ t: 'ability', from: p.id, k: r.active, x: p.x, y: p.y }); return { ok: true };
  }

  /** ~15 Hz: kartopları, kardan adamlar, anlık konumlar. */
  tick(dt: number) {
    const now = Date.now();
    if (this.phase === 'lobby') { // süresi dolan koltuklar boşalır, ev sahibi dönmediyse sıradaki devralır
      const seats = this.seated();
      if (seats.length !== this.seats) { this.seats = seats.length; this.dirty = true; }
      if (!seats.some(p => p.id === this.host)) { this.host = this.online()[0]?.id ?? this.host; this.dirty = true; }
    }
    if (this.phase !== 'lobby') {
      for (const b of this.balls) {
        b.x += b.dx * 440 * dt; b.y += b.dy * 440 * dt;
        const rad = b.big ? 46 : 28;
        const man = this.snowmen.find(s => dist(s, b) < rad + 6);
        if (man) {
          b.until = 0; man.hp -= b.big ? 2 : 1; man.stun = Math.max(man.stun, now + 350);
          const by = this.players.get(b.from); if (by) by.stats.ball++;
          this.fx({ t: 'splat', x: man.x, y: man.y, who: man.id });
          if (man.hp <= 0) this.ch.knocked(man);
          continue;
        }
        const hit = this.online().find(q => q.id !== b.from && dist(q, b) < rad);
        if (hit) {
          b.until = 0; const by = this.players.get(b.from); if (by) by.stats.friend++;
          if (now > hit.fx.shield && this.ch.s.flags.first !== 'infirmary') hit.fx.slow = now + 1300;
          this.fx({ t: 'splat', x: hit.x, y: hit.y, who: hit.id });
        } else if (blocked(ZONES.town, b.x, b.y, [], 3)) { b.until = 0; this.fx({ t: 'splat', x: b.x, y: b.y }); }
      }
      this.balls = this.balls.filter(b => b.until > now);
      this.ch.tick(now, dt);
      const bits = (p: Player) => (p.fx.speed > now ? FX.speed : 0) | (p.fx.slow > now ? FX.slow : 0) | (p.fx.shield > now ? FX.shield : 0) | (p.fx.dance > now ? FX.dance : 0) | (p.fx.dash > now ? FX.dash : 0);
      const msg: PosMsg = {
        p: this.online().map(p => [p.id, Math.round(p.x), Math.round(p.y), Math.round(p.dir * 100) / 100, p.moving && now - p.lastMove < 400 ? 1 : 0, bits(p), p.hatUntil > now ? p.hat : '']),
        s: this.snowmen.map(s => [s.id, Math.round(s.x), Math.round(s.y), s.hp, s.stun > now ? 1 : 0]),
      };
      this.emit(null, 'pos', msg);
      if (now - this.lastSave > 20000 && this.online().length) this.save();
    }
    if (this.dirty) { this.dirty = false; for (const p of this.online()) this.emit(p.id, 'view', this.view(p)); }
  }

  view(p: Player): View {
    return {
      code: this.code, phase: this.phase, host: this.host, me: p.id, startedAt: this.startedAt, now: Date.now(),
      players: this.seated().sort((a, b) => a.joined - b.joined).map(q => ({ id: q.id, name: q.name, role: q.role, online: q.online, done: q.task, carry: q.carry })),
      ...this.ch.view(p),
    };
  }
}
