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
SITE_BRAND = os.path.join(REPO, "..", "ferralith", "assets", "brand")   # the ferralith.com repo beside this one

ORG, BADGE_ID, S4S = "AC" + "CESS", "is" + "4s", "Skills" + "4Success"
OLD_FULL = ORG + " Indigenous " + S4S
OWNER_DIR = "gab" + "riels-study"
A = ORG.lower()   # the legacy preset and key word

RECOLOUR = {"#D2181F": "#C4602B", "#C60016": "#9E3B22", "#940010": "#6E2A1A", "#DD6673": "#D9946E",
            "#A30012": "#9E3B22", "#FAE8E9": "#F8EDE6", "#F2BABC": "#EDC6B0", "#B5141B": "#9E3B22",
            # Ferralith earth and ferrous palette, the same map as the Numeracy Hub build
            "#FFBC00": "#DDB15A", "#FFD766": "#E8C27A", "#FFEBB2": "#F1DDB0", "#FFF8E6": "#FAF3E4",
            "#BF8D00": "#A8742A", "#FFE08A": "#ECCB86", "#FFE7A3": "#EFD59E", "#4A3C14": "#4A3519",
            "#5A4716": "#5A4020", "#2B2412": "#2B2016", "#3A3020": "#3A2A1C", "#2C2414": "#2C2018",
            "#16338C": "#3F5563", "#102364": "#2D3F4A", "#DDE8FF": "#DCE3E6", "#99C8EE": "#A9B8C0",
            "#1A1A1A": "#1A1512", "#4A4E54": "#4B4F52", "#F4F5F6": "#F3EEE9", "#E5E7E9": "#E5E0DA",
            "#EEF0F2": "#F1ECE6", "#D9DCE0": "#DDD6CE", "#8E9298": "#8D989C",
            "#E47479": "#C9705A", "#F08F93": "#D9946E", "#F7B9BC": "#EDC6B0", "#F6C6C9": "#EDC6B0",
            "#FDECEE": "#F8EDE6", "#9E1217": "#9E3B22", "#3A1517": "#3A1A12", "#07081A": "#15110E"}

# The same colours written as rgb(): gold, the old red, the old focus blue and the cool ink.
RECOLOUR_RGB = {("255", "188", "0"): ("221", "177", "90"), ("210", "24", "31"): ("196", "96", "43"),
                ("0", "95", "204"): ("63", "85", "99"), ("26", "26", "26"): ("26", "21", "18")}


def recolour_rgb(s):
    for a, b in RECOLOUR_RGB.items():
        s = re.sub(r"(rgba?\(\s*)%s(\s*[,)])" % r"\s*,\s*".join(a), lambda m: m.group(1) + ", ".join(b) + m.group(2), s)
    return s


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


