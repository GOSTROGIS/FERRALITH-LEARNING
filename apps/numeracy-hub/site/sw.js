// Offline cache for this app. The list and the cache name are written by package_pwa.py.
const CACHE = 'app-161613632fc8';
const FILES = ["./", "brand/ferralith-learning-badge.svg", "exam-textbook-geometry.js", "exam-textbook.js", "fabrication/study-guides/guide.css", "fabrication/study-guides/index.html", "fabrication/study-guides/lesson-01-tape-and-fractions.html", "fabrication/study-guides/lesson-02-decimals-of-a-foot.html", "fabrication/study-guides/lesson-03-circles.html", "fabrication/study-guides/lesson-04-mean-diameter-and-stretch-out.html", "fabrication/study-guides/lesson-05-area.html", "fabrication/study-guides/lesson-06-plate-mass.html", "fabrication/study-guides/lesson-07-formed-plate.html", "fabrication/study-guides/lesson-08-pythagoras-and-trusses.html", "fabrication/study-guides/lesson-09-tanks.html", "fabrication/study-guides/lesson-10-parallel-line-development.html", "ferralith-brand.css", "ferralith-brand.js", "fonts/archivo-latin-500-normal.woff2", "fonts/archivo-latin-600-normal.woff2", "fonts/archivo-latin-700-normal.woff2", "fonts/ibm-plex-mono-latin-400-normal.woff2", "fonts/ibm-plex-mono-latin-500-normal.woff2", "fonts/ibm-plex-mono-latin-600-normal.woff2", "fonts/ibm-plex-sans-latin-400-normal.woff2", "fonts/ibm-plex-sans-latin-500-normal.woff2", "fonts/ibm-plex-sans-latin-600-normal.woff2", "hvac-lab/circuits.html", "hvac-lab/circuits.js", "hvac-lab/index.html", "hvac-lab/lab.css", "hvac-lab/pumps.js", "icons/favicon.svg", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png", "index.html", "manifest.webmanifest", "shared/project.css", "shared/site.css", "shared/study.css"];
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
