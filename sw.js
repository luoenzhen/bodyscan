// Offline support. VERSION and FILES are written by tools/build-sw.mjs.
const VERSION = '26f55e87';
const FILES = [["css/style.css","2f223edf1a"],["fonts/OFL-Atkinson.txt","5b1a8a24d8"],["fonts/OFL-NotoSansSC.txt","1c05c68c34"],["fonts/atkinson.woff2","9b2454c937"],["fonts/head-sc.woff2","1d02cc9a3f"],["icons/apple-touch-icon.png","1232b515de"],["icons/icon-192.png","6a37d80e13"],["icons/icon-512.png","707a21aafd"],["icons/icon.svg","ea73b468a5"],["icons/maskable-192.png","0e4ec17dca"],["icons/maskable-512.png","4fa2f5255b"],["index.html","418a70acad"],["js/app.js","4a160ec3cd"],["js/body3d.js","5c226fb583"],["js/bodyview.js","ca0ff652c7"],["js/core.js","ddc7e7280e"],["js/data/aid.js","baa9295311"],["js/data/gray-body.js","b35b2a27a0"],["js/data/gray-muscles.js","07d9006d03"],["js/data/moves.js","bc75b1cdb7"],["js/data/moves3d.js","2d605e8eea"],["js/data/muscles.js","9b4be71a73"],["js/data/names.js","6e400f1e4e"],["js/data/organs.js","174782df61"],["js/data/pain.js","ad27a076e0"],["js/data/points.js","2b6a1e33fe"],["js/data/tcm.js","76af20fdf9"],["js/meridians.js","083384159d"],["js/moves-ui.js","4c6bd5c765"],["js/pages.js","9afcbcedb7"],["js/popup.js","10111567c4"],["js/pose.js","80fbbae57d"],["js/tcm.js","fc9b91c381"],["js/tissue.js","96bc6c7453"],["js/trainer.js","2b6518f79b"],["manifest.webmanifest","7e7fa03307"],["models/CREDITS.md","6651ad0549"],["models/bone.bin","80efbb4777"],["models/f/bone.bin","7fc50cc159"],["models/f/meridians.json","771488042c"],["models/f/muscle.bin","e8bdffc743"],["models/f/nerve.bin","a2fe990c41"],["models/f/organ.bin","9426e47dd9"],["models/f/rig.bin","a8ea58d3bb"],["models/f/skin.bin","a3f321978e"],["models/f/vessel.bin","593758d6b0"],["models/meridians.json","0a7b6011d1"],["models/muscle.bin","bf18f05dcd"],["models/nerve.bin","4e3bd7c9fb"],["models/organ.bin","56be9211b3"],["models/rig.bin","b827a4f9d4"],["models/skin.bin","77b6d9c37f"],["models/vessel.bin","f612041634"],["moves/bicycle.webp","fa0a357ef6"],["moves/birddog.webp","aa0defddbe"],["moves/breathe.webp","454db65458"],["moves/bridge.webp","4b4826876f"],["moves/calfraise.webp","b2ad8714d1"],["moves/calfstretch.webp","1462b1b0dd"],["moves/carry.webp","a496e39a53"],["moves/catcow.webp","72699c62be"],["moves/childpose.webp","7e83724941"],["moves/chintuck.webp","e33db26fbd"],["moves/climber.webp","6cae9ebd27"],["moves/crunch.webp","42463bbac6"],["moves/curl.webp","27a58ef164"],["moves/deadbug.webp","66f21025be"],["moves/doorway.webp","12ca559335"],["moves/extrot.webp","babaf33983"],["moves/figure4.webp","2b5b2bbeec"],["moves/footroll.webp","58387ce452"],["moves/hamstretch.webp","8d0e2f75ab"],["moves/heeldrop.webp","b5abc53351"],["moves/heelwalk.webp","f7f7995f34"],["moves/hipflexor.webp","d6084670de"],["moves/innerthigh.webp","7f374939cf"],["moves/kneechest.webp","84f3b6527b"],["moves/kneeext.webp","09d4969b26"],["moves/kneesqueeze.webp","9ddf0585c3"],["moves/lateralraise.webp","0ef1b739fa"],["moves/legraise.webp","a94c7913a4"],["moves/lunge.webp","2872353a5d"],["moves/march.webp","845565b581"],["moves/neckiso.webp","adfe83512e"],["moves/neckside.webp","da0146e8bb"],["moves/onestand.webp","c61289f4d1"],["moves/pelvicsqueeze.webp","f08b52a90f"],["moves/pelvictilt.webp","d12ac9fb6e"],["moves/pendulum.webp","16d229cd3d"],["moves/plank.webp","db3e7f626f"],["moves/press.webp","7d407f4672"],["moves/pressup.webp","6d62d3243b"],["moves/pullup.webp","ea5ecd142d"],["moves/pushup.webp","27f04688a8"],["moves/quadstretch.webp","fcd0dc8f41"],["moves/rdl.webp","2b35a3c161"],["moves/reversefly.webp","e282b98777"],["moves/row.webp","7ee4061e43"],["moves/shrug.webp","116241acdc"],["moves/sidelegraise.webp","fac64d6143"],["moves/sideplank.webp","89c7c32233"],["moves/squat.webp","d79321607f"],["moves/stepup.webp","c3f3455427"],["moves/superman.webp","8e1f652873"],["moves/thoracicext.webp","1301418b93"],["moves/toeraise.webp","347403f299"],["moves/tricepsext.webp","81e369d0d4"],["moves/wallangel.webp","78a93d147d"],["moves/wallsit.webp","8f2938ed13"],["moves/wristlower.webp","87fa6ba724"],["moves/wriststretch.webp","1df2366aa8"],["textures/face-f.webp","feb9b83ec9"],["textures/face.webp","a5ceb08d4f"],["textures/skin-f.webp","f32995344e"],["textures/skin.webp","ac5a1c928d"],["vendor/meshopt_decoder.mjs","10b313edaa"],["vendor/three-lite.js","ed96efec36"]];
const CACHE = 'bodyscan-' + VERSION;
// The female body is stored the first time it is chosen, so that installing the app stays light.
const LATER = /^models\/f\/|-f\.webp$/;

const had = async (path) => { const at = new URL(path, registration.scope).href + '?h='; for (const n of await caches.keys()) if (n.startsWith('bodyscan-') && n !== CACHE) for (const r of await (await caches.open(n)).keys()) if (r.url.startsWith(at)) return true; return false; };
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Reuse files that have not changed from the previous version's cache.
    await Promise.all(FILES.map(async ([path, hash]) => {
      const key = new Request(new URL(path, registration.scope).href);
      const old = await caches.match(key.url + '?h=' + hash);
      if (!old && LATER.test(path) && !(await had(path))) return;
      const res = old || (await fetch(new Request(key, { cache: 'no-cache' })));
      if (!res.ok) throw new Error(path + ' ' + res.status);
      await cache.put(key.url + '?h=' + hash, res);
    }));
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('bodyscan-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('message', (e) => { if (e.data === 'skip') self.skipWaiting(); });
const HASH = new Map(FILES);
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const base = new URL(registration.scope).pathname;
  if (!url.pathname.startsWith(base)) return;
  let path = url.pathname.slice(base.length);
  if (e.request.mode === 'navigate' && (path === '' || !HASH.has(path))) path = 'index.html';
  if (!HASH.has(path)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), at = new URL(path, registration.scope).href + '?h=' + HASH.get(path), hit = await c.match(at); if (hit) return hit;
    const res = await fetch(e.request); if (res.ok && LATER.test(path)) e.waitUntil(c.put(at, res.clone())); return res;
  })());
});
