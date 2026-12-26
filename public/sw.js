// Service worker: guarda la app para abrirla sin internet y para cambiar de página al instante. Nunca guarda respuestas de /api/.
// Estrategia: responde con lo guardado (rápido) y en paralelo pide la versión nueva para la próxima vez.
// Al publicar cambios grandes, sube CACHE para que todos los celulares tomen la versión nueva al abrir.
const CACHE = 'stock-hisense-v6';
const SHELL = ['/', '/index.html', '/stock.html', '/precios.html', '/vender.html', '/historial.html', '/metas.html',
  '/css/app.css', '/js/app.js', '/js/core.js', '/js/inicio.js', '/js/stock.js', '/js/precios.js', '/js/vender.js', '/js/historial.js', '/js/metas.js',
  '/rules.js', '/fonts/inter.woff2', '/manifest.webmanifest', '/icon.svg', '/icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  const key = e.request.mode === 'navigate' ? new Request(u.pathname === '/' ? '/' : u.pathname) : e.request;
  const fresh = fetch(e.request.mode === 'navigate' ? new Request(u.href, { cache: 'no-store', credentials: 'same-origin' }) : e.request)
    .then(r => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(key, cp)); } return r; });
  e.respondWith(caches.match(key, { ignoreSearch: true }).then(hit => {
    if (hit) { e.waitUntil(fresh.catch(() => {})); return hit; }
    return fresh.catch(() => e.request.mode === 'navigate' ? caches.match('/index.html') : undefined);
  }));
});
