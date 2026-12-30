// A small stick-figure engine. Each move has key poses; limbs are solved with
// two-bone IK so planted hands and feet stay put while the body moves.
const SEG = { torso: 28, neck: 4, head: 6, upper: 14.5, fore: 14, thigh: 22, shin: 21.5, foot: 7.5 };
const NS = 'http://www.w3.org/2000/svg';
const rad = (d) => (d * Math.PI) / 180;

const BASE = {
  side: { h: [50, 46], t: 0, c: 0, n: 0, hx: 0, a: [52, 45], b: [52, 45], f: [50, 3, 0], g: [50, 3, 0], ed: [-1, -0.3], eg: null, kd: [1, 0.05], kg: null },
  front: { h: [50, 46], t: 0, c: 0, n: 0, hx: 0, a: [60, 45], b: [40, 45], f: [55, 3, 0], g: [45, 3, 0], ed: [1, -0.6], eg: [-1, -0.6], kd: [1, 0], kg: [-1, 0] },
};
const WORK = {
  arm: ['biceps', 'triceps', 'shoulders', 'rotator'], fore: ['forearms'], torso: ['abs', 'obliques', 'chest', 'lats', 'midback', 'lowerback', 'pelvicfloor'],
  neck: ['neck', 'traps'], thigh: ['quads', 'hamstrings', 'adductors', 'hipflexors', 'glutes'], shin: ['calves', 'shins'],
};

function fill(view, poses) {
  let prev = BASE[view];
  return poses.map((p) => {
    const q = { ...prev, ...p };
    if (p.a && !p.b && view === 'side') q.b = p.a;
    if (p.f && !p.g && view === 'side') q.g = p.f;
    if (!q.eg) q.eg = q.ed;
    if (!q.kg) q.kg = q.kd;
    prev = q;
    return q;
  });
}
const lerp = (x, y, k) => (Array.isArray(x) ? x.map((v, i) => v + ((y[i] ?? 0) - v) * k) : x + (y - x) * k);
const mix = (p, q, k) => Object.fromEntries(Object.keys(p).map((key) => [key, lerp(p[key], q[key], k)]));

function ik(root, target, l1, l2, pref) {
  let dx = target[0] - root[0], dy = target[1] - root[1];
  let d = Math.hypot(dx, dy) || 0.001;
  const max = l1 + l2 - 0.15;
  if (d > max) { dx *= max / d; dy *= max / d; d = max; }
  const min = Math.abs(l1 - l2) + 0.3;
  if (d < min) { dx *= min / d; dy *= min / d; d = min; }
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const mx = root[0] + (dx * a) / d, my = root[1] + (dy * a) / d;
  const ox = (-dy * h) / d, oy = (dx * h) / d;
  const s = ox * pref[0] + oy * pref[1] >= 0 ? 1 : -1;
  return { j: [mx + s * ox, my + s * oy], e: [root[0] + dx, root[1] + dy] };
}

function solve(view, p) {
  const up = [Math.sin(rad(p.t)), Math.cos(rad(p.t))];
  const face = [up[1], -up[0]];
  const hip = p.h;
  const sh = [hip[0] + up[0] * SEG.torso, hip[1] + up[1] * SEG.torso];
  const mid = [(hip[0] + sh[0]) / 2 + face[0] * p.c, (hip[1] + sh[1]) / 2 + face[1] * p.c];
  const na = rad(p.t + p.n), nu = [Math.sin(na), Math.cos(na)], nf = [nu[1], -nu[0]];
  const head = [sh[0] + nu[0] * (SEG.neck + SEG.head) + nf[0] * p.hx, sh[1] + nu[1] * (SEG.neck + SEG.head) + nf[1] * p.hx];
  const spread = view === 'front';
  const off = (o, w, s) => (spread ? [o[0] + face[0] * w * s, o[1] + face[1] * w * s] : o);
  const shA = off(sh, 7.5, 1), shB = off(sh, 7.5, -1), hiA = off(hip, 4.5, 1), hiB = off(hip, 4.5, -1);
  const A = ik(shA, p.a, SEG.upper, SEG.fore, p.ed), B = ik(shB, p.b, SEG.upper, SEG.fore, p.eg);
  const F = ik(hiA, p.f, SEG.thigh, SEG.shin, p.kd), G = ik(hiB, p.g, SEG.thigh, SEG.shin, p.kg);
  const toe = (e, ang, s) => { const r = rad(ang); const L = spread ? 3.4 : SEG.foot; return [e[0] + Math.cos(r) * L * s, e[1] - (spread ? 1 : 1.6) + Math.sin(r) * L]; };
  return { hip, sh, mid, head, nf, shA, shB, hiA, hiB, A, B, F, G, ta: toe(F.e, p.f[2] || 0, 1), tb: toe(G.e, p.g[2] || 0, spread ? -1 : 1) };
}

const el = (n, at, parent) => { const e = document.createElementNS(NS, n); for (const k in at) e.setAttribute(k, at[k]); parent?.append(e); return e; };
const pt = (p) => `${p[0].toFixed(2)},${(100 - p[1]).toFixed(2)}`;

