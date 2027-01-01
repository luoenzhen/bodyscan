// Meridian lines, point beads and their labels, drawn over the 3D body.
import * as T from '../vendor/three-lite.js';
import { store } from './core.js';
import { POINTS } from './data/points.js';
import { MERIDIANS, KNOWN } from './data/tcm.js';

const STAR = new Set(Object.keys(KNOWN));
const INK = new T.Color('#1c0d05'), V = T.Vector3;
export const byCode = new Map(POINTS.map((p) => [p[0], p]));
export const merOf = (code) => (code.startsWith('EX') ? 'EX' : code.match(/^[A-Z]+/)[0]);
const centre = (id) => id === 'CV' || id === 'GV';

function tube(line, r) { // a thin five-sided cord along the skin
  const n = line.length, S = 5, pos = new Float32Array(n * S * 3), nor = new Float32Array(n * S * 3), idx = [], t = new V(), a = new V(), b = new V(), up = new V();
  for (let i = 0; i < n; i++) {
    t.copy(line[Math.min(n - 1, i + 1)]).sub(line[Math.max(0, i - 1)]).normalize(); up.set(0, 0, 1); if (Math.abs(t.z) > 0.9) up.set(1, 0, 0);
    a.copy(up).cross(t).normalize(); b.copy(t).cross(a);
    for (let k = 0; k < S; k++) { const w = (k / S) * Math.PI * 2, c = Math.cos(w), s = Math.sin(w), j = (i * S + k) * 3; for (const [q, m] of ['x', 'y', 'z'].entries()) { const d = a[m] * c + b[m] * s; nor[j + q] = d; pos[j + q] = line[i][m] + d * r; } if (i) { const p = (i - 1) * S + k, q = (i - 1) * S + ((k + 1) % S); idx.push(p, q, i * S + k, q, i * S + ((k + 1) % S), i * S + k); } }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
function merge(gs) {
  let v = 0, n = 0; for (const g of gs) { v += g.getAttribute('position').count; n += g.getIndex().count; }
  const p = new Float32Array(v * 3), m = new Float32Array(v * 3), idx = new Uint32Array(n); let a = 0, b = 0;
  for (const g of gs) { p.set(g.getAttribute('position').array, a * 3); m.set(g.getAttribute('normal').array, a * 3); for (const i of g.getIndex().array) idx[b++] = i + a; a += g.getAttribute('position').count; g.dispose(); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(m, 3)); g.setIndex(new T.BufferAttribute(idx, 1)); return g;
}

export class Meridians {
  constructor(body, canvas) {
    this.body = body; this.cv = canvas; this.cx = canvas.getContext('2d'); this.group = new T.Group(); this.group.visible = false; body.add(this.group);
    this.pts = []; this.line = null; this.point = null; this.zh = true; this.stars = new Set();
    this.setSex(store.sex);
  }
  // Points and lines for the body on the stage.
  setSex(v) {
    if (this.sex === v) return this.ready; this.sex = v; const f = v === 'f';
    return (this.ready = fetch(new URL(`../models/${f ? 'f/' : ''}meridians.json`, import.meta.url)).then((r) => { if (!r.ok) throw new Error('meridians ' + r.status); return r.json(); }).then((d) => {
      if (this.sex !== v) return this.ready; this.where = f ? d.pts : null; this.pts = [];
      for (const p of POINTS) { const [x, y, z, a, b, c] = this.where?.[p[0]] || [...p[3], ...p[4]], m = merOf(p[0]), n = new V(a, b, c).divideScalar(100).normalize(), at = new V(x, y, z).divideScalar(1e4).addScaledVector(n, 0.0006), one = centre(m) || Math.abs(at.x) < 0.0008; for (const s of one ? [1] : [1, -1]) this.pts.push({ code: p[0], m, zh: p[1], py: p[2], s, at: new V(at.x * s, at.y, at.z), n: new V(n.x * s, n.y, n.z) }); }
      for (const o of [...this.group.children]) { this.group.remove(o); o.geometry.dispose(); } this.#build(f ? d.lines : d); this.#paint(); this.body.poke();
    }));
  }
  #build(d) {
    this.mesh = {};
    const bead = (r) => { const g = new T.SphereGeometry(r, 10, 7); return g; };
    for (const m of [...MERIDIANS.map((x) => x.id), 'EX']) {
      const lines = [], thick = [], beads = [];
      for (const l of d[m] || []) { let x = 0, y = 0, z = 0; const L = []; for (let i = 0; i < l.length; i += 3) { x += l[i]; y += l[i + 1]; z += l[i + 2]; L.push(new V(x / 1e4, y / 1e4, z / 1e4)); } for (const s of centre(m) ? [1] : [1, -1]) { const q = L.map((v) => new V(v.x * s, v.y, v.z)); lines.push(tube(q, 0.00105)); thick.push(tube(q, 0.0017)); } }
      for (const p of this.pts) if (p.m === m) { const g = bead(0.0026), a = g.getAttribute('position'); for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) + p.at.x, a.getY(i) + p.at.y, a.getZ(i) + p.at.z); beads.push(g); }
      const mk = (gs, c) => { const o = new T.Mesh(merge(gs), new T.MeshPhysicalMaterial({ color: c, roughness: 0.45, clearcoat: 0.4 })); o.raycast = () => {}; o.frustumCulled = false; this.group.add(o); return o; };
      this.mesh[m] = { line: lines.length ? mk(lines, INK) : null, thick: thick.length ? mk(thick, INK) : null, beads: mk(beads, INK) };
    }
    this.pin = new T.Mesh(new T.SphereGeometry(0.0062, 24, 16), new T.MeshPhysicalMaterial({ color: '#ff5a36', roughness: 0.3, clearcoat: 1 })); this.pin2 = new T.Mesh(this.pin.geometry, this.pin.material); for (const p of [this.pin, this.pin2]) { p.raycast = () => {}; p.visible = false; this.group.add(p); }
  }
  show(on, { line = null, point = null, bronze = true } = {}) { this.group.visible = on; this.cv.hidden = !on; Object.assign(this, { line, point, bronze }); this.#paint(); this.body.poke(); }
  #paint() {
    if (!this.mesh) return;
    for (const [m, o] of Object.entries(this.mesh)) {
      const on = this.line === m, off = this.line && !on, c = on || !this.bronze ? new T.Color(MERIDIANS.find((x) => x.id === m)?.c || '#ff8a6b') : INK;
      if (o.line) { o.line.visible = !on; o.thick.visible = on; for (const k of [o.line, o.thick]) k.material.color.copy(c); }
      for (const k of [o.line, o.beads]) if (k) { const t = !!off; if (k.material.transparent !== t) { k.material.transparent = t; k.material.needsUpdate = true; } k.material.opacity = off ? (this.bronze ? 0.28 : 0.14) : 1; k.material.depthWrite = !off; }
      o.beads.material.color.copy(on && this.bronze ? new T.Color('#fff4df') : c);
    }
    const ps = this.point ? this.pts.filter((p) => p.code === this.point) : []; [this.pin, this.pin2].forEach((q, i) => { q.visible = !!ps[i]; if (ps[i]) q.position.copy(ps[i].at); });
  }
  #seen() { const e = this.body.camera.position, d = new V(), out = []; for (const p of this.pts) { d.copy(e).sub(p.at).normalize(); const f = d.dot(p.n); if (f > 0.16) { const [x, y] = this.body.project(p.at); if (x > -20 && y > -20 && x < this.body.w + 20 && y < this.body.hgt + 20) out.push({ p, x, y, f }); } } return out; }
  // Labels: chosen point, then chosen meridian, then well-known points, then the rest as space allows.
  labels(moving) {
    const { cv, cx, body } = this, r = Math.min(devicePixelRatio || 1, 2); if (cv.hidden) return;
    if (cv.width !== Math.round(body.w * r) || cv.height !== Math.round(body.hgt * r)) { cv.width = Math.round(body.w * r); cv.height = Math.round(body.hgt * r); }
    cx.setTransform(r, 0, 0, r, 0, 0); cx.clearRect(0, 0, body.w, body.hgt);
    const near = body.cam.dist, list = this.#seen(), rank = (q) => (q.p.code === this.point ? 0 : this.line && q.p.m === this.line ? 1 : this.stars.has(q.p.code) ? 2 : 3);
    const tiny = body.w < 600 && near > 2.4, cut = tiny ? (this.line ? 1 : 2) : this.line ? 1 : near < 2.1 ? 3 : 2; if (moving && list.length > 260) list.length = 260;
    const items = list.map((q) => ({ ...q, k: rank(q) })).filter((q) => q.k <= (near < 1.5 ? 3 : cut) && !(tiny && q.k && !STAR.has(q.p.code))).sort((a, b) => a.k - b.k || b.f - a.f), boxes = [];
    cx.textBaseline = 'middle'; cx.lineJoin = 'round';
    for (const q of items) {
      const big = q.k === 0, t = this.zh ? q.p.zh + (big ? ` ${q.p.code}` : '') : big ? `${q.p.py} ${q.p.code}` : near < 1.5 || q.k === 1 ? `${q.p.py}` : q.p.code; cx.font = `${big ? 700 : 600} ${big ? 17 : near < 1.5 ? 14 : 12.5}px "Bodyscan Sans","PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif`;
      const w = cx.measureText(t).width, right = q.x > body.w / 2 + (body.off?.[0] ? -body.off[0] : 0), g = big ? 13 : 7, x = right ? q.x + g : q.x - g - w, h = big ? 22 : 15, b = [x - 2, q.y - h / 2, x + w + 2, q.y + h / 2];
      if (boxes.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])) continue; boxes.push(b);
      const light = !this.bronze || big; cx.strokeStyle = light ? 'rgba(8,19,18,.85)' : 'rgba(205,146,70,.92)'; cx.lineWidth = big ? 5 : 3.5; cx.fillStyle = light ? '#fff6e6' : '#1c0d05'; cx.strokeText(t, x, q.y); cx.fillText(t, x, q.y);
    }
  }
  at(px, py) { let best = null, d0 = 20 ** 2; for (const q of this.#seen()) { const d = (q.x - px) ** 2 + (q.y - py) ** 2 - (this.line && q.p.m === this.line ? 60 : 0); if (d < d0) { d0 = d; best = q.p; } } return best; }
}
