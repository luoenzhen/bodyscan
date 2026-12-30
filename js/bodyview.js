// The body screen: 3D stage plus a panel with lists, guides and the quiz.
import { h, put, L, _, other, icon, store, save, toast, go, share, saveButton, sources, region, withNum } from './core.js';
import { PAIN } from './data/pain.js';
import { MUSCLES } from './data/muscles.js';
import { ORGANS, BONES } from './data/organs.js';
import { structName } from './data/names.js';
import { MOVES } from './data/moves.js';
import { moveRow, startButton, mins } from './moves-ui.js';

const YAW = { front: 0.32, back: Math.PI - 0.3, side: 1.25 };
const MODES = [['pain', ['Pain', '疼痛']], ['muscles', ['Muscles', '肌肉']], ['organs', ['Organs', '器官']], ['bones', ['Bones', '骨骼']]];
const HEAD = {
  pain: [['Where does it hurt?', '哪里不舒服？'], ['Tap the body, slide the scan bar, or pick from the list.', '点一下身体、拖动扫描条，或从列表里选。']],
  muscles: [['Pick a muscle to train', '想练哪块肌肉？'], ['See what it does, how to work it and how to stretch it.', '看看它的作用、怎么练、怎么拉伸。']],
  organs: [['What is inside you', '看看身体里面'], ['What each organ does, what harms it and when to get checked.', '每个器官做什么、怕什么、何时该检查。']],
  bones: [['The frame that holds you up', '撑起你的骨架'], ['Tap any bone to see its name.', '点任意一块骨头，看它叫什么。']],
};
// Rough height of each entry, for matching the list to the scan bar.
const HEIGHT = { neck: 1.46, traps: 1.36, shoulders: 1.35, rotator: 1.34, chest: 1.28, biceps: 1.2, triceps: 1.2, forearms: 1.0, abs: 1.06, obliques: 1.06, lats: 1.18, midback: 1.32, lowerback: 1.05, glutes: 0.9, hipflexors: 0.97, quads: 0.64, hamstrings: 0.62, adductors: 0.7, calves: 0.28, shins: 0.26, pelvicfloor: 0.82,
  brain: 1.63, eyes: 1.59, teeth: 1.53, tonsils: 1.53, thyroid: 1.43, heart: 1.27, arteries: 1.2, lungs: 1.29, diaphragm: 1.2, oesophagus: 1.32, stomach: 1.15, liver: 1.17, gallbladder: 1.13, pancreas: 1.12, spleen: 1.16, kidneys: 1.1, adrenals: 1.16, smallbowel: 1.0, largebowel: 1.02, appendix: 0.93, bladder: 0.87, nerves: 1.1, lymph: 1.2, skin: 1.0, bones: 0.9,
  skull: 1.63, mandible: 1.53, neckbones: 1.47, upperspine: 1.3, lowerspine: 1.02, discs: 1.1, clavicle: 1.41, scapula: 1.34, ribs: 1.25, sternum: 1.28, humerus: 1.25, forearmbones: 0.98, handbones: 0.79, pelvis: 0.91, femur: 0.65, patella: 0.44, shinbones: 0.25, footbones: 0.04, joints: 0.42 };

let body, mod, stage, panel, ruler, capt, markBox, tools, failed, quizHook, current = '', extras = new Set();
export const root = h('div.bodyview');

function buildStage() {
  const canvas = h('canvas', { tabindex: 0, role: 'application', 'aria-label': _('3D body. Arrow keys turn it, plus and minus zoom. Everything here is also in the list.', '3D 人体。方向键旋转，加减号缩放；所有内容也都在列表里。') });
  ruler = h('div.ruler'); capt = h('div.capt', { 'aria-live': 'polite' }); markBox = h('div.marks'); tools = h('div.stage-tools');
  stage = h('div.stage', canvas, h('div.band', h('i.band-a'), h('i.band-b')), markBox, ruler, h('div.modes'), tools, capt, h('p.stage-load', { role: 'status' }, _('Loading the body', '正在加载人体')));
  panel = h('div.panel'); put(root, stage, panel);
  return canvas;
}
async function boot() {
  const canvas = buildStage(); drawTools();
  try {
    mod = await import('./body3d.js');
    body = new mod.Body3D(canvas, { frame, pick, hover, scan, layer: (n) => { if (n === 'skin' || n === 'organ' || n === 'bone') stage.classList.add('ready'); }, error: (e) => { console.error(e); if (!stage.classList.contains('ready')) fail(_('The 3D model did not load. Check your connection and reload. The lists still work.', '3D 模型没有加载成功，请检查网络后刷新。列表仍可使用。')); } });
    window.__body = body;
    body.setTheme(document.documentElement.dataset.mode === 'dark'); body.setTone(store.tone ?? 1);
  } catch (e) { console.error(e); fail(_('This browser cannot show 3D. The lists and guides still work.', '此浏览器无法显示 3D，列表和指南仍可使用。')); }
}
function fail(t) { failed = true; stage.classList.add('failed'); stage.querySelector('.stage-load').textContent = t; }
export function setTheme(dark) { body?.setTheme(dark); body?.setTone(store.tone ?? 1); }