function props(svg, list) {
  for (const s of list || []) {
    const [k, ...v] = s;
    if (k === 'wall') el('rect', { x: v[0], y: 4, width: 3.2, height: 96, class: 'fig-prop' }, svg);
    if (k === 'box') el('rect', { x: v[0], y: 100 - v[1] - v[3], width: v[2], height: v[3], rx: 1.2, class: 'fig-prop' }, svg);
    if (k === 'chair') { const x = v[0]; el('path', { d: `M${x} ${100 - 24}h17M${x + 1.5} ${100 - 24}v24M${x + 15.5} ${100 - 24}v24M${x + 1} ${100 - 24}V${100 - 50}`, class: 'fig-prop-line' }, svg); }
    if (k === 'bar') el('line', { x1: v[0], x2: v[1], y1: 100 - v[2], y2: 100 - v[2], class: 'fig-prop-line' }, svg);
    if (k === 'ball') el('circle', { cx: v[0], cy: 100 - v[1], r: v[2], class: 'fig-prop' }, svg);
  }
}

export function figure(move, { animate = true } = {}) {
  const spec = move.fig;
  const svg = document.createElementNS(NS, 'svg');
  if (!spec) return null;
  const view = spec.v || 'side';
  const box = spec.box || [0, 0, 100, 100];
  svg.setAttribute('viewBox', box.join(' '));
  svg.setAttribute('class', 'fig');
  svg.setAttribute('aria-hidden', 'true');
  const poses = fill(view, spec.p);
  const on = (k) => WORK[k].some((m) => move.muscles.includes(m)) ? ' fig-on' : '';
  if (spec.floor !== false) el('line', { x1: -40, x2: 140, y1: 100, y2: 100, class: 'fig-floor' }, svg);
  props(svg, spec.props);
  const mk = (cls) => el('path', { class: cls }, svg);
  const far = view === 'side' ? 'fig-far ' : '';
  const P = {
    armB: mk(far + 'fig-arm' + on('arm')), foreB: mk(far + 'fig-arm' + on('fore')), legB: mk(far + 'fig-leg' + on('thigh')), shinB: mk(far + 'fig-leg' + on('shin')),
    torso: mk('fig-torso' + (view === 'front' ? ' fig-solid' : '') + on('torso')), neck: mk('fig-neck' + on('neck')), head: el('circle', { r: SEG.head, class: 'fig-head' }, svg), nose: mk('fig-nose'),
    legA: mk('fig-leg' + on('thigh')), shinA: mk('fig-leg' + on('shin')), armA: mk('fig-arm' + on('arm')), foreA: mk('fig-arm' + on('fore')),
  };
  const held = [];
  if (spec.hold) for (const hand of spec.one ? ['A'] : ['B', 'A']) held.push([hand, el(spec.hold === 'db' ? 'path' : 'circle', { class: 'fig-weight' }, svg)]);
  const band = spec.band ? el('line', { class: 'fig-band' }, svg) : null;
  const draw = (p) => {
    const s = solve(view, p);
    const L = (n, ...q) => P[n].setAttribute('d', 'M' + q.map(pt).join('L'));
    L('armB', s.shB, s.B.j); L('foreB', s.B.j, s.B.e); L('legB', s.hiB, s.G.j); L('shinB', s.G.j, s.G.e, s.tb);
    L('armA', s.shA, s.A.j); L('foreA', s.A.j, s.A.e); L('legA', s.hiA, s.F.j); L('shinA', s.F.j, s.F.e, s.ta);
    P.torso.setAttribute('d', view === 'front' ? `M${pt(s.shB)}L${pt(s.shA)}L${pt(s.hiA)}L${pt(s.hiB)}Z` : `M${pt(s.hip)}Q${pt([s.mid[0] * 2 - (s.hip[0] + s.sh[0]) / 2, s.mid[1] * 2 - (s.hip[1] + s.sh[1]) / 2])} ${pt(s.sh)}`);
    L('neck', s.sh, s.head);
    P.head.setAttribute('cx', s.head[0]); P.head.setAttribute('cy', 100 - s.head[1]);
    if (view === 'side') L('nose', [s.head[0] + s.nf[0] * 5, s.head[1] + s.nf[1] * 5], [s.head[0] + s.nf[0] * 7.4, s.head[1] + s.nf[1] * 7.4]);
    for (const [k, e] of held) {
      const c = s[k].e, y = 100 - c[1];
      e.setAttribute('d', `M${c[0] - 4} ${y}h8M${c[0] - 4} ${y - 2.4}v4.8M${c[0] + 4} ${y - 2.4}v4.8`);
    }
    if (band) { const a = spec.band === 'hands' ? s.B.e : spec.band, b = s.A.e; band.setAttribute('x1', a[0]); band.setAttribute('y1', 100 - a[1]); band.setAttribute('x2', b[0]); band.setAttribute('y2', 100 - b[1]); }
  };
  draw(poses[poses.length > 1 ? 1 : 0]);
  const n = poses.length;
  if (animate && n > 1 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const beat = spec.beat || 1500, rest = spec.rest ?? 450, step = beat + rest;
    let raf, start;
    const seq = n === 2 ? [0, 1] : [...poses.keys()];
    const tick = (now) => {
      if (!svg.isConnected) { raf = null; if (seen) return; }
      seen = seen || svg.isConnected;
      start ??= now;
      const T = (now - start) % (step * seq.length), i = Math.floor(T / step);
      const k = Math.min(1, (T - i * step) / beat), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      draw(mix(poses[seq[i]], poses[seq[(i + 1) % seq.length]], e));
      raf = requestAnimationFrame(tick);
    };
    let seen = false;
    // only run while visible
    const io = new IntersectionObserver(([x]) => { if (x.isIntersecting) { raf ??= requestAnimationFrame(tick); } else if (raf) { cancelAnimationFrame(raf); raf = null; } });
    io.observe(svg);
  }
  return svg;
}
