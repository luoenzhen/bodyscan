// Offline support. VERSION and FILES are written by tools/build-sw.mjs.
const VERSION = '85b4b22f';
const FILES = [["css/style.css","5845715580"],["fonts/OFL-Atkinson.txt","5b1a8a24d8"],["fonts/OFL-NotoSansSC.txt","1c05c68c34"],["fonts/atkinson.woff2","a6339abf92"],["fonts/head-sc.woff2","48ed8477c4"],["icons/apple-touch-icon.png","1232b515de"],["icons/icon-192.png","6a37d80e13"],["icons/icon-512.png","707a21aafd"],["icons/icon.svg","ea73b468a5"],["icons/maskable-192.png","0e4ec17dca"],["icons/maskable-512.png","4fa2f5255b"],["index.html","418a70acad"],["js/app.js","4a160ec3cd"],["js/body3d.js","21fdbe1893"],["js/bodyview.js","dd6cb80f85"],["js/core.js","b26736bcea"],["js/data/aid.js","baa9295311"],["js/data/gray-body.js","f3fbae0821"],["js/data/gray-muscles.js","07d9006d03"],["js/data/moves.js","bc75b1cdb7"],["js/data/moves3d.js","2d605e8eea"],["js/data/muscles.js","9b4be71a73"],["js/data/names.js","44af2192d8"],["js/data/organs.js","bf37881b82"],["js/data/pain.js","ad27a076e0"],["js/data/points.js","4ec9eaa03e"],["js/data/tcm.js","76af20fdf9"],["js/meridians.js","d4cb791926"],["js/moves-ui.js","4a76f28ba3"],["js/pages.js","2d38fdeba8"],["js/popup.js","b11f725e44"],["js/pose.js","80fbbae57d"],["js/tcm.js","033a536710"],["js/tissue.js","cc7a014441"],["js/trainer.js","1b571dc812"],["manifest.webmanifest","7e7fa03307"],["models/CREDITS.md","be2e187167"],["models/bone.bin","80efbb4777"],["models/meridians.json","75d4338c5c"],["models/muscle.bin","a5e225cec4"],["models/nerve.bin","eed023e302"],["models/organ.bin","7ab20cb81e"],["models/rig.bin","a26e955bdb"],["models/skin.bin","28bb209fb3"],["models/vessel.bin","a6b8a33ee4"],["moves/bicycle.webp","fa0a357ef6"],["moves/birddog.webp","aa0defddbe"],["moves/breathe.webp","454db65458"],["moves/bridge.webp","4b4826876f"],["moves/calfraise.webp","b2ad8714d1"],["moves/calfstretch.webp","1462b1b0dd"],["moves/carry.webp","a496e39a53"],["moves/catcow.webp","72699c62be"],["moves/childpose.webp","7e83724941"],["moves/chintuck.webp","e33db26fbd"],["moves/climber.webp","6cae9ebd27"],["moves/crunch.webp","42463bbac6"],["moves/curl.webp","27a58ef164"],["moves/deadbug.webp","66f21025be"],["moves/doorway.webp","12ca559335"],["moves/extrot.webp","babaf33983"],["moves/figure4.webp","2b5b2bbeec"],["moves/footroll.webp","58387ce452"],["moves/hamstretch.webp","8d0e2f75ab"],["moves/heeldrop.webp","b5abc53351"],["moves/heelwalk.webp","f7f7995f34"],["moves/hipflexor.webp","d6084670de"],["moves/innerthigh.webp","7f374939cf"],["moves/kneechest.webp","84f3b6527b"],["moves/kneeext.webp","09d4969b26"],["moves/kneesqueeze.webp","9ddf0585c3"],["moves/lateralraise.webp","0ef1b739fa"],["moves/legraise.webp","a94c7913a4"],["moves/lunge.webp","2872353a5d"],["moves/march.webp","845565b581"],["moves/neckiso.webp","adfe83512e"],["moves/neckside.webp","da0146e8bb"],["moves/onestand.webp","c61289f4d1"],["moves/pelvicsqueeze.webp","f08b52a90f"],["moves/pelvictilt.webp","d12ac9fb6e"],["moves/pendulum.webp","16d229cd3d"],["moves/plank.webp","db3e7f626f"],["moves/press.webp","7d407f4672"],["moves/pressup.webp","6d62d3243b"],["moves/pullup.webp","ea5ecd142d"],["moves/pushup.webp","27f04688a8"],["moves/quadstretch.webp","fcd0dc8f41"],["moves/rdl.webp","2b35a3c161"],["moves/reversefly.webp","e282b98777"],["moves/row.webp","7ee4061e43"],["moves/shrug.webp","116241acdc"],["moves/sidelegraise.webp","fac64d6143"],["moves/sideplank.webp","89c7c32233"],["moves/squat.webp","d79321607f"],["moves/stepup.webp","c3f3455427"],["moves/superman.webp","8e1f652873"],["moves/thoracicext.webp","1301418b93"],["moves/toeraise.webp","347403f299"],["moves/tricepsext.webp","81e369d0d4"],["moves/wallangel.webp","78a93d147d"],["moves/wallsit.webp","8f2938ed13"],["moves/wristlower.webp","87fa6ba724"],["moves/wriststretch.webp","1df2366aa8"],["textures/face.webp","e645538008"],["textures/skin.webp","56b8e79f05"],["vendor/meshopt_decoder.mjs","10b313edaa"],["vendor/three-lite.js","ed96efec36"]];
const CACHE = 'bodyscan-' + VERSION;

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Reuse files that have not changed from the previous version's cache.
    await Promise.all(FILES.map(async ([path, hash]) => {
      const key = new Request(new URL(path, registration.scope).href);
      const old = await caches.match(key.url + '?h=' + hash);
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
  e.respondWith(caches.open(CACHE).then((c) => c.match(new URL(path, registration.scope).href + '?h=' + HASH.get(path))).then((r) => r || fetch(e.request)));
});
