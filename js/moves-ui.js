// Move cards, routines, the workout builder and the guided player.
import { h, put, L, _, other, icon, store, save, toast, go, saveButton, share, sexSwitch } from './core.js';
import { MOVES, ROUTINES } from './data/moves.js';
import { MUSCLES } from './data/muscles.js';
import { EXTRA } from './data/moves3d.js';
import { trainer, canTrain } from './trainer.js';

export const KIND = { stretch: ['Stretch', '拉伸'], strength: ['Strength', '力量'], mobility: ['Mobility', '活动度'] };
export const KIT = { none: ['No kit', '徒手'], chair: ['Chair', '椅子'], db: ['Dumbbells', '哑铃'], band: ['Band', '弹力带'], bar: ['Bar', '单杠'] };
const REST = 15;
const workSecs = (m) => m.secs || Math.max(20, m.reps * 4);
export const moveSecs = (m, sets = m.sets) => (workSecs(m) * (m.sides ? 2 : 1) + REST) * sets;
export const mins = (ids, sets) => Math.max(1, Math.round(ids.reduce((s, id) => s + moveSecs(MOVES[id], sets?.[id] ?? MOVES[id].sets), 0) / 60));
export const dose = (m, sets = m.sets) => {
  const n = m.secs ? _(`${m.secs} seconds`, `${m.secs} 秒`) : _(`${m.reps} reps`, `${m.reps} 次`);
  return (sets > 1 ? _(`${sets} sets of ${n}`, `${sets} 组，每组 ${n}`) : n) + (m.sides ? _(', each side', '，两侧都做') : '');
};
const rsets = (r) => Object.fromEntries(r.m.map((id) => [id, r.sets]));
const muscleNames = (m) => m.muscles.map((id) => MUSCLES.find((x) => x.id === id)).filter(Boolean);

// A picture for lists, and the live 3D figure for one move at a time.
const has = (id) => !!(MOVES[id]?.fig || EXTRA[id]?.p);
const still = (id) => (has(id) ? h('img', { src: `moves/${id}.webp`, alt: '', loading: 'lazy', width: 320, height: 240 }) : icon('move'));
function live(id) {
  if (!has(id)) return null;
  let T = canTrain() ? trainer() : null; const m = MOVES[id], box = h('div.trainer', still(id));
  if (!T) return box;
  const play = h('button', { type: 'button', onclick: () => { T.playing = !T.playing; draw(); } }), slow = h('button', { type: 'button', onclick: () => { T.speed = T.speed === 1 ? 0.5 : 1; draw(); } }, '½×');
  const draw = () => { play.replaceChildren(icon(T.playing ? 'pause' : 'play')); play.setAttribute('aria-label', T.playing ? _('Pause', '暂停') : _('Play', '播放')); slow.setAttribute('aria-pressed', String(T.speed !== 1)); slow.setAttribute('aria-label', _('Half speed', '半速')); };
  const turn = (d, i, t) => h('button', { type: 'button', 'aria-label': t, onclick: () => T.turn(d) }, icon(i));
  box.append(h('div.tr-ctl', play, slow, turn(-0.6, 'turnl', _('Turn left', '向左转')), turn(0.6, 'turnr', _('Turn right', '向右转'))), sexSwitch('.tg'), h('span.tr-key', h('i'), _('Working muscles', '发力肌肉')));
  const other_ = () => { if (!box.isConnected) return removeEventListener('bs:sex', other_); if (box.classList.contains('live')) { box.classList.remove('live'); box.start(); } };
  addEventListener('bs:sex', other_);
  box.start = () => { T = trainer(); T.on = draw; T.mount(box, { ...m, id }); draw(); };
  return box;
}
const whenShown = (box) => { if (!box?.start) return box; const io = new IntersectionObserver(([x]) => { if (x.isIntersecting) { io.disconnect(); box.start(); } }); io.observe(box); return box; };
// Pictures show the near limb working, so mirror them when the spoken side is the other one.
const mirrored = (id, side) => { const s = { ...MOVES[id].fig, ...EXTRA[id] }, right = (s.v === 'front') === (s.work === 'B'); return !!side && (side === 'r') !== right; };

