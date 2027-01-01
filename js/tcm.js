// Traditional Chinese medicine: the bronze-figure point map, and the theory, pattern, constitution and season pages.
import { h, put, L, _, other, icon, store, save, go, sources, region } from './core.js';
import { POINTS } from './data/points.js';
import { MERIDIANS, KNOWN, STARTERS, FOR, PHASES, CYCLE, TRIGRAMS, YINYANG, BASICS, CAUSES, METHODS, SIGNS, PATTERNS, TYPES, QUIZ, TERMS, SEASONS, EVIDENCE, TCM_SRC } from './data/tcm.js';
import { structName } from './data/names.js';
import { MUSCLES } from './data/muscles.js';
import { ORGANS, BONES } from './data/organs.js';
import { popup, phone } from './popup.js';

const mer = (id) => MERIDIANS.find((m) => m.id === id);
const code = new Map(POINTS.map((p) => [p[0], p]));
const lineOf = (c) => (c.startsWith('EX') ? null : c.match(/^[A-Z]+/)[0]);
const vessel = (m) => m.h === null;
const zhName = (m) => (vessel(m) ? m.n[1] : m.full[1]);
const merName = (m) => _(vessel(m) ? m.n[0] : `${m.n[0]} meridian`, zhName(m));
const pName = (p) => [`${p[2]} (${p[0]})`, `${p[1]}（${p[0]}）`];
const pLink = (c) => { const p = code.get(c); return h('a.pt', { href: `#/tcm/p/${c}` }, h('strong', _(p[2], p[1])), h('span', c)); };
const sec = (t, ...k) => h('section', h('h2', t), ...k);
const hourText = (a) => { const f = (x) => String((x + 24) % 24).padStart(2, '0') + ':00'; return `${f(a)} – ${f(a + 2)}`; };
const nowHour = () => { const t = new Date().getHours(); return ((Math.floor((t + 1) / 2) * 2 - 1) + 24) % 24; };
const nowMer = () => MERIDIANS.find((m) => m.h === nowHour());
const TABS = [['', ['Point map', '穴位图']], ['theory', ['Theory', '理论']], ['patterns', ['Patterns', '辨证']], ['types', ['Constitution', '体质']], ['seasons', ['Seasons', '时令']]];
const tabs = (cur) => h('nav.subtabs', { 'aria-label': _('TCM sections', '中医栏目') }, TABS.map(([id, n]) => h('a', { href: '#/tcm' + (id && '/' + id), 'aria-current': cur === id ? 'page' : null }, phone() && !id ? _('Map', '穴位图') : phone() && id === 'types' ? _('Types', '体质') : L(n))));

// ---------- point map ----------
const VIEWS = [['tcm', ['Bronze figure', '铜人'], '#c58a3c'], ['muscles', ['Muscles', '肌肉'], '#b04434'], ['nerves', ['Nerves', '神经'], '#f0c04a'], ['vessels', ['Vessels', '血管'], '#2f6fc4'], ['organs', ['Organs', '脏器'], '#dd8d8a'], ['bones', ['Bones', '骨骼'], '#e0cda4']];
let view = 'tcm', pins, Pins;
const groupLink = (kind, g) => { if (kind === 'm') return MUSCLES.some((x) => x.id === g) ? `#/muscle/${g}` : null; if (kind === 'o') return ORGANS.some((x) => x.id === g) ? `#/organ/${g}` : null; if (kind === 'b') return BONES.some((x) => x.id === g) ? `#/bone/${g}` : null; return kind === 'n' ? '#/organ/nerves' : '#/organ/arteries'; };
const UNDER = { m: ['Muscle', '肌肉'], n: ['Nerve', '神经'], v: ['Vessel', '血管'], b: ['Bone', '骨骼'], o: ['Organ behind', '深部脏器'] };
const PREG = ['BL31', 'BL32', 'BL33', 'BL34', 'CV3', 'CV5', 'CV7'];

