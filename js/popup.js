// The details panel used on every body screen: a card on wide screens, a sheet that follows the finger on phones, a side panel on phones held sideways.
import { h, _, icon } from './core.js';
export const flat = () => innerHeight <= 500 && innerWidth > innerHeight; // a phone held sideways
export const phone = () => innerWidth <= 860 || flat();
let current = null;
// Short tab names, so that all of a guide's tabs fit across a phone. null: a side note that needs no tab of its own.
const TAB = { 'On the body': ['Map', '标注'], 'Check these first': ['Urgent', '警示'], 'What it often is': ['Causes', '原因'], 'Do this today': ['Today', '今天'], 'Moves that help': ['Moves', '动作'], 'So it does not come back': ['Prevent', '预防'], 'Checked against': null, 'The muscles here': ['Muscles', '肌肉'], 'A sign it needs work': null, 'How often': null, 'Good to know': null, 'Watch for': null, 'Train it': ['Train', '锻炼'], 'Stretch it': ['Stretch', '拉伸'], 'Common mistakes': ['Mistakes', '错误'], 'If it hurts': ['Pain', '疼痛'], 'Get checked if you notice': ['Signs', '信号'], 'What harms it': ['Harm', '伤害'], 'Look after it': ['Care', '保养'], 'If it hurts here': ['Pain', '疼痛'], 'Keep bones strong': ['Care', '保养'], 'Traditionally linked with': ['Uses', '主治'], 'Traditionally used for': ['Uses', '主治'], 'Where it is': ['Where', '定位'], 'Press it yourself': ['Press', '按揉'], 'What lies beneath': ['Beneath', '穴下'], 'On this meridian': ['Meridian', '经脉'], 'Take care': ['Care', '注意'], 'What research says': ['Research', '研究'], '研究怎么说': 'What research says',
  先核对这些信号: 'Check these first', 常见原因: 'What it often is', 今天就做: 'Do this today', 有帮助的动作: 'Moves that help', 避免复发: 'So it does not come back', 参考来源: 'Checked against', 这里的肌肉: 'The muscles here', 需要锻炼的信号: 'How often', 多久练一次: 'How often', 小知识: 'How often', 留意: 'How often', 怎么练: 'Train it', 怎么拉伸: 'Stretch it', 常见错误: 'Common mistakes', 如果疼: 'If it hurts', 出现这些情况要检查: 'Get checked if you notice', 什么会伤害它: 'What harms it', 怎么保养: 'Look after it', 如果这里疼: 'If it hurts here', 让骨头更强壮: 'Keep bones strong', 传统主治范围: 'Traditionally linked with', 传统主治: 'Traditionally used for', 自己按揉: 'Press it yourself', 穴下解剖: 'What lies beneath', 所属经脉: 'On this meridian', 注意: 'Take care' };
