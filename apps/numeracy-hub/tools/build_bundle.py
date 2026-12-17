#!/usr/bin/env python3
"""Build the Ferralith Learning edition of the Numeracy Hub as one self-contained folder.

Usage:  python3 apps/numeracy-hub/tools/build_bundle.py <legacy repo root> <three.js package dir>

The Hub and the pages it opens (HVAC/R Lab, the metal fabrication study guides,
the BCBC Part 9 plates, the 3D figure engine) are copied into apps/numeracy-hub/site/
with every relative path rewritten for the new layout:

  site/                     the Hub (index.html, CNC workshop in cnc/)
  site/hvac-lab/            HVAC/R Lab
  site/fabrication/study-guides/
  site/bcbc-part-9/         plates and their index
  site/textbook/            3D engine, its figures and three.js
  site/shared/              shared page styles
  site/brand/               Ferralith Learning badge

Deployed beside apps/shape-canvas as ../shape-canvas/, and with the books at
../../books/, which is the layout the links assume.

Every brand rule must match at least once, so a changed source stops the build
instead of leaving old names behind. Legacy names are assembled from parts, so
this file carries none of them as words.
"""
import base64, importlib.util, os, re, shutil, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.normpath(os.path.join(HERE, ".."))
REPO = os.path.normpath(os.path.join(APP, "..", ".."))
OUT = os.path.join(APP, "site")
SITE_REPO = os.path.normpath(os.path.join(REPO, "..", "ferralith"))
BRAND_DIR = os.path.join(SITE_REPO, "assets", "brand")

_spec = importlib.util.spec_from_file_location("brand", os.path.join(SITE_REPO, "_brand-src", "build.py"))
BR = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(BR)

ORG = "AC" + "CESS"
Org = "Ac" + "cess"
org = ORG.lower()
BADGE = "IS" + "4S"
badge = BADGE.lower()
S4S = "Skills" + "4Success"
IND = "Indi" + "genous"
ABO = "Abori" + "ginal"
OWNER = "Gab" + "riel"
STUDY = "gab" + "riels-study"
INTAKE = "Intake " + "140"
INTAKE_DIR = "intake-" + "140"

# legacy location -> bundle location (prefix match, longest first)
MAP = [
    ("skills/numeracy/hub/", ""),
    ("skills/numeracy/hvac-lab/", "hvac-lab/"),
    ("programs/metal-fabrication/%s/study-guides/" % INTAKE_DIR, "fabrication/study-guides/"),
    ("programs/carpentry/bcbc-part-9/", "bcbc-part-9/"),
    ("%s/textbook/3d/" % STUDY, "textbook/3d/"),
    ("%s/textbook/level1/figs/" % STUDY, "textbook/level1/figs/"),
    ("%s/textbook/vendor/three/" % STUDY, "textbook/vendor/three/"),
    ("brand/site.css", "shared/site.css"),
    ("brand/%s-project.css" % org, "shared/project.css"),
    ("%s/study.css" % STUDY, "shared/study.css"),
    ("brand/%s-badge.svg" % badge, "brand/ferralith-learning-badge.svg"),
    ("brand/fl-badge.svg", "brand/ferralith-learning-badge.svg"),
    ("skills/books/", "../../books/"),
    ("brand/%s-symbol.svg" % org, "icons/favicon.svg"),
    ("skills/numeracy/shape-canvas", "../shape-canvas"),
    ("skills/numeracy/index.html", "index.html"),
    ("programs/metal-fabrication/%s/index.html" % INTAKE_DIR, "index.html"),
    ("index.html", "index.html"),
]
MAP.sort(key=lambda m: -len(m[0]))

COPY = [  # (legacy dir, bundle dir, files to leave out)
    ("skills/numeracy/hub", "", {badge + "-brand.js", badge + "-brand.css",
                                 "cnc/%s-brand.js" % org, "cnc/%s-theme.css" % org}),
    ("skills/numeracy/hvac-lab", "hvac-lab", set()),
    ("programs/metal-fabrication/%s/study-guides" % INTAKE_DIR, "fabrication/study-guides", set()),
    ("programs/carpentry/bcbc-part-9", "bcbc-part-9", set()),
    ("%s/textbook/3d" % STUDY, "textbook/3d", {"shot.cjs"}),
    ("%s/textbook/level1/figs" % STUDY, "textbook/level1/figs", set()),
]
SINGLE = [("brand/site.css", "shared/site.css"), ("brand/%s-project.css" % org, "shared/project.css"),
          ("%s/study.css" % STUDY, "shared/study.css")]

