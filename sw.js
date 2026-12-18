/* Mundo Paco: guarda una copia del juego en el celular para que funcione sin internet.
   Con internet SIEMPRE trae primero lo más nuevo de la página y del código (así los cambios llegan solos);
   la copia guardada solo se usa sin conexión. Las imágenes sí salen primero de la copia (casi nunca cambian).
   Al publicar cambios, subir la VERSION. */
const VERSION = 'mundo-paco-v9';
const BASE = [
  './', 'index.html', 'motor.js', 'paco-anim.js', 'manifest.webmanifest',
  'juegos/bosque.js', 'juegos/mar.js', 'juegos/dulces.js', 'juegos/dinos.js', 'juegos/espacio.js',
  'img/paco-retrato.webp', 'img/logo-bentley-kids.png', 'img/logo-bentley-kids-blanco.png', 'img/icono.png', 'img/app-192.png',
  'img/anim/atrapa.webp', 'img/anim/auch.webp', 'img/anim/camina.webp', 'img/anim/celebra.webp', 'img/anim/quieto.webp', 'img/anim/salto.webp', 'img/anim/saludo.webp'
];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(BASE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())) });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())) });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (/\.(m4a|mp3)$/.test(new URL(req.url).pathname)) return; // la música va directo (Safari la pide por pedazos)
  const imagen = /\.(webp|png|jpg|svg)$/.test(new URL(req.url).pathname);
  e.respondWith(caches.open(VERSION).then(async c => {
    const guardado = await c.match(req, { ignoreSearch: true });
    const red = fetch(req, { cache: 'no-cache' }).then(r => { if (r && r.ok) c.put(req, r.clone()); return r });
    if (imagen && guardado) return guardado;
    return red.catch(() => guardado || Response.error());
  }));
});
