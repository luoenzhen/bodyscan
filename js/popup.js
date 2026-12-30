// The floating details panel used on every body screen: a card on wide screens, a bottom sheet on phones.
import { h, _, icon } from './core.js';
export const phone = () => innerWidth <= 860;
export function popup(root, { tools = [], label, onfit }, ...kids) {
  const set = (s, focus) => { root.dataset.pop = s; grab.setAttribute('aria-expanded', String(s === 'tall')); onfit?.(); if (focus) (s === 'closed' ? open : x).focus({ preventScroll: true }); };
  const x = h('button.icon.pop-x', { type: 'button', 'aria-label': _('Close details', '关闭详情'), onclick: () => set('closed', true) }, icon('close'));
  const grab = h('button.pop-grab', { type: 'button', 'aria-label': _('Make details taller or shorter', '展开或收起详情'), onclick: () => moved || set(root.dataset.pop === 'tall' ? 'open' : 'tall') });
  const open = h('button.btn.pop-open', { type: 'button', onclick: () => set('open', true) }, icon('list'), _('Show details', '查看详情'));
  let y0 = null, moved = false;
  const head = h('div.pop-h', grab, h('div.tools', tools), x), inner = h('div.pop-in', { tabindex: -1 }, kids);
  head.addEventListener('pointerdown', (e) => { if (e.target.closest('.tools,.pop-x')) return; y0 = e.clientY; moved = false; head.setPointerCapture?.(e.pointerId); });
  head.addEventListener('pointerup', (e) => { if (y0 === null) return; const d = e.clientY - y0; y0 = null; if (Math.abs(d) < 24) { if (e.target === head) return; if (phone()) { moved = true; set(root.dataset.pop === 'tall' ? 'open' : 'tall'); setTimeout(() => { moved = false; }); } return; } moved = true; setTimeout(() => { moved = false; }); if (phone()) set(d < 0 ? 'tall' : root.dataset.pop === 'tall' ? 'open' : 'closed'); });
  const el = h('section.pop', { 'aria-label': label }, head, inner);
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); set('closed', true); } });
  root.dataset.pop = 'open';
  return [open, el];
}
// Pixels of the stage that floating panels cover, so the body can be framed in the rest.
export function pads(root) {
  const stage = root.querySelector('.stage').getBoundingClientRect(), box = (s) => { const e = root.querySelector(s); if (!e || !e.offsetParent && getComputedStyle(e).position !== 'fixed') return null; const b = e.getBoundingClientRect(); return b.width && b.height ? b : null; };
  const pop = root.dataset.pop !== 'closed' ? box('.pop') : null, ban = box('.banner') || box('.index-home header'), peel = box('.peel');
  if (phone()) { const tl = box('.stage-tools'), t = Math.max(0, (box('.index-home .subtabs') || box('.index-home h1') || ban)?.bottom - stage.top || 0, root.classList.contains('home') && tl ? tl.bottom - stage.top : 0); return { t: Math.min(t, stage.height * 0.22), b: pop ? Math.min(stage.bottom - pop.top, stage.height * 0.62) : Math.max(0, stage.bottom - Math.min(box('.mers')?.top ?? box('.regions')?.top ?? stage.bottom, peel?.top ?? stage.bottom)) }; }
  const l = pop && pop.left < stage.left + stage.width / 2 ? pop.right - stage.left : ban ? ban.right - stage.left : 0, r = pop && pop.left >= stage.left + stage.width / 2 ? stage.right - pop.left : peel ? stage.right - peel.left : 0;
  // On narrow windows let the body slide under the title, never under the pop-up.
  const room = Math.min(400, stage.width * 0.42), l2 = Math.max(0, Math.min(l, stage.width - r - room)); return { l: l2 + 10, r: Math.min(r, stage.width - room) + 10, t: 18, b: 24 };
}