TEXT_EXT = (".html", ".js", ".css", ".json", ".md", ".nc", ".svg", ".mjs", ".cjs")

RECOLOUR = {"#D2181F": "#C25A2C", "#C60016": "#B4552D", "#940010": "#7F3A1E", "#DD6673": "#D9946E",
            "#A30012": "#9A4524", "#FAE8E9": "#F8EDE6", "#F2BABC": "#EDC6B0", "#B5141B": "#9A4524",
            "#8A0010": "#7F3A1E",
            # Ferralith earth and ferrous palette: the gold family becomes goethite and ochre,
            # the royal blue becomes blued steel, cool greys turn warm, pink tints turn hematite.
            "#FFBC00": "#DDB15A", "#FFD766": "#E8C27A", "#FFEBB2": "#F1DDB0", "#FFF8E6": "#FAF3E4",
            "#BF8D00": "#A8742A", "#FFE08A": "#ECCB86", "#FFE7A3": "#EFD59E", "#4A3C14": "#4A3519",
            "#5A4716": "#5A4020", "#2B2412": "#2B2016", "#3A3020": "#3A2A1C", "#2C2414": "#2C2018",
            "#16338C": "#3F5563", "#102364": "#2D3F4A", "#DDE8FF": "#DCE3E6", "#99C8EE": "#A9B8C0",
            "#9FB4C8": "#A9B8C0", "#7F93A8": "#7F8E96",
            "#1A1A1A": "#1A1512", "#4A4E54": "#4B4F52", "#F4F5F6": "#F3EEE9", "#E5E7E9": "#E5E0DA",
            "#E3E5E8": "#E5E0DA", "#8E9298": "#8D989C", "#B8BDC2": "#B8B2AA", "#5C6066": "#5C554E",
            "#E47479": "#C9705A", "#F08F93": "#D9946E", "#F7B9BC": "#EDC6B0", "#F6C6C9": "#EDC6B0",
            "#FDECEE": "#F8EDE6", "#F9E6E8": "#F8EDE6", "#EEB2B9": "#E3B49E", "#9E1217": "#9E3B22",
            "#3A1B1D": "#3A1F16", "#3A1517": "#3A1A12", "#3A2224": "#3A2219", "#B00014": "#9E3B22",
            "#6E000C": "#6E2A1A", "#07081A": "#15110E"}
# The same colours written as rgb(): gold, the old red, the old focus blue and the cool ink.
RECOLOUR_RGB = {("255", "188", "0"): ("221", "177", "90"), ("210", "24", "31"): ("196", "96", "43"),
                ("0", "95", "204"): ("63", "85", "99"), ("26", "26", "26"): ("26", "21", "18")}

