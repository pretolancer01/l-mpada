// Service worker do Lâmpada: abre na hora (do cache), funciona offline e avisa quando há versão nova.
// VERSION é calculada por `npm run release` (hash dos arquivos do app): rode antes de cada commit. Os dados (Bíblia, índice) ficam num cache
// separado e NÃO são baixados de novo a cada atualização do app.
const VERSION = 'a4f289e7ab';
const SHELL = 'lampada-app-' + VERSION;
const DATA = 'lampada-data-v2'; // mude só se os arquivos de data/ mudarem de conteúdo
const LIBS = 'lampada-libs-v1';

const APP_FILES = ['./', 'index.html', 'css/app.css', 'manifest.webmanifest',
  'fonts/literata.woff2', 'fonts/figtree.woff2', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png',
  'js/app.js', 'js/util.js', 'js/store.js', 'js/bible.js', 'js/plan.js', 'js/outline.js', 'js/themes.js', 'js/suggest.js',
  'js/pdf.js', 'js/ui.js', 'js/text.js', 'js/engine.js', 'js/engine-client.js', 'js/backup.js', 'js/welcome.js', 'js/i18n.js', 'js/gdrive.js', 'js/v-bible.js', 'js/v-outline.js', 'js/v-misc.js', 'js/version.js', 'js/native.js', 'js/atualizar.js', 'js/instalar.js', 'js/contador.js', 'js/v-palavra.js'];
// Bíblia Livre completa + um arquivo por livro (leitura offline imediata). ARC 1911 e o índice da IA entram no primeiro uso.
const DATA_FILES = ['data/intro.json', 'data/bible/blivre.json', ...Array.from({ length: 66 }, (_, i) => `data/bible/blivre/${String(i + 1).padStart(2, '0')}.json`)];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const shell = await caches.open(SHELL);
    await shell.addAll(APP_FILES.map((u) => new Request(u, { cache: 'reload' })));
    const data = await caches.open(DATA);
    const todo = [];
    for (const u of DATA_FILES) if (!(await data.match(u))) todo.push(u);
    const worker = async () => { while (todo.length) { const u = todo.shift(); await data.add(new Request(u, { cache: 'reload' })).catch(() => {}); } };
    await Promise.all(Array.from({ length: 6 }, worker)); // 6 downloads em paralelo
    // Primeira instalação: assume o controle já. Atualização: espera o usuário tocar em "Atualizar".
    if (!self.registration.active) await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keep = new Set([SHELL, DATA, LIBS]);
    for (const k of await caches.keys()) if (k.startsWith('lampada-') && !keep.has(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => { if (e.data === 'skipWaiting') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === location.origin;

  if (same && req.mode === 'navigate') return e.respondWith(shellFirst(new Request(new URL('index.html', self.registration.scope))));
  if (same && url.pathname.includes('/data/')) return e.respondWith(cacheFirst(DATA, req));
  if (same) return e.respondWith(shellFirst(req));
  if (url.hostname === 'cdn.jsdelivr.net') return e.respondWith(cacheFirst(LIBS, req));
  // Demais (API de versões, IA em nuvem, modelo do Hugging Face): direto para a rede.
  // O modelo de IA é guardado pelo próprio Transformers.js no cache do navegador.
});

// App: cada versão fica num pacote fechado (sem misturar arquivos de versões diferentes).
// A atualização chega como um service worker novo e o usuário escolhe quando aplicar.
async function shellFirst(req) {
  const cache = await caches.open(SHELL);
  const hit = await cache.match(req, { ignoreSearch: true });
  if (hit) return hit;
  try { const res = await fetch(req); if (res.ok) cache.put(req, res.clone()); return res; }
  catch { return new Response('Sem conexão', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }); }
}

async function cacheFirst(name, req) {
  const cache = await caches.open(name);
  const hit = await cache.match(req, { ignoreSearch: true });
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
  return res;
}
