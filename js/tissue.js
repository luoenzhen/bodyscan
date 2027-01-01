// Real-looking tissue: every surface is shaded from its own structure, no photo textures except the skin map.
import * as T from '../vendor/three-lite.js';

const NOISE = /* glsl */`
varying vec3 vP; varying vec3 vX; varying vec2 vA;
uniform float uMix; uniform vec3 uTo; uniform vec3 uCol2; uniform vec4 uO; uniform vec4 uQ; uniform float uLift;
float h31(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fb(vec3 p){ return vn(p)*.54 + vn(p*2.13+3.1)*.29 + vn(p*4.41+7.7)*.17; }
vec2 cell(vec3 p){ vec3 i = floor(p), f = fract(p); float a = 9., b = 9.;
  for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){ vec3 g = vec3(x,y,z), c = i+g; vec3 r = g + vec3(h31(c),h31(c+17.3),h31(c+41.7))*.86 - f; float d = dot(r,r); if(d<a){b=a;a=d;}else if(d<b)b=d; } return sqrt(vec2(a,b)); }
float fade(float w, float f){ return 1. - smoothstep(.28, .95, w * f); }
float sH, sR, sC, sAO; vec3 sN;
float capd(vec2 p, vec2 a, vec2 b){ vec2 pa=p-a, ba=b-a; return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.)); }
// The opening in the skin: chest and belly, neck, and a strip down each limb. Mirrored left to right.
uniform vec4 uOc[4]; uniform vec2 uOw;
float opening(vec3 p){ vec2 q = vec2(abs(p.x), p.y); float wv = .0035*sin(p.y*46.) + .0025*sin(p.y*91.+1.);
  vec2 c = q - vec2(0.,1.155); float hw = mix(uOw.x,uOw.y, smoothstep(1.02,1.24,p.y)) - .055*smoothstep(1.30,1.40,p.y) - .035*smoothstep(1.0,.90,p.y); float d = max(q.x-hw, abs(c.y)-.225);
  d = min(d, max(q.x-.024, abs(p.y-1.42)-.045));
  d = min(d, min(capd(q,uOc[0].xy,uOc[0].zw)-.0125, capd(q,uOc[1].xy,uOc[1].zw)-.0125));
  d = min(d, min(capd(q,uOc[2].xy,uOc[2].zw)-.016, capd(q,uOc[3].xy,uOc[3].zw)-.0125));
  return d + wv*.55; }`;
const BUMP = /* glsl */`
{ vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); float lim = .55 * length(px); float hx = clamp(dFdx(sH), -lim, lim), hy = clamp(dFdy(sH), -lim, lim);
  vec3 r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1); vec3 g = sign(det) * (hx * r1 + hy * r2);
  sN = normal; normal = normalize(abs(det) * normal - g); }`;

