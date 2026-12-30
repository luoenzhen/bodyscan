// Offline support. VERSION and FILES are written by tools/build-sw.mjs.
const VERSION = '32eda194';
const FILES = [["css/style.css","dea01b8614"],["fonts/OFL-Atkinson.txt","5b1a8a24d8"],["fonts/OFL-NotoSansSC.txt","1c05c68c34"],["fonts/atkinson.woff2","20a727312e"],["fonts/head-sc.woff2","acb7a147fb"],["icons/apple-touch-icon.png","1232b515de"],["icons/icon-192.png","6a37d80e13"],["icons/icon-512.png","707a21aafd"],["icons/icon.svg","ea73b468a5"],["icons/maskable-192.png","0e4ec17dca"],["icons/maskable-512.png","4fa2f5255b"],["index.html","392eab549f"],["js/app.js","2d35210fda"],["js/body3d.js","bc1d2da58c"],["js/bodyview.js","28128486e7"],["js/core.js","d5c4c8db17"],["js/data/aid.js","baa9295311"],["js/data/moves.js","bc75b1cdb7"],["js/data/moves3d.js","2d605e8eea"],["js/data/muscles.js","8327f80542"],["js/data/names.js","44af2192d8"],["js/data/organs.js","bf37881b82"],["js/data/pain.js","ad27a076e0"],["js/data/points.js","813dc0a49a"],["js/data/tcm.js","76af20fdf9"],["js/meridians.js","d4cb791926"],["js/moves-ui.js","a9f8ac659d"],["js/pages.js","d9de585a3f"],["js/popup.js","67b7b4aa64"],["js/pose.js","80fbbae57d"],["js/tcm.js","99b5624c77"],["js/tissue.js","41f60cde3d"],["js/trainer.js","d800b6f41d"],["manifest.webmanifest","7e7fa03307"],["models/CREDITS.md","b10072a4eb"],["models/bone.bin","2186868cef"],["models/meridians.json","9814d093a8"],["models/muscle.bin","daa03714fe"],["models/nerve.bin","dcf117d45a"],["models/organ.bin","a8d31e851e"],["models/rig.bin","ede287f315"],["models/skin.bin","d057ab90bc"],["models/vessel.bin","771fac8e26"],["moves/bicycle.webp","a63dcced6f"],["moves/birddog.webp","b0b934d4e2"],["moves/breathe.webp","6e21c71899"],["moves/bridge.webp","0d502d7487"],["moves/calfraise.webp","c94edf97fa"],["moves/calfstretch.webp","ada45d35b6"],["moves/carry.webp","7b3aac6d97"],["moves/catcow.webp","6925b99355"],["moves/childpose.webp","31dd871a41"],["moves/chintuck.webp","e38f883867"],["moves/climber.webp","8453a88cf0"],["moves/crunch.webp","f8ea94b801"],["moves/curl.webp","40919c92e7"],["moves/deadbug.webp","02a0287f6b"],["moves/doorway.webp","0fe5a31509"],["moves/extrot.webp","486aae3304"],["moves/figure4.webp","daed162023"],["moves/footroll.webp","ff309d283e"],["moves/hamstretch.webp","43938b06d3"],["moves/heeldrop.webp","ff6e06de60"],["moves/heelwalk.webp","ebefaf7ceb"],["moves/hipflexor.webp","08d984946e"],["moves/innerthigh.webp","3ece7c2204"],["moves/kneechest.webp","9eb1fe66b9"],["moves/kneeext.webp","7eac3c6539"],["moves/kneesqueeze.webp","8f0627e32e"],["moves/lateralraise.webp","3516f02cda"],["moves/legraise.webp","78923493c5"],["moves/lunge.webp","a28ba565ff"],["moves/march.webp","5b14fdf874"],["moves/neckiso.webp","371beecd10"],["moves/neckside.webp","6b90f63156"],["moves/onestand.webp","cde62bccc9"],["moves/pelvicsqueeze.webp","c3498cd027"],["moves/pelvictilt.webp","43e4bdc9bd"],["moves/pendulum.webp","98fa4abf70"],["moves/plank.webp","d8d448964a"],["moves/press.webp","88ade669df"],["moves/pressup.webp","94b91cd7ba"],["moves/pullup.webp","883d0b4694"],["moves/pushup.webp","9a4d81ed8c"],["moves/quadstretch.webp","9d43ba2e74"],["moves/rdl.webp","50745e2052"],["moves/reversefly.webp","9c1ecfee92"],["moves/row.webp","f584751256"],["moves/shrug.webp","081b4e9014"],["moves/sidelegraise.webp","e8bace0a7d"],["moves/sideplank.webp","bc043790d7"],["moves/squat.webp","4ecaa9c6be"],["moves/stepup.webp","bf15fd9c68"],["moves/superman.webp","924b62302a"],["moves/thoracicext.webp","28d4de0ae6"],["moves/toeraise.webp","95bbce2b05"],["moves/tricepsext.webp","638ab90337"],["moves/wallangel.webp","acdefd0a7b"],["moves/wallsit.webp","43ac964a79"],["moves/wristlower.webp","d7e66c9e57"],["moves/wriststretch.webp","5ea670f3f9"],["textures/face.webp","e8c78d99f5"],["textures/skin.webp","2dc8a826a8"],["vendor/meshopt_decoder.mjs","10b313edaa"],["vendor/three-lite.js","ed96efec36"]];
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
