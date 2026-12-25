/** Bulmaca kuralları. Hem sunucu hem istemci hem de testler buradan okur. */
import type { Rect } from './map.ts';

export const MAX_PLAYERS = 15;
export const MIN_PLAYERS = 2;
export const LAMP_SYMBOLS = ['sock', 'ginger', 'penguin', 'turkey', 'cane'] as const;
export const LAMPS = 5, DIALS = 3;

/* ---- Ekip hedefleri oyuncu sayısına göre ölçeklenir ---- */
export const goals = {
  gather: (n: number) => Math.max(2, Math.ceil(n * 0.6)),
  lamps: (_: number) => LAMPS,
  ornaments: (n: number) => 4 + 2 * n,
  cheer: (n: number) => Math.max(2, Math.ceil(n * 0.75)),
  strike: (n: number) => 4 + 2 * n,
  ropes: (_: number) => 3,
};
export const ropeCount = (n: number) => (n < 4 ? 2 : n < 8 ? 3 : 4);

/* ---- Büyük çam: 0 tepe · 1,2 orta · 3,4,5 alt ---- */
export const TREE_ITEMS = ['turkey', 'ginger', 'star', 'penguin', 'bell', 'sock'] as const;
const row = (i: number) => (i === 0 ? 0 : i < 3 ? 1 : 2);
type Slots = (string | null)[];
export const TREE_RULES: ((s: Slots) => boolean)[] = [
  s => row(s.indexOf('penguin')) === 2,
  s => s[0] === 'turkey',
  s => row(s.indexOf('ginger')) !== row(s.indexOf('penguin')),
  s => { const p = s.indexOf('penguin'), b = s.indexOf('bell'); return b === p + 1 && row(b) === row(p); },
  s => { const p = s.indexOf('penguin'), k = s.indexOf('sock'); return !(Math.abs(p - k) === 1 && row(p) === row(k)); },
  s => { const g = s.indexOf('ginger'), t = s.indexOf('star'); return t === g + 1 && row(t) === row(g); },
];
export const treeFull = (s: Slots) => s.every(Boolean);
export const treeBroken = (s: Slots) => TREE_RULES.map((r, i) => (r(s) ? -1 : i)).filter(i => i >= 0);

/* ---- Solo: hediye itme (Sokoban) ---- # duvar, . boş, $ kutu, o hedef, @ Ada, * hedefte kutu */
export const SOKOBAN: string[][] = [
  ['#######', '#..#..#', '#.$..o#', '#.@#..#', '#.$..o#', '#..#..#', '#######'],
  ['########', '#..#...#', '#.$.$..#', '#.#..#.#', '#.@.$#.#', '#ooo...#', '########'],
  ['#########', '#.......#', '#.$...$.#', '#..#o#..#', '#..o@o..#', '#..#o#..#', '#.$...$.#', '#.......#', '#########'],
];

/* ---- Solo: dişli zinciri ---- Dişlerin toplam yarıçapı boşluğu tam doldurmalı ve son dişli doğru yöne dönmeli. */
export const GEARS = {
  levels: [
    { span: 5, slots: 2, stock: [1, 2, 3, 4], cw: true },
    { span: 8, slots: 3, stock: [1, 2, 2, 4, 5], cw: false },
    { span: 11, slots: 4, stock: [1, 1, 2, 3, 4, 5], cw: true },
  ],
};
/** Motor saat yönünde döner; her temas yönü çevirir. Boş bırakılan yuva zinciri koparmaz, atlanır. */
export function gearsOk(level: number, picked: number[]): 'ok' | 'short' | 'long' | 'reverse' {
  const L = GEARS.levels[level], sum = picked.reduce((a, b) => a + b, 0);
  if (sum < L.span) return 'short';
  if (sum > L.span) return 'long';
  return (picked.length % 2 === 0) === L.cw ? 'ok' : 'reverse';
}

/* ---- Solo: yankı mahzeni ---- */
export interface EchoLevel { start: { x: number; y: number }; plates: { x: number; y: number; door: number }[]; doors: Rect[]; goalX: number }
export const ECHO_SECONDS = 20;
export const ECHO: EchoLevel[] = [
  { start: { x: 90, y: 300 }, plates: [{ x: 200, y: 170, door: 0 }], doors: [{ x: 340, y: 220, w: 28, h: 80 }], goalX: 400 },
  { start: { x: 430, y: 340 }, plates: [{ x: 430, y: 160, door: 1 }, { x: 510, y: 360, door: 2 }],
    doors: [{ x: 340, y: 220, w: 28, h: 80 }, { x: 560, y: 220, w: 28, h: 80 }, { x: 690, y: 220, w: 28, h: 80 }], goalX: 740 },
];
export const PLATE_R = 26;

/** Solo: olay sıralama (doğru sıra 0..5) ve gözlem soruları (doğru şık). */
export const EVENTS = 6;
export const DEDUCE = [{ options: 4, answer: 2 }, { options: 4, answer: 0 }, { options: 4, answer: 3 }];
