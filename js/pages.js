// Guides index, first aid, my body, about, search.
import { h, put, L, _, other, icon, store, save, toast, go, share, saveButton, sources, region, withNum, download, toggleSave } from './core.js';
import { PAIN } from './data/pain.js';
import { MUSCLES } from './data/muscles.js';
import { ORGANS, BONES } from './data/organs.js';
import { MOVES, ROUTINES } from './data/moves.js';
import { TCM_INDEX } from './tcm.js';
import { AID, REGIONS } from './data/aid.js';

const page = (t, lead, ...k) => h('div.page', h('header.page-top', h('h1', { tabindex: -1 }, t), lead ? h('p.lead', lead) : null), ...k);
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const fmt = (d) => new Date(d + 'T12:00').toLocaleDateString(store.lang === 'zh' ? 'zh-CN' : 'en-AU', { day: 'numeric', month: 'short', year: 'numeric' });

// ---------- everything, for the index and search ----------
export const INDEX = () => [
  ...PAIN.map((x) => ({ k: 'pain', id: `pain/${x.id}`, n: x.n, s: x.syn + ' ' + x.causes.flat(2).join(' '), d: x.hook })),
  ...MUSCLES.map((x) => ({ k: 'muscle', id: `muscle/${x.id}`, n: x.n, s: x.syn, d: x.job })),
  ...ORGANS.map((x) => ({ k: 'organ', id: `organ/${x.id}`, n: x.n, s: x.syn, d: x.job })),
  ...BONES.map((x) => ({ k: 'bone', id: `bone/${x.id}`, n: x.n, s: '', d: x.f })),
  ...Object.values(MOVES).map((x) => ({ k: 'move', id: `move/${x.id}`, n: x.n, s: x.kind, d: x.how[0] })),
  ...AID.map((x) => ({ k: 'aid', id: `aid/${x.id}`, n: x.n, s: '', d: x.d })),
  ...TCM_INDEX(),
];
export const KINDS = { pain: ['Pain', '疼痛'], muscle: ['Muscles', '肌肉'], organ: ['Organs', '器官'], bone: ['Bones', '骨骼'], move: ['Moves', '动作'], aid: ['First aid', '急救'], tcm: ['Chinese medicine', '中医'], point: ['Acupuncture points', '穴位'] };

export function guides() {
  const all = INDEX();
  return page(_('All guides', '全部指南'), _(`${all.length} pages, all free, all readable offline.`, `共 ${all.length} 篇，全部免费，离线也能看。`),
    h('nav.jump', { 'aria-label': _('Sections', '分类') }, Object.entries(KINDS).map(([k, n]) => h('button.chip', { type: 'button', onclick: () => document.getElementById('g-' + k).scrollIntoView({ behavior: 'smooth' }) }, L(n)))),
    Object.entries(KINDS).map(([k, n]) => h('section.index', { id: 'g-' + k }, h('h2', L(n)), h('ul', all.filter((x) => x.k === k).map((x) => h('li', h('a', { href: `#/${x.id}` }, h('strong', L(x.n)), h('span', other(x.n)))))))));
}

