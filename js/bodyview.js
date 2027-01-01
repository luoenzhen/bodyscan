// The body screen: 3D stage plus a panel with lists, guides and the quiz.
import { h, put, L, _, other, icon, store, save, toast, go, share, saveButton, sources, region, withNum, sexSwitch, pickSex } from './core.js';
import { PAIN } from './data/pain.js';
import { MUSCLES } from './data/muscles.js';
import { ORGANS, BONES } from './data/organs.js';
import { structName } from './data/names.js';
import { MOVES } from './data/moves.js';
import { moveRow, startButton, mins } from './moves-ui.js';
import { popup, pads, phone, showBody } from './popup.js';
import { tcmMap } from './tcm.js';

const YAW = { front: 0.16, back: Math.PI - 0.3, side: 1.25 };
const LAYERS = [['open', ['Opened up', '打开看'], '#d9806a'], ['pain', ['Skin', '皮肤'], '#dcae92'], ['muscles', ['Muscles', '肌肉'], '#b04434'], ['organs', ['Organs', '器官'], '#dd8d8a'], ['vessels', ['Vessels', '血管'], '#2f6fc4'], ['nerves', ['Nerves', '神经'], '#f0c04a'], ['bones', ['Bones', '骨骼'], '#e0cda4']];
const REGIONS = [
  { id: 'head', y: 1.62, fit: 0.5, n: ['Head', '头部'], s: ['Head', '头'], p: ['head', 'jaw'], m: ['face', 'jawmuscles'], o: ['brain', 'eyes', 'teeth', 'tonsils'], b: ['skull', 'mandible'] },
  { id: 'neck', y: 1.45, fit: 0.5, n: ['Neck and throat', '颈部与喉咙'], s: ['Neck', '颈'], p: ['neck', 'throat'], m: ['neck', 'traps', 'throat'], o: ['thyroid', 'oesophagus', 'lymph'], b: ['neckbones'] },
  { id: 'chest', y: 1.28, fit: 0.75, n: ['Chest and shoulders', '胸部与肩膀'], s: ['Chest', '胸肩'], p: ['chest', 'shoulder', 'upperback'], m: ['chest', 'shoulders', 'rotator', 'midback', 'lats', 'ribmuscles'], o: ['heart', 'lungs', 'diaphragm', 'breasts'], b: ['clavicle', 'ribs', 'sternum', 'scapula', 'upperspine'] },
  { id: 'belly', y: 1.06, fit: 0.65, n: ['Belly and back', '腹部与腰背'], s: ['Belly', '腹腰'], p: ['belly', 'lowerback', 'flank'], m: ['abs', 'obliques', 'lowerback'], o: ['stomach', 'liver', 'gallbladder', 'pancreas', 'spleen', 'kidneys', 'adrenals', 'smallbowel', 'largebowel', 'appendix'], b: ['lowerspine', 'discs'] },
  { id: 'arm', y: 1.0, x: 0.2, fit: 0.75, n: ['Arms and hands', '手臂与手'], s: ['Arms', '手臂'], p: ['elbow', 'wrist'], m: ['biceps', 'triceps', 'forearms', 'handmuscles'], o: ['arteries', 'nerves'], b: ['humerus', 'forearmbones', 'handbones'] },
  { id: 'hip', y: 0.88, fit: 0.6, n: ['Hips and pelvis', '髋部与骨盆'], s: ['Hips', '髋'], p: ['hip', 'groin'], m: ['glutes', 'hipflexors', 'pelvicfloor'], o: ['bladder', 'uterus', 'prostate', 'testes'], b: ['pelvis'] },
  { id: 'thigh', y: 0.6, fit: 0.75, n: ['Thighs and knees', '大腿与膝盖'], s: ['Thighs', '大腿'], p: ['thigh', 'knee'], m: ['quads', 'hamstrings', 'adductors', 'itband'], o: [], b: ['femur', 'patella', 'joints'] },
  { id: 'foot', y: 0.22, fit: 0.62, n: ['Lower legs and feet', '小腿与脚'], s: ['Feet', '小腿'], p: ['calf', 'foot'], m: ['calves', 'shins', 'footmuscles'], o: [], b: ['shinbones', 'footbones'] },
];
// Rough height of each entry, for matching the list to the scan bar.
const HEIGHT = { neck: 1.46, traps: 1.36, shoulders: 1.35, rotator: 1.34, chest: 1.28, biceps: 1.2, triceps: 1.2, forearms: 1.0, abs: 1.06, obliques: 1.06, lats: 1.18, midback: 1.32, lowerback: 1.05, glutes: 0.9, hipflexors: 0.97, quads: 0.64, hamstrings: 0.62, adductors: 0.7, calves: 0.28, shins: 0.26, pelvicfloor: 0.82, face: 1.59, jawmuscles: 1.57, throat: 1.49, ribmuscles: 1.25, handmuscles: 0.79, itband: 0.68, footmuscles: 0.05,
  brain: 1.63, eyes: 1.59, teeth: 1.53, tonsils: 1.53, thyroid: 1.43, heart: 1.27, arteries: 1.2, lungs: 1.29, diaphragm: 1.2, oesophagus: 1.32, stomach: 1.15, liver: 1.17, gallbladder: 1.13, pancreas: 1.12, spleen: 1.16, kidneys: 1.1, adrenals: 1.16, smallbowel: 1.0, largebowel: 1.02, appendix: 0.93, bladder: 0.87, uterus: 0.87, prostate: 0.83, testes: 0.78, breasts: 1.24, nerves: 1.1, lymph: 1.2, skin: 1.0, bones: 0.9,
  skull: 1.63, mandible: 1.53, neckbones: 1.47, upperspine: 1.3, lowerspine: 1.02, discs: 1.1, clavicle: 1.41, scapula: 1.34, ribs: 1.25, sternum: 1.28, humerus: 1.25, forearmbones: 0.98, handbones: 0.79, pelvis: 0.91, femur: 0.65, patella: 0.44, shinbones: 0.25, footbones: 0.04, joints: 0.42 };