const SURF = {
  muscle: /* glsl */`
    float w = length(fwidth(vX)), al = vn(vP*70.), lo = fb(vP*26.);
    float f1 = vn(vX*430.)-.5, f2 = vn(vX*1150.+5.)-.5, f3 = vn(vX*2700.+9.)-.5;
    float fib = f1*1.05*fade(w,430.) + f2*.85*fade(w,1150.) + f3*.55*fade(w,2700.);
    float t = smoothstep(.30,.72, vA.x + fib*.42);
    vec3 c = diffuseColor.rgb * (.86 + lo*.3) * (1. + fib*.95);
    c = mix(c, vec3(.86,.60,.48), smoothstep(.10,.60, fib + al*.30) * .50);
    vec3 td = vec3(.80,.72,.585) * (1. + fib*.30) * (.92 + lo*.14);
    diffuseColor.rgb = mix(c, td, t);
    sH = fib * mix(.00060,.00026,t); sR = mix(.52,.40,t) + f2*.18; sC = mix(.27,.22,t);`,
  bone: /* glsl */`
    float w = length(fwidth(vP)), n = fb(vP*42.), m = fb(vP*240.)-.5, p = vn(vP*1500.);
    vec3 c = diffuseColor.rgb; float cart = uO.x;
    c = mix(c, c*vec3(.80,.68,.50), smoothstep(.38,.78,n)*.62*(1.-cart));
    c *= 1. + m*.34*fade(w,240.)*(1.-cart*.7);
    c *= 1. - smoothstep(.70,.92,p)*.34*fade(w,1500.)*(1.-cart);
    c *= mix(vec3(.60,.42,.27), vec3(1.), smoothstep(.12,.82,vA.y));
    diffuseColor.rgb = c; sH = (m*.00075*fade(w,240.) - smoothstep(.70,.92,p)*.00022*fade(w,1500.))*(1.-cart*.6); sR = mix(.56 + m*.2, .26, cart); sC = mix(.10,.75,cart);`,
  organ: /* glsl */`
    float w = length(fwidth(vP)), n = fb(vP*uO.w), m = fb(vP*uO.w*4.7)-.5;
    vec3 c = mix(diffuseColor.rgb, uCol2, smoothstep(.34,.72,n)*uQ.x); c *= 1. + m*.30;
    if (uO.x > 0.) { vec2 k = cell(vP*uO.x + n*.6); float e = smoothstep(.02,.20,k.y-k.x), fa = fade(w,uO.x); c *= mix(1.-uO.y*fa, 1., e); sH = e*uQ.z*fa; }
    if (uO.z > 0.) { vec3 q = vP*uQ.w + 1.3*vec3(vn(vP*60.),vn(vP*60.+9.),vn(vP*60.+19.)); float r = 1.-abs(2.*vn(q)-1.), r2 = 1.-abs(2.*vn(q*2.7+4.)-1.); float v = smoothstep(.90,.985,r)*fade(w,uQ.w*3.) + .6*smoothstep(.93,.99,r2)*fade(w,uQ.w*7.); c = mix(c, vec3(.36,.035,.035), clamp(v,0.,1.)*uO.z); sH += v*.00018; }
    c *= mix(vec3(.50,.24,.20), vec3(1.), smoothstep(.05,.80,vA.y));
    diffuseColor.rgb = c; sH += m*uQ.y; sR = .34 + n*.12; sC = .85;`,
  // vX: distance from the heart or brain stem, radius, a random phase per vessel. uO.x: 0 artery, 1 vein, 2 nerve.
  tube: /* glsl */`
    float n = fb(vP*vec3(160.,60.,160.))-.5; vec3 c = diffuseColor.rgb * (1. + n*.30); float go = 0.;
    if (uO.x < .5) { float w = fract(vX.x*1.05 - uTime*.92); go = smoothstep(0.,.05,w)*exp(-w*5.5); c *= .82 + go*.75; sE = vec3(1.,.13,.07)*go*.55; }
    else if (uO.x < 1.5) { float w = .5+.5*sin((vX.x*3.2 + uTime*.55 + vX.z)*6.283); go = w*w*w; c *= .86 + go*.35; sE = vec3(.10,.32,.95)*go*.10; }
    else { float w = fract(vX.x*1.9 + vX.z*3. - uTime*1.15); go = exp(-w*17.) * step(.02,uTime); c *= .86 + go*.6; sE = vec3(1.,.80,.30)*go*1.1; }
    float thin = mix(.34,1.,smoothstep(.15,.95,vThin)) * (uO.y > .5 ? .62 : 1.); diffuseColor.rgb = c*thin; sE *= thin; sH = n*.00012; sR = .34; sC = .7;`,
  skin: /* glsl */`
    vec4 tx = texture2D(tSkin, vec2(vX.x, vX.y)); vec2 fu = vec2((vP.x+.09)/.18, (vP.y-1.48)/.22);
    vec4 ft = texture2D(tFace, clamp(fu, 0., 1.)); float fw = smoothstep(.30,.62, vF) * smoothstep(0.,.05,fu.x) * smoothstep(1.,.95,fu.x) * smoothstep(0.,.05,fu.y) * smoothstep(1.,.95,fu.y) * smoothstep(.02,.04,vP.z + uMouth.w); tx = mix(tx, ft, fw);
    float mk = tx.a, w = length(fwidth(vP)); sD = 0.;
    float cloth = 1.-smoothstep(.66,.72,mk), hair = (1.-cloth)*(1.-smoothstep(.80,.97,mk)), nail = smoothstep(.90,.915,mk)*(1.-smoothstep(.935,.95,mk));
    float p1 = vn(vP*1250.), p2 = vn(vP*2600.+3.), p3 = fb(vP*330.)-.5; float a1 = fade(w,1250.), a2 = fade(w,2600.);
    vec3 c = tx.rgb; c = mix(c, c*uTone, (1.-cloth)*(1.-hair)); c *= 1. + (p1-.5)*.10*a1*(1.-cloth);
    float knit = (sin(vP.y*5200.)*.5 + (p2-.5))*fade(w,2600.);
    if (!gl_FrontFacing) { float d = min(abs(vP.y-uBand.x), abs(vP.y-uBand.y)); vec2 k = cell(vP*170.); vec3 fat = mix(vec3(.80,.52,.20), vec3(.93,.72,.38), smoothstep(.05,.3,k.y-k.x)); c = mix(vec3(.30,.05,.035), fat, exp(-d*95.)); c *= .25 + .75*exp(-d*11.); cloth = 0.; hair = 0.; }
    if (uOpen > .5) { float od = opening(vP); bool fr = vF > -.15 && vP.z > -.045; if (od < 0. && fr) discard; if (fr && gl_FrontFacing) { float lip = smoothstep(.0052,.0036,od), rl = smoothstep(.0026,.0012,od); c = mix(c, vec3(.95,.72,.36)*(.8+.4*p2), lip); c = mix(c, vec3(.62,.07,.05), rl); } }
    float wk = vW * uWork * smoothstep(.25,.75, vW + (vn(vP*140.)-.5)*.5); if (wk > .01) { float fb1 = vn(vec3(vP.x*520.,vP.y*70.,vP.z*520.))-.5; float fb2 = vn(vec3(vP.x*190.,vP.y*26.,vP.z*190.))-.5; c = mix(c, vec3(.60,.035,.022)*(1.+fb1*1.1+fb2*.6), clamp(wk*1.05,0.,.95)); }
    if (uDoll > .5) { float g1 = fb(vP*34.)-.5; c = vec3(.50,.262,.075) * (1. + g1*.16 + p3*.06) * mix(1.,.80,cloth); sD = 1.; }
    if (uClay > .5 && sD < .5) { sKeep = gl_FrontFacing ? 0. : 1.; if (uOpen > .5) { float od2 = opening(vP); if (vF > -.15 && vP.z > -.045) sKeep = max(sKeep, smoothstep(.0056,.0040,od2)); } sKeep = max(sKeep, clamp(wk*1.05,0.,.95)); sCloth = cloth; c = sKeep < .01 ? vec3(1.) : wk > .01 ? vec3(.62,.040,.024) * (.85 + .5*vn(vec3(vP.x*190.,vP.y*26.,vP.z*190.))) : c; nail = 0.; hair = 0.; }
    diffuseColor.rgb = c; if (uClay < .5 || sD > .5) c *= mix(vec3(1.), vec3(1.05,.955,.93), smoothstep(.35,.75,fb(vP*9.+4.))*(1.-cloth)); diffuseColor.rgb = c; sS = (1.-cloth)*(1.-hair*.9)*(gl_FrontFacing ? 1. : 0.)*(1.-sD); if (sD > .5) { hair = 0.; nail = 0.; }
    sH = mix(-(smoothstep(.45,.95,p1)*.000075*a1 + p2*.00004*a2) + p3*.00012*fade(w,330.), knit*.00022, cloth) * (1.-nail) + hair*(p2*.00035*a2 + p1*.0003*a1);
    if (hair > .02) { vec3 cr = vP - vec3(.006,1.706,-.035); float an = atan(cr.x, cr.z), rr = length(cr); float st = vn(vec3(an*150., rr*170., 2.))*.55 + vn(vec3(an*340., rr*300., 6.))*.45; float fa = fade(w*.9, 900.); diffuseColor.rgb *= mix(1., mix(.62 + st*.85, 1., 1.-fa), hair); sH += hair*st*.00075*fa; }
    sR = mix(mix(.52 + p3*.24, .78, hair), .93, cloth); sR = mix(sR, .28, nail); sC = nail*.5; if (uClay > .5) sH *= mix(.08, 1., sKeep); if (sD > .5) { sH = p3*.00005; sR = .40 + p3*.12; sC = .42; }`,
  // Sculpted eyes: the same material as the face, with a shallow iris.
  eye: /* glsl */`
    vec3 q = vP - (vP.x > 0. ? uEye[0] : uEye[1]); vec3 u = normalize(q); vec3 fw = normalize(vec3(vP.x > 0. ? -.085 : .085,-.035,1.)); float r = acos(clamp(dot(u,fw),-1.,1.));
    float e = smoothstep(.50,.42,r); // a blank, sculpted eye with only a hint of an iris
    vec3 c = mix(vec3(.80,.50,.36)*uTone, vec3(.60,.37,.14), step(.5,uDoll)); c *= 1.-e*.10; if (uClay > .5 && uDoll < .5) c = vec3((1.-e*.5) * (1.-smoothstep(.20,.15,r)*.35)); c *= mix(.45,1.,smoothstep(.0070,.0010,q.y));
    diffuseColor.rgb = c; sH = 0.; sR = .42; sC = .45; vA2 = 1.;`,
};
// cells per metre, cell darkness, vessels, mottling scale | mottling amount, fine bump, cell bump, vessel scale
const ORG = {
  uterus: ['#c4626a', [0, 0, .5, 46], [.4, .0004, 0, 130], '#a24a56'], breasts: ['#e2b27e', [260, .22, .1, 60], [.45, .0004, .0004, 160], '#d08a78'], prostate: ['#b8735c', [420, .16, .15, 70], [.4, .0003, .0003, 180], '#945244'], testes: ['#d9b9a4', [0, 0, .4, 60], [.35, .0003, 0, 160], '#b98a7a'],
  heart: ['#b02c22', [0, 0, .5, 38], [.5, .0006, 0, 85], '#d9a24a'], lungs: ['#dd8d8a', [92, .34, .10, 30], [.45, .0004, .0005, 110], '#a8686c'], liver: ['#8a3626', [620, .16, 0, 34], [.4, .0002, .0001, 60], '#4c1a14'],
  stomach: ['#d9806a', [0, 0, .62, 30], [.45, .0005, 0, 95], '#b25e50'], brain: ['#cfa094', [0, 0, .55, 70], [.35, .0003, 0, 150], '#b77f76'], kidneys: ['#98301f', [0, 0, .25, 45], [.45, .0002, 0, 110], '#5c1c16'], spleen: ['#5e2230', [0, 0, 0, 50], [.5, .0002, 0, 60], '#43141f'],
  pancreas: ['#e0ac4e', [230, .34, .3, 50], [.4, .0004, .0008, 160], '#c07e4c'], smallbowel: ['#e08a7c', [0, 0, .75, 36], [.4, .0004, 0, 130], '#b8655a'], largebowel: ['#c96a55', [0, 0, .6, 32], [.45, .0005, 0, 110], '#96503f'], gallbladder: ['#4f9a3a', [0, 0, .3, 60], [.5, .0002, 0, 160], '#2f5528'],
  lymph: ['#8ea05e', [0, 0, 0, 80], [.4, .0002, 0, 60], '#6c7f42'], teeth: ['#ece3cc', [0, 0, 0, 90], [.35, 0, 0, 60], '#d8c69a'], bladder: ['#cfa583', [0, 0, .55, 40], [.4, .0004, 0, 130], '#b67f66'], thyroid: ['#9c3f30', [420, .3, .3, 70], [.4, .0003, .0005, 200], '#7c2a22'], adrenals: ['#cf9238', [380, .28, .2, 80], [.4, .0003, .0005, 200], '#a9682a'],
  diaphragm: ['#97352b', [0, 0, 0, 40], [.3, .0003, 0, 60], '#7a251e'], oesophagus: ['#b4685a', [0, 0, .4, 60], [.4, .0004, 0, 150], '#94483d'], appendix: ['#b8604e', [0, 0, .5, 60], [.4, .0004, 0, 200], '#94483d'], tonsils: ['#b9574e', [500, .25, .3, 60], [.4, .0005, .0005, 180], '#9a3b36'], eyes: ['#efe9e0', [0, 0, .5, 60], [.1, 0, 0, 260], '#d9b8ae'],
};

