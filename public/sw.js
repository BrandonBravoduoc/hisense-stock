// Service worker: guarda la app para abrirla sin internet. Nunca guarda respuestas de /api/.
const CACHE = 'stock-hisense-v3';
const SHELL = ['/', '/index.html', '/stock.html', '/precios.html', '/vender.html', '/historial.html', '/metas.html',
  '/css/app.css', '/js/core.js', '/js/inicio.js', '/js/stock.js', '/js/precios.js', '/js/vender.js', '/js/historial.js', '/js/metas.js',
  '/rules.js', '/manifest.webmanifest', '/icon.svg', '/icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.pathname.startsWith('/api/')) return;
  // Primero la red (para recibir siempre la última versión); si no hay señal, la copia guardada.
  // La página principal se pide siempre sin caché del navegador, para tomar al tiro la versión nueva.
  const req = e.request.mode === 'navigate' ? fetch(e.request.url, { cache: 'no-store', credentials: 'same-origin' }) : fetch(e.request);
  e.respondWith(req.then(r => {
    if (r.ok && u.origin === location.origin) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('/index.html') : undefined))));
});
