/** İçerik denetimi: çeviriler tam mı, bulmacalar çözülebiliyor mu, her noktaya yürünebiliyor mu? */
import assert from 'node:assert/strict';
import { LANGS, T } from '../shared/i18n/index.ts';
import { DECEMBER, ITEM_SPOTS, PRINT_SPOTS, SOCK_SPOTS, ZONES, blocked, poi } from '../shared/map.ts';
import { DEDUCE, EVENTS, GEARS, SOKOBAN, TREE_ITEMS, gearsOk, treeBroken } from '../shared/puzzles.ts';
import { ROLES } from '../shared/roles.ts';

let strings = 0;
(function walk(o: any, path: string) {
  if (o && typeof o === 'object' && 'tr' in o) {
    for (const l of LANGS) assert.ok(o[l]?.trim(), `eksik çeviri: ${path}.${l}`);
    const ph = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
    assert.ok(ph(o.tr) === ph(o.en) && ph(o.en) === ph(o.es), `yer tutucu uyuşmuyor: ${path}`);
    strings++; return;
  }
  if (o && typeof o === 'object') for (const k of Object.keys(o)) walk(o[k], `${path}.${k}`);
})(T, 'T');

assert.equal(ROLES.length, 15);
for (const r of ROLES) {
  assert.ok(T.roles[r.id] && T.tasks[r.id], r.id);
  r.tasks.forEach(t => t.forEach(s => assert.ok(poi('town', s.at), `${r.id}: ${s.at}`)));
}
for (const list of Object.values(T.dialogs)) for (const l of list) assert.ok(T.names[l.who], l.who);
DEDUCE.forEach((q, i) => { for (let o = 0; o < q.options; o++) assert.ok(T.text[`dq${i}_${o}`]); });
for (let i = 0; i < EVENTS; i++) assert.ok(T.text['ev' + i]);

for (const z of Object.values(ZONES)) {
  const seen = new Set<string>(), q = [[z.spawn.x, z.spawn.y]], pts: number[][] = [];
  while (q.length) {
    const [x, y] = q.pop()!; const k = x + ',' + y;
    if (seen.has(k) || blocked(z, x, y)) continue;
    seen.add(k); pts.push([x, y]); q.push([x + 8, y], [x - 8, y], [x, y + 8], [x, y - 8]);
  }
  const reach = (p: { x: number; y: number }, r: number) => pts.some(([x, y]) => Math.hypot(x - p.x, y - p.y) < r);
  for (const p of z.pois) if (z.id !== 'cellar' || p.id === 'c_up') assert.ok(reach(p, p.r - 4), `${z.id}/${p.id} erişilemiyor`);
  if (z.id === 'town') for (const p of [...ITEM_SPOTS, ...SOCK_SPOTS, ...PRINT_SPOTS, DECEMBER]) assert.ok(reach(p, 20), 'saklama noktası erişilemiyor');
}

const perm = (a: string[]): string[][] => (a.length < 2 ? [a] : a.flatMap((x, i) => perm([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p])));
assert.equal(perm([...TREE_ITEMS]).filter(p => !treeBroken(p).length).length, 1, 'çam bulmacasının tek çözümü olmalı');
GEARS.levels.forEach((lv, i) => {
  let ok = 0;
  for (let m = 1; m < 1 << lv.stock.length; m++) { const p = lv.stock.filter((_, j) => (m >> j) & 1); if (p.length <= lv.slots && gearsOk(i, p) === 'ok') ok++; }
  assert.ok(ok > 0, 'dişli ' + i);
});

SOKOBAN.forEach((l, n) => {
  const W = l[0].length, flat = l.join('');
  assert.ok(l.every(r => r.length === W));
  const at = (cs: string) => [...flat].flatMap((c, i) => (cs.includes(c) ? [i] : []));
  const goal = at('o*'), seen = new Set<string>(); let fr: [number, number[]][] = [[flat.indexOf('@'), at('$*')]], depth = 0, ans = -1;
  while (fr.length && ans < 0) {
    const nx: typeof fr = [];
    for (const [p, b] of fr) {
      const k = p + '|' + b; if (seen.has(k)) continue; seen.add(k);
      if (goal.every(g => b.includes(g))) { ans = depth; break; }
      for (const m of [1, -1, W, -W]) {
        const t = p + m; if (flat[t] === '#') continue;
        if (b.includes(t)) { const u = t + m; if (flat[u] === '#' || b.includes(u)) continue; nx.push([t, b.map(x => (x === t ? u : x)).sort((a, c) => a - c)]); }
        else nx.push([t, b]);
      }
    }
    fr = nx; depth++;
  }
  assert.ok(ans > 0, `kutu bulmacası ${n} çözülemiyor`); console.log(`  kutu bulmacası ${n + 1}: en kısa çözüm ${ans} adım`);
});
console.log(`✓ içerik: ${strings} metin × 3 dil, bütün bulmacalar çözülebilir`);
