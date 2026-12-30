// Offline support. VERSION and FILES are written by tools/build-sw.mjs.
const VERSION = '45c67991';
const FILES = [["css/style.css","fec9c48ddc"],["fonts/OFL-Atkinson.txt","5b1a8a24d8"],["fonts/OFL-NotoSansSC.txt","1c05c68c34"],["fonts/atkinson.woff2","f5f09e694e"],["fonts/head-sc.woff2","3cf2ac9ac6"],["icons/apple-touch-icon.png","1232b515de"],["icons/icon-192.png","6a37d80e13"],["icons/icon-512.png","707a21aafd"],["icons/icon.svg","ea73b468a5"],["icons/maskable-192.png","0e4ec17dca"],["icons/maskable-512.png","4fa2f5255b"],["index.html","392eab549f"],["js/app.js","2d35210fda"],["js/body3d.js","a5416108d2"],["js/bodyview.js","28128486e7"],["js/core.js","d5c4c8db17"],["js/data/aid.js","baa9295311"],["js/data/moves.js","bc75b1cdb7"],["js/data/moves3d.js","2d605e8eea"],["js/data/muscles.js","8327f80542"],["js/data/names.js","eec364a363"],["js/data/organs.js","6e136a9010"],["js/data/pain.js","ad27a076e0"],["js/data/points.js","a10ea42217"],["js/data/tcm.js","76af20fdf9"],["js/meridians.js","d4cb791926"],["js/moves-ui.js","a9f8ac659d"],["js/pages.js","e6bfd9d840"],["js/popup.js","67b7b4aa64"],["js/pose.js","80fbbae57d"],["js/tcm.js","99b5624c77"],["js/tissue.js","9378f0f16f"],["js/trainer.js","d800b6f41d"],["manifest.webmanifest","7e7fa03307"],["models/CREDITS.md","55e7eb7823"],["models/bone.bin","2186868cef"],["models/meridians.json","290d42de6f"],["models/muscle.bin","daa03714fe"],["models/nerve.bin","84f87ad55c"],["models/organ.bin","a8d31e851e"],["models/rig.bin","150e97e35a"],["models/skin.bin","b82e2698cf"],["models/vessel.bin","52d3948166"],["moves/bicycle.webp","57c581c7ed"],["moves/birddog.webp","65f66ff595"],["moves/breathe.webp","6009e1d5af"],["moves/bridge.webp","9a85f1a8e3"],["moves/calfraise.webp","0689b3724b"],["moves/calfstretch.webp","9c36d0ab5a"],["moves/carry.webp","4d88d42794"],["moves/catcow.webp","a7a78a0f22"],["moves/childpose.webp","24a7fd6edb"],["moves/chintuck.webp","b17a5cef6e"],["moves/climber.webp","a71c2f705a"],["moves/crunch.webp","65833d1c14"],["moves/curl.webp","b2729fc596"],["moves/deadbug.webp","82d5308403"],["moves/doorway.webp","cc0bf851fa"],["moves/extrot.webp","1d86474c5c"],["moves/figure4.webp","40606355a6"],["moves/footroll.webp","30806072c5"],["moves/hamstretch.webp","59e5b8c749"],["moves/heeldrop.webp","99cbc4b600"],["moves/heelwalk.webp","22af6ab095"],["moves/hipflexor.webp","e432ec00da"],["moves/innerthigh.webp","35578d1861"],["moves/kneechest.webp","9e3a7bd867"],["moves/kneeext.webp","4d50fe9812"],["moves/kneesqueeze.webp","ba7c2aa098"],["moves/lateralraise.webp","f0a511ba92"],["moves/legraise.webp","f1a2e91795"],["moves/lunge.webp","cdc90ccf68"],["moves/march.webp","efa7a8a5b8"],["moves/neckiso.webp","613b03c9bc"],["moves/neckside.webp","227ee1273f"],["moves/onestand.webp","b70851633d"],["moves/pelvicsqueeze.webp","32d6c49b6b"],["moves/pelvictilt.webp","2b001f2159"],["moves/pendulum.webp","b68bd24a57"],["moves/plank.webp","a58588bd73"],["moves/press.webp","07848ad9f1"],["moves/pressup.webp","91f702f665"],["moves/pullup.webp","a6ff63e4a7"],["moves/pushup.webp","76a0fa74cb"],["moves/quadstretch.webp","fdfd7799bd"],["moves/rdl.webp","7b40f7528f"],["moves/reversefly.webp","dd229bf12d"],["moves/row.webp","d507ce5227"],["moves/shrug.webp","dfae2745a1"],["moves/sidelegraise.webp","139a0e2267"],["moves/sideplank.webp","f1c91083f6"],["moves/squat.webp","eb911b60d1"],["moves/stepup.webp","2fa98f825f"],["moves/superman.webp","bf9b7bbdb0"],["moves/thoracicext.webp","c15afd47be"],["moves/toeraise.webp","e2b9412974"],["moves/tricepsext.webp","596a710b7c"],["moves/wallangel.webp","9c18b1ebae"],["moves/wallsit.webp","23008ed32e"],["moves/wristlower.webp","c1df9c2ee2"],["moves/wriststretch.webp","6fc02f469f"],["textures/face.webp","836e694917"],["textures/skin.webp","1b7cf8a6e0"],["vendor/meshopt_decoder.mjs","10b313edaa"],["vendor/three-lite.js","ed96efec36"]];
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