const refit = () => { if (!body) return; body.setPads(pads(root)); if (body.home) body.aim({ ...body.home }); };
let hook = null; // the TCM map takes over frame, tap and hover while it is open
let body, mod, stage, panel, ruler, capt, markBox, tools, failed, quizHook, current = '', extras = new Set();
export const root = h('div.bodyview');
addEventListener('resize', () => { if (!root.hidden) requestAnimationFrame(refit); });

function buildStage() {
  const canvas = h('canvas', { tabindex: 0, role: 'application', 'aria-label': _('3D body. Arrow keys turn it, plus and minus zoom. Everything here is also in the list.', '3D 人体。方向键旋转，加减号缩放；所有内容也都在列表里。') });
  ruler = h('div.ruler'); capt = h('div.capt', { 'aria-live': 'polite' }); markBox = h('div.marks'); tools = h('div.stage-tools');
  stage = h('div.stage', canvas, h('div.band', h('i.band-a'), h('i.band-b')), h('canvas.pins', { hidden: true, 'aria-hidden': 'true' }), markBox, ruler, h('div.peel'), tools, capt, h('p.stage-load', { role: 'status' }, _('Loading the body', '正在加载人体')));
  panel = h('div.panel'); put(root, stage, panel);
  return canvas;
}
async function boot() {
  const canvas = buildStage(); drawTools();
  try {
    mod = await import('./body3d.js');
    body = new mod.Body3D(canvas, { frame, pick, hover, scan, layer: (n) => { if (n === 'skin' || n === 'organ' || n === 'bone') stage.classList.add('ready'); }, error: (e) => { console.error(e); if (!stage.classList.contains('ready')) fail(_('The 3D model did not load. Check your connection and reload. The lists still work.', '3D 模型没有加载成功，请检查网络后刷新。列表仍可使用。')); } });
    window.__body = body;
    body.setSex(store.sex); body.setTheme(document.documentElement.dataset.mode === 'dark'); body.setTone(store.look ?? 4);
  } catch (e) { console.error(e); fail(_('This browser cannot show 3D. The lists and guides still work.', '此浏览器无法显示 3D，列表和指南仍可使用。')); }
}
function fail(t) { failed = true; stage.classList.add('failed'); stage.querySelector('.stage-load').textContent = t; }
export function setTheme(dark) { body?.setTheme(dark); body?.setTone(store.look ?? 4); }

