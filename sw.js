// Deja la página de entrada en el teléfono para que abra sin señal. Solo atiende sus propios archivos: no toca los pedidos a
// Google ni otras páginas de la misma dirección.
const CAJA = 'entrada-1';
const base = new URL('./', self.location).pathname;
const propios = { [base]: base, [base + 'index.html']: base, [base + 'icono.png']: base + 'icono.png', [base + 'manifest.webmanifest']: base + 'manifest.webmanifest' };

self.addEventListener('install', (e) => {
  const lista = [...new Set(Object.values(propios))].map((u) => new Request(u, { cache: 'reload' }));
  e.waitUntil(caches.open(CAJA).then((c) => c.addAll(lista)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((k) => Promise.all(k.filter((n) => n.startsWith('entrada-') && n !== CAJA).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  const clave = u.origin === self.location.origin && Object.hasOwn(propios, u.pathname) ? propios[u.pathname] : '';
  if (e.request.method !== 'GET' || !clave) return;
  e.respondWith((async () => {
    const caja = await caches.open(CAJA);
    const red = fetch(e.request).then((r) => { if (r.ok) e.waitUntil(caja.put(clave, r.clone())); return r; });
    const guardada = await caja.match(clave);
    if (!guardada) return red;
    // con señal débil no se queda esperando
    return Promise.race([red, new Promise((ok) => setTimeout(ok, 4000, guardada))]).catch(() => guardada);
  })());
});
