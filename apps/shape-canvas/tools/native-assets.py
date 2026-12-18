#!/usr/bin/env python3
"""Source images for the store icons and splash screens, from the ferralith.com brand files.

Writes native/assets/ for `npx capacitor-assets generate`:
  icon-only.png        the Ferralith app icon, 1024 px with no transparency (App Store)
  icon-foreground.png  the Ferralith mark inside the central safe zone, transparent (Android adaptive icon)
  icon-background.png  basalt (Android adaptive icon)
  splash.png, splash-dark.png  the mark on basalt, 2732 px
and the web build's 1024 px icon and maskable icon (mark in the safe zone on basalt) into site/icons/.
"""
import os, subprocess, tempfile
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.normpath(os.path.join(HERE, ".."))
BRAND = os.path.normpath(os.path.join(APP, "..", "..", "..", "ferralith", "assets", "brand"))
OUT = os.path.join(APP, "native", "assets")
BASALT = (0x15, 0x11, 0x0E, 255)


def mark(px):
    """the dark-background Ferralith mark rendered px tall, transparent"""
    with tempfile.TemporaryDirectory() as d:
        p = os.path.join(d, "m.png")
        subprocess.run(["rsvg-convert", "-h", str(px), "-o", p, os.path.join(BRAND, "ferralith-mark-dark.svg")], check=True)
        return Image.open(p).convert("RGBA")


def centred(size, px, bg):
    im = Image.new("RGBA", (size, size), bg)
    m = mark(px)
    im.alpha_composite(m, ((size - m.width) // 2, (size - m.height) // 2))
    return im


def main():
    os.makedirs(OUT, exist_ok=True)
    icon = Image.open(os.path.join(BRAND, "png", "ferralith-app-icon-1024.png")).convert("RGB")
    icon.save(os.path.join(OUT, "icon-only.png"))
    # Android masks adaptive icons to the inner 66 percent, so the mark stays within about 55 percent
    centred(1024, 560, (0, 0, 0, 0)).save(os.path.join(OUT, "icon-foreground.png"))
    Image.new("RGB", (1024, 1024), BASALT[:3]).save(os.path.join(OUT, "icon-background.png"))
    splash = centred(2732, 640, BASALT).convert("RGB")
    splash.save(os.path.join(OUT, "splash.png"))
    splash.save(os.path.join(OUT, "splash-dark.png"))
    icons = os.path.join(APP, "site", "icons")
    os.makedirs(icons, exist_ok=True)
    icon.save(os.path.join(icons, "icon-1024.png"))
    # web maskable icon: the 80 percent safe circle holds the mark
    centred(512, 290, BASALT).convert("RGB").save(os.path.join(icons, "icon-maskable-512.png"))
    print("wrote", OUT, "and", icons)


if __name__ == "__main__":
    main()