# (old, new, minimum matches over the whole bundle). Longer phrases first.
RULES = [
    # names and lines
    ("official %s artwork from `../../../../brand/`, using the %s colour palette." % (BADGE, ORG),
     "Ferralith Learning badge from `../brand/`, using the Ferralith colour palette.", 1),
    ("%s Trades · Essential Skills for %s Futures · Skills for Success: Numeracy" % (ORG, ABO), "Ferralith Learning · Numeracy", 1),
    ("Essential Skills for %s Futures · Skills for Success: Numeracy" % ABO, "Ferralith Learning · Numeracy", 10),
    ("%s Trades · Essential Skills for %s Futures." % (ORG, ABO), "Ferralith Learning.", 5),
    ("%s · %s %s" % (BADGE, IND, S4S), "Ferralith Learning", 3),
    ("%s %s %s · Essential Skills for %s Futures." % (ORG, IND, S4S, ABO), "Ferralith Learning.", 1),
    ("%s %s %s · Numeracy" % (ORG, IND, S4S), "Ferralith Learning · Numeracy", 1),
    ("%s %s %s" % (ORG, IND, S4S), "Ferralith Learning", 20),
    ("%s %s" % (IND, S4S), "Ferralith Learning", 5),
    ("Metal Fabricator %s · %s %s" % (INTAKE, ORG, BADGE), "Metal Fabrication · Ferralith Learning", 11),
    ("Metal Fabricator Foundation · %s · Study guide" % INTAKE, "Metal Fabrication · Study guide", 11),
    ("Original study guides for the %s math lessons." % INTAKE, "Original study guides for metal fabrication math.", 11),
    ("← %s" % INTAKE, "← Numeracy Hub", 1),
    (", in %s, in a new tab" % INTAKE, ", in a new tab", 6),
    ("Metal Fabricator %s, lesson" % INTAKE, "Metal fabrication study guide, lesson", 6),
    ("Metal Fabricator Foundation, %s: " % INTAKE, "Metal fabrication: ", 2),
    ("(Metal Fabricator %s)" % INTAKE, "(metal fabrication)", 1),
    ("Fabrication: Metal Fabricator %s" % INTAKE, "Fabrication: metal fabrication shop math", 1),
    ("Metal Fabricator %s: " % INTAKE, "Metal fabrication: ", 1),
    ("Metal Fabricator %s" % INTAKE, "Metal Fabrication", 0),
    ("/* %s's Study: layout on top of brand/site.css */" % OWNER, "/* Study page layout on top of site.css */", 1),
    ("src-%s" % org, "src-lessons", 1),
    ("%s-learning-tabs" % org, "learning-tabs", 5),
    ("%s-tools-active" % org, "tools-active", 1),
    ("%s Numeracy Hub" % BADGE, "Ferralith Learning Numeracy Hub", 2),
    ("%s Shape Studio" % ORG, "Ferralith Shape Studio", 2),
    ("%s Shape Engine" % ORG, "Ferralith Shape Engine", 3),
    ("%s <span>CNC</span> Trainer" % ORG, "Ferralith <span>CNC</span> Trainer", 1),
    ("%s CNC Trainer" % ORG, "Ferralith CNC Trainer", 1),
    ("GENERATED BY THE %s CNC TRAINER" % ORG, "GENERATED BY THE FERRALITH CNC TRAINER", 3),
    ("Independent training tool for %s Trades." % ORG, "Independent training tool from Ferralith Learning.", 1),
    ("FOR %s TRADES TRAINING" % ORG, "FOR FERRALITH LEARNING TRAINING", 3),
    ("%s gold with %s ink" % (ORG, ORG), "Ferralith gold with Ferralith ink", 1),
    ("%s in-house lessons and handouts (%s property)" % (ORG, ORG), "Ferralith Learning lessons and handouts", 1),
    ("handout ik), %s property." % ORG, "handout ik).", 1),
    ("%s in-house lessons" % ORG, "Ferralith Learning lessons", 1),
    ("(%s lessons)" % ORG, "(Ferralith Learning lessons)", 1),
    ("The %s handout" % ORG, "The Ferralith Learning handout", 1),
    ("the %s handout" % ORG, "the Ferralith Learning handout", 1),
    ("%s numeracy assessment" % ORG, "Ferralith Learning numeracy assessment", 5),
    ("the %s assessment it practises" % ORG, "the Ferralith Learning assessment it practises", 1),
    ("%s Trades Numeracy textbook" % ORG, "Ferralith Learning Trades Numeracy textbook", 1),
    ("../books/%s-Trades-Numeracy-Textbook-web.html" % ORG, "../../books/Ferralith-Trades-Numeracy-Textbook-web.html", 1),
    ("%s BCBC 2024 Part 9 plates" % ORG, "Ferralith Learning BCBC 2024 Part 9 plates", 1),
    ("plates are %s teaching drawings" % ORG, "plates are Ferralith Learning teaching drawings", 2),
    ("%s plate for BCBC" % ORG, "Ferralith Learning plate for BCBC", 1),
    ("index of the %s teaching plates" % ORG, "index of the Ferralith Learning teaching plates", 1),
    ('PLATES_BY = "%s"' % ORG, 'PLATES_BY = "Ferralith Learning"', 1),
    ("%s palette" % ORG, "Ferralith palette", 3),
    ("%s colour palette" % ORG, "Ferralith colour palette", 0),
    ("%s colours" % ORG, "Ferralith colours", 2),
    ("%s Red" % ORG, "Ferralith rust", 2),
    ("Level 1 to 3 follow the Skills for Success numeracy levels.", "Levels 1 to 3 step up in difficulty.", 1),
    # code identifiers and storage keys
    ("%s-brand.css" % badge, "ferralith-brand.css", 1),
    ("%s-brand.js" % badge, "ferralith-brand.js", 1),
    ("data-%s-brand" % badge, "data-fl-brand", 0),
    ("%s-badge.png" % badge, "ferralith-learning-badge.png", 1),
    ("rId%s" % BADGE, "rIdBrand", 2),
    ("%sMachineTexture" % badge, "brandMachineTexture", 4),
    ("Official %s machine badge" % BADGE, "Ferralith Learning machine badge", 1),
    ("/* Official %s badge, embedded so physical-machine decals also work offline. */" % BADGE,
     "/* Ferralith Learning badge, embedded so physical-machine decals also work offline. */", 1),
    ("%s-badge" % badge, "fl-badge", 5),
    ("%s-brand.js" % org, "brand.js", 1),
    ("%s-theme.css" % org, "theme.css", 1),
    ("'%s-' + s.id" % org, "'ferralith-' + s.id", 1),
    ("%s's Study textbook: " % OWNER, "Ferralith Learning textbook: ", 3),
    ("%s's Study circuit drill" % OWNER, "Ferralith Learning circuit drill", 1),
]
KEY_RE = re.compile(r"""(?<=['"])%s-([a-z0-9][a-z0-9-]*)(?=\\?['"])""" % org)

