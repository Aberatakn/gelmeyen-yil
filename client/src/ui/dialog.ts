/** Diyalog kutusu: portre, harf harf yazı, mırıltı sesi, seçimler. */
import * as THREE from 'three';
import { T } from '../../../shared/i18n/index.ts';
import { audio } from '../audio.ts';
import { ICONS } from '../art/icons.ts';
import { makeRig } from '../scene/characters.ts';
import { el, lang, onLang, say, t } from './dom.ts';

const shots = new Map<string, string>(); let r: THREE.WebGLRenderer | null = null;
/** 3B modelden stüdyo ışığında portre çeker, bir kez. */
export function portrait(kind: string): string {
  let s = shots.get(kind); if (s) return s; if (kind === 'narrator' || kind === 'voice') { s = 'data:image/svg+xml;utf8,' + encodeURIComponent(ICONS[kind === 'voice' ? 'question' : 'book']); shots.set(kind, s); return s; }
  r ??= new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(240, 240); r.toneMapping = THREE.ACESFilmicToneMapping; const sc = new THREE.Scene(), rig = makeRig(kind); sc.add(rig.root); rig.root.rotation.y = 0.35; const k = new THREE.DirectionalLight('#fff0d8', 3.2), f = new THREE.DirectionalLight('#7ab0ff', 2.2); k.position.set(2, 3, 4); f.position.set(-4, 2, -2); sc.add(k, f, new THREE.HemisphereLight('#cfe2ff', '#a87a5a', 1.5));
  const c = new THREE.PerspectiveCamera(24, 1, 0.1, 30), h = rig.head.getWorldPosition(new THREE.Vector3()), bird = rig.kind === 'bird'; c.position.set(0.1, h.y + (bird ? 0.05 : 0.18), bird ? 2 : rig.kind === 'deer' ? 4.9 : 3.5); c.lookAt(rig.kind === 'deer' ? 0.15 : 0, h.y + (bird ? 0 : 0.03), 0); r.render(sc, c); s = r.domElement.toDataURL(); shots.set(kind, s); return s;
}
type Job = { id: string; done?: () => void; choice?: { q: string; options: string[]; pick: (i: number) => void } };
const queue: Job[] = []; export let talking = false; export const dialogEvents = { change: () => {} };
let root: HTMLElement | null = null, line = 0, timer = 0, full = true, cur: Job | null = null;
export function talk(id: string, done?: () => void) { if (!T.dialogs[id]) { done?.(); return; } queue.push({ id, done }); if (!cur) nextJob(); }
export function choose(q: string, options: string[], pick: (i: number) => void) { queue.push({ id: '', choice: { q, options, pick } }); if (!cur) nextJob(); }
export function clearDialogs() { queue.length = 0; cur = null; finish(); }
function finish() { clearInterval(timer); root?.remove(); root = null; talking = false; dialogEvents.change(); }
function nextJob() { cur = queue.shift() ?? null; if (!cur) { finish(); return; } if (!talking) { talking = true; dialogEvents.change(); } line = 0; draw(); }
function advance() { if (!cur || cur.choice) return; if (!full) { showAll(); return; } audio.fxPlay('click'); if (++line < T.dialogs[cur.id].length) draw(); else { const d = cur.done; cur = null; const more = queue.length; if (!more) finish(); d?.(); if (!cur && queue.length) nextJob(); } }
function skipAll() { if (!cur || cur.choice) return; line = T.dialogs[cur.id].length; full = true; advance(); }
function showAll() { clearInterval(timer); full = true; root?.querySelectorAll('.talk-text i').forEach(e => e.classList.add('on')); }
function draw(instant = false) {
  if (!cur) return; clearInterval(timer); if (!root) { root = el('div', 'talk'); document.querySelector('#ui')!.append(root); }
  if (cur.choice) { const c = cur.choice; root.innerHTML = `<div class="talk-card choice"><div class="knit"></div><p class="talk-q">${t(c.q)}</p><div class="opts"></div></div>`; c.options.forEach((o, i) => { const b = el('button', 'btn opt', t(o)); b.onclick = () => { audio.fxPlay('good'); cur = null; if (!queue.length) finish(); c.pick(i); if (!cur && queue.length) nextJob(); }; root!.querySelector('.opts')!.append(b); }); root.onclick = null; return; }
  const l = T.dialogs[cur.id][line], text = say(l.text), many = T.dialogs[cur.id].length > 1; root.innerHTML = `<div class="talk-card ${l.who === 'narrator' ? 'narr' : ''}"><div class="knit"></div><img class="face" alt="" src="${portrait(l.who)}"><div class="talk-main"><div class="who">${say(T.names[l.who])}</div><p class="talk-text" aria-label=""></p></div><div class="talk-foot"><button class="btn mini ghost skip" ${many ? '' : 'hidden'}>${t('skip')}</button><button class="btn mini next">${t('next')}</button></div></div>`;
  const p = root.querySelector('.talk-text')!; p.setAttribute('aria-label', text); p.innerHTML = [...text].map(c => (c === ' ' ? ' ' : `<i aria-hidden="true">${c.replace('<', '&lt;').replace('&', '&amp;')}</i>`)).join(''); const cs = [...p.querySelectorAll('i')]; full = false; let i = 0; const who = l.who; root.onclick = advance; root.querySelector<HTMLElement>('.skip')!.onclick = e => { e.stopPropagation(); skipAll(); };
  if (instant) { showAll(); return; } timer = window.setInterval(() => { for (let k = 0; k < 2; k++) cs[i++]?.classList.add('on'); if (i % 6 < 2 && /\p{L}/u.test(cs[i]?.textContent ?? '')) audio.blip(who); if (i >= cs.length) showAll(); }, 30);
}
onLang(() => { if (cur) draw(true); });
addEventListener('keydown', e => { if (!talking || !cur || document.activeElement?.tagName === 'INPUT') return; if (cur.choice) { const n = Number(e.key) - 1; if (n >= 0) root?.querySelectorAll<HTMLElement>('.opt')[n]?.click(); return; } if (['KeyE', 'Space', 'Enter'].includes(e.code) && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); advance(); } }, true);
void lang;
