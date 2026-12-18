#!/usr/bin/env python3
"""Make a Ferralith Learning web app self-contained and installable.

Usage:  python3 apps/tools/package_pwa.py <site folder> "<app name>" "<short name>" "<description>" [skip,prefixes] [own-fonts]
In <site folder>/index.html it replaces Google Fonts links with local copies in fonts/
(also inside pages embedded as strings, which load the fonts from the same folder),
adds the manifest, icons, theme colour and a service-worker registration, then writes
manifest.webmanifest, icons/, fonts/ and sw.js. The service worker precaches every file
in the folder under a cache named for their content hash, so each new build replaces
the old cache and the app works offline after its first visit. Folders named in the
optional fifth argument (comma separated) are not precached: their files are cached
the first time they are opened. With own-fonts as the sixth argument the app keeps the
fonts it already carries and no Google Fonts link is expected.
"""
import hashlib, json, os, re, shutil, sys

FONTS = "/tmp/fonts"
REPO = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
ICONS = os.path.normpath(os.path.join(REPO, "..", "ferralith", "assets", "brand", "png"))
FACES = [  # family, weight, fontsource package folder, file
    ("Archivo", 500, "fontsource-archivo-5.3.1", "archivo-latin-500-normal.woff2"),
    ("Archivo", 600, "fontsource-archivo-5.3.1", "archivo-latin-600-normal.woff2"),
    ("Archivo", 700, "fontsource-archivo-5.3.1", "archivo-latin-700-normal.woff2"),
    ("IBM Plex Sans", 400, "fontsource-ibm-plex-sans-5.3.1", "ibm-plex-sans-latin-400-normal.woff2"),
    ("IBM Plex Sans", 500, "fontsource-ibm-plex-sans-5.3.1", "ibm-plex-sans-latin-500-normal.woff2"),
    ("IBM Plex Sans", 600, "fontsource-ibm-plex-sans-5.3.1", "ibm-plex-sans-latin-600-normal.woff2"),
    ("IBM Plex Mono", 400, "fontsource-ibm-plex-mono-5.3.2", "ibm-plex-mono-latin-400-normal.woff2"),
    ("IBM Plex Mono", 500, "fontsource-ibm-plex-mono-5.3.2", "ibm-plex-mono-latin-500-normal.woff2"),
    ("IBM Plex Mono", 600, "fontsource-ibm-plex-mono-5.3.2", "ibm-plex-mono-latin-600-normal.woff2"),
]
SW = """// Offline cache for this app. The list and the cache name are written by package_pwa.py.
const CACHE = '%s';
const FILES = %s;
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
"""