# Exact edits that remove links to pages the bundle does not carry. (file, old, new)
CUTS = [
    # course pages are not part of the bundle
    ("index.html", re.compile(r'\\n\s*<p class=\\"sc-row\\"><a class=\\"sc-link\\" href=\\"\.\./\.\./\.\./programs/metal-fabrication/'
                              + INTAKE_DIR + r'/course/(?:package|stretchouts)\.html\\".*?<\\/p>'), "", 2),
    # the study site is not part of the bundle
    ("index.html", re.compile(r', and study each competency in <a data-rel=\\"\.\./\.\./\.\./' + STUDY + r'/index\.html\\" href=\\"\.\./\.\./\.\./'
                              + STUDY + r'/index\.html\\">' + OWNER + r'’s Study<\\/a>\.'), ".", 1),
    ("index.html", re.compile(r"\\n\s*var lk = el\('p', 'hv-link'\); var a = el\('a', null, 'Study ' \+ t\.comp \+ ' in "
                              + OWNER + r"’s Study'\); a\.href = link\(GS \+ t\.comp\); a\.target = '_top'; lk\.appendChild\(a\); card\.appendChild\(lk\);"), "", 1),
    ("index.html", re.compile(r"\\n\s*var GS = '\.\./\.\./\.\./" + STUDY + r"/competency\.html\?c=';"), "", 1),
    ("hvac-lab/index.html", re.compile(r' · <a href="\.\./\.\./\.\./' + STUDY + r'/index\.html">' + OWNER + r'’s Study</a>'), "", 1),
    ("hvac-lab/circuits.html", re.compile(r' · <a href="\.\./\.\./\.\./' + STUDY + r'/index\.html">' + OWNER + r'’s Study</a>'), "", 1),
    ("hvac-lab/index.html", re.compile(r'\n\s*<a class="chip" href="\.\./\.\./\.\./' + STUDY + r'/(?:cycle|circuits)\.html">[^<]*</a>'), "", 2),
    ("hvac-lab/circuits.html", re.compile(r'\n\s*<a class="chip" href="\.\./\.\./\.\./' + STUDY + r'/(?:cycle|circuits)\.html">[^<]*</a>'), "", 2),
    ("hvac-lab/circuits.html", re.compile(r'\n\s*<a class="chip" href="\.\./\.\./\.\./' + STUDY + r'/competency\.html\?c=E\d">[^<]*</a>'), "", 3),
    ("hvac-lab/index.html", re.compile(r'\n\s*<p><strong>Study it in ' + OWNER + r'’s Study:</strong></p>\n\s*<div class="chips" id="pump-links"></div>'), "", 1),
    ("hvac-lab/pumps.js", re.compile(r"\n\s*const GS = '\.\./\.\./\.\./" + STUDY + r"/competency\.html\?c=';"), "", 1),
    ("hvac-lab/pumps.js", re.compile(r"\n\s*const lk = document\.getElementById\('pump-links'\);\n\s*lk\.textContent = '';\n\s*m\.links\.forEach\(\(\[c, label\]\) => \{[^\n]*\}\);"), "", 1),
    ("hvac-lab/circuits.js", re.compile(r"\n\s*const GS = '\.\./\.\./\.\./" + STUDY + r"/competency\.html\?c=';"), "", 1),
    ("fabrication/study-guides/index.html", re.compile(r'<h2>More for ' + INTAKE + r'</h2><ul class="big-links">.*?</ul>\n', re.S), "", 1),
    ("fabrication/study-guides/*", re.compile(r'<li><a href="\.\./course/[^"]*">[^<]*</a></li>'), "", 3),
    # the 3D loader in the Hub reaches the engine through the old site root
    ("index.html", re.compile(r"var ROOT = new URL\('\.\./\.\./\.\./', hub\)\.href;\s+// the hub lives at skills/numeracy/hub/"),
     "var ROOT = new URL('./', hub).href; // the engine ships inside the Hub folder", 1),
    ("index.html", re.compile(r"ROOT \+ '" + STUDY + r"/textbook/"), "ROOT + 'textbook/", 2),
]

