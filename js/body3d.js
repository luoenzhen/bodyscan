// The 3D body: layered anatomy, a movable scan window, picking and camera.
import * as T from '../vendor/three-lite.js';
import { MeshoptDecoder } from '../vendor/meshopt_decoder.mjs';
import { tissue, colorOf, loadSkin, sex, setSex, studio, setBandUniform, setTone, setOpen, isOpen, setDoll, setClock, setPx, glass, BLUE, setLight } from './tissue.js';

const HOT = new T.Color('#e0301c');
const MUTE = { light: new T.Color('#8d8781'), dark: new T.Color('#6d6862') };
const CAGE = ['ribs', 'sternum', 'clavicle', 'scapula'];
const FULL = [-0.1, 1.85];
// Muscles that must turn to glass before a deeper one can be seen.
const COVER = { jawmuscles: ['face'], ribmuscles: ['chest', 'obliques', 'lats'], throat: ['neck'], abs: ['obliques'], midback: ['traps'], rotator: ['traps', 'shoulders'], lowerback: ['lats', 'traps', 'midback', 'obliques'], hipflexors: ['abs', 'obliques', 'adductors'], pelvicfloor: '*', obliques: ['lats'] };
const AMBER = new T.Color('#e79a26');
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return ((h >>> 0) % 1000) / 1000; };

export function decodeGroup(name, g, d, head, buf, base) {
  const step = head.ext / 65535;
  const vb = new Uint8Array(d.v * 8), ib = new Uint8Array(d.i * 4);
  MeshoptDecoder.decodeGltfBuffer(vb, d.v, 8, new Uint8Array(buf, base + d.vo, d.vl), 'ATTRIBUTES');
  MeshoptDecoder.decodeGltfBuffer(ib, d.i, 4, new Uint8Array(buf, base + d.io, d.il), 'TRIANGLES');
  const q = new Uint16Array(vb.buffer), idx = new Uint32Array(ib.buffer);
  const pos = new Float32Array(d.v * 3), col = new Uint8Array(d.v * 3).fill(255), aux = new Uint8Array(d.v * 2), ex = new Float32Array(d.v * 3);
  let xb = null; if (d.xl) { xb = new Uint8Array(d.v * 8); MeshoptDecoder.decodeGltfBuffer(xb, d.v, 8, new Uint8Array(buf, base + d.xo, d.xl), 'ATTRIBUTES'); xb = new Uint16Array(xb.buffer); }
  for (let i = 0; i < d.v; i++) {
    for (let k = 0; k < 3; k++) { pos[3 * i + k] = q[4 * i + k] * step + head.lo[k]; if (xb) ex[3 * i + k] = name === 'skin' ? xb[4 * i + k] / 65535 : xb[4 * i + k] * step + head.lo[k]; else ex[3 * i + k] = pos[3 * i + k]; }
    const w = q[4 * i + 3]; aux[2 * i] = w >> 15 ? 255 : 0; aux[2 * i + 1] = (w >> 3) & 255;
  }
  const c = new T.Color(), tone = new T.Color(colorOf(name, g));
  const parts = d.s.map(([n, s, t0, tn, cx, cy, cz, hx, hy, hz]) => ({ name: n, side: s, t0, tn, c: [cx, cy, cz], h: [hx, hy, hz] }));
  for (const p of parts) {
    const v = name === 'muscle' ? 0.84 + hash(p.name) * 0.32 : name === 'bone' ? 0.94 + hash(p.name) * 0.12 : 1;
    let own = tone;
    if (g === 'eyes') own = new T.Color(/Iris/.test(p.name) ? '#5a3a22' : /muscle/.test(p.name) ? '#942a22' : /gland/.test(p.name) ? '#c98f78' : '#efe9e0');
    if (g === 'teeth' && p.name === 'Gingiva') own = new T.Color('#c0625c');
    if (g === 'heart' && /artery|vein|sinus|trunk/.test(p.name)) own = new T.Color(/artery/.test(p.name) ? '#c23a2c' : /trunk/.test(p.name) ? '#7b5a78' : '#4a6590');
    if (g === 'lungs' && /cartilage|Trachea|bronchus|Epiglottis/.test(p.name)) own = new T.Color('#d8c3b0');
    if (g === 'breasts' && /ducts/.test(p.name)) own = new T.Color('#f4e6d4');
    if (g === 'uterus' && /Ovary/.test(p.name)) own = new T.Color('#e6cdb4'); if (g === 'uterus' && /tube/.test(p.name)) own = new T.Color('#d98a80'); if (g === 'uterus' && /Vagina/.test(p.name)) own = new T.Color('#cf7f80');
    if (g === 'prostate' && /gland|duct/i.test(p.name)) own = new T.Color(/Seminal/.test(p.name) ? '#d2a07c' : '#dcc0a6');
    if (g === 'joints' || g === 'discs') own = new T.Color(/ligament/.test(p.name) ? '#d9cfb8' : '#c3d0cd');
    c.copy(own).multiplyScalar(v); const rgb = [c.r, c.g, c.b].map((x) => clamp(x, 0, 1) * 255);
    for (let k = p.t0 * 3; k < (p.t0 + p.tn) * 3; k++) { const i = idx[k]; col[3 * i] = rgb[0]; col[3 * i + 1] = rgb[1]; col[3 * i + 2] = rgb[2]; }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.BufferAttribute(col, 3, true));
  geo.setAttribute('aA', new T.BufferAttribute(aux, 2, true));
  geo.setAttribute('aX', new T.BufferAttribute(ex, 3)); if (name === 'skin') geo.setAttribute('aW', new T.BufferAttribute(new Float32Array(d.v), 1));
  geo.setIndex(new T.BufferAttribute(idx, 1));
  if (name === 'skin' && g === 'skin') smoothSeams(geo, pos, idx); else geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return { geo, parts };
}
// Vessels and nerves arrive as centre lines; the tubes are built here.
function decodeTree(name, g, d, head, buf, base, lite) {
  const raw = new Uint8Array(d.n * 12); MeshoptDecoder.decodeGltfBuffer(raw, d.n, 12, new Uint8Array(buf, base + d.o, d.l), 'ATTRIBUTES');
  const q = new Uint16Array(raw.buffer), step = head.ext / 65535, fine = g.startsWith('fine'), starts = []; for (let i = 0; i < d.n; i++) if (q[6 * i + 5]) starts.push(i); starts.push(d.n);
  const sides = (r) => (fine ? 3 : r < 0.0008 ? (lite ? 3 : 4) : r < 0.002 ? (lite ? 5 : 6) : r < 0.0045 ? 9 : 16); let nv = 0, ni = 0; const S = [];
  for (let p = 0; p < starts.length - 1; p++) { let r = 0; for (let i = starts[p]; i < starts[p + 1]; i++) r = Math.max(r, q[6 * i + 3] / 2e6); const s = sides(r), n = starts[p + 1] - starts[p]; S.push(s); nv += n * (s + 0); ni += (n - 1) * s * 6; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), ex = new Float32Array(nv * 3), col = new Uint8Array(nv * 3), aux = new Uint8Array(nv * 2).fill(255), idx = new Uint32Array(ni), parts = [], tone = new T.Color(colorOf(name, g)); let v = 0, k = 0;
  for (let i = 0; i < nv; i++) aux[2 * i] = 0;
  const P = (i, o) => { o[0] = q[6 * i] * step + head.lo[0]; o[1] = q[6 * i + 1] * step + head.lo[1]; o[2] = q[6 * i + 2] * step + head.lo[2]; return o; }, a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0], N = [0, 0, 1];
  for (const [nm, side, p0, pn] of d.p) {
    const t0 = k / 3, lo = [9, 9, 9], hi = [-9, -9, -9], sh = 0.88 + hash(nm) * 0.24, rgb = [tone.r, tone.g, tone.b].map((x) => clamp(x * sh, 0, 1) * 255);
    for (let p = p0; p < p0 + pn; p++) {
      const s = S[p], i0 = starts[p], i1 = starts[p + 1], ph = hash(nm + p); let first = true;
      for (let i = i0; i < i1; i++) {
        P(Math.max(i0, i - 1), a); P(Math.min(i1 - 1, i + 1), b); P(i, c); let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
        if (first) { if (Math.abs(tz) > 0.8) { N[0] = 1; N[1] = N[2] = 0; } else { N[0] = N[1] = 0; N[2] = 1; } first = false; }
        let d0 = N[0] * tx + N[1] * ty + N[2] * tz; N[0] -= d0 * tx; N[1] -= d0 * ty; N[2] -= d0 * tz; const m = Math.hypot(...N) || 1; N[0] /= m; N[1] /= m; N[2] /= m; const bx = ty * N[2] - tz * N[1], by = tz * N[0] - tx * N[2], bz = tx * N[1] - ty * N[0];
        const r = q[6 * i + 3] / 2e6, f = q[6 * i + 4] / 2e4;
        for (let w = 0; w < s; w++) { const A = (w / s) * Math.PI * 2, C = Math.cos(A), Z = Math.sin(A), j = v * 3, nx = N[0] * C + bx * Z, ny = N[1] * C + by * Z, nz = N[2] * C + bz * Z; nor[j] = nx; nor[j + 1] = ny; nor[j + 2] = nz; pos[j] = c[0] + nx * r; pos[j + 1] = c[1] + ny * r; pos[j + 2] = c[2] + nz * r; ex[j] = f; ex[j + 1] = r; ex[j + 2] = ph; col[j] = rgb[0]; col[j + 1] = rgb[1]; col[j + 2] = rgb[2];
          if (i > i0) { const u = v - s, e = w === s - 1 ? 1 - s : 1; idx[k++] = u; idx[k++] = u + e; idx[k++] = v; idx[k++] = u + e; idx[k++] = v + e; idx[k++] = v; } v++; }
        for (let x = 0; x < 3; x++) { lo[x] = Math.min(lo[x], c[x]); hi[x] = Math.max(hi[x], c[x]); }
      }
    }
    parts.push({ name: nm, side, t0, tn: k / 3 - t0, c: lo.map((x, i) => (x + hi[i]) / 2), h: lo.map((x, i) => (hi[i] - x) / 2) });
  }
  const geo = new T.BufferGeometry(); for (const [n, arr, z, norm] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3, true], ['aA', aux, 2, true], ['aX', ex, 3]]) geo.setAttribute(n, new T.BufferAttribute(arr, z, !!norm));
  geo.setIndex(new T.BufferAttribute(idx, 1)); geo.computeBoundingSphere(); return { geo, parts };
}
export const openModel = async (name) => {
  const at = `models/${sex === 'f' ? 'f/' : ''}${name}.bin`, res = await fetch(new URL('../' + at, import.meta.url)); if (!res.ok) throw new Error(`${at} ${res.status}`);
  const buf = await res.arrayBuffer(); await MeshoptDecoder.ready; const hl = new DataView(buf).getUint32(0, true);
  return { buf, base: 4 + hl, head: JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))) };
};

