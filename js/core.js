// Shared helpers: language, storage, DOM, icons.
import { REGIONS } from './data/aid.js';

const KEY = 'bodyscan.v1';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const url = new URL(location.href);
const guessLang = () => (/^zh/i.test((navigator.languages || [navigator.language])[0] || '') ? 'zh' : 'en');
const guessRegion = () => { let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { /* old browser */ } return (REGIONS.find((r) => r.tz.test(tz)) || REGIONS[0]).id; };
export const store = { theme: 'dark', units: 'metric', voice: true, saved: [], log: [], card: {}, sessions: [], best: {}, ...read() };
const asked = url.searchParams.get('lang');
store.lang = asked === 'zh' || asked === 'en' ? asked : store.lang || guessLang();
store.region ||= guessRegion(); if (store.sex !== 'f') store.sex = 'm';
if (store.theme === 'auto' && !store.t2) store.theme = 'dark'; store.t2 = 1; // the first versions stored "auto" without being asked
export function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); return true; } catch { return false; } }

export const L = (p) => (p == null ? '' : typeof p === 'string' ? p : p[store.lang === 'zh' ? 1 : 0]);
export const other = (p) => p[store.lang === 'zh' ? 0 : 1];
export const _ = (en, zh) => (store.lang === 'zh' ? zh : en);
export const region = () => REGIONS.find((r) => r.id === store.region) || REGIONS[0];
export const withNum = (s) => s.replaceAll('{num}', region().num);

export function h(tag, props, ...kids) {
  const [, name, rest] = tag.match(/^([a-z0-9]+)(.*)$/i);
  const e = document.createElement(name);
  for (const m of rest.matchAll(/([.#])([\w-]+)/g)) m[1] === '.' ? e.classList.add(m[2]) : (e.id = m[2]);
  if (props && (typeof props !== 'object' || props instanceof Node || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k in e && !['list', 'form', 'type'].includes(k) && typeof v !== 'string') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(9).filter((x) => x != null && x !== false && x !== ''));
  return e;
}
export const put = (e, ...k) => e.replaceChildren(...k.flat(9).filter((x) => x != null && x !== false && x !== ''));
const ICON = {
  male: 'M10 9.500a5.500 5.500 0 1 0 0 11 5.500 5.500 0 0 0 0-11ZM14 11l6-6M15 4.500h5.500V10', female: 'M12 3a5.500 5.500 0 1 0 0 11 5.500 5.500 0 0 0 0-11ZM12 14v7.500M8.500 18h7',
  turnl: 'M4 9l-1 5 5-1M3.500 13.500A8.500 5 0 1 0 12 7', turnr: 'M20 9l1 5-5-1M20.500 13.500A8.500 5 0 1 1 12 7', tcm: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 3a4.500 4.500 0 0 1 0 9 4.500 4.500 0 0 0 0 9M12 7.500h.01M12 16.500h.01',
  search: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM15.5 15.5 20 20', sun: 'M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9ZM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19',
  moon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z', save: 'M6 4h12v16l-6-4.5L6 20Z', share: 'M12 15V4M8 7.5 12 3.5l4 4M5 12v8h14v-8', play: 'M7 4.5v15l12-7.5Z', pause: 'M8 5v14M16 5v14', next: 'M6 5l9 7-9 7ZM18 5v14', prev: 'M18 5l-9 7 9 7ZM6 5v14',
  close: 'M5 5l14 14M19 5 5 19', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', phone: 'M6 3h4l1.5 5-2.5 1.8a12 12 0 0 0 5.2 5.2L16 12.500l5 1.500v4a2 2 0 0 1-2.200 2A17 17 0 0 1 4 5.200 2 2 0 0 1 6 3Z', check: 'M4.500 12.500 10 18 19.500 7',
  turn: 'M12 3v3M4 12c0-2 3.600-3.500 8-3.500s8 1.500 8 3.500-3.600 3.500-8 3.500M12 15.500l-3-2.500M12 15.500l-3 2.700', swap: 'M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4',
  back: 'M15 5l-7 7 7 7', pen: 'M4 20l1-5L16 4l4 4L9 19ZM14 6l4 4', body: 'M12 3.200a2.300 2.300 0 1 0 0 4.600 2.300 2.300 0 0 0 0-4.600ZM7 10.500h10M12 10.500V15M12 15l-3 6M12 15l3 6', list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01', move: 'M3 12h3M18 12h3M6 8v8M18 8v8M9 6v12M15 6v12M9 12h6', aid: 'M9.500 4h5v5.500H20v5h-5.500V20h-5v-5.500H4v-5h5.500Z', me: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4.500 20c1-4 4-6 7.500-6s6.500 2 7.500 6', sound: 'M4 10v4h3.500L12 18V6L7.500 10ZM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11', mute: 'M4 10v4h3.500L12 18V6L7.500 10ZM16 9.500l5 5M21 9.500l-5 5', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', reset: 'M4 5v5h5M4.500 10a8 8 0 1 1-.5 4',
};
export function icon(n, cls = '') { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', `ico ${cls}`); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', ICON[n]); s.append(p); return s; }

export function toast(msg, action) {
  document.querySelector('.toast')?.remove();
  const t = h('div.toast', { role: 'status' }, h('span', msg), action && h('button', { onclick: () => { action.go(); t.remove(); } }, action.label));
  document.body.append(t);
  if (!action) setTimeout(() => t.remove(), 2600);
}
export async function share(title) {
  const u = new URL(location.href); u.searchParams.set('lang', store.lang);
  try { if (navigator.share) return await navigator.share({ title, url: u.href }); await navigator.clipboard.writeText(u.href); toast(_('Link copied', '链接已复制')); } catch (e) { if (e.name !== 'AbortError') toast(_('Could not copy. Copy the address bar instead.', '复制失败，请直接复制地址栏。')); }
}
export const isSaved = (id) => store.saved.includes(id);
export function toggleSave(id) { store.saved = isSaved(id) ? store.saved.filter((x) => x !== id) : [id, ...store.saved]; save(); return isSaved(id); }
export function saveButton(id) {
  const b = h('button.tool', { type: 'button' });
  const draw = () => { b.replaceChildren(icon('save', isSaved(id) ? 'on' : ''), isSaved(id) ? _('Saved', '已收藏') : _('Save', '收藏')); b.setAttribute('aria-pressed', isSaved(id)); };
  b.addEventListener('click', () => { toggleSave(id); draw(); }); draw(); return b;
}
export function download(name, text, type = 'text/plain') { const a = h('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
// Male or female body: one choice for the whole site.
export const SEXES = [['m', ['Male', '男']], ['f', ['Female', '女']]];
export function pickSex(v) { if (store.sex === v) return; store.sex = v; save(); dispatchEvent(new Event('bs:sex')); }
export const sexSwitch = (cls = '') => h('div.sexes' + cls, { role: 'group', 'aria-label': _('Body', '身体') }, SEXES.map(([v, n]) => h('button', { type: 'button', 'data-sex': v, 'aria-label': L(n), title: L(n), 'aria-pressed': String(store.sex === v), onclick: () => pickSex(v) }, icon(v === 'f' ? 'female' : 'male'), h('span', L(n)))));
addEventListener('bs:sex', () => document.querySelectorAll('.sexes button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sex === store.sex))));
export const sources = (src) => src?.length ? h('section.src', h('h2', _('Checked against', '参考来源')), h('ul', src.map(([t, u]) => h('li', h('a', { href: u, target: '_blank', rel: 'noopener' }, t))))) : null;
export const go = (r) => { location.hash = '#' + r; };
