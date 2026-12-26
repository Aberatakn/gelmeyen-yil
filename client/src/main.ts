import '@fontsource-variable/grandstander'; import '@fontsource-variable/nunito'; import './style.css';
import { LANGS } from '../../shared/i18n/index.ts';
import { audio } from './audio.ts';
import { icon } from './art/icons.ts';
import { TeamGame } from './net/team.ts';
import { loadIconTextures } from './scene/buildings.ts';
import type { Quality } from './scene/fx.ts';
import { World } from './scene/world.ts';
import { SoloGame, clearSolo, hasSolo } from './solo/game.ts';
import { dialogEvents, talking } from './ui/dialog.ts';
import { $, btn, el, lang, setLang, t } from './ui/dom.ts';
import { help, settings, touch } from './ui/hud.ts';
import { events, panel, stack, toast } from './ui/panel.ts';

const ui = $('#ui'); document.documentElement.style.fontSize = localStorage.getItem('gy.size') || '100%'; document.documentElement.lang = lang; ui.append(el('div', 'loading', icon('clock'))); await loadIconTextures(); await document.fonts.ready;
const world = new World($('#world') as unknown as HTMLCanvasElement, ui); const saved = localStorage.getItem('gy.quality') as Quality | null; world.start(saved ?? (touch ? 'medium' : 'high')); world.view.setTree?.(['turkey', 'ginger', 'star', 'penguin', 'bell', 'sock'], 1); $('.loading').remove();
const lock = () => { world.locked = stack.length > 0 || talking; ui.classList.toggle('busy', world.locked); }; events.change = lock; dialogEvents.change = lock;
let scr: HTMLElement | null = null; const screen = (cls: string) => { scr?.remove(); scr = el('div', 'screen ' + cls); ui.append(scr); return scr; };
const room = new URLSearchParams(location.search).get('room')?.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || '';
const logo = () => `<div class="logo"><div class="time">23:47</div><h1>${t('title')}</h1></div>`;

