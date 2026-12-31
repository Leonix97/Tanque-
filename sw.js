/* Guarda todos los juegos para abrirlos sin internet; con red, se actualizan solos. Si agregas archivos, súmalos aquí y sube V. */
const V = 'junta-3';
const de = (d, l) => l.split(' ').map(x => d + x);
const F = ['./', ...de('', 'index.html manifest.webmanifest css/menu.css js/menu.js img/tanque.webp img/impostor.svg img/charada.svg iconos/icono-192.png iconos/icono-512.png'),
  ...de('comun/', 'red.js salto.js catalogo.js lib/peerjs.js lib/jsqr.js lib/qrcode.js'),
  'tanque/', ...de('tanque/', 'index.html css/estilo.css lib/three.js fuentes/estencil.woff2 fuentes/condensada-600.woff2 fuentes/condensada-800.woff2 iconos/icono-192.png'),
  ...de('tanque/js/', 'app.js config.js instrumentos.js mapas.js modelos.js motor.js mundo3d.js prueba.js red.js robots.js sala.js sonido.js ui.js'),
  ...de('tanque/js/pantallas/', 'artillero.js cargador.js lobby.js mecanico.js pantalla.js piloto.js resumen.js vigia.js'),
  'impostor/', ...de('impostor/', 'index.html css/estilo.css fuentes/chango.woff2 fuentes/barlow-500.woff2 fuentes/barlow-700.woff2 iconos/icono-192.png'),
  ...de('impostor/js/', 'app.js palabras.js red.js sala.js sonido.js ui.js vistas.js'),
  'charada/', ...de('charada/', 'index.html css/estilo.css fuentes/negra.woff2 fuentes/archivo-500.woff2 fuentes/archivo-700.woff2 iconos/icono-192.png js/app.js js/gesto.js js/mazos.js js/sonido.js js/ui.js')];
const MIAS = /^(junta|exodiatank|elimpostor)-/;
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => MIAS.test(x) && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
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