def header_marks():
    """The Ferralith mark from ferralith.com, a dark and a light version, for the app header (exports keep the badge)."""
    out = []
    for tone in ("dark", "light"):
        svg = open(os.path.join(SITE_BRAND, "ferralith-mark-%s.svg" % tone), encoding="utf8").read().strip()
        svg = re.sub(r"<title>.*?</title>", "", svg)
        svg = svg.replace('id="fm', 'id="hm%s' % tone[0]).replace("url(#fm", "url(#hm%s" % tone[0])
        svg = re.sub(r'^<svg xmlns="http://www.w3.org/2000/svg" (viewBox="[^"]+") width="[^"]+" height="[^"]+" role="img" aria-label="Ferralith">',
                     r'<svg class="lockup lockup-%s" \1 role="img" aria-label="Ferralith Learning">' % tone, svg)
        if not svg.startswith('<svg class="lockup') or 'id="fm' in svg:
            sys.exit("site mark changed: check it by hand")
        out.append(svg)
    return "".join(out)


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
    s = recolour_rgb(s)
    lock = '<svg class="lockup" viewBox="0 0 1800 1650" role="img" aria-label="Ferralith Learning"><use href="#fl-mark"/></svg>'
    if s.count(lock) != 1:
        sys.exit("header lockup changed: check it by hand")
    s = s.replace(lock, header_marks())
    # touch screens: no keyboard popping up over the library when it opens
    focus = "setTimeout(function () { $('lib-search').focus(); }, 60);"
    if s.count(focus) != 1:
        sys.exit("library focus call changed: check it by hand")
    s = s.replace(focus, "if (!W.matchMedia('(pointer: coarse)').matches) " + focus)
    # Escape leaves presenter mode even when focus sits on a button (the Present button itself): without element
    # fullscreen, as in the iPad app, nothing else would catch it. Typing in a field still keeps Escape.
    esc = "    if (controlTarget(e.target)) return;\n    if (e.key === 'Escape') {\n      if (S.presenter) { SC.A.presenter(false); return; }"
    if s.count(esc) != 1:
        sys.exit("presenter Escape handling changed: check it by hand")
    s = s.replace(esc, "    if (e.key === 'Escape' && S.presenter && !typing(e.target)) { SC.A.presenter(false); return; }\n" + esc)
    # inverse trig (sin⁻¹, cos⁻¹, tan⁻¹ of a bracket) in the calculator key builder, so every angle row in the
    # Formulas tab can be run on the calculator. The calculators already have these keys (2nd SIN, COS, TAN).
    INV = [
        ("      if (m) { toks.push({ t: 'trig', f: m[1], v: parseFloat(m[2]), s: m[2] }); i += m[0].length; continue; }\n",
         "      m = s.slice(i).match(/^(sin|cos|tan)⁻¹/);\n"
         "      if (m) { toks.push({ t: 'inv', f: 'a' + m[1] }); i += m[0].length; continue; }\n"),
        ("      if (t.t === 'trig') return { trig: t.f, n: t.v, s: t.s };\n",
         "      if (t.t === 'inv') { if (peek() !== '(') throw new Error('Missing ('); p++; var ie = expr(); if (peek() !== ')') throw new Error('Missing )'); p++; return { inv: t.f, a: { paren: ie } }; }\n"),
        ("    if (n.trig) return Math[n.trig](n.n * D2R);\n",
         "    if (n.inv) return Math[n.inv](ev(n.a)) / D2R;\n"),
        ("    if (n.trig) return n.s + ' ' + TRK[n.trig];\n",
         "    if (n.inv) return infix(n.a) + ' ' + INVK[n.inv];\n"),
        ("    if (leaf(n) || n.trig) return infix(n);\n",
         "    if (n.inv) return mem(n.a, slot) + ' ' + INVK[n.inv];\n"),
        ("  var TRK = { sin: 'SIN', cos: 'COS', tan: 'TAN' };\n",
         "  var INVK = { asin: '2nd SIN', acos: '2nd COS', atan: '2nd TAN' };\n"),
    ]
    for old, add in INV:
        if s.count(old) != 1:
            sys.exit("calculator key builder changed: check the inverse trig patch by hand")
        s = s.replace(old, old + add)
    # more shapes inside the shape engine (src/engine-shapes.js), registered with the engine's own reg() just before
    # its public API is made, so every part of the app sees them like the shapes that were there before
    api_at = "  var api = {\n    version: '1.0.0',\n"
    if s.count(api_at) != 1:
        sys.exit("shape engine API changed: check the added shapes by hand")
    s = s.replace(api_at, open(os.path.join(APP, "src", "engine-shapes.js"), encoding="utf8").read() + api_at)
    # labels (src/labels.js) and placement (src/placement.js): small hooks into the canvas
    HOOKS = [
        ("    return S.labelScale * Math.round(U.clamp(0.8 / S.z, 1, 2.4) * 5) / 5;\n",
         "    if (SC.Lbl) return SC.Lbl.ls(S);\n", "before"),
        ("labelScale: lsShown, inch: inchFn(), exact: inchFn() ? exactFn(o) : null });",
         "labelScale: lsShown, inch: inchFn(), exact: inchFn() ? exactFn(o) : null, derived: SC.Lbl ? SC.Lbl.derived(o) : undefined });", "replace"),
        ("    if (SC.Sn) h += SC.Sn.pageSec()\n",
         "    if (SC.Lbl) h += SC.Lbl.pageSec()\n", "after"),
        ("    /* a piece dropped on a drawing sheet is drawn at the sheet's scale */\n    var onSheet = SC.Sh ? SC.Sh.settle([o]).length : 0\n",
         "    if (fromKey && SC.Place && o && o.type === 'shape') SC.Place.beside(o);\n", "before"),
    ]
    for old, add, how in HOOKS:
        if s.count(old) != 1:
            sys.exit("canvas hook point changed: check by hand: " + old[:60])
        s = s.replace(old, add + old if how == "before" else old + add if how == "after" else add)
    # the mobile layer, after the page's own styles and scripts so it takes precedence
    tail = "<!-- /solid3d -->\n</body></html>"
    if not s.rstrip().endswith(tail):
        sys.exit("page end changed: check it by hand")
    s = s.rstrip()[:-len(tail)] + ('<!-- /solid3d -->\n<link rel="stylesheet" href="mobile.css"><link rel="stylesheet" href="ferralith-theme.css">'
                                   '<script src="mobile.js"></script><script src="laws.js"></script><script src="labels.js"></script><script src="placement.js"></script>\n</body></html>\n')
    js = open(os.path.join(src, "solid3d.js"), encoding="utf8").read()
    for old, new in RECOLOUR.items():
        js = re.sub(re.escape(old), new, js, flags=re.I)
    js = recolour_rgb(js)
    if os.path.isdir(OUT):
        shutil.rmtree(OUT)
    os.makedirs(os.path.join(OUT, "vendor", "three", "addons", "environments"))
    open(os.path.join(OUT, "index.html"), "w", encoding="utf8").write(s)
    open(os.path.join(OUT, "solid3d.js"), "w", encoding="utf8").write(js)
    for f in ("mobile.css", "mobile.js", "laws.js", "labels.js", "placement.js", "ferralith-theme.css"):
        shutil.copy(os.path.join(APP, "src", f), os.path.join(OUT, f))
    print("wrote", OUT)


if __name__ == "__main__":
    main()
