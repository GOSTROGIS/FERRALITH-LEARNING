#!/bin/sh
# Copy a demonstration-only build of the CNC workshop into the ferralith.com site repo at learning/cnc-demo/.
# The copy runs the projects in sequence and nothing else: the app screens, the offline install and the
# program downloads are not published. The full app ships separately.
# Usage: sh apps/cnc-workshop/tools/deploy_to_site.sh <ferralith site repo>
set -e
APP=$(cd "$(dirname "$0")/.." && pwd)
SITE="$1"
DEST="$SITE/learning/cnc-demo"
[ -f "$SITE/CNAME" ] || { echo "not the site repo: $SITE" >&2; exit 1; }
[ -f "$APP/site/training-projects-library.js" ] || { echo "build the CNC workshop first" >&2; exit 1; }
rm -rf "$SITE/learning/apps/cnc-workshop" "$DEST"
rmdir "$SITE/learning/apps" 2>/dev/null || true
mkdir -p "$DEST" && cp -R "$APP/site/." "$DEST/"
rm -rf "$DEST/programs/projects" "$DEST/sw.js" "$DEST/manifest.webmanifest" "$DEST/README.md" "$DEST/project-library.js"
python3 - "$DEST/index.html" <<'EOF'
import re, sys
p = sys.argv[1]; s = open(p, encoding="utf8").read()
def once(old, new):
    global s
    if s.count(old) != 1: sys.exit("demo build: %r found %d times" % (old[:60], s.count(old)))
    s = s.replace(old, new)
once('<script src="project-library.js"></script>\n', '')
once('<script src="embed.js"></script>', '<script>window.CNC_DEMO_ONLY = true;</script>\n<script src="embed.js"></script>')
s, n = re.subn(r'<link rel="manifest"[^>]*>', '', s)
s, m = re.subn(r"<script>if\('serviceWorker' in navigator.*?</script>", '', s)
if n != 1 or m != 1: sys.exit("demo build: manifest link %d, service worker script %d" % (n, m))
once('<meta name="viewport"', '<meta name="robots" content="noindex">\n<meta name="viewport"')
open(p, "w", encoding="utf8").write(s)
EOF
echo "copied $(find "$DEST" -type f | wc -l) files to $DEST"
