// Offline support. VERSION and FILES are written by tools/build-sw.mjs.
const VERSION = '6ed740d3';
const FILES = [["css/style.css","6b004b9062"],["fonts/OFL-Atkinson.txt","5b1a8a24d8"],["fonts/OFL-NotoSansSC.txt","1c05c68c34"],["fonts/atkinson.woff2","0af009056f"],["fonts/head-sc.woff2","99e9b6c391"],["icons/apple-touch-icon.png","1232b515de"],["icons/icon-192.png","6a37d80e13"],["icons/icon-512.png","707a21aafd"],["icons/icon.svg","ea73b468a5"],["icons/maskable-192.png","0e4ec17dca"],["icons/maskable-512.png","4fa2f5255b"],["index.html","392eab549f"],["js/app.js","23587f7255"],["js/body3d.js","4f3a035668"],["js/bodyview.js","246263e0d9"],["js/core.js","46fa4f5298"],["js/data/aid.js","baa9295311"],["js/data/moves.js","bc75b1cdb7"],["js/data/muscles.js","8327f80542"],["js/data/names.js","570b25eaf0"],["js/data/organs.js","6e136a9010"],["js/data/pain.js","ad27a076e0"],["js/figure.js","45d460ed70"],["js/moves-ui.js","533cbe3920"],["js/pages.js","d9d3d32262"],["js/tissue.js","d558dac1a1"],["manifest.webmanifest","f5b4b9dd9b"],["models/CREDITS.md","65fed8b919"],["models/bone.bin","9caf4343e4"],["models/muscle.bin","0a9248e38b"],["models/nerve.bin","d764a0d7ad"],["models/organ.bin","25e606f089"],["models/skin.bin","b49df5cd40"],["models/vessel.bin","7a85dedd37"],["textures/skin.webp","fe0800ce7e"],["vendor/meshopt_decoder.mjs","10b313edaa"],["vendor/three-lite.js","f2cd737bbe"]];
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