export class Body3D {
  constructor(canvas, on = {}) {
    this.canvas = canvas; this.on = on;
    this.layers = {}; this.loading = {};
    this.want = new Set(['skin']); this.extra = new Set();
    this.mode = 'pain'; this.sel = null; this.dark = false;
    this.band = [1.1, 1.42]; this.bandTo = [...this.band];
    this.cam = { yaw: 0.35, pitch: 0.02, dist: 4.1, x: 0, y: 0.86, z: 0 };
    this.to = { ...this.cam };
    this.lite = innerWidth <= 860 || (navigator.deviceMemory || 8) < 4;
    this.reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.dpr = this.ratio = Math.min(devicePixelRatio || 1, 2); this.r.setPixelRatio(this.dpr);
    this.r.localClippingEnabled = true;
    this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(26, 1, 0.05, 20);
    this.r.toneMapping = T.ACESFilmicToneMapping; this.r.outputColorSpace = T.SRGBColorSpace; this.r.toneMappingExposure = 1.12;
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFShadowMap; this.r.shadowMap.autoUpdate = false;
    this.scene.environment = studio(this.r);
    this.key = new T.DirectionalLight('#fff0e0', 3.3); this.key.castShadow = true;
    const sh = this.key.shadow; sh.mapSize.set(2048, 2048); sh.bias = -0.0006; sh.normalBias = 0.0035; sh.radius = 7;
    Object.assign(sh.camera, { left: -1, right: 1, top: 1.05, bottom: -1.05, near: 0.5, far: 8 }); sh.camera.updateProjectionMatrix();
    this.scene.add(this.key, this.key.target);
    this.rim = new T.DirectionalLight('#eef6ff', 3.2); this.scene.add(this.rim, this.rim.target); this.rim2 = new T.DirectionalLight('#dcecff', 3.4); this.scene.add(this.rim2, this.rim2.target);
    this.floor = new T.Mesh(new T.PlaneGeometry(6, 6), new T.ShadowMaterial({ opacity: 0.2 })); this.floor.rotation.x = -Math.PI / 2; this.floor.position.y = -0.002; this.floor.receiveShadow = true; this.floor.raycast = () => {}; this.scene.add(this.floor);
    // Dark contact patches under the feet.
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const cx = cv.getContext('2d'), gr = cx.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(8,24,18,.62)'); gr.addColorStop(0.45, 'rgba(8,24,18,.30)'); gr.addColorStop(1, 'rgba(8,24,18,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 128, 128);
    const ct = new T.CanvasTexture(cv); for (const s of [1, -1]) { const m = new T.Mesh(new T.PlaneGeometry(0.21, 0.4), new T.MeshBasicMaterial({ map: ct, transparent: true, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.rotation.z = -s * 0.12; m.position.set(s * 0.085, -0.001, 0.02); m.raycast = () => {}; this.floor.add(m); m.rotation.x = 0; m.position.set(s * 0.085, -0.02, 0.0012); }
    this.inTop = new T.Plane(new T.Vector3(0, -1, 0), 0); this.inBot = new T.Plane(new T.Vector3(0, 1, 0), 0);
    this.outTop = new T.Plane(new T.Vector3(0, 1, 0), 0); this.outBot = new T.Plane(new T.Vector3(0, -1, 0), 0);
    this.ray = new T.Raycaster();
    this.#input();
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
    this.resize();
    canvas.addEventListener('webglcontextrestored', () => this.poke());
  }

  // ---------- the two bodies ----------
  setSex(v) {
    if (v === sex && this.sexed) return; this.sexed = true; const old = sex; setSex(v); if (!Object.keys(this.loading).length) return;
    this.#clearHot(); this.spot = null; for (const l of Object.values(this.layers)) this.scene.remove(l.group); for (const g of Object.values(this.shell || {})) this.scene.remove(g);
    (this.kept ??= {})[old] = { layers: this.layers, loading: this.loading, shell: this.shell };
    if (this.lite) { for (const l of Object.values(this.layers)) for (const m of Object.values(l.parts)) { m.geometry.dispose(); m.material.dispose(); } this.kept = {}; } // phones keep one body in memory
    const k = this.kept[sex]; this.layers = k?.layers || {}; this.loading = k?.loading || {}; this.shell = k?.shell;
    for (const l of Object.values(this.layers)) this.scene.add(l.group); for (const g of Object.values(this.shell || {})) this.scene.add(g);
    if (k) loadSkin(8).then(() => this.poke());
    const s = this.sel, band = [...this.bandTo]; this.setMode(this.mode); this.setBand(...band, true); if (s) this.select(s);
  }
  // ---------- loading ----------
  load(name) {
    const who = sex, into = this.loading;
    return (this.loading[name] ??= (async () => {
      if (name === 'skin') await loadSkin(Math.min(8, this.r.capabilities.getMaxAnisotropy()));
      const { buf, base, head } = await openModel(name);
      const layer = { group: new T.Group(), parts: {} };
      for (const [g, d] of Object.entries(head.groups)) {
        const { geo, parts } = head.tree ? decodeTree(name, g, d, head, buf, base, this.lite) : decodeGroup(name, g, d, head, buf, base);
        const mesh = new T.Mesh(geo, tissue(name, g, this.#clip(name)));
        mesh.castShadow = mesh.receiveShadow = !g.startsWith('fine');
        mesh.userData = { layer: name, group: g, parts }; if (g.startsWith('fine')) mesh.raycast = () => {};
        layer.group.add(mesh); layer.parts[g] = mesh;
        if (layer.group.children.length % 8 === 0) await new Promise((r) => setTimeout(r));
      }
      if (who !== sex || into !== this.loading) { delete into[name]; for (const m of Object.values(layer.parts)) { m.geometry.dispose(); m.material.dispose(); } return layer; } // switched while this was loading
      if (name === 'skin' || name === 'bone') { this.shell ??= {}; const G = this.shell[name] = new T.Group(); for (const [g, m] of Object.entries(layer.parts)) { if (['eyeball', 'joints', 'skull', 'mandible', 'discs'].includes(g)) continue; const o = new T.Mesh(m.geometry, name === 'skin' ? glass('#5fa8ff', 0.60, 3.2) : glass('#a9c4d8', 0.13, 1.6)); o.renderOrder = name === 'skin' ? 6 : 5; o.raycast = () => {}; o.userData.g = g; G.add(o); } G.visible = false; this.scene.add(G); }
      this.layers[name] = layer; this.scene.add(layer.group);
      this.apply(); this.on.layer?.(name);
      return layer;
    })());
  }

  #clip(layer) { return layer === 'skin' ? { planes: [this.outTop, this.outBot], outer: true } : { planes: [this.inTop, this.inBot], outer: false }; }
  #look(mesh, { mix = 0, to = MUTE.light, op = 1, show = true, lift = 0 }) {
    const m = mesh.material;
    mesh.visible = show;
    m.userData.u.uMix.value = mix; m.userData.u.uTo.value.copy(to);
    const tr = op < 1;
    if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; }
    m.opacity = op; m.depthWrite = !tr; mesh.renderOrder = tr ? 2 : 0; mesh.castShadow = !tr; m.userData.u.uLift.value = lift;
  }

  // ---------- state ----------
  setTheme(dark) { this.dark = dark; setLight(!dark); this.scene.environmentIntensity = 0.95; this.floor.material.opacity = 0.5; this.apply(); }
  setTone(i) { setTone(i); this.blue = i === BLUE; this.#lights(); this.poke(); }
  // The blue figure is lit from the viewer's right, with its outline drawn by the shader; natural skin and bronze keep the studio lights.
  #lights() { const clay = this.blue && this.mode !== 'tcm'; this.clay = clay; this.key.color.set(clay ? '#ffffff' : '#fff0e0'); this.key.intensity = clay ? 3.6 : 3.3; this.key.shadow.normalBias = clay ? 0.008 : 0.0035; }
  setMode(mode, { window: win } = {}) {
    this.mode = mode; this.sel = null;
    setOpen(mode === 'open'); setDoll(mode === 'tcm'); this.#lights();
    const need = { tcm: ['skin'], open: ['skin', 'organ', 'vessel', 'bone', 'nerve'], vessels: ['skin', 'vessel', 'bone', 'organ'], nerves: ['skin', 'nerve', 'bone', 'organ'], pain: ['skin', 'muscle', 'bone'], muscles: ['skin', 'muscle', 'bone', 'organ'], organs: ['skin', 'organ', 'bone'], bones: ['skin', 'bone', 'organ'] }[mode];
    need.forEach((n) => this.load(n).catch((e) => this.on.error?.(e)));
    this.setBand(...(win || (mode === 'pain' ? [1.1, 1.42] : FULL)), mode === 'open' || mode === 'tcm');
    this.apply();
  }
  toggleExtra(name, on) { on ? this.extra.add(name) : this.extra.delete(name); if (on) this.load(name).catch((e) => this.on.error?.(e)); this.apply(); }
  // sel: { groups: [[layer, group]], keys: [{layer, group, re, side}] }
  select(sel) {
    this.sel = sel;
    for (const [l] of [...(sel?.groups || []), ...(sel?.keys || []).map((k) => [k.layer])]) this.load(l).then(() => { this.apply(); this.#marks(); }).catch((e) => this.on.error?.(e));
    this.apply(); this.#marks();
  }
  apply() {
    const { mode, sel } = this, mute = this.dark ? MUTE.dark : MUTE.light;
    this.#clearHot(); this.shadowed = false;
    const L = this.layers, on = new Set(), key = new Set();
    for (const [l, g] of sel?.groups || []) (g === '*' ? Object.keys(L[l]?.parts || {}) : [g]).forEach((x) => on.add(l + '/' + x));
    for (const k of sel?.keys || []) key.add(k.layer + '/' + k.group);
    const hasKeys = key.size > 0, organKey = (sel?.keys || []).some((k) => k.layer === 'organ');
    const base = { tcm: {}, open: { organ: 1, vessel: 1, bone: 1, nerve: 1 }, vessels: { vessel: 1, bone: 1, organ: 1 }, nerves: { nerve: 1, bone: 1, organ: 1 }, pain: { muscle: 1, bone: 1 }, muscles: { muscle: 1, bone: 1 }, organs: { organ: 1, bone: 1 }, bones: { bone: 1 } }[mode];
    for (const [name, layer] of Object.entries(L)) {
      const face = name === 'organ' && (mode === 'muscles' || mode === 'bones') && !this.extra.has(name) && ![...on, ...key].some((x) => x.startsWith('organ/')); // teeth in the skull, eyes in the muscle figure
      const wanted = face || name === 'skin' || base[name] || this.extra.has(name) || [...on, ...key].some((x) => x.startsWith(name + '/'));
      layer.group.visible = !!wanted;
      if (!wanted) continue;
      for (const [g, mesh] of Object.entries(layer.parts)) {
        if (name === 'organ' && (g === 'teeth' || g === 'eyes')) { // without gums on the bare skull, and with the iris uncovered
          const u = mesh.userData; if (!u.full) { u.full = mesh.geometry.index; const b = u.full.array.slice(); for (const p of u.parts) if (/^(Gingiva|Cornea)$/.test(p.name)) b.fill(b[0], p.t0 * 3, (p.t0 + p.tn) * 3); u.cut = new T.BufferAttribute(b, 1); }
          const want = face ? u.cut : u.full; if (mesh.geometry.index !== want) mesh.geometry.setIndex(want);
        }
        if (face) { this.#look(mesh, { show: g === 'teeth' || (g === 'eyes' && mode === 'muscles') }); mesh.userData.key = false; continue; }
        if (g.startsWith('fine') && !(mode === 'vessels' || mode === 'nerves' || (mode === 'organs' && on.has(name + '/' + g)))) { this.#look(mesh, { show: false }); continue; }
        if (name === 'vessel' || name === 'nerve') { // rib vessels and nerves would cross the open chest
          const u = mesh.userData, hide = mode === 'open'; if (!u.full) { u.full = mesh.geometry.index; const a = u.full.array.slice(); for (const p of u.parts) if (/ntercostal|nternal thoracic|pectoral|Pectoral|ateral thoracic|epigastric|usculophrenic|phrenic|ubcostal|Lumbar|lumbar/.test(p.name)) a.fill(a[0], p.t0 * 3, (p.t0 + p.tn) * 3); u.cut = new T.BufferAttribute(a, 1); }
          const want = hide ? u.cut : u.full; if (mesh.geometry.index !== want) mesh.geometry.setIndex(want);
        }
        const id = name + '/' + g; mesh.userData.key = key.has(id);
        if (name === 'skin') { const lit = on.has(id); this.#look(mesh, { show: true, lift: lit ? 0.12 : 0 }); mesh.material.clippingPlanes = lit || mode === 'open' || mode === 'tcm' ? [] : [this.outTop, this.outBot]; if (mode === 'open') mesh.castShadow = false; continue; }
        if (hasKeys) {
          if (key.has(id)) this.#look(mesh, { op: name === 'muscle' || (name === 'nerve') || name === 'vessel' ? 0.3 : 1, mix: name === 'muscle' ? 0.35 : 0, to: mute });
          else if (name === 'muscle') this.#look(mesh, { show: !organKey, op: 0.13, mix: 0.5, to: mute });
          else if (name === 'bone') this.#look(mesh, { op: organKey && [...CAGE, 'pelvis', ...(key.has('organ/tonsils') ? ['skull', 'mandible'] : [])].includes(g) ? 0.2 : 1 });
          else if (name === 'organ') this.#look(mesh, { show: organKey && g !== 'lymph' && g !== 'diaphragm', op: 0.3, mix: 0.3, to: mute });
          else this.#look(mesh, { op: 0.5 });
          continue;
        }
        if (this.spot?.re && name === this.spot.layer && name !== 'skin') { const mine = g === this.spot.group; this.#look(mesh, name === 'muscle' ? { op: mine ? 0.22 : 0.09, mix: 0.6, to: mute } : { show: g !== 'lymph', op: mine ? 0.35 : 0.14, mix: 0.4, to: mute }); continue; }
        if (on.size) {
          const deep = [...on].flatMap((x) => COVER[x.split('/')[1]] || []);
          if (on.has(id)) this.#look(mesh, { mix: name === 'bone' ? 0.45 : g === 'lymph' ? 0.7 : 0, to: name === 'bone' ? AMBER : HOT, lift: name === 'muscle' ? 0.22 : 0.08 });
          else if (name === 'muscle' && (deep.includes(g) || deep.includes('*'))) this.#look(mesh, { op: 0.12, mix: 0.6, to: mute });
          else if (name === 'muscle') this.#look(mesh, { mix: 0.78, to: mute });
          else if (name === 'organ') this.#look(mesh, { show: g !== 'lymph', op: 0.16, mix: 0.5, to: mute });
          else if (name === 'bone') this.#look(mesh, { op: mode === 'organs' ? 0.2 : 1, mix: mode === 'organs' ? 0.2 : 0.4, to: mute });
          else this.#look(mesh, { op: 0.35 });
          continue;
        }
        if (mode === 'open' && ((name === 'bone' && ['ribs', 'sternum', 'clavicle', 'skull', 'mandible'].includes(g)) || (name === 'organ' && ['lymph', 'diaphragm', 'teeth', 'eyes', 'brain', 'breasts', 'testes'].includes(g)))) { this.#look(mesh, { show: false }); continue; }
        if ((mode === 'vessels' || mode === 'nerves') && name === 'organ') { const k = mode === 'vessels' ? ['heart', 'kidneys', 'liver'] : ['brain']; this.#look(mesh, { show: k.includes(g), op: g === 'liver' ? 0.3 : 1 }); continue; }
        if (name === 'organ' && g === 'lymph') this.#look(mesh, { show: false });
        else if (name === 'organ' && g === 'breasts') this.#look(mesh, { op: 0.28 }); // clear enough to see the heart and lungs behind
        else if (mode === 'organs' && name === 'bone') this.#look(mesh, { op: [...CAGE, 'skull', 'mandible', 'pelvis'].includes(g) ? 0.2 : 1 });
        else if (this.extra.size && !this.extra.has(name) && name === 'muscle') this.#look(mesh, { op: 0.16, mix: 0.4, to: mute });
        else if (this.extra.size && !this.extra.has(name) && name === 'bone') this.#look(mesh, { op: 0.45 });
        else this.#look(mesh, {});
      }
    }
    // Vessels and nerves are shown inside a body of light.
    const line = [...on, ...key].some((x) => /^(vessel|nerve)\//.test(x)), lit = (mode === 'vessels' || mode === 'nerves') && !on.size && !hasKeys || (mode === 'organs' && line); if (this.alive !== (lit && !this.reduce)) { this.alive = lit && !this.reduce; this.tally = 0; }
    for (const n of ['skin', 'bone']) if (this.shell?.[n]) { this.shell[n].visible = lit; for (const o of this.shell[n].children) o.material.blending = this.dark ? 2 : 1, o.material.color.set(n === 'skin' ? (mode === 'nerves' || [...on].some((x) => x.startsWith('nerve')) ? '#4f86d8' : '#5fa8ff') : '#a9c4d8'); }
    if (lit) { const keep = mode === 'nerves' || [...on].some((x) => x.startsWith('nerve')) ? ['brain'] : ['heart', 'kidneys', 'liver']; for (const [g, m] of Object.entries(L.organ?.parts || {})) { this.#look(m, { show: keep.includes(g), op: g === 'liver' ? 0.3 : 1 }); } if (L.bone) L.bone.group.visible = false; if (L.skin) L.skin.group.visible = false; for (const l of ['vessel', 'nerve']) for (const m of Object.values(L[l]?.parts || {})) if (m.visible && m.material.opacity === 1) m.material.userData.u.uLift.value = 0.14; }
    this.floor.visible = !lit; this.dimmed = lit;
    if (hasKeys) for (const k of sel.keys) this.#heat(k);
    if (this.spot) this.#heat(this.spot, true);
    this.poke();
  }
  #match(k) {
    const mesh = this.layers[k.layer]?.parts[k.group]; if (!mesh) return [];
    const re = new RegExp(k.re || '.');
    return mesh.userData.parts.filter((p) => re.test(p.name) && (!k.side || !p.side || p.side === k.side)).map((p) => [mesh, p]);
  }
  #heat(k, spot) {
    for (const [mesh, p] of k.part ? [[this.layers[k.layer].parts[k.group], k.part]] : this.#match(k)) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', mesh.geometry.getAttribute('position')); g.setAttribute('normal', mesh.geometry.getAttribute('normal')); g.setAttribute('color', mesh.geometry.getAttribute('color'));
      g.setIndex(mesh.geometry.getIndex()); g.setDrawRange(p.t0 * 3, p.tn * 3); g.boundingSphere = mesh.geometry.boundingSphere;
      if (k.layer === 'skin') g.setAttribute('aW', mesh.geometry.getAttribute('aW')); g.setAttribute('aA', mesh.geometry.getAttribute('aA')); g.setAttribute('aX', mesh.geometry.getAttribute('aX'));
      const m = tissue(k.layer, k.group, this.#clip(k.layer)); Object.assign(m, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const u = m.userData.u; u.uLift.value = k.layer === 'muscle' ? 0.24 : 0.12;
      if (k.layer === 'bone' || k.layer === 'nerve') { u.uMix.value = k.layer === 'bone' ? 0.42 : 0.5; u.uTo.value.copy(AMBER); }
      if (spot) { u.uMix.value = 0.3; u.uTo.value.copy(k.layer === 'muscle' ? HOT : AMBER); }
      const o = new T.Mesh(g, m); o.renderOrder = 3; o.castShadow = o.receiveShadow = true; o.raycast = () => {};
      (this.hot ??= []).push(o); this.scene.add(o);
    }
  }
  #clearHot() { for (const o of this.hot || []) { this.scene.remove(o); o.geometry.dispose(); o.material.dispose(); } this.hot = []; }
  setSpot(s) { this.spot = s; this.apply(); }

  // Numbered markers sit on the point of each key structure closest to the viewer.
  #marks() {
    const out = [];
    const vd = new T.Vector3(Math.sin(this.to.yaw), 0.05, Math.cos(this.to.yaw));
    for (const k of this.sel?.keys || []) {
      const hit = this.#match(k)[0]; const slot = k.i ?? out.length; if (!hit) { out[slot] = null; continue; }
      const [mesh, p] = hit, idx = mesh.geometry.index.array, pos = mesh.geometry.attributes.position.array;
      const [lo, hi] = k.at ? [k.at - 0.02, k.at + 0.02] : [this.bandTo[0] + 0.03, this.bandTo[1] - 0.03];
      const c = new T.Vector3(); let n = 0;
      for (let i = p.t0 * 3; i < (p.t0 + p.tn) * 3; i++) { const v = idx[i] * 3; if (pos[v + 1] > lo && pos[v + 1] < hi) { c.x += pos[v]; c.y += pos[v + 1]; c.z += pos[v + 2]; n++; } }
      if (!n) { out[slot] = new T.Vector3(...p.c); continue; }
      c.divideScalar(n).addScaledVector(vd, 0.06);
      let best = 1e9; const b = new T.Vector3();
      for (let i = p.t0 * 3; i < (p.t0 + p.tn) * 3; i++) { const v = idx[i] * 3; if (pos[v + 1] < lo || pos[v + 1] > hi) continue; const d = (pos[v] - c.x) ** 2 + (pos[v + 1] - c.y) ** 2 + (pos[v + 2] - c.z) ** 2; if (d < best) { best = d; b.set(pos[v], pos[v + 1], pos[v + 2]); } }
      out[slot] = b;
    }
    this.marks = out; this.poke();
  }

  setBand(lo, hi, instant) { this.bandTo = [lo, hi]; if (instant || this.reduce) this.band = [lo, hi]; this.poke(); }
  get isFull() { return this.bandTo[1] - this.bandTo[0] > 1.6; }
  moveBand(y) { const h = this.isFull ? 0.34 : this.bandTo[1] - this.bandTo[0]; const c = clamp(y, h * 0.32, 1.74 - h * 0.32); this.setBand(c - h / 2, c + h / 2, true); this.on.scan?.(c); }

  // ---------- camera ----------
  // pads: pixels covered by floating panels, so the body sits in what is left.
  setPads(p = {}) { this.pads = { l: 0, r: 0, t: 0, b: 0, ...p }; }
  aim({ yaw, pitch = 0.02, y = 0.86, x = 0, z = 0, fit = 1.86 } = {}) {
    this.home = { x, y, z, fit };
    const P = this.pads || { l: 0, r: 0, t: 0, b: 0 }, H = this.hgt || 700, W = this.w || 700, half = Math.tan((13 * Math.PI) / 180), eh = Math.max(140, H - P.t - P.b), ew = Math.max(140, W - P.l - P.r);
    const wide = fit > 1.5 ? 0.74 : fit * 0.72; if (fit > 1.5) { fit = 1.79; y = 0.857; }
    const dist = (Math.max(fit / eh, wide / ew) * H) / (2 * half);
    this.offTo = [(P.r - P.l) / 2, (P.b - P.t) / 2]; if (!this.off || this.reduce) this.off = [...this.offTo];
    if (yaw !== undefined) { let d = (yaw - this.cam.yaw) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; this.to.yaw = this.cam.yaw + d; }
    Object.assign(this.to, { pitch, y, x, z, dist });
    if (this.reduce) Object.assign(this.cam, this.to);
    this.poke();
  }
  add(o) { this.scene.add(o); this.poke(); }
  zoom(k) { this.to.dist = clamp(this.to.dist * k, 0.55, 7.5); this.poke(); }
  resize() {
    const b = this.canvas.parentElement.getBoundingClientRect(); if (!b.width || !b.height) return;
    this.w = b.width; this.hgt = b.height; this.aspect = b.width / b.height;
    this.r.setSize(b.width, b.height, false); this.camera.aspect = this.aspect; this.camera.updateProjectionMatrix();
    if (this.home) { const { yaw } = this.to; this.aim({ ...this.home, yaw, pitch: this.to.pitch }); }
    this.poke();
  }
  project(v) { const p = v.clone().project(this.camera); return [((p.x + 1) / 2) * this.w, ((1 - p.y) / 2) * this.hgt]; }
  screenY(y) { return this.project(new T.Vector3(this.cam.x, y, 0))[1]; }
  worldY(py) { const a = this.screenY(0), b = this.screenY(1); return (py - a) / (b - a); }

  poke() { if (!this.raf) this.raf = requestAnimationFrame((t) => this.#frame(t)); }
  #frame(t) {
    this.raf = 0;
    const dt = Math.min(0.16, (t - (this.last || t)) / 1000) || 0.016; this.last = t;
    let moving = false;
    const k = 1 - Math.exp(-dt * 7);
    for (const p of ['yaw', 'pitch', 'dist', 'x', 'y', 'z']) { const d = this.to[p] - this.cam[p]; if (Math.abs(d) > 0.0004) { this.cam[p] += d * k; moving = true; } else this.cam[p] = this.to[p]; }
    const kb = 1 - Math.exp(-dt * 5);
    for (let i = 0; i < 2; i++) { const d = this.bandTo[i] - this.band[i]; if (Math.abs(d) > 0.0006) { this.band[i] += d * kb; moving = true; } else this.band[i] = this.bandTo[i]; }
    const [lo, hi] = this.band;
    this.inTop.constant = hi; this.inBot.constant = -lo; this.outTop.constant = -hi; this.outBot.constant = lo;
    if (this.offTo) { for (const i of [0, 1]) { const d = this.offTo[i] - this.off[i]; if (Math.abs(d) > 0.5) { this.off[i] += d * k; moving = true; } else this.off[i] = this.offTo[i]; } this.camera.setViewOffset(this.w, this.hgt, this.off[0], this.off[1], this.w, this.hgt); }
    const c = this.cam, cp = Math.cos(c.pitch);
    this.camera.position.set(c.x + Math.sin(c.yaw) * cp * c.dist, c.y + Math.sin(c.pitch) * c.dist, c.z + Math.cos(c.yaw) * cp * c.dist);
    this.camera.lookAt(c.x, c.y, c.z); this.camera.updateMatrixWorld();
    // Key light rides over the viewer's left shoulder; the rim light stays behind.
    const ly = c.yaw + (this.clay ? 0.42 : -0.62), tgt = this.key.target.position.set(0, 0.86, 0);
    this.key.position.set(Math.sin(ly) * 2.5, 0, Math.cos(ly) * 2.5).add(tgt).setY(this.clay ? 2.75 : 3.9); this.key.target.updateMatrixWorld();
    this.rim.position.set(-Math.sin(c.yaw - 0.75) * 3, 2.3, -Math.cos(c.yaw - 0.75) * 3); this.rim.target.position.set(0, 1, 0); this.rim.target.updateMatrixWorld(); this.rim2.position.set(-Math.sin(c.yaw + 0.85) * 3, 2.6, -Math.cos(c.yaw + 0.85) * 3); this.rim2.target.position.set(0, 1, 0); this.rim2.target.updateMatrixWorld();
    setBandUniform(lo, hi); this.floor.visible = c.dist > 2.2 && !this.dimmed; setPx((2 * Math.tan((13 * Math.PI) / 180)) / this.hgt); if (this.alive) { setClock(t / 1000 % 3600); this.#beat(t / 1000); }
    const busy = moving || this.drag || this.alive;
    this.r.shadowMap.needsUpdate = !busy || !this.slow || !this.shadowed; this.shadowed = true;
    const want = busy && this.slow ? Math.max(0.75, this.dpr * 0.55) : this.dpr;
    if (this.ratio !== want) { this.ratio = want; this.r.setPixelRatio(want); this.r.setSize(this.w, this.hgt, false); }
    const t0 = performance.now(); this.r.render(this.scene, this.camera);
    // Judge speed only from steady frames; a throttled background tab must not switch quality down.
    const gap = t - (this.prev || 0); this.prev = t;
    if (busy && gap > 0 && gap < 260 && !document.hidden) { this.tally = (this.tally || 0) + (gap > 40 || performance.now() - t0 > 40 ? 1 : -1); this.tally = clamp(this.tally, 0, 14); if (this.tally >= 14) this.slow = true; }
    if (busy && this.slow) { clearTimeout(this.rest); this.rest = setTimeout(() => this.poke(), 160); }
    this.on.frame?.({ lo, hi, full: hi - lo > 1.6, moving: moving || this.drag, marks: Array.from(this.marks || [], (m) => m && this.project(m)) });
    if (moving || (this.alive && !document.hidden && this.canvas.isConnected && this.canvas.offsetParent)) this.raf ||= requestAnimationFrame((x) => this.#frame(x));
  }
  // The heart squeezes in time with the pulse leaving it.
  #beat(t) { const m = this.layers.organ?.parts.heart; if (!m?.visible) return; m.geometry.boundingSphere || m.geometry.computeBoundingSphere(); const c = m.geometry.boundingSphere.center, w = (((-t * 0.92) % 1) + 1) % 1, s = 1 - 0.045 * Math.exp(-(((1 - w) - 0.12) ** 2) / 0.006); m.scale.setScalar(s); m.position.copy(c).multiplyScalar(1 - s); }
  sweep() { if (this.reduce) return; const goal = [...this.bandTo], h = goal[1] - goal[0]; this.band = [1.74, 1.74 + h]; this.poke(); }

  // ---------- picking ----------
  // A tap that lands in a gap still finds the nearest structure within a fingertip.
  pick(px, py, touch) {
    const first = this.#cast(px, py); if (first) return first;
    for (const r of touch ? [6, 12, 18] : [4, 8]) { for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, h = this.#cast(px + r * Math.cos(a), py + r * Math.sin(a)); if (h && h.layer !== 'skin') return h; } }
    return null;
  }
  // Triangles are grouped in blocks of 128 with a bounding box, so a tap only tests the few blocks the ray crosses.
  #shoot(list) {
    const r = this.ray.ray, o = [r.origin.x, r.origin.y, r.origin.z], v = [r.direction.x, r.direction.y, r.direction.z].map((x) => x || 1e-12), out = [], A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), P = new T.Vector3();
    const miss = (b, k) => { let t0 = 0, t1 = 1e9; for (let i = 0; i < 3; i++) { const p = (b[k + i] - o[i]) / v[i], q = (b[k + 3 + i] - o[i]) / v[i]; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); } return t0 > t1; };
    for (const m of list) {
      if (m.userData.group.startsWith('fine')) continue;
      const pos = m.geometry.attributes.position.array, idx = m.geometry.index.array, n = idx.length / 3;
      const bx = (m.userData.blocks ??= (() => { const f = (m.userData.full || m.geometry.index).array, K = Math.ceil(n / 128), b = new Float32Array(K * 6 + 6); b.fill(9); for (let k = 0; k <= K; k++) for (let i = 3; i < 6; i++) b[k * 6 + i] = -9; for (let i = 0; i < f.length; i++) { const k = Math.floor(i / 384) * 6; for (let a = 0; a < 3; a++) { const x = pos[f[i] * 3 + a]; for (const q of [k, K * 6]) { if (x < b[q + a]) b[q + a] = x; if (x > b[q + 3 + a]) b[q + 3 + a] = x; } } } return b; })());
      const K = bx.length / 6 - 1; if (miss(bx, K * 6)) continue;
      for (let k = 0; k < K; k++) {
        if (miss(bx, k * 6)) continue;
        for (let f = k * 128; f < Math.min(n, k * 128 + 128); f++) {
          const a = idx[f * 3], b = idx[f * 3 + 1], c = idx[f * 3 + 2]; if (a === b || b === c) continue;
          A.fromArray(pos, a * 3); B.fromArray(pos, b * 3); C.fromArray(pos, c * 3);
          if (r.intersectTriangle(A, B, C, false, P)) { const p = P.clone(); B.sub(A); C.sub(A); out.push({ object: m, faceIndex: f, point: p, distance: p.distanceTo(r.origin), nz: B.cross(C).normalize().z }); }
        }
      }
    }
    return out.sort((a, b) => a.distance - b.distance);
  }
  // Everything under the pointer, front to back. Solid structures win over faded ones, but faded ones can be picked as well.
  #cast(px, py) {
    this.ray.setFromCamera(new T.Vector2((px / this.w) * 2 - 1, 1 - (py / this.hgt) * 2), this.camera);
    const list = [], [lo, hi] = this.band, all = [];
    for (const l of Object.values(this.layers)) if (l.group.visible) for (const m of l.group.children) if (m.visible) list.push(m);
    for (const h of this.#shoot(list)) {
      const { layer, group, parts, key } = h.object.userData, inside = h.point.y > lo && h.point.y < hi;
      if (layer === 'skin' && this.mode === 'open' && isOpen(h.point, h.nz)) continue;
      if (layer === 'skin' ? inside && h.object.material.clippingPlanes.length : !inside && this.mode !== 'tcm') continue;
      const f = h.faceIndex, part = parts.find((p) => f >= p.t0 && f < p.t0 + p.tn) || parts[0];
      if (!all.some((x) => x.part === part)) all.push({ layer, group, part, point: h.point, solid: h.object.material.opacity > 0.5 || !!key });
      if (layer === 'skin') break;
    }
    if (!all.length) return null;
    const top = all.find((x) => x.solid) || all[0]; return { ...top, all: top.layer === 'skin' ? [top] : [top, ...all.filter((x) => x !== top && x.layer !== 'skin')] };
  }

  #input() {
    const c = this.canvas, P = new Map(); let moved = 0, pinch = 0, mid = null, downAt = 0;
    const at = (e) => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    c.addEventListener('pointerdown', (e) => { c.setPointerCapture(e.pointerId); this.drag = true; P.set(e.pointerId, at(e)); moved = P.size > 1 ? 99 : 0; pinch = 0; mid = null; downAt = e.timeStamp; });
    c.addEventListener('pointermove', (e) => {
      const p = at(e), q = P.get(e.pointerId);
      if (!q) { if (e.pointerType === 'mouse' && this.on.hover) { clearTimeout(this.ht); this.ht = setTimeout(() => this.on.hover(this.pick(...p), p), 40); } return; }
      const dx = p[0] - q[0], dy = p[1] - q[1]; moved += Math.abs(dx) + Math.abs(dy); P.set(e.pointerId, p);
      const scale = (this.cam.dist * Math.tan((13 * Math.PI) / 180) * 2) / this.hgt;
      if (P.size === 1) {
        if (moved < (e.pointerType === 'mouse' ? 4 : 9)) return;
        if (e.shiftKey || e.buttons === 4 || e.buttons === 2) this.#pan(dx, dy, scale);
        else { this.to.yaw -= dx * 0.0075; this.to.pitch = clamp(this.to.pitch + dy * 0.004, -0.7, 0.9); this.cam.yaw = this.to.yaw; this.cam.pitch = this.to.pitch; }
      } else if (P.size === 2) {
        const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        if (pinch) { this.to.dist = clamp(this.to.dist * (pinch / d), 0.55, 7.5); this.cam.dist = this.to.dist; this.#pan(m[0] - mid[0], m[1] - mid[1], scale); }
        pinch = d; mid = m;
      }
      this.poke();
    });
    const up = (e) => {
      const p = P.get(e.pointerId); P.delete(e.pointerId); pinch = 0; mid = null; this.drag = P.size > 0; this.poke();
      if (p && e.type === 'pointerup' && moved < (e.pointerType === 'mouse' ? 7 : 14) && e.timeStamp - downAt < 1200) this.on.pick?.(this.pick(...p, e.pointerType !== 'mouse'), p);
      if (moved >= 7) this.#marks();
    };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('pointerleave', () => { clearTimeout(this.ht); this.on.hover?.(null); });
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    c.addEventListener('wheel', (e) => {
      e.preventDefault();
      const k = Math.exp(clamp(e.deltaY, -80, 80) * 0.0022), old = this.to.dist; this.to.dist = clamp(old * k, 0.55, 7.5);
      const [, py] = at(e), wy = this.worldY(py); this.to.y = clamp(this.to.y + (wy - this.to.y) * (1 - this.to.dist / old), 0, 1.7); this.poke();
    }, { passive: false });
    c.addEventListener('keydown', (e) => {
      const m = { ArrowLeft: ['yaw', -0.25], ArrowRight: ['yaw', 0.25], ArrowUp: ['y', 0.12], ArrowDown: ['y', -0.12] }[e.key];
      if (m) { this.to[m[0]] += m[1]; if (m[0] === 'y') this.to.y = clamp(this.to.y, 0, 1.7); } else if (e.key === '+' || e.key === '=') this.zoom(0.85); else if (e.key === '-') this.zoom(1.18); else return;
      e.preventDefault(); this.poke();
    });
  }
  #pan(dx, dy, s) { this.to.y = clamp(this.to.y + dy * s, 0, 1.7); const cx = Math.cos(this.cam.yaw), sx = Math.sin(this.cam.yaw); this.to.x = clamp(this.to.x - dx * s * cx, -0.5, 0.5); this.to.z = clamp(this.to.z + dx * s * sx, -0.4, 0.4); this.cam.x = this.to.x; this.cam.y = this.to.y; this.cam.z = this.to.z; }
}

// Texture seams split vertices; give both halves the same normal so no line shows.
function smoothSeams(geo, pos, idx) {
  const map = new Map(), rep = new Uint32Array(pos.length / 3);
  for (let i = 0; i < rep.length; i++) { const k = `${pos[3 * i].toFixed(5)},${pos[3 * i + 1].toFixed(5)},${pos[3 * i + 2].toFixed(5)}`; const r = map.get(k); if (r === undefined) { map.set(k, i); rep[i] = i; } else rep[i] = r; }
  const n = new Float32Array(pos.length);
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3], ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const v of [a, b, c]) { const r = rep[v / 3] * 3; n[r] += x; n[r + 1] += y; n[r + 2] += z; }
  }
  for (let i = 0; i < rep.length; i++) { const r = rep[i] * 3, l = Math.hypot(n[r], n[r + 1], n[r + 2]) || 1; if (rep[i] === i) { n[r] /= l; n[r + 1] /= l; n[r + 2] /= l; } else { n[3 * i] = n[r]; n[3 * i + 1] = n[r + 1]; n[3 * i + 2] = n[r + 2]; } }
  geo.setAttribute('normal', new T.BufferAttribute(n, 3));
}

// Where on the skin each pain area lives, how to frame it, and which slice to open.
export const SPOTS = {
  head: { at: [[0, 1.66, 0.04], [0, 1.62, -0.08], [0.07, 1.62, 0], [-0.07, 1.62, 0]], win: [1.44, 1.73], y: 1.58, yaw: 0.5, fit: 0.42 },
  jaw: { at: [[0.045, 1.53, 0.05], [-0.045, 1.53, 0.05], [0, 1.51, 0.09]], win: [1.47, 1.66], y: 1.56, yaw: 1.05, fit: 0.34 },
  throat: { at: [[0, 1.455, 0.04]], win: [1.37, 1.56], y: 1.47, yaw: 0.35, fit: 0.36 },
  neck: { at: [[0, 1.47, -0.07], [0.05, 1.45, -0.04], [-0.05, 1.45, -0.04]], win: [1.34, 1.6], y: 1.46, yaw: 2.75, fit: 0.48 },
  shoulder: { at: [[0.17, 1.37, 0], [-0.17, 1.37, 0], [0.16, 1.37, -0.05], [-0.16, 1.37, -0.05]], win: [1.21, 1.46], y: 1.34, x: 0.12, yaw: 0.55, fit: 0.52 },
  chest: { at: [[0, 1.29, 0.1], [0.09, 1.28, 0.09], [-0.09, 1.28, 0.09]], win: [1.12, 1.42], y: 1.27, yaw: 0.15, fit: 0.58 },
  upperback: { at: [[0, 1.3, -0.12], [0.08, 1.29, -0.12], [-0.08, 1.29, -0.12]], win: [1.15, 1.43], y: 1.29, yaw: 3.0, fit: 0.56 },
  belly: { at: [[0, 1.07, 0.09], [0.07, 1.03, 0.08], [-0.07, 1.03, 0.08], [0, 0.96, 0.08]], win: [0.9, 1.22], y: 1.06, yaw: 0.1, fit: 0.56 },
  flank: { at: [[0.11, 1.1, -0.06], [-0.11, 1.1, -0.06], [0.14, 1.07, 0], [-0.14, 1.07, 0]], win: [0.96, 1.22], y: 1.09, yaw: 2.85, fit: 0.54 },
  lowerback: { at: [[0, 1.05, -0.1], [0.04, 1.0, -0.1], [-0.04, 1.0, -0.1]], win: [0.72, 1.18], y: 0.96, yaw: 2.95, fit: 0.62 },
  elbow: { at: [[0.23, 1.1, 0], [-0.23, 1.1, 0], [0.25, 1.03, 0], [-0.25, 1.03, 0]], win: [0.92, 1.2], y: 1.06, x: 0.23, yaw: 0.5, fit: 0.42 },
  wrist: { at: [[0.27, 0.85, 0.02], [-0.27, 0.85, 0.02], [0.29, 0.77, 0.03], [-0.29, 0.77, 0.03]], win: [0.7, 0.95], y: 0.84, x: 0.265, yaw: 0.1, fit: 0.28 },
  hip: { at: [[0.09, 0.9, -0.12], [-0.09, 0.9, -0.12], [0.16, 0.9, -0.02], [-0.16, 0.9, -0.02]], win: [0.74, 1.02], y: 0.89, x: 0.04, yaw: 2.6, fit: 0.5 },
  groin: { at: [[0.05, 0.86, 0.07], [-0.05, 0.86, 0.07]], win: [0.7, 1.0], y: 0.86, yaw: 0.2, fit: 0.5 },
  thigh: { at: [[0.1, 0.65, 0.07], [-0.1, 0.65, 0.07], [0.1, 0.62, -0.09], [-0.1, 0.62, -0.09]], win: [0.46, 0.86], y: 0.66, yaw: 2.7, fit: 0.62 },
  knee: { at: [[0.09, 0.44, 0.04], [-0.09, 0.44, 0.04], [0.09, 0.44, -0.07], [-0.09, 0.44, -0.07]], win: [0.34, 0.58], y: 0.45, x: 0.07, yaw: 0.2, fit: 0.38 },
  calf: { at: [[0.09, 0.28, -0.09], [-0.09, 0.28, -0.09], [0.08, 0.26, 0.02], [-0.08, 0.26, 0.02]], win: [0.03, 0.46], y: 0.25, yaw: 2.6, fit: 0.56 },
  foot: { at: [[0.09, 0.04, 0.03], [-0.09, 0.04, 0.03], [0.08, 0.05, -0.06], [-0.08, 0.05, -0.06]], win: [-0.05, 0.16], y: 0.05, x: 0.07, yaw: 0.9, pitch: 0.12, fit: 0.36 },
};
export function spotAt(p) {
  let best = null, bd = 1e9;
  for (const [id, s] of Object.entries(SPOTS)) for (const a of s.at) { const d = (a[0] - p.x) ** 2 + (a[1] - p.y) ** 2 + 0.8 * (a[2] - p.z) ** 2; if (d < bd) { bd = d; best = id; } }
  return best;
}
// Vertical regions for the scan ruler.
export const LEVELS = [
  [1.62, ['Head', '头']], [1.47, ['Neck', '颈']], [1.3, ['Chest', '胸']], [1.06, ['Belly', '腹']], [0.88, ['Hips', '髋']], [0.65, ['Thighs', '大腿']], [0.44, ['Knees', '膝']], [0.26, ['Calves', '小腿']], [0.05, ['Feet', '足']],
];
