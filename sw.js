// ===== Service Worker with Versioned Cache & Auto-Update =====
// Update APP_VERSION when deploying new frontend build.
const APP_VERSION = '2025.08.24-01';
// Increment CACHE_VERSION to force old caches purge after embedded combined schedule changes.
const CACHE_VERSION = 'v20250824-01';
const RUNTIME_CACHE = `qlcv-runtime-${CACHE_VERSION}`;
const STATIC_CACHE = `qlcv-static-${CACHE_VERSION}`;
// Core shell assets (versioned via cache name) – keep minimal for fast install.
const CORE_ASSETS = [
  '/',
  '/index.html',
  '/pages/dashboard.html',
  '/assets/css/main.css',
  '/assets/css/dashboard.css',
  '/assets/css/assets.css',
  '/assets/css/documents.css',
  '/assets/css/staff.css',
  '/assets/css/schedules.css',
  '/assets/css/staff-modal.css',
  '/assets/css/tw-shim.css',
  '/assets/js/idb.js',
  '/assets/js/database.js',
  '/assets/js/storage.js',
  '/assets/js/auth.js',
  // (dashboard.js removed from precache to allow network-first updates)
  '/assets/js/documents.js',
  '/assets/js/schedules.js',
  '/assets/js/assets.js',
  '/assets/js/staff.js',
  '/assets/js/vendor/react/react.production.min.js',
  '/assets/js/vendor/react/react-dom.production.min.js',
  '/assets/js/vendor/chart.js/chart.umd.min.js',
  '/assets/js/vendor/xlsx/xlsx.full.min.js',
  '/assets/css/vendor/fontawesome.min.css',
  '/assets/images/logo-khoa-anninh.png',
  '/assets/images/favicon.png'
];

// Assets that can be cached on-demand when first requested (runtime).
// Kept implicit – we just add to RUNTIME_CACHE upon fetch.

// Helper: broadcast message to all controlled clients
async function broadcast(msg) {
  const clientsList = await self.clients.matchAll({ includeUncontrolled: true });
  clientsList.forEach(c => c.postMessage(msg));
}

// Helper: generate a manifest so page scripts can read fresh version quickly
async function writeManifest(cache) {
  const manifest = new Response(JSON.stringify({ version: APP_VERSION, ts: Date.now() }), { headers: { 'Content-Type': 'application/json' } });
  await cache.put('/app-version.json', manifest);
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const staticCache = await caches.open(STATIC_CACHE);
    // Precache core shell – tolerate individual failures
    await Promise.all(CORE_ASSETS.map(async (url) => {
      try {
        const res = await fetch(url, { cache: 'no-cache' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        await staticCache.put(url, res.clone());
      } catch (e) {
        console.warn('[SW] Skip core asset', url, e.message);
      }
    }));
    await writeManifest(staticCache);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => ![STATIC_CACHE, RUNTIME_CACHE].includes(k)).map(k => caches.delete(k)));
    await self.clients.claim();
    await broadcast({ type: 'SW_ACTIVATED', version: APP_VERSION });
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return; // only handle GET
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // ignore cross-origin

  // Guard: if a cached HTML accidentally matches a script URL, bypass cache
  if (req.destination === 'script') {
    event.respondWith((async () => {
      try {
        const net = await fetch(req, { cache: 'no-cache' });
        if (net && net.ok && (net.headers.get('Content-Type')||'').includes('javascript')) {
          const cache = await caches.open(STATIC_CACHE);
          cache.put(req, net.clone()).catch(()=>{});
          return net;
        }
        // fallback to cache only if content-type matches js
        const cached = await caches.match(req);
        if (cached && (cached.headers.get('Content-Type')||'').includes('javascript')) return cached;
        return new Response('// script unavailable', { status: 503, headers: { 'Content-Type': 'application/javascript' } });
      } catch (e) {
        const cached = await caches.match(req);
        if (cached) return cached;
        return new Response('// offline script missing', { status: 503, headers: { 'Content-Type': 'application/javascript' } });
      }
    })());
    return;
  }

  // Critical app logic scripts: always try network first so updates propagate even if cached early
  if (url.pathname === '/assets/js/dashboard.js' || url.pathname === '/assets/js/exams-react.js' || url.pathname.startsWith('/assets/js/')) {
    event.respondWith((async () => {
      try {
        // Try network first for JS bundles (bypass HTTP cache)
        const fresh = await fetch(req, { cache: 'no-cache', credentials: 'same-origin' });
        if (fresh && fresh.ok) {
          const cache = await caches.open(STATIC_CACHE);
          cache.put(req, fresh.clone()).catch(()=>{});
          return fresh;
        }
        // fall through to cached version
      } catch (e) {
        // network failed - serve cached if available
        const cached = await caches.match(req);
        if (cached) return cached;
        return new Response('// offline (no cached bundle)', { status: 503, headers: { 'Content-Type': 'application/javascript' } });
      }
    })());
    return;
  }

  // Network-first for HTML documents to detect updates quickly
  if (req.destination === 'document' || req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req, { cache: 'no-cache' });
        const cache = await caches.open(STATIC_CACHE);
        cache.put(req, fresh.clone());
        return fresh;
      } catch (e) {
        const cached = await caches.match(req);
        return cached || new Response('<h1>Offline</h1>', { headers: { 'Content-Type': 'text/html' } });
      }
    })());
    return;
  }

  // Static core assets: cache-first
  if (CORE_ASSETS.includes(url.pathname)) {
    event.respondWith((async () => {
      const cached = await caches.match(req);
      if (cached) return cached;
      try {
        const res = await fetch(req, { cache: 'no-cache' });
        const cache = await caches.open(STATIC_CACHE);
        cache.put(req, res.clone());
        return res;
      } catch (e) {
        return cached || Response.error();
      }
    })());
    return;
  }

  // Runtime assets (images, dynamic json, etc.): stale-while-revalidate
  event.respondWith((async () => {
    const cache = await caches.open(RUNTIME_CACHE);
    const cached = await cache.match(req);
    const fetchPromise = fetch(req).then(res => {
      cache.put(req, res.clone());
      return res;
    }).catch(() => undefined);
    return cached || fetchPromise || new Response('', { status: 504 });
  })());
});

// Listen for SKIP_WAITING command from page
self.addEventListener('message', (event) => {
  if (!event.data) return;
  if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
