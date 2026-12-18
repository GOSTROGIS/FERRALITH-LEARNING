#!/usr/bin/env python3
"""Copy the web build (apps/shape-canvas/site) into native/www for Capacitor.

The native copy differs from the website in three ways:
  - no service worker, because the app's files ship inside the app and a cached worker would keep serving
    old files after an app update
  - no web manifest, because the stores use the native icons and names
  - native-bridge.js loads first, so saving, exports, drawings and presenter mode work in a native web view
Run after apps/shape-canvas/build.sh, then `npx cap sync` in native/.
"""
import os, re, shutil, sys

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.normpath(os.path.join(HERE, ".."))
SITE, WWW = os.path.join(APP, "site"), os.path.join(APP, "native", "www")


def main():
    if not os.path.isfile(os.path.join(SITE, "index.html")):
        sys.exit("build the web app first: sh apps/shape-canvas/build.sh ...")
    if os.path.isdir(WWW):
        shutil.rmtree(WWW)
    shutil.copytree(SITE, WWW, ignore=shutil.ignore_patterns("sw.js", "manifest.webmanifest"))
    shutil.copy(os.path.join(APP, "src", "native-bridge.js"), os.path.join(WWW, "native-bridge.js"))
    p = os.path.join(WWW, "index.html")
    s = open(p, encoding="utf8").read()
    s, n1 = re.subn(r"<script>if\('serviceWorker' in navigator.*?</script>", "", s, count=1, flags=re.S)
    s, n2 = re.subn(r'<link rel="manifest" href="manifest\.webmanifest">', "", s, count=1)
    head = "<head><meta charset=utf8>"
    n3 = s.count(head)
    s = s.replace(head, head + '<script src="native-bridge.js"></script>', 1)
    if (n1, n2, n3) != (1, 1, 1):
        sys.exit("page head changed (service worker %d, manifest %d, head %d): check it by hand" % (n1, n2, n3))
    open(p, "w", encoding="utf8").write(s)
    print("wrote", WWW, sum(len(f) for _, _, f in os.walk(WWW)), "files")


if __name__ == "__main__":
    main()