// ---------- first aid ----------
function regionPick() {
  return h('select', { 'aria-label': _('Where are you?', '你在哪里？'), onchange: (e) => { store.region = e.target.value; save(); dispatchEvent(new Event('bs:refresh')); } }, REGIONS.map((r) => h('option', { value: r.id, selected: r.id === store.region }, `${L(r.n)} ${r.num}`)));
}
const bigCall = () => h('div.callbar', h('a.btn.red.big', { href: `tel:${region().num}` }, icon('phone'), _(`Call ${region().num}`, `拨打 ${region().num}`)), h('label', h('span', _('Emergency number for', '急救电话所在地')), regionPick()));
export function aidList() {
  const card = (a) => h('a.aid-row', { href: `#/aid/${a.id}` }, h('strong', L(a.n)), h('span', L(a.d)));
  return page(_('First aid', '急救'), _('Open the card, put the phone down beside you, and follow the steps.', '打开卡片，把手机放在旁边，照着步骤做。'), bigCall(),
    h('section', h('h2', _('Life-threatening', '危及生命')), h('div.aid-grid.hot', AID.filter((a) => a.hot).map(card))), h('section', h('h2', _('Other injuries and illness', '其他伤病')), h('div.aid-grid', AID.filter((a) => !a.hot).map(card))),
    h('p.fine', _('These cards remind you what to do. A first aid course teaches you how it feels to do it.', '卡片能提醒你该做什么，参加急救培训才能真正学会。')));
}
export function aidCard(id) {
  const a = AID.find((x) => x.id === id); if (!a) return null;
  const steps = a.steps.map((s, i) => (store.region === 'au' && a.au?.[i]) || s);
  return h('div.page.narrow.aid', h('a.backlink', { href: '#/aid' }, icon('back'), _('All first aid', '全部急救')),
    h('header.page-top', h('h1', { tabindex: -1 }, L(a.n)), h('p.alt', other(a.n)), h('p.lead', L(a.d))), a.hot ? bigCall() : null, a.metro ? metronome() : null,
    h('ol.steps.big', steps.map((s) => h('li', withNum(L(s))))),
    a.extra ? h('section', h('h2', L(a.extra[0])), h('ol.steps.big', a.extra[1].map((s) => h('li', L(s))))) : null,
    h('section.never', h('h2', _('Do not', '不要这样做')), h('ul', a.never.map((s) => h('li', L(s))))), a.hot ? null : bigCall(),
    h('div.tools', saveButton('aid/' + id), h('button.tool', { type: 'button', onclick: () => share(L(a.n)) }, icon('share'), _('Share', '分享'))), sources(a.src));
}
function metronome() {
  let ctx, timer, n = 0, on = false, next = 0; const BPM = 110;
  const dot = h('div.beat', h('b', '30')), msg = h('p', _('Press in time with the beat: 110 a minute.', '跟着节拍按压：每分钟 110 次。'));
  const btn = h('button.btn', { type: 'button', onclick: toggle });
  const box = h('section.metro', h('h2', _('CPR beat', '按压节拍器')), dot, h('div', msg, btn));
  const label = () => btn.replaceChildren(icon(on ? 'pause' : 'play'), on ? _('Stop the beat', '停止节拍') : _('Start the beat', '开始节拍'));
  function tone(t, f) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.1); }
  function loop() {
    if (!box.isConnected) return stop();
    while (next < ctx.currentTime + 0.12) {
      n = (n % 30) + 1; const k = n, t = next; tone(t, k === 30 ? 1320 : 880);
      setTimeout(() => { if (!on) return; dot.firstChild.textContent = k; dot.classList.remove('hit'); void dot.offsetWidth; dot.classList.add('hit'); msg.textContent = k >= 28 ? _('At 30: two breaths if you are trained, or keep pushing.', '到 30 次：受过训练就吹两口气，否则继续按压。') : _('Hard and fast, 5 to 6 cm deep. Let the chest rise.', '用力、快速，深 5 到 6 厘米，让胸廓回弹。'); }, Math.max(0, (t - ctx.currentTime) * 1000));
      next += 60 / BPM;
    }
  }
  function stop() { on = false; clearInterval(timer); ctx?.close(); ctx = null; label(); }
  function toggle() { if (on) return stop(); const A = window.AudioContext || window.webkitAudioContext; ctx = new A(); on = true; n = 0; next = ctx.currentTime + 0.1; timer = setInterval(loop, 30); label(); }
  label(); return box;
}

// ---------- my body ----------
const ME = [['', ['Diary', '日记']], ['numbers', ['Numbers', '身体数据']], ['card', ['Emergency card', '急救卡']], ['settings', ['Settings', '设置']]];
const meNav = (cur) => h('nav.subnav', { 'aria-label': _('My health', '我的') }, ME.map(([id, n]) => h('a', { href: '#/me' + (id ? '/' + id : ''), 'aria-current': id === cur ? 'page' : null }, L(n))));
const SIDE = { '': ['Both or middle', '两侧或中间'], l: ['Left', '左侧'], r: ['Right', '右侧'] };
const areaName = (id) => L(PAIN.find((p) => p.id === id)?.n || [id, id]);

