/** Uçtan uca ekip testi: gerçek sunucu + gerçek bağlantılar. 2 ve 15 kişilik odalar aynı anda baştan sona oynanır. */
import assert from 'node:assert/strict';
process.env.VOTE_MS = '4000'; process.env.HOLD_MS = '1500';
const { startServer } = await import('../server/src/app.ts');
const { Bot, Crew, sleep } = await import('./bot.ts');
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'gelmeyen-')), db = join(dir, 't.db');
let srv = await startServer(0, db); const url = `http://localhost:${srv.port}`;
const guard = setTimeout(() => { console.error('✗ zaman aşımı'); process.exit(1); }, 100_000);
const log = (m: string) => console.log('✓ ' + m);

async function fill(n: number, label: string) {
  const crew = new Crew(), bots = Array.from({ length: n }, (_, i) => new Bot(url, `${label}${i + 1}`, crew));
  await bots[0].connect('create'); for (const b of bots.slice(1)) assert.ok((await b.connect('join', { code: bots[0].code })).ok);
  await sleep(150); assert.equal(new Set(bots[0].view.players.map(p => p.role)).size, n, 'roller benzersiz'); return { crew, bots };
}

async function two() {
  const crew = new Crew(), a = new Bot(url, 'Ayşe', crew); await a.connect('create', { role: 'baker' });
  assert.equal((await a.act('start')).ok, false, 'tek kişi başlatamaz');
  const b = new Bot(url, 'Bob', crew);
  assert.equal((await b.connect('join', { code: a.code, role: 'baker' })).err, 'taken'); b.sock.close();
  { // Telefon: kurucu davet göndermek için uygulama değiştirir, bağlantısı kopar, bu arada arkadaşı girer
    const crew = new Crew(), h = new Bot(url, 'Telefonlu', crew), f = new Bot(url, 'Arkadaş', crew); await h.connect('create', { role: 'baker' }); h.sock.disconnect(); await sleep(150);
    await f.connect('join', { code: h.code }); await sleep(200); assert.equal(f.view.host, h.id, 'kuruculuk tutulmalı'); assert.equal((await f.act('start')).ok, false);
    const back = new Bot(url, 'Telefonlu', crew); assert.equal((await back.connect('join', { code: h.code, token: h.token })).id, h.id); await sleep(200); assert.equal(back.view.host, h.id); assert.equal(back.view.my.role, 'baker'); back.sock.emit('leave'); await sleep(200); assert.equal(f.view.host, f.id, 'kendisi çıkarsa devredilir'); back.close(); f.close(); log('lobide kopan kurucu yerini ve ev sahipliğini korudu');
  }
  assert.ok((await b.connect('join', { code: a.code, role: 'postie' })).ok);
  assert.equal((await b.act('start')).ok, false, 'yalnızca kurucu başlatır');
  const t = Date.now(); assert.ok((await a.act('start')).ok);
  // hile denemeleri
  await sleep(200); assert.equal((await a.act('move', { x: 1700, y: 600 })).ok, false, 'ışınlanma reddedilir');
  assert.equal((await a.act('interact', { id: 'lamp2' })).ok, false, 'uzaktan etkileşim reddedilir');
  assert.equal((await a.act('stepDone')).ok, false); assert.equal((await a.act('vote', { o: 0 })).ok, false);
  await Promise.all([a.play(), b.play()]);
  assert.equal(a.view.phase, 'end'); assert.ok(a.view.awards!.length === 2 && a.view.flags.first && a.view.flags.union);
  log(`2 kişi bölümü bitirdi (${Math.round((Date.now() - t) / 1000)} sn, bot hızında)`); return { a, b };
}

async function fifteen() {
  const { crew, bots } = await fill(12, 'B'); assert.ok((await bots[0].act('start')).ok);
  const t = Date.now(), runs = bots.map(b => b.play());
  while (bots[0].view.stage !== 'ornaments') await sleep(50);
  // Sonradan katılım: oyun sürerken 3 kişi daha
  const late = [1, 2, 3].map(i => new Bot(url, 'Geç' + i, crew)); const before = bots[0].view.goal.max;
  for (const l of late) assert.ok((await l.connect('join', { code: bots[0].code })).ok);
  await sleep(200);
  for (const l of late) assert.ok(l.view.my.task && l.view.stage === 'ornaments', 'geç gelene görev atanır');
  assert.equal(new Set(late[0].view.players.map(p => p.role)).size, 15); assert.equal(late[0].view.goal.max, before + 6, 'hedef ölçeklenir');
  assert.equal((await new Bot(url, 'On altıncı', new Crew()).connect('join', { code: bots[0].code })).err, 'full');
  log('oyun sürerken 3 kişi katıldı, 16. kişi reddedildi'); runs.push(...late.map(l => l.play()));
  // Kurucu düşer: kuruculuk devredilir, oyun sürer
  while (!['tree', 'cheer'].includes(late[0].view.stage)) await sleep(50);
  bots[0].close(); await sleep(300); assert.notEqual(late[0].view.host, bots[0].id); log('kurucu koptu, kuruculuk devredildi');
  await Promise.all(runs.slice(1)); assert.equal(late[0].view.phase, 'end'); assert.equal(late[0].stuckMen, 0, 'kardan adam duvara giremez');
  log(`15 kişilik oda bölümü bitirdi (${Math.round((Date.now() - t) / 1000)} sn)`);
  [...bots.slice(1), ...late].forEach(b => b.close());
}

async function resume() {
  const { bots: [a, b] } = await fill(2, 'K'); await a.act('start'); const r = [a.play('ornaments'), b.play('ornaments')]; await Promise.all(r);
  const flag = a.view.flags.first, role = a.view.my.role; a.sock.close(); b.sock.close(); await sleep(200);
  return async () => { // sunucu yeniden başladıktan sonra
    const url2 = `http://localhost:${srv.port}`, c = new Crew(), a2 = new Bot(url2, 'K1', c), b2 = new Bot(url2, 'Yeni', c); a2.token = a.token;
    assert.ok((await a2.connect('join', { code: a.code })).ok); assert.ok((await b2.connect('join', { code: a.code })).ok); await sleep(200);
    assert.equal(a2.view.stage, 'ornaments'); assert.equal(a2.view.flags.first, flag); assert.equal(a2.view.my.role, role);
    log('sunucu kapanıp açıldı: oda, karar ve rol geri geldi'); a2.close(); b2.close();
  };
}

const [{ a, b }, , later] = await Promise.all([two(), fifteen(), resume()]);
a.close(); b.close(); await sleep(100); await srv.close(); srv = await startServer(0, db); await later();
await srv.close(); clearTimeout(guard); rmSync(dir, { recursive: true }); process.exit(0);
