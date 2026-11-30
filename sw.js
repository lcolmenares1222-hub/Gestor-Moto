// Service Worker: caché de la app y de las librerías CDN. NO intercepta Google (OAuth/Drive).
// Al publicar una nueva versión de index.html, cambia V (p. ej. 'apache-v2') para refrescar la caché.
const V = 'apache-v1';
const PRE = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];
const CDN = [
  'https://cdnjs.cloudflare.com/ajax/libs/bootstrap/5.3.3/css/bootstrap.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/bootstrap/5.3.3/js/bootstrap.bundle.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'
];
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(V);
    await Promise.allSettled([
      ...PRE.map(u => c.add(u)),
      ...CDN.map(u => fetch(new Request(u, { mode: 'no-cors' })).then(r => c.put(u, r)))
    ]);
    self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
const OK = u => u.origin === location.origin || u.hostname === 'cdnjs.cloudflare.com';
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || !OK(u)) return; // Google y demás: directo a la red
  e.respondWith(caches.match(r).then(m => {
    const n = fetch(r).then(x => {
      if (x && (x.ok || x.type === 'opaque')) { const cp = x.clone(); caches.open(V).then(c => c.put(r, cp)); }
      return x;
    }).catch(() => m || (r.mode === 'navigate' ? caches.match('./index.html') : Response.error()));
    return m || n;
  }));
});
