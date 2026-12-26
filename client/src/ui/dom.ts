import { T, type Lang, type Text } from '../../../shared/i18n/index.ts';
export let lang: Lang = (localStorage.getItem('gy.lang') as Lang) || 'tr';
const subs = new Set<() => void>();
export function setLang(l: Lang) { lang = l; localStorage.setItem('gy.lang', l); document.documentElement.lang = l; document.title = `23:47 — ${t('title')}`; subs.forEach(f => f()); }
export const onLang = (f: () => void) => { subs.add(f); return () => subs.delete(f); };
export const say = (x: Text, p: Record<string, string | number> = {}) => x[lang].replace(/\{(\w+)\}/g, (_, k) => String(p[k] ?? ''));
export const t = (k: string, p?: Record<string, string | number>) => (T.text[k] ? say(T.text[k], p) : k);
export const esc = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const poiName = (id: string) => { const k = id.startsWith('lamp') ? 'lamp' : id.startsWith('rope') ? 'rope' : id.startsWith('sock') ? 'sock' : id.startsWith('item') ? 'item' : id.startsWith('print') ? 'prints' : id; return T.pois[k] ? say(T.pois[k]) : T.names[k] ? say(T.names[k]) : id; };
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = ''): HTMLElementTagNameMap[K] { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }
export function btn(html: string, cls: string, f: () => void) { const b = el('button', 'btn ' + cls, html); b.type = 'button'; b.onclick = f; return b; }
/** Oyun içi düğme: diğer parmak yürüme çubuğundayken tarayıcı tıklama üretmez, ikinci parmağı kendimiz yakalarız. */
export function tap(b: HTMLElement, f: () => void) { let at = -1e4; b.onpointerdown = e => { if (e.pointerType === 'touch' && !e.isPrimary) { at = performance.now(); f(); } }; b.onclick = () => { if (performance.now() - at > 500) f(); }; }
export const $ = <E extends HTMLElement = HTMLElement>(q: string, r: ParentNode = document) => r.querySelector<E>(q)!;