# require() names inside bundled libraries, not links
LEAVE = {"../base64", "../compressions", "../crc32", "../external", "../nodejs/NodejsStreamOutputAdapter", "../signature",
         "../stream/GenericWorker", "../support", "../utf8", "../utils", "../utils/common", "../ti30.js"}

URL_RE = re.compile(r'''(?P<q>\\?["'(`]|data-rel=\\?")(?P<u>(?:\.\./)+[^"'`)\s?#\\]*)''')


def map_path(legacy):
    """Bundle path for a legacy repo path, or None when the bundle does not carry it."""
    legacy = legacy.lstrip("./")
    for old, new in MAP:
        if old.endswith("/") and (legacy + "/").startswith(old):
            return new + legacy[len(old):]
        if legacy == old or legacy.startswith(old + "/"):
            return new + legacy[len(old):]
    return None


def rewrite_paths(text, legacy_dir, bundle_dir, unknown):
    def sub(m):
        u = m.group("u")
        if u in LEAVE:
            return m.group(0)
        target = os.path.normpath(os.path.join(legacy_dir, u))
        if target.startswith(".."):
            return m.group(0)
        new = map_path(target)
        if new is None:
            unknown.add((legacy_dir, u))
            return m.group(0)
        rel = os.path.relpath(new or ".", bundle_dir or ".")
        if u.endswith("/") and not rel.endswith("/"):
            rel += "/"
        return m.group("q") + rel.replace(os.sep, "/")
    return URL_RE.sub(sub, text)


def remove_group(s, gid):
    """Remove every <g id="gid">...</g> element, in plain or escaped markup."""
    n = 0
    pat = re.compile(r'<g id=\\?"%s\\?"' % re.escape(gid))
    while True:
        m = pat.search(s)
        if not m:
            return s, n
        i, depth = m.start(), 0
        for t in re.finditer(r"<g\b|<\\?/g>", s[i:]):
            depth += 1 if t.group(0) == "<g" else -1
            if depth == 0:
                s = s[:i] + s[i + t.end():]
                n += 1
                break
        else:
            sys.exit("unclosed group " + gid)


def lockup_markup(escaped, small, viewbox):
    q = '\\"' if escaped else '"'
    end = "<\\/title><\\/svg>" if escaped else "</title></svg>"
    return ('<svg class=%slockup%s%s viewBox=%s%s%s role=%simg%s aria-label=%sFerralith Learning%s><title>Ferralith Learning'
            % (q, "-sm" if small else "", q, q, viewbox, q, q, q, q, q)) + end


def replace_lockups(s):
    pat = re.compile(r'<svg\b(?P<a>[^>]*aria-label=\\?"%s\\?"[^>]*)>.*?<\\?/svg>' % ORG, re.S)
    def sub(m):
        a = m.group("a")
        esc = '\\"' in a
        return lockup_markup(esc, "lockup-sm" in a, "0 0 1800 1650")
    return pat.subn(sub, s)


def brand_png_b64(px):
    p = os.path.join(BRAND_DIR, "png", "ferralith-learning-badge-%d.png" % px)
    return base64.b64encode(open(p, "rb").read()).decode()


