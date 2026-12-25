/** Dünya haritaları. İstemci çizer, sunucu mesafe ve sınır denetiminde aynı veriyi kullanır. */
export interface Rect { x: number; y: number; w: number; h: number }
export interface Poi { id: string; x: number; y: number; r: number }
export interface Building { id: string; x: number; y: number; w: number; h: number; wall: string; roof: string; style: string }
export interface Zone {
  id: string; w: number; h: number; solids: Rect[]; pois: Poi[];
  buildings: Building[]; trees: { x: number; y: number; s: number }[];
  spawn: { x: number; y: number };
}

export const PLAYER_R = 11;

const B = (id: string, x: number, y: number, w: number, h: number, wall: string, roof: string, style: string): Building =>
  ({ id, x, y, w, h, wall, roof, style });

const buildings: Building[] = [
  B('archive', 330, 370, 210, 190, '#6d5a78', '#3f3357', 'gable'),
  B('workshop', 640, 380, 190, 175, '#8a5a3c', '#4a2f2a', 'gable'),
  B('tower', 960, 400, 168, 370, '#7d8794', '#2f4858', 'tower'),
  B('townhall', 1290, 380, 260, 220, '#b98a5a', '#7a2f35', 'columns'),
  B('observatory', 1650, 370, 176, 210, '#5d7488', '#2b3d5c', 'dome'),
  B('bakery', 440, 690, 230, 180, '#d99a63', '#a8383b', 'awning'),
  B('infirmary', 1490, 690, 220, 180, '#c9d3d1', '#3d7a78', 'gable'),
  B('post', 270, 1010, 210, 175, '#c46a3f', '#5b3a2b', 'gable'),
  B('museum', 1650, 1020, 230, 200, '#8b4a62', '#4a2745', 'columns'),
  B('station', 1400, 1290, 270, 160, '#7c6a4d', '#33473f', 'awning'),
];

export const BUILDING_DEPTH = 120;

const townPois: Poi[] = [
  ...buildings.map(b => ({ id: b.id, x: b.x, y: b.y + 16, r: 46 })),
  { id: 'tree', x: 960, y: 760, r: 74 },
  { id: 'stage', x: 960, y: 1075, r: 74 },
  { id: 'pond', x: 480, y: 1230, r: 80 },
  { id: 'well', x: 700, y: 980, r: 52 },
  { id: 'sled', x: 1760, y: 590, r: 54 },
  { id: 'kiln', x: 790, y: 430, r: 50 },
  { id: 'mailbox', x: 410, y: 1040, r: 42 },
  { id: 'telescope', x: 1780, y: 420, r: 50 },
  { id: 'tobias', x: 1080, y: 800, r: 54 },
  { id: 'rosa', x: 560, y: 735, r: 54 },
  { id: 'mirko', x: 560, y: 425, r: 54 },
  { id: 'doctor', x: 1375, y: 735, r: 54 },
  { id: 'gertrude', x: 175, y: 1050, r: 54 },
  { id: 'rudi', x: 1150, y: 1080, r: 54 },
  { id: 'frigo', x: 1130, y: 1290, r: 54 },
  { id: 'lamp0', x: 690, y: 700, r: 46 },
  { id: 'lamp1', x: 1240, y: 690, r: 46 },
  { id: 'lamp2', x: 500, y: 960, r: 46 },
  { id: 'lamp3', x: 1420, y: 940, r: 46 },
  { id: 'lamp4', x: 960, y: 540, r: 46 },
  { id: 'rope0', x: 860, y: 430, r: 36 },
  { id: 'rope1', x: 1060, y: 430, r: 36 },
  { id: 'rope2', x: 815, y: 500, r: 36 },
  { id: 'rope3', x: 1105, y: 500, r: 36 },
];

/** Aynı tohum her makinede aynı ormanı üretir. */
function rng(seed: number) {
  return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
}

const T_W = 1920, T_H = 1408;

function overlaps(a: Rect, b: Rect, pad = 0) {
  return a.x < b.x + b.w + pad && a.x + a.w + pad > b.x && a.y < b.y + b.h + pad && a.y + a.h + pad > b.y;
}

const bodySolids: Rect[] = [
  ...buildings.map(b => ({ x: b.x - b.w / 2, y: b.y - BUILDING_DEPTH, w: b.w, h: BUILDING_DEPTH })),
  { x: 918, y: 728, w: 84, h: 34 },   // büyük çam
  { x: 885, y: 1008, w: 150, h: 44 }, // sahne
  { x: 678, y: 950, w: 44, h: 26 },   // kuyu
  { x: 772, y: 402, w: 36, h: 22 },   // cam fırını
  { x: 1768, y: 392, w: 24, h: 18 },  // teleskop
  { x: 1735, y: 548, w: 50, h: 24 },  // kızak
  { x: 400, y: 1012, w: 20, h: 18 },  // posta kutusu
  ...[0, 1, 2, 3, 4].map(i => { const l = townPois.find(p => p.id === 'lamp' + i)!; return { x: l.x - 8, y: l.y - 18, w: 16, h: 12 }; }),
];

