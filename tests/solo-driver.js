/** Geliştirme aracı: solo bölümü tarayıcı içinde gerçek arayüzle oynar. Her step(world) çağrısı bir aşama ilerler. */
const sleep = ms => new Promise(r => setTimeout(r, ms));
const one = q => document.querySelector(q);
const all = q => [...document.querySelectorAll(q)];
const save = () => JSON.parse(localStorage.getItem('gy.solo.v1'));
export const stage = () => save().stage;

async function until(test, ms, what) {
  const start = performance.now();
  while (!test()) {
    if (performance.now() - start > ms) throw new Error('zaman aşımı: ' + what);
    await sleep(40);
  }
  return test();
}
function key(code) {
  dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true }));
  dispatchEvent(new KeyboardEvent('keyup', { code, key: code }));
}
export async function talkThrough() {
  await sleep(120);
  while (one('.talk') && !one('.talk .opts')) {
    const skip = one('.talk .skip');
    (skip && !skip.hidden ? skip : one('.talk .next')).click();
    await sleep(60);
  }
}
const inWall = (w, x, y) => w.zone.solids.some(s => x + 11 > s.x && x - 11 < s.x + s.w && y + 7 > s.y && y - 7 < s.y + s.h);

/** Hedefin çevresinde gerçekten durulabilen ve etkileşim veren bir nokta bulur. */
async function use(w, id) {
  await until(() => !w.locked && w.where(id), 9000, 'hedef ' + id);
  const p = w.where(id);
  let ok = false;
  for (let r = 0; r < 60 && !ok; r += 4) {
    for (let a = 0; a < 6.28 && !ok; a += 0.3) {
      const x = p.x + Math.cos(a) * r;
      const y = p.y + Math.sin(a) * r;
      if (inWall(w, x, y)) continue;
      w.warp(x, y);
      w.findNear();
      ok = w.near === id;
    }
  }
  if (!ok) throw new Error('etkileşim yok: ' + id);
  await sleep(60);
  w.use();
  await sleep(80);
}
async function visit(w, id) { await use(w, id); await talkThrough(); }
async function click(q, i = 0) { (await until(() => all(q)[i], 5000, q)).click(); await sleep(50); }

function solveBoxes() {
  const board = one('.soko');
  const W = Number(board.style.getPropertyValue('--w'));
  const cells = all('.soko .cell');
  const wall = cells.map(c => c.classList.contains('wall'));
  const goal = cells.flatMap((c, i) => (c.classList.contains('goal') ? [i] : []));
  const at = e => Number(e.style.getPropertyValue('--x')) + W * Number(e.style.getPropertyValue('--y'));
  const order = (a, b) => a - b;
  let front = [[at(one('.ada')), all('.soko .box').map(at).sort(order), []]];
  const seen = new Set();
  const moves = [[1, 'ArrowRight'], [-1, 'ArrowLeft'], [W, 'ArrowDown'], [-W, 'ArrowUp']];
  while (front.length) {
    const next = [];
    for (const [pos, boxes, path] of front) {
      const id = pos + '|' + boxes;
      if (seen.has(id)) continue;
      seen.add(id);
      if (goal.every(g => boxes.includes(g))) return path;
      for (const [d, name] of moves) {
        const to = pos + d;
        if (wall[to]) continue;
        if (!boxes.includes(to)) { next.push([to, boxes, [...path, name]]); continue; }
        if (wall[to + d] || boxes.includes(to + d)) continue;
        next.push([to, boxes.map(b => (b === to ? to + d : b)).sort(order), [...path, name]]);
      }
    }
    front = next;
  }
  throw new Error('kutu çözümü yok');
}
async function memory() {
  await until(() => one('.mem'), 4000, 'hafıza');
  const text = () => one('.mini-card .state')?.textContent ?? '';
  const watching = () => /İzle|Watch|Mira/.test(text());
  for (let round = 0; round < 3; round++) {
    const seq = [];
    let prev = -1;
    await until(watching, 5000, 'izle');
    while (watching()) {
      const n = all('.mem-b').findIndex(b => b.classList.contains('lit'));
      if (n >= 0 && prev < 0) seq.push(n);
      prev = n;
      await sleep(15);
    }
    await sleep(380);
    for (const n of seq) { all('.mem-b')[n].click(); await sleep(40); }
    await sleep(450);
  }
  await until(() => !one('.mini-card'), 4000, 'hafıza sonu');
}
async function walk(w, x, y) {
  const start = performance.now();
  while (!w.locked && Math.hypot(w.me.x - x, w.me.y - y) > 9) {
    if (performance.now() - start > 9000) throw new Error('yürüyemedi ' + [x, y, w.me.x, w.me.y].map(Math.round));
    const l = Math.hypot(x - w.me.x, y - w.me.y);
    w.stick = { x: (x - w.me.x) / l, y: (y - w.me.y) / l };
    await sleep(16);
  }
  w.stick = { x: 0, y: 0 };
}
const closed = (w, x) => w.extraSolids.some(d => d.x === x);