BRAND_JS = """/* Ferralith Learning identity for the Hub's embedded modules and exported exams.
   The badge is embedded so about:srcdoc and offline downloads need no fetch. */
(function (G) {
  'use strict';
  var logoData = "data:image/png;base64,%s";
  var frameCSS = %s;
  var imagePromise;
  function image() {
    if (!imagePromise) imagePromise = new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve({ data: logoData, w: 512, h: 512 * 1650 / 1800, img: img }); };
      img.onerror = function () { imagePromise = null; reject(new Error('The Ferralith Learning badge could not be loaded.')); };
      img.src = logoData;
    });
    return imagePromise;
  }
  function frameHTML(source) {
    // Replace only the lockup marks. Diagrams and calculator artwork are unchanged.
    var out = source.replace(/<svg\\b([^>]*\\bclass="lockup(?:-sm)?"[^>]*)>[\\s\\S]*?<\\/svg>/g, function (mark, attrs) {
      if (attrs.indexOf('aria-label="Ferralith Learning"') < 0) return mark;
      var small = attrs.indexOf('lockup-sm') >= 0;
      return '<img class="' + (small ? 'lockup-sm' : 'lockup') + ' fl-badge" src="' + logoData + '" width="512" height="469" alt="Ferralith Learning">';
    });
    return out.replace('</head>', '<style data-fl-brand>' + frameCSS + '</style></head>');
  }
  G.HubBrand = { image: image, logoData: logoData, frameHTML: frameHTML };
})(window);
"""

CNC_BRAND_JS = """/* Ferralith Learning identity for the CNC workshop. No outside services or fonts are needed. */
(() => {
  'use strict';
  const brand = document.querySelector('.topbar .brand');
  if (brand) {
    brand.classList.add('cnc-brand');
    const badge = document.createElement('img');
    badge.className = 'cnc-badge';
    badge.src = '../brand/ferralith-learning-badge.svg';
    badge.alt = 'Ferralith Learning';
    badge.width = 120; badge.height = 110;
    const copy = document.createElement('div'); copy.className = 'cnc-brand-copy';
    const title = document.createElement('h1'); title.textContent = 'CNC workshop';
    const subtitle = document.createElement('small'); subtitle.textContent = '3D mill · 3D lathe · program builder';
    const home = document.createElement('a'); home.className = 'cnc-home';
    home.href = '../index.html#cnc'; home.target = '_top'; home.textContent = 'Numeracy Hub';
    copy.append(title, subtitle, home); brand.replaceChildren(badge, copy);
  }
  document.title = 'CNC workshop · Numeracy Hub';
  if (!document.querySelector('link[rel="icon"]')) {
    const icon = document.createElement('link'); icon.rel = 'icon';
    icon.href = '../icons/favicon.svg'; icon.type = 'image/svg+xml';
    document.head.append(icon);
  }
  const help = document.getElementById('btn-help');
  if (help) { help.setAttribute('aria-label', 'Simulator help'); help.title = 'Simulator help'; }
  const view = document.getElementById('viewport');
  if (view) {
    view.setAttribute('tabindex', '-1');
    const skip = document.createElement('a'); skip.href = '#viewport';
    skip.className = 'cnc-skip'; skip.textContent = 'Skip to 3D machine';
    document.body.prepend(skip);
  }
})();
"""


def plate_mark(x, y, w, h):
    mx, my, mw, mh = BR.MARK_BOX
    side = min(w, h)
    return ('<svg x="%.2f" y="%.2f" width="%.2f" height="%.2f" viewBox="%g %g %g %g" role="img" aria-label="Ferralith Learning">'
            '<defs>%s</defs>%s</svg>') % (x + w - side, y + (h - side) / 2, side, side, mx, my, mw, mh,
                                         BR.defs("pl", "light"), BR.f_body("light", p="pl", detail=False))


def rebrand_plate(s):
    s = re.sub(r"<metadata>.*?</metadata>", "", s, flags=re.S)
    s = re.sub(r'\s+xmlns:c2pa="[^"]*"', "", s)
    first = s.index("<svg")
    i = s.find("<svg", first + 4)
    n = 0
    while i > 0:
        end = s.index("</svg>", i) + 6
        tag = re.match(r"<svg\b[^>]*>", s[i:]).group(0)
        a = lambda k: float(re.search(r'\s%s="([^"]*)"' % k, tag).group(1))
        new = plate_mark(a("x"), a("y"), a("width"), a("height"))
        s = s[:i] + new + s[end:]
        n += 1
        i = s.find("<svg", i + len(new))
    s, k = re.subn(r"(imperial in brackets converted \u00b7 )[^<]*(</text>)", r"\1Ferralith Learning\2", s)
    if n != 1 or k != 1:
        sys.exit("plate rebrand: %d logos, %d credit lines" % (n, k))
    for old, new in {"#C60016": "#B4552D", "#8A0010": "#7F3A1E", "#D2181F": "#CF6A36"}.items():
        s = re.sub(re.escape(old), new, s, flags=re.I)
    return s


