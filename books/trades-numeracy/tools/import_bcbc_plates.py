#!/usr/bin/env python3
"""Copy the BCBC Part 9 plates the Trades Numeracy chapters cite into this edition.

Usage:  python3 tools/import_bcbc_plates.py SOURCE_PLATES_DIR

SOURCE_PLATES_DIR is the original plate folder (one sub-folder per Section,
files named <Article>.svg). Only the Articles that the chapter and exercise
files quote are copied. Each copy is rebranded for Ferralith Learning:

- the title-bar logo is replaced with the 3D Strata F (drawn by ferralith/_brand-src/build.py),
- the embedded content-credential metadata is removed,
- the footer credit line names Ferralith Learning,
- the accent reds are replaced with Ferralith rust tones.

Output goes to programs/carpentry/bcbc-part-9/<Section>/<Article>.svg, the
path the book engine (source/book/engine/plates.js) reads.
"""
import importlib.util, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
EDITION = os.path.normpath(os.path.join(HERE, ".."))
BOOK = os.path.join(EDITION, "source", "book")
OUT = os.path.join(EDITION, "programs", "carpentry", "bcbc-part-9")

RECOLOUR = {"#C60016": "#B4552D", "#8A0010": "#7F3A1E", "#D2181F": "#CF6A36",
            # the gold family to goethite and ochre (Ferralith earth and ferrous palette)
            "#FFBC00": "#DDB15A", "#FFD766": "#E8C27A", "#FFEBB2": "#F1DDB0", "#FFF8E6": "#FAF3E4",
            "#BF8D00": "#A8742A", "#1A1A1A": "#1A1512", "#4A4E54": "#4B4F52", "#F4F5F6": "#F3EEE9"}

_BRAND = os.path.normpath(os.path.join(EDITION, "..", "..", "..", "ferralith", "_brand-src", "build.py"))
_spec = importlib.util.spec_from_file_location("brand", _BRAND)
BR = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(BR)


def cited_articles():
    nums = set()
    for sub in ("chapters", "exercises", "engine"):
        d = os.path.join(BOOK, sub)
        for f in os.listdir(d):
            if f.endswith(".js"):
                nums |= set(re.findall(r"'(9\.\d+\.\d+\.\d+)'", open(os.path.join(d, f), encoding="utf8").read()))
    return sorted(nums, key=lambda n: [int(p) for p in n.split(".")])


def logo(x, y, w, h):
    side = min(w, h)
    ox = x + w - side
    oy = y + (h - side) / 2
    mx, my, mw, mh = BR.MARK_BOX
    return ('<svg x="%.2f" y="%.2f" width="%.2f" height="%.2f" viewBox="%g %g %g %g" role="img" '
            'aria-label="Ferralith Learning"><defs>%s</defs>%s</svg>') % (
        ox, oy, side, side, mx, my, mw, mh, BR.defs("pl", "light"), BR.f_body("light", p="pl", detail=False))


def rebrand(s):
    s = re.sub(r"<metadata>.*?</metadata>", "", s, flags=re.S)
    s = re.sub(r'\s+xmlns:c2pa="[^"]*"', "", s)
    first = s.index("<svg")
    i = s.find("<svg", first + 4)
    count = 0
    while i > 0:
        end = s.index("</svg>", i) + 6
        open_tag = re.match(r"<svg\b[^>]*>", s[i:]).group(0)
        a = lambda k: float(re.search(r'\s%s="([^"]*)"' % k, open_tag).group(1))
        new = logo(a("x"), a("y"), a("width"), a("height"))
        s = s[:i] + new + s[end:]
        count += 1
        i = s.find("<svg", i + len(new))
    # the footer credit: whatever follows the fixed phrase becomes the imprint name
    s, k = re.subn(r"(imperial in brackets converted \u00b7 )[^<]*(</text>)", r"\1Ferralith Learning\2", s)
    if k != 1:
        sys.exit("expected one footer credit line, found %d" % k)
    for old, new in RECOLOUR.items():
        s = re.sub(re.escape(old), new, s, flags=re.I)
    return s, count


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    src = sys.argv[1]
    done = []
    for num in cited_articles():
        sec = ".".join(num.split(".")[:2])
        f = os.path.join(src, sec, num + ".svg")
        if not os.path.exists(f):
            print("no plate for", num)
            continue
        s, n = rebrand(open(f, encoding="utf8").read())
        if n != 1:
            sys.exit("expected one title-bar logo in %s, found %d" % (num, n))
        os.makedirs(os.path.join(OUT, sec), exist_ok=True)
        with open(os.path.join(OUT, sec, num + ".svg"), "w", encoding="utf8") as fh:
            fh.write(s)
        done.append(num)
    print("copied %d plates: %s" % (len(done), " ".join(done)))


if __name__ == "__main__":
    main()
