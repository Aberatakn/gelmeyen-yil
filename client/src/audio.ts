/** Ses: tamamı Web Audio ile sentezlenir. Ezgiler geleneksel/telifsiz, düzenleme oyuna özel. */
type Song = { bpm: number; lead: string; chords: string[] };
// nota: ad+oktav:süre(vuruş), r = es
const SONGS: Record<string, Song> = {
  /* We Wish You a Merry Christmas (geleneksel), 3/4 */
  town: { bpm: 132, lead: 'D4:1 G4:1 G4:.5 A4:.5 G4:.5 F#4:.5 E4:1 E4:1 E4:1 A4:1 A4:.5 B4:.5 A4:.5 G4:.5 F#4:1 D4:1 D4:1 B4:1 B4:.5 C5:.5 B4:.5 A4:.5 G4:1 E4:1 D4:.5 D4:.5 E4:1 A4:1 F#4:1 G4:2 D4:1 G4:1 G4:1 G4:1 F#4:2 F#4:1 G4:1 F#4:1 E4:1 D4:2 A4:1 B4:1 A4:1 G4:1 D5:1 D4:1 D4:.5 D4:.5 E4:1 A4:1 F#4:1 G4:3 r:2', chords: ['G', 'C', 'A', 'D', 'B', 'Em', 'C', 'G', 'G', 'D', 'A', 'D', 'G', 'D', 'C', 'G'] },
  /* Deck the Halls (geleneksel Galler ezgisi) */
  strike: { bpm: 168, lead: 'C5:1.5 Bb4:.5 A4:1 G4:1 F4:1 G4:1 A4:1 F4:1 G4:.5 A4:.5 Bb4:.5 G4:.5 A4:1.5 G4:.5 F4:1 E4:1 F4:2 C5:1.5 Bb4:.5 A4:1 G4:1 F4:1 G4:1 A4:1 F4:1 G4:.5 A4:.5 Bb4:.5 G4:.5 A4:1.5 G4:.5 F4:1 E4:1 F4:2 G4:1.5 A4:.5 Bb4:1 G4:1 A4:1.5 Bb4:.5 C5:1 G4:1 A4:.5 B4:.5 C5:1 D5:.5 E5:.5 F5:1 E5:1 D5:1 C5:2', chords: ['F', 'F', 'C', 'F', 'F', 'F', 'C', 'F', 'C', 'F', 'G', 'C'] },
  /* Özgün: donmuş kasabanın müzik kutusu */
  frozen: { bpm: 66, lead: 'E5:1 r:1 B4:.5 C5:.5 r:1 A4:2 r:1 E5:1 D5:.5 C5:.5 r:1 B4:2 r:2 A4:1 C5:1 r:.5 E5:.5 G5:2 r:1 F5:1 E5:1 r:1 B4:3 r:2', chords: ['Am', 'F', 'C', 'E', 'Am', 'F', 'Dm', 'E'] },
  /* Özgün: açılış */
  menu: { bpm: 84, lead: 'G4:1 C5:1 E5:1.5 D5:.5 C5:1 A4:1 r:1 G4:1 C5:1 E5:1 G5:1.5 F5:.5 E5:2 r:1 E5:1 F5:1 E5:1 D5:1.5 C5:.5 A4:2 G4:1 A4:.5 C5:.5 E5:1 D5:1 C5:3 r:2', chords: ['C', 'Am', 'F', 'G', 'C', 'Em', 'F', 'G', 'C'] },
};
const SEMI: Record<string, number> = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, Ab: 8, A: 9, Bb: 10, B: 11 };
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
const midi = (n: string) => SEMI[n.slice(0, -1)] + 12 * (Number(n.slice(-1)) + 1);

