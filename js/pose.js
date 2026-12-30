// Turns the flat key poses in data/moves.js into a full 3D skeleton.
// Feet and hands are targets; two-bone IK keeps them planted while the body moves.
import { Vector3 as V, Quaternion as Q, Matrix4 as M } from '../vendor/three-lite.js';
import { EXTRA } from './data/moves3d.js';

export const U = 0.0183; // metres per pose unit
const rad = Math.PI / 180;
const BASE = {
  side: { h: [50, 46], t: 0, c: 0, n: 0, hx: 0, a: [52, 45], b: [52, 45], f: [50, 3, 0], g: [50, 3, 0], ed: [-1, -0.3], eg: null, kd: [1, 0.05], kg: null },
  front: { h: [50, 46], t: 0, c: 0, n: 0, hx: 0, a: [60, 45], b: [40, 45], f: [55, 3, 0], g: [45, 3, 0], ed: [1, -0.6], eg: [-1, -0.6], kd: [1, 0], kg: [-1, 0] },
};
const v = (x = 0, y = 0, z = 0) => new V(x, y, z);
const arr = (a) => new V(a[0], a[1], a[2]);
const lerp = (x, y, k) => (Array.isArray(x) && Array.isArray(y) ? x.map((n, i) => lerp(n, y[i] ?? n, k)) : typeof x === 'number' && typeof y === 'number' ? x + (y - x) * k : k < 0.5 ? x : y);
const perp = (a, d) => a.clone().addScaledVector(d, -a.dot(d));
const X = v(1), Z = v(0, 0, 1);

export function posesOf(move) {
  const e = EXTRA[move.id] || {}, spec = { ...move.fig, ...e }, view = spec.v || 'side';
  let prev = { ...BASE[view], sh: 0, lean: 0, tw: 0, yaw: 0, ...(e.all || {}) };
  const n = Math.max(move.fig?.p?.length || 0, e.p?.length || 0);
  const poses = [...Array(n)].map((_, i) => {
    const p = { ...(move.fig?.p?.[i] || {}), ...(i === 0 ? e.all : {}), ...(e.p?.[i] || {}) };
    const q = { ...prev, ...p };
    if (view === 'side') { const same = (x, y) => String(prev[x]) === String(prev[y]); if (p.a && !p.b && same('a', 'b')) q.b = p.a; if (p.f && !p.g && same('f', 'g')) q.g = p.f; if (p.fb && !p.gb && !p.g && same('fb', 'gb')) q.gb = p.fb; }
    if (p.f && !p.fb) q.fb = null; if (p.g && !p.gb) q.gb = null;
    if (!q.eg) q.eg = q.ed; if (!q.kg) q.kg = q.kd;
    prev = q; return q;
  });
  return { spec, view, poses };
}
export const mix = (p, q, k, ka = k) => { const o = {}; for (const key in { ...p, ...q }) o[key] = lerp(p[key], q[key], /^(a|b|ed|eg)$/.test(key) ? ka : k); o._ = [p, q, k, ka]; return o; };

