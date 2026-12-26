import express from 'express';
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { randomInt } from 'node:crypto';
import { Server, type Socket } from 'socket.io';
import { Room } from './room.ts';
import { Seal } from './seal.ts';
import { Store } from './store.ts';

const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 6 }, () => ALPHA[randomInt(ALPHA.length)]).join('');

const MAX_ROOMS = 150;

export function startServer(port: number, dbFile: string, secret = process.env.SAVE_SECRET) {
  const seal = new Seal(secret);
  const app = express(), http = createServer(app), store = new Store(dbFile);
  const io = new Server(http, { maxHttpBufferSize: 80_000, pingInterval: 10_000, pingTimeout: 8_000 });
  const rooms = new Map<string, Room>();
  const dist = fileURLToPath(new URL('../../client/dist', import.meta.url));
  app.disable('x-powered-by');
  app.get('/health', (_q, r) => { r.json({ ok: true, rooms: rooms.size }); });
  if (existsSync(dist)) { app.use(express.static(dist)); app.get('*', (_q, r) => r.sendFile(dist + '/index.html')); }

  const emitter = (code: string) => (pid: string | null, ev: string, data: unknown) => { io.to(pid ? `${code}:${pid}` : code).emit(ev, data); };
  const saver = (code: string) => (d: unknown) => { store.save(code, d); if (seal.on) io.to(code).emit('backup', { code, blob: seal.close(d) }); };
  const getRoom = (code: string) => {
    const live = rooms.get(code); if (live) return live;
    const d = store.load(code); if (!d) return null;
    const r = Room.restore(d, emitter(code), saver(code)); rooms.set(code, r); return r;
  };

  io.on('connection', (sock: Socket) => {
    let room: Room | null = null, me = '', budget = 80, last = Date.now();
    const enter = (r: Room, d: any, ack: unknown) => {
      if (room) exit();
      const res = r.join(d?.name, d?.role, d?.token);
      if (res.ok) {
        // Aynı oyuncu ikinci sekmede açıldıysa eskisini kibarca kapat.
        for (const s of io.sockets.sockets.values()) if (s !== sock && s.data.pid === res.id && s.data.code === r.code) { s.data.replaced = true; s.disconnect(true); }
        room = r; me = res.id!; sock.data = { pid: me, code: r.code }; sock.join([r.code, `${r.code}:${me}`]); r.save(); // yedek lobide de oyuncuya ulaşsın
      }
      if (typeof ack === 'function') ack(res);
    };
    const exit = (quit = true) => { if (room && !sock.data.replaced) room.leave(me, quit); if (room) { sock.leave(room.code); sock.leave(`${room.code}:${me}`); } room = null; sock.data = {}; };

    let made = 0;
    sock.on('create', (d, ack) => {
      if (rooms.size >= MAX_ROOMS || ++made > 5) { if (typeof ack === 'function') ack({ ok: false, err: 'busy' }); return; }
      let code = newCode(); while (rooms.has(code) || store.load(code)) code = newCode();
      const r = new Room(code, emitter(code), saver(code)); rooms.set(code, r); enter(r, d, ack);
    });
    sock.on('join', (d, ack) => {
      const r = getRoom(String(d?.code ?? '').toUpperCase().slice(0, 8));
      if (r) enter(r, d, ack); else if (typeof ack === 'function') ack({ ok: false, err: 'noroom' });
    });
    sock.on('restore', (d, ack) => { // sunucu odayı unuttuysa oyuncunun mühürlü kopyasından geri aç
      const s = seal.open(d?.blob); let ok = false;
      if (s && !getRoom(s.code) && rooms.size < MAX_ROOMS) { try { rooms.set(s.code, Room.restore(s, emitter(s.code), saver(s.code))); ok = true; } catch { /* eski sürüm kaydı */ } }
      if (typeof ack === 'function') ack({ ok });
    });
    sock.on('peek', (d, ack) => { // katılmadan önce: oda var mı, hangi roller boş?
      const r = getRoom(String(d?.code ?? '').toUpperCase().slice(0, 8));
      if (typeof ack === 'function') ack(r ? { ok: true, free: r.freeRoles(), phase: r.phase } : { ok: false, err: 'noroom' });
    });
    sock.on('act', (type, d, ack) => {
      const now = Date.now(); budget = Math.min(80, budget + ((now - last) / 1000) * 50); last = now;
      if (!room || budget < 1 || typeof type !== 'string') { if (typeof ack === 'function') ack({ ok: false }); return; }
      budget--;
      const res = room.action(me, type, d); if (typeof ack === 'function') ack(res);
    });
    sock.on('leave', () => exit());
    sock.on('disconnect', () => exit(false));
  });

  let prev = Date.now();
  const timer = setInterval(() => {
    const now = Date.now(), dt = Math.min(0.2, (now - prev) / 1000); prev = now;
    for (const [code, r] of rooms) {
      if (r.online().length) r.tick(dt);
      else if (now - r.emptySince > 5 * 60_000) { r.save(); rooms.delete(code); }
    }
  }, 66);

  return new Promise<{ port: number; close: () => Promise<void> }>(res => http.listen(port, () => {
    const a = http.address(); res({
      port: typeof a === 'object' && a ? a.port : port,
      close: async () => { clearInterval(timer); for (const r of rooms.values()) r.save(); await io.close(); store.close(); },
    });
  }));
}
