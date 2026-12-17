#!/usr/bin/env python3
"""Build the Ferralith Learning edition of Shape Canvas from the legacy single-file build.

Usage:  python3 apps/shape-canvas/tools/rebrand.py <legacy shape-canvas folder>
Reads <folder>/index.html and <folder>/solid3d.js, writes apps/shape-canvas/site/ with the
Ferralith Learning badge and names, renamed storage keys and clipboard formats, the book
palette, and three.js loaded from site/vendor/three/ so the app has no outside paths.
Every rule must match at least once, so a changed source stops the build instead of
leaving old names behind. Legacy names are assembled from parts so this file has none.
"""
import os, re, shutil, sys

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.normpath(os.path.join(HERE, ".."))
REPO = os.path.normpath(os.path.join(APP, "..", ".."))
OUT = os.path.join(APP, "site")
BADGE = os.path.join(REPO, "books", "trades-numeracy", "source", "brand", "fl-badge.svg")

ORG, BADGE_ID, S4S = "AC" + "CESS", "is" + "4s", "Skills" + "4Success"
OLD_FULL = ORG + " Indigenous " + S4S
OWNER_DIR = "gab" + "riels-study"
A = ORG.lower()   # the legacy preset and key word

RECOLOUR = {"#D2181F": "#C25A2C", "#C60016": "#B4552D", "#940010": "#7F3A1E", "#DD6673": "#D9946E",
            "#A30012": "#9A4524", "#FAE8E9": "#F8EDE6", "#F2BABC": "#EDC6B0", "#B5141B": "#9A4524"}

# (old, new, expected minimum count). Ordered: longer phrases before their parts.
RULES = [
    ("<title>" + ORG + " Shape Canvas</title>", "<title>Shape Canvas · Ferralith Learning</title>", 1),
    (ORG + " Shape Canvas", "Ferralith Shape Canvas", 2),
    (ORG + " Shape Engine", "Ferralith Shape Engine", 1),
    (OLD_FULL, "Ferralith Learning", 2),
    ("/* the brand name, from hub/" + BADGE_ID + ".py (built in) */", "/* the brand name */", 1),
    ("/* the brand: its name from build.py (hub/" + BADGE_ID + ".py), and the " + BADGE_ID.upper()
     + " badge copied from the page's one hidden symbol",
     "/* the brand: its name, and the Ferralith Learning badge copied from the page's one hidden symbol", 1),
    ("except the " + BADGE_ID.upper() + " badge", "except the brand badge", 1),
    (BADGE_ID + "-mark", "fl-mark", 2),
    (A + ": { name: '" + ORG + " default', short: '" + ORG + " default'", "standard: { name: 'Standard', short: 'Standard'", 1),
    ("(objs[0].look ? '' : '" + A + "')", "(objs[0].look ? '' : 'standard')", 1),
    ("['" + A + "', 'blueprint', 'print-iso', 'print-asme']", "['standard', 'blueprint', 'print-iso', 'print-asme']", 1),
    ('data-sty-preset="' + A + '">Back to the ' + ORG + ' default', 'data-sty-preset="standard">Back to the standard style', 1),
    ("p === '" + A + "' ? 'Back to the " + ORG + " default.'", "p === 'standard' ? 'Back to the standard style.'", 1),
    (ORG + " default (about 0.6 mm)", "Standard (about 0.6 mm)", 1),
    ("'" + ORG + " default'", "'Standard'", 3),
    ("'" + ORG + " gold'", "'Gold'", 1),
    ("Pieces start in the " + ORG + " colours.", "Pieces start in the standard colours.", 1),
    ("fixed " + ORG + " colours", "fixed standard colours", 1),
    ("in " + ORG + " gold with " + ORG + " ink", "in brand gold with brand ink", 1),
    ("the " + ORG + " reds", "the brand reds", 1),
    ("the " + ORG + " dark colours", "the standard dark colours", 1),
    (A + "-shape-canvas", "ferralith-shape-canvas", 10),
    (A + "-calc-model", "ferralith-calc-model", 2),
    (A + "-ti30-play-v1", "ferralith-ti30-play-v1", 1),
]


