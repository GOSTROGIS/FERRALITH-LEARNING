#!/usr/bin/env python3
"""Build the Ferralith Learning edition of Shape Canvas from the legacy single-file build.

Usage:  python3 apps/shape-canvas/tools/rebrand.py <legacy shape-canvas folder>
Reads <folder>/index.html and <folder>/solid3d.js, writes apps/shape-canvas/site/ with the
Ferralith Learning badge and names, renamed storage keys and clipboard formats, the book
palette, and three.js loaded from site/vendor/three/ so the app has no outside paths.
Every rule must match at least once, so a changed source stops the build instead of
leaving old names behind. Legacy names are assembled from parts so this file has none.
"""
import json, os, re, shutil, sys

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


CALCS = os.path.join(os.path.dirname(APP), "calculators")


def calc_modules():
    """The calculator models in apps/calculators, in the order of their module.json "order" field."""
    mods = []
    if os.path.isdir(CALCS):
        for d in sorted(os.listdir(CALCS)):
            mf = os.path.join(CALCS, d, "module.json")
            if os.path.isfile(mf):
                m = json.load(open(mf, encoding="utf8"))
                if m.get("id") != d:
                    sys.exit("calculator module %s: module.json id must match its folder" % d)
                mods.append(m)
    return sorted(mods, key=lambda m: (m.get("order", 99), m["id"]))