export function moveRow(id, { open = false } = {}) {
  const m = MOVES[id];
  const figBox = live(id);
  const d = h('details.move', { open, ontoggle: (e) => { if (e.target.open && figBox?.start) figBox.start(); } }, h('summary', h('span.move-pic', still(id)), h('span.move-t', h('strong', L(m.n)), h('span', dose(m)))),
    h('div.move-body', figBox, h('ol.steps', m.how.map((s) => h('li', L(s)))), h('p.care', h('strong', _('Take care: ', '注意：')), L(m.care)), h('p', h('a', { href: `#/move/${id}` }, _('Open this move', '查看完整动作')))));
  return d;
}
export const startButton = (ids, title, label) => h('button.btn', { type: 'button', onclick: () => begin(ids, title) }, icon('play'), label || _(`Start, about ${mins(ids)} min`, `开始，约 ${mins(ids)} 分钟`));

// ---------- pages ----------
export function movePage(preset) {
  const picked = new Set(preset ? [preset] : ['quads', 'chest', 'midback']);
  let kit = 'none', time = 20, seed = 0;
  const out = h('div.plan');
  const chips = h('div.chips', { role: 'group', 'aria-label': _('Muscles', '肌肉') });
  const drawChips = () => put(chips, ...MUSCLES.filter((m) => m.plan !== false).map((m) => h('button.chip', { type: 'button', 'aria-pressed': String(picked.has(m.id)), onclick: () => { picked.has(m.id) ? picked.delete(m.id) : picked.add(m.id); drawChips(); plan(); } }, L(m.n))));
  const seg = (label, opts, get, set) => { const box = h('div.seg', { role: 'group', 'aria-label': label }); const draw = () => put(box, ...opts.map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(get() === v), onclick: () => { set(v); draw(); plan(); } }, t))); draw(); return h('div.field', h('span.label', label), box); };
  function build() {
    const allow = { none: ['none', 'chair'], db: ['none', 'chair', 'db'], all: ['none', 'chair', 'db', 'band', 'bar'] }[kit];
    const prefer = { none: [], db: ['db'], all: ['bar', 'db', 'band'] }[kit];
    const pools = [...picked].map((id) => { const m = MUSCLES.find((x) => x.id === id); const extra = Object.values(MOVES).filter((x) => x.kind === 'strength' && x.muscles[0] === id).map((x) => x.id); const all = [...new Set([...m.train, ...extra])].filter((x) => allow.includes(MOVES[x].kit)); all.sort((a, b) => prefer.includes(MOVES[b].kit) - prefer.includes(MOVES[a].kit)); return all.length ? [...all.slice(seed % all.length), ...all.slice(0, seed % all.length)] : all; });
    const list = [], cap = time * 60; let t = 60, any = true;
    const stretch = [...new Set([...picked].flatMap((id) => MUSCLES.find((x) => x.id === id).stretch))].slice(0, time > 15 ? 2 : 1);
    const st = stretch.reduce((s, id) => s + moveSecs(MOVES[id], 1), 0);
    const sets = time <= 10 ? 2 : 3;
    for (let i = 0; any && i < 8; i++) { any = false; for (const p of pools) { const id = p[i]; if (!id) continue; any = true; if (list.includes(id)) continue; const c = moveSecs(MOVES[id], sets); if (t + c + st > cap && list.length) continue; list.push(id); t += c; } }
    return { ids: [...list, ...stretch.filter((x) => !list.includes(x))], sets: Object.fromEntries([...list.map((x) => [x, sets]), ...stretch.map((x) => [x, 1])]) };
  }
  function plan() {
    if (!picked.size) return put(out, h('p.empty', _('Pick at least one muscle to get a plan.', '至少选一个部位，就能生成计划。')));
    const { ids, sets } = build();
    const draw = () => put(out, 
      h('div.plan-top', h('h3', _(`${ids.length} moves, about ${mins(ids, sets)} min`, `${ids.length} 个动作，约 ${mins(ids, sets)} 分钟`)), h('button.tool', { type: 'button', onclick: () => { seed++; plan(); } }, icon('reset'), _('Shuffle', '换一批'))),
      h('ol.plan-list', ids.map((id, i) => h('li', h('span.move-pic', still(id)), h('a', { href: `#/move/${id}` }, h('strong', L(MOVES[id].n)), h('span', dose(MOVES[id], sets[id]))), h('button.icon', { type: 'button', 'aria-label': _('Remove', '移除') + ' ' + L(MOVES[id].n), onclick: () => { ids.splice(i, 1); ids.length ? draw() : plan(); } }, icon('close'))))),
      h('button.btn', { type: 'button', onclick: () => begin(ids, _('My workout', '我的训练'), sets) }, icon('play'), _('Start workout', '开始训练')));
    draw();
  }
  drawChips(); plan();
  let filter = 'all';
  const lib = h('div.lib');
  const libTabs = h('div.seg.wrap', { role: 'group', 'aria-label': _('Filter moves', '筛选动作') });
  const drawLib = () => {
    put(libTabs, ...[['all', _('All', '全部')], ...Object.entries(KIND).map(([k, v]) => [k, L(v)])].map(([k, t]) => h('button', { type: 'button', 'aria-pressed': String(filter === k), onclick: () => { filter = k; drawLib(); } }, t)));
    put(lib, ...Object.values(MOVES).filter((m) => filter === 'all' || m.kind === filter).map((m) => h('a.lib-item', { href: `#/move/${m.id}` }, h('span.move-pic', still(m.id)), h('strong', L(m.n)), h('span', L(KIND[m.kind]) + _(', ', '，') + L(KIT[m.kit])))));
  };
  drawLib();
  const week = store.sessions.filter((s) => Date.now() - s.t < 7 * 864e5);
  return h('div.page',
    h('header.page-top', h('h1', { tabindex: -1 }, _('Exercise', '锻炼')), h('p.lead', _('Pick a ready-made routine, or build one around the muscles you want.', '选一个现成的方案，或者按想练的部位生成一个。')),
      week.length ? h('p.week', _(`Last 7 days: ${week.length} ${week.length === 1 ? 'session' : 'sessions'}, ${Math.round(week.reduce((s, x) => s + x.m, 0))} minutes.`, `最近 7 天：${week.length} 次，共 ${Math.round(week.reduce((s, x) => s + x.m, 0))} 分钟。`)) : null),
    h('section', h('h2', _('Ready-made routines', '现成方案')), h('div.routines', ROUTINES.map((r) => h('button.routine', { type: 'button', onclick: () => begin(r.m, L(r.n), rsets(r)) }, h('span.move-pic', still(r.m.find(has))), h('span.routine-t', h('strong', L(r.n)), h('span', L(r.d))), h('span.routine-m', _(`${mins(r.m, rsets(r))} min`, `${mins(r.m, rsets(r))} 分钟`)))))),
    h('section#build', h('h2', _('Build your own', '自己搭配')), h('div.builder', h('div.builder-in', h('span.label', _('Muscles to train', '想练的部位')), chips, seg(_('Kit', '器材'), [['none', _('None', '徒手')], ['db', _('Dumbbells', '哑铃')], ['all', _('Dumbbells, band, bar', '哑铃、弹力带、单杠')]], () => kit, (v) => { kit = v; }), seg(_('Time', '时间'), [[10, _('10 min', '10 分钟')], [20, _('20 min', '20 分钟')], [30, _('30 min', '30 分钟')]], () => time, (v) => { time = v; })), out)),
    h('section', h('h2', _('All moves', '全部动作')), libTabs, lib),
    h('p.fine', _('Adults: aim for 150 minutes or more of moderate activity a week, and work your muscles on two days. Check with a doctor first if you are pregnant, unwell or new to exercise after a long gap.', '成年人建议每周至少 150 分钟中等强度活动，并有两天做力量训练。怀孕、身体不适或很久没运动的人，请先咨询医生。')));
}
export function moveDetail(id) {
  const m = MOVES[id]; if (!m) return null;
  return h('div.page.movepage', h('a.backlink', { href: '#/move' }, icon('back'), _('All moves', '全部动作')),
    h('header.page-top', h('h1', { tabindex: -1 }, L(m.n)), h('p.alt', other(m.n)), h('p.lead', dose(m) + _('. ', '。') + L(KIND[m.kind]) + _(', ', '，') + L(KIT[m.kit]).toLowerCase() + _('.', '。'))),
    whenShown(live(id)),
    h('div.tools', startButton([id], L(m.n)), saveButton('move/' + id), h('button.tool', { type: 'button', onclick: () => share(L(m.n)) }, icon('share'), _('Share', '分享'))),
    h('section', h('h2', _('How to do it', '怎么做')), h('ol.steps', m.how.map((s) => h('li', L(s)))), h('p.care', h('strong', _('Take care: ', '注意：')), L(m.care))),
    h('section', h('h2', _('Works on', '锻炼部位')), h('div.links', muscleNames(m).map((x) => h('a.chip', { href: `#/muscle/${x.id}` }, L(x.n))))));
}