class Audio {
  private c: AudioContext | null = null; private mus!: GainNode; private fx!: GainNode; private rev!: ConvolverNode; private noise!: AudioBuffer; private song = ''; private want = 'menu'; private pos = 0; private bar = 0; private tNext = 0; private tBar = 0; private timer = 0;
  music = localStorage.getItem('gy.music') !== '0'; sfx = localStorage.getItem('gy.sfx') !== '0';
  unlock() {
    if (this.c) { if (this.c.state !== 'running') void this.c.resume().catch(() => {}); return; } const c = (this.c = new AudioContext()), comp = c.createDynamicsCompressor(); comp.connect(c.destination); this.mus = c.createGain(); this.fx = c.createGain(); this.rev = c.createConvolver();
    const n = c.sampleRate * 2.2, ir = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; } this.rev.buffer = ir; const wet = c.createGain(); wet.gain.value = 0.32; this.rev.connect(wet).connect(comp); this.mus.connect(comp); this.mus.connect(this.rev); this.fx.connect(comp); const fr = c.createGain(); fr.gain.value = 0.35; this.fx.connect(fr).connect(this.rev);
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.apply(); this.timer = window.setInterval(() => this.schedule(), 90); document.addEventListener('visibilitychange', () => { if (document.hidden) void c.suspend(); else void c.resume().catch(() => {}); });
  }
  private apply() { if (!this.c) return; this.mus.gain.setTargetAtTime(this.music ? 0.3 : 0, this.c.currentTime, 0.1); this.fx.gain.value = this.sfx ? 0.75 : 0; }
  setMusic(v: boolean) { this.music = v; localStorage.setItem('gy.music', v ? '1' : '0'); this.apply(); }
  setSfx(v: boolean) { this.sfx = v; localStorage.setItem('gy.sfx', v ? '1' : '0'); this.apply(); }
  play(s: string) { this.want = s; }
  private schedule() {
    const c = this.c!; if (c.state !== 'running') return; const now = c.currentTime; if (this.song !== this.want) { this.song = this.want; this.pos = this.bar = 0; this.tNext = this.tBar = now + 0.35; } if (this.tNext < now - 1) this.tNext = this.tBar = now + 0.1;
    const s = SONGS[this.song], beat = 60 / s.bpm, notes = s.lead.split(' '); while (this.tNext < now + 0.35) { const [n, d] = notes[this.pos].split(':'), len = Number(d) * beat; if (n !== 'r') this.box(hz(midi(n) + 12), this.tNext, 0.2, this.song === 'frozen' ? 2.4 : 1.1); this.tNext += len; if (++this.pos >= notes.length) { this.pos = 0; this.bar = 0; this.tNext += beat * 2; this.tBar = this.tNext; } }
    const per = this.song === 'town' ? 3 : 4; while (this.tBar < now + 0.35 && this.bar < 99) { const ch = s.chords[this.bar % s.chords.length], minor = ch.endsWith('m'), root = SEMI[minor ? ch.slice(0, -1) : ch] + 48, tri = [root, root + (minor ? 3 : 4), root + 7]; this.pad(tri, this.tBar, per * beat); if (this.song !== 'frozen') { this.pluck(hz(root - 12), this.tBar, 0.34); for (let i = 1; i < per; i++) { tri.slice(1).forEach(m => this.pluck(hz(m + 12), this.tBar + i * beat, 0.07)); this.jingle(this.tBar + i * beat, 0.035); } } this.tBar += per * beat; this.bar++; }
  }
  private env(g: GainNode, t: number, v: number, a: number, d: number) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  private osc(type: OscillatorType, f: number, t: number, v: number, a: number, d: number, out: AudioNode, f2?: number) { const c = this.c!, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + d); this.env(g, t, v, a, d); o.connect(g).connect(out); o.start(t); o.stop(t + a + d + 0.05); }
  private box(f: number, t: number, v: number, d: number, out: AudioNode = this.mus) { this.osc('sine', f, t, v, 0.004, d, out); this.osc('sine', f * 3.01, t, v * 0.22, 0.002, d * 0.4, out); this.osc('sine', f * 5.4, t, v * 0.08, 0.002, d * 0.16, out); }
  private pluck(f: number, t: number, v: number) { this.osc('triangle', f, t, v, 0.006, 0.5, this.mus); }
  private pad(ms: number[], t: number, len: number) { for (const m of ms) { const c = this.c!, o = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = Math.random() * 10 - 5; l.type = 'lowpass'; l.frequency.value = 620; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.045, t + len * 0.35); g.gain.linearRampToValueAtTime(0, t + len * 1.08); o.connect(l).connect(g).connect(this.mus); o.start(t); o.stop(t + len * 1.1); } }
  private jingle(t: number, v: number) { this.nz(t, v, 0.09, 'highpass', 7000, this.mus); }
  private nz(t: number, v: number, d: number, type: BiquadFilterType, f: number, out: AudioNode = this.fx, f2?: number) { const c = this.c!, s = c.createBufferSource(), g = c.createGain(), b = c.createBiquadFilter(); s.buffer = this.noise; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); this.env(g, t, v, 0.004, d); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * 0.8); s.stop(t + d + 0.05); }
  /** Konuşma mırıltısı: her karakterin kendi perdesi var. Kaz hariç; kaz kazdır. */
  blip(who: string) { if (!this.c || !this.sfx) return; const t = this.c.currentTime, base: Record<string, number> = { tobias: 150, rosa: 300, mirko: 125, doctor: 260, rudi: 95, frigo: 175, ada: 350, cuckoo: 720, december: 110, voice: 200, narrator: 0 }; if (who === 'gertrude') { this.osc('sawtooth', 330 + Math.random() * 60, t, 0.13, 0.01, 0.11, this.fx, 210); return; } const b = base[who]; if (b) this.osc(who === 'cuckoo' ? 'sine' : 'triangle', b * (0.86 + Math.random() * 0.36), t, 0.15, 0.006, 0.055, this.fx); }
  tone(i: number) { if (this.c) this.box(hz([72, 76, 79, 84, 88][i % 5]), this.c.currentTime, 0.4, 0.7, this.fx); }
  fxPlay(k: string) {
    if (!this.c || !this.sfx) return; const t = this.c.currentTime, o = this.fx, b = (m: number, d: number, v = 0.3, l = 0.5) => this.box(hz(m), t + d, v, l, o);
    switch (k) {
      case 'click': b(84, 0, 0.13, 0.12); break; case 'pick': b(79, 0); b(86, 0.07); break; case 'good': [72, 76, 79, 84].forEach((m, i) => b(m, i * 0.08, 0.32, 0.8)); break; case 'bad': this.osc('triangle', 220, t, 0.3, 0.01, 0.2, o, 160); this.osc('triangle', 165, t + 0.19, 0.3, 0.01, 0.35, o, 98); break;
      case 'step': this.nz(t, 0.05 + Math.random() * 0.03, 0.075, 'bandpass', 1500 + Math.random() * 900); break; case 'throw': this.nz(t, 0.16, 0.2, 'bandpass', 700, o, 2600); break; case 'splat': this.nz(t, 0.42, 0.13, 'lowpass', 1500, o, 300); break;
      case 'lamp': this.nz(t, 0.22, 0.35, 'lowpass', 500, o, 3200); [67, 74, 79, 86].forEach((m, i) => b(m, 0.1 + i * 0.09, 0.3, 1)); break; case 'zap': for (let i = 0; i < 6; i++) this.osc('square', 90 + Math.random() * 900, t + i * 0.045, 0.09, 0.002, 0.04, o); break;
      case 'dong': for (const [m, v] of [[1, 0.6], [2.01, 0.3], [2.76, 0.24], [5.4, 0.1]]) this.osc('sine', 98 * m, t, v, 0.006, 4.2 / m, o); break; case 'rope': this.nz(t, 0.14, 0.24, 'bandpass', 420, o, 900); break; case 'snowman': this.nz(t, 0.45, 0.35, 'lowpass', 900, o, 180); this.osc('sine', 520, t, 0.25, 0.01, 0.5, o, 120); break;
      case 'drop': this.osc('sine', 1300, t, 0.22, 0.01, 0.5, o, 180); this.nz(t + 0.5, 0.35, 0.15, 'lowpass', 900); break; case 'honk': this.osc('sawtooth', 340, t, 0.2, 0.02, 0.22, o, 230); break; case 'cuckoo': this.osc('sine', 784, t, 0.3, 0.02, 0.22, o); this.osc('sine', 622, t + 0.3, 0.3, 0.02, 0.32, o); break;
      case 'time': this.osc('sine', 90, t, 0.4, 0.3, 1.3, o, 900); this.nz(t, 0.22, 1.5, 'bandpass', 300, o, 5200); b(96, 1.35, 0.4, 1.6); break; case 'win': [72, 76, 79, 84, 79, 84, 88].forEach((m, i) => b(m, i * 0.11, 0.34, 0.9)); break; case 'tick': this.nz(t, 0.18, 0.025, 'bandpass', 2600); break; case 'door': this.nz(t, 0.25, 0.4, 'lowpass', 300, o, 110); break; case 'ability': [79, 83, 86, 91].forEach((m, i) => b(m, i * 0.045, 0.22, 0.5)); break;
    }
  }
}
export const audio = new Audio();
