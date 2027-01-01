// The realistic exercise figure: one shared 3D stage that moves to whichever card is open.
import * as T from '../vendor/three-lite.js';
import { store } from './core.js';
import { MeshoptDecoder } from '../vendor/meshopt_decoder.mjs';
import { decodeGroup, openModel } from './body3d.js';
import { tissue, loadSkin, setSex, studio, setTone, BLUE } from './tissue.js';
import { Rig, posesOf, mix, U } from './pose.js';

const TRUNK = ['abs', 'obliques', 'lowerback', 'neck', 'traps', 'midback', 'lats', 'chest', 'pelvicfloor'];
const smooth = (k) => k * k * k * (k * (6 * k - 15) + 10);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const V = T.Vector3;

const mat = (c, r = 0.5, m = 0, cc = 0) => new T.MeshPhysicalMaterial({ color: c, roughness: r, metalness: m, clearcoat: cc, clearcoatRoughness: 0.3 });
function rounded(w, h, d, r = 0.012) { // a box with soft edges
  const g = new T.BoxGeometry(w, h, d, 6, 6, 6), p = g.getAttribute('position'), n = g.getAttribute('normal'), a = new V(), c = new V(), H = [w / 2 - r, h / 2 - r, d / 2 - r];
  const snap = (x, half, i) => { const t = Math.round((x / (half * 2) + 0.5) * 6); return t === 0 ? -half : t === 6 ? half : t === 1 ? -H[i] : t === 5 ? H[i] : ((t - 3) * H[i]) / 2; };
  for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); a.set(snap(a.x, w / 2, 0), snap(a.y, h / 2, 1), snap(a.z, d / 2, 2)); c.set(clamp(a.x, -H[0], H[0]), clamp(a.y, -H[1], H[1]), clamp(a.z, -H[2], H[2])); a.sub(c); if (a.lengthSq() > 1e-12) a.normalize(); n.setXYZ(i, a.x, a.y, a.z); a.multiplyScalar(r).add(c); p.setXYZ(i, a.x, a.y, a.z); }
  return g;
}
const cyl = (r, l, s = 28, r2 = r) => new T.CylinderGeometry(r, r2, l, s);