// ---------- stage overlays ----------
let layer = 'open';
function drawModes(mode) {
  layer = mode;
  put(stage.querySelector('.peel'), h('span.peel-t', _('Layers', '层次')), h('div', { role: 'group', 'aria-label': _('Layers', '层次') }, LAYERS.map(([id, n, c]) => h('button', { type: 'button', 'aria-pressed': String(id === mode), onclick: () => peel(id) }, h('i', { style: `background:${c}` }), phone() && id === 'open' ? _('Opened', '打开看') : L(n)))));
}
// Peel the body to another layer without leaving the page.
function peel(id) {
  if (root.classList.contains('detail')) return go(id === 'open' ? '/' : `/body/${id === 'pain' ? 'skin' : id}`);
  history.replaceState(null, '', '#' + (id === 'open' ? '/' : `/body/${id === 'pain' ? 'skin' : id}`));
  drawModes(id); body?.setSpot(null); setCaption(null); body?.setMode(id); if (reg) focusRegion(reg);
}
let reg = null;
function focusRegion(r) { reg = r; if (!body) return; if (layer === 'pain') body.setBand(r.y - 0.16, r.y + 0.16); body.aim({ yaw: YAW.front, y: r.y, x: r.x || 0, fit: r.fit }); }
function drawTools() {
  const t = (label, on, fn, pressed) => h('button', { type: 'button', onclick: fn, title: on || null, 'aria-pressed': pressed == null ? null : String(pressed) }, label);
  if (phone()) { // one button that steps round the body, to leave room for it
    const steps = [['front', ['Front', '正面']], ['side', ['Side', '侧面']], ['back', ['Back', '背面']]]; let i = 0;
    const b = h('button.turn', { type: 'button', onclick: () => { i = (i + 1) % 3; turn(steps[i][0]); name(); } }, icon('turn'), h('span')), name = () => { b.lastChild.textContent = L(steps[i][1]); b.setAttribute('aria-label', _(`Turn the body. Now: ${steps[i][1][0]}`, `转动人体，当前：${steps[i][1][1]}`)); }; name();
    return put(tools, b, h('button.turn.reset', { type: 'button', 'aria-label': _('Whole body', '全身'), onclick: () => { i = 0; name(); reg = null; body?.aim({ yaw: YAW.front }); drawRegions(); } }, icon('reset')), sexSwitch('.tg'));
  }
  put(tools, sexSwitch('.tg'),
    h('div.tg', t(_('Front', '正面'), null, () => turn('front')), t(_('Side', '侧面'), null, () => turn('side')), t(_('Back', '背面'), null, () => turn('back'))),
    h('div.tg.zoom', h('button', { type: 'button', 'aria-label': _('Zoom in', '放大'), onclick: () => body?.zoom(0.78) }, icon('plus')), h('button', { type: 'button', 'aria-label': _('Zoom out', '缩小'), onclick: () => body?.zoom(1.28) }, icon('minus')), h('button', { type: 'button', 'aria-label': _('Whole body', '全身'), onclick: () => { reg = null; body?.aim({ yaw: YAW.front }); drawRegions(); } }, icon('reset'))));
}
const turn = (v) => { if (body) { body.aim({ ...body.home, yaw: YAW[v] }); setTimeout(() => body.select(body.sel), 500); } };
matchMedia('(max-width:860px),(max-height:500px)').addEventListener('change', () => { if (!root.hidden && stage) dispatchEvent(new Event('bs:refresh')); });

