/** Ekip 1. Bölüm — Duran Saat. Aşama sırası, ortak hedefler, oylamalar ve kişisel görevler. */
import type { Ack, Award, Clue, View } from '../../../shared/types.ts';
import { roleById } from '../../../shared/roles.ts';
import { ITEM_SPOTS, SOCK_SPOTS, ZONES, blocked, poi } from '../../../shared/map.ts';
import { DIALS, LAMPS, LAMP_SYMBOLS, TREE_ITEMS, goals, ropeCount, treeBroken, treeFull } from '../../../shared/puzzles.ts';
import { IDLE, KNOCKS } from '../../../shared/i18n/team1.ts';
import { dist, num, type Player, type Room, type Snowman } from '../room.ts';

const ORDER = ['gather', 'lamps', 'vote1', 'ornaments', 'tree', 'cheer', 'strike', 'vote2', 'ropes', 'end'] as const;
export type Stage = (typeof ORDER)[number];
const VOTES: Record<string, { q: string; options: string[] }> = {
  vote1: { q: 'first', options: ['bakery', 'infirmary'] }, vote2: { q: 'union', options: ['week', 'deputy'] },
};
const VOTE_MS = Number(process.env.VOTE_MS ?? 40_000);
const NPCS = ['tobias', 'rosa', 'mirko', 'doctor', 'gertrude', 'rudi', 'frigo'];
const DECOR = ['star', 'bell', 'cane', 'gift', 'mitten', 'flake', 'cookie'];
const pick = <X,>(a: readonly X[]) => a[Math.floor(Math.random() * a.length)];

export interface Team1State {
  stage: Stage; talked: string[]; codes: string[][]; dials: number[][]; lit: boolean[]; owner: string[];
  items: { id: string; x: number; y: number; k: string }[]; delivered: number; seq: number;
  tree: (string | null)[]; treeOk: boolean; cheer: number; knocks: number; rings: number;
  votes: Record<string, number>; voteEnds: number; socks: number[]; flags: Record<string, string>; awards: Award[] | null;
}
export const newTeam1 = (): Team1State => ({
  stage: 'gather', talked: [], codes: Array.from({ length: LAMPS }, () => Array.from({ length: DIALS }, () => pick(LAMP_SYMBOLS))),
  dials: Array.from({ length: LAMPS }, () => Array(DIALS).fill(0)), lit: Array(LAMPS).fill(false), owner: Array(LAMPS * DIALS).fill(''),
  items: [], delivered: 0, seq: 0, tree: Array(6).fill(null), treeOk: false, cheer: 0, knocks: 0, rings: 0,
  votes: {}, voteEnds: 0, socks: [], flags: {}, awards: null,
});

export class Team1 {
  private revealUntil = 0; private ropes = new Map<string, number>(); private ringLock = 0;
  constructor(private room: Room, readonly s: Team1State) {}

  private n() { return this.room.online().length; }
  private after(stage: Stage) { return ORDER.indexOf(this.s.stage) > ORDER.indexOf(stage); }

  goal(): { cur: number; max: number } {
    const s = this.s, n = this.n();
    switch (s.stage) {
      case 'gather': return { cur: s.talked.length, max: goals.gather(n) };
      case 'lamps': return { cur: s.lit.filter(Boolean).length, max: LAMPS };
      case 'ornaments': return { cur: s.delivered, max: goals.ornaments(n) };
      case 'tree': return { cur: s.tree.filter(Boolean).length, max: 6 };
      case 'cheer': return { cur: s.cheer, max: goals.cheer(n) };
      case 'strike': return { cur: s.knocks, max: goals.strike(n) };
      case 'vote1': case 'vote2': return { cur: Object.keys(s.votes).length, max: n };
      case 'ropes': return { cur: s.rings, max: goals.ropes(n) };
      default: return { cur: 0, max: 0 };
    }
  }

