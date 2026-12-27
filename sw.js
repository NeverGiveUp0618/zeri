/* 择日学习 Service Worker —— 离线缓存 */
const CACHE = 'zeri-v59-tridrill-polish';
const ASSETS = [
  './', './index.html', './question-bank/app.css', './question-bank/app.css?v=55', './question-bank/app.css?v=56', './question-bank/app.css?v=58', './question-bank/data.js',
  './question-bank/core.js', './question-bank/core.js?v=57', './question-bank/app.js', './question-bank/app.js?v=58', './question-bank/glossary/data.js',
  './question-bank/glossary/app.js', './question-bank/calculation/data.js', './question-bank/calculation/app.js', './question-bank/calculation/app.js?v=57',
  './question-bank/drill/data.js', './question-bank/drill/app.js', './question-bank/drill/app.js?v=58', './manifest.json',
  './icon-192.png', './icon-512.png', './icon-180.png'
];
const SHARED = [
  'https://nevergiveup0618.github.io/all-project/notes.js',
  'https://nevergiveup0618.github.io/all-project/reader.js',
  'https://nevergiveup0618.github.io/all-project/guard.js?reload=1'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(async c => {
    await c.addAll(ASSETS);
    await Promise.all(SHARED.map(url=>c.add(url).catch(()=>{})));
  }).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('zeri-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* 网络优先、失败回落缓存：保证在线时拿最新、离线时仍可用 */
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .then(res => {
        if(!res.ok)return caches.match(e.request,{ignoreSearch:true}).then(r=>r||res);
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(e.request,{ignoreSearch:true}).then(r => r || (e.request.mode==='navigate'?caches.match('./index.html'):Response.error())))
  );
});