let grip, gripLabel, levels = [];
function drawRuler() {
  if (!mod) return;
  gripLabel = h('span');
  grip = h('button.grip', { type: 'button', role: 'slider', 'aria-orientation': 'vertical', 'aria-label': _('Scan bar', '扫描条'), 'aria-valuemin': 0, 'aria-valuemax': 170 }, h('i'), gripLabel);
  levels = mod.LEVELS.map(([y, n]) => [y, h('button.lv', { type: 'button', tabindex: -1, onclick: () => { const r = REGIONS.reduce((a, b) => (Math.abs(b.y - y) < Math.abs(a.y - y) ? b : a)); focusRegion(r); drawRegions(); } }, L(n))]);
  put(ruler, ...levels.map((x) => x[1]), grip);
  let on = false;
  const mv = (e) => { const b = stage.getBoundingClientRect(); body.moveBand(body.worldY(e.clientY - b.top)); };
  grip.addEventListener('pointerdown', (e) => { on = true; grip.setPointerCapture(e.pointerId); e.preventDefault(); grip.focus({ preventScroll: true }); });
  grip.addEventListener('pointermove', (e) => on && mv(e));
  grip.addEventListener('pointerup', () => { on = false; }); grip.addEventListener('pointercancel', () => { on = false; });
  grip.addEventListener('keydown', (e) => { const d = { ArrowUp: 0.05, ArrowDown: -0.05, PageUp: 0.2, PageDown: -0.2 }[e.key]; if (d) { e.preventDefault(); const [a, b] = body.bandTo; body.moveBand((body.isFull ? 1.2 : (a + b) / 2) + d); } });
}
function slide(y) { const half = body.isFull ? 0.17 : (body.bandTo[1] - body.bandTo[0]) / 2; body.setBand(y - half, y + half); scan(y); }
function frame({ lo, hi, full, marks, moving }) {
  hook?.frame(moving);
  if (!grip) drawRuler();
  const bandEl = stage.querySelector('.band');
  bandEl.hidden = full;
  const a = body.screenY(hi), b = body.screenY(lo);
  bandEl.style.transform = `translateY(${a}px)`; bandEl.style.height = `${b - a}px`;
  const mid = full ? -99 : (a + b) / 2; grip.hidden = full || root.classList.contains('detail'); ruler.hidden = !root.classList.contains('home') || !!hook;
  grip.style.transform = `translateY(${Math.min(body.hgt - 24, Math.max(24, mid))}px)`;
  const c = (lo + hi) / 2, near = mod.LEVELS.reduce((p, q) => (Math.abs(q[0] - c) < Math.abs(p[0] - c) ? q : p));
  gripLabel.textContent = full ? _('Scan', '扫描') : L(near[1]);
  grip.setAttribute('aria-valuenow', Math.round(c * 100)); grip.setAttribute('aria-valuetext', gripLabel.textContent);
  for (const [y, e] of levels) { const p = body.screenY(y); e.style.transform = `translateY(${p}px)`; e.hidden = p < 24 || p > body.hgt - 16 || Math.abs(p - mid) < 30 || (!full && y === near[0]); }
  [...markBox.children].forEach((e, i) => { const m = marks[i]; e.hidden = !m; if (m) e.style.transform = `translate(${m[0]}px,${m[1]}px)`; });
}
function scan(y) { if (!root.classList.contains('home')) return; const r = REGIONS.reduce((a, b) => (Math.abs(b.y - y) < Math.abs(a.y - y) ? b : a)); if (r !== reg) { reg = r; drawRegions(); } }
function setCaption(p, sticky, more) {
  put(capt, ...(p ? [h('strong', L(p)), h('span', other(p)), more ? h('small', _('Tap again for the one beneath', '再点一次，看下面一层')) : null] : []));
  capt.classList.toggle('on', !!p); if (sticky) capt.dataset.sticky = '1'; else delete capt.dataset.sticky;
}
function hover(hit, p) {
  if (hook) return hook.hover(p);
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
function pick(hit, p) {
  if (hook) return hook.pick(p);
  if (quizHook) return quizHook(hit);
  if (!hit) { setCaption(null); body.setSpot(null); root.querySelectorAll('.anat [aria-pressed=true]').forEach((b) => b.setAttribute('aria-pressed', 'false')); return; }
  // Tapping the same place again goes one structure deeper, so covered muscles can be reached too.
  const i = body.spot ? hit.all.findIndex((x) => x.part === body.spot.part) : -1, again = i >= 0 && lastTop === hit.all[0].part; lastTop = hit.all[0].part;
  if (again && hit.layer !== 'skin') hit = { ...hit.all[(i + 1) % hit.all.length], all: hit.all };
  if (hit.layer === 'skin') return go(`/pain/${mod.spotAt(hit.point)}`);
  const n = structName(hit.part.name, hit.part.side, hit.group);
  body.spot = { layer: hit.layer, group: hit.group, part: hit.part };
  const to = guideFor(hit);
  if (to && location.hash.slice(1) !== to && !location.hash.startsWith('#/pain/')) { keepSpot = true; go(to); } else { body.apply(); openRow?.(hit.part.name); showBody(); }
  setCaption(n, true, hit.all.length > 1);
}
let keepSpot = false, lastTop = null;
const mine = (id) => { const o = ORGANS.find((x) => x.id === id); return !o?.sex || o.sex === store.sex; };
addEventListener('bs:sex', () => {
  if (!body) return; body.setSex(store.sex); lastTop = null; hook?.sex?.();
  if (root.hidden) return; const o = ORGANS.find((x) => `#/organ/${x.id}` === location.hash);
  if (o?.sex && o.sex !== store.sex) go('/body/organs'); else if (reg && !root.classList.contains('detail')) drawRegions();
});

// ---------- region index ----------
let index;
const col = (t, kind, list, src) => list.length ? h('div.col', h('h3', t), h('ul', list.map((id) => { const x = src.find((y) => y.id === id); return h('li', h('a', { href: `#/${kind}/${id}` }, L(x.n))); }))) : null;
function drawRegions() {
  if (!index) return;
  const r = reg;
  put(index.querySelector('.regions'), REGIONS.map((x) => h('button', { type: 'button', 'aria-expanded': String(r === x), 'aria-label': L(x.n), onclick: () => { r === x ? (reg = null, body?.aim({ yaw: YAW.front })) : focusRegion(x); drawRegions(); } }, L(phone() ? x.s : x.n))));
  const old = panel.querySelector('.pop'); old?.remove(); panel.querySelector('.pop-open')?.remove(); root.dataset.pop = 'closed';
  if (r) {
    const [, pop] = popup(root, { label: L(r.n), tools: h('h2', L(r.n)), onfit: () => { if (root.dataset.pop === 'closed' && reg) { reg = null; body?.aim({ yaw: YAW.front }); drawRegions(); } else refit(); } }, h('div.cols', col(_('What hurts', '疼痛'), 'pain', r.p, PAIN), col(_('Muscles', '肌肉'), 'muscle', r.m, MUSCLES), col(_('Organs', '器官'), 'organ', r.o.filter(mine), ORGANS), col(_('Bones', '骨骼'), 'bone', r.b, BONES)));
    panel.append(pop);
  }
  refit();
}
function listPanel() {
  index = h('div.index-home', h('header', h('h1', { tabindex: -1 }, _('Open up your body', '打开你的身体')), h('p', _('Choose a region, or tap anything you see.', '选一个部位，或直接点你看到的任何东西。')), h('div.regions', { role: 'group', 'aria-label': _('Body regions', '身体部位') }), h('a.sos', { href: '#/aid' }, icon('phone'), _(`Emergency? Call ${region().num}`, `紧急情况？拨打 ${region().num}`)), h('p.more', h('a', { href: '#/guides' }, _('All guides', '全部指南')), h('a', { href: '#/quiz' }, _('Test yourself', '考考自己')), h('a', { href: '#/about' }, _('About', '关于'))))); delete root.dataset.pop;
  if (phone()) index.append(h('nav.corner', { 'aria-label': _('More', '更多') }, h('a', { href: '#/guides' }, icon('list'), _('Guides', '指南')), h('a', { href: '#/quiz' }, icon('check'), _('Quiz', '测验'))));
  put(panel, index); drawRegions();
}
function backTo() { return h('a.backlink', { href: '#/' }, icon('back'), _('Back to the body', '返回身体')); }
const toolsFor = (n, id, extra) => [extra, saveButton(id), h('button.tool', { type: 'button', onclick: () => share(L(n)) }, icon('share'), _('Share', '分享'))];
// A guide is a title on the stage plus a pop-up with the details.
function guide(n, lead, id, extra, legend, ...kids) {
  const small = phone(), inPop = small || innerWidth < 1240, [open, pop] = popup(root, { label: L(n), tools: small ? [] : toolsFor(n, id, extra), close: !small, onfit: refit }, small ? h('div.lead-row', h('p.lead', lead), extra) : null, inPop ? legend : null, ...kids);
  put(panel, h('div.banner', backTo(), h('header.p-top', h('h1', { tabindex: -1 }, L(n)), h('p.alt', other(n)), h('p.lead', lead)), inPop ? null : legend, small ? h('div.bar-tools', toolsFor(n, id)) : null, open), pop); refit();
}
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
  guide(p.n, L(p.hook), `pain/${p.id}`, h('a.tool', { href: `#/me?log=${p.id}` }, icon('pen'), _('Log pain', '记录')), failed ? null : h('div.legend', h('h2', _('On the body', '图上标注')), keysList(p)), warnCheck(p), h('article',
    sec(_('What it often is', '常见原因'), h('dl.defs', p.causes.map(([n, d]) => h('div', h('dt', L(n)), h('dd', L(d)))))),
    sec(_('Do this today', '今天就做'), ul(p.today, '.ticks')),
    ids.length ? sec(_('Moves that help', '有帮助的动作'), h('div.moves', ids.map((id) => moveRow(id))), startButton(ids, L(p.n))) : null,
    sec(_('So it does not come back', '避免复发'), ul(p.prevent)), sources(p.src),
    h('p.fine', _('A pharmacist can tell you which painkiller suits you. This guide does not replace a doctor.', '止痛药怎么选可以问药师。本指南不能代替医生。'))));
}
// ---------- anatomy details, after Gray (1918) ----------
let gray, openRow = null;
const loadGray = () => (gray ??= Promise.all([import('./data/gray-muscles.js'), import('./data/gray-body.js')]).then(([a, b]) => ({ ...a, ...b })));
const exact = (names) => '^(?:' + names.map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')$';
// Light up one structure and turn what covers it to glass.
function light(lay, group, names, title) {
  if (!body) return; body.spot = names ? { layer: lay, group, re: exact(names) } : null; body.apply(); if (names) showBody(); setCaption(title || null, !!title);
}
const grayNote = () => h('p.fine', _('Attachments and measurements follow ', '附着点与尺寸参考'), h('a', { href: 'https://theodora.com/anatomy/index.html', target: '_blank', rel: 'noopener' }, _('Gray’s Anatomy, 1918 edition', '《格氏解剖学》1918 年版')), _(', with present-day names. Bodies differ.', '，名称采用现行术语。人与人之间有差异。'));
function muscleAnatomy(id) {
  const box = h('section.anat', h('h2', _('The muscles here', '这里的肌肉')), h('p.fine', _('Open one to light it up on the body.', '点开一块，它会在人体上亮起来。')));
  openRow = null;
  loadGray().then(({ ATTACH }) => {
    const list = ATTACH[id] || [], rows = list.map((m) => {
      const t = m.title || structName(m.parts[0], '', id), dl = h('dl', [[_('From', '起点'), m.o], [_('To', '止点'), m.i], [_('Nerve', '神经'), m.n], [_('Action', '作用'), m.act]].filter((x) => x[1]).map(([k, v]) => h('div', h('dt', k), h('dd', L(v)))));
      const d = h('details', { ontoggle: () => { if (d.open) { rows.forEach((x) => { if (x !== d) x.open = false; }); if (!d.quiet) light('muscle', id, m.parts, t); } else if (!rows.some((x) => x.open)) light(null); d.quiet = false; } }, h('summary', h('strong', L(t)), h('span', other(t))), dl); d.parts = m.parts; return d;
    });
    const more = rows.length > 7 ? h('button.tool', { type: 'button', onclick: () => { rows.forEach((x) => { x.hidden = false; }); more.remove(); } }, _(`Show all ${rows.length}`, `显示全部 ${rows.length} 块`)) : null;
    if (more) rows.forEach((x, i) => { x.hidden = i > 5; });
    box.append(h('div.rows', rows), ...(more ? [more] : []), grayNote());
    openRow = (name) => { const d = rows.find((x) => x.parts.includes(name)); if (!d) return; rows.forEach((x) => { if (x !== d) { x.quiet = x.open; x.open = false; } }); d.hidden = false; if (!d.open) { d.quiet = true; d.open = true; } requestAnimationFrame(() => d.scrollIntoView({ block: phone() ? 'start' : 'nearest' })); };
    if (body?.spot?.part && body.spot.group === id) openRow(body.spot.part.name);
  });
  return box;
}
function factSheet(kind, x) {
  const box = h('section.anat', h('h2', _('Anatomy', '解剖')));
  openRow = null;
  loadGray().then((G) => {
    const f = (kind === 'bone' ? G.BONE_FACTS : G.ORGAN_FACTS)[x.id] || {};
    box.append(h('dl.sheet', Object.keys(G.FIELDS).filter((k) => f[k]).map((k) => h('div', h('dt', L(G.FIELDS[k])), h('dd', L(f[k]))))));
    const on = kind === 'bone' ? [['bone', x.id]] : x.on, slot = h('div'); box.append(slot, grayNote());
    if (!body || on.length > 1 || ['arteries', 'nerves', 'lymph', 'skin', 'bones'].includes(x.id)) return;
    const [lay, g] = on[0];
    body.load(lay).then(() => {
      const by = new Map(); for (const p of body.layers[lay]?.parts[g]?.userData.parts || []) { const t = structName(p.name, '', g); const k = t[0]; if (!by.has(k)) by.set(k, { t, names: new Set() }); by.get(k).names.add(p.name); }
      if (by.size < 2) return;
      const chips = [...by.values()].map(({ t, names }) => { const b = h('button.chip', { type: 'button', 'aria-pressed': 'false', onclick: () => { const was = b.getAttribute('aria-pressed') === 'true'; chips.forEach((c) => c.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', String(!was)); was ? light(null) : light(lay, g, [...names], t); } }, L(t)); b.names = names; return b; });
      const all = chips.length > 16 ? h('button.tool', { type: 'button', onclick: () => { chips.forEach((c) => { c.hidden = false; }); all.remove(); } }, _(`Show all ${chips.length}`, `显示全部 ${chips.length} 项`)) : null; if (all) chips.forEach((c, i) => { c.hidden = i > 13; });
      slot.append(h('h3', _('Find each part', '逐个找一找')), h('div.chips', chips), ...(all ? [all] : []));
      openRow = (name) => { chips.forEach((c) => { const y = c.names.has(name); c.setAttribute('aria-pressed', String(y)); if (y) c.hidden = false; }); };
      if (body.spot?.part && body.spot.group === g) openRow(body.spot.part.name);
    });
  });
  return box;
}
function musclePanel(m) {
  const rel = m.pain.map((id) => PAIN.find((p) => p.id === id));
  guide(m.n, L(m.job), `muscle/${m.id}`, m.plan === false ? null : h('a.tool', { href: `#/move?m=${m.id}` }, icon('plus'), _('Workout', '加入训练')), null, muscleAnatomy(m.id), h('div', h('div.note', sec(m.plan === false ? _('Watch for', '留意') : _('A sign it needs work', '需要锻炼的信号'), h('p', L(m.sign))), m.plan === false ? null : sec(_('How often', '多久练一次'), h('p', _('Twice a week, with at least a day between. Add a little weight or a few reps when the last two feel easy.', '每周两次，中间至少隔一天。最后两下觉得轻松时，再加一点重量或次数。'))), sec(_('Good to know', '小知识'), h('p', L(m.fact))))), h('article',
    m.train.length ? sec(_('Train it', '怎么练'), h('div.moves', m.train.map((id, i) => moveRow(id, { open: i === 0 }))), startButton(m.train, L(m.n))) : null,
    m.stretch.length ? sec(_('Stretch it', '怎么拉伸'), h('div.moves', m.stretch.map((id) => moveRow(id)))) : null,
    sec(_('Common mistakes', '常见错误'), ul(m.wrong)),
    sec(_('If it hurts', '如果疼'), h('div.links', rel.map((p) => h('a.chip', { href: `#/pain/${p.id}` }, L(p.n)))))));
}
function organPanel(o) {
  guide(o.n, L(o.job), `organ/${o.id}`, null, null,
    h('section.warn', h('h2', _('Get checked if you notice', '出现这些情况要检查')), ul(o.warn)), h('article', h('p.num', h('b', o.num[0]), ' ', L(o.num[1])), factSheet('organ', o),
    sec(_('What harms it', '什么会伤害它'), ul(o.harm)), sec(_('Look after it', '怎么保养'), ul(o.care, '.ticks')), sources(o.src),
    o.id === 'nerves' ? h('p.fine', _('Every nerve shown follows the Z-Anatomy atlas. The atlas has no phrenic, splanchnic, greater occipital or inferior gluteal nerve, so they are not drawn.', '图中每条神经都按 Z-Anatomy 图谱绘制。图谱里没有膈神经、内脏神经、枕大神经和臀下神经，所以没有画出。')) : o.id === 'arteries' ? h('p.fine', _('Named vessels follow the Z-Anatomy atlas. The finest twigs are drawn for illustration.', '有名称的血管按 Z-Anatomy 图谱绘制，最细的分支为示意。')) : null,
    h('p.fine', _('General information, not a diagnosis.', '仅供一般参考，不能代替诊断。'))));
}
function bonePanel(b) {
  const p = PAIN.find((x) => x.id === b.pain);
  guide(b.n, L(b.f), `bone/${b.id}`, null, null, h('article', factSheet('bone', b), sec(_('If it hurts here', '如果这里疼'), h('div.links', h('a.chip', { href: `#/pain/${p.id}` }, L(p.n)))), sec(_('Keep bones strong', '让骨头更强壮'), h('p', h('a', { href: '#/organ/bones' }, _('What harms bones, and what builds them', '什么伤骨，什么强骨'))))));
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
    const src = { muscles: MUSCLES.filter((x) => !['pelvicfloor', 'rotator', 'midback', 'hipflexors', 'throat', 'ribmuscles'].includes(x.id)), organs: ORGANS.filter((x) => mine(x.id) && !['breasts', 'prostate', 'testes', 'bones', 'skin', 'arteries', 'nerves', 'lymph', 'diaphragm', 'adrenals', 'oesophagus', 'tonsils', 'pancreas'].includes(x.id)), bones: BONES.filter((x) => !['joints', 'discs'].includes(x.id)) }[set];
    pool = [...src].sort(() => Math.random() - 0.5).slice(0, 10); n = 0; score = 0; ask();
  }
  function ask() {
    q = pool[n]; tries = 0; const lay = { muscles: 'muscle', organs: 'organ', bones: 'bone' }[set];
    body.setSpot(null); body.select(null); body.aim({ yaw: YAW.front });
    const msg = h('p.q-msg', { 'aria-live': 'polite' });
    requestAnimationFrame(refit); put(box, h('p.q-n', _(`Question ${n + 1} of ${pool.length}`, `第 ${n + 1} 题，共 ${pool.length} 题`) + _(`. Score ${score}`, `，得分 ${score}`)), h('h1.q', { tabindex: -1 }, label(q)), h('p.lead', _('Tap it on the body. Drag to turn.', '在身体上点出来，拖动可以旋转。')), msg, h('div.tools', h('button.tool', { type: 'button', onclick: () => reveal(false) }, _('Show me', '告诉我'))));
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
  if (hook) { hook.close(); hook = null; } root.classList.toggle('tcm', kind === 'tcm'); root.classList.toggle('detail', ['pain', 'muscle', 'organ', 'bone'].includes(kind) || (kind === 'tcm' && !!parts[2])); root.classList.toggle('is-quiz', kind === 'quiz'); root.classList.toggle('home', !['pain', 'muscle', 'organ', 'bone', 'quiz'].includes(kind) && !(kind === 'tcm' && parts[2])); delete root.dataset.pop; body?.resize();
  panel.scrollTop = 0;
  if (kind === 'tcm') { hook = tcmMap({ root, stage, panel, body, capt: setCaption, failed, refit, tools: toolsFor, parts }); return hook.title; }
  if (kind === 'pain') {
    const p = PAIN.find((x) => x.id === id); if (!p) return go('/');
    drawModes('pain'); painPanel(p);
    if (body) { const s = mod.SPOTS[id]; if (body.mode !== 'pain') body.setMode('pain', { window: s.win }); else body.setBand(...s.win); put(markBox, ...p.keys.map((_k, i) => h('i', { hidden: true }, i + 1))); body.aim(s); body.select({ keys: p.keys.map(toKey) }); }
    return p.n;
  }
  const one = (list, mode, draw, groups) => {
    const x = list.find((y) => y.id === id); if (!x) { go(`/body/${mode}`); return null; }
    if (x.sex && x.sex !== store.sex) pickSex(x.sex); // a page about the womb opens on the female body
    drawModes(mode); draw(x);
    if (body) {
      if (body.mode !== mode) body.setMode(mode); else body.setBand(-0.1, 1.85);
      if (keep) body.spot = keep && body.spot; body.select({ groups: groups(x) });
      const y = HEIGHT[id], tall = ['arteries', 'nerves', 'skin', 'bones', 'discs', 'femur', 'shinbones', 'humerus'].includes(id);
      const small = ['handbones', 'pelvicfloor', 'face', 'jawmuscles', 'throat', 'handmuscles', 'footmuscles', 'joints', 'eyes', 'teeth', 'tonsils', 'thyroid', 'adrenals', 'gallbladder', 'appendix', 'pancreas', 'spleen', 'bladder', 'uterus', 'prostate', 'testes', 'patella', 'mandible', 'footbones', 'brain', 'skull'].includes(id);
      const armX = { biceps: 0.12, triceps: 0.12, forearms: 0.18, handbones: 0.2, handmuscles: 0.2, forearmbones: 0.18, humerus: 0.1 }[id] || 0;
      if (!keep) body.aim({ yaw: YAW[x.view || (['scapula', 'lowerspine', 'upperspine', 'neckbones', 'discs'].includes(id) ? 'back' : 'front')], y: tall ? 0.86 : Math.max(0.2, y), x: armX, fit: tall ? 1.86 : small ? (phone() ? 0.5 : 0.62) : phone() ? (mode === 'organs' ? 0.6 : 0.78) : 0.95 });
    }
    return x.n;
  };
  if (kind === 'muscle') return one(MUSCLES, 'muscles', musclePanel, (m) => [['muscle', m.id]]);
  if (kind === 'organ') return one(ORGANS, 'organs', organPanel, (o) => o.on);
  if (kind === 'bone') return one(BONES, 'bones', bonePanel, (b) => [['bone', b.id]]);
  if (kind === 'quiz') { stageMode('muscles'); quizPanel(); refit(); return ['Quiz', '小测验']; }
  const mode = id === 'skin' ? 'pain' : LAYERS.some((m) => m[0] === id) ? id : 'open';
  reg = null; drawModes(mode); listPanel();
  if (body) { body.setMode(mode); refit(); body.aim({ yaw: YAW.front }); }
  return ['Open up your body', '打开你的身体'];
}