  enter(stage: Stage, scene?: string) {
    this.s.stage = stage; this.s.votes = {}; this.s.voteEnds = 0; this.ropes.clear();
    if (stage === 'gather') scene = 't1.intro';
    this.room.fx({ t: 'scene', id: scene ?? 't1.' + stage });
    if (stage === 'end') { this.room.phase = 'end'; this.s.awards = this.makeAwards(); }
    this.resume(); this.roster(); this.room.dirty = true; this.room.save();
  }
  private next(scene?: string) { this.enter(ORDER[ORDER.indexOf(this.s.stage) + 1], scene); }
  /** Kayıttan dönüşte de çalışır: geçici şeyleri yeniden kurar. */
  resume() {
    if (this.s.stage === 'ornaments') this.stock();
    this.room.snowmen = [];
  }

  /** Hedefe ulaşıldı mı? Oyuncu ayrılınca hedef küçülebileceği için sürekli bakılır. */
  private check() {
    const { stage } = this.s, g = this.goal();
    if (!this.n() || stage === 'end' || stage === 'vote1' || stage === 'vote2' || stage === 'tree') return;
    if (g.cur >= g.max) this.next();
  }

  /* ---- Kadro değişince: ipuçlarını dengele, hedefleri güncelle ---- */
  roster() {
    const on = this.room.online(); if (!on.length) return;
    const s = this.s, ids = new Set(on.map(p => p.id)), count = new Map(on.map(p => [p.id, 0]));
    s.owner.forEach((o, i) => { if (s.lit[Math.floor(i / DIALS)]) return; if (ids.has(o)) count.set(o, count.get(o)! + 1); else s.owner[i] = ''; });
    const least = () => [...count].sort((a, b) => a[1] - b[1])[0], most = () => [...count].sort((a, b) => b[1] - a[1])[0];
    s.owner.forEach((o, i) => { if (!o && !s.lit[Math.floor(i / DIALS)]) { const l = least()[0]; s.owner[i] = l; count.set(l, count.get(l)! + 1); } });
    while (most()[1] - least()[1] > 1) {
      const from = most()[0], to = least()[0], i = s.owner.findIndex((o, k) => o === from && !s.lit[Math.floor(k / DIALS)]);
      s.owner[i] = to; count.set(from, count.get(from)! - 1); count.set(to, count.get(to)! + 1);
    }
    if (s.stage === 'ornaments') this.stock();
    this.room.dirty = true;
  }
  /** Çantadakiler + yerdekiler her zaman kalan ihtiyacı karşılar. */
  private stock() {
    const s = this.s, carried = this.room.online().reduce((a, p) => a + p.carry.length, 0);
    const need = goals.ornaments(Math.max(2, this.n())) - s.delivered - carried - s.items.length;
    const free = ITEM_SPOTS.filter(p => !s.items.some(i => i.x === p.x && i.y === p.y));
    for (let i = 0; i < need && free.length; i++) { const [p] = free.splice(Math.floor(Math.random() * free.length), 1); s.items.push({ id: 'item' + s.seq++, x: p.x, y: p.y, k: pick(DECOR) }); }
  }
  drop(p: Player) {
    for (const k of p.carry) this.s.items.push({ id: 'item' + this.s.seq++, x: Math.round(p.x), y: Math.round(p.y), k });
    p.carry = []; delete this.s.votes[p.id];
  }
  reveal(until: number) { this.revealUntil = until; this.room.dirty = true; }

  /* ---- Eylemler ---- */
  action(p: Player, type: string, d: any): Ack {
    switch (type) {
      case 'interact': return this.interact(p, String(d.id ?? ''));
      case 'lampTry': return this.lampTry(p, d);
      case 'tree': return this.hang(p, d);
      case 'vote': return this.vote(p, num(d.o));
      case 'stepDone': return this.stepDone(p);
    }
    return { ok: false };
  }

