const CACHE_VERSION = 'univpro-pwa-v4';
const RUNTIME_CACHE = 'univpro-runtime-v4';

const APP_SHELL_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icon.svg',
  '/apple-touch-icon.png',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
];

const MEDIA_EXT_REGEX = /\.(mp4|webm|mov|m4v|mp3|wav|ogg|aac)$/i;
const DEV_PATH_PREFIXES = ['/@vite/', '/@react-refresh', '/@fs/', '/src/', '/node_modules/', '/api/'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) =>
        Promise.allSettled(
          APP_SHELL_ASSETS.map((url) =>
            cache.add(new Request(url, { cache: 'reload' })).catch(() => null)
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_VERSION && key !== RUNTIME_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  if (request.method !== 'GET') return;

  // Ne JAMAIS intercepter les requêtes vidéo/audio ou Range (206 Partial Content)
  if (request.headers.has('range')) return;

  const url = new URL(request.url);

  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  if (MEDIA_EXT_REGEX.test(url.pathname)) return;
  if (DEV_PATH_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) return;

  // Navigation SPA : réseau en priorité avec repli hors ligne sur index.html
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const copy = response.clone();
            caches
              .open(CACHE_VERSION)
              .then((cache) => cache.put('/index.html', copy))
              .catch(() => {});
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match('/index.html');
          if (cached) return cached;
          return (await caches.match('/')) || new Response('Hors ligne', { status: 503 });
        })
    );
    return;
  }

  // Manifeste toujours frais
  if (url.pathname === '/manifest.webmanifest') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const copy = response.clone();
            caches
              .open(CACHE_VERSION)
              .then((cache) => cache.put(request, copy))
              .catch(() => {});
          }
          return response;
        })
        .catch(async () => (await caches.match(request)) || new Response('', { status: 503 }))
    );
    return;
  }

  // Polices Google Fonts : cache en priorité
  if (
    url.origin === 'https://fonts.googleapis.com' ||
    url.origin === 'https://fonts.gstatic.com'
  ) {
    event.respondWith(
      caches
        .open(RUNTIME_CACHE)
        .then(async (cache) => {
          const cached = await cache.match(request);
          if (cached) return cached;
          const response = await fetch(request);
          if (response && (response.status === 200 || response.type === 'opaque')) {
            cache.put(request, response.clone()).catch(() => {});
          }
          return response;
        })
        .catch(() => fetch(request))
    );
    return;
  }

  // Ressources statiques de même origine (uniquement réponses 200 complètes)
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const copy = response.clone();
            caches
              .open(RUNTIME_CACHE)
              .then((cache) => cache.put(request, copy))
              .catch(() => {});
          }
          return response;
        })
        .catch(async () => {
          return (await caches.match(request)) || new Response('', { status: 503 });
        })
    );
  }
});