const trees: { x: number; y: number; s: number }[] = [];
{
  const r = rng(2347);
  const keep: Rect[] = [
    ...buildings.map(b => ({ x: b.x - b.w / 2 - 14, y: b.y - b.h, w: b.w + 28, h: b.h + 70 })),
    ...townPois.map(p => ({ x: p.x - 64, y: p.y - 64, w: 128, h: 128 })),
    { x: 640, y: 480, w: 640, h: 640 }, { x: 270, y: 1120, w: 420, h: 220 }, { x: 0, y: 1300, w: T_W, h: 60 },
  ];
  // Kenar ormanı
  for (let x = 20; x < T_W; x += 62) { trees.push({ x: x + r() * 20, y: 44 + r() * 26, s: 0.9 + r() * 0.5 }); }
  for (let y = 100; y < T_H - 130; y += 58) {
    trees.push({ x: 26 + r() * 26, y: y + r() * 20, s: 0.85 + r() * 0.5 });
    trees.push({ x: T_W - 26 - r() * 26, y: y + r() * 20, s: 0.85 + r() * 0.5 });
  }
  let tries = 0;
  while (trees.length < 128 && tries++ < 4000) {
    const x = 90 + r() * (T_W - 180), y = 110 + r() * (T_H - 260);
    const t = { x: x - 26, y: y - 26, w: 52, h: 52 };
    if (keep.some(k => overlaps(t, k)) || trees.some(o => Math.hypot(o.x - x, o.y - y) < 62)) continue;
    trees.push({ x, y, s: 0.65 + r() * 0.5 });
  }
}

const town: Zone = {
  id: 'town', w: T_W, h: T_H, buildings, trees, pois: townPois, spawn: { x: 960, y: 880 },
  solids: [...bodySolids, ...trees.map(t => ({ x: t.x - 11 * t.s, y: t.y - 12 * t.s, w: 22 * t.s, h: 13 * t.s }))],
};

const wall = (w: number, h: number): Rect[] => [
  { x: 0, y: 0, w, h: 92 }, { x: 0, y: 0, w: 22, h }, { x: w - 22, y: 0, w: 22, h }, { x: 0, y: h - 18, w, h: 18 },
];

const tower: Zone = {
  id: 'tower', w: 640, h: 420, buildings: [], trees: [], spawn: { x: 200, y: 260 },
  solids: [...wall(640, 420), { x: 262, y: 92, w: 116, h: 46 }, { x: 40, y: 190, w: 92, h: 60 }, { x: 520, y: 110, w: 84, h: 30 }],
  pois: [
    { id: 't_clock', x: 320, y: 158, r: 58 }, { id: 't_bed', x: 146, y: 236, r: 52 },
    { id: 't_window', x: 470, y: 118, r: 50 }, { id: 't_shelf', x: 562, y: 160, r: 48 },
    { id: 't_door', x: 320, y: 392, r: 52 }, { id: 't_note', x: 190, y: 118, r: 46 },
  ],
};

const workshopIn: Zone = {
  id: 'workshopIn', w: 640, h: 420, buildings: [], trees: [], spawn: { x: 320, y: 350 },
  solids: [...wall(640, 420), { x: 60, y: 130, w: 170, h: 50 }, { x: 470, y: 180, w: 110, h: 56 }],
  pois: [
    { id: 'w_exit', x: 320, y: 394, r: 48 }, { id: 'w_bench', x: 145, y: 200, r: 56 },
    { id: 'w_crack', x: 330, y: 170, r: 56 }, { id: 'w_tap', x: 525, y: 256, r: 54 },
    { id: 'w_hatch', x: 520, y: 340, r: 50 },
  ],
};

/** Mahzen: iki yankı bulmacası. Kapılar dinamik engeldir (shared/puzzles.ts → ECHO). */
const cellar: Zone = {
  id: 'cellar', w: 900, h: 420, buildings: [], trees: [], spawn: { x: 90, y: 300 },
  solids: [...wall(900, 420),
    { x: 340, y: 92, w: 28, h: 128 }, { x: 340, y: 300, w: 28, h: 110 },
    { x: 560, y: 92, w: 28, h: 128 }, { x: 560, y: 300, w: 28, h: 110 },
    { x: 690, y: 92, w: 28, h: 128 }, { x: 690, y: 300, w: 28, h: 110 }],
  pois: [{ id: 'c_up', x: 70, y: 130, r: 46 }, { id: 'c_watch', x: 820, y: 240, r: 54 }],
};

export const ZONES: Record<string, Zone> = { town, tower, workshopIn, cellar };

export function poi(zone: string, id: string): Poi | undefined { return ZONES[zone].pois.find(p => p.id === id); }

export function blocked(z: Zone, x: number, y: number, extra: Rect[] = [], r = PLAYER_R): boolean {
  if (x < r || y < r || x > z.w - r || y > z.h - r) return true;
  const hit = (s: Rect) => x + r > s.x && x - r < s.x + s.w && y + r * 0.6 > s.y && y - r * 0.6 < s.y + s.h;
  return z.solids.some(hit) || extra.some(hit);
}

/** Süs ve çorap saklama noktaları: hepsi yürünebilir yerde. */
function spots(seed: number, n: number, minGap: number): { x: number; y: number }[] {
  const r = rng(seed), out: { x: number; y: number }[] = [];
  let guard = 0;
  while (out.length < n && guard++ < 20000) {
    const x = 80 + r() * (T_W - 160), y = 130 + r() * (T_H - 240);
    if (blocked(town, x, y, [], 22) || Math.hypot(x - 960, y - 760) < 230) continue;
    if (townPois.some(p => Math.hypot(p.x - x, p.y - y) < p.r + 10)) continue;
    if (out.some(o => Math.hypot(o.x - x, o.y - y) < minGap)) continue;
    out.push({ x: Math.round(x), y: Math.round(y) });
  }
  return out;
}
export const ITEM_SPOTS = spots(77, 48, 110);
export const SOCK_SPOTS = spots(1225, 12, 260);
/** Solo: Bay Aralık'ın ayak izi durakları (son durak gölet). */
export const PRINT_SPOTS = [{ x: 790, y: 1100 }, { x: 640, y: 1090 }, { x: 590, y: 960 }, { x: 420, y: 1110 }];
export const DECEMBER = { x: 480, y: 1128 };
