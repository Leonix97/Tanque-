/* Guarda el juego para abrirlo sin internet; cuando hay red, se actualiza solo. Si agregas archivos, súmalos aquí. */
const V = 'exodiatank-3';
const F = ['./', 'index.html', 'css/estilo.css', 'lib/peerjs.js', 'lib/jsqr.js', 'lib/qrcode.js', 'lib/three.js', 'fuentes/estencil.woff2', 'fuentes/condensada-600.woff2', 'fuentes/condensada-800.woff2', 'manifest.webmanifest', 'iconos/icono-192.png', 'iconos/icono-512.png',
  ...['app', 'config', 'instrumentos', 'mapas', 'modelos', 'motor', 'mundo3d', 'prueba', 'red', 'robots', 'sala', 'sonido', 'ui', ...['artillero', 'cargador', 'lobby', 'mecanico', 'pantalla', 'piloto', 'resumen', 'vigia'].map(x => 'pantallas/' + x)].map(x => `js/${x}.js`)];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('exodiatank-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => { // red primero (máx. 3 s) para no mezclar versiones; si no hay, lo guardado
    const c = await caches.open(V), g = await c.match(e.request, { ignoreSearch: true });
    const red = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (!g) return red;
    red.catch(() => { });
    return Promise.race([red.catch(() => g), new Promise(ok => setTimeout(() => ok(g), 3000))]);
  })());
});
