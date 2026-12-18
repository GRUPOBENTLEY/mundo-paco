/* Mundo Paco: guarda el juego en el celular para que abra rápido y funcione sin internet.
   Al publicar cambios, sube la VERSION para que los celulares descarguen lo nuevo. */
const VERSION = 'mundo-paco-v2';
const BASE = [
  './', 'index.html', 'motor.js', 'paco-anim.js', 'manifest.webmanifest',
  'juegos/bosque.js', 'juegos/mar.js', 'juegos/dulces.js', 'juegos/dinos.js', 'juegos/espacio.js',
  'img/paco-retrato.webp', 'img/logo-bentley-kids.png', 'img/logo-bentley-kids-blanco.png', 'img/icono.png', 'img/app-192.png',
  'img/anim/atrapa.webp', 'img/anim/auch.webp', 'img/anim/camina.webp', 'img/anim/celebra.webp', 'img/anim/quieto.webp', 'img/anim/salto.webp', 'img/anim/saludo.webp'
];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(BASE)).then(() => self.skipWaiting())) });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())) });
/* Primero lo guardado (rápido); por detrás se trae la versión nueva para la próxima vez */
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(VERSION).then(async c => {
    const g = await c.match(e.request, { ignoreSearch: true });
    const red = fetch(e.request).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(e.request, r.clone()); return r }).catch(() => g);
    return g || red;
  }));
});
