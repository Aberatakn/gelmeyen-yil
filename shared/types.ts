export interface PlayerView { id: string; name: string; role: string; online: boolean; done: number; carry: string[] }
export interface VoteView { id: string; options: string[]; counts: number[]; mine: number; endsAt: number }
export interface ItemView { id: string; x: number; y: number; k: string }
export interface Award { name: string; key: string; n: number }
export interface Clue { lamp: number; dial: number; sym: string }
export interface View {
  code: string; phase: 'lobby' | 'play' | 'end'; stage: string; host: string; me: string;
  players: PlayerView[]; goal: { cur: number; max: number }; targets: string[];
  my: {
    role: string; task: { n: number; step: number; at: string } | null; done: number;
    clues: Clue[]; rules: number[]; index: { lamp: number; dial: number; who: string }[] | null;
  };
  lamps: { on: boolean; dials: number[]; right: number | null }[];
  items: ItemView[]; tree: (string | null)[]; treeOk: boolean; vote: VoteView | null;
  ropes: { id: string; pulled: boolean }[]; socks: number[]; flags: Record<string, string>;
  awards: Award[] | null; startedAt: number; now: number;
}
/** [id, x, y, yön, hareketli, etki bitleri, şapka] */
export type PosRow = [string, number, number, number, 0 | 1, number, string];
export const FX = { speed: 1, slow: 2, shield: 4, dance: 8, dash: 16 } as const;
/** [id, x, y, can, sersem] */
export type SnowRow = [string, number, number, number, 0 | 1];
export interface PosMsg { p: PosRow[]; s: SnowRow[] }
export type Fx =
  | { t: 'ball'; from: string; x: number; y: number; dx: number; dy: number; big: boolean }
  | { t: 'splat'; x: number; y: number; who?: string }
  | { t: 'emote'; from: string; k: string }
  | { t: 'chat'; from: string; name: string; text: string }
  | { t: 'toast'; key: string; p?: Record<string, string | number>; sfx?: string }
  | { t: 'scene'; id: string; key?: string }
  | { t: 'ability'; from: string; k: string; x: number; y: number }
  | { t: 'sfx'; k: string };
export interface Ack {
  ok: boolean; err?: string; code?: string; token?: string; id?: string;
  dialog?: string; open?: 'lamp' | 'tree'; lamp?: number;
  mini?: { kind: string; icon: string; bad?: string; task: number; step: number }; taskDone?: { role: string; task: number };
}