  private interact(p: Player, oid: string): Ack {
    const s = this.s, room = this.room;
    if (oid.startsWith('item')) {
      const i = s.items.findIndex(x => x.id === oid); if (i < 0) return { ok: false };
      if (dist(p, s.items[i]) > 80) return { ok: false, err: 'far' };
      if (p.carry.length >= (roleById(p.role).passive === 'carry2' ? 2 : 1)) { room.fx({ t: 'toast', key: 'itemFull' }, p.id); return { ok: false }; }
      p.carry.push(s.items[i].k); s.items.splice(i, 1); room.fx({ t: 'toast', key: 'itemGot', sfx: 'pick' }, p.id); room.dirty = true; return { ok: true };
    }
    if (oid.startsWith('sock')) {
      const n = Number(oid.slice(4)), at = SOCK_SPOTS[n];
      if (!at || s.socks.includes(n) || dist(p, at) > 80) return { ok: false };
      s.socks.push(n); p.stats.sock++; room.fx({ t: 'toast', key: s.socks.length === 12 ? 'sockAll' : 'sockFound', p: { n: s.socks.length }, sfx: 'pick' }); room.dirty = true; return { ok: true };
    }
    const at = poi('town', oid); if (!at) return { ok: false };
    if (dist(p, at) > at.r + 46) return { ok: false, err: 'far' };

    if (oid === 'tobias' && s.stage === 'gather') {
      if (!s.talked.includes(p.id)) { s.talked.push(p.id); room.dirty = true; }
      return { ok: true, dialog: 't1.tobias' };
    }
    if (oid.startsWith('lamp')) {
      const lamp = Number(oid[4]);
      return s.stage === 'lamps' && !s.lit[lamp] ? { ok: true, open: 'lamp', lamp } : { ok: true, dialog: 'obj.lamp' };
    }
    if (oid === 'tree') {
      if (s.stage === 'ornaments' && p.carry.length) {
        s.delivered += p.carry.length; p.stats.item += p.carry.length; p.carry = [];
        room.fx({ t: 'toast', key: 'itemGive', p: { name: p.name }, sfx: 'good' }); room.dirty = true; return { ok: true };
      }
      return s.stage === 'tree' ? { ok: true, open: 'tree' } : { ok: true, dialog: 'obj.tree' };
    }
    if (oid.startsWith('rope')) return s.stage === 'ropes' ? this.pull(p, oid) : { ok: true, dialog: 'obj.rope' };

    const step = this.after('gather') ? roleById(p.role).tasks[p.task]?.[p.step] : undefined;
    if (step?.at === oid) {
      if (step.mini === 'talk') return this.finishStep(p);
      p.mini = { at: Date.now(), key: `${p.task}.${p.step}` };
      return { ok: true, mini: { kind: step.mini, icon: step.icon!, bad: step.bad, task: p.task, step: p.step } };
    }
    p.stats.talk++; p.knock++;
    if (NPCS.includes(oid)) return { ok: true, dialog: `npc.${oid}.${p.knock % IDLE}` };
    if (ZONES.town.buildings.some(b => b.id === oid)) return { ok: true, dialog: `knock.${p.knock % KNOCKS}` };
    return { ok: true, dialog: 'obj.' + oid };
  }

  /** Kişisel mini oyunu istemci oynatır; sunucu sırayı, mesafeyi ve asgari süreyi doğrular. */
  private stepDone(p: Player): Ack {
    const step = roleById(p.role).tasks[p.task]?.[p.step], at = step && poi('town', step.at);
    if (!step || !at || p.mini?.key !== `${p.task}.${p.step}` || Date.now() - p.mini.at < 1500 || dist(p, at) > at.r + 90) return { ok: false };
    return this.finishStep(p);
  }
  private finishStep(p: Player): Ack {
    p.mini = null; p.step++; this.room.dirty = true;
    if (p.step < 2) return { ok: true };
    const task = p.task; p.task++; p.step = 0; this.s.cheer++;
    this.room.fx({ t: 'toast', key: 'cheerUp', p: { name: p.name }, sfx: 'good' });
    return { ok: true, taskDone: { role: p.role, task } };
  }

