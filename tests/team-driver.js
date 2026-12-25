/** Geliştirme aracı: tarayıcıdaki oyuncuyu gerçek arayüzle yürütür (ekip modu). */
import { path } from './bot.ts';
const sleep = ms => new Promise(r => setTimeout(r, ms));
export async function go(w, id, near = 24) {
  const p = w.where(id);
  if (!p) throw new Error('hedef yok: ' + id);
  const start = performance.now();
  for (const c of path(w.me.x, w.me.y, p.x, p.y)) {
    while (Math.hypot(w.me.x - c.x, w.me.y - c.y) > 9) {
      if (performance.now() - start > 30000) throw new Error('yol bitmedi: ' + id);
      if (w.near === id && Math.hypot(w.me.x - p.x, w.me.y - p.y) < near) break;
      const l = Math.hypot(c.x - w.me.x, c.y - w.me.y);
      w.stick = { x: (c.x - w.me.x) / l, y: (c.y - w.me.y) / l };
      await sleep(16);
    }
  }
  w.stick = { x: 0, y: 0 };
  await sleep(120);
  return w.near;
}
