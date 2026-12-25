import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import { startServer } from './app.ts';

// Geliştirmede istemci hep 3047'ye bağlanır; dışarıdan gelen PORT yalnızca yayın sunucusunda geçerli.
const port = process.argv.includes('--dev') ? 3047 : Number(process.env.PORT ?? 3047);
const db = process.env.DB_FILE ?? fileURLToPath(new URL('../../data/odalar.db', import.meta.url));
const srv = await startServer(port, db);
console.log(`\n  23:47 — Gelmeyen Yıl\n  Bu bilgisayar:  http://localhost:${srv.port}`);
for (const list of Object.values(networkInterfaces())) for (const n of list ?? []) if (n.family === 'IPv4' && !n.internal) console.log(`  Aynı Wi-Fi:     http://${n.address}:${srv.port}`);
console.log('');
for (const sig of ['SIGINT', 'SIGTERM'] as const) process.on(sig, async () => { await srv.close(); process.exit(0); });