function pointBody(p) {
  const k = KNOWN[p[0]] || {}, u = p[7], id = lineOf(p[0]), m = mer(id), deep = u.o?.[0], lungs = u.o?.some(([g]) => g === 'lungs'), chest = deep && ['lungs', 'heart'].includes(deep[0]);
  const near = id ? POINTS.filter((x) => lineOf(x[0]) === id) : [], i = near.indexOf(p);
  const caution = [chest ? (lungs ? _('The lung lies behind this point. A needle put in too deep can collapse it.', '此穴深部是肺，针刺过深可能造成气胸。') : _('The heart lies behind this point. Deep needling is dangerous.', '此穴深部是心脏，深刺危险。')) : null, k.safe ? L(k.safe) : null, k.preg || PREG.includes(p[0]) ? _('Traditionally avoided in pregnancy.', '传统上孕期不用此穴。') : null].filter(Boolean);
  return [
    sec(_('Where it is', '定位'), h('p', L([p[5], p[6]]) + _('.', '。')), /cun|寸/.test(p[5] + p[6]) ? h('p.fine', _('1 cun is the width of your own thumb at the knuckle. 3 cun is four fingers side by side.', '1 寸约等于自己拇指指关节的宽度，四指并拢约 3 寸。')) : null),
    k.use ? sec(_('Traditionally used for', '传统主治'), h('p', L(k.use) + _('.', '。'))) : null,
    k.press ? sec(_('Press it yourself', '自己按揉'), h('p', L(k.press))) : null,
    Object.keys(u).length ? sec(_('What lies beneath', '穴下解剖'), h('dl.under', ['m', 'n', 'v', 'b', 'o'].filter((x) => u[x]).map((x) => h('div', h('dt', L(UNDER[x])), h('dd', u[x].map(([g, n]) => { const to = groupLink(x, g), t = L(structName(n, '', g)); return to ? h('a', { href: to }, t) : h('span', t); }))))), h('p.tiny', _('Worked out from the 3D model, so treat it as a guide. Bodies differ.', '由 3D 模型计算得出，仅供参考，人与人有差异。'))) : null,
    k.ev ? sec(_('What research says', '研究怎么说'), h('p', L(k.ev))) : null,
    caution.length ? h('section.warn', h('h2', _('Take care', '注意')), h('ul', caution.map((t) => h('li', t)))) : null,
    m ? sec(_('On this meridian', '所属经脉'), h('p', h('a', { href: `#/tcm/m/${id}` }, merName(m)), _(`, point ${i + 1} of ${near.length}`, `，第 ${i + 1} 穴，共 ${near.length} 穴`)), h('div.step', near[i - 1] ? pLink(near[i - 1][0]) : h('span'), near[i + 1] ? pLink(near[i + 1][0]) : h('span'))) : null,
    h('p.tiny', _('Traditional knowledge, not medical advice. Leave needles to a licensed practitioner.', '传统知识，不是医疗建议。针刺请找有执照的医师。')),
  ];
}
function merBody(m) {
  const list = POINTS.filter((p) => lineOf(p[0]) === m.id), ph = m.el && PHASES[m.el], pair = mer(m.pair);
  return [
    sec(_('Course', '循行'), h('p', L(m.way) + _('.', '。'))), sec(_('Traditionally linked with', '传统主治范围'), h('p', L(m.care) + _('.', '。'))),
    h('dl.facts', m.h !== null ? h('div', h('dt', _('Hour', '时辰')), h('dd', hourText(m.h))) : null, ph ? h('div', h('dt', _('Phase', '五行')), h('dd', L(ph.n))) : null, h('div', h('dt', _('Paired with', '表里')), h('dd', h('a', { href: `#/tcm/m/${pair.id}` }, L(pair.n)))), m.organ ? h('div', h('dt', _('Anatomy', '解剖器官')), h('dd', h('a', { href: `#/organ/${m.organ}` }, L(ORGANS.find((o) => o.id === m.organ).n)))) : null),
    sec(_(`${list.length} points`, `${list.length} 个穴位`), h('ul.pts', list.map((p) => h('li', { class: KNOWN[p[0]] ? 'star' : null }, pLink(p[0]))))),
  ];
}
export function tcmMap({ root, stage, panel, body, capt, failed, refit, tools, parts }) {
  const [, kind, id] = parts, cv = stage.querySelector('.pins'), p = kind === 'p' ? code.get(id) : null, m = kind === 'm' ? mer(id) : null;
  if (kind && !p && !m) { go('/tcm'); }
  const line = m?.id || (p ? lineOf(p[0]) : null), title = p ? pName(p) : m ? [m.n[0] + (m.n[0].includes('vessel') || phone() ? '' : ' meridian'), zhName(m)] : ['Meridians and points', '经络与穴位'];
  const drawViews = () => put(stage.querySelector('.peel'), h('span.peel-t', _('Look beneath', '往里看')), h('div', { role: 'group', 'aria-label': _('Look beneath the points', '查看穴位下的结构') }, VIEWS.map(([v, n, c]) => h('button', { type: 'button', 'aria-pressed': String(v === view), onclick: () => { view = v; drawViews(); paint(); } }, h('i', { style: `background:${c}` }), phone() && v === 'tcm' ? _('Bronze', '铜人') : L(n)))));
  const paint = () => { if (!body) return; if (body.mode !== view) body.setMode(view); body.setBand(-0.1, 1.85, true); body.select(null); if (pins) { pins.zh = store.lang === 'zh'; pins.show(true, { line, point: p?.[0], bronze: view === 'tcm' }); } };
  drawViews();
  if (p || m) {
    const back = h('a.backlink', { href: p && line && !m ? `#/tcm/m/${line}` : '#/tcm' }, icon('back'), p && line ? L(mer(line).n) : _('All meridians', '全部经脉'));
    const lead = m && store.lang === 'en' && m.full[0];
    const small = phone(), [open, pop] = popup(root, { label: L(title), tools: small ? [] : tools(title, `tcm/${kind}/${id}`), close: !small, onfit: refit }, h('div.tcm-body', p ? pointBody(p) : merBody(m)));
    put(panel, h('div.banner', back, h('header.p-top', h('h1', { tabindex: -1 }, p ? _(p[2], p[1]) : L(title)), h('p.alt', p ? _(`${p[1]}, ${p[0]}`, `${p[2]}，${p[0]}`) : other(title)), lead ? h('p.lead', lead) : null), small ? h('div.bar-tools', tools(title, `tcm/${kind}/${id}`)) : null, open), pop);
  } else {
    const chosen = h('div.for'); let sym = null;
    const drawFor = () => put(chosen, h('div.regions.sy', { role: 'group', 'aria-label': _('Everyday complaints', '常见不适') }, FOR.map((f) => h('button', { type: 'button', 'aria-expanded': String(sym === f), onclick: () => { sym = sym === f ? null : f; drawFor(); } }, _(f[0], f[1])))), sym ? h('div.pts.row', sym[2].map(pLink)) : null);
    drawFor(); const now = nowMer();
    // On phones each list opens as a card above its button, so every name can be read in full.
    const row = (id, t) => h('button.rowsw', { type: 'button', 'aria-expanded': 'false', onclick: () => show(box.dataset.row === id ? '' : id) }, t), rows = { mers: row('mers', _('Meridians', '十四经脉')), for: row('for', _('Complaints', '常见不适')) };
    const show = (id) => { box.dataset.row = id; for (const k in rows) rows[k].setAttribute('aria-expanded', String(k === id)); if (id) root.querySelector('.stage canvas').addEventListener('pointerdown', () => box.isConnected && show(''), { once: true }); };
    const box = h('div.index-home', { 'data-row': '' });
    put(panel, box); put(box, h('header', h('h1', { tabindex: -1 }, _('Meridians and points', '经络与穴位')), tabs(''),
      h('div.mers', { role: 'group', 'aria-label': _('Fourteen meridians', '十四经脉') }, MERIDIANS.map((x) => h('a', { href: `#/tcm/m/${x.id}` }, h('i', { style: `background:${x.c}` }), L(x.n)))), phone() ? h('div.rowbar', rows.mers, rows.for) : null,
      h('p.now', _('This hour in the old clock: ', '当前时辰：'), h('a', { href: `#/tcm/m/${now.id}` }, L(now.n))), h('h2.small', _('Points often used for', '常见不适常用穴')), chosen));
  }
  const aimAt = () => {
    const w = pins?.where?.[p[0]], [x, y, z] = (w || p[3]).slice(0, 3).map((q) => q / 1e4), n = w ? w.slice(3) : p[4], side = Math.abs(x) > 0.19, small = side && y < 0.87 || y < 0.12 || y > 1.5; let yaw = Math.atan2(n[0], n[2]); if (Math.abs(n[1]) > 75) yaw = z < -0.02 ? Math.PI - 0.4 : 0.4; body.aim({ yaw, pitch: n[1] > 60 ? 0.55 : n[1] < -60 ? -0.55 : 0.04, y, x, z: z * 0.5, fit: small ? 0.36 : 0.52 });
  };
  refit();
  if (body) {
    paint();
    (Pins ??= import('./meridians.js')).then(async ({ Meridians }) => { pins ??= new Meridians(body, cv); pins.cv = cv; pins.setSex(store.sex); pins.stars = new Set([...STARTERS, ...Object.keys(KNOWN).filter((_x, i) => i % 3 === 0)]); await pins.ready; if (api.live) { paint(); if (p && pins.where) aimAt(); } }).catch((e) => console.error(e));
    if (p) aimAt();
    else { const back = m && ['BL', 'GV', 'SI', 'TE'].includes(m.id), sideOn = m && ['GB'].includes(m.id); body.aim({ yaw: back ? Math.PI - 0.35 : sideOn ? 1.2 : m ? 0.4 : 0.42 }); }
  }
  const api = {
    live: true, title,
    frame: (mv) => pins?.labels(mv),
    pick: (q) => { const t = q && pins?.at(...q); if (t) go(`/tcm/p/${t.code}`); },
    sex: () => { pins?.setSex(store.sex).then(() => { if (!api.live) return; paint(); if (p) aimAt(); }); },
    hover: (q) => { const t = q && pins?.at(...q); stage.classList.toggle('can', !!t); capt(t ? pName(code.get(t.code)) : null); },
    close: () => { api.live = false; pins?.show(false); capt(null); },
  };
  return api;
}