class Trainer {
  constructor() {
    const c = this.canvas = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true');
    this.r = new T.WebGLRenderer({ canvas: c, antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.__stills });
    this.r.toneMapping = T.ACESFilmicToneMapping; this.r.outputColorSpace = T.SRGBColorSpace; this.r.toneMappingExposure = 1.12; this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFShadowMap;
    this.dpr = Math.min(devicePixelRatio || 1, 2); this.r.setPixelRatio(this.dpr);
    this.scene = new T.Scene(); this.scene.environment = studio(this.r); this.scene.environmentIntensity = 0.95;
    this.camera = new T.PerspectiveCamera(24, 1, 0.1, 30);
    this.key = new T.DirectionalLight('#fff0e0', 3.3); this.key.castShadow = true; const s = this.key.shadow; s.mapSize.set(2048, 2048); s.bias = -0.0006; s.normalBias = 0.004; s.radius = 6; Object.assign(s.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, near: 0.5, far: 10 });
    this.rim = new T.DirectionalLight('#eef6ff', 3); this.scene.add(this.key, this.key.target, this.rim, this.rim.target);
    this.floor = new T.Mesh(new T.PlaneGeometry(14, 14), new T.ShadowMaterial({ opacity: 0.5 })); this.floor.rotation.x = -Math.PI / 2; this.floor.receiveShadow = true; this.scene.add(this.floor);
    this.props = new T.Group(); this.scene.add(this.props);
    this.view = { yaw: 0, pitch: 0, zoom: 1 }; this.speed = 1; this.playing = true; this.clock = 0;
    this.#drag();
    new ResizeObserver(() => this.#size()).observe(c);
    this.ready = this.#load();
  }
  async #load() {
    this.sex = store.sex; setSex(this.sex);
    const [skin, rigF] = await Promise.all([openModel('skin'), openModel('rig'), loadSkin(4)]);
    const H = rigF.head, rig = this.rig = new Rig(H), parts = H.len.map((l) => { const o = this._o || 0; this._o = o + l + ((4 - (l % 4)) % 4); const out = new Uint8Array(H.n * 4); MeshoptDecoder.decodeGltfBuffer(out, H.n, 4, new Uint8Array(rigF.buf, rigF.base + o, l), 'ATTRIBUTES'); return out; });
    this.region = parts[2];
    const clip = { planes: [], outer: false }, make = (g) => { const { geo } = decodeGroup('skin', g, skin.head.groups[g], skin.head, skin.buf, skin.base); const m = tissue('skin', g, clip); m.userData.u.uOpen = { value: 0 }; m.userData.u.uWork = { value: 1 }; m.userData.u.uDoll = { value: 0 }; m.userData.u.uLight = { value: 0 }; if (g === 'skin') m.specularIntensity = 0.45; return { geo, m }; };
    this.bones = rig.names.map((n) => { const b = new T.Bone(); b.name = n; b.position.copy(rig.rest[n]); return b; });
    this.root = new T.Group(); this.bones.forEach((b) => this.root.add(b)); this.scene.add(this.root); this.root.updateMatrixWorld(true);
    const sk = make('skin'); sk.geo.setAttribute('skinIndex', new T.Uint8BufferAttribute(parts[0], 4)); sk.geo.setAttribute('skinWeight', new T.Uint8BufferAttribute(parts[1], 4, true));
    const mesh = this.body = new T.SkinnedMesh(sk.geo, sk.m); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; this.root.add(mesh); mesh.bind(new T.Skeleton(this.bones), new T.Matrix4());
    const head = this.bones[rig.names.indexOf('head')];
    for (const g of ['eyeball']) { const { geo, m } = make(g), x = new T.Mesh(geo, m); x.position.copy(rig.rest.head).negate(); x.frustumCulled = false; x.receiveShadow = true; head.add(x); }
    // Sample points for resting the body on the floor instead of sinking into it.
    const pos = sk.geo.getAttribute('position'), skip = new Set(rig.names.map((n, i) => (/^(f\d|hand|l1|l2|ua|mE|ft|toe)/.test(n) ? i : -1))); this.touch = [];
    for (let i = 0; i < H.n; i += 41) if (!skip.has(parts[0][4 * i])) this.touch.push([new V().fromBufferAttribute(pos, i), [0, 1, 2, 3].map((k) => [parts[0][4 * i + k], parts[1][4 * i + k] / 255])]);
    this.nb = sk.geo.getIndex().array;
  }
  #lowest(seat) { let y = 9; const t = new V(), o = new V(), n = this.rig.names; for (const [p, w] of this.touch) { if (seat && !(p.y > 0.7 && p.y < 0.95)) continue; let h = 0; for (const [b, k] of w) if (k) { const B = this.rig.out[n[b]]; h += k * (t.copy(p).sub(this.rig.rest[n[b]]).applyQuaternion(B.q).y + B.p.y); } if (h < y) y = h; } return y; }
  // Colour the skin where the working muscles lie.
  #work(move, spec, view) {
    const MG = this.rig.H.groups, want = new Map(); move.muscles.forEach((m, i) => { const k = MG.indexOf(m); if (k >= 0) want.set(k + 1, [i ? 0.72 : 1, TRUNK.includes(m)]); });
    const n = this.region.length / 4, a = new Float32Array(n), pos = this.body.geometry.getAttribute('position'), near = view === 'side' ? -1 : 1, only = spec.only || (move.sides ? spec.work || 'A' : ''), s = only ? (only === 'A' ? near : -near) : 0;
    for (let i = 0; i < n; i++) { const w = want.get(this.region[4 * i]); if (w && (!s || w[1] || pos.getX(i) * s > 0)) a[i] = w[0] * clamp(1.9 - this.region[4 * i + 1] / 150); }
    const I = this.nb, c = new Float32Array(n), b = new Float32Array(n);
    for (let r = 0; r < 5; r++) { b.fill(0); c.fill(0); for (let t = 0; t < I.length; t += 3) { const x = I[t], y = I[t + 1], z = I[t + 2]; if (x >= n || y >= n || z >= n) continue; const m = a[x] + a[y] + a[z]; b[x] += m; b[y] += m; b[z] += m; c[x] += 3; c[y] += 3; c[z] += 3; } for (let i = 0; i < n; i++) if (c[i]) a[i] = b[i] / c[i]; }
    this.body.geometry.setAttribute('aW', new T.BufferAttribute(a, 1));
  }
  async show(move) {
    this.move = move; await this.ready; if (this.move !== move) return;
    const { spec, view, poses } = posesOf(move); Object.assign(this, { spec, side: view === 'side', vname: view, poses });
    this.#work(move, spec, view);
    // Settle each key pose on the ground, then measure what the camera has to fit.
    const lo = new V(9, 9, 9), hi = new V(-9, -9, -9);
    for (const p of poses) {
      p.up = 0; if (spec.floor !== false) for (let i = 0; i < 3; i++) { this.rig.solve(view, p, spec); const y = this.#lowest(); if (y < 0.002 || (spec.mat && y < 0.09 && i < 2 && !p.fb)) p.up += 0.002 - y; else break; }
      this.rig.solve(view, p, spec); p.low = this.#lowest(true); for (const n in this.rig.out) { const q = this.rig.out[n].p; lo.min(q); hi.max(q); if (n === 'head') { const top = this.rig.at('head', new V(0, 1.76, 0)); lo.min(top); hi.max(top); } }
      if (p === poses[0]) this.seat = this.rig.out.sp0.p.clone();
    }
    this.#props(spec);
    if (spec.box === 'top') { lo.y = Math.max(lo.y, 0.92); }
    if (this.reach) { lo.min(this.reach[0]); hi.max(this.reach[1]); }
    this.box = { c: lo.clone().add(hi).multiplyScalar(0.5), h: hi.clone().sub(lo).multiplyScalar(0.5).addScalar(0.055) };
    this.view = { yaw: 0, pitch: 0, zoom: 1 }; this.clock = 0; this.playing = !reduce.matches; this.#size(); this.#frame(0); this.on?.();
  }
  #props(spec) {
    const G = this.props; for (const o of [...G.children]) { G.remove(o); o.traverse((x) => x.geometry?.dispose()); } this.held = []; this.reach = null;
    const add = (g, m, x = 0, y = 0, z = 0, to = G) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
    const steel = mat('#b9c0c4', 0.28, 0.9), rubber = mat('#1c2322', 0.62), wood = mat('#b98a5c', 0.5, 0, 0.35), wallM = mat('#33463f', 0.9), pad = mat('#24433c', 0.55, 0, 0.1), teal = mat('#0b3f35', 0.78);
    const zf = (x) => (x - 50) * U;
    if (spec.mat) { const w = this.side ? 0.74 : 1.9, d = this.side ? 1.9 : 0.9; add(rounded(w, 0.014, d, 0.006), teal, 0, -0.0075, this.side ? this.#midZ() : 0.05).castShadow = false; this.floor.position.y = -0.0145; } else this.floor.position.y = -0.001;
    for (const [k, ...v] of spec.props || []) {
      if (k === 'wall') { const behind = v[0] < 50, z = behind ? zf(v[0] + 3.2) - 0.04 : zf(v[0]) + 0.04; add(rounded(1.5, 2.1, 0.08), wallM, 0, 1.05, z); }
      if (k === 'box') { const h = v[3] * U, d = v[2] * U, z = zf(v[0]) + d / 2; if (h > 0.45) this.#table(add, wood, steel, z, d, h); else { add(rounded(0.66, h - 0.02, d), pad, 0, h / 2 - 0.01, z); add(rounded(0.68, 0.025, d + 0.02, 0.008), rubber, 0, h - 0.0125, z); } }
      if (k === 'table') this.#table(add, wood, steel, zf(v[0]) + (v[2] * U) / 2, v[2] * U, v[3] * U);
      if (k === 'chair') { const top = Math.min(...this.poses.map((p) => p.low)) + 0.003, z = this.seat.z + 0.07, w = 0.44, d = 0.42; const seat = add(rounded(w, 0.045, d, 0.02), wood, 0, top - 0.0225, z); void seat;
        for (const x of [-1, 1]) { add(cyl(0.013, top), steel, x * 0.19, top / 2, z + 0.17); add(cyl(0.013, top + 0.4), steel, x * 0.19, (top + 0.4) / 2, z - 0.205); } add(rounded(w - 0.02, 0.17, 0.026, 0.012), wood, 0, top + 0.33, z - 0.205); this.reach = [new V(-0.2, 0, z - 0.2), new V(0.2, 0.5, z + 0.2)]; }
      if (k === 'bar') { const y = v[2] * U + 0.018, b = add(cyl(0.016, 1.5), steel, 0, y, 0.01); b.rotation.z = Math.PI / 2; for (const x of [-0.75, 0.75]) add(rounded(0.06, y + 0.05, 0.06), rubber, x, (y + 0.05) / 2, 0.01); this.reach = [new V(-0.75, 0.2, 0), new V(0.75, y, 0)]; }
      if (k === 'ball') this.ball = add(new T.SphereGeometry(v[2] * U, 32, 20), mat('#ff8a6b', 0.5, 0, 0.3), -0.095, v[2] * U, zf(v[0])), this.ballR = v[2] * U; else if (k !== 'ball') this.ball = null;
    }
    if (!(spec.props || []).some((p) => p[0] === 'ball')) this.ball = null;
    if (spec.backwall) add(rounded(1.9, 2.15, 0.08), wallM, 0, 1.075, spec.backwall - 0.04);
    if (spec.door) { for (const x of [-1, 1]) add(rounded(0.13, 2.15, 0.12), wood, x * 0.47, 1.075, 0.125); add(rounded(1.07, 0.13, 0.12), wood, 0, 2.215, 0.125); }
    if (spec.kball) this.kball = add(new T.SphereGeometry(0.075, 32, 20), mat('#ff8a6b', 0.5, 0, 0.3)); else this.kball = null;
    if (spec.hold) for (const s of spec.one ? [this.side ? 'r' : 'l'] : ['l', 'r']) { // hex dumbbells
      const g = new T.Group(); const b = add(cyl(0.0135, 0.15), steel, 0, 0, 0, g); void b; for (const y of [-1, 1]) { add(cyl(0.05, 0.075, 6), rubber, 0, y * 0.105, 0, g); add(cyl(0.02, 0.004, 24), steel, 0, y * 0.1435, 0, g); } G.add(g); this.held.push([s, g]);
    }
    this.band = spec.band ? add(cyl(0.007, 1, 12), mat('#ff8a6b', 0.55)) : null;
  }
  #midZ() { let lo = 9, hi = -9; for (const n in this.rig.out) { const z = this.rig.out[n].p.z; lo = Math.min(lo, z); hi = Math.max(hi, z); } return (lo + hi) / 2; }
  #table(add, wood, steel, z, d, h) { const D = Math.max(d, 0.36); z += (D - d) / 2; add(rounded(1.0, 0.035, D, 0.012), wood, 0, h - 0.0175, z); for (const x of [-0.45, 0.45]) for (const k of [-1, 1]) add(cyl(0.017, h - 0.03), steel, x, (h - 0.03) / 2, z + k * (D / 2 - 0.05)); }
  // ---------- one moment in time ----------
  #frame(t) {
    const { poses, spec, rig } = this, n = poses.length; if (!n) return;
    const beat = (spec.beat || 1500) / 1000, rest = (spec.rest ?? 450) / 1000; let i = 0, k = 1, ka = 1, moving = 0, p;
    if (n > 1) {
      const legs = [...poses.keys()].map((x) => (x === 0 || spec.walk ? beat : beat * 1.25)), total = legs.reduce((a, b) => a + b + rest, 0); // slower on the way back
      let T0 = this.still ? legs[0] : t % total; while (T0 > legs[i] + rest) { T0 -= legs[i] + rest; i++; }
      const e = clamp(T0 / legs[i]); k = spec.walk ? e : smooth(e); ka = spec.walk ? smooth(e) : smooth(clamp((T0 - legs[i] * 0.035) / legs[i])); moving = Math.sin(Math.PI * e);
      p = mix(poses[i], poses[(i + 1) % n], k, ka); this.effort = i === 0 ? k : 1 - k;
    } else { p = poses[0]; this.effort = 1; }
    const lying = spec.mat || Math.abs(p.t) > 45, br = Math.sin((t * 2 * Math.PI) / 3.6), life = this.still ? {} : { breath: br * 0.7, nod: Math.sin(t * 0.9) * 0.9 + Math.sin(t * 2.3) * 0.35, turn: Math.sin(t * 0.63) * 1.4, sway: lying ? null : [Math.sin(t * 1.1) * 0.0022, Math.sin(t * 0.8 + 1) * 0.0025], lift: {} };
    if (!this.still && n > 1) for (const key of ['f', 'g']) { // feet leave the ground when they travel
      const a = poses[i], b = poses[(i + 1) % n], at = (q) => (q[key + 'b'] ? q[key + 'b'][0] : q[key][0]), d = Math.abs(at(b) - at(a)) * U, low = (q) => (q[key + 'b'] ? 0 : q[key][1]) < 8; if (d > 0.14 && low(a) && low(b) && !(Math.abs(a.t) > 80 && !spec.mat) && a.t > -45) { const fwd = at(b) > at(a); if (!spec.walk || fwd) life.lift[key] = Math.sin(Math.PI * k) * Math.min(0.11, d * 0.22); }
    }
    if (spec.walk && !this.still) p.up = (p.up || 0) + Math.sin(Math.PI * k) * 0.018;
    if (p.fb === null || p.gb === null) { /* flat again */ }
    const out = rig.solve(this.vname, p, spec, life);
    rig.names.forEach((name, b) => { const B = this.bones[b], o = out[name]; B.position.copy(o.p); B.quaternion.copy(o.q); });
    const swell = 1 + br * 0.008; if (!this.still) for (const s of ['sp3', 'sp2']) this.bones[rig.names.indexOf(s)].scale.set(1 + (swell - 1) * 0.6, 1, swell);
    this.body.material.userData.u.uWork.value = this.still ? 1 : 0.78 + 0.22 * this.effort + moving * 0.06;
    // ---------- things in the hands ----------
    const grip = (s) => { const d = rig.j['F3' + s][1].clone().sub(rig.j['W' + s]), pl = rig.j['palm' + s]; const c = rig.at('hand' + s, rig.j['F3' + s][1].clone().addScaledVector(pl, 0.034).addScaledVector(d.clone().normalize(), 0.006)), ax = d.clone().normalize().cross(pl).normalize().applyQuaternion(out['hand' + s].q); return [c, ax]; };
    for (const [s, g] of this.held) { const [c, ax] = grip(s); g.position.copy(c); g.quaternion.setFromUnitVectors(new V(0, 1), ax); }
    if (this.band) { const [a] = grip('l'), [b] = grip('r'), d = b.clone().sub(a), l = d.length(); this.band.position.copy(a).addScaledVector(d, 0.5); this.band.scale.set(1.25 - l * 0.55, l, 1.25 - l * 0.55); this.band.quaternion.setFromUnitVectors(new V(0, 1), d.normalize()); }
    if (this.kball) { const a = out.lll.p, b = out.llr.p; this.kball.position.copy(a).add(b).multiplyScalar(0.5); this.kball.position.y += 0.005; const w = clamp((a.distanceTo(b) - 0.1) / 0.15, 0.75, 1); this.kball.scale.set(w, 1, 1); }
    if (this.ball) { const c = rig.at('ftr', new V(-0.09, 0.0, 0.03)); this.ball.position.set(c.x, this.ballR, c.z); this.ball.rotation.x = c.z / this.ballR; }
    // ---------- camera ----------
    const v = this.view, yaw = ((this.side ? -90 + (spec.cam ?? 28) : (spec.cam ?? 20)) * Math.PI) / 180 + v.yaw, pitch = clamp((spec.pitch ?? (spec.mat ? 0.2 : 0.07)) + v.pitch, -0.05, 1.2);
    const f = new V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)), h = this.box.h, w = Math.abs(h.x * Math.cos(yaw)) + Math.abs(h.z * Math.sin(yaw)) + 0.06, hh = h.y * Math.cos(pitch) + (Math.abs(h.x * Math.sin(yaw)) + Math.abs(h.z * Math.cos(yaw))) * Math.sin(pitch) + 0.05;
    const tan = Math.tan((12 * Math.PI) / 180), dist = (Math.max(hh / tan, w / tan / this.camera.aspect) + Math.min(h.x, h.z) * 0.6) / v.zoom;
    this.camera.position.copy(this.box.c).addScaledVector(f, dist); this.camera.lookAt(this.box.c);
    const lit = (o, x, y, z) => { o.position.copy(this.box.c).add(new V(x, y, z).applyAxisAngle(new V(0, 1), yaw)); o.target.position.copy(this.box.c); };
    const blue = (store.look ?? BLUE) === BLUE; setTone(store.look ?? BLUE); this.rim.intensity = blue ? 0.5 : 3; this.key.color.set(blue ? '#ffffff' : '#fff0e0'); this.key.intensity = blue ? 3.7 : 3.3; lit(this.key, blue ? 2.4 : -2.2, blue ? 2.9 : 3.1, 2.9); lit(this.rim, 2.4, 2.2, -3);
    this.r.render(this.scene, this.camera);
  }
  #size() { const c = this.canvas, w = c.clientWidth, h = c.clientHeight; if (!w || !h) return; if (this.w !== w || this.h !== h) { this.w = w; this.h = h; this.r.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); } if (this.poses && this.rig) this.#frame(this.clock); }
  #drag() {
    let on = null; const c = this.canvas, flip = () => (c.closest('.flip') ? -1 : 1);
    c.addEventListener('pointerdown', (e) => { on = [e.clientX, e.clientY]; c.setPointerCapture?.(e.pointerId); });
    c.addEventListener('pointermove', (e) => { if (!on) return; this.view.yaw -= (e.clientX - on[0]) * 0.008 * flip(); if (e.pointerType === 'mouse') this.view.pitch += (e.clientY - on[1]) * 0.005; on = [e.clientX, e.clientY]; if (!this.playing) this.#frame(this.clock); });
    for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => { on = null; });
  }
  turn(d) { this.view.yaw += d; this.#frame(this.clock); }
  still_(move) { this.still = true; return this.show(move).then(() => { this.#frame(0); }); }
  mount(host, move) {
    if (this.host && this.host !== host) this.host.classList.remove('live'); this.host = host; host.prepend(this.canvas); this.#size();
    this.show(move).then(() => { if (this.host === host) { host.classList.add('live'); this.#run(); } }).catch(() => host.classList.add('nolive'));
  }
  #run() {
    if (this.raf) return; let last = 0;
    const tick = (now) => {
      this.raf = 0; if (!this.canvas.isConnected) return; const b = this.canvas.getBoundingClientRect(), vis = b.bottom > 0 && b.top < innerHeight && !document.hidden;
      if (vis && this.playing) { const dt = Math.min(0.05, (now - (last || now)) / 1000); this.clock += dt * this.speed; this.#frame(this.clock); this.#pace(now - last); } last = now;
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }
  // Drop resolution, then shadows, on slow devices.
  #pace(ms) { if (ms > 260 || !ms) return; this.slow = (this.slow || 0) * 0.96 + (ms > 40 ? 1 : 0) * 0.04; this.seen = (this.seen || 0) + 1; if (this.seen > 60 && this.slow > 0.6) { this.seen = 0; this.slow = 0; if (this.dpr > 1) { this.dpr = Math.max(1, this.dpr - 0.5); this.r.setPixelRatio(this.dpr); this.w = 0; this.#size(); } else if (this.key.shadow.mapSize.x > 1024) { this.key.shadow.mapSize.set(1024, 1024); this.key.shadow.map?.dispose(); this.key.shadow.map = null; } } }
}
let one;
export const trainer = () => { if (one && one.sex !== store.sex) { one.dead = true; one.canvas.remove(); one.r.dispose(); one.r.forceContextLoss(); one = null; } return (one ??= new Trainer()); };
export const canTrain = (() => { let ok; return () => { if (ok === undefined) { try { ok = !!document.createElement('canvas').getContext('webgl2'); } catch { ok = false; } } return ok; }; })();