def badge_symbol():
    svg = open(BADGE, encoding="utf8").read()
    inner = re.sub(r"^<svg[^>]*>", "", svg).replace("</svg>", "")
    inner = re.sub(r"<title>.*?</title>", "", inner)
    # a white panel behind the badge keeps it readable on the dark theme, as the old badge's white disc did
    return ('<symbol id="fl-mark" viewBox="0 0 1800 1650"><g><rect x="20" y="20" width="1760" height="1610" '
            'rx="140" fill="#FFFFFF"/>' + inner + '</g></symbol>')


def loader(s):
    a = s.index("<!-- solid3d -->")
    b = s.index("<!-- /solid3d -->")
    old = s[a:b]
    if OWNER_DIR not in old:
        sys.exit("solid3d loader changed: check it by hand")
    new = old
    new = re.sub(r"/\* Shape Canvas: the 3D model card.*?\*/",
                 "/* Shape Canvas: the 3D model card for the selected solid (solid3d.js beside this page, which also carries its styles).\n"
                 "   It needs WebGL and the page served over http(s), with three.js in vendor/three/ beside this page.\n"
                 "   Opened as a single downloaded file, the canvas works as before and the card stays away. */",
                 new, count=1, flags=re.S)
    new = re.sub(r"  var ROOT = new URL\('\.\./\.\./\.\./', location\.href\)\.href;[^\n]*\n  var THREE_DIR = ROOT \+ '[^']*';",
                 "  var THREE_DIR = new URL('vendor/three/', location.href).href;", new, count=1)
    if OWNER_DIR in new or "ROOT" in new:
        sys.exit("solid3d loader not rewritten")
    return s[:a] + new + s[b:]


def main():
    src = sys.argv[1] if len(sys.argv) > 1 else sys.exit(__doc__)
    s = open(os.path.join(src, "index.html"), encoding="utf8").read()
    a = s.index('<symbol id="' + BADGE_ID + '-mark"')
    b = s.index("</symbol>", a) + len("</symbol>")
    s = s[:a] + badge_symbol() + s[b:]
    s = loader(s)
    for old, new, n in RULES:
        # a space in a rule matches any run of whitespace, since comments wrap across lines
        rx = re.compile(re.escape(old).replace(r"\ ", r"\s+"))
        s, c = rx.subn(lambda m: new, s)
        if c < n:
            sys.exit("rule matched %d < %d: %r" % (c, n, old[:80]))
    for old, new in RECOLOUR.items():
        s = re.sub(re.escape(old), new, s, flags=re.I)
    # touch screens: no keyboard popping up over the library when it opens
    focus = "setTimeout(function () { $('lib-search').focus(); }, 60);"
    if s.count(focus) != 1:
        sys.exit("library focus call changed: check it by hand")
    s = s.replace(focus, "if (!W.matchMedia('(pointer: coarse)').matches) " + focus)
    # the mobile layer, after the page's own styles and scripts so it takes precedence
    tail = "<!-- /solid3d -->\n</body></html>"
    if not s.rstrip().endswith(tail):
        sys.exit("page end changed: check it by hand")
    s = s.rstrip()[:-len(tail)] + ('<!-- /solid3d -->\n<link rel="stylesheet" href="mobile.css">'
                                   '<script src="mobile.js"></script>\n</body></html>\n')
    js = open(os.path.join(src, "solid3d.js"), encoding="utf8").read()
    for old, new in RECOLOUR.items():
        js = re.sub(re.escape(old), new, js, flags=re.I)
    if os.path.isdir(OUT):
        shutil.rmtree(OUT)
    os.makedirs(os.path.join(OUT, "vendor", "three", "addons", "environments"))
    open(os.path.join(OUT, "index.html"), "w", encoding="utf8").write(s)
    open(os.path.join(OUT, "solid3d.js"), "w", encoding="utf8").write(js)
    for f in ("mobile.css", "mobile.js"):
        shutil.copy(os.path.join(APP, "src", f), os.path.join(OUT, f))
    print("wrote", OUT)


if __name__ == "__main__":
    main()