// ---------- stage overlays ----------
function drawModes(mode) {
  stage.querySelector('.modes').replaceChildren(h('div.seg.solid', { role: 'group', 'aria-label': _('What to look at', '查看内容') }, MODES.map(([id, n]) => h('button', { type: 'button', 'aria-pressed': String(id === mode), onclick: () => go(id === 'pain' ? '/' : `/body/${id}`) }, L(n)))));
}
function drawTools() {
  const t = (label, on, fn, pressed) => h('button', { type: 'button', onclick: fn, title: on || null, 'aria-pressed': pressed == null ? null : String(pressed) }, label);
  const ex = (id, n) => t(n, null, () => { extras.has(id) ? extras.delete(id) : extras.add(id); body?.toggleExtra(id, extras.has(id)); drawTools(); }, extras.has(id));
  put(tools, 
    h('div.tg', t(_('Front', '正面'), null, () => turn('front')), t(_('Side', '侧面'), null, () => turn('side')), t(_('Back', '背面'), null, () => turn('back'))),
    h('div.tg', ex('vessel', _('Vessels', '血管')), ex('nerve', _('Nerves', '神经'))),
    h('div.tg.zoom', h('button', { type: 'button', 'aria-label': _('Zoom in', '放大'), onclick: () => body?.zoom(0.78) }, icon('plus')), h('button', { type: 'button', 'aria-label': _('Zoom out', '缩小'), onclick: () => body?.zoom(1.28) }, icon('minus')), h('button', { type: 'button', 'aria-label': _('Whole body', '全身'), onclick: () => body?.aim({ yaw: YAW.front }) }, icon('reset'))));
}
const turn = (v) => { if (body) { body.aim({ ...body.home, yaw: YAW[v] }); setTimeout(() => body.select(body.sel), 500); } };