def main():
    site, name, short, desc = sys.argv[1:5]
    skip = [x for x in (sys.argv[5].split(",") if len(sys.argv) > 5 else []) if x]
    own_fonts = len(sys.argv) > 6 and sys.argv[6] == "own-fonts"
    page = os.path.join(site, "index.html")
    s = open(page, encoding="utf8").read()
    # local fonts in place of Google Fonts
    s, n = re.subn(r'\s*<link rel="preconnect" href="https://fonts\.(googleapis|gstatic)\.com"[^>]*>', "", s)
    css = "".join("@font-face{font-family:'%s';font-style:normal;font-weight:%d;font-display:swap;src:url(fonts/%s) format('woff2')}"
                  % (fam, w, f) for fam, w, _, f in FACES)
    s, m = re.subn(r'<link rel="stylesheet" href="https://fonts\.googleapis\.com/css2\?[^"]*">', "<style>%s</style>" % css, s)
    if m != (0 if own_fonts else 1):
        sys.exit("expected %d Google Fonts stylesheet, found %d" % (0 if own_fonts else 1, m))
    # the same inside pages carried as JavaScript strings (quotes escaped, </ written <\\/)
    s, e1 = re.subn(r'(?:\\n)?<link rel=\\"preconnect\\" href=\\"https://fonts\.(?:googleapis|gstatic)\.com\\"(?: crossorigin)?>', "", s)
    esc_css = "<style>%s<\\/style>" % css.replace('"', '\\"')
    s, e2 = re.subn(r'<link (?:rel=\\"stylesheet\\" )?href=\\"https://fonts\.googleapis\.com/css2\?[^"\\]*\\"(?: rel=\\"stylesheet\\")?>',
                    lambda mm: esc_css, s)
    if "fonts.googleapis.com" in s or "fonts.gstatic.com" in s:
        sys.exit("Google Fonts references remain after packaging")
    if not own_fonts:
        os.makedirs(os.path.join(site, "fonts"), exist_ok=True)
        for _, _, pkg, f in FACES:
            shutil.copy(os.path.join(FONTS, pkg, "files", f), os.path.join(site, "fonts", f))
        shutil.copy(os.path.join(FONTS, "fontsource-archivo-5.3.1", "LICENSE"), os.path.join(site, "fonts", "OFL-archivo.txt"))
        shutil.copy(os.path.join(FONTS, "fontsource-ibm-plex-sans-5.3.1", "LICENSE"), os.path.join(site, "fonts", "OFL-ibm-plex.txt"))
    # icons
    os.makedirs(os.path.join(site, "icons"), exist_ok=True)
    for px in (180, 192, 512):
        shutil.copy(os.path.join(ICONS, "ferralith-app-icon-%d.png" % px), os.path.join(site, "icons", "icon-%d.png" % px))
    shutil.copy(os.path.join(ICONS, "..", "favicon.svg"), os.path.join(site, "icons", "favicon.svg"))
    head = ('<meta name="theme-color" content="#15110e"><meta name="description" content="%s">'
            '<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icons/favicon.svg" type="image/svg+xml">'
            '<link rel="apple-touch-icon" href="icons/icon-180.png">'
            "<script>if('serviceWorker' in navigator&&/^https?:/.test(location.protocol)&&!/[?&]embed=1/.test(location.search))"
            "addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){})})</script>") % desc
    s, k = re.subn(r'(<meta name=viewport[^>]*>|<meta name="viewport"[^>]*>)', lambda mm: mm.group(1) + head, s, count=1)
    if k != 1:
        sys.exit("no viewport meta to anchor the head tags")
    open(page, "w", encoding="utf8").write(s)
    manifest = {"name": name, "short_name": short, "description": desc, "start_url": "./", "scope": "./",
                "display": "standalone", "background_color": "#15110e", "theme_color": "#15110e",
                "icons": [{"src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png"},
                          {"src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png"},
                          {"src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]}
    # an app with its own store icons (Shape Canvas) adds the 1024 px icon and a maskable icon with the mark in the safe zone
    if os.path.isfile(os.path.join(site, "icons", "icon-maskable-512.png")):
        manifest["icons"][2]["src"] = "icons/icon-maskable-512.png"
    if os.path.isfile(os.path.join(site, "icons", "icon-1024.png")):
        manifest["icons"].insert(2, {"src": "icons/icon-1024.png", "sizes": "1024x1024", "type": "image/png"})
    json.dump(manifest, open(os.path.join(site, "manifest.webmanifest"), "w"), indent=1)
    files, h = ["./"], hashlib.sha256()
    for root, _, fs in os.walk(site):
        for f in sorted(fs):
            if f == "sw.js" or f.endswith(".txt") or f == "LICENSE":
                continue
            p = os.path.join(root, f)
            rel = os.path.relpath(p, site).replace(os.sep, "/")
            if any(rel.startswith(x) for x in skip):
                continue
            files.append(rel)
            h.update(rel.encode()); h.update(open(p, "rb").read())
    open(os.path.join(site, "sw.js"), "w").write(SW % ("app-" + h.hexdigest()[:12], json.dumps(sorted(files))))
    print("packaged %s: %d files cached" % (site, len(files)))


if __name__ == "__main__":
    main()