def calc_tags():
    h = ""
    for m in calc_modules():
        for f in m["files"]:
            path = "calculators/%s/%s" % (m["id"], f)
            h += '<link rel="stylesheet" href="%s">' % path if f.endswith(".css") else '<script src="%s"></script>' % path
    return h + ("\n" if h else "")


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
    # the three calculators keep their layouts and colours under Ferralith names. Internal ids (ti30xa, el531xt,
    # hp15c) stay, so saved choices and drawing files still open the same calculator.
    CALC = [
        ("{ id: 'ti30xa', name: 'TI-30Xa', logic: 'algebraic', maker: 'Texas Instruments' }", "{ id: 'ti30xa', name: 'Ferralith S-30', logic: 'algebraic', maker: 'Ferralith' }", 1),
        ("{ id: 'el531xt', name: 'Sharp EL-531XT', logic: 'dal', maker: 'Sharp' }", "{ id: 'el531xt', name: 'Ferralith S-50', logic: 'dal', maker: 'Ferralith' }", 1),
        ("{ id: 'hp15c', name: 'HP-15C', logic: 'rpn', maker: 'HP' }", "{ id: 'hp15c', name: 'Ferralith R-15 RPN', logic: 'rpn', maker: 'Ferralith' }", 1),
        ("var NAME = { ti30xa: 'TI-30Xa', el531xt: 'Sharp EL-531XT', hp15c: 'HP-15C' };", "var NAME = { ti30xa: 'Ferralith S-30', el531xt: 'Ferralith S-50', hp15c: 'Ferralith R-15 RPN' };", 1),
        ("var SHORT = { ti30xa: 'TI-30Xa', el531xt: 'EL-531XT', hp15c: 'HP-15C' };", "var SHORT = { ti30xa: 'S-30', el531xt: 'S-50', hp15c: 'R-15' };", 1),
        ('<span class="ti-model">TI-30Xa layout</span>', '<span class="ti-model">Ferralith S-30</span>', 1),
        ('<span>EL-531XT</span></p>', '<span>Ferralith S-50</span></p>', 1),
        ('<p class="hp-name">HP-15C</p>', '<p class="hp-name">Ferralith R-15 RPN</p>', 1),
        ("On the TI-30Xa press 2nd, then SIN, COS or TAN.", "On the Ferralith S-30 press 2nd, then SIN, COS or TAN.", 1),
        ("'The TI-30Xa % here divides by 100.'", "'The S-30 % here divides by 100.'", 1),
        ("'. The TI-30Xa keys are shown.'", "'. The Ferralith S-30 keys are shown.'", 1),
        ("throw new Error('Unknown Sharp key: ' + key);", "throw new Error('Unknown key on the S-50: ' + key);", 1),
        ("throw new Error('Unknown HP-15C key: ' + key);", "throw new Error('Unknown key on the R-15: ' + key);", 1),
        ("root.setAttribute('aria-label', 'TI-30Xa calculator');", "root.setAttribute('aria-label', 'Ferralith S-30 calculator');", 1),
        ('<div class="fb-head"><strong>TI-30Xa</strong>', '<div class="fb-head"><strong>Ferralith S-30</strong>', 1),
        ("models: function () { return [{ id: 'ti30xa', name: 'TI-30Xa', logic: 'algebraic' }]; },", "models: function () { return [{ id: 'ti30xa', name: 'Ferralith S-30', logic: 'algebraic' }]; },", 1),
        ("return m ? m.name : 'TI-30Xa'; },", "return m ? m.name : 'Ferralith S-30'; },", 1),
        ('<span class="tikeys-title">On the TI-30Xa</span>', '<span class="tikeys-title">On the Ferralith S-30</span>', 1),
        ("heading: function () { return { title: 'On the TI-30Xa',", "heading: function () { return { title: 'On the Ferralith S-30',", 1),
    ]
    for old, new, n in CALC:
        if s.count(old) != n:
            sys.exit("calculator text changed: check the rename by hand: " + old[:70])
        s = s.replace(old, new)
    # the same names in the code comments, so the page source carries no other maker's names either
    for old, new in (("Texas Instruments", "the maker"), ("Sharp EL-531XT", "S-50"), ("EL-531XT", "S-50"), ("EL531XT", "S-50"),
                     ("EL-531TH", "S-50"), ("EL531TH", "S-50"), ("TI-30Xa", "S-30"), ("HP-15C", "R-15"), ("HP15C_OH", "R-15"),
                     ("education.ti.com, 30xa-eng.pdf", "the S-30 guidebook"), ("sharp.ca, S-50_OM_En.pdf", "the S-50 manual"),
                     ("global.sharp, OperationGuide_S-50.pdf", "the S-50 guide"), ("hp15c-oh-en.pdf, ", ""),
                     ("the Sharp and the HP", "the S-50 and the R-15"), ("The Sharp and the HP", "The S-50 and the R-15"),
                     ("Sharp or HP keys", "S-50 or R-15 keys"), ("TI: y ˣ√y x is the x-th root of y. Sharp:", "S-30: y ˣ√y x is the x-th root of y. S-50:"),
                     ("/* Sharp priority", "/* S-50 priority"), ("the HP 15c Collector's Edition Owner's Handbook", "the collector's edition handbook"), ("the HP's own rounding", "the R-15's own rounding"), ("(hp15c-ce-oh-en.pdf, edition 3", "(edition 3"), ("Sharp S-50", "S-50"), ("Sharp\n", "S-50\n"), ("the Sharp", "the S-50")):
        s = s.replace(old, new)
    # Help (src/help.js): its item at the top of the Menu
    help_at = "      '<p class=\"mh\">Drawing file</p>' +\n"
    if s.count(help_at) != 1:
        sys.exit("menu changed: check the Help item by hand")
    s = s.replace(help_at, "      '<button type=\"button\" class=\"mi\" role=\"menuitem\" data-help>Help and keyboard shortcuts (?)</button>' +\n" + help_at)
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
    # calculator models that plug into the kit: CalcKit.register(plugin) adds a model with its own labels, key
    # translation, emulator, faceplate, screen and keyboard. Each hook falls through to the kit's own code for the
    # three built-in models. Plugins live in apps/calculators/<id>/ and are served from calculators/<id>/.
    REGISTRY = [
        # kit core: the plugin table and register()
        ("  MODELS.forEach(function (m) { BY[m.id] = m; });\n",
         "  MODELS.forEach(function (m) { BY[m.id] = m; });\n  var PLUG = {};\n", "replace"),
        ("    var m = shiftOf(t, id);\n    if (t.num != null) return String(t.num);\n",
         "    var m = shiftOf(t, id);\n    if (t.num != null) return String(t.num);\n    if (PLUG[m] && PLUG[m].label) return PLUG[m].label(t, prev);\n", "replace"),
        ("    var m = shiftOf(t, id);\n    if (t.key === '2nd') return '2nd';\n",
         "    var m = shiftOf(t, id);\n    if (PLUG[m] && PLUG[m].kind) { var pk = PLUG[m].kind(t, prev); if (pk) return pk; }\n    if (t.key === '2nd') return '2nd';\n", "replace"),
        ("      try { r = { toks: X.translate(seq, id), ok: true }; }\n",
         "      try { r = { toks: PLUG[id] ? PLUG[id].translate(seq) : X.translate(seq, id), ok: true }; }\n", "replace"),
        ("    if (id === 'el531xt') return new S.Calc();\n",
         "    if (PLUG[id]) return PLUG[id].newCalc();\n    if (id === 'el531xt') return new S.Calc();\n", "replace"),
        ("  function examIntro(id) {\n    id = id || model;\n",
         "  function examIntro(id) {\n    id = id || model;\n    if (PLUG[id] && PLUG[id].examIntro) return PLUG[id].examIntro;\n", "replace"),
        ("    STORE: STORE, START: START\n",
         "    STORE: STORE, START: START, register: register, plugin: function (id) { return PLUG[id || model] || null; }\n", "replace"),
        ("  function onChange(fn) {",
         "  /* a model from apps/calculators: {id, name, short, logic, start, sub, label, kind, translate, newCalc, ...} */\n"
         "  function register(p) {\n"
         "    if (!p || !p.id || BY[p.id]) return;\n"
         "    var m = { id: p.id, name: p.name, logic: p.logic || 'algebraic', maker: 'Ferralith' };\n"
         "    MODELS.push(m); BY[p.id] = m; PLUG[p.id] = p;\n"
         "    /* a model's own shift keys (SHIFT on the N-99): chip label and colour class */\n"
         "    if (p.shiftLabels) Object.keys(p.shiftLabels).forEach(function (s) { SHIFT_LABEL[s] = p.shiftLabels[s]; if (SHIFT_CLASS[s] === undefined) { SHIFT_CLASS[s] = ' tk-sh-' + s; SEC_CLASS[s] = ' tk-sec-' + s; } });\n"
         "    START[p.id] = p.start || [{ key: 'onc', shift: null }, { key: 'onc', shift: null }];\n"
         "    SUB[p.id] = p.sub || { pre: 'Start with ', post: ' and DEG on the screen.' };\n"
         "    listeners.slice().forEach(function (fn) { try { if (fn.onRegister) fn.onRegister(p); } catch (e) { /* listener's own code */ } });\n"
         "    if (G.CalcKitRegistered) G.CalcKitRegistered(p);\n"
         "    try { if (G.localStorage.getItem(STORE) === p.id && model !== p.id) setModel(p.id); } catch (e) { /* storage blocked */ }\n"
         "  }\n"
         "  function onChange(fn) {", "replace"),
        # the calculator panel: names, screen, faceplate, painting, key labels, keyboard and Back
        ("  var SHORT = { ti30xa: 'S-30', el531xt: 'S-50', hp15c: 'R-15' };\n",
         "  var SHORT = { ti30xa: 'S-30', el531xt: 'S-50', hp15c: 'R-15' };\n  function P() { return K.plugin ? K.plugin(model) : null; }\n", "replace"),
        ("    if (model === 'ti30xa') h += '<div class=\"ti-lcd\">",
         "    if (P()) h += P().screenHtml();\n    else if (model === 'ti30xa') h += '<div class=\"ti-lcd\">", "replace"),
        ("    h += model === 'ti30xa' ? faceTI() : model === 'el531xt' ? faceSharp() : faceHP();\n",
         "    h += P() ? P().faceHtml() : model === 'ti30xa' ? faceTI() : model === 'el531xt' ? faceSharp() : faceHP();\n", "replace"),
        ("    var d = calc.display();\n",
         "    var d = calc.display();\n    if (P() && P().paint) { P().paint(root, d, calc); live.textContent = d.off ? 'Calculator off' : 'Display ' + d.main; return; }\n", "replace"),
        ("  function faceLabel(id) {\n",
         "  function faceLabel(id) {\n    if (P() && P().faceLabel) return P().faceLabel(id);\n", "replace"),
        ("    var id = /^[0-9]$/.test(e.key) ? 'd' + e.key : KB[model][e.key];\n",
         "    if (P() && P().keydown) { var pid = P().keydown(e, calc); if (pid === true) { e.preventDefault(); paint(); return; } if (pid) { e.preventDefault(); press(pid); return; } }\n"
         "    var id = /^[0-9]$/.test(e.key) ? 'd' + e.key : (KB[model] || {})[e.key];\n", "replace"),
        ("  function snap(c) {\n",
         "  function snap(c) {\n    if (c && typeof c.clone === 'function') return c.clone();\n", "replace"),
        ("  K.onChange(switchModel);\n",
         "  K.onChange(switchModel);\n  switchModel.onRegister = function (p) { api.addModel(p); };\n", "replace"),
        ("    play: play,\n    press: press,\n",
         "    play: play,\n    press: press,\n    addModel: function (p) { NAME[p.id] = p.name; SHORT[p.id] = p.short || p.name; HELP[p.id] = p.help || ''; IND[p.id] = p.ind || []; KB[p.id] = p.keyboard || {}; },\n", "replace"),
    ]
    for old, new, how in REGISTRY:
        if s.count(old) != 1:
            sys.exit("calculator kit changed: check the model registry hook by hand: " + old.strip()[:70])
        s = s.replace(old, new)
    # the calculator kit's own S-30 tokens: the page layer replaces TI30.tokens so page scripts get the selected
    # model's keys, and the kit read its S-30 keys through that wrapper too. After a switch to the S-50 or R-15 RPN
    # and back, the S-30 got the other model's key order and showed wrong answers. Use the original tokenizer.
    old = "  function tiTokens(seq) {\n    return T.tokens(seq).map(function (t) {\n"
    if s.count(old) != 1:
        sys.exit("calculator kit tokenizer changed: check the S-30 tokens patch by hand")
    s = s.replace(old, "  function tiTokens(seq) {\n    return (T.__calcKitOrig || T.tokens).call(T, seq).map(function (t) {\n")
    # the mobile layer, after the page's own styles and scripts so it takes precedence
    tail = "<!-- /solid3d -->\n</body></html>"
    if not s.rstrip().endswith(tail):
        sys.exit("page end changed: check it by hand")
    s = s.rstrip()[:-len(tail)] + ('<!-- /solid3d -->\n<link rel="stylesheet" href="mobile.css"><link rel="stylesheet" href="ferralith-theme.css">'
                                   '<script src="mobile.js"></script><script src="laws.js"></script><script src="labels.js"></script><script src="placement.js"></script><script src="help.js"></script>\n'
                                   + calc_tags() + '</body></html>\n')
    js = open(os.path.join(src, "solid3d.js"), encoding="utf8").read()
    for old, new in RECOLOUR.items():
        js = re.sub(re.escape(old), new, js, flags=re.I)
    js = recolour_rgb(js)
    if os.path.isdir(OUT):
        shutil.rmtree(OUT)
    os.makedirs(os.path.join(OUT, "vendor", "three", "addons", "environments"))
    open(os.path.join(OUT, "index.html"), "w", encoding="utf8").write(s)
    open(os.path.join(OUT, "solid3d.js"), "w", encoding="utf8").write(js)
    for f in ("mobile.css", "mobile.js", "laws.js", "labels.js", "placement.js", "help.js", "ferralith-theme.css"):
        shutil.copy(os.path.join(APP, "src", f), os.path.join(OUT, f))
    for m in calc_modules():
        dst = os.path.join(OUT, "calculators", m["id"])
        os.makedirs(dst, exist_ok=True)
        # "assets" are shipped beside the code but not loaded by the page, such as the licences of vendored code
        for f in m["files"] + m.get("assets", []):
            os.makedirs(os.path.dirname(os.path.join(dst, f)), exist_ok=True)
            shutil.copy(os.path.join(CALCS, m["id"], f), os.path.join(dst, f))
    print("wrote", OUT)


if __name__ == "__main__":
    main()