let grip, gripLabel, levels = [];
function drawRuler() {
  if (!mod) return;
  gripLabel = h('span');
  grip = h('button.grip', { type: 'button', role: 'slider', 'aria-orientation': 'vertical', 'aria-label': _('Scan bar', '扫描条'), 'aria-valuemin': 0, 'aria-valuemax': 170 }, h('i'), gripLabel);
  levels = mod.LEVELS.map(([y, n]) => [y, h('button.lv', { type: 'button', tabindex: -1, onclick: () => slide(y) }, L(n))]);
  put(ruler, ...levels.map((x) => x[1]), grip);
  let on = false;
  const mv = (e) => { const b = stage.getBoundingClientRect(); body.moveBand(body.worldY(e.clientY - b.top)); };
  grip.addEventListener('pointerdown', (e) => { on = true; grip.setPointerCapture(e.pointerId); e.preventDefault(); grip.focus({ preventScroll: true }); });
  grip.addEventListener('pointermove', (e) => on && mv(e));
  grip.addEventListener('pointerup', () => { on = false; }); grip.addEventListener('pointercancel', () => { on = false; });
  grip.addEventListener('keydown', (e) => { const d = { ArrowUp: 0.05, ArrowDown: -0.05, PageUp: 0.2, PageDown: -0.2 }[e.key]; if (d) { e.preventDefault(); const [a, b] = body.bandTo; body.moveBand((body.isFull ? 1.2 : (a + b) / 2) + d); } });
}
function slide(y) { const half = body.isFull ? 0.17 : (body.bandTo[1] - body.bandTo[0]) / 2; body.setBand(y - half, y + half); scan(y); }
function frame({ lo, hi, full, marks }) {
  if (!grip) drawRuler();
  const bandEl = stage.querySelector('.band');
  bandEl.hidden = full;
  const a = body.screenY(hi), b = body.screenY(lo);
  bandEl.style.transform = `translateY(${a}px)`; bandEl.style.height = `${b - a}px`;
  const mid = full ? 112 : (a + b) / 2;
  grip.style.transform = `translateY(${Math.min(body.hgt - 24, Math.max(24, mid))}px)`;
  const c = (lo + hi) / 2, near = mod.LEVELS.reduce((p, q) => (Math.abs(q[0] - c) < Math.abs(p[0] - c) ? q : p));
  gripLabel.textContent = full ? _('Scan', '扫描') : L(near[1]);
  grip.setAttribute('aria-valuenow', Math.round(c * 100)); grip.setAttribute('aria-valuetext', gripLabel.textContent);
  for (const [y, e] of levels) { const p = body.screenY(y); e.style.transform = `translateY(${p}px)`; e.hidden = p < 88 || p > body.hgt - 16 || Math.abs(p - mid) < 30 || (!full && y === near[0]); }
  [...markBox.children].forEach((e, i) => { const m = marks[i]; e.hidden = !m; if (m) e.style.transform = `translate(${m[0]}px,${m[1]}px)`; });
}
let hot = [];
function scan(y) {
  const band = body.bandTo; if (body.isFull) return;
  panel.querySelectorAll('[data-h]').forEach((e) => { const v = +e.dataset.h; e.classList.toggle('in', v > band[0] - 0.01 && v < band[1] + 0.01); });
}
function setCaption(p, sticky) {
  put(capt, ...(p ? [h('strong', L(p)), h('span', other(p))] : []));
  capt.classList.toggle('on', !!p); if (sticky) capt.dataset.sticky = '1'; else delete capt.dataset.sticky;
}
function hover(hit) {
  if (capt.dataset.sticky || quizHook) return;
  stage.classList.toggle('can', !!hit);
  if (!hit) return setCaption(null);
  if (hit.layer === 'skin') { const s = PAIN.find((x) => x.id === mod.spotAt(hit.point)); return setCaption(s?.n); }
  setCaption(structName(hit.part.name, hit.part.side, hit.group));
}
const guideFor = (hit) => {
  if (hit.layer === 'muscle') return MUSCLES.find((m) => m.id === hit.group) && `/muscle/${hit.group}`;
  if (hit.layer === 'organ') return ORGANS.find((o) => o.id === hit.group) && `/organ/${hit.group}`;
  if (hit.layer === 'vessel') return '/organ/arteries';
  if (hit.layer === 'nerve') return '/organ/nerves';
  if (hit.layer === 'bone') return `/bone/${hit.group}`;
};
function pick(hit) {
  if (quizHook) return quizHook(hit);
  if (!hit) { setCaption(null); body.setSpot(null); return; }
  if (hit.layer === 'skin') return go(`/pain/${mod.spotAt(hit.point)}`);
  const n = structName(hit.part.name, hit.part.side, hit.group);
  body.spot = { layer: hit.layer, group: hit.group, part: hit.part };
  const to = guideFor(hit);
  if (to && location.hash.slice(1) !== to && !location.hash.startsWith('#/pain/')) { keepSpot = true; go(to); } else body.apply();
  setCaption(n, true);
}
let keepSpot = false;

