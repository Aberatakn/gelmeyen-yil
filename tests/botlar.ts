/** Açık bir odaya bot sokar: npm run botlar -- KOD [kişi=3] [adres=http://localhost:3047] [durulacak aşama=end] */
import { Bot, Crew } from './bot.ts';
const [code, n = '3', url = 'http://localhost:3047', until = 'end'] = process.argv.slice(2);
if (!code) { console.error('Kullanım: npm run botlar -- KOD [kişi] [adres]'); process.exit(1); }
const crew = new Crew(); crew.guess = true;
const names = ['Zeynep', 'Mateo', 'Olivia', 'Kerem', 'Lucía', 'Jack', 'Elif', 'Diego', 'Emma', 'Deniz', 'Sofía', 'Harry', 'Ece', 'Pablo'];
const bots = Array.from({ length: Math.min(14, Number(n)) }, (_, i) => new Bot(url, names[i], crew));
for (const b of bots) { const a = await b.connect('join', { code }); console.log(b.name, a.ok ? 'girdi' : a.err); }
await Promise.all(bots.map(b => b.play(until)));
if (until !== 'end') { console.log(until + ' aşamasında bekleniyor (Ctrl+C ile çık)'); await new Promise(() => setInterval(() => {}, 1000)); }
console.log('bölüm bitti'); bots.forEach(b => b.close()); process.exit(0);
