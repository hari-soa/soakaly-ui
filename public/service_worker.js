const CACHE_NAME = 'soakaly-shell-v1';
const IMAGE_CACHE_NAME = 'soakaly-images-v1';
const MAX_IMAGES = 150;
const SHELL_URLS = ['/', '/manifest.webmanifest', '/icons/logo.png', '/icons/favicon_32.png', '/icons/favicon_64.png', '/icons/icon_192.png', '/icons/icon_512.png'];

const ASSET_PATTERN = /(?:src|href)="(\/assets\/[^"]+)"/g;
const FONT_PATTERN = /url\((\/assets\/[^)]+\.woff2)\)/g;

const matchesOf = (pattern, text) => Array.from(text.matchAll(pattern), (match) => match[1]);

const precacheFonts = (cache, assetUrls) =>
  Promise.all(
    assetUrls
      .filter((url) => url.endsWith('.css'))
      .map((url) =>
        fetch(url)
          .then((response) => response.text())
          .then((css) => cache.addAll(matchesOf(FONT_PATTERN, css))),
      ),
  );

const precacheShell = (cache) =>
  cache.addAll(SHELL_URLS).then(() =>
    fetch('/')
      .then((response) => response.text())
      .then((html) => {
        const assetUrls = matchesOf(ASSET_PATTERN, html);
        return cache.addAll(assetUrls).then(() => precacheFonts(cache, assetUrls));
      }),
  );

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(precacheShell)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME && key !== IMAGE_CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

const isCacheable = (request) => {
  const url = new URL(request.url);
  return request.method === 'GET' && url.origin === self.location.origin && !url.pathname.startsWith('/api/');
};

const storeCopy = (key, response) => {
  if (!response.ok) return;
  const copy = response.clone();
  caches.open(CACHE_NAME).then((cache) => cache.put(key, copy));
};

const answerNavigation = (request) =>
  fetch(request)
    .then((response) => {
      storeCopy('/', response);
      return response;
    })
    .catch(() => caches.match('/'));

const answerAsset = (request) =>
  caches.match(request, { ignoreVary: true }).then((cached) => {
    const network = fetch(request)
      .then((response) => {
        storeCopy(request, response);
        return response;
      })
      .catch(() => cached);
    return cached || network;
  });

const isUploadedImage = (request) => {
  const url = new URL(request.url);
  return request.method === 'GET' && request.destination === 'image' && url.origin !== self.location.origin && url.pathname.startsWith('/uploads/');
};

const trimImages = (cache) =>
  cache.keys().then((keys) => Promise.all(keys.slice(0, Math.max(0, keys.length - MAX_IMAGES)).map((key) => cache.delete(key))));

const answerImage = (request) =>
  caches.open(IMAGE_CACHE_NAME).then((cache) =>
    cache.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response.ok || response.type === 'opaque') {
            cache.put(request, response.clone()).then(() => trimImages(cache));
          }
          return response;
        })
        .catch(() => cached);
      return cached || network;
    }),
  );

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (isUploadedImage(request)) {
    event.respondWith(answerImage(request));
    return;
  }
  if (!isCacheable(request)) return;
  event.respondWith(request.mode === 'navigate' ? answerNavigation(request) : answerAsset(request));
});