TAB['图上标注'] = 'On the body';
const tabName = (t) => { let v = TAB[t]; if (typeof v === 'string') v = TAB[v]; return v === null ? null : v ? _(v[0], v[1]) : t; };
// Bring the sheet to half height so the body can be seen above it.
export const showBody = () => { if (phone() && current?.isConnected && current.root.dataset.pop !== 'open') current.set('open'); };
export function popup(root, { tools = [], label, onfit, close = true }, ...kids) {
  const sheet = phone() && !flat(); tools = [tools].flat();
  const set = (s, focus) => { if (s === 'closed' && sheet && !close) s = 'peek'; root.dataset.pop = s; el.style.height = ''; grab.setAttribute('aria-expanded', String(s === 'tall')); onfit?.(); if (focus) (s === 'closed' ? open : x).focus({ preventScroll: true }); };
  const x = h('button.icon.pop-x', { type: 'button', 'aria-label': _('Close details', '关闭详情'), onclick: () => set('closed', true) }, icon('close'));
  const grab = h('button.pop-grab', { type: 'button', 'aria-label': _('Make details taller or shorter', '展开或收起详情'), onclick: () => { if (!moved) set({ peek: 'open', open: 'tall', tall: 'open' }[root.dataset.pop] || 'open'); } });
  const open = h('button.btn.pop-open', { type: 'button', onclick: () => set('open', true) }, icon('list'), _('Show details', '查看详情'));
  let moved = false, drag = null;
  const inner = h('div.pop-in', { tabindex: -1 }, kids), jump = phone() ? h('nav.pop-jump', { 'aria-label': _('Sections', '段落') }) : null;
  const head = h('div.pop-h', grab, tools.length || !phone() ? h('div.tools', tools) : null, jump, close || flat() ? x : null);
  const el = h('section.pop', { 'aria-label': label }, head, inner);
  // ---- drag: the sheet follows the finger and settles at the nearest height ----
  const start = (y) => { drag = { y, h: el.offsetHeight, last: y, t: performance.now(), v: 0 }; moved = false; el.classList.add('drag'); };
  const move = (y) => { const now = performance.now(), d = drag; if (Math.abs(y - d.y) > 6) moved = true; d.v = (y - d.last) / Math.max(1, now - d.t); d.last = y; d.t = now; el.style.height = `${Math.max(64, Math.min(root.clientHeight - 52, d.h + d.y - y))}px`; };
  const end = () => {
    const d = drag; drag = null; el.classList.remove('drag'); if (!d || !moved) { el.style.height = ''; return; }
    const H = root.clientHeight, rest = performance.now() - d.t > 70, now = el.offsetHeight - (rest ? 0 : Math.max(-1.2, Math.min(1.2, d.v))) * 160, stops = [[96, 'peek'], [H * 0.46, 'open'], [H - 52, 'tall']];
    const s = stops.reduce((a, b) => (Math.abs(b[0] - now) < Math.abs(a[0] - now) ? b : a))[1]; set(s === 'peek' && close ? 'closed' : s); setTimeout(() => { moved = false; });
  };
  if (sheet) {
    head.addEventListener('pointerdown', (e) => { if (e.target.closest('.pop-x,.tool,.pop-jump')) return; start(e.clientY); head.setPointerCapture?.(e.pointerId); });
    head.addEventListener('pointermove', (e) => drag && move(e.clientY)); for (const n of ['pointerup', 'pointercancel']) head.addEventListener(n, () => drag && end());
    // Pulling down from the top of the text lowers the sheet, as people expect.
    let y0 = 0, x0 = 0, mine = null;
    inner.addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; mine = null; }, { passive: true });
    inner.addEventListener('touchmove', (e) => { const y = e.touches[0].clientY; if (mine === null && Math.abs(y - y0) > 5) { mine = inner.scrollTop <= 0 && y > y0 && Math.abs(y - y0) > Math.abs(e.touches[0].clientX - x0) && !e.target.closest('input[type=range],canvas'); if (mine) start(y); } if (mine) { e.preventDefault(); move(y); } }, { passive: false });
    inner.addEventListener('touchend', () => { if (mine) end(); mine = null; });
  }
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); set('closed', true); } });
  // ---- section tabs, made from the headings and kept in step while scrolling ----
  if (jump) {
    let links = [], busy = 0, wide = 0;
    // Tabs close up until they all fit; only if that is not enough do they take a second line.
    const fit = () => { if (!jump.clientWidth || jump.clientWidth === wide) return; wide = jump.clientWidth; jump.classList.remove('lines'); for (const k of [1, .92, .85, .79]) { jump.style.setProperty('--k', k); if (jump.scrollWidth <= jump.clientWidth) return; } jump.style.setProperty('--k', .92); jump.classList.add('lines'); };
    const top = (s) => s.getBoundingClientRect().top - inner.getBoundingClientRect().top + inner.scrollTop;
    const mark = () => { if (!links.length || !inner.clientHeight || performance.now() < busy) return; const y = inner.scrollTop + 40, end = inner.scrollTop + inner.clientHeight >= inner.scrollHeight - 4; let on = links[0]; for (const l of links) if (top(l.s) <= y) on = l; if (end && inner.scrollTop > 0) on = links.at(-1); pick(on); };
    const pick = (on) => links.forEach((l) => { const y = l === on; if (y !== (l.b.getAttribute('aria-current') === 'true')) { l.b.setAttribute('aria-current', String(y)); if (y) jump.scrollTo({ left: l.b.offsetLeft - 60 }); } });
    const build = () => { const hs = [...inner.querySelectorAll('h2')].filter((e) => e.textContent.trim() && tabName(e.textContent.trim()) !== null); if (hs.length === links.length && hs.every((e, i) => e === links[i].e)) return; links = hs.map((e) => { const s = e.closest('section') || e, l = { e, s }; l.b = h('button', { type: 'button', 'aria-current': 'false', onclick: () => { busy = performance.now() + 500; pick(l); inner.scrollTo({ top: Math.max(0, top(s) - 12) }); } }, tabName(e.textContent.trim())); return l; }); jump.replaceChildren(...links.map((l) => l.b)); jump.hidden = links.length < 2; wide = 0; fit(); mark(); };
    inner.addEventListener('scroll', mark, { passive: true }); new MutationObserver(build).observe(inner, { childList: true, subtree: true }); new ResizeObserver(() => { fit(); mark(); }).observe(inner); build();
  }
  el.root = root; el.set = set; current = el; root.dataset.pop = 'open';
  return [open, el];
}
// Pixels of the stage that floating panels cover, so the body can be framed in the rest.
export function pads(root) {
  const stage = root.querySelector('.stage').getBoundingClientRect(), box = (s) => { const e = root.querySelector(s); if (!e || !e.offsetParent && getComputedStyle(e).position !== 'fixed') return null; const b = e.getBoundingClientRect(); return b.width && b.height ? b : null; };
  const state = root.dataset.pop, pop = state !== 'closed' ? box('.pop') : null, ban = box('.banner') || box('.index-home header'), peel = box('.peel');
  if (phone()) {
    const quiz = root.classList.contains('is-quiz') ? box('.panel') : null, bar = Math.max(box('.banner')?.bottom || 0, (!flat() && peel?.bottom) || 0) - stage.top, t = Math.max(flat() ? 12 : 52, bar || 0);
    if (flat()) return { t: Math.max(14, box('.index-home .subtabs')?.height || 0), b: box('.rowbar')?.height || box('.home .regions')?.height || 8, l: 0, r: pop ? stage.right - pop.left : quiz ? stage.right - quiz.left : 0 };
    // The sheet may still be on its way, so its final height is worked out rather than measured.
    const H = stage.height, low = Math.min(box('.rowbar')?.top ?? stage.bottom, box('.home .regions')?.top ?? stage.bottom), sheet = { open: H * 0.46, tall: H * 0.46, peek: 96 }[state];
    return { t: t + 4, b: pop && sheet ? sheet + 8 : quiz ? Math.min(quiz.height, H * 0.68) + 6 : Math.max(0, stage.bottom - low) + 4, l: 0, r: 0 };
  }
  const l = pop && pop.left < stage.left + stage.width / 2 ? pop.right - stage.left : ban ? ban.right - stage.left : 0, r = pop && pop.left >= stage.left + stage.width / 2 ? stage.right - pop.left : peel ? stage.right - peel.left : 0;
  // On narrow windows let the body slide under the title, never under the pop-up.
  const room = Math.min(400, stage.width * 0.42), l2 = Math.max(0, Math.min(l, stage.width - r - room)); return { l: l2 + 10, r: Math.min(r, stage.width - room) + 10, t: 18, b: 24 };
}
