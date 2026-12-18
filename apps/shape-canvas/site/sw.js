// Offline cache for this app. The list and the cache name are written by package_pwa.py.
const CACHE = 'app-8db2d4880f36';
const FILES = ["./", "calculators/fx991esplusc/fx991esplusc.css", "calculators/fx991esplusc/fx991esplusc.js", "calculators/hpprime/hpprime.css", "calculators/hpprime/hpprime.js", "calculators/nspirecx2cas/g2-cas.js", "calculators/nspirecx2cas/nspirecx2cas.css", "calculators/nspirecx2cas/nspirecx2cas.js", "calculators/nspirecx2cas/vendor/nerdamer-prime/LICENSE-decimal.js.md", "calculators/nspirecx2cas/vendor/nerdamer-prime/all.min.js", "calculators/shared/infix-emit.js", "calculators/ti30xiis/ti30xiis.css", "calculators/ti30xiis/ti30xiis.js", "ferralith-theme.css", "fonts/archivo-latin-500-normal.woff2", "fonts/archivo-latin-600-normal.woff2", "fonts/archivo-latin-700-normal.woff2", "fonts/ibm-plex-mono-latin-400-normal.woff2", "fonts/ibm-plex-mono-latin-500-normal.woff2", "fonts/ibm-plex-mono-latin-600-normal.woff2", "fonts/ibm-plex-sans-latin-400-normal.woff2", "fonts/ibm-plex-sans-latin-500-normal.woff2", "fonts/ibm-plex-sans-latin-600-normal.woff2", "help.js", "icons/favicon.svg", "icons/icon-1024.png", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "index.html", "labels.js", "laws.js", "manifest.webmanifest", "mobile.css", "mobile.js", "placement.js", "solid3d.js", "vendor/three/addons/environments/RoomEnvironment.js", "vendor/three/three.module.min.js"];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())) });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())) });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(hit => hit || fetch(r).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); }
    return res;
  })));
});
