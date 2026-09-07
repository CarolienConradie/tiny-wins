/* TinyWins service worker — offline caching for the PWA.
 *
 * Strategy:
 *   • index.html: NETWORK-FIRST with a short timeout. Fresh HTML is critical
 *     because it names the current hashed JS bundles — Firebase deletes old
 *     bundle hashes on every deploy, so serving a stale cached index.html
 *     leaves the browser fetching bundles that no longer exist and the app
 *     hangs on splash forever. Cache is only touched when the network is
 *     truly unavailable.
 *   • manifest.json / favicons / icons: STALE-WHILE-REVALIDATE. Never a
 *     showstopper, worth caching for instant paint.
 *   • Hashed JS/asset bundles under /_expo/static/**: cache-first (they're
 *     content-hashed, so the URL changes when the file does — safe forever).
 *   • Everything else (Firebase, Anthropic API, images with query params):
 *     network-only, no interception.
 *
 * Bump CACHE_VERSION whenever the SW itself changes materially so old caches
 * are purged on activate. Deploys of the app don't need a bump — hashed URLs
 * take care of themselves for assets, and the network-first HTML fetches the
 * current index.html anyway.
 */

const CACHE_VERSION = 'v2';
const SHELL_CACHE = `tinywins-shell-${CACHE_VERSION}`;
const ASSET_CACHE = `tinywins-assets-${CACHE_VERSION}`;

// Icons and manifest that are safe to stale-while-revalidate. index.html is
// NOT in this list on purpose — see the network-first branch below.
const SUPPORTING_SHELL = [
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
      Promise.all(SUPPORTING_SHELL.map((u) => cache.add(u).catch(() => {})))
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

const isNavigation = (req, url) =>
  req.mode === 'navigate' || url.pathname === '/' || url.pathname === '/index.html';

const isSupportingShell = (url) => SUPPORTING_SHELL.includes(url.pathname);

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Same-origin only — never touch Firebase/Firestore/Anthropic/etc.
  if (url.origin !== self.location.origin) return;

  if (isNavigation(req, url)) {
    // Network-first with a 3s timeout — fresh HTML is the whole ballgame
    // because it names the current bundle hashes. Fall back to cached
    // shell only when truly offline.
    event.respondWith(
      Promise.race([
        fetch(req).then((res) => {
          if (res.ok) {
            const clone = res.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put(req, clone));
          }
          return res;
        }),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 3000)),
      ]).catch(() =>
        caches.match(req).then((hit) => hit || caches.match('/index.html'))
      )
    );
    return;
  }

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

  if (isSupportingShell(url)) {
    // Stale-while-revalidate for supporting shell files that never gate boot.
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