const play = {
  async wake(w) { for (const i of ['t_bed', 't_note', 't_window']) await visit(w, i); },
  async gears(w) {
    await use(w, 't_door');
    for (const level of [[2, 3], [2, 2, 4], [1, 2, 3, 5]]) {
      for (const v of level) { all('.gear-b').find(e => e.textContent.trim() === String(v) && !e.classList.contains('used')).click(); await sleep(30); }
      await click('.card .big');
      await sleep(1450);
    }
  },
  async square(w) { for (const i of ['tobias', 'rosa', 'doctor', 'gertrude', 'rudi', 'frigo']) await visit(w, i); },
  async deduce(w) { await use(w, 'tobias'); for (const a of [2, 0, 3]) await click('.card .opt', a); },
  async soko(w) {
    await use(w, 'gertrude');
    for (let i = 0; i < 3; i++) { for (const c of solveBoxes()) { key(c); await sleep(8); } await sleep(850); }
  },
  async choice(w) { await use(w, 'tobias'); await click('.talk .opt'); },
  async workshop(w, events) {
    if (w.zone.id === 'town') await visit(w, 'workshop');
    if (!save().sub) {
      await use(w, 'w_crack');
      for (let i = 0; i < 6; i++) {
        const from = all('.order li').findIndex(li => li.textContent.includes(events[i]));
        if (from !== i) { await click('.order .btn', i); await click('.order .btn', from); }
      }
      await click('.card .big');
      await talkThrough();
    }
    await use(w, 'w_hatch');
  },
  async echo(w) {
    if (save().sub === 0) {
      key('KeyR'); await walk(w, 200, 170); await sleep(300); key('KeyR');
      await until(() => !closed(w, 340), 9000, 'kapı 1');
      await walk(w, 300, 260); await walk(w, 420, 262); await talkThrough();
    }
    if (save().sub === 1) {
      key('KeyR'); await walk(w, 430, 160); await sleep(3200); await walk(w, 510, 360); await sleep(200); key('KeyR');
      await walk(w, 530, 262); await until(() => !closed(w, 560), 9000, 'kapı 2'); await walk(w, 635, 262);
      await until(() => !closed(w, 690), 12000, 'kapı 3'); await walk(w, 760, 262);
    }
    await until(() => save().sub === 2, 3000, 'mahzen sonu');
    await use(w, 'c_watch');
  },
  async music(w) {
    for (const i of ['stage', 'museum', 'well']) if (!save().seen.includes(i)) { await use(w, i); await memory(); await sleep(150); await talkThrough(); }
  },
  async prints(w) {
    while (save().sub < 4) { await use(w, 'print' + save().sub); await talkThrough(); }
    await use(w, 'pond'); await talkThrough(); await click('.talk .opt'); await talkThrough();
  },
};
export async function step(w, events) {
  await talkThrough();
  const s = stage();
  if (play[s]) await play[s](w, events);
  await talkThrough();
  await sleep(200);
  return s + ' > ' + stage();
}