// ---------- lists ----------
function row(href, n, note, ht) { return h('a.row', { href, 'data-h': ht ?? null }, h('strong', L(n)), h('span', note)); }
function listPanel(mode) {
  const items = {
    pain: () => PAIN.map((p) => row(`#/pain/${p.id}`, p.n, p.causes.slice(0, 2).map((c) => L(c[0])).join(_(', ', '、')), mod ? mod.SPOTS[p.id].y : null)),
    muscles: () => MUSCLES.map((m) => row(`#/muscle/${m.id}`, m.n, L(m.job), HEIGHT[m.id])),
    organs: () => ORGANS.map((o) => row(`#/organ/${o.id}`, o.n, L(o.job), HEIGHT[o.id])),
    bones: () => BONES.map((b) => row(`#/bone/${b.id}`, b.n, L(b.f), HEIGHT[b.id])),
  }[mode]();
  const [a, b] = HEAD[mode];
  put(panel, h('header.p-top', h('h1', { tabindex: -1 }, L(a)), h('p.lead', L(b))),
    mode === 'pain' ? h('a.sos', { href: '#/aid' }, icon('phone'), h('span', h('strong', _('Is it an emergency?', '情况紧急？')), h('span', _(`Call ${region().num}, or open first aid`, `拨打 ${region().num}，或打开急救步骤`)))) : null,
    h('nav.rows', { 'aria-label': L(a) }, items),
    h('a.quizlink', { href: '#/quiz' }, h('strong', _('Test yourself', '考考自己')), h('span', _('Find ten body parts on the model', '在模型上找出十个部位'))),
    h('p.fine', _('General information, not a diagnosis. ', '仅供一般参考，不能代替诊断。'), h('a', { href: '#/about' }, _('About and credits', '关于与致谢'))));
}
function backTo(mode) { return h('a.backlink', { href: mode === 'pain' ? '#/' : `#/body/${mode}` }, icon('back'), { pain: _('All pains', '全部疼痛'), muscles: _('All muscles', '全部肌肉'), organs: _('All organs', '全部器官'), bones: _('All bones', '全部骨骼') }[mode]); }
const top = (n, lead, id, extra) => h('header.p-top', h('h1', { tabindex: -1 }, L(n)), h('p.alt', other(n)), h('p.lead', lead), h('div.tools', extra, saveButton(id), h('button.tool', { type: 'button', onclick: () => share(L(n)) }, icon('share'), _('Share', '分享'))));
const sec = (t, ...k) => h('section', h('h2', t), ...k);
const ul = (a, cls = '') => h('ul' + cls, a.map((x) => h('li', withNum(L(x)))));

