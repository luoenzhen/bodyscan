// Shell: header, tabs, routing, language and theme, service worker.
import { h, L, _, icon, store, save, toast } from './core.js';
import * as Body from './bodyview.js';
import { guides, aidList, aidCard, me, about, openSearch, install } from './pages.js';
import { movePage, moveDetail, player } from './moves-ui.js';
import { TCM_PAGES } from './tcm.js';
import { AID } from './data/aid.js';
import { MOVES } from './data/moves.js';

const NAV = [['/', 'body', ['Body', '身体']], ['/guides', 'list', ['Guides', '指南']], ['/move', 'move', ['Exercise', '锻炼']], ['/tcm', 'tcm', ['TCM', '中医']], ['/aid', 'aid', ['First aid', '急救']], ['/me', 'me', ['My health', '我的']]];
const main = document.getElementById('main'), head = document.getElementById('head'), tabs = document.getElementById('tabs');
const dark = matchMedia('(prefers-color-scheme: dark)');
let first = true, tab = '/', wasPlay = false;

function theme() { const m = store.theme === 'auto' ? (dark.matches ? 'dark' : 'light') : store.theme; document.documentElement.dataset.mode = m; document.querySelector('meta[name=theme-color]').content = m === 'dark' ? '#0c1f19' : '#fbfcfa'; Body.setTheme(m === 'dark'); }
dark.addEventListener('change', theme);

const mark = () => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 32 32'); s.setAttribute('class', 'mark'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = '<rect width="32" height="32" rx="7" fill="#a9cfbf"/><g fill="#0d2b23"><circle cx="16" cy="7.600" r="3.400"/><path d="M8.500 12.200h15a1.800 1.800 0 0 1 1.800 1.800v.8H6.700V14a1.800 1.800 0 0 1 1.800-1.800ZM11 19h10v8.200a1.300 1.300 0 0 1-1.300 1.300h-1.500a1.300 1.300 0 0 1-1.300-1.300V24h-1.800v3.200a1.300 1.300 0 0 1-1.300 1.300h-1.500a1.300 1.300 0 0 1-1.300-1.300Z"/></g><path fill="#c2362b" d="M3 15.400h26v3H3z"/>'; return s; };
function shell() {
  document.documentElement.lang = store.lang === 'zh' ? 'zh-Hans' : 'en';
  const links = (cls) => NAV.filter(([to]) => cls || to !== '/guides').map(([to, ic, n]) => h('a', { href: '#' + to, class: cls, 'aria-current': tab === to ? 'page' : null }, icon(ic), h('span', L(n))));
  const lang = h('div.lang', { role: 'group', 'aria-label': 'Language 语言' }, [['en', 'EN'], ['zh', '中文']].map(([k, t]) => h('button', { type: 'button', lang: k, 'aria-pressed': String(store.lang === k), onclick: () => { if (store.lang === k) return; store.lang = k; save(); const u = new URL(location.href); if (u.searchParams.has('lang')) { u.searchParams.delete('lang'); history.replaceState(null, '', u); } refresh(); } }, t)));
  head.replaceChildren(h('a.brand', { href: '#/', 'aria-label': 'Bodyscan' }, mark(), h('span', 'bodyscan')), h('nav.top', { 'aria-label': _('Main', '主导航') }, links('t')), h('button.searchbtn', { type: 'button', onclick: openSearch, 'aria-label': _('Search', '搜索') }, icon('search'), h('span', _('Search', '搜索'))), lang,
    h('button.icon.themebtn', { type: 'button', 'aria-label': _('Switch light or dark', '切换浅色或深色'), onclick: () => { store.theme = document.documentElement.dataset.mode === 'dark' ? 'light' : 'dark'; save(); theme(); shell(); } }, icon(document.documentElement.dataset.mode === 'dark' ? 'sun' : 'moon')));
  tabs.replaceChildren(...links()); tabs.setAttribute('aria-label', _('Main', '主导航'));
  document.getElementById('skip').textContent = _('Skip to content', '跳到正文');
}
const TITLES = { guides: ['All guides', '全部指南'], move: ['Exercise', '锻炼'], aid: ['First aid', '急救'], me: ['My health', '我的'], about: ['About', '关于'], play: ['Workout', '训练中'] };

async function route(keep) {
  const [path, qs] = (location.hash.slice(1) || '/').split('?'); const parts = path.split('/').filter(Boolean), [k, id] = parts, q = new URLSearchParams(qs);
  tab = ['guides', 'move', 'tcm', 'aid', 'me'].includes(k) ? '/' + k : k === 'about' ? '/me' : k === 'play' ? '/move' : '/';
  shell(); document.querySelector('dialog.search')?.close();
  document.body.classList.toggle('playing', k === 'play');
  const bodyPage = !['guides', 'move', 'aid', 'me', 'about', 'play'].includes(k) && !(k === 'tcm' && TCM_PAGES[id]); document.body.classList.toggle('tcm-map', k === 'tcm' && bodyPage); document.body.dataset.scr = !bodyPage ? 'page' : k === 'quiz' ? 'quiz' : ['pain', 'muscle', 'organ', 'bone'].includes(k) || (k === 'tcm' && parts[2]) ? 'detail' : 'home';
  let title, view;
  if (k === 'guides') view = guides();
  else if (k === 'move') { view = id && MOVES[id] ? moveDetail(id) : movePage(q.get('m')); title = MOVES[id]?.n; }
  else if (k === 'tcm' && TCM_PAGES[id]) { view = TCM_PAGES[id].draw(); title = TCM_PAGES[id].n; }
  else if (k === 'aid') { view = (id && aidCard(id)) || aidList(); title = AID.find((a) => a.id === id)?.n; }
  else if (k === 'me') view = me(id, q); else if (k === 'about') view = about(); else if (k === 'play') view = player();
  if (view) { Body.root.hidden = true; main.querySelector('.view')?.remove(); view.classList.add('view'); main.append(view); title ||= TITLES[k]; if (q.has('m')) document.getElementById('build')?.scrollIntoView(); }
  else { main.querySelector('.view')?.remove(); Body.root.hidden = false; title = await Body.show(parts, first); }
  if (!keep && !q.has('m')) scrollTo(0, 0);
  for (const e of main.querySelectorAll(':is(.subnav,.subtabs) [aria-current]')) e.parentElement.scrollLeft = e.offsetLeft - 40; // keep the chosen tab in view on narrow screens
  document.title = title ? `${L(title)} | Bodyscan` : 'Bodyscan';
  if (!first && !keep) main.querySelector('.view h1[tabindex], .bodyview:not([hidden]) h1[tabindex]')?.focus({ preventScroll: true });
  if (first && !k) document.title = _('Bodyscan: a guide to your body', 'Bodyscan 身体指南'); first = false;
}
function refresh() { theme(); const y = scrollY; route(true).then(() => scrollTo(0, y)); }
main.append(Body.root); theme();
addEventListener('hashchange', () => route()); addEventListener('bs:refresh', refresh);
addEventListener('keydown', (e) => { if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))) { e.preventDefault(); openSearch(); } });
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); install.prompt = e; });
route().catch((e) => { console.error(e); });

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then((r) => {
    const ask = (w) => toast(_('A new version is ready.', '有新版本可用。'), { label: _('Reload', '刷新'), go: () => w.postMessage('skip') });
    if (r.waiting && had) ask(r.waiting);
    r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) ask(w); }); });
  }).catch(() => {});
  let done = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !done) { done = true; location.reload(); } });
}
