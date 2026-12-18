#!/bin/sh
# Copy a watch-only demonstration of Shape Canvas into the ferralith.com site repo at learning/shape-canvas-demo/.
# The copy plays through the shapes by itself and takes no input. The offline install, the app manifest and saving
# are left out, and nothing is kept in the browser. The full app ships separately.
# Usage: sh apps/shape-canvas/tools/deploy_demo.sh <ferralith site repo>
set -e
APP=$(cd "$(dirname "$0")/.." && pwd)
SITE="$1"
DEST="$SITE/learning/shape-canvas-demo"
[ -f "$SITE/CNAME" ] || { echo "not the site repo: $SITE" >&2; exit 1; }
[ -f "$APP/site/index.html" ] || { echo "build Shape Canvas first" >&2; exit 1; }
rm -rf "$DEST"
mkdir -p "$DEST" && cp -R "$APP/site/." "$DEST/"
rm -rf "$DEST/sw.js" "$DEST/manifest.webmanifest" "$DEST/README.md"
cp "$APP/src/demo.js" "$APP/src/demo.css" "$DEST/"
python3 - "$DEST/index.html" <<'PY'
import re, sys
p = sys.argv[1]; s = open(p, encoding="utf8").read()
def once(old, new):
    global s
    if s.count(old) != 1: sys.exit("demo build: %r found %d times" % (old[:60], s.count(old)))
    s = s.replace(old, new)
s, n = re.subn(r'<link rel="manifest"[^>]*>', '', s)
s, m = re.subn(r"<script>\s*if\s*\('serviceWorker' in navigator.*?</script>", '', s, flags=re.S)
if n != 1 or m != 1: sys.exit("demo build: manifest link %d, service worker script %d" % (n, m))
# nothing is kept: the browser storage the app writes to is replaced by one that forgets
guard = ('<script>window.SC_DEMO_ONLY = true;(function(){var m={};var f={getItem:function(k){return k in m?m[k]:null},'
         'setItem:function(k,v){m[k]=String(v)},removeItem:function(k){delete m[k]},clear:function(){m={}},key:function(i){return Object.keys(m)[i]||null},'
         'get length(){return Object.keys(m).length}};try{Object.defineProperty(window,"localStorage",{value:f,configurable:true})}catch(e){}})();</script>')
once('<meta charset=utf8>', '<meta charset=utf8>' + guard + '<meta name="robots" content="noindex">')
# the demo goes in last, after the calculator modules, so they are registered before it starts
once('\n</body></html>', '<link rel="stylesheet" href="demo.css"><script src="demo.js"></script>\n</body></html>')
open(p, "w", encoding="utf8").write(s)
PY
echo "copied $(find "$DEST" -type f | wc -l) files to $DEST"
