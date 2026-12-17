#!/usr/bin/env python3
"""Write the Ferralith Learning badge used by the books.

Output: source/brand/fl-badge.svg (Trades Numeracy) and the Skills for Success copy in
books/skills-for-success/source/assets/fl-badge.svg. View box 1800 x 1650, the box the
book styles expect. The badge is the 3D Strata F above the words FERRALITH and LEARNING,
drawn by the company brand builder (ferralith/_brand-src/build.py) with every id
starting fl- so the books can inline it on any page. Transparent, no plate.

Run:  python3 tools/make_badge.py   (needs fontTools and the ferralith site repository beside this one)
"""
import importlib.util, os

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.normpath(os.path.join(HERE, "..", "..", ".."))
BRAND = os.path.normpath(os.path.join(REPO, "..", "ferralith", "_brand-src", "build.py"))
OUTS = [os.path.normpath(os.path.join(HERE, "..", "source", "brand", "fl-badge.svg")),
        os.path.join(REPO, "books", "skills-for-success", "source", "assets", "fl-badge.svg")]


def main():
    spec = importlib.util.spec_from_file_location("brand", BRAND)
    br = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(br)
    svg = br.learning_badge_svg(p="fl-", plate=False)
    for out in OUTS:
        os.makedirs(os.path.dirname(out), exist_ok=True)
        with open(out, "w") as fh:
            fh.write(svg)
        print("wrote", out, len(svg), "bytes")


if __name__ == "__main__":
    main()
