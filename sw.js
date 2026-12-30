// Offline support. VERSION and FILES are written by tools/build-sw.mjs.
const VERSION = '738cd0ce';
const FILES = [["css/style.css","9490956d3f"],["fonts/OFL-Atkinson.txt","5b1a8a24d8"],["fonts/OFL-NotoSansSC.txt","1c05c68c34"],["fonts/atkinson.woff2","f5f09e694e"],["fonts/head-sc.woff2","3cf2ac9ac6"],["icons/apple-touch-icon.png","1232b515de"],["icons/icon-192.png","6a37d80e13"],["icons/icon-512.png","707a21aafd"],["icons/icon.svg","ea73b468a5"],["icons/maskable-192.png","0e4ec17dca"],["icons/maskable-512.png","4fa2f5255b"],["index.html","392eab549f"],["js/app.js","2d35210fda"],["js/body3d.js","5e9e1e47d2"],["js/bodyview.js","28128486e7"],["js/core.js","d5c4c8db17"],["js/data/aid.js","baa9295311"],["js/data/moves.js","bc75b1cdb7"],["js/data/moves3d.js","2d605e8eea"],["js/data/muscles.js","8327f80542"],["js/data/names.js","570b25eaf0"],["js/data/organs.js","6e136a9010"],["js/data/pain.js","ad27a076e0"],["js/data/points.js","11bf5b325f"],["js/data/tcm.js","76af20fdf9"],["js/meridians.js","d4cb791926"],["js/moves-ui.js","a9f8ac659d"],["js/pages.js","e6bfd9d840"],["js/popup.js","67b7b4aa64"],["js/pose.js","80fbbae57d"],["js/tcm.js","48f95d0db4"],["js/tissue.js","2e38716c4d"],["js/trainer.js","e4fcb49eeb"],["manifest.webmanifest","7e7fa03307"],["models/CREDITS.md","7ba766496c"],["models/bone.bin","2186868cef"],["models/meridians.json","ae17f609db"],["models/muscle.bin","daa03714fe"],["models/nerve.bin","84f87ad55c"],["models/organ.bin","a8d31e851e"],["models/rig.bin","3e51317fb7"],["models/skin.bin","b98e859ab6"],["models/vessel.bin","52d3948166"],["moves/bicycle.webp","c7991ea64d"],["moves/birddog.webp","8f1ca410e2"],["moves/breathe.webp","d59fcb5ba0"],["moves/bridge.webp","53302ac621"],["moves/calfraise.webp","02d04a6a1d"],["moves/calfstretch.webp","eaf9378742"],["moves/carry.webp","16f7f6c9ec"],["moves/catcow.webp","a38ce1bbf9"],["moves/childpose.webp","9191d35be0"],["moves/chintuck.webp","336be2e837"],["moves/climber.webp","73bdcff61f"],["moves/crunch.webp","36a49f0d53"],["moves/curl.webp","20e8d2fc64"],["moves/deadbug.webp","34f4985587"],["moves/doorway.webp","17a9c9250d"],["moves/extrot.webp","1b257e38ee"],["moves/figure4.webp","3634846bb2"],["moves/footroll.webp","ed34d54895"],["moves/hamstretch.webp","7d7e505595"],["moves/heeldrop.webp","0e3ff55614"],["moves/heelwalk.webp","f5e4c39f63"],["moves/hipflexor.webp","57fef58bb9"],["moves/innerthigh.webp","559e245dd3"],["moves/kneechest.webp","48768974f6"],["moves/kneeext.webp","c46d5cc9a6"],["moves/kneesqueeze.webp","7c2c315648"],["moves/lateralraise.webp","68ae84c05f"],["moves/legraise.webp","5d3d73e70f"],["moves/lunge.webp","7661e4250f"],["moves/march.webp","c3355eda3e"],["moves/neckiso.webp","d7d6e63e5e"],["moves/neckside.webp","90e773c1f4"],["moves/onestand.webp","73955f5bbc"],["moves/pelvicsqueeze.webp","1e6b70daf1"],["moves/pelvictilt.webp","e257f52a44"],["moves/pendulum.webp","02cf5869c1"],["moves/plank.webp","936604bdb0"],["moves/press.webp","9b44226c35"],["moves/pressup.webp","d56c9da513"],["moves/pullup.webp","a2a4dfa759"],["moves/pushup.webp","5739d49194"],["moves/quadstretch.webp","54f642500c"],["moves/rdl.webp","39eb91281b"],["moves/reversefly.webp","3231fc5b86"],["moves/row.webp","a1a736b6c8"],["moves/shrug.webp","258f34599d"],["moves/sidelegraise.webp","461e560de7"],["moves/sideplank.webp","a96b02546c"],["moves/squat.webp","346625434e"],["moves/stepup.webp","b6dd6e92a7"],["moves/superman.webp","307a20606a"],["moves/thoracicext.webp","f9c488aaa2"],["moves/toeraise.webp","577c45ee32"],["moves/tricepsext.webp","7a19fef506"],["moves/wallangel.webp","d54972c668"],["moves/wallsit.webp","86df77d490"],["moves/wristlower.webp","cb65df6c6f"],["moves/wriststretch.webp","de226d1b71"],["textures/face.webp","ee15dd499d"],["textures/skin.webp","2f75f3196c"],["vendor/meshopt_decoder.mjs","10b313edaa"],["vendor/three-lite.js","ed96efec36"]];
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
