// Kolkata One PWA Service Worker — Automatic Web & iPhone Home Screen Updates
// Safe strategy:
// 1. Network-First for index.html / navigation & manifest.webmanifest so deployed updates arrive automatically.
// 2. Cache-First ONLY for immutable hashed Vite /assets/* files.
// 3. Strictly Network-Only (never cached) for /api/*, OSM map tiles, Photon/Nominatim geocoders, and GitHub API.

const CACHE_NAME = 'kolkata-one-shell-v1.1.3';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache
        .addAll([
          '/',
          '/index.html',
          '/manifest.webmanifest',
          '/release-manifest.json',
          '/assets/kolkata-one-logo.png',
          '/assets/pwa/apple-touch-icon.png',
          '/assets/pwa/icon-192.png',
          '/assets/pwa/icon-512.png',
        ])
        .catch(() => undefined)
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Never intercept cross-origin APIs, OpenStreetMap tiles, Photon/Nominatim geocoding, or GitHub releases
  if (url.origin !== self.location.origin) {
    return;
  }

  // Never cache live transit API responses
  if (url.pathname.startsWith('/api/')) {
    return;
  }

  // Network-First for navigation documents, manifest & release-manifest so PWA never serves stale release info
  if (
    req.mode === 'navigate' ||
    url.pathname === '/' ||
    url.pathname.endsWith('index.html') ||
    url.pathname.endsWith('manifest.webmanifest') ||
    url.pathname.endsWith('release-manifest.json')
  ) {
    event.respondWith(
      fetch(req, { cache: 'no-store' })
        .then((resp) => {
          if (resp && resp.status === 200) {
            const clone = resp.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, clone));
          }
          return resp;
        })
        .catch(() => caches.match(req).then((cached) => cached || caches.match('/index.html')))
    );
    return;
  }

  // Cache-First ONLY for immutable hashed Vite /assets/* JS/CSS/font bundles;
  // unhashed images in /assets/ use network-first fallback so branding updates propagate automatically.
  if (/^\/assets\/.*-[A-Za-z0-9_-]{6,}\.(js|css|woff2?)$/i.test(url.pathname)) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((resp) => {
          if (resp && resp.status === 200) {
            const clone = resp.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, clone));
          }
          return resp;
        });
      })
    );
  }
});