function warnCheck(p) {
  const verdict = h('div.verdict', { 'aria-live': 'polite' });
  const boxes = [];
  const item = (t, lv) => { const i = h('input', { type: 'checkbox', onchange: draw }); boxes.push([i, lv]); return h('label.chk', i, h('span', L(t))); };
  function draw() {
    const now = boxes.some(([i, l]) => i.checked && l === 2), soon = boxes.some(([i, l]) => i.checked && l === 1);
    verdict.className = 'verdict ' + (now ? 'red' : soon ? 'amber' : '');
    put(verdict, ...(now ? [h('strong', _('Get emergency help now', '请立即呼救')), h('span', _('Do not drive yourself.', '不要自己开车去医院。')), h('a.btn.red', { href: `tel:${region().num}` }, icon('phone'), _(`Call ${region().num}`, `拨打 ${region().num}`))]
      : soon ? [h('strong', _('See a doctor soon', '请尽快看医生')), h('span', _('Today or tomorrow if it is severe or getting worse. If you suddenly feel much worse, treat it as an emergency.', '如果严重或在加重，今天或明天就去；突然明显恶化时，按急症处理。'))]
      : [h('button.tool', { type: 'button', onclick: () => { verdict.className = 'verdict green'; put(verdict, icon('check'), h('strong', _('No warning signs ticked', '没有勾选危险信号')), h('span', _('Self-care below is a reasonable start. See a doctor if it is not improving after two weeks, or if any of these signs appear.', '可以先按下面的方法自我护理。两周后没有好转，或出现上述任何信号，就去看医生。'))); } }, _('None of these fit me', '以上都没有'))]));
  }
  const el = h('section.warn', h('h2', _('Check these first', '先核对这些信号')), h('fieldset', h('legend', _(`Call ${region().num} if`, `出现以下情况，拨打 ${region().num}`)), p.now.map((x) => item(x, 2))), h('fieldset', h('legend', _('See a doctor soon if', '出现以下情况，尽快就医')), p.soon.map((x) => item(x, 1))), verdict);
  draw(); return el;
}
function keysList(p) {
  return h('ol.keys', p.keys.map((k, i) => h('li', h('button', { type: 'button', onclick: (e) => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.closest('ol').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', 'false')); e.currentTarget.setAttribute('aria-pressed', String(on)); body?.select({ keys: (on ? [toKey(k, i)] : p.keys.map(toKey)) }); } }, h('b', i + 1), h('span', h('strong', L(k[4])), h('span', L(k[5])))))));
}
const toKey = (k, i) => ({ layer: k[0], group: k[1], re: k[2], side: k[3], at: k[6], i });

function painPanel(p) {
  const ids = p.moves;
  put(panel, backTo('pain'), top(p.n, L(p.hook), `pain/${p.id}`, h('a.tool', { href: `#/me?log=${p.id}` }, icon('pen'), _('Log this pain', '记录疼痛'))), warnCheck(p),
    failed ? null : sec(_('What you are looking at', '图上标的是什么'), keysList(p)),
    sec(_('What it often is', '常见原因'), h('dl.defs', p.causes.map(([n, d]) => h('div', h('dt', L(n)), h('dd', L(d)))))),
    sec(_('Do this today', '今天就做'), ul(p.today, '.ticks')),
    ids.length ? sec(_('Moves that help', '有帮助的动作'), h('div.moves', ids.map((id) => moveRow(id))), startButton(ids, L(p.n))) : null,
    sec(_('So it does not come back', '避免复发'), ul(p.prevent)), sources(p.src),
    h('p.fine', _('A pharmacist can tell you which painkiller suits you. This guide does not replace a doctor.', '止痛药怎么选可以问药师。本指南不能代替医生。')));
}
function musclePanel(m) {
  const rel = m.pain.map((id) => PAIN.find((p) => p.id === id));
  put(panel, backTo('muscles'), top(m.n, L(m.job), `muscle/${m.id}`, h('a.tool', { href: `#/move?m=${m.id}` }, icon('plus'), _('Build a workout', '加入训练'))),
    sec(_('A sign it needs work', '需要锻炼的信号'), h('p', L(m.sign))),
    sec(_('Train it', '怎么练'), h('div.moves', m.train.map((id, i) => moveRow(id, { open: i === 0 }))), startButton(m.train, L(m.n))),
    sec(_('Stretch it', '怎么拉伸'), h('div.moves', m.stretch.map((id) => moveRow(id)))),
    sec(_('How often', '多久练一次'), h('p', _('Twice a week, with at least a day between. Add a little weight or a few reps when the last two feel easy.', '每周两次，中间至少隔一天。最后两下觉得轻松时，再加一点重量或次数。'))),
    sec(_('Common mistakes', '常见错误'), ul(m.wrong)), sec(_('Good to know', '小知识'), h('p', L(m.fact))),
    sec(_('If it hurts', '如果疼'), h('div.links', rel.map((p) => h('a.chip', { href: `#/pain/${p.id}` }, L(p.n))))));
}
function organPanel(o) {
  put(panel, backTo('organs'), top(o.n, L(o.job), `organ/${o.id}`),
    h('p.num', h('b', o.num[0]), ' ', L(o.num[1])),
    h('section.warn', h('h2', _('Get checked if you notice', '出现这些情况要检查')), ul(o.warn)),
    sec(_('What harms it', '什么会伤害它'), ul(o.harm)), sec(_('Look after it', '怎么保养'), ul(o.care, '.ticks')), sources(o.src),
    h('p.fine', _('General information, not a diagnosis.', '仅供一般参考，不能代替诊断。')));
}
function bonePanel(b) {
  const p = PAIN.find((x) => x.id === b.pain);
  put(panel, backTo('bones'), top(b.n, L(b.f), `bone/${b.id}`), sec(_('If it hurts here', '如果这里疼'), h('div.links', h('a.chip', { href: `#/pain/${p.id}` }, L(p.n)))), sec(_('Keep bones strong', '让骨头更强壮'), h('p', h('a', { href: '#/organ/bones' }, _('What harms bones, and what builds them', '什么伤骨，什么强骨')))));
}

// ---------- quiz ----------
function quizPanel() {
  let set = 'muscles', names = 'mine', q, n, score, tries, pool;
  const box = h('div.quiz');
  const label = (x) => (names === 'mine' ? L(x.n) : names === 'other' ? other(x.n) : `${L(x.n)} / ${other(x.n)}`);
  const seg = (t, opts, get, fn) => { const s = h('div.seg.wrap', { role: 'group', 'aria-label': t }); const d = () => s.replaceChildren(...opts.map(([v, l]) => h('button', { type: 'button', 'aria-pressed': String(get() === v), onclick: () => { fn(v); d(); } }, l))); d(); return h('div.field', h('span.label', t), s); };
  function start() {
    quizHook = null; const best = store.best;
    put(box, h('header.p-top', h('h1', { tabindex: -1 }, _('Find it on the body', '在身体上找出来')), h('p.lead', _('Ten names. Tap the right place on the model. You get two tries each.', '十个名称，在模型上点出正确位置，每题两次机会。'))),
      seg(_('Topic', '主题'), [['muscles', _('Muscles', '肌肉')], ['organs', _('Organs', '器官')], ['bones', _('Bones', '骨骼')]], () => set, (v) => { set = v; stageMode(v); }),
      seg(_('Show names in', '名称显示'), store.lang === 'zh' ? [['mine', '中文'], ['other', 'English'], ['both', '两种']] : [['mine', 'English'], ['other', '中文'], ['both', 'Both']], () => names, (v) => { names = v; }),
      Object.keys(best).length ? h('p.fine', _('Best so far: ', '最好成绩：') + Object.entries(best).map(([k, v]) => `${{ muscles: _('muscles', '肌肉'), organs: _('organs', '器官'), bones: _('bones', '骨骼') }[k]} ${v}/10`).join(_(', ', '，'))) : null,
      h('button.btn', { type: 'button', disabled: !!failed, onclick: begin }, icon('play'), _('Start', '开始')), h('p', h('a.backlink', { href: '#/' }, icon('back'), _('Back to the body', '返回身体'))));
  }
  function begin() {
    const src = { muscles: MUSCLES.filter((x) => !['pelvicfloor', 'rotator', 'midback', 'hipflexors'].includes(x.id)), organs: ORGANS.filter((x) => !['bones', 'skin', 'arteries', 'nerves', 'lymph', 'diaphragm', 'adrenals', 'oesophagus', 'tonsils', 'pancreas'].includes(x.id)), bones: BONES.filter((x) => !['joints', 'discs'].includes(x.id)) }[set];
    pool = [...src].sort(() => Math.random() - 0.5).slice(0, 10); n = 0; score = 0; ask();
  }
  function ask() {
    q = pool[n]; tries = 0; const lay = { muscles: 'muscle', organs: 'organ', bones: 'bone' }[set];
    body.setSpot(null); body.select(null); body.aim({ yaw: YAW.front });
    const msg = h('p.q-msg', { 'aria-live': 'polite' });
    put(box, h('p.q-n', _(`Question ${n + 1} of ${pool.length}`, `第 ${n + 1} 题，共 ${pool.length} 题`) + _(`. Score ${score}`, `，得分 ${score}`)), h('h1.q', { tabindex: -1 }, label(q)), h('p.lead', _('Tap it on the body. Drag to turn.', '在身体上点出来，拖动可以旋转。')), msg, h('div.tools', h('button.tool', { type: 'button', onclick: () => reveal(false) }, _('Show me', '告诉我'))));
    const reveal = (ok) => {
      quizHook = () => {}; if (ok) score++;
      body.select({ groups: [[lay, q.id]] }); const y = HEIGHT[q.id]; const back = ['traps', 'triceps', 'lats', 'lowerback', 'glutes', 'hamstrings', 'calves', 'scapula', 'kidneys'].includes(q.id); body.aim({ yaw: back ? YAW.back : YAW.front, y: Math.min(1.4, Math.max(0.4, y)), fit: 1.1 });
      msg.className = 'q-msg ' + (ok ? 'good' : 'bad'); put(msg, icon(ok ? 'check' : 'body'), h('span', (ok ? _('Correct. ', '答对了。') : _('Here it is. ', '在这里。')) + `${L(q.n)} / ${other(q.n)}`));
      const nx = h('button.btn', { type: 'button', onclick: () => { n++; n < pool.length ? ask() : end(); } }, n + 1 < pool.length ? _('Next', '下一题') : _('See result', '看结果')); box.querySelector('.tools').replaceChildren(nx); nx.focus({ preventScroll: true });
    };
    quizHook = (hit) => {
      if (!hit) return; if (hit.layer === lay && hit.group === q.id) return reveal(true);
      const w = structName(hit.part.name, '', hit.group); if (++tries >= 2) return reveal(false);
      msg.className = 'q-msg bad'; put(msg, h('span', _(`That is ${w[0]}. One more try.`, `那是${w[1]}，再试一次。`)));
    };
  }
  function end() {
    quizHook = null; store.best[set] = Math.max(store.best[set] || 0, score); save(); body.select(null); body.aim({ yaw: YAW.front });
    put(box, h('h1', { tabindex: -1 }, _(`${score} out of ${pool.length}`, `${pool.length} 题答对 ${score} 题`)), h('p.lead', score >= 8 ? _('You know your way around.', '你对身体很熟悉。') : _('Another round makes them stick.', '再来一轮，就记住了。')), h('div.tools', h('button.btn', { type: 'button', onclick: begin }, _('Play again', '再来一轮')), h('button.tool', { type: 'button', onclick: start }, _('Change topic', '换主题'))));
  }
  put(panel, box); start();
}
function stageMode(mode) { drawModes(mode === 'pain' ? 'pain' : mode); body?.setSpot(null); setCaption(null); body?.setMode(mode); body?.aim({ yaw: YAW.front }); put(markBox, ); }

// ---------- routing ----------
let booted;
export async function show(parts, first) {
  booted ??= boot(); await booted;
  const [kind, id] = parts; quizHook = null; put(markBox, ); extras.clear();
  body?.extra.clear(); drawTools(); grip = null; body?.poke();
  const keep = keepSpot; keepSpot = false; if (body && !keep) body.spot = null; if (!keep) setCaption(null);
  root.classList.toggle('detail', ['pain', 'muscle', 'organ', 'bone'].includes(kind)); root.classList.toggle('is-quiz', kind === 'quiz');
  panel.scrollTop = 0;
  if (kind === 'pain') {
    const p = PAIN.find((x) => x.id === id); if (!p) return go('/');
    drawModes('pain'); painPanel(p);
    if (body) { const s = mod.SPOTS[id]; if (body.mode !== 'pain') body.setMode('pain', { window: s.win }); else body.setBand(...s.win); put(markBox, ...p.keys.map((_k, i) => h('i', { hidden: true }, i + 1))); body.aim(s); body.select({ keys: p.keys.map(toKey) }); }
    return p.n;
  }
  const one = (list, mode, draw, groups) => {
    const x = list.find((y) => y.id === id); if (!x) { go(`/body/${mode}`); return null; }
    drawModes(mode); draw(x);
    if (body) {
      if (body.mode !== mode) body.setMode(mode); else body.setBand(-0.1, 1.85);
      if (keep) body.spot = keep && body.spot; body.select({ groups: groups(x) });
      const y = HEIGHT[id], tall = ['arteries', 'nerves', 'skin', 'bones', 'discs', 'femur', 'shinbones', 'humerus'].includes(id);
      const small = ['pelvicfloor', 'joints', 'eyes', 'teeth', 'tonsils', 'thyroid', 'adrenals', 'gallbladder', 'appendix', 'pancreas', 'spleen', 'bladder', 'patella', 'mandible', 'footbones', 'brain', 'skull'].includes(id);
      const armX = { biceps: 0.12, triceps: 0.12, forearms: 0.18, handbones: 0.2, forearmbones: 0.18, humerus: 0.1 }[id] || 0;
      if (!keep) body.aim({ yaw: YAW[x.view || (['scapula', 'lowerspine', 'upperspine', 'neckbones', 'discs'].includes(id) ? 'back' : 'front')], y: tall ? 0.86 : Math.max(0.2, y), x: armX, fit: tall ? 1.86 : small ? 0.62 : 0.95 });
    }
    return x.n;
  };
  if (kind === 'muscle') return one(MUSCLES, 'muscles', musclePanel, (m) => [['muscle', m.id]]);
  if (kind === 'organ') return one(ORGANS, 'organs', organPanel, (o) => o.on);
  if (kind === 'bone') return one(BONES, 'bones', bonePanel, (b) => [['bone', b.id]]);
  if (kind === 'quiz') { stageMode('muscles'); quizPanel(); return ['Quiz', '小测验']; }
  const mode = MODES.some((m) => m[0] === id) ? id : 'pain';
  drawModes(mode); listPanel(mode);
  if (body) { body.setMode(mode); body.aim({ yaw: YAW.front }); if (first && mode === 'pain') body.loading.skin.then(() => body.loading.muscle).then(() => body.sweep()).catch(() => {}); if (mode === 'pain') scan(); }
  return HEAD[mode][0];
}