function languages() {
  const s = screen('langs'), names = { tr: 'Türkçe', en: 'English', es: 'Español' }, ask = { tr: 'Hangi dilde üşüyelim?', en: 'Which language shall we freeze in?', es: '¿En qué idioma pasamos frío?' }; s.innerHTML = logo() + '<div class="hang"></div><p class="ask"></p>'; const q = $('.ask', s), h = $('.hang', s); q.textContent = ask[lang];
  LANGS.forEach((l, i) => { const b = btn(`<svg class="bauble" viewBox="0 0 160 220" aria-hidden="true"><path d="M80 0v44" stroke="#ffe3a8" stroke-width="3"/><rect x="66" y="40" width="28" height="20" rx="5" fill="#d9a441"/><circle cx="80" cy="128" r="70" fill="${['#b8323a', '#24685a', '#c98a2b'][i]}"/><path d="M12 112q68 34 136 0M12 144q68 34 136 0" stroke="#fff4dc" stroke-width="5" fill="none"/><path d="M14 129l11 11 11-7 11 13 11-9 11 11 11-9 11 9 11-11 11 9 11-13 11 7 11-11" stroke="#fff4dc" stroke-width="5" fill="none" stroke-linejoin="round"/><ellipse cx="54" cy="90" rx="17" ry="10" fill="#fff" opacity=".45" transform="rotate(-35 54 90)"/></svg><b>${l.toUpperCase()}</b><span>${names[l]}</span>`, 'lang', () => { audio.unlock(); audio.fxPlay('good'); setLang(l); room ? joinForm(room) : menu(); }); b.lang = l; b.onmouseenter = b.onfocus = () => (q.textContent = ask[l]); h.append(b); });
}
function menu() {
  audio.play('menu'); const s = screen('menu'); s.innerHTML = logo() + `<p class="tag">${t('tagline')}</p><nav></nav><div class="menu-foot"></div>`; const n = $('nav', s), big = (ic: string, a: string, b: string, f: () => void) => n.append(btn(`${icon(ic)}<span><b>${t(a)}</b><small>${t(b)}</small></span>`, 'mode', () => { audio.fxPlay('click'); f(); }));
  if (hasSolo()) { big('clock', 'soloContinue', 'soloSub', solo); n.append(btn(t('soloRestart'), 'link', () => { const p = panel(t('soloRestart')); p.body.append(el('p', '', t('soloRestartAsk'))); const r = el('div', 'row'); r.append(btn(t('soloRestart'), 'big', () => { p.close(); clearSolo(); solo(); }), btn(t('back'), 'alt', p.close)); p.body.append(r); })); } else big('clock', 'solo', 'soloSub', solo);
  big('gift', 'create', 'createSub', () => createForm()); big('key', 'join', 'joinSub', () => joinForm('')); $('.menu-foot', s).append(btn(t('language'), 'link', languages), btn(t('help'), 'link', help), btn(t('settings'), 'link', () => settings(world)));
}
function solo() { sessionStorage.setItem('gy.in', 'solo'); scr?.remove(); scr = null; new SoloGame(world, menu); }
const nameField = (f: HTMLElement) => { const l = el('label', 'field-l', `<span>${t('yourName')}</span>`), i = el('input', 'txt'); i.maxLength = 18; i.placeholder = t('namePh'); i.value = localStorage.getItem('gy.name') ?? ''; i.setAttribute('autocomplete', 'nickname'); l.append(i); f.append(l); return i; };
function form(title: string, code: string | null) {
  const s = screen('formy'), c = el('section', 'card', `<div class="knit"></div><header class="card-head"><h2>${title}</h2></header>`), f = el('form', 'card-body'); c.append(f); s.append(c); const nm = nameField(f); let cd: HTMLInputElement | null = null; if (code !== null) { const l = el('label', 'field-l', `<span>${t('code')}</span>`); cd = el('input', 'txt codein'); cd.maxLength = 6; cd.value = code; cd.placeholder = 'ABC234'; cd.autocomplete = 'off'; cd.spellcheck = false; l.append(cd); f.append(l); } const er = el('p', 'err'); er.setAttribute('role', 'alert'); const r = el('div', 'row'), go = btn(t(code === null ? 'create' : 'enter'), 'big', () => {}); go.type = 'submit'; r.append(go, btn(t('back'), 'alt', () => { history.replaceState(null, '', location.pathname); menu(); })); f.append(er, r); setTimeout(() => (nm.value && cd && !cd.value ? cd : nm).focus(), 60);
  f.onsubmit = async e => { e.preventDefault(); const name = nm.value.trim(); if (!name) { er.textContent = t('nameNeeded'); nm.focus(); return; } localStorage.setItem('gy.name', name); go.disabled = true; er.textContent = ''; const g = new TeamGame(world, menu), a = await g.enter(code === null ? 'create' : 'join', { name, code: cd?.value.trim() }); go.disabled = false; if (a.ok) { scr?.remove(); scr = null; } else { g.dispose(); er.textContent = t('err_' + (a.err ?? 'net')); } };
}
const createForm = () => form(t('create'), null); const joinForm = (c: string) => form(c ? t('invited', { code: c }) : t('join'), c);
world.onQuality = q => { if (touch) localStorage.setItem('gy.quality', q); toast({ tr: 'Akıcılık için grafik kalitesi düşürüldü. Ayarlardan değiştirebilirsin.', en: 'Graphics lowered to keep things smooth. Change it in Settings.', es: 'Gráficos reducidos para ir fluido. Puedes cambiarlos en Ajustes.' }[lang], 'cog'); };
// iPhone'da ses yalnızca parmak kalkınca açılır; arama gelince de kesilir. Bu yüzden her dokunuşta denenir.
for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, () => audio.unlock(), { capture: true, passive: true });
/** Oyun sürerken telefon ekranı kararmasın. */
let awake: WakeLockSentinel | null = null; const keepAwake = async () => { if (!touch || document.hidden || world.attract || (awake && !awake.released)) return; try { awake = await navigator.wakeLock.request('screen'); } catch { /* desteklenmiyor */ } };
addEventListener('pointerup', () => void keepAwake()); document.addEventListener('visibilitychange', () => void keepAwake());
/** Telefon grafik belleğini geri aldıysa sayfa yenilenir ve oyuna kaldığı yerden dönülür. */
world.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!document.hidden) localStorage.setItem('gy.quality', 'low'); const go = () => { if (!document.hidden) location.reload(); }; document.addEventListener('visibilitychange', go); setTimeout(go, 400); });
/** Sekme yenilendiyse (telefonlar arka plandaki sekmeyi kapatır) oyuna doğrudan dön. */
async function resume() {
  const at = sessionStorage.getItem('gy.in'), name = localStorage.getItem('gy.name'); if (at === 'solo' && hasSolo()) { solo(); return; } if (!at || at !== room || !name) { languages(); return; }
  const g = new TeamGame(world, menu), a = await g.enter('join', { name, code: at }); if (a.ok) return; g.dispose(); sessionStorage.removeItem('gy.in'); joinForm(room);
}
if (import.meta.env.DEV) Object.assign(window, { world });
void resume();