// ---------- player ----------
let session = null;
export function begin(ids, title, sets = {}) {
  const steps = [];
  for (const id of ids) {
    const m = MOVES[id], n = sets[id] ?? m.sets;
    for (let s = 1; s <= n; s++) for (const side of m.sides ? ['l', 'r'] : ['']) steps.push({ id, side, set: s, of: n, secs: workSecs(m) });
  }
  session = { title, steps, from: location.hash.slice(1) || '/', count: ids.length }; go('/play');
}
const say = (t) => { if (!store.voice || !('speechSynthesis' in window)) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = store.lang === 'zh' ? 'zh-CN' : 'en-AU'; u.rate = 0.98; speechSynthesis.speak(u); };
export function player() {
  if (!session) { queueMicrotask(() => go('/move')); return h('div'); }
  const S = session; let i = 0, phase = 'ready', left = 5, paused = false, timer, lock, spent = 0, lastFig;
  const fig = h('div.pl-fig'), name = h('h1', { tabindex: -1 }), sub = h('p.pl-sub'), clock = h('div.pl-clock', { role: 'timer' }), cue = h('p.pl-cue'), bar = h('div.pl-bar', h('i')), next = h('p.pl-next');
  const pauseB = h('button.btn.big', { type: 'button', onclick: () => { paused = !paused; if (paused && 'speechSynthesis' in window) speechSynthesis.cancel(); draw(); } });
  const voiceB = h('button.icon', { type: 'button', onclick: () => { store.voice = !store.voice; save(); if (!store.voice && 'speechSynthesis' in window) speechSynthesis.cancel(); draw(); } });
  const stop = () => { clearInterval(timer); lock?.release?.(); if ('speechSynthesis' in window) speechSynthesis.cancel(); };
  const root = h('div.player', { role: 'dialog', 'aria-modal': 'true', 'aria-label': S.title },
    h('div.pl-top', h('span', S.title), voiceB, h('button.icon', { type: 'button', 'aria-label': _('End session', '结束训练'), onclick: () => { stop(); go(S.from); } }, icon('close'))), bar, h('div.pl-main', fig, h('div.pl-text', name, sub, clock, cue)),
    h('div.pl-ctl', h('button.icon', { type: 'button', 'aria-label': _('Previous', '上一个'), onclick: () => enter(Math.max(0, i - 1)) }, icon('prev')), pauseB, h('button.icon', { type: 'button', 'aria-label': _('Next', '下一个'), onclick: () => advance(true) }, icon('next'))), next);
  const sideT = (s) => (s.side ? (s.side === 'l' ? _('Left side', '左侧') : _('Right side', '右侧')) : '');
  function draw() {
    const s = S.steps[i], m = MOVES[s.id];
    if (lastFig !== s.id) { const f = live(s.id); put(fig, f || icon('move')); f?.start?.(); lastFig = s.id; }
    fig.classList.toggle('flip', mirrored(s.id, s.side));
    name.textContent = phase === 'rest' ? _('Rest', '休息') : L(m.n);
    sub.textContent = [phase === 'rest' ? _('Next: ', '接下来：') + L(m.n) : '', sideT(s), s.of > 1 ? _(`Set ${s.set} of ${s.of}`, `第 ${s.set} 组，共 ${s.of} 组`) : ''].filter(Boolean).join(_(', ', '，'));
    clock.textContent = phase === 'work' && m.reps ? _(`${m.reps} reps`, `${m.reps} 次`) : left;
    clock.dataset.left = phase === 'work' && m.reps ? _(`${left} s`, `${left} 秒`) : phase === 'ready' ? _('Get ready', '准备') : _('seconds', '秒');
    cue.textContent = L(m.how[phase === 'work' ? Math.min(m.how.length - 1, Math.floor(((s.secs - left) / s.secs) * m.how.length)) : 0]);
    bar.firstChild.style.width = ((i + (phase === 'work' ? 1 - left / s.secs : 0)) / S.steps.length) * 100 + '%';
    pauseB.replaceChildren(icon(paused ? 'play' : 'pause'), paused ? _('Resume', '继续') : _('Pause', '暂停'));
    voiceB.replaceChildren(icon(store.voice ? 'sound' : 'mute')); voiceB.setAttribute('aria-label', store.voice ? _('Turn voice off', '关闭语音') : _('Turn voice on', '打开语音'));
    const n = S.steps.slice(i + 1).find((x) => x.id !== s.id); next.textContent = n ? _('After this: ', '之后：') + L(MOVES[n.id].n) : _('Last move', '最后一个动作');
  }
  function enter(k, rest) { i = k; const s = S.steps[i], m = MOVES[s.id]; phase = rest ? 'rest' : 'ready'; left = rest ? REST : 5; say([rest ? _('Rest.', '休息。') : '', L(m.n), sideT(s), rest ? '' : L(m.how[0])].filter(Boolean).join(_('. ', '，'))); draw(); }
  function advance(skip) {
    if (phase !== 'work' && !skip) { phase = 'work'; left = S.steps[i].secs; say(_('Go', '开始')); return draw(); }
    if (i + 1 >= S.steps.length) return finish();
    const same = S.steps[i + 1].id === S.steps[i].id && S.steps[i + 1].set === S.steps[i].set; enter(i + 1, !same && !skip);
  }
  function finish() {
    stop(); const m = Math.max(1, Math.round(spent / 60)); store.sessions.push({ t: Date.now(), m, n: S.title }); store.sessions = store.sessions.slice(-400); save(); say(_('Done. Well moved.', '完成，做得好。'));
    put(root, h('div.pl-done', icon('check'), h('h1', _('Done', '完成')), h('p', _(`${S.title}: ${m} ${m === 1 ? 'minute' : 'minutes'}, ${S.count} ${S.count === 1 ? 'move' : 'moves'}.`, `${S.title}：${m} 分钟，${S.count} 个动作。`)), h('div.tools', h('button.btn', { type: 'button', onclick: () => go(S.from) }, _('Back', '返回')), h('button.tool', { type: 'button', onclick: () => go('/me') }, _('Log how it feels', '记录感受')))));
  }
  const wake = () => navigator.wakeLock?.request('screen').then((l) => { lock = l; }).catch(() => {});
  wake(); enter(0);
  let seen = false;
  timer = setInterval(() => { if (!root.isConnected) { if (seen) stop(); return; } seen = true; if (paused) return; spent++; left--; if (left <= 0) advance(); else draw(); }, 1000);
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape') { stop(); go(S.from); } if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); pauseB.click(); } });
  return root;
}