  private lampTry(p: Player, d: any): Ack {
    const s = this.s, lamp = num(d.lamp), at = poi('town', 'lamp' + lamp);
    if (s.stage !== 'lamps' || !at || s.lit[lamp] || dist(p, at) > at.r + 60 || !Array.isArray(d.dials) || d.dials.length !== DIALS) return { ok: false };
    const dials = d.dials.map((v: unknown) => num(v));
    if (dials.some((v: number) => !LAMP_SYMBOLS[v])) return { ok: false };
    s.dials[lamp] = dials; this.room.dirty = true;
    if (dials.every((v: number, i: number) => LAMP_SYMBOLS[v] === s.codes[lamp][i])) {
      s.lit[lamp] = true; this.room.fx({ t: 'toast', key: 'lampOn', sfx: 'lamp' }); this.roster(); return { ok: true };
    }
    p.stats.zap++; p.fx.dance = Date.now() + 2200;
    this.room.fx({ t: 'toast', key: 'lampZap', p: { name: p.name }, sfx: 'zap' });
    return { ok: false, err: 'zap' };
  }

  private hang(p: Player, d: any): Ack {
    const s = this.s, slot = num(d.slot), item = d.item as string | null;
    if (s.stage !== 'tree' || !(slot >= 0 && slot < 6) || !Number.isInteger(slot) || dist(p, poi('town', 'tree')!) > 200) return { ok: false };
    if (item !== null && !(TREE_ITEMS as readonly string[]).includes(item)) return { ok: false };
    const from = item ? s.tree.indexOf(item) : -1;
    if (from >= 0) s.tree[from] = s.tree[slot]; // yer değiştir
    s.tree[slot] = item; this.room.dirty = true; this.room.fx({ t: 'sfx', k: 'click' });
    if (treeFull(s.tree)) {
      const bad = treeBroken(s.tree).length;
      if (!bad) { s.treeOk = true; this.room.fx({ t: 'toast', key: 'treeGood', sfx: 'good' }); this.next(); }
      else this.room.fx({ t: 'toast', key: 'treeBad', p: { n: bad }, sfx: 'bad' });
    }
    return { ok: true };
  }

  private vote(p: Player, o: number): Ack {
    const s = this.s, v = VOTES[s.stage]; if (!v || !v.options[o]) return { ok: false };
    s.votes[p.id] = o; if (!s.voteEnds) s.voteEnds = Date.now() + VOTE_MS;
    this.room.dirty = true; return { ok: true };
  }
  private tally(now: number) {
    const s = this.s, v = VOTES[s.stage], on = this.room.online();
    if (!v || !on.length || !s.voteEnds || (now < s.voteEnds && on.some(p => s.votes[p.id] === undefined))) return;
    const c = v.options.map((_, i) => Object.values(s.votes).filter(x => x === i).length);
    const tie = c[0] === c[1], win = v.options[tie ? Math.floor(Math.random() * 2) : c[0] > c[1] ? 0 : 1];
    if (tie) this.room.fx({ t: 'toast', key: 'voteTie' });
    s.flags[v.q] = win; this.room.fx({ t: 'scene', id: 't1.' + win });
    if (s.stage === 'vote1') this.next(); else { this.enter('ropes', 't1.none'); }
  }