export function me(sub, query) {
  if (sub === 'numbers') return numbers(); if (sub === 'card') return card(); if (sub === 'settings') return settings();
  let area = query.get('log') || store.log.at(-1)?.a || 'lowerback', score = 4;
  const chartBox = h('div'), listBox = h('div');
  const val = h('output', score);
  const range = h('input', { type: 'range', min: '0', max: '10', step: '1', value: String(score), id: 'score', oninput: (e) => { score = +e.target.value; val.textContent = score; word.textContent = L(words[score]); } });
  const words = [['No pain', '不疼'], ['Barely there', '几乎没感觉'], ['Mild', '轻微'], ['Mild', '轻微'], ['Noticeable', '明显'], ['Moderate', '中等'], ['Hard to ignore', '难以忽视'], ['Strong', '较强'], ['Intense', '强烈'], ['Severe', '剧烈'], ['Worst possible', '最剧烈']];
  const word = h('span.word', L(words[score]));
  const areaSel = h('select', { id: 'area', onchange: (e) => { area = e.target.value; draw(); } }, PAIN.map((p) => h('option', { value: p.id, selected: p.id === area }, L(p.n))));
  const sideSel = h('select', { id: 'side' }, Object.entries(SIDE).map(([k, v]) => h('option', { value: k }, L(v))));
  const date = h('input', { type: 'date', id: 'date', value: today(), max: today() });
  const note = h('input', { type: 'text', id: 'note', maxlength: '200', placeholder: _('What were you doing? What helped?', '当时在做什么？什么方法有用？') });
  const form = h('form.log', { onsubmit: (e) => { e.preventDefault(); if (!date.value) return; store.log.push({ a: area, s: sideSel.value, v: score, d: date.value, n: note.value.trim(), t: Date.now() }); store.log.sort((x, y) => (x.d === y.d ? x.t - y.t : x.d < y.d ? -1 : 1)); if (!save()) toast(_('Could not save. Your browser storage is off or full.', '保存失败，浏览器存储已关闭或已满。')); else toast(_('Entry saved', '已保存')); note.value = ''; draw(); } },
    h('div.f', h('label', { for: 'area' }, _('Where', '部位')), areaSel), h('div.f', h('label', { for: 'side' }, _('Side', '哪一侧')), sideSel), h('div.f', h('label', { for: 'date' }, _('Day', '日期')), date),
    h('div.f.wide', h('label', { for: 'score' }, _('How strong, 0 to 10', '疼痛程度，0 到 10')), h('div.score', range, val, word)), h('div.f.wide', h('label', { for: 'note' }, _('Note', '备注')), note), h('button.btn', { type: 'submit' }, _('Save entry', '保存记录')));
  function draw() {
    const mine = store.log.filter((x) => x.a === area); put(chartBox, mine.length > 1 ? chart(mine.slice(-30), areaName(area)) : h('p.empty', mine.length ? _(`One entry for ${areaName(area).toLowerCase()}. Add another and a chart appears.`, `“${areaName(area)}”已有一条记录，再加一条就会出现图表。`) : _(`Nothing logged for ${areaName(area).toLowerCase()} yet.`, `“${areaName(area)}”还没有记录。`)));
    const rows = [...store.log].reverse();
    put(listBox, rows.length ? h('div', h('div.tools', h('button.tool', { type: 'button', onclick: report }, _('Print for my doctor', '打印给医生看')), h('button.tool', { type: 'button', onclick: csv }, _('Export as CSV', '导出 CSV'))),
      h('div.tablewrap', h('table', h('thead', h('tr', [_('Day', '日期'), _('Where', '部位'), _('Score', '评分'), _('Note', '备注'), ''].map((x) => h('th', x)))), h('tbody', rows.slice(0, 60).map((r) => h('tr', h('td', fmt(r.d)), h('td', areaName(r.a) + (r.s ? _(', ', '，') + L(SIDE[r.s]).toLowerCase() : '')), h('td.n', r.v), h('td', r.n), h('td', h('button.icon', { type: 'button', 'aria-label': _('Delete entry', '删除记录'), onclick: () => { const i = store.log.indexOf(r); store.log.splice(i, 1); save(); draw(); toast(_('Entry deleted', '已删除'), { label: _('Undo', '撤销'), go: () => { store.log.splice(i, 0, r); save(); draw(); } }); } }, icon('trash')))))))) ) : null);
  }
  function csv() { const q = (x) => `"${String(/^[=+\-@]/.test(x) ? "'" + x : x).replaceAll('"', '""')}"`; download('bodyscan-diary.csv', '\ufeff' + [['date', 'area', 'side', 'score', 'note'], ...store.log.map((r) => [r.d, areaName(r.a), L(SIDE[r.s]), r.v, r.n])].map((r) => r.map(q).join(',')).join('\n'), 'text/csv'); }
  function report() { document.body.classList.add('printing'); addEventListener('afterprint', () => document.body.classList.remove('printing'), { once: true }); print(); }
  draw();
  const all = INDEX(), sv = h('div');
  const drawSaved = () => { const saved = store.saved.map((id) => all.find((x) => x.id === id)).filter(Boolean); put(sv, saved.length ? h('ul.saved', saved.map((x) => h('li', h('a', { href: `#/${x.id}` }, h('strong', L(x.n)), h('span', L(KINDS[x.k]))), h('button.icon', { type: 'button', 'aria-label': _('Remove from saved', '取消收藏') + ' ' + L(x.n), onclick: () => { toggleSave(x.id); drawSaved(); } }, icon('close'))))) : h('p.empty', _('Tap Save on any guide and it shows up here.', '在任意指南里点“收藏”，就会出现在这里。'))); };
  drawSaved();
  return page(_('My health', '我的'), _('Kept on this device only. Nothing is sent anywhere.', '只保存在这台设备上，不会上传。'), meNav(''), h('section.diary', h('h2', _('Pain diary', '疼痛日记')), form, h('div.log-out', chartBox)), h('section', listBox), h('section.noprint', h('h2', _('Saved guides', '收藏的指南')), sv));
}
function chart(rows, name) {
  const W = 640, H = 220, l = 30, r = 14, t = 14, b = 30, NS = 'http://www.w3.org/2000/svg';
  const s = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p?.append(e); return e; };
  const t0 = +new Date(rows[0].d), t1 = +new Date(rows.at(-1).d), same = t0 === t1;
  const X = (x, i) => l + (same ? i / (rows.length - 1) : (+new Date(x.d) - t0) / (t1 - t0)) * (W - l - r), Y = (v) => t + (1 - v / 10) * (H - t - b);
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': _(`${name}: pain score over time, from ${rows[0].v} to ${rows.at(-1).v}`, `${name}：疼痛评分变化，从 ${rows[0].v} 到 ${rows.at(-1).v}`) });
  for (const v of [0, 5, 10]) { s('line', { x1: l, x2: W - r, y1: Y(v), y2: Y(v), class: 'grid' }, svg); s('text', { x: l - 8, y: Y(v) + 4, 'text-anchor': 'end' }, svg).textContent = v; }
  s('text', { x: l, y: H - 8 }, svg).textContent = fmt(rows[0].d); if (!same) s('text', { x: W - r, y: H - 8, 'text-anchor': 'end' }, svg).textContent = fmt(rows.at(-1).d);
  s('path', { d: 'M' + rows.map((x, i) => `${X(x, i).toFixed(1)},${Y(x.v).toFixed(1)}`).join('L'), class: 'line' }, svg);
  const tip = h('div.tip', { hidden: true });
  rows.forEach((x, i) => { const c = s('circle', { cx: X(x, i), cy: Y(x.v), r: 5, class: 'dot' }, svg), hit = s('circle', { cx: X(x, i), cy: Y(x.v), r: 14, fill: 'transparent', tabindex: 0 }, svg); const on = () => { tip.hidden = false; tip.replaceChildren(h('strong', `${x.v}/10`), h('span', fmt(x.d)), x.n ? h('span', x.n) : ''); tip.style.left = Math.min(82, Math.max(12, (X(x, i) / W) * 100)) + '%'; tip.style.top = (Y(x.v) / H) * 100 + '%'; c.setAttribute('r', 7); }, off = () => { tip.hidden = true; c.setAttribute('r', 5); }; hit.addEventListener('pointerenter', on); hit.addEventListener('pointerleave', off); hit.addEventListener('focus', on); hit.addEventListener('blur', off); });
  return h('figure.chartbox', h('figcaption', h('strong', name), ' ', _('pain score, 0 to 10', '疼痛评分，0 到 10')), h('div.chartwrap', svg, tip));
}
function numbers() {
  const n = (store.nums ??= {}); const im = () => store.units === 'imperial';
  const out = h('div.results', { 'aria-live': 'polite' });
  const inp = (k, label, unit, conv, lo, hi) => { const show = n[k] ? +(n[k] / conv()).toFixed(1) : ''; return h('div.f', h('label', { for: 'n-' + k }, `${label}${unit() ? ` (${unit()})` : ''}`), h('input', { id: 'n-' + k, type: 'number', inputmode: 'decimal', step: 'any', value: String(show), oninput: (e) => { const v = parseFloat(e.target.value) * conv(); n[k] = v >= lo && v <= hi ? v : null; save(); draw(); } })); };
  const one = () => 1, cm = () => (im() ? 2.54 : 1), kg = () => (im() ? 0.45359 : 1), len = () => (im() ? _('inches', '英寸') : _('cm', '厘米')), wt = () => (im() ? _('pounds', '磅') : _('kg', '公斤'));
  const scale = (v, stops, words) => { const lo = stops[0], hi = stops.at(-1), i = Math.max(0, stops.slice(1, -1).filter((s) => v >= s).length); return h('div.scale', h('div.scale-bar', { style: `grid-template-columns:${stops.slice(1).map((s, j) => `${(s - stops[j]) * 100}fr`).join(' ')}` }, words.map((w, j) => h('i', { class: j === i ? 'on' : null }, h('span', L(w))))), h('b', { style: `left:${Math.min(100, Math.max(0, ((v - lo) / (hi - lo)) * 100))}%` })); };
  function draw() {
    const bmi = n.h && n.w ? n.w / (n.h / 100) ** 2 : 0, wht = n.h && n.c ? n.c / n.h : 0, max = n.a ? 208 - 0.7 * n.a : 0; const adult = !n.a || n.a >= 18;
    const cnScale = [14, 18.5, 24, 28, 40], who = [14, 18.5, 25, 30, 40], w4 = [['Low', '偏低'], ['Healthy', '正常'], ['Overweight', '超重'], ['Obese', '肥胖']];
    const useCN = (n.ref ?? (['cn', 'hk', 'tw', 'mo', 'sg', 'my'].includes(store.region) || store.lang === 'zh' ? 'cn' : 'who')) === 'cn';
    put(out, 
      bmi && adult ? h('section.res', h('h2', _('Body mass index', '身体质量指数 BMI')), h('p.big', bmi.toFixed(1)), scale(bmi, useCN ? cnScale : who, w4), h('div.seg', [['who', _('WHO cut-offs', '世卫标准')], ['cn', _('Chinese cut-offs', '中国标准')]].map(([k, t]) => h('button', { type: 'button', 'aria-pressed': String((useCN ? 'cn' : 'who') === k), onclick: () => { n.ref = k; save(); draw(); } }, t))), h('p.fine', _('Risk starts at a lower BMI for many people of Asian background, which is why China uses 24 and 28. BMI cannot tell muscle from fat and does not apply in pregnancy.', '许多亚洲人在较低 BMI 时风险就会上升，所以中国标准采用 24 和 28。BMI 分不清肌肉和脂肪，也不适用于孕期。'))) : null,
      wht && adult ? h('section.res', h('h2', _('Waist to height', '腰围身高比')), h('p.big', wht.toFixed(2)), scale(wht, [0.3, 0.4, 0.5, 0.6, 0.75], [['Low', '偏低'], ['Healthy', '健康'], ['Raised', '偏高'], ['High', '高']]), h('p.fine', _('Aim to keep your waist under half your height.', '腰围最好不超过身高的一半。'))) : null,
      max ? h('section.res', h('h2', _('Heart rate for exercise', '运动心率')), h('dl.defs', h('div', h('dt', _('Brisk, you can still talk', '中等强度，还能说话')), h('dd', _(`${Math.round(max * 0.64)} to ${Math.round(max * 0.76)} beats a minute`, `每分钟 ${Math.round(max * 0.64)} 到 ${Math.round(max * 0.76)} 次`))), h('div', h('dt', _('Hard, only a few words', '高强度，只能说几个字')), h('dd', _(`${Math.round(max * 0.77)} to ${Math.round(max * 0.93)} beats a minute`, `每分钟 ${Math.round(max * 0.77)} 到 ${Math.round(max * 0.93)} 次`))), h('div', h('dt', _('Estimated maximum', '估算最大心率')), h('dd', `${Math.round(max)}`))), h('p.fine', _('An estimate. Heart medicines such as beta blockers change it, so follow your doctor instead.', '仅为估算。β 受体阻滞剂等心脏药物会影响心率，请以医生建议为准。'))) : null,
      !bmi && !wht && !max ? h('p.empty', _('Fill in what you know. Each answer appears as soon as it can be worked out.', '填写你知道的数据，结果会马上显示。')) : null,
      n.a && !adult ? h('p.empty', _('BMI and waist results here are for adults. Children and teenagers need a growth chart from a doctor.', '这里的 BMI 和腰围结果只适用于成年人；儿童青少年请找医生看生长曲线。')) : null);
  }
  draw();
  return page(_('My health', '我的'), _('A few numbers worth knowing. They are signposts, not grades.', '几个值得了解的数字，它们是路标，不是分数。'), meNav('numbers'),
    h('div.nums', h('form.log', { onsubmit: (e) => e.preventDefault() }, inp('a', _('Age', '年龄'), () => '', one, 5, 110), inp('h', _('Height', '身高'), len, cm, 100, 230), inp('w', _('Weight', '体重'), wt, kg, 25, 300), inp('c', _('Waist, at the navel', '腰围（肚脐处）'), len, cm, 40, 200),
      h('div.seg', [['metric', _('cm, kg', '厘米、公斤')], ['imperial', _('in, lb', '英寸、磅')]].map(([k, t]) => h('button', { type: 'button', 'aria-pressed': String(store.units === k), onclick: () => { store.units = k; save(); dispatchEvent(new Event('bs:refresh')); } }, t)))), out),
    sources([['WS/T 428-2013, via China National Health Commission 2024 (Chinese)', 'https://www.gov.cn/zhengce/zhengceku/202407/P020240703481519509521.pdf'], ['NICE NG246: Waist-to-height ratio', 'https://www.nice.org.uk/guidance/ng246/chapter/Identifying-and-assessing-overweight-obesity-and-central-adiposity'], ['CDC: Target heart rate', 'https://www.cdc.gov/physicalactivity/basics/measuring/heartrate.htm']]));
}
function card() {
  const c = store.card; const F = [['name', ['Name', '姓名']], ['born', ['Date of birth', '出生日期'], 'date'], ['blood', ['Blood type', '血型']], ['allergy', ['Allergies', '过敏']], ['meds', ['Medicines', '正在服用的药']], ['cond', ['Conditions', '疾病史']], ['who', ['Emergency contact', '紧急联系人']], ['tel', ['Their phone', '联系人电话'], 'tel']];
  const view = h('div.idcard'); const draw = () => put(view, h('header', h('strong', _('Emergency card', '急救卡')), h('span', store.lang === 'zh' ? 'Emergency card' : '急救卡')), F.some(([k]) => c[k]) ? h('dl', F.filter(([k]) => c[k]).map(([k, n]) => h('div', h('dt', `${n[0]} ${n[1]}`), h('dd', k === 'tel' ? h('a', { href: `tel:${c[k].replace(/[^\d+]/g, '')}` }, c[k]) : k === 'born' ? fmt(c[k]) : c[k])))) : h('p.empty', _('Fill in the form and your card builds here, with labels in both languages.', '填写表单，卡片会在这里生成，标签为中英双语。')));
  draw();
  return page(_('My health', '我的'), _('For the person helping you when you cannot answer.', '在你无法回答时，给帮助你的人看。'), meNav('card'), h('div.cardcols', h('form.log.one', { onsubmit: (e) => e.preventDefault() }, F.map(([k, n, type]) => h('div.f', h('label', { for: 'c-' + k }, L(n)), h('input', { id: 'c-' + k, type: type || 'text', value: c[k] || '', autocomplete: 'off', oninput: (e) => { c[k] = e.target.value.trim(); save(); draw(); } })))), h('div', view, h('div.tools', h('button.tool', { type: 'button', onclick: () => { document.body.classList.add('printing'); addEventListener('afterprint', () => document.body.classList.remove('printing'), { once: true }); print(); } }, _('Print to keep in a wallet', '打印放进钱包'))), h('p.fine', _('Stored only on this device, without a password. Anyone who can unlock it can read this. Also fill in the medical ID built into your phone, which works from the lock screen.', '只保存在本设备，没有密码保护；能解锁设备的人都能看到。也请填写手机自带的“医疗急救卡”，它在锁屏时也能查看。')))));
}
function settings() {
  const seg = (t, opts, get, set) => h('div.field', h('span.label', t), h('div.seg', { role: 'group', 'aria-label': t }, opts.map(([v, l]) => h('button', { type: 'button', 'aria-pressed': String(get() === v), onclick: () => { set(v); save(); dispatchEvent(new Event('bs:refresh')); } }, l))));
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async (e) => { try { const d = JSON.parse(await e.target.files[0].text()); if (d.app !== 'bodyscan' || !Array.isArray(d.data?.log)) throw 0; Object.assign(store, d.data); save(); dispatchEvent(new Event('bs:refresh')); toast(_('Backup restored', '已恢复备份')); } catch { toast(_('That is not a Bodyscan backup file.', '这不是 Bodyscan 的备份文件。')); } } });
  let sure = false; const wipe = h('button.tool.danger', { type: 'button', onclick: () => { if (!sure) { sure = true; wipe.textContent = _('Tap again to erase everything', '再点一次，清除全部数据'); return; } for (const k of ['log', 'saved', 'sessions']) store[k] = []; store.card = {}; store.nums = {}; store.best = {}; save(); toast(_('Everything erased', '已全部清除')); go('/me'); } }, _('Erase my data', '清除我的数据'));
  return page(_('My health', '我的'), null, meNav('settings'), h('div.settings',
    seg(_('Language', '语言'), [['en', 'English'], ['zh', '中文']], () => store.lang, (v) => { store.lang = v; }), seg(_('Appearance', '外观'), [['auto', _('Match device', '跟随系统')], ['light', _('Light', '浅色')], ['dark', _('Dark', '深色')]], () => store.theme, (v) => { store.theme = v; }),
    seg(_('3D body', '3D 人体'), [['m', _('Male', '男')], ['f', _('Female', '女')]], () => store.sex, (v) => { store.sex = v; dispatchEvent(new Event('bs:sex')); }), seg(_('Units', '单位'), [['metric', _('cm, kg', '厘米、公斤')], ['imperial', _('in, lb', '英寸、磅')]], () => store.units, (v) => { store.units = v; }), seg(_('Voice during workouts', '训练语音'), [[true, _('On', '开')], [false, _('Off', '关')]], () => store.voice, (v) => { store.voice = v; }),
    h('div.field', h('span.label', _('Colour of the 3D body', '3D 人体的颜色')), h('div.tones', { role: 'group', 'aria-label': _('Body colour', '人体颜色') }, [['#4a87b8', 4], ['#e8c4a6', 0], ['#cb9d80', 1], ['#926242', 2], ['#553326', 3]].map(([c, i]) => h('button', { type: 'button', style: `background:${c}`, 'aria-pressed': String((store.look ?? 4) === i), 'aria-label': [_('Light', '浅'), _('Medium', '中'), _('Brown', '棕'), _('Deep', '深'), _('Blue', '蓝')][i], onclick: () => { store.look = i; save(); dispatchEvent(new Event('bs:refresh')); } })))),
    h('div.field', h('span.label', _('Emergency number', '急救电话')), regionPick()), h('div.field', h('span.label', _('Install', '安装')), h('div', installUI())),
    h('div.field', h('span.label', _('My data', '我的数据')), h('div.tools', h('button.tool', { type: 'button', onclick: () => { const { log, saved, card: cd, sessions, nums, best } = store; download('bodyscan-backup.json', JSON.stringify({ app: 'bodyscan', v: 1, data: { log, saved, card: cd, sessions, nums, best } }, null, 1), 'application/json'); } }, _('Save a backup', '保存备份')), h('button.tool', { type: 'button', onclick: () => file.click() }, _('Restore a backup', '恢复备份')), wipe, file)),
    h('p', h('a', { href: '#/about' }, _('About, licences and credits', '关于、许可与致谢')))));
}
export const install = { prompt: null };
export function installUI() {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (standalone) return h('p', _('Installed. It works without internet.', '已安装，没有网络也能使用。'));
  if (install.prompt) return h('button.btn', { type: 'button', onclick: async () => { install.prompt.prompt(); await install.prompt.userChoice; install.prompt = null; dispatchEvent(new Event('bs:refresh')); } }, _('Install Bodyscan', '安装 Bodyscan'));
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return h('p', ios ? _('In Safari, tap Share, then Add to Home Screen.', '在 Safari 中点“分享”，再选“添加到主屏幕”。') : _('Open your browser menu and choose Install or Add to Home screen.', '打开浏览器菜单，选择“安装”或“添加到主屏幕”。'));
}