// The blue figure: one matte material, a dark-to-light blue ramp driven by the key light, and a white-blue outline from the lights behind.
const CLAY = /* glsl */`
vec3 clayRamp(float v){ vec3 a = vec3(.0030,.0070,.052), b = vec3(.0085,.050,.180), c = vec3(.046,.208,.455), d = vec3(.180,.402,.655), e = vec3(.40,.62,.82);
  return v < .22 ? mix(a,b,v/.22) : v < .5 ? mix(b,c,(v-.22)/.28) : v < .8 ? mix(c,d,(v-.5)/.3) : mix(d,e,clamp((v-.8)/.3,0.,1.)); }`;
export const TONES = [[1.04, 1.03, 1.02], [.86, .755, .675], [.60, .46, .365], [.36, .25, .195]];
const shared = { uTime: { value: 0 }, uPx: { value: 0.0006 }, uDoll: { value: 0 }, uClay: { value: 1 }, uLight: { value: 0 }, uWork: { value: 1 }, uOpen: { value: 0 }, uTone: { value: new T.Vector3(.86, .755, .675) }, uBand: { value: new T.Vector2(0, 0) }, tSkin: { value: null }, tFace: { value: null }, uOc: { value: [0, 1, 2, 3].map(() => new T.Vector4()) }, uOw: { value: new T.Vector2() }, uMouth: { value: new T.Vector4() }, uEye: { value: [new T.Vector3(0.03263, 1.59771, 0.06810), new T.Vector3(-0.03263, 1.59771, 0.06810)] } };
// What differs between the two bodies in the shading: eyes, the line of the mouth, and where the opened body is cut.
const SEX = {
  m: { eye: shared.uEye.value.map((v) => v.clone()), mouth: [1.5329, 0.078, 0, 0], w: [0.098, 0.128], c: [[0.1614, 1.3098, 0.2050, 1.1154], [0.2130, 1.0914, 0.2620, 0.8630], [0.0589, 0.6444, 0.0655, 0.5099], [0.0735, 0.3449, 0.0685, 0.1360]] },
  f: { eye: [1, -1].map((s) => new T.Vector3(s * 0.03102, 1.59712, 0.03855)), mouth: [1.5345, 0.045, 0.1, 0.03], w: [0.094, 0.158], c: [[0.1557, 1.2951, 0.1861, 1.1040], [0.1877, 1.0895, 0.2449, 0.8797], [0.0600, 0.6300, 0.0560, 0.5000], [0.0560, 0.3526, 0.0480, 0.1515]] },
};
export let sex = 'm';
export function setSex(v) {
  sex = v === 'f' ? 'f' : 'm'; const k = SEX[sex]; shared.uEye.value.forEach((e, i) => e.copy(k.eye[i])); shared.uMouth.value.fromArray(k.mouth); shared.uOw.value.fromArray(k.w); shared.uOc.value.forEach((e, i) => e.fromArray(k.c[i]));
}
setSex('m');
export const setLight = (on) => { shared.uLight.value = on ? 1 : 0; };
export const setOpen = (on) => { shared.uOpen.value = on ? 1 : 0; };
export const setClock = (t) => { shared.uTime.value = t; };
export const setPx = (v) => { shared.uPx.value = v; };
export const setDoll = (on) => { shared.uDoll.value = on ? 1 : 0; };
// 4 is the blue figure; 0 to 3 are natural skin.
export const BLUE = 4;
export const setTone = (i) => { shared.uClay.value = i === BLUE ? 1 : 0; shared.uTone.value.fromArray(TONES[i] || TONES[1]); };
export const setBandUniform = (lo, hi) => shared.uBand.value.set(hi, lo);
const image = async (name, aniso) => {
  const blob = await (await fetch(new URL(`../textures/${name}.webp`, import.meta.url))).blob();
  let img; try { img = await createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch { img = null; }
  const t = new T.Texture(img || await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(blob); }));
  t.flipY = !img; t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = aniso; t.needsUpdate = true; return t;
};
const maps = {};
export async function loadSkin(aniso) { const k = sex, e = k === 'f' ? '-f' : '', m = await (maps[k] ??= Promise.all([image('skin' + e, aniso), image('face' + e, aniso)]).catch((x) => { delete maps[k]; throw x; })); if (k === sex) [shared.tSkin.value, shared.tFace.value] = m; }
export const colorOf = (layer, g) => (layer === 'organ' ? ORG[g]?.[0] || '#c77766' : layer === 'vessel' ? (/vein/.test(g) ? '#2f74d8' : '#dc2a1e') : { muscle: '#b04434', bone: '#e0cda4', nerve: '#e8a823', skin: '#ffffff' }[layer]);

