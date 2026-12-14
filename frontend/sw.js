const CACHE = 'bankroll-v2';
const ARCHIVOS = [
  '/pages/login.html',
  '/pages/inicio.html',
  '/pages/bankrolls.html',
  '/pages/apuestas.html',
  '/pages/tendencias.html',
  '/pages/admin.html',
  '/js/auth.js',
  '/js/inicio.js',
  '/js/api.js',
  '/js/nav.js',
  '/js/pwa.js',
  '/css/estilos.css',
  '/manifest.json',
  '/img/icon-192.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((claves) =>
      Promise.all(claves.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);

  // Solo manejamos los archivos de la app; la API (login, bankrolls...) siempre va a la red
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (!ARCHIVOS.includes(url.pathname)) return;

  // Red primero; si no hay internet, usamos la copia guardada
  e.respondWith(
    fetch(e.request)
      .then((respuesta) => {
        const copia = respuesta.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copia));
        return respuesta;
      })
      .catch(() => caches.match(e.request))
  );
});