// ---------- about ----------
export function about() {
  const a = (t, u) => h('a', { href: u, target: '_blank', rel: 'noopener' }, t);
  return h('div.page.narrow', h('header.page-top', h('h1', { tabindex: -1 }, _('About Bodyscan', '关于 Bodyscan')), h('p.lead', _('A free guide to the body you live in, in English and Chinese.', '一份免费的中英双语身体指南。'))),
    h('section', h('h2', _('Please read', '请注意')), h('p', _('Bodyscan gives general information. It does not diagnose, and it does not know your history. If something worries you, see a doctor, even if nothing here told you to.', 'Bodyscan 只提供一般信息，不能诊断，也不了解你的病史。如果你感到担心，即使这里没有提示，也请去看医生。'))),
    h('section', h('h2', _('Your privacy', '隐私')), h('p', _('No account, no tracking, no ads. Your diary, card and settings stay in this browser.', '无需账号、不追踪、无广告。日记、急救卡和设置都只留在这个浏览器里。'))),
    h('section', h('h2', _('Where the facts come from', '内容依据')), h('p', _('Warning signs and first aid steps were written from the NHS, the American Heart Association 2025 guidelines, St John Ambulance Australia, healthdirect Australia, WHO, NICE, the CDC and the National Health Commission of China. Each guide links to its own sources. No doctor has reviewed the site as a whole.', '危险信号和急救步骤参考了 NHS、美国心脏协会 2025 指南、澳大利亚圣约翰救护机构、healthdirect、世界卫生组织、NICE、美国 CDC 和中国国家卫生健康委员会的资料，每篇指南都附有来源。整个网站尚未经过医生审核。')), h('p', _('The Chinese medicine pages explain a tradition. Point locations follow the national standard GB/T 12346-2021 and the WHO standard; evidence and safety notes follow NCCIH and the NHS.', '中医栏目介绍的是传统理论。穴位定位依据国家标准 GB/T 12346-2021 和世界卫生组织标准，证据与安全提示参考 NCCIH 和 NHS。'))),
    h('section', h('h2', _('Credits', '致谢')), h('ul', h('li', a('Gray’s Anatomy of the Human Body', 'https://theodora.com/anatomy/index.html'), _(' - 20th edition, 1918, public domain - facts on muscles, bones and organs, reworded', ' - 第 20 版，1918 年，公有领域 - 肌肉、骨骼、器官资料，已改写')), h('li', 'BodyParts3D - The Database Center for Life Science - CC-BY-SA 2.1 Japan'), h('li', a('Z-Anatomy', 'https://www.z-anatomy.com/'), ' - The open source atlas of anatomy - CC-BY-SA 4.0'), h('li', 'Brain surface: ', a('Brain for Blender', 'https://brainder.org/brain-for-blender'), ', Anderson Winkler, CC BY-SA 3.0'), h('li', 'Cranial nerves: University of Dundee, CAHID, CC BY 4.0'), h('li', _('Skin surface: fitted from the ', '皮肤表面：基于 '), a('MakeHuman', 'https://github.com/makehumancommunity/makehuman'), _(' base mesh, CC0', ' 基础模型（CC0）拟合而成')), h('li', _('glTF export: ', 'glTF 导出：'), a('nqwrc/3d-anatomy', 'https://github.com/nqwrc/3d-anatomy')), h('li', 'three.js, meshoptimizer (MIT); Atkinson Hyperlegible Next, Noto Sans SC (OFL)')), h('p', _('Named vessels and nerves follow Z-Anatomy. The finest twigs are drawn by rule to show how dense the network is; they are not individual named branches. Flow and signal speeds are not to scale.', '有名称的血管和神经来自 Z-Anatomy；最细的末梢由程序按规则生成，用来表现网络的密度，并非具体的命名分支。流动和信号的速度不按真实比例。')), h('p', _('The kidneys, skin painting and tissue shading were made for this site. The combined 3D model is shared under CC BY-SA 4.0. Inspired by ', '肾脏模型、皮肤绘制和组织材质为本站制作。合成后的 3D 模型以 CC BY-SA 4.0 共享。灵感来自 '), a('bodyguide.tech', 'https://bodyguide.tech/'), _('.', '。'))),
    h('div.tools', h('a.tool', { href: '#/me/settings' }, _('Settings', '设置'))));
}

