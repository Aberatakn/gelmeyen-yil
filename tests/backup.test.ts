/** Diski silinen sunucuda oda, oyuncunun mühürlü yedeğinden geri açılır; bozuk yedek reddedilir. */
import assert from 'node:assert/strict';
const { startServer } = await import('../server/src/app.ts');
const { Bot, Crew, sleep } = await import('./bot.ts');
let srv = await startServer(0, ':memory:', 'deneme'); const crew = new Crew();
const a = new Bot(`http://localhost:${srv.port}`, 'A', crew), b = new Bot(`http://localhost:${srv.port}`, 'B', crew); let blob = '';
await a.connect('create'); a.sock.on('backup', x => (blob = x.blob)); await b.connect('join', { code: a.code }); await a.act('start'); await sleep(200);
const role = a.view.my.role; assert.ok(blob && !blob.includes(a.token)); a.sock.close(); b.sock.close(); await srv.close();
srv = await startServer(0, ':memory:', 'deneme'); const c = new Bot(`http://localhost:${srv.port}`, 'A', new Crew()); c.token = a.token;
assert.equal((await c.connect('join', { code: a.code })).err, 'noroom');
assert.equal((await c.sock.emitWithAck('restore', { blob: 'A' + blob.slice(1, -8) + 'AAAAAAA=' })).ok, false, 'oynanmış yedek reddedilir');
assert.ok((await c.sock.emitWithAck('restore', { blob })).ok); c.sock.close();
assert.ok((await c.connect('join', { code: a.code })).ok); await sleep(200); assert.equal(c.view.my.role, role); assert.equal(c.view.phase, 'play');
console.log(`✓ disk silindi, oda yedekten geldi (${Math.round(blob.length / 1024 * 10) / 10} KB)`); c.close(); await srv.close(); process.exit(0);
