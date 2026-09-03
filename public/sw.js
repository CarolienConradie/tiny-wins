/* TinyWins service worker — offline caching for the PWA.
 *
 * Strategy:
 *   • App shell (index.html, manifest, favicons): stale-while-revalidate — the
 *     user always sees the last-known-good UI instantly, and we update the
 *     cache in the background so the next open is fresh.
 *   • Hashed JS/asset bundles under /_expo/static/**: cache-first (they're
 *     content-hashed, so the URL changes when the file does — safe forever).
 *   • Everything else (Firebase, Anthropic API, images with query params):
 *     network-only, no interception.
 *
 * Bump CACHE_VERSION whenever the SW itself changes materially so old caches
 * are purged on activate. Deploys of the app don't need a bump — hashed URLs
 * take care of themselves.
 */

const CACHE_VERSION = 'v1';
const SHELL_CACHE = `tinywins-shell-${CACHE_VERSION}`;
const ASSET_CACHE = `tinywins-assets-${CACHE_VERSION}`;

const SHELL_URLS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon.png',
  '/favicon.ico',
  '/icon.png',
  '/icon-192.png',
  '/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) =>
      // Individually so one 404 can't fail the whole install.
      Promise.all(SHELL_URLS.map((u) => cache.add(u).catch(() => {})))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  const keep = new Set([SHELL_CACHE, ASSET_CACHE]);
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => !keep.has(k)).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

const isHashedAsset = (url) =>
  url.pathname.startsWith('/_expo/static/') || url.pathname.startsWith('/assets/');

const isAppShell = (url) =>
  SHELL_URLS.includes(url.pathname) || url.pathname === '/';

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Same-origin only — never touch Firebase/Firestore/Anthropic/etc.
  if (url.origin !== self.location.origin) return;

  if (isHashedAsset(url)) {
    // Cache-first: the URL is content-addressed.
    event.respondWith(
      caches.open(ASSET_CACHE).then((cache) =>
        cache.match(req).then((hit) =>
          hit || fetch(req).then((res) => {
            if (res.ok) cache.put(req, res.clone());
            return res;
          })
        )
      )
    );
    return;
  }

  if (isAppShell(url)) {
    // Stale-while-revalidate: instant UI + background refresh.
    event.respondWith(
      caches.open(SHELL_CACHE).then((cache) =>
        cache.match(req).then((hit) => {
          const network = fetch(req).then((res) => {
            if (res.ok) cache.put(req, res.clone());
            return res;
          }).catch(() => hit);
          return hit || network;
        })
      )
    );
    return;
  }

  // Everything else — pass through untouched.
});