  private pull(p: Player, id: string): Ack {
    const need = ropeCount(this.n()), now = Date.now(); if (Number(id[4]) >= need || now < this.ringLock) return { ok: false };
    for (const [k, v] of this.ropes) if (v < now) this.ropes.delete(k);
    if (!this.ropes.size) this.room.fx({ t: 'toast', key: 'ropeOne', p: { name: p.name } });
    this.ropes.set(id, now + (roleById(p.role).passive === 'rope' ? 5000 : 2000)); this.room.dirty = true;
    this.room.fx({ t: 'sfx', k: 'rope' });
    if (this.ropes.size >= need) {
      this.s.rings++; this.ropes.clear(); this.ringLock = now + 1500;
      this.room.fx({ t: 'toast', key: 'ropeRing', p: { n: this.s.rings }, sfx: 'dong' });
    }
    return { ok: true };
  }

  /* ---- Kardan adam grevi ---- */
  knocked(m: Snowman) {
    this.room.snowmen = this.room.snowmen.filter(x => x !== m); this.s.knocks++; this.room.dirty = true;
    this.room.fx({ t: 'sfx', k: 'snowman' });
  }
  private strike(now: number, dt: number) {
    const men = this.room.snowmen, on = this.room.online(), g = this.goal();
    const want = Math.min(3 + Math.ceil(on.length * 0.6), g.max - g.cur, 12);
    if (men.length < want) {
      let a = 0, x = 0, y = 0;
      do { a = Math.random() * 6.28; x = 960 + Math.cos(a) * 420; y = 780 + Math.sin(a) * 270; } while (blocked(ZONES.town, x, y, [], 20));
      men.push({ id: 's' + Math.floor(Math.random() * 1e9), x, y, hp: 3, stun: 0, next: now + 2000 + Math.random() * 3000 });
    }
    for (const m of men) {
      if (m.stun > now) continue;
      const near = [...on].sort((a, b) => dist(a, m) - dist(b, m))[0]; if (!near) continue;
      const l = dist(near, m), sp = l > 150 ? 48 : l < 90 ? -40 : 0;
      // Bina ve ağaçlara girmesin (girerse kartopu değmez, bölüm kilitlenir): önüne engel çıkarsa yön değiştirip dolanır.
      if (sp) {
        const base = Math.atan2(near.y - m.y, near.x - m.x) + (sp < 0 ? Math.PI : 0), side = Number(m.id.slice(-1)) % 2 ? 1 : -1;
        for (const turn of [0, 0.7, -0.7, 1.4, -1.4, 2.1]) {
          const x = Math.max(80, Math.min(1840, m.x + Math.cos(base + turn * side) * Math.abs(sp) * dt)), y = Math.max(120, Math.min(1340, m.y + Math.sin(base + turn * side) * Math.abs(sp) * dt));
          if (!blocked(ZONES.town, x, y, [], 16)) { m.x = x; m.y = y; break; }
        }
      }
      if (now > m.next && l < 330) {
        m.next = now + 2600 + Math.random() * 2600;
        const a = Math.atan2(near.y - m.y, near.x - m.x) + (Math.random() - 0.5) * 0.35;
        const b = { x: m.x + Math.cos(a) * 60, y: m.y + Math.sin(a) * 60, dx: Math.cos(a), dy: Math.sin(a), until: now + 800, from: m.id, big: false };
        this.room.balls.push(b); this.room.fx({ t: 'ball', from: m.id, x: b.x, y: b.y, dx: b.dx, dy: b.dy, big: false });
      }
    }
  }

  private lastRope = '';
  tick(now: number, dt: number) {
    if (this.s.stage === 'strike') this.strike(now, dt);
    if (this.s.stage === 'ropes') { const k = [...this.ropes].filter(r => r[1] > now).map(r => r[0]).join(); if (k !== this.lastRope) { this.lastRope = k; this.room.dirty = true; } }
    if (this.revealUntil && now > this.revealUntil) { this.revealUntil = 0; this.room.dirty = true; }
    this.tally(now); this.check();
  }