export class Rig {
  constructor(H) {
    this.H = H; this.names = H.bones;
    const J = H.joints, j = {}; for (const k in J) j[k] = Array.isArray(J[k][0]) ? J[k].map(arr) : arr(J[k]);
    this.j = j; const zs = [-0.03, -0.02, -0.035, -0.045];
    this.sp = [v(0, H.hy, -0.005), ...H.spine.map((y, i) => v(0, y, zs[i])), v(0, 1.445, -0.045), v(0, 1.555, -0.012)];
    // Rest pivot of every bone.
    const P = {}; for (let i = 0; i < 5; i++) P['sp' + i] = this.sp[i]; P.neck = this.sp[5]; P.head = this.sp[6];
    for (const s of 'lr') {
      Object.assign(P, { ['ua' + s]: j['S' + s], ['mS' + s]: j['S' + s], ['l1' + s]: j['E' + s], ['mE' + s]: j['E' + s], ['l2' + s]: j['E' + s], ['hand' + s]: j['W' + s], ['ul' + s]: j['H' + s], ['mH' + s]: j['H' + s], ['ll' + s]: j['K' + s], ['mK' + s]: j['K' + s], ['ft' + s]: j['A' + s], ['toe' + s]: j['T' + s] });
      for (let f = 1; f <= 5; f++) for (let k = 1; k <= 3; k++) P[`f${f}${k}${s}`] = j[`F${f}${s}`][f === 1 ? k - 1 : k];
    }
    this.rest = P; this.out = {}; for (const n of this.names) this.out[n] = { p: P[n].clone(), q: new Q() };
    this.len = { u: j.Sl.distanceTo(j.El), f: j.El.distanceTo(j.Wl), t: j.Hl.distanceTo(j.Kl), s: j.Kl.distanceTo(j.Al) };
  }
  #set(n, p, q) { const o = this.out[n]; o.p.copy(p); o.q.copy(q); }
  // Rotation that carries the frame (direction, side) onto another.
  #frame(d0, s0, d1, s1) {
    const b = (d, s) => { const y = d.clone().normalize(), x = perp(s, y).normalize(), z = x.clone().cross(y); return new M().makeBasis(x, y, z); };
    return new Q().setFromRotationMatrix(b(d1, s1).multiply(b(d0, s0).transpose()));
  }
  #ik(root, target, l1, l2, pole) {
    const d = target.clone().sub(root); let L = d.length() || 1e-4; const max = (l1 + l2) * 0.9985, min = Math.abs(l1 - l2) + 0.03;
    if (L > max || L < min) { const k = (L > max ? max : min) / L; d.multiplyScalar(k); L *= k; }
    const u = d.clone().divideScalar(L), a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    let o = perp(pole, u); if (o.lengthSq() < 1e-6) o = perp(Z, u); o.normalize();
    return { mid: root.clone().addScaledVector(u, a).addScaledVector(o, h), end: root.clone().add(d), out: o };
  }
  at(bone, rest) { const o = this.out[bone]; return rest.clone().sub(this.rest[bone]).applyQuaternion(o.q).add(o.p); }

  solve(view, p, spec, life = {}) {
    const side = view === 'side', j = this.j, S = this.sp;
    // ---------- trunk ----------
    const axis = (a) => (side ? new Q().setFromAxisAngle(X, a * rad) : new Q().setFromAxisAngle(Z, -a * rad).multiply(new Q().setFromAxisAngle(X, (p.lean || 0) * rad)));
    const phi = Math.atan2(2 * p.c, 14) / rad, yaw = new Q(), yq = (a) => yaw.setFromAxisAngle(v(0, 1), a * rad).clone();
    const hip = side ? v((p.hipx || 0), p.h[1] * U + 0.011 + (p.up || 0), (p.h[0] - 50) * U) : v((p.h[0] - 50) * U, p.h[1] * U + 0.011 + (p.up || 0), p.hz || 0);
    if (life.sway) { hip.x += life.sway[0]; hip.z += life.sway[1]; }
    const bend = (k) => (side ? axis(p.t + phi * k * 0.85 + (life.breath || 0) * k * -0.8) : axis(p.t).multiply(new Q().setFromAxisAngle(X, (phi * k * 0.85) * rad)));
    const qs = [1, 0.55, 0, -0.55, -1].map((k, i) => { const q = bend(k); q.multiply(yq([p.yaw || 0, 0, 0.25 * p.tw, 0.65 * p.tw, p.tw][i])); return q; });
    let pos = hip.clone();
    for (let i = 0; i < 5; i++) { this.#set('sp' + i, pos, qs[i]); pos = pos.clone().add(S[i + 1].clone().sub(S[i]).applyQuaternion(qs[i])); }
    const glide = Math.atan2((p.hx || 0) * U, 0.13) / rad, nod = life.nod || 0;
    const turn = yq((p.tw || 0) * 0.6 + (life.turn || 0) + (p.look || 0));
    const nk = (side ? axis(p.t + p.n * 0.5 + glide) : axis(p.t + p.n * 0.5)).multiply(turn), hd = (side ? axis(p.t + p.n + nod) : axis(p.t + p.n).multiply(new Q().setFromAxisAngle(X, ((p.nod || 0) + nod) * rad))).multiply(turn);
    this.#set('neck', pos, nk); this.#set('head', pos.clone().add(S[6].clone().sub(S[5]).applyQuaternion(nk)), hd);

    // ---------- legs ----------
    const near = side ? 'r' : 'l', far = side ? 'l' : 'r', sg = (s) => (s === 'l' ? 1 : -1);
    const legs = spec.cross ? [[far, 'f', 'kd'], [near, 'g', 'kg']] : [[near, 'f', 'kd'], [far, 'g', 'kg']];
    for (const [s, key, pk] of legs) {
      const k = sg(s), H = this.at('sp0', j['H' + s]), A0 = j['A' + s], T0 = j['T' + s], raw = p[key], lying = !side && Math.abs(p.t) > 45;
      const toeOut = yq(k * (spec.out ?? 7)); let fq, tq = null, ank;
      const wx = k * (p[key + 'x'] ?? spec.wf ?? 0.095);
      if (p[key + 'o']) { const [d, u] = p[key + 'o']; const dd = v(d[0] * (side ? k : 1), d[1], d[2]), uu = arr(u); fq = this.#frame(Z, v(0, 1), dd, uu); }
      else if (lying) fq = null; else fq = toeOut.clone().multiply(new Q().setFromAxisAngle(X, -(raw[2] || 0) * rad));
      const b = p[key + 'b'];
      if (b) { // standing on the ball of the foot: the ball stays put, the heel travels
        const y0 = (b[1] || 0) * U; fq = toeOut.clone().multiply(new Q().setFromAxisAngle(X, -b[2] * rad));
        const ball = v(wx + 0.03 * k, y0 + T0.y, (b[0] - 50) * U); ank = ball.sub(T0.clone().sub(A0).applyQuaternion(fq)); if (b[2] < -4) tq = toeOut.clone().multiply(new Q().setFromAxisAngle(X, -Math.max(b[2] + 62, 0) * -0 * rad));
      } else ank = side ? v(wx, raw[1] * U + 0.011, (raw[0] - 50) * U) : v((raw[0] - 50) * U, raw[1] * U + 0.011, p[key + 'z'] ?? 0);
      if (life.lift?.[key]) { ank.y += life.lift[key]; if (fq) fq.multiply(new Q().setFromAxisAngle(X, life.lift[key] * 3)); }
      const o = p[pk], pole = p[pk + '3'] ? v(p[pk + '3'][0] * k, p[pk + '3'][1], p[pk + '3'][2]) : side ? v(k * (spec.kout ?? 0.12), o[1], o[0]) : v(k * 0.12, 0, 1);
      const r = this.#ik(H, ank, this.len.t, this.len.s, pole), d1 = r.mid.clone().sub(H).normalize(), d2 = r.end.clone().sub(r.mid).normalize();
      const crease = r.out.clone().negate(), hinge = d1.clone().cross(crease).normalize();
      const r1 = j['K' + s].clone().sub(j['H' + s]), r2 = A0.clone().sub(j['K' + s]), h1 = r1.clone().normalize().cross(v(0, 0, -1)).normalize();
      const q1 = this.#frame(r1, h1, d1, hinge), q2 = this.#frame(r2, h1, d2, hinge);
      if (!fq) fq = q2.clone().multiply(new Q().setFromAxisAngle(X, (p[key][2] ? 0 : 0.35)));
      this.#set('ul' + s, H, q1); this.#set('ll' + s, r.mid, q2); this.#set('ft' + s, r.end, fq); this.#set('toe' + s, this.at('ft' + s, T0), tq || fq);
      this.#set('mH' + s, H, this.out.sp0.q.clone().slerp(q1, 0.5)); this.#set('mK' + s, r.mid, q1.clone().slerp(q2, 0.5));
    }
    // ---------- arms ----------
    for (const [s, key, pk] of [[near, 'a', 'ed'], [far, 'b', 'eg']]) {
      const k = sg(s), [p0, p1, , ka] = p._ || [p, p, 0, 0], t0 = this.#hand(p0, key, s, k, side, spec), t1 = p0 === p1 ? t0 : this.#hand(p1, key, s, k, side, spec), e = p._ ? ka : 0;
      const tgt = t0.p.lerp(t1.p, e), palm = t0.palm.lerp(t1.palm, e), dir = t0.dir && t1.dir ? t0.dir.lerp(t1.dir, e) : null, curl = t0.curl + (t1.curl - t0.curl) * e, tight = t0.dir && t1.dir ? 1 : t0.dir ? 1 - e : t1.dir ? e : 0, dd = t0.dir || t1.dir;
      const chest = this.out.sp4.q; let S0 = this.at('sp4', j['S' + s]);
      const ch = tgt.clone().sub(S0), el = ch.clone().normalize().dot(v(0, 1).applyQuaternion(chest)), rise = Math.max(0, Math.min(1, (el + 0.25) / 1.2)); // the shoulder blade follows the arm up
      S0.add(v(-k * 0.022 * rise, 0.05 * rise + (p.sh || 0), 0).applyQuaternion(chest));
      const over = tgt.distanceTo(S0) - (this.len.u + this.len.f) * 0.985; if (over > 0) S0.addScaledVector(tgt.clone().sub(S0).normalize(), Math.min(0.045, over));
      const o = p[pk], pole = p[pk + '3'] ? v(p[pk + '3'][0] * k, p[pk + '3'][1], p[pk + '3'][2]) : side ? v(k * (spec.flare ?? 0.3), o[1], o[0]) : v(o[0], o[1], spec.ez ?? -0.25);
      const r = this.#ik(S0, tgt, this.len.u, this.len.f, pole), d1 = r.mid.clone().sub(S0).normalize(), d2 = r.end.clone().sub(r.mid).normalize();
      const hinge = d1.clone().cross(r.out.clone().negate()).normalize(), r1 = j['E' + s].clone().sub(j['S' + s]), r2 = j['W' + s].clone().sub(j['E' + s]), h1 = r1.clone().normalize().cross(Z).normalize();
      const q1 = this.#frame(r1, h1, d1, hinge), q2 = this.#frame(r2, h1, d2, hinge);
      // hand: along the forearm unless a direction is given; palm turned as asked
      const hd0 = j['F3' + s][1].clone().sub(j['W' + s]), pl0 = j['palm' + s]; let hdir = d2.clone(); if (dd) hdir.lerp(dd.clone().normalize(), tight).normalize();
      let pw = perp(palm, hdir); if (pw.lengthSq() < 0.02) pw = perp(r.out.clone().negate(), hdir);
      const qh = this.#frame(hd0, pl0, hdir, pw);
      // share the forearm roll along its length, as the two bones really do
      const rel = q2.clone().invert().multiply(qh), ax = r2.clone().normalize(), pr = ax.dot(v(rel.x, rel.y, rel.z)), tw = new Q(ax.x * pr, ax.y * pr, ax.z * pr, rel.w); if (tw.lengthSq() < 1e-8) tw.identity(); else tw.normalize(); if (tw.w < 0) tw.set(-tw.x, -tw.y, -tw.z, -tw.w);
      const I = new Q(), roll = (f) => q2.clone().multiply(I.identity().clone().slerp(tw, f));
      // the deltoid turns far less than the elbow does when the arm rolls
      const loc = chest.clone().invert().multiply(q1), ua0 = r1.clone().normalize(), swing = new Q().setFromUnitVectors(ua0, ua0.clone().applyQuaternion(loc)), spin = swing.clone().invert().multiply(loc); if (spin.w < 0) spin.set(-spin.x, -spin.y, -spin.z, -spin.w);
      const arm = (a, b) => chest.clone().multiply(new Q().slerp(swing, a)).multiply(new Q().slerp(spin, b));
      this.#set('ua' + s, S0, arm(1, 0.55)); this.#set('l1' + s, r.mid, roll(0.22)); this.#set('l2' + s, r.mid, roll(0.72)); this.#set('hand' + s, r.end, qh);
      this.#set('mS' + s, S0, arm(0.5, 0.15)); this.#set('mE' + s, r.mid, q1.clone().slerp(q2, 0.5));
      this.#fingers(s, qh, curl);
    }
    return this.out;
  }
  // Where one hand wants to be in one key pose, given the body as it is now.
  #hand(p, key, s, k, side, spec) {
    const m = p[key + 'm'] || spec.hand || 'rest', w = p[key + 'w'], anc = p[key + 'n'], pv = p[key + 'p'] || spec.palm, dv = p[key + 'd'] || (m === 'flat' ? spec.fdir || [0, 0, 1] : null);
    const curl = { rest: 0.24, grip: 1, flat: -0.16, open: 0.02, cup: 0.42 }[m];
    let P, palm = pv ? v(pv[0] * k, pv[1], pv[2]) : m === 'flat' ? v(0, -1, 0) : v(-k, 0, 0.15), dir = dv ? v(dv[0] * k, dv[1], dv[2]) : null;
    if (anc) { // held against another part of the body: [bone, point, palm, fingers]
      let [b, pt, pa, fi, own] = anc; const kk = own === undefined ? k : own; // point is given for the left side
      const bone = b.replace('*', s).replace('A', side ? 'r' : 'l').replace('B', side ? 'l' : 'r'), q = this.out[bone].q, bs = /[lr]$/.test(bone) && own !== undefined ? (bone.endsWith('l') ? 1 : -1) : kk;
      P = this.at(bone, v(pt[0] * bs + (pt[3] || 0) * k, pt[1], pt[2])); palm = v(pa[0] * k, pa[1], pa[2]).applyQuaternion(q); dir = v(fi[0] * k, fi[1], fi[2]).applyQuaternion(q);
    } else if (w) P = v(w[0] * k, w[1], w[2]);
    else P = side ? v(k * (p[key + 'x'] ?? spec.wa ?? 0.225), p[key][1] * U + (m === 'flat' ? 0.012 : 0.008), (p[key][0] - 50) * U) : v((p[key][0] - 50) * U, p[key][1] * U + 0.008, p[key + 'z'] ?? spec.az ?? 0.05);
    return { p: P, palm, dir, curl };
  }
  #fingers(s, qh, c) {
    const pl = this.j['palm' + s];
    for (let f = 1; f <= 5; f++) {
      const J = this.j[`F${f}${s}`]; let parent = 'hand' + s, q = qh.clone();
      const g = f === 1 ? [0.35, 0.6, 0.75] : [1.25, 1.62, 0.9], base = f === 1 ? 0 : 1, open = c < 0 ? 1.15 : 1;
      for (let i = 1; i <= 3; i++) {
        const n = `f${f}${i}${s}`, a = J[base + i - 1], d = (J[base + i] || a.clone().add(a.clone().sub(J[base + i - 2]))).clone().sub(a).normalize();
        const ax = f === 1 ? d.clone().cross(pl.clone().add(v(s === 'l' ? -0.9 : 0.9, 0, 0)).normalize()).normalize() : d.clone().cross(pl).normalize(); if (ax.lengthSq() < 0.5) ax.set(1, 0, 0);
        const piv = this.at(parent, a); q = q.clone().multiply(new Q().setFromAxisAngle(ax, g[i - 1] * c * open * (f === 1 ? 1 : 0.9 + 0.05 * f)));
        this.#set(n, piv, q); parent = n;
      }
    }
  }
}