// ---------- drawing helpers ----------
const NS = 'http://www.w3.org/2000/svg';
const s = (n, a = {}, ...k) => { const e = document.createElementNS(NS, n); for (const [x, v] of Object.entries(a)) { if (v == null) continue; if (x.startsWith('on')) e.addEventListener(x.slice(2), v); else e.setAttribute(x, v); } e.append(...k.flat(9).filter((x) => x != null)); return e; };
const tap = (label, on, fn) => ({ role: 'button', tabindex: 0, 'aria-label': label, 'aria-pressed': String(on), onclick: fn, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } } });
const at = (r, deg) => [200 + r * Math.sin((deg * Math.PI) / 180), 200 - r * Math.cos((deg * Math.PI) / 180)];
const page = (cur, t, lead, ...k) => h('div.page.tcm-page', h('header.page-top', tabs(cur), h('h1', { tabindex: -1 }, t), h('p.lead', lead)), ...k);
const disclaimer = () => h('p.fine', _('This section explains a traditional system. It does not diagnose. For new, strong or lasting symptoms, see a doctor.', '本栏目介绍传统理论，不能用来诊断。症状新发、严重或持续时，请看医生。'));

function bagua() {
  const box = h('div.dia'), info = h('div.dia-info', { 'aria-live': 'polite' }); let cur = 0;
  const draw = (focus) => {
    const t = TRIGRAMS[cur];
    const svg = s('svg', { viewBox: '0 0 400 400', class: 'bagua' }, s('circle', { cx: 200, cy: 200, r: 82, class: 'yang' }), s('path', { d: 'M200 118a82 82 0 0 1 0 164a41 41 0 0 1 0-82a41 41 0 0 0 0-82Z', class: 'yin' }), s('circle', { cx: 200, cy: 159, r: 11, class: 'yin' }), s('circle', { cx: 200, cy: 241, r: 11, class: 'yang' }), s('circle', { cx: 200, cy: 200, r: 82, class: 'ring' }),
      TRIGRAMS.map((g, i) => { const [x, y] = at(143, i * 45), [tx, ty] = at(184, i * 45); return s('g', { class: 'tri' + (i === cur ? ' on' : ''), ...tap(`${g.n[0]} ${g.n[1]}, ${L(g.is)}`, i === cur, () => { cur = i; draw(true); }) }, s('circle', { cx: x, cy: y, r: 33, class: 'hit' }), s('g', { transform: `translate(${x} ${y}) rotate(${i * 45})` }, g.l.map((v, j) => (v ? s('rect', { x: -21, y: 8 - j * 11, width: 42, height: 6 }) : [s('rect', { x: -21, y: 8 - j * 11, width: 18, height: 6 }), s('rect', { x: 3, y: 8 - j * 11, width: 18, height: 6 })]))), s('text', { x: tx, y: ty + 6, 'text-anchor': 'middle' }, L(g.n))); }));
    box.replaceChildren(svg, info); put(info, h('h3', `${L(t.n)} `, h('span', L(t.is))), h('dl.facts', h('div', h('dt', _('Direction', '方位')), h('dd', L(t.dir))), h('div', h('dt', _('Phase', '五行')), h('dd', L(PHASES[t.el].n))), h('div', h('dt', _('Body', '人体')), h('dd', t.to ? h('a', { href: '#' + t.to }, L(t.body)) : L(t.body)))), h('p.fine', _('Body links come from the Shuo Gua chapter of the Book of Changes. South is at the top, as on old Chinese compasses.', '人体对应出自《易传·说卦》。上方为南，与传统罗盘一致。')));
    if (focus) svg.querySelector('.tri.on').focus();
  };
  draw(); return box;
}
function phases() {
  const box = h('div.dia'), info = h('div.dia-info', { 'aria-live': 'polite' }); let cur = 'wood';
  const draw = (focus) => {
    const i0 = CYCLE.indexOf(cur), p = PHASES[cur], next = CYCLE[(i0 + 1) % 5], hold = CYCLE[(i0 + 2) % 5], from = CYCLE[(i0 + 4) % 5], by = CYCLE[(i0 + 3) % 5];
    const P = CYCLE.map((_k, i) => at(138, i * 72)), arc = (a, b) => { const r = 138, [x1, y1] = at(r, a + 17), [x2, y2] = at(r, b - 19); return `M${x1} ${y1}A${r} ${r} 0 0 1 ${x2} ${y2}`; }, seg = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return `M${a[0] + (dx / l) * 42} ${a[1] + (dy / l) * 42}L${b[0] - (dx / l) * 47} ${b[1] - (dy / l) * 47}`; };
    const svg = s('svg', { viewBox: '0 0 400 400', class: 'phases' }, s('defs', {}, ['a', 'b'].map((q) => s('marker', { id: 'mk' + q, viewBox: '0 0 10 10', refX: 6, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' }, s('path', { d: 'M0 0L10 5L0 10Z', class: 'mk' + q })))),
      CYCLE.map((k, i) => s('path', { d: arc(i * 72, i * 72 + 72), class: 'gen' + (k === cur || CYCLE[(i + 1) % 5] === cur ? ' on' : ''), 'marker-end': 'url(#mka)' })), CYCLE.map((k, i) => s('path', { d: seg(P[i], P[(i + 2) % 5]), class: 'ctl' + (k === cur || CYCLE[(i + 2) % 5] === cur ? ' on' : ''), 'marker-end': 'url(#mkb)' })),
      CYCLE.map((k, i) => s('g', { class: 'ph' + (k === cur ? ' on' : ''), ...tap(L(PHASES[k].n), k === cur, () => { cur = k; draw(true); }) }, s('circle', { cx: P[i][0], cy: P[i][1], r: k === cur ? 40 : 34, fill: PHASES[k].c }), s('text', { x: P[i][0], y: P[i][1] + 7, 'text-anchor': 'middle' }, L(PHASES[k].n)))));
    box.replaceChildren(svg, info); const nm = (k) => L(PHASES[k].n);
    const row = (t, v) => h('div', h('dt', t), h('dd', v));
    put(info, h('h3', L(p.n), ' ', h('span', `${L(p.zang)}${_(' and ', '、')}${L(p.fu).toLowerCase()}`)), h('p', _(`${nm(from)} feeds it, and it feeds ${nm(next).toLowerCase()}. It holds back ${nm(hold).toLowerCase()}, and ${nm(by).toLowerCase()} holds it back.`, `${nm(from)}生${nm(cur)}，${nm(cur)}生${nm(next)}；${nm(cur)}克${nm(hold)}，${nm(by)}克${nm(cur)}。`)),
      h('dl.facts', row(_('Season', '季节'), L(p.season)), row(_('Climate', '气候'), L(p.air)), row(_('Growth', '生化'), L(p.grow)), row(_('Taste', '味'), L(p.taste)), row(_('Opens to', '开窍'), L(p.sense)), row(_('Tissue', '形体'), L(p.tissue)), row(_('Emotion', '情志'), L(p.mood)), row(_('Colour', '色'), L(p.colour))));
    if (focus) svg.querySelector('.ph.on').focus();
  };
  draw(); return [box, h('p.key', h('i.k1'), _('Feeds', '相生'), h('i.k2'), _('Holds in check', '相克'))];
}
function theory() {
  return page('theory', _('How this system thinks', '中医怎么看人'), _('Two habits of mind run through everything: see the whole, and treat the pattern.', '两大核心思维：整体观念与辨证论治。'),
    h('section.two', h('div', h('h2', _('See the whole', '整体观念')), h('p', _('Body and mind, organs and meridians form one connected whole. People are also part of nature, so season, weather and place belong in the picture.', '人是内外相连的有机整体，形与神、脏腑与经络互相影响；人与自然、季节、环境也是一体，即“天人合一”。'))), h('div', h('h2', _('Treat the pattern', '辨证论治')), h('p', _('Look, listen, ask and feel. Sum the signs up as a pattern such as cold or heat, too much or too little. Then choose care for that pattern, not only for the name of the illness.', '先望、闻、问、切收集信息，归纳出“证”，如寒热、虚实、邪正关系，再据此定方药或调理方案，而不是只盯着病名。')), h('p', h('a', { href: '#/tcm/patterns' }, _('Try the pattern explorer', '试试辨证小工具'))))),
    h('section', h('h2', _('Yin and yang, and the eight trigrams', '阴阳与八卦')), h('p.lead', _('Two sides of one thing: each needs the other, limits it and turns into it. Health is a moving balance. Tap a trigram.', '同一事物的两面，互相依存、制约和转化，健康是动态平衡。点一个卦看看。')), bagua(), h('table.yy', h('thead', h('tr', h('th', _('Yin', '阴')), h('th', _('Yang', '阳')))), h('tbody', YINYANG.map(([a, b]) => h('tr', h('td', L(a)), h('td', L(b))))))),
    h('section', h('h2', _('Five phases', '五行')), h('p.lead', _('A model of cycles, linking organs, seasons and emotions. Tap a phase.', '用木火土金水的生克关系，类比脏腑互动和自然节律。点一行看看。')), phases()),
    h('section', h('h2', _('Organs in TCM and in anatomy', '藏象与解剖')), h('p.lead', _('The same word can mean two things. A TCM organ is a group of functions, not only the lump of tissue.', '同一个名字，含义不同。中医的“脏”是一组功能，不等于解剖上的那个器官。')), h('div.zang', CYCLE.map((k) => { const p = PHASES[k]; return h('article', { style: `--c:${p.c}` }, h('h3', L(p.zang), h('span', _(`paired with ${p.fu[0].toLowerCase()}`, `与${p.fu[1]}相表里`))), h('dl', h('div', h('dt', _('In TCM', '中医')), h('dd', L(p.does) + _('.', '。'))), h('div', h('dt', _('In anatomy', '解剖学')), h('dd', L(p.now)))), h('p.lk', h('a', { href: `#/organ/${p.organ}` }, _('See it in 3D', '看 3D 解剖')), h('a', { href: `#/tcm/m/${MERIDIANS.find((m) => m.el === k && m.organ === p.organ).id}` }, _('See its meridian', '看它的经脉')))); })), h('p', _('Six hollow fu organs (gallbladder, small intestine, stomach, large intestine, bladder and triple energiser) receive, digest and pass on. A third group, the extraordinary organs, holds the brain, marrow, bones, vessels, gallbladder and womb.', '六腑（胆、小肠、胃、大肠、膀胱、三焦）主受盛和传化；奇恒之腑包括脑、髓、骨、脉、胆和女子胞。'))),
    h('section', h('h2', _('Essence, qi, blood, fluids and spirit', '精、气、血、津液、神')), h('dl.basics', BASICS.map((b) => h('div', h('dt', L(b.n)), h('dd', L(b.t), h('span', _('Tied to: ', '相关脏腑：') + L(b.root))))))),
    h('section', h('h2', _('Meridians', '经络')), h('p', _('Twelve paired meridians, plus two along the midline, are pictured as a network carrying qi and blood and joining inside to outside. Acupuncture, moxibustion and tuina massage are planned on this map.', '十二正经加任督二脉，被看作运行气血、沟通内外的网络，是针灸、推拿等外治法的依据。')), h('p', h('a.btn', { href: '#/tcm' }, _('Open the point map', '打开穴位图')))),
    h('section', h('h2', _('What upsets the balance', '病因与病机')), h('dl.basics', CAUSES.map((b) => h('div', h('dt', L(b.n)), h('dd', L(b.t)))))),
    h('section', h('h2', _('What the evidence says', '科学证据怎么说')), h('dl.basics', EVIDENCE.map(([n, t]) => h('div', h('dt', L(n)), h('dd', L(t))))), h('p', _('Tell your doctor or pharmacist about any herbs you take, above all if you are pregnant, take blood thinners or have kidney or liver disease.', '服用中草药请告诉医生或药师，怀孕、服用抗凝药或有肝肾疾病时尤其重要。'))),
    sources(TCM_SRC), disclaimer());
}
function patterns() {
  const on = new Set(), out = h('div.pat-out', { 'aria-live': 'polite' });
  const AX = [['ext', 'int', ['Surface', '表'], ['Interior', '里']], ['cold', 'heat', ['Cold', '寒'], ['Heat', '热']], ['def', 'exc', ['Too little', '虚'], ['Too much', '实']]];
  function draw() {
    const sum = { ext: 0, int: 0, cold: 0, heat: 0, def: 0, exc: 0 }; for (const g of SIGNS) for (const [id, , w] of g.s) if (on.has(id)) for (const k in w) sum[k] += w[k];
    if (on.size) sum.int = Math.max(0, on.size * 1.4 - sum.ext * 1.6);
    if (on.size < 3) return put(out, h('h2', _('Your pattern', '归纳结果')), h('p', _(`Pick at least three signs that fit you now. ${on.size} chosen.`, `至少选三项符合你现在情况的表现，已选 ${on.size} 项。`)), h('div.axes', AX.map(axis(sum))));
    const hits = PATTERNS.map((p) => { const n = p.k.filter((x) => on.has(x)).length; return { p, n, s: p.must && !p.must.some((x) => on.has(x)) ? 0 : (n / p.k.length) * 0.6 + (n / on.size) * 0.4 }; }).filter((x) => x.n >= 2 || (x.p.must && x.n >= 1 && on.size <= 4)).sort((a, b) => b.s - a.s).filter((x, i, a) => x.s > 0.3 && x.s > a[0].s * 0.72).slice(0, 2);
    put(out, h('h2', _('Your pattern', '归纳结果')), h('div.axes', AX.map(axis(sum))), hits.length ? hits.map(({ p }) => h('article.hitp', h('h3', L(p.n)), h('p', L(p.t)), h('p', L(p.do)), h('div.pts.row', p.p.map(pLink)))) : h('p', _('These signs do not point to one common pattern. Real practice often finds mixed ones.', '这些表现不集中指向某个常见证型；临床上常见兼夹证。')), h('p.fine', _('A learning aid with simple rules. A practitioner also reads your pulse and tongue.', '这是按简单规则做的学习工具；医师还要诊脉、看舌。')));
  }
  const axis = (sum) => ([a, b, na, nb]) => { const t = sum[a] + sum[b], v = t ? (sum[b] / t) * 100 : 50; return h('div.axis', h('span', L(na)), h('div', { role: 'img', 'aria-label': `${L(na)} ${Math.round(100 - v)}%, ${L(nb)} ${Math.round(v)}%` }, h('i', { style: `left:${v}%` })), h('span', L(nb))); };
  const chip = ([id, n]) => { const b = h('button.chip', { type: 'button', 'aria-pressed': 'false', onclick: () => { on.has(id) ? on.delete(id) : on.add(id); b.setAttribute('aria-pressed', String(on.has(id))); draw(); } }, L(n)); return b; };
  draw();
  return page('patterns', _('Pattern explorer', '辨证小工具'), _('Pick the signs that fit you now, and see how the tradition would sort them.', '选出符合你现在情况的表现，看看中医会怎样归纳。'),
    h('section.warn.slim', h('p', _('Chest pain, trouble breathing, one-sided weakness, fainting or heavy bleeding are emergencies.', '胸痛、呼吸困难、一侧无力、晕厥或大出血属于急症。'), ' ', h('a', { href: `tel:${region().num}` }, _(`Call ${region().num}`, `拨打 ${region().num}`)))),
    h('div.split', h('div', SIGNS.map((g) => h('section.signs', h('h2', L(g.g)), h('div.chips', g.s.map(chip))))), out),
    h('section', h('h2', _('The four examinations', '四诊')), h('dl.basics', METHODS.map(([a, b, t]) => h('div', h('dt', _(a, b)), h('dd', L(t)))))),
    h('section', h('h2', _('Eight principles', '八纲')), h('p', _('Surface or interior tells you how deep. Cold or heat tells you its nature. Too little or too much weighs the body\'s strength against the trouble. Yin and yang sum up the rest.', '表里辨深浅，寒热辨性质，虚实辨邪正盛衰，阴阳是总纲。'))), disclaimer());
}
const SCALE = [['Never', '没有'], ['Rarely', '很少'], ['Sometimes', '有时'], ['Often', '经常'], ['Always', '总是']];
function types() {
  const ans = {}, out = h('div', { 'aria-live': 'polite' }), form = h('ol.qz'), prog = h('p.prog');
  const typeCard = (t, tag) => h('article.type', h('h3', L(t.n), tag ? h('span', tag) : null), h('p', L(t.look) + _('.', '。')), h('p', L(t.do)), h('div.pts.row', t.p.map(pLink)));
  const count = () => { prog.textContent = _(`${Object.keys(ans).length} of ${QUIZ.length} answered`, `已答 ${Object.keys(ans).length} / ${QUIZ.length} 题`); };
  const show = (r) => {
    const T = (id) => TYPES.find((t) => t.id === id), lean = Object.entries(r.s).filter(([k, v]) => k !== 'bal' && v >= 40).sort((a, b) => b[1] - a[1]), even = r.s.bal >= 60 && !lean.length;
    put(out, h('section.result', h('h2', _('Your result', '你的结果')), h('p.fine', new Date(r.t).toLocaleDateString(store.lang === 'zh' ? 'zh-CN' : 'en-AU')), h('div.bars', TYPES.map((t) => h('div', h('span', L(t.n)), h('div', h('i', { style: `width:${r.s[t.id]}%`, class: t.id !== 'bal' && r.s[t.id] >= 40 ? 'hi' : null })), h('b', r.s[t.id])))), (even || !lean.length ? [typeCard(T('bal'))] : lean.slice(0, 2).map(([k], i) => typeCard(T(k), i ? _('Also', '兼有') : _('Main leaning', '主要倾向')))), h('button.tool', { type: 'button', onclick: () => { delete store.type; save(); put(out); } }, _('Clear result', '清除结果'))));
  };
  put(form, ...QUIZ.map(([, q], i) => h('li', h('fieldset', h('legend', L(q)), h('div.scale', SCALE.map((n, v) => h('label', h('input', { type: 'radio', name: 'q' + i, value: v, onchange: () => { ans[i] = v; count(); } }), h('span', L(n)))))))));
  const done = () => { const miss = QUIZ.findIndex((_q, i) => ans[i] === undefined); if (miss >= 0) { const f = form.children[miss]; f.scrollIntoView({ behavior: 'smooth', block: 'center' }); f.querySelector('input').focus({ preventScroll: true }); f.classList.add('miss'); setTimeout(() => f.classList.remove('miss'), 1600); return; } const sc = {}; QUIZ.forEach(([k], i) => { sc[k] = (sc[k] || 0) + ans[i]; }); for (const k in sc) sc[k] = Math.round((sc[k] / 8) * 100); store.type = { t: Date.now(), s: sc }; save(); show(store.type); out.scrollIntoView({ behavior: 'smooth' }); };
  count(); if (store.type) show(store.type);
  return page('types', _('What is your constitution?', '你是哪种体质？'), _('Eighteen questions about the past year. Your answers stay on this device.', '18 个问题，回想过去一年的情况。答案只保存在本机。'), out,
    h('section', h('h2', _('Questions', '问卷')), form, h('div.tools', h('button.btn', { type: 'button', onclick: done }, _('See my result', '查看结果')), prog), h('p.fine', _('The nine types follow the Chinese national standard GB/T 46939—2025. The questions here are a short set of our own, not the official 27-item form. A score of 40 or more counts as a leaning.', '九种体质依据国家标准 GB/T 46939—2025《中医体质分类与判定》。这里的问题是本站自编的简化版，不是官方 27 题问卷；40 分及以上视为有倾向。'))),
    h('section', h('h2', _('All nine types', '九种体质')), h('div.types', TYPES.map((t) => typeCard(t)))), disclaimer());
}
// Sun's ecliptic longitude, good to about 0.01 degrees.
function sunLon(d) { const T = (d / 864e5 + 2440587.5 - 2451545) / 36525, r = Math.PI / 180, M = (357.52911 + 35999.05029 * T) * r, l = 280.46646 + 36000.76983 * T + (1.914602 - 0.004817 * T) * Math.sin(M) + 0.019993 * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M) - 0.00569 - 0.00478 * Math.sin((125.04 - 1934.136 * T) * r); return ((l % 360) + 360) % 360; }
const termAt = (d) => Math.floor((((sunLon(d) - 315 + 360) % 360) + 1e-6) / 15);
function nextTerm(d) { const n = termAt(d); let a = d, b = d + 17 * 864e5; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; termAt(m) === n ? (a = m) : (b = m); } return b; }
function seasons() {
  const now = Date.now(), n = termAt(now), nx = nextTerm(now), south = ['au', 'nz'].includes(region().id), si = (Math.floor(n / 6) + (south ? 2 : 0)) % 4, S = SEASONS[si], hr = nowHour(); let pick = MERIDIANS.findIndex((m) => m.h === hr);
  const box = h('div.dia'), info = h('div.dia-info', { 'aria-live': 'polite' });
  const draw = (focus) => {
    const twelve = MERIDIANS.filter((m) => m.h !== null), m = MERIDIANS[pick], w = (a, b, r0, r1) => { const [x1, y1] = at(r1, a), [x2, y2] = at(r1, b), [x3, y3] = at(r0, b), [x4, y4] = at(r0, a); return `M${x1} ${y1}A${r1} ${r1} 0 0 1 ${x2} ${y2}L${x3} ${y3}A${r0} ${r0} 0 0 0 ${x4} ${y4}Z`; }, d = new Date(), ang = ((d.getHours() + d.getMinutes() / 60) / 24) * 360;
    const svg = s('svg', { viewBox: '0 0 400 400', class: 'clock' }, twelve.map((x) => { const a = (x.h / 24) * 360, mid = a + 15, [tx, ty] = at(130, mid), [hx, hy] = at(190, a); return s('g', { class: 'hr' + (x === m ? ' on' : ''), ...tap(`${L(x.n)} ${hourText(x.h)}`, x === m, () => { pick = MERIDIANS.indexOf(x); draw(true); }) }, s('path', { d: w(a + 0.8, a + 29.2, 88, 172), style: `--c:${PHASES[x.el].c}` }), s('text', { x: tx, y: ty + 5, 'text-anchor': 'middle' }, store.lang === 'zh' ? x.n[1].replace('经', '') : x.id), s('text', { x: hx, y: hy + 5, 'text-anchor': 'middle', class: 'h' }, x.h)); }), (() => { const [x, y] = at(80, ang); return [s('line', { x1: 200, y1: 200, x2: x, y2: y, class: 'hand' }), s('circle', { cx: 200, cy: 200, r: 6, class: 'hub' })]; })());
    box.replaceChildren(svg, info); put(info, h('h3', L(m.n), ' ', h('span', hourText(m.h))), h('p', L(m.care) + _('.', '。')), h('p', h('a', { href: `#/tcm/m/${m.id}` }, _('See this meridian on the figure', '在铜人上看这条经脉'))), h('p.fine', _('The body does keep a 24-hour clock, but this organ-by-organ timetable is tradition, not measured fact.', '人体确有昼夜节律，但按脏腑分时辰的说法属于传统，并非实测结论。')));
    if (focus) svg.querySelector('.hr.on').focus();
  };
  draw();
  const date = (t) => new Date(t).toLocaleDateString(store.lang === 'zh' ? 'zh-CN' : 'en-AU', { day: 'numeric', month: 'long' });
  return page('seasons', _('Living with the seasons', '顺应四时'), _('Prevention first: adjust sleep, food and activity before trouble starts.', '治未病：在不适出现之前，先调好作息、饮食和活动。'),
    h('section.season', { style: `--c:${PHASES[S.el].c}` }, h('div', h('p.big', L(S.n)), h('p', _(`Its word is “${S.word[0].toLowerCase()}”.`, `${S.n[1]}主“${S.word[1]}”。`))), h('div', h('h2', _('Right now where you are', '你那里的当下')), h('p', L(S.t)), h('p', L(S.eat)), h('p.term', _('Solar term: ', '节气：'), h('strong', L(TERMS[n])), _(`. Next, ${L(TERMS[(n + 1) % 24])} on ${date(nx)}.`, `，${date(nx)}交${TERMS[(n + 1) % 24][1]}。`)), south ? h('p.fine', _('Solar terms were named in northern China. South of the equator the seasons run opposite, so the advice above follows your local season.', '节气名称来自中国北方；南半球季节相反，所以上面的建议按你当地的季节给出。')) : null)),
    h('section', h('h2', _('The twelve double hours', '子午流注')), h('p.lead', _('Each two-hour block is paired with one meridian. Tap a block.', '十二时辰各配一条经脉，点一格看看。')), box),
    h('section', h('h2', _('Four seasons', '四季养生')), h('div.four', SEASONS.map((x) => h('article', { style: `--c:${PHASES[x.el].c}`, class: x === S ? 'on' : null }, h('h3', L(x.n), h('span', L(x.word))), h('p', L(x.t)), h('p', L(x.eat)))))), disclaimer());
}
export const TCM_PAGES = { theory: { n: ['TCM theory', '中医理论'], draw: theory }, patterns: { n: ['Pattern explorer', '辨证小工具'], draw: patterns }, types: { n: ['Constitution', '体质'], draw: types }, seasons: { n: ['Seasons', '顺应四时'], draw: seasons } };
export const TCM_INDEX = () => [
  { k: 'tcm', id: 'tcm', n: ['Meridians and points', '经络与穴位'], s: 'acupuncture tcm chinese medicine 针灸 穴位图', d: ['', ''] },
  ...Object.entries(TCM_PAGES).map(([id, p]) => ({ k: 'tcm', id: 'tcm/' + id, n: p.n, s: { theory: 'yin yang bagua five elements qi 阴阳 八卦 五行 藏象 气血', patterns: '辨证 寒热 虚实 望闻问切', types: '气虚 阳虚 阴虚 痰湿 湿热 血瘀 气郁 特禀', seasons: '节气 子午流注 养生 clock' }[id], d: ['', ''] })),
  ...MERIDIANS.map((m) => ({ k: 'tcm', id: `tcm/m/${m.id}`, n: [`${m.n[0]}${m.n[0].includes('vessel') ? '' : ' meridian'}`, zhName(m)], s: `${m.id} ${m.n[1]}`, d: m.care })),
  ...POINTS.map((p) => ({ k: 'point', id: `tcm/p/${p[0]}`, n: [`${p[2]} ${p[0]}`, p[1]], s: `${p[0]} ${p[2]}`, d: KNOWN[p[0]]?.use || ['', ''] })),
];