  private makeAwards(): Award[] {
    const ps = [...this.room.players.values()], out = new Map<string, Award>();
    const cats: [keyof Player['stats'], string][] = [['zap', 'a_zap'], ['friend', 'a_friend'], ['item', 'a_item'], ['ball', 'a_ball'], ['sock', 'a_sock'], ['talk', 'a_talk'], ['walk', 'a_walk']];
    for (const [k, key] of cats) {
      const best = ps.filter(p => !out.has(p.id) && p.stats[k] >= 1).sort((a, b) => b.stats[k] - a.stats[k])[0];
      if (best) out.set(best.id, { name: best.name, key, n: Math.round(best.stats[k]) });
    }
    return ps.map(p => out.get(p.id) ?? { name: p.name, key: 'a_none', n: 0 });
  }

  /* ---- Oyuncuya özel görünüm ---- */
  view(p: Player): Pick<View, 'stage' | 'goal' | 'targets' | 'my' | 'lamps' | 'items' | 'tree' | 'treeOk' | 'vote' | 'ropes' | 'socks' | 'flags' | 'awards'> {
    const s = this.s, now = Date.now(), role = roleById(p.role), on = this.room.online();
    const step = this.after('gather') ? role.tasks[p.task]?.[p.step] : undefined;
    const open = (i: number) => !s.lit[Math.floor(i / DIALS)];
    const clue = (i: number): Clue => ({ lamp: Math.floor(i / DIALS), dial: i % DIALS, sym: s.codes[Math.floor(i / DIALS)][i % DIALS] });
    const inLamps = s.stage === 'lamps', idx = s.owner.map((_, i) => i).filter(open);
    const clues = inLamps ? idx.filter(i => s.owner[i] === p.id) : [];
    if (inLamps && role.passive === 'extraClue') { const e = idx.find(i => s.owner[i] !== p.id); if (e !== undefined) clues.push(e); }
    const seat = Math.max(0, on.indexOf(p)), nR = Math.max(1, on.length);
    const rules = s.stage === 'tree' ? [0, 1, 2, 3, 4, 5].filter(r => r % nR === seat || r === seat % 6 || (role.passive === 'extraRule' && r === (seat + 1) % 6)) : [];
    const v = VOTES[s.stage];
    const g = this.goal(), few = s.items.length <= 2;
    const targets: string[] =
      s.stage === 'gather' ? (s.talked.includes(p.id) ? [] : ['tobias'])
      : inLamps ? s.lit.flatMap((l, i) => (l ? [] : ['lamp' + i]))
      : s.stage === 'ornaments' ? [...(p.carry.length ? ['tree'] : []), ...(few || this.revealUntil > now ? s.items.map(i => i.id) : [])]
      : s.stage === 'tree' ? ['tree']
      : s.stage === 'ropes' ? Array.from({ length: ropeCount(on.length) }, (_, i) => 'rope' + i) : [];
    return {
      stage: s.stage, goal: g, targets,
      my: {
        role: p.role, task: step ? { n: p.task, step: p.step, at: step.at } : null, done: p.task, clues: clues.map(clue), rules,
        index: inLamps && role.passive === 'index' ? idx.map(i => ({ ...clue(i), sym: undefined, who: this.room.players.get(s.owner[i])?.name ?? '?' })) : null,
      },
      lamps: s.lit.map((l, i) => ({ on: l, dials: s.dials[i], right: role.passive === 'dialCount' ? s.dials[i].filter((v, k) => LAMP_SYMBOLS[v] === s.codes[i][k]).length : null })),
      items: s.items, tree: s.tree, treeOk: s.treeOk,
      vote: v ? { id: v.q, options: v.options, counts: v.options.map((_, i) => Object.values(s.votes).filter(x => x === i).length), mine: s.votes[p.id] ?? -1, endsAt: s.voteEnds } : null,
      ropes: Array.from({ length: s.stage === 'ropes' ? ropeCount(on.length) : 0 }, (_, i) => ({ id: 'rope' + i, pulled: (this.ropes.get('rope' + i) ?? 0) > now })),
      socks: s.socks, flags: s.flags, awards: s.awards,
    };
  }
}