export function tissue(layer, g, clip) {
  const kind = layer === 'skin' ? (g === 'eyeball' ? 'eye' : 'skin') : layer === 'muscle' || g === 'diaphragm' ? 'muscle' : layer === 'bone' ? 'bone' : layer === 'organ' ? 'organ' : 'tube';
  const o = ORG[g] || ORG.stomach;
  const m = new T.MeshPhysicalMaterial({ vertexColors: true, metalness: 0, roughness: .5, clearcoat: kind === 'skin' ? 0.001 : .5, clearcoatRoughness: kind === 'eye' ? .04 : kind === 'bone' ? .45 : .24, side: T.DoubleSide, envMapIntensity: 1 });
  m.clippingPlanes = clip.planes; m.clipIntersection = clip.outer; m.clipShadows = true;
  const u = { uMix: { value: 0 }, uTo: { value: new T.Color() }, uCol2: { value: new T.Color(o[3]) }, uO: { value: new T.Vector4(...(kind === 'tube' ? [/vein/.test(g) ? 1 : layer === 'nerve' ? 2 : 0, /^fine/.test(g) ? 1 : 0, 0, 0] : kind === 'bone' ? [g === 'joints' || g === 'discs' ? 1 : 0, 0, 0, 0] : o[1])) }, uQ: { value: new T.Vector4(...o[2]) }, uLift: { value: 0 }, ...shared };
  m.userData.u = u; m.userData.kind = kind;
  const extra = kind === 'skin' ? 'uniform sampler2D tSkin; uniform sampler2D tFace; varying float vF; varying float vW; uniform float uOpen; uniform float uWork; uniform float uDoll; uniform float uClay; uniform float uLight; float sD; uniform vec3 uTone; uniform vec2 uBand; uniform vec4 uMouth; float sS; float sKeep = 0.; float sCloth = 0.;' : kind === 'eye' ? 'uniform vec3 uEye[2]; uniform float uDoll; uniform float uClay; uniform float uLight; uniform vec3 uTone; float vA2; float sKeep = 0.; float sCloth = 0.;' : kind === 'tube' ? 'uniform float uTime; varying float vThin; vec3 sE;' : '';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 aX; attribute vec2 aA; varying vec3 vP; varying vec3 vX; varying vec2 vA;${kind === 'skin' ? ' varying float vF; varying float vW; attribute float aW;' : kind === 'tube' ? ' varying float vThin; uniform float uPx; uniform vec4 uO;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvP = position; vX = aX; vA = aA;${kind === 'skin' ? ' vF = normal.z; vW = aW;' : kind === 'tube' ? ' { float need = uPx * length(cameraPosition - (modelMatrix*vec4(position,1.))  .xyz) * (uO.y > .5 ? .40 : .60), rr = max(aX.y, need); transformed += normal*(rr-aX.y); vThin = aX.y/rr; }' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE + extra + (kind === 'skin' || kind === 'eye' ? CLAY : ''))
      .replace('#include <color_fragment>', `#include <color_fragment>\nsH = 0.; sR = .5; sC = .5; { ${SURF[kind]} }\n sAO = ${kind === 'eye' ? '.8' : 'vA.y'}; ${kind === 'skin' ? 'if (vP.z > uMouth.y && abs(vP.x) < .027) sAO *= 1. - .85*exp(-pow((vP.y - uMouth.x - uMouth.z*abs(vP.x))/.0011, 2.)) * smoothstep(.027,.022,abs(vP.x));' : ''} diffuseColor.rgb = mix(diffuseColor.rgb, uTo * (.82 + .3*sH*1500.), uMix);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(mix(sR, .62, uMix*.7), .08, 1.);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + BUMP)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat = clamp(sC*(1.-uMix*.6), 0., 1.);')
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>\n float oc = pow(clamp(sAO,0.,1.), 1.25); reflectedLight.indirectDiffuse *= oc; reflectedLight.directDiffuse *= mix(.55, 1., oc); reflectedLight.indirectSpecular *= oc${kind === 'eye' ? '*.12' : ''}; reflectedLight.directSpecular *= mix(.25,1.,oc); clearcoatSpecularIndirect *= oc${kind === 'eye' ? '*.10' : ''}; clearcoatSpecularDirect *= mix(.3,1.,oc);`)
      .replace('#include <opaque_fragment>', `${kind === 'skin' ? `
        #if NUM_DIR_LIGHTS > 0
        { float nl = dot(sN, directionalLights[0].direction), wr = clamp((nl+.42)/1.42,0.,1.), sc = max(0., wr*wr - max(nl,0.)*.72); vec3 vd = normalize(vViewPosition); float rimS = pow(1.-abs(dot(sN,vd)),3.);
          outgoingLight += diffuseColor.rgb * directionalLights[0].color * vec3(.42,.13,.065) * sc * sS * oc * .85; outgoingLight += diffuseColor.rgb*vec3(.55,.22,.14)*rimS*.22*sS*oc; float glow = smoothstep(.45,1.,1.-abs(dot(sN,vd))) * smoothstep(.70,.95,sAO) * smoothstep(-.75,.05,sN.y); outgoingLight += mix(diffuseColor.rgb, vec3(1.), .35) * vec3(1.05,1.,.96) * glow*glow * .75 * oc * (1.-uLight*.85); }
        #endif` : ''}
        ${kind === 'tube' ? 'outgoingLight += sE * (1.-uMix);' : ''}
        outgoingLight += diffuseColor.rgb * uLift;\n#include <opaque_fragment>${kind === 'skin' || kind === 'eye' ? `
        bool clay = uClay > .5 && uDoll < .5; vec3 clayC = vec3(0.);
        if (clay) { vec3 vd = normalize(vViewPosition); float nv = abs(dot(sN,vd)), oc = pow(clamp(sAO,0.,1.),1.1); float key = reflectedLight.directDiffuse.g / max(diffuseColor.g,.02);
          float v = key*.74 + (.06 + .10*sN.y + .05*sN.z)*oc; clayC = clayRamp(v);
          float sp = pow(max(dot(sN, normalize(normalize(vec3(.35,.55,.75)) + vd)),0.), 26.); clayC += vec3(.30,.42,.50)*sp*.10*smoothstep(.1,.6,key);
          float edge = ${kind === 'eye' ? '0.' : 'smoothstep(.46,.93,1.-nv) * smoothstep(.62,.92,sAO) * smoothstep(-.85,-.25,sN.y)'}; clayC = mix(clayC, uLight > .5 ? clayRamp(v*.62) : vec3(.66,.86,1.), edge*(uLight > .5 ? .70 : .95)); // white outline on the dark stage, a deeper blue one on the light stage
          clayC = mix(clayC, clayC*.72, sCloth*.0); }` : ''}`)
      .replace('#include <tonemapping_fragment>', kind === 'skin' || kind === 'eye' ? `#include <tonemapping_fragment>\n if (uClay > .5 && uDoll < .5) gl_FragColor.rgb = mix(mix(clayC, gl_FragColor.rgb, sKeep), uTo, uMix*.9);` : '#include <tonemapping_fragment>');
  };
  m.customProgramCacheKey = () => 'tissue-' + kind;
  return m;
}
// A body of light: only the outline shows, so what is inside stays clear.
export function glass(color, strength, power = 2.4) {
  const m = new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: 2, side: T.FrontSide, toneMapped: false }); m.opacity = strength;
  m.onBeforeCompile = (s) => {
    s.uniforms.uLight = shared.uLight;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aA; varying vec3 gN; varying vec3 gV; varying float gY;').replace('#include <begin_vertex>', '#include <begin_vertex>\ngN = normalMatrix * normal; gV = -(modelViewMatrix * vec4(position, 1.)).xyz; gY = aA.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 gN; varying vec3 gV; varying float gY; uniform float uLight;').replace('#include <opaque_fragment>', `float gr = pow(1. - abs(dot(normalize(gN), normalize(gV))), ${power.toFixed(2)}); gl_FragColor = vec4(outgoingLight * (gr * smoothstep(.45, .95, gY) + .015), opacity); if (uLight > .5) gl_FragColor = vec4(outgoingLight * vec3(.10,.22,.42), clamp(gr * smoothstep(.45,.95,gY) * opacity * 1.1 + .02, 0., 1.));`);
  };
  m.customProgramCacheKey = () => 'glass' + power; return m;
}
// A soft-box studio, rendered once into the reflection map.
export function studio(renderer) {
  const s = new T.Scene(), add = (w, h, x, y, z, c, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.MeshBasicMaterial({ color: '#3a4442', side: T.BackSide })));
  add(5, 7, -7, 3.5, 6, '#fff4e6', 7.5); add(3, 7, 8, 2, 3, '#e6f2ff', 3.2); add(9, 4, 0, 9, 0, '#ffffff', 4.2); add(2.2, 8, -5, 2, -8, '#eaf6ff', 6); add(2.2, 8, 6, 2, -8, '#fff1e0', 4.5); add(24, 24, 0, -8, 0, '#5d6a64', .8);
  const g = new T.PMREMGenerator(renderer), rt = g.fromScene(s, .035); g.dispose(); return rt.texture;
}

const cd = (x, y, a, b) => { const px = x - a[0], py = y - a[1], bx = b[0] - a[0], by = b[1] - a[1], k = Math.min(1, Math.max(0, (px * bx + py * by) / (bx * bx + by * by))); return Math.hypot(px - bx * k, py - by * k); };
export const isOpen = (p, n) => {
  if (p.z < -0.045 || n < -0.15) return false; const x = Math.abs(p.x), y = p.y, k = SEX[sex], R = [0.013, 0.013, 0.016, 0.013];
  return (Math.abs(y - 1.155) < 0.22 && x < (k.w[0] + k.w[1]) / 2) || (Math.abs(y - 1.42) < 0.045 && x < 0.024) || k.c.some((c, i) => cd(x, y, [c[0], c[1]], [c[2], c[3]]) < R[i]);
};
