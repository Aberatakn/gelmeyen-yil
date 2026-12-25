/** Ortak pencere: kazak örgüsü üst bandı, krem kâğıt gövde. */
import { icon } from '../art/icons.ts';
import { btn, el, t } from './dom.ts';
export interface Panel { root: HTMLElement; body: HTMLElement; close(): void; closed: boolean }
export const stack: Panel[] = []; export const events = { change: () => {} };
export function panel(title: string, o: { cls?: string; closable?: boolean; onClose?: () => void } = {}): Panel {
  const root = el('div', 'veil'), card = el('section', `card ${o.cls ?? ''}`); card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', title); card.append(el('div', 'knit')); const head = el('header', 'card-head', `<h2>${title}</h2>`), body = el('div', 'card-body');
  const p: Panel = { root, body, closed: false, close() { if (p.closed) return; p.closed = true; root.remove(); const i = stack.indexOf(p); if (i >= 0) stack.splice(i, 1); events.change(); o.onClose?.(); } };
  if (o.closable !== false) { const x = btn('×', 'x', p.close); x.setAttribute('aria-label', t('close')); head.append(x); (root as HTMLElement & { esc?: boolean }).dataset.esc = '1'; }
  card.append(head, body); root.append(card); document.querySelector('#ui')!.append(root); stack.push(p); events.change(); return p;
}
addEventListener('keydown', e => { if (e.code === 'Escape') { const p = stack.at(-1); if (p?.root.dataset.esc) p.close(); } });
let box: HTMLElement | null = null;
export function toast(html: string, k?: string) { box ??= document.querySelector('#ui')!.appendChild(el('div', 'toasts')); box.setAttribute('role', 'status'); for (const o of [...box.children]) if (o.textContent === html) o.remove(); const e = el('div', 'toast', (k ? icon(k) : '') + `<span>${html}</span>`); box.append(e); while (box.children.length > 3) box.firstChild!.remove(); setTimeout(() => e.classList.add('out'), 3300); setTimeout(() => e.remove(), 3700); }