// ---------- search ----------
const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
export function openSearch() {
  if (document.querySelector('dialog.search')) return;
  const all = INDEX().map((x) => ({ ...x, a: norm(x.n[0]), b: x.n[1], t: norm(x.s + ' ' + x.d.join(' ')) }));
  const out = h('div.hits', { id: 'hits' }); let hits = [], cur = 0;
  const inp = h('input', { type: 'search', placeholder: _('Try “stiff neck”, “liver”, “squat”', '试试“落枕”“肝”“深蹲”'), 'aria-label': _('Search', '搜索'), autocomplete: 'off', enterkeyhint: 'go' });
  const d = h('dialog.search', { 'aria-label': _('Search', '搜索'), onclick: (e) => e.target === d && d.close(), onclose: () => d.remove() }, h('form', { onsubmit: (e) => { e.preventDefault(); if (hits[cur]) { d.close(); go('/' + hits[cur].id); } } }, icon('search'), inp, h('button.icon', { type: 'button', 'aria-label': _('Close', '关闭'), onclick: () => d.close() }, icon('close'))), out);
  const draw = () => {
    const q = norm(inp.value.trim()), words = q.split(/\s+/).filter(Boolean);
    hits = !q ? [] : all.map((x) => { let s = 0; if (x.a === q || x.b === q) s += 100; if (x.a.startsWith(q) || x.b.startsWith(q)) s += 50; for (const w of words) { if (x.a.includes(w) || x.b.includes(w)) s += 20; else if (x.t.includes(w)) s += 8; else s -= 30; } if (x.t.includes(q)) s += 6; return { ...x, s: s + (x.k === 'pain' ? 2 : x.k === 'point' ? -3 : 0) }; }).filter((x) => x.s > 0).sort((p, r) => r.s - p.s).slice(0, 14); cur = 0;
    put(out, ...(hits.length ? hits.map((x, i) => h('a.hit', { href: `#/${x.id}`, class: i === cur ? 'hit cur' : 'hit', onclick: () => d.close() }, h('strong', L(x.n)), h('span', other(x.n)), h('em', L(KINDS[x.k])))) : [h('p.empty', q ? _('No match. Try a body part, a symptom or an exercise.', '没有找到。试试身体部位、症状或动作名称。') : _('Search in English or Chinese. Everyday words work.', '中英文都能搜，用日常说法就行。'))]));
  };
  inp.addEventListener('input', draw);
  inp.addEventListener('keydown', (e) => { if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; e.preventDefault(); cur = Math.max(0, Math.min(hits.length - 1, cur + (e.key === 'ArrowDown' ? 1 : -1))); [...out.children].forEach((c, i) => c.classList.toggle('cur', i === cur)); out.children[cur]?.scrollIntoView({ block: 'nearest' }); });
  document.body.append(d); d.showModal(); draw(); inp.focus();
}
