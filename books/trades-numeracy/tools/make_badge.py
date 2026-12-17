#!/usr/bin/env python3
"""Write the Ferralith Learning badge used on the Trades Numeracy covers.

Output: source/brand/fl-badge.svg, view box 1800 x 1650 (the box the book styles
expect). The badge is the Ferralith Strata F mark above the words FERRALITH and
LEARNING, with the words converted to outlines (Inter, SIL OFL).

Run:  python3 tools/make_badge.py   (needs fontTools)
"""
import os
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, "..", "source", "brand", "fl-badge.svg"))
SEMI = "/usr/share/fonts/opentype/inter/Inter-SemiBold.otf"
MED = "/usr/share/fonts/opentype/inter/Inter-Medium.otf"

MARK = [
    (10, 7, 44, 12, "#262A29"), (10, 21, 16, 7, "#454A48"), (10, 30, 35, 9, "#B4552D"),
    (10, 41, 15, 7, "#636864"), (10, 50, 17, 7, "#80857F"),
]


def text(s, font, size, track, cx, baseline):
    f = TTFont(font)
    gs, cmap = f.getGlyphSet(), f.getBestCmap()
    sc = size / f["head"].unitsPerEm
    width = 0.0
    for i, ch in enumerate(s):
        width += gs[cmap[ord(ch)]].width * sc + (track * size if i < len(s) - 1 else 0)
    pen = SVGPathPen(gs)
    x = cx - width / 2
    for i, ch in enumerate(s):
        g = gs[cmap[ord(ch)]]
        g.draw(TransformPen(pen, (sc, 0, 0, -sc, x, baseline)))
        x += g.width * sc + (track * size if i < len(s) - 1 else 0)
    return pen.getCommands(), width


def main():
    s = 15.0
    dx = 900 - (10 + 54) / 2 * s
    dy = 70 - 7 * s
    body = "".join('<rect x="%g" y="%g" width="%g" height="%g" fill="%s"/>' % (dx + x * s, dy + y * s, w * s, h * s, c)
                   for x, y, w, h, c in MARK)
    d1, w1 = text("FERRALITH", SEMI, 250, 0.08, 900, 1240)
    assert w1 < 1760, w1
    d2, w2 = text("LEARNING", MED, 150, 0.34, 900, 1520)
    body += '<path d="%s" fill="#1F2221"/><path d="%s" fill="#B4552D"/>' % (d1, d2)
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1800 1650" role="img" '
           'aria-label="Ferralith Learning"><title>Ferralith Learning</title>%s</svg>\n') % body
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w") as fh:
        fh.write(svg)
    print("wrote", OUT, "word widths", round(w1), round(w2))


if __name__ == "__main__":
    main()