def main():
    legacy, three = sys.argv[1], sys.argv[2]
    if os.path.exists(OUT):
        shutil.rmtree(OUT)
    files = {}  # bundle path -> legacy dir
    for src, dst, skip in COPY:
        root = os.path.join(legacy, src)
        for r, _, fs in os.walk(root):
            for f in fs:
                rel = os.path.relpath(os.path.join(r, f), root).replace(os.sep, "/")
                if rel in skip:
                    continue
                to = os.path.join(OUT, dst, rel)
                os.makedirs(os.path.dirname(to), exist_ok=True)
                shutil.copy(os.path.join(r, f), to)
                files[os.path.join(dst, rel).replace(os.sep, "/").lstrip("/")] = os.path.dirname(os.path.join(src, rel))
    for src, dst in SINGLE:
        os.makedirs(os.path.join(OUT, os.path.dirname(dst)), exist_ok=True)
        shutil.copy(os.path.join(legacy, src), os.path.join(OUT, dst))
        files[dst] = os.path.dirname(src)
    # three.js r170 and the add-ons the engine imports
    vt = os.path.join(OUT, "textbook", "vendor", "three")
    os.makedirs(os.path.join(vt, "addons"), exist_ok=True)
    shutil.copy(os.path.join(three, "build", "three.module.min.js"), vt)
    shutil.copy(os.path.join(three, "LICENSE"), vt)
    for a in ("controls/OrbitControls.js", "environments/RoomEnvironment.js", "geometries/RoundedBoxGeometry.js",
              "renderers/CSS2DRenderer.js"):
        os.makedirs(os.path.join(vt, "addons", os.path.dirname(a)), exist_ok=True)
        shutil.copy(os.path.join(three, "examples", "jsm", a), os.path.join(vt, "addons", a))
    # brand
    os.makedirs(os.path.join(OUT, "brand"), exist_ok=True)
    shutil.copy(os.path.join(BRAND_DIR, "ferralith-learning-badge.svg"), os.path.join(OUT, "brand"))
    legacy_css = open(os.path.join(legacy, "skills/numeracy/hub", badge + "-brand.css"), encoding="utf8").read()
    open(os.path.join(OUT, "ferralith-brand.css"), "w").write(
        legacy_css.replace("/* Official %s identity. Keep the badge proportions and its white circle. */" % BADGE,
                           "/* Ferralith Learning badge. Keep its proportions. */").replace(badge + "-badge", "fl-badge"))
    css = open(os.path.join(OUT, "ferralith-brand.css")).read()
    import json
    open(os.path.join(OUT, "ferralith-brand.js"), "w").write(BRAND_JS % (brand_png_b64(512), json.dumps(css)))
    open(os.path.join(OUT, "cnc", "brand.js"), "w").write(CNC_BRAND_JS)
    theme = open(os.path.join(legacy, "skills/numeracy/hub/cnc", org + "-theme.css"), encoding="utf8").read()
    theme = theme.replace("/* %s %s %s — shared simulator appearance. */" % (ORG, IND, S4S),
                          "/* Ferralith Learning — shared simulator appearance. */")
    theme = theme.replace("--acc-red:#D2181F; --acc-red-deep:#C60016;", "--acc-red:#C25A2C; --acc-red-deep:#B4552D;")
    open(os.path.join(OUT, "cnc", "theme.css"), "w").write(theme)
    files.update({"ferralith-brand.js": "skills/numeracy/hub", "ferralith-brand.css": "skills/numeracy/hub",
                  "cnc/brand.js": "skills/numeracy/hub/cnc", "cnc/theme.css": "skills/numeracy/hub/cnc"})

    counts = {i: 0 for i in range(len(RULES))}
    cut_counts = [0] * len(CUTS)
    unknown, keys = set(), 0
    png_old = None
    for path, ldir in sorted(files.items()):
        full = os.path.join(OUT, path)
        if not path.endswith(TEXT_EXT):
            continue
        s = open(full, encoding="utf8").read()
        o = s
        if path.startswith("bcbc-part-9/") and path.endswith(".svg"):
            s = rebrand_plate(s)
        for ci, (pat_file, rx, new, _) in enumerate(CUTS):
            if pat_file == path or (pat_file.endswith("/*") and path.startswith(pat_file[:-1]) and path.endswith(".html")):
                s, k = rx.subn(new, s)
                cut_counts[ci] += k
        if path == "index.html" or path == "bcbc-part-9/index.html":
            for gid in ("acc-gold", "acc-fig", "acc-word"):
                s, _ = remove_group(s, gid)
            s, _ = replace_lockups(s)
        if path == "bcbc-part-9/index.html":
            s, k = re.subn(r'(<symbol id=")%s-mark("[^>]*>).*?(</symbol>)' % badge,
                           lambda m: m.group(1) + "fl-mark" + re.sub(r'viewBox="[^"]*"', 'viewBox="0 0 1800 1650"', m.group(2))
                           + BR.learning_badge_svg("ix").split("</title>", 1)[1].rsplit("</svg>", 1)[0] + m.group(3), s, flags=re.S)
            s = s.replace('<use href="#%s-mark"/>' % badge, '<use href="#fl-mark"/>')
            if k != 1:
                sys.exit("plate index: badge symbol not found")
        for i, (old, new, _) in enumerate(RULES):
            if old in s:
                counts[i] += s.count(old)
                s = s.replace(old, new)
        s, k = KEY_RE.subn(lambda m: "ferralith-" + m.group(1), s)
        keys += k
        if not path.startswith("cnc/"):
            for a, b in RECOLOUR.items():
                s = re.sub(re.escape(a), b, s, flags=re.I)
            for a, b in RECOLOUR_RGB.items():
                s = re.sub(r"(rgba?\(\s*)%s(\s*[,)])" % r"\s*,\s*".join(a), lambda m: m.group(1) + ", ".join(b) + m.group(2), s)
        s = rewrite_paths(s, ldir, os.path.dirname(path), unknown)
        if s != o:
            open(full, "w", encoding="utf8").write(s)
    # the embedded machine decal in the CNC workshop
    cnc = os.path.join(OUT, "cnc", "index.html")
    s = open(cnc, encoding="utf8").read()
    s, k = re.subn(r"(brandMachineTexture = new THREE\.TextureLoader\(\)\.load\('data:image/png;base64,)[A-Za-z0-9+/=]+",
                   lambda m: m.group(1) + brand_png_b64(512), s)
    if k != 1:
        sys.exit("machine decal not found")
    s = s.replace("width * 1650 / 1800", "width * 1650 / 1800")
    open(cnc, "w", encoding="utf8").write(s)
    # binary samples: the engraved word and the STL header
    for f in ("cnc/samples/plate_mm.dxf", "cnc/samples/plate_mm_binary.dxf"):
        b = open(os.path.join(OUT, f), "rb").read()
        n = b.count(ORG.encode())
        if n != 1:
            sys.exit("%s: expected one engraved word, found %d" % (f, n))
        open(os.path.join(OUT, f), "wb").write(b.replace(ORG.encode(), b"FERRALITH"))
    stl = os.path.join(OUT, "cnc/samples/dome_block_mm.stl")
    b = open(stl, "rb").read()
    head = b"Ferralith Learning trainer sample".ljust(80, b" ")
    if not b[:80].startswith(ORG.encode()):
        sys.exit("STL header changed")
    open(stl, "wb").write(head + b[80:])

    bad = [RULES[i][0] for i in counts if counts[i] < RULES[i][2]]
    if bad:
        sys.exit("rules below their minimum: %r" % bad)
    short = [(CUTS[i][0], CUTS[i][3], cut_counts[i]) for i in range(len(CUTS)) if cut_counts[i] != CUTS[i][3]]
    if short:
        sys.exit("cuts that did not match as expected: %r" % short)
    if unknown:
        sys.exit("paths with no place in the bundle: %r" % sorted(unknown))
    print("wrote %s: %d files, %d storage keys renamed" % (OUT, len(files), keys))


if __name__ == "__main__":
    main()
