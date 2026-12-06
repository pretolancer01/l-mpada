// Service worker: guarda o app e a Bíblia para funcionar offline.
// O modelo de IA local é guardado pelo próprio Transformers.js (Cache API).
const CACHE = 'lampada-v2';
const CORE = ['./', 'index.html', 'css/app.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png',
  'js/app.js', 'js/util.js', 'js/store.js', 'js/bible.js', 'js/plan.js', 'js/outline.js', 'js/themes.js', 'js/suggest.js',
  'js/pdf.js', 'js/ui.js', 'js/v-bible.js', 'js/v-outline.js', 'js/v-misc.js', 'data/bible/blivre.json'];

self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === location.origin;
  const isFont = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  const isLib = url.hostname === 'cdn.jsdelivr.net';
  if (!sameOrigin && !isFont && !isLib) return; // chamadas de API e da IA em nuvem passam direto
  // Rede primeiro para o app (atualiza), cache como reserva offline; cache primeiro para dados grandes e fontes
  const cacheFirst = isFont || isLib || url.pathname.includes('/data/');
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (cacheFirst) {
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req); if (res.ok || res.type === 'opaque') cache.put(req, res.clone()); return res;
    }
    try { const res = await fetch(req); if (res.ok) cache.put(req, res.clone()); return res; }
    catch { return (await cache.match(req)) || (await cache.match('index.html')); }
  })());
});
