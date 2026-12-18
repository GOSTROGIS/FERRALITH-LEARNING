#!/usr/bin/env python3
"""Build the CNC workshop as its own app and take it out of Numeracy Hub.

Usage:  python3 apps/cnc-workshop/tools/build_standalone.py <occt-import-js package dir>
Run it after apps/numeracy-hub/tools/build_bundle.py: apps/numeracy-hub/build.sh does both.

It moves the CNC module the Hub bundler writes (apps/numeracy-hub/site/cnc) to
apps/cnc-workshop/site and then:
  * gives it its own badge, favicon and fonts, so nothing loads from the Hub,
  * bundles the STEP/IGES reader (occt-import-js, LGPL-2.1) so STEP opens offline,
  * recolours it to the Ferralith earth and ferrous palette with Space Grotesk and Inter,
    through src/ferralith.css plus a colour map for the values set inside its scripts,
  * redraws the machine badge decal from the current Ferralith Learning badge,
  * points the Hub's CNC tab and full-window link at ../cnc-workshop/.
Every replacement states how often it must match, and the build stops on any miss.
"""
import base64, importlib.util, json, os, re, shutil, subprocess, sys, tempfile, unicodedata, zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(HERE)
REPO = os.path.normpath(os.path.join(APP, "..", ".."))
HUB = os.path.join(REPO, "apps", "numeracy-hub", "site")
SRC = os.path.join(HUB, "cnc")
OUT = os.path.join(APP, "site")
SITE = os.path.normpath(os.path.join(REPO, "..", "ferralith"))
BRAND_PY = os.path.join(SITE, "_brand-src", "build.py")
SITE_FONTS = os.path.join(SITE, "assets", "fonts")
PLEX = "/tmp/fonts/fontsource-ibm-plex-mono-5.3.2"
MISSES = []


def sub(text, old, new, count, where):
    n = text.count(old)
    if n != count:
        MISSES.append("%s: %r found %d, expected %d" % (where, old[:70], n, count))
    return text.replace(old, new)


BRAND_GATE = re.compile(r"IS4S|Skills4Success|ACCESS Indigenous|ACCESS Trades|[A-Z]:[\\/]+Users[\\/]|ostrowidzki", re.I)


def edit(path, pairs):
    s = open(path, encoding="utf8").read()
    for old, new, count in pairs:
        s = sub(s, old, new, count, os.path.relpath(path, REPO))
    open(path, "w", encoding="utf8").write(s)


# The old palette (gold, rust-red, slate and cool greys) mapped onto the earth and ferrous tokens.
EARTH = {
    "ffbc00": "ddb15a", "ffebb2": "e8c27a", "fff8e6": "faf3e4", "ffd766": "e8c27a", "bf8d00": "a8742a",
    "dbc477": "c98d3a", "55461d": "4a3519", "ffda71": "ddb15a", "ffb4b9": "d9946e",
    "c60016": "9e3b22", "940010": "6e2a1a", "9e1217": "9e3b22", "c25a2c": "c4602b", "b4552d": "9e3b22",
    "d2181f": "9e3b22", "8a0e17": "9e3b22", "fae8e9": "f8ede6", "d49a9e": "e3b49e", "e47479": "c9705a",
    "431c22": "3a1f16", "3e341b": "3a2a1c",
    "1a1a1a": "15110e", "4a4e54": "4b4f52", "f4f5f6": "f2ebe0", "e5e7e9": "e5e0da", "d0d0d5": "d3cbbf",
    "24272b": "1c1713", "171719": "15110e", "242427": "241d18", "303034": "2f261f", "59595f": "4a3b2f",
    "c3c3c8": "bcab97", "1a1a1d": "1c1713", "101012": "120f0c", "3b3b40": "3a2f27", "626269": "4a3b2f",
    "444449": "3a2f27", "696970": "4a3b2f", "68686f": "4a3b2f", "d4d4db": "d3cbbf", "e5e5eb": "e8e1d6",
    "d9d9df": "ddd5c8", "08080a": "0c0a08", "27272d": "1f1a15", "3b3b43": "3a2f27", "e4e4eb": "e8e1d6",
    "5e5e69": "4a3b2f", "24242c": "1f1a15", "101014": "0e0b09", "b9bbc5": "bcab97", "5b5b63": "4a3b2f",
    "a3a6ac": "a99b8a", "6f6f78": "4a3b2f", "73737b": "5c4c3f", "08080bd9": "0c0a08d9", "749dc0": "8d989c",
    "99c8ee": "8d989c", "e8f3ed": "e8eedd", "174c34": "3d4a22", "87b59b": "8c9a5a", "777780": "8d989c",
    "8e9298": "8d989c", "77827d": "8d989c",
}
RGBA = {"rgba(26,26,29,": "rgba(28,23,19,", "rgba(255,188,0,": "rgba(221,177,90,",
        "rgba(210,24,31,": "rgba(158,59,34,", "rgba(36,39,43,": "rgba(28,23,19,",
        "rgba(26,26,26,": "rgba(21,17,14,"}
HEX = re.compile(r"#([0-9a-fA-F]{8}|[0-9a-fA-F]{6})\b")


def recolour(rel):
    p = os.path.join(OUT, rel)
    s = open(p, encoding="utf8").read()
    s = HEX.sub(lambda m: "#" + EARTH.get(m.group(1).lower(), m.group(1)), s)
    for a, b in RGBA.items():
        s = s.replace(a, b)
    open(p, "w", encoding="utf8").write(s)


def badge_png(path):
    spec = importlib.util.spec_from_file_location("ferralith_brand", BRAND_PY)
    br = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(br)
    with tempfile.TemporaryDirectory() as d:
        open(os.path.join(d, "b.svg"), "w").write(br.learning_badge_svg(p="dc", plate=True))
        subprocess.run(["rsvg-convert", "-w", "512", "-h", "469", "-o", path, os.path.join(d, "b.svg")], check=True)


LATHE_TOOL_COLOURS = {"#e8742c": "#c4602b", "#16a2a8": "#8c9a5a", "#8d5bd6": "#8d989c", "#2f74d0": "#c98d3a"}


def projects(out):
    """Clean the original 40 projects, generate the library and load it after them."""
    path = os.path.join(out, "training-projects.js")
    head, sep, rest = open(path, encoding="utf8").read().partition("window.CNC_PROJECTS = ")
    if not sep or not rest.rstrip().endswith(";"):
        sys.exit("training-projects.js: unexpected layout")
    data = json.loads(rest.rstrip()[:-1])
    if len(data) != 40:
        sys.exit("training-projects.js: expected 40 projects, found %d" % len(data))
    dropped = 0
    for p in data:
        # a source entry that records a file path on a personal computer is not published
        keep = [s for s in p.get("sources", []) if "path" not in s]
        dropped += len(p.get("sources", [])) - len(keep)
        p["sources"] = keep
        for t in p.get("tools", {}).values():
            if t.get("color") in LATHE_TOOL_COLOURS:
                t["color"] = LATHE_TOOL_COLOURS[t["color"]]
    open(path, "w", encoding="utf8").write(head + sep + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")
    print("training-projects.js: 40 projects, %d personal source entries removed" % dropped)
    gen = os.path.join(HERE, "gen_projects.js")
    lib = os.path.join(out, "training-projects-library.js")
    subprocess.run(["node", gen, lib], check=True)
    shutil.copy(os.path.join(APP, "src", "project-library.js"), os.path.join(out, "project-library.js"))
    edit(os.path.join(out, "index.html"), [
        ('<script src="training-projects.js"></script>',
         '<script src="training-projects.js"></script>\n<script src="training-projects-library.js"></script>', 1),
        ('<script src="training-project-navigation.js"></script>',
         '<script src="training-project-navigation.js"></script>\n<script src="project-library.js"></script>', 1)])
    shutil.copy(os.path.join(APP, "src", "embed.js"), os.path.join(out, "embed.js"))
    edit(os.path.join(out, "index.html"), [
        ('<script src="manual-builder.js"></script>\n</body>',
         '<script src="manual-builder.js"></script>\n<script src="embed.js"></script>\n</body>', 1)])
    # the picker counts the projects it holds and groups them by machine
    edit(os.path.join(out, "training-studio.js"), [
        ("select.innerHTML='<option value=\"\">40 project demonstrations</option>'+CNC_PROJECTS.map(p=>`<option value=\"${esc(p.id)}\">${esc(p.id+' · '+p.title)}</option>`).join('');",
         "select.innerHTML='<option value=\"\">'+CNC_PROJECTS.length+' projects</option>'+[['mill','Mill'],['lathe','Lathe']].map(([m,l])=>"
         "`<optgroup label=\"${l}\">`+CNC_PROJECTS.filter(p=>p.machine===m).map(p=>`<option value=\"${esc(p.id)}\">${esc(p.id+' · '+p.title)}</option>`).join('')+'</optgroup>').join('');", 1)])
    edit(os.path.join(out, "training-project-navigation.js"), [
        ("'Return to the 40-project selector'", "'Return to the project selector'", 1)])

    # every NC program, one zip, CRLF line ends as most controls and editors expect
    lib_text = open(lib, encoding="utf8").read()
    generated = json.loads(lib_text[lib_text.index(".concat(") + 8:lib_text.rindex(");")])
    every = data + generated
    if len(every) != 500 or len({p["id"] for p in every}) != 500:
        sys.exit("project library: expected 500 distinct projects, found %d" % len(every))
    folder = os.path.join(out, "programs", "projects")
    os.makedirs(folder, exist_ok=True)
    with zipfile.ZipFile(os.path.join(folder, "cnc-workshop-projects.zip"), "w", zipfile.ZIP_DEFLATED) as z:
        for p in every:
            if re.search(r"[^\n\x20-\x7e]", p["text"]):
                sys.exit("%s: program text is not plain ASCII" % p["id"])
            info = zipfile.ZipInfo(nc_name(p), date_time=(2026, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(info, p["text"].replace("\n", "\r\n"))
    print("programs/projects/cnc-workshop-projects.zip: %d programs" % len(every))


def nc_name(p):
    """The file name the library's Download button uses: the same rule as project-library.js."""
    s = p["title"].lower().replace("×", "x").replace("ø", "d")
    s = re.sub(r"[^a-z0-9]+", "-", unicodedata.normalize("NFKD", s)).strip("-")
    num = p.get("programNumber") or int(re.search(r"^\s*O\s*(\d+)", p["text"], re.M).group(1))
    return "%s_O%05d_%s.nc" % (p["id"], int(num), s)


def main():
    occt = os.path.join(sys.argv[1], "dist")
    if not os.path.isdir(SRC):
        sys.exit("no CNC module at %s: run the Hub bundler first" % SRC)
    if os.path.isdir(OUT):
        shutil.rmtree(OUT)
    shutil.move(SRC, OUT)

    # ---- the Hub opens the standalone app ----
    edit(os.path.join(HUB, "index.html"), [
        ('href="cnc/index.html"', 'href="../cnc-workshop/index.html"', 1),
        ('data-page="cnc/index.html"', 'data-page="../cnc-workshop/index.html"', 1),
    ])

    # ---- its own brand files ----
    os.makedirs(os.path.join(OUT, "brand"))
    shutil.copy(os.path.join(HUB, "brand", "ferralith-learning-badge.svg"), os.path.join(OUT, "brand"))
    edit(os.path.join(OUT, "brand.js"), [
        ("'../brand/ferralith-learning-badge.svg'", "'brand/ferralith-learning-badge.svg'", 1),
        ("home.href = '../index.html#cnc'; home.target = '_top'; home.textContent = 'Numeracy Hub';",
         "home.href = 'https://ferralith.com/learning/'; home.target = '_blank'; home.rel = 'noopener'; home.textContent = 'Ferralith Learning';", 1),
        ("document.title = 'CNC workshop · Numeracy Hub';", "document.title = 'CNC workshop · Ferralith Learning';", 1),
        ("icon.href = '../icons/favicon.svg';", "icon.href = 'icons/favicon.svg';", 1),
    ])
    edit(os.path.join(OUT, "training-studio.js"), [
        ("src=\"../brand/ferralith-learning-badge.svg\"", "src=\"brand/ferralith-learning-badge.svg\"", 1)])
    # ---- project library: the original 40 cleaned, CNC-041 to CNC-500 generated ----
    projects(OUT)

    # The recorded teaching frame carried its own embedded badge image: it becomes the Ferralith Learning badge.
    studio = os.path.join(OUT, "training-studio.js")
    s = open(studio, encoding="utf8").read()
    s, n = re.subn(r"videoBrand\.src='data:image/svg\+xml;base64,[A-Za-z0-9+/=]+'",
                   "videoBrand.src='brand/ferralith-learning-badge.svg'", s)
    if n != 1:
        sys.exit("training-studio.js: expected one embedded video badge, found %d" % n)
    open(studio, "w", encoding="utf8").write(s)

    # ---- STEP/IGES reader bundled ----
    vend = os.path.join(OUT, "vendor", "occt-import-js")
    os.makedirs(vend)
    for f in ("occt-import-js.js", "occt-import-js.wasm", "license.occt-import-js.txt", "license.occt.txt"):
        shutil.copy(os.path.join(occt, f), vend)

    page = os.path.join(OUT, "index.html")
    edit(page, [
        ("<title>Ferralith CNC Trainer</title>", "<title>CNC workshop · Ferralith Learning</title>", 1),
        ('<link rel="stylesheet" href="manual-builder.css">',
         '<link rel="stylesheet" href="manual-builder.css">\n<link rel="stylesheet" href="ferralith.css">', 1),
        ("/* loaders.js: on-demand DWG and STEP readers, loaded from jsDelivr only when such a file is opened.\n"
         " * DWG: @mlightcad/libredwg-web (GPL-3.0). STEP/IGES: occt-import-js (LGPL-2.1). Neither is bundled.\n"
         " * Lazily loads DWG and STEP readers from jsDelivr only when a file is opened.\n"
         " *   const { entities, layers } = await CadLoaders.readDwg(await file.arrayBuffer());\n",
         "/* loaders.js: the STEP/IGES reader, loaded only when such a file is opened.\n"
         " * occt-import-js (LGPL-2.1), bundled unmodified in vendor/occt-import-js/. DWG drawings are not\n"
         " * read in this app: they are saved as DXF first, which opens offline.\n", 1),
        ("  global.CadLoaders = { readDwg: readDwg, readStep: readStep };", "  global.CadLoaders = { readStep: readStep };", 1),
        # DWG: no reader. A DWG file explains how to save it as DXF.
        (".dxf,.dwg,.svg,", ".dxf,.svg,", 1),
        ("<small>G-code, AutoCAD DXF and DWG, SVG, CSV hole list, STL, STEP and IGES 3D models.</small>",
         "<small>G-code, AutoCAD DXF, SVG, CSV hole list, STL, STEP and IGES 3D models.</small>", 1),
        ("if (sn.kind === 'dwg' || sn.kind === 'step' || sn.kind === 'iges') {\n"
         "        if (typeof CadLoaders === 'undefined') throw new Error('The reader for this format is not part of this page.');\n"
         "        W.busy = sn.kind === 'dwg' ? 'Loading the DWG reader (LibreDWG, about 1.5 MB) and reading the drawing...' : 'Loading the STEP/IGES reader (OpenCascade, about 3 MB) and meshing the solid...';\n"
         "        renderFile();\n"
         "        try {\n"
         "          if (sn.kind === 'dwg') {\n"
         "            const r = await CadLoaders.readDwg(bytes.buffer.slice(0));\n"
         "            W.raw = CAD.parseDXF(CAD.dwgToPairs(r.db)); W.kind = 'dxf'; W.fromDwg = true;\n"
         "          } else {\n"
         "            const r = await CadLoaders.readStep(bytes.buffer.slice(0), null, sn.kind === 'iges');\n"
         "            W.mesh = { tris: CAD.meshFromOcct(r).tris, src: sn.kind.toUpperCase() }; W.kind = 'mesh'; W.units = 'mm';\n"
         "          }\n"
         "        } catch (err)",
         "if (sn.kind === 'dwg') { W.loaderErr = 'DWG drawings are not opened in this app.'; renderFile(); return; }\n"
         "      if (sn.kind === 'step' || sn.kind === 'iges') {\n"
         "        if (typeof CadLoaders === 'undefined') throw new Error('The reader for this format is not part of this page.');\n"
         "        W.busy = 'Loading the STEP/IGES reader (OpenCascade, about 3 MB) and meshing the solid...';\n"
         "        renderFile();\n"
         "        try {\n"
         "          const r = await CadLoaders.readStep(bytes.buffer.slice(0), null, sn.kind === 'iges');\n"
         "          W.mesh = { tris: CAD.meshFromOcct(r).tris, src: sn.kind.toUpperCase() }; W.kind = 'mesh'; W.units = 'mm';\n"
         "        } catch (err)", 1),
        ("DWG and STEP/IGES use an optional reader downloaded when first needed. DXF and STL work offline.",
         "DXF, STL and STEP/IGES all open offline. Save a DWG drawing as DXF first.", 1),
        ("Drawings: AutoCAD DXF (ASCII or binary) and DWG, SVG, or a CSV list of holes",
         "Drawings: AutoCAD DXF (ASCII or binary), SVG, or a CSV list of holes", 1),
        ("var OCCT_BASE = 'https://cdn.jsdelivr.net/npm/occt-import-js@0.0.23/dist/';",
         "var OCCT_BASE = 'vendor/occt-import-js/';", 1),
        ("'<p>The ' + (isDwg ? 'DWG' : 'STEP/IGES') + ' reader is downloaded from cdn.jsdelivr.net the first time it is needed. If this computer is offline, or the page blocks downloads, it cannot load.</p>' +",
         "(isDwg ? '<p>Save the drawing as DXF in AutoCAD, then open the DXF here. DXF opens offline.</p>'"
         " : '<p>The STEP/IGES reader that comes with this app could not start in this browser.</p>') +", 1),
        # read-only measure of the material the run removed, used by tests/run-projects.py
        ("    loadTrainingProject(e) {\n",
         "    removedVolume() {\n"
         "      const st = Scene3D.M && Scene3D.M.stock; if (!st) return null;\n"
         "      let v = 0;\n"
         "      if (st.r && st.dz) { for (let k = 0; k < st.n; k++) v += Math.max(0, st.R * st.R - st.r[k] * st.r[k]) * st.dz; return v * Math.PI; }\n"
         "      if (st.h && st.b) { for (let k = 0; k < st.h.length; k++) v += Math.max(0, st.sz - (st.h[k] - st.b[k])); return v * st.dx * st.dy; }\n"
         "      return null;\n"
         "    },\n"
         "    loadTrainingProject(e) {\n", 1),
        # 3D shop: iron-black floor and background, hematite enamel, goethite trim
        ("renderer.setClearColor(0x15191e, 1);", "renderer.setClearColor(0x15110e, 1);", 1),
        ("scene.fog = new THREE.Fog(0x15191e, 160, 320);", "scene.fog = new THREE.Fog(0x15110e, 160, 320);", 1),
        ("new THREE.Color(0xD2181F).convertSRGBToLinear()", "new THREE.Color(0x9e3b22).convertSRGBToLinear()", 1),
        ("new THREE.Color(0xFFBC00).convertSRGBToLinear()", "new THREE.Color(0xddb15a).convertSRGBToLinear()", 1),
        ("MAT.floor = new THREE.MeshStandardMaterial({ color: 0x2a2f35,", "MAT.floor = new THREE.MeshStandardMaterial({ color: 0x241d18,", 1),
        ("scene.add(new THREE.HemisphereLight(0xe8eef5, 0x2a2f35, 0.8));", "scene.add(new THREE.HemisphereLight(0xf2ebe0, 0x2a221c, 0.8));", 1),
        ("const fill = new THREE.DirectionalLight(0xbcd3ff, 0.35);", "const fill = new THREE.DirectionalLight(0xe6dccb, 0.35);", 1),
        # tool and drawing-layer colours: distinct earth and ferrous tones, no purple, pink or blue
        ("const TOOL_COLORS = ['#e8742c', '#16a2a8', '#8d5bd6', '#2f74d0', '#d6457f', '#5aa83a', '#c99a16', '#d04b3a', '#3e9b8f', '#7a6fe0'];",
         "const TOOL_COLORS = ['#c4602b', '#8c9a5a', '#ddb15a', '#8d989c', '#9e3b22', '#5f7a4a', '#c98d3a', '#6e5a4a', '#b9a37a', '#4d6a6c'];", 1),
        ("const LAYER_COLORS = ['#f2a33a', '#5aa9e6', '#2fa865', '#d6457f', '#c99a16', '#8d5bd6', '#16a2a8', '#e8742c'];",
         "const LAYER_COLORS = ['#ddb15a', '#8d989c', '#8c9a5a', '#9e3b22', '#c98d3a', '#6e5a4a', '#5f7a4a', '#c4602b'];", 1),
        # cast iron, magnetite and warm steel in place of the blue-grey fixtures
        ("MAT.enamelDark = new THREE.MeshStandardMaterial({ color: 0x24272b,", "MAT.enamelDark = new THREE.MeshStandardMaterial({ color: 0x2a221c,", 1),
        ("MAT.trim = new THREE.MeshStandardMaterial({ color: 0x23272c,", "MAT.trim = new THREE.MeshStandardMaterial({ color: 0x2a241f,", 1),
        ("MAT.cast = new THREE.MeshStandardMaterial({ color: 0x4a5058,", "MAT.cast = new THREE.MeshStandardMaterial({ color: 0x4f4a45,", 1),
        ("MAT.vise = new THREE.MeshStandardMaterial({ color: 0x2f4f6f,", "MAT.vise = new THREE.MeshStandardMaterial({ color: 0x4b4f52,", 1),
        ("MAT.glass = new THREE.MeshStandardMaterial({ color: 0xbfd8e8,", "MAT.glass = new THREE.MeshStandardMaterial({ color: 0xd8d2c4,", 1),
        ("MAT.coolant = new THREE.MeshStandardMaterial({ color: 0x6fc3ff,", "MAT.coolant = new THREE.MeshStandardMaterial({ color: 0xd9d4b8,", 1),
        ("MAT.clamp = new THREE.MeshStandardMaterial({ color: 0x2b2e33,", "MAT.clamp = new THREE.MeshStandardMaterial({ color: 0x2e2924,", 1),
        ("MAT.plate = new THREE.MeshStandardMaterial({ color: 0x6d7680,", "MAT.plate = new THREE.MeshStandardMaterial({ color: 0x6f6a62,", 1),
        ("MAT.hit = new THREE.MeshStandardMaterial({ color: 0xd4473b, roughness: 0.5, metalness: 0.2, emissive: 0x5a0d08 });",
         "MAT.hit = new THREE.MeshStandardMaterial({ color: 0xc4602b, roughness: 0.5, metalness: 0.2, emissive: 0x4a1f12 });", 1),
    ])

    # ---- Cutters with helical flutes: end mills, drills and spot drills read as what they are, not as reamers ----
    edit(page, [
        ("  const cyl = (r1, r2, h, mat, seg, parent) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg || 32), mat); m.castShadow = true; m.receiveShadow = true; (parent || root).add(m); return m; };\n",
         "  const cyl = (r1, r2, h, mat, seg, parent) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg || 32), mat); m.castShadow = true; m.receiveShadow = true; (parent || root).add(m); return m; };\n"
         "  // a fluted cutter body: n flutes, each a land at full radius and a rounded gullet, swept up the axis as a right-hand helix\n"
         "  const fluted = (r, h, n, helixDeg, mat, parent) => {\n"
         "    const per = 18, N = n * per, twist = h * Math.tan(helixDeg * Math.PI / 180) / r;\n"
         "    const rings = Math.min(160, Math.max(8, Math.ceil(twist / (Math.PI / 30)) + 2)), pos = [], idx = [];\n"
         "    const rad = k => { const ph = (k % per) / per; return ph < 0.5 ? r : r * (1 - 0.34 * Math.sin(Math.PI * (ph - 0.5) / 0.5)); };\n"
         "    for (let j = 0; j <= rings; j++) { const v = j / rings, y = -h / 2 + v * h, a = -v * twist;\n"
         "      for (let k = 0; k < N; k++) { const th = 2 * Math.PI * k / N + a, rr = rad(k); pos.push(Math.cos(th) * rr, y, Math.sin(th) * rr); } }\n"
         "    for (let j = 0; j < rings; j++) for (let k = 0; k < N; k++) { const a0 = j * N + k, a1 = j * N + (k + 1) % N; idx.push(a0, a0 + N, a1, a1, a0 + N, a1 + N); }\n"
         "    [[0, -h / 2, 0], [rings, h / 2, 1]].forEach(([j, y, top]) => { const c = pos.length / 3; pos.push(0, y, 0);\n"
         "      for (let k = 0; k < N; k++) { const i = j * N + k; pos.push(pos[i * 3], y, pos[i * 3 + 2]); }\n"
         "      for (let k = 0; k < N; k++) { const p = c + 1 + k, q = c + 1 + (k + 1) % N; if (top) idx.push(c, q, p); else idx.push(c, p, q); } });\n"
         "    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();\n"
         "    const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; (parent || root).add(m); return m;\n"
         "  };\n", 1),
        ("          const shank = cyl(r, r, cutLen - tipH, cm, 24, g); shank.position.y = -L + tipH + (cutLen - tipH) / 2;\n",
         "          // flutes: drills most of the body, spot drills a short length, end mills about three diameters; a plain shank above\n"
         "          const bodyH = cutLen - tipH, twisted = shape !== 'tap' && shape !== 'boring', isDrill = shape === 'drill' || shape === 'cone';\n"
         "          const nFl = t.fl || (isDrill ? 2 : 3);\n"
         "          const fluteH = !twisted ? 0 : Math.min(bodyH, shape === 'cone' ? r * 3 : shape === 'drill' ? bodyH * 0.85 : r * 6);\n"
         "          if (bodyH - fluteH > 1e-3) { const shank = cyl(r, r, bodyH - fluteH, cm, 24, g); shank.position.y = -L + tipH + fluteH + (bodyH - fluteH) / 2; }\n"
         "          if (fluteH > 0) { const fb = fluted(r, fluteH, nFl, isDrill ? 30 : 35, cm, g); fb.position.y = -L + tipH + fluteH / 2; }\n", 1),
        ("          } else {\n            for (let i = 0; i < 3; i++) { const fl = box(r * 0.3, (cutLen - tipH) * 0.65, r * 2.06, MAT.trim, 0, -L + tipH + (cutLen - tipH) * 0.35, 0, g); fl.rotation.y = i * Math.PI / 3; }\n          }\n",
         "          }\n", 1),
        ("      o.dia = +t.d || 0.25; o.len = +t.len || 4; o.cr = +t.cr || 0; o.ang = +t.ang || 0; o.w = +t.w || 0;\n",
         "      o.dia = +t.d || 0.25; o.len = +t.len || 4; o.cr = +t.cr || 0; o.ang = +t.ang || 0; o.w = +t.w || 0; o.fl = +t.fl || 0;\n", 1),
    ])

    # ---- Ferralith machines: hematite castings, iron-black panels, gunmetal fixtures ----
    # Material colours become exact brand colours on screen: each is converted from sRGB, as the enamel already was.
    edit(page, [
        ("    MAT.enamel = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x9e3b22)",
         "    const lin = h => new THREE.Color(h).convertSRGBToLinear();\n"
         "    MAT.enamel = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x9e3b22)", 1),
        ("MAT.enamelDark = new THREE.MeshStandardMaterial({ color: 0x2a221c,", "MAT.enamelDark = new THREE.MeshStandardMaterial({ color: lin(0x2a221c),", 1),
        ("MAT.trim = new THREE.MeshStandardMaterial({ color: 0x2a241f,", "MAT.trim = new THREE.MeshStandardMaterial({ color: lin(0x2a241f),", 1),
        ("MAT.steelDark = new THREE.MeshStandardMaterial({ color: 0x575f67,", "MAT.steelDark = new THREE.MeshStandardMaterial({ color: lin(0x5b5f61),", 1),
        ("MAT.cast = new THREE.MeshStandardMaterial({ color: 0x4f4a45,", "MAT.cast = new THREE.MeshStandardMaterial({ color: lin(0x7a3420),", 1),
        ("MAT.vise = new THREE.MeshStandardMaterial({ color: 0x4b4f52,", "MAT.vise = new THREE.MeshStandardMaterial({ color: lin(0x4b4f52),", 1),
        ("MAT.floor = new THREE.MeshStandardMaterial({ color: 0x241d18,", "MAT.floor = new THREE.MeshStandardMaterial({ color: lin(0x241d18),", 1),
        ("MAT.clamp = new THREE.MeshStandardMaterial({ color: 0x2e2924,", "MAT.clamp = new THREE.MeshStandardMaterial({ color: lin(0x2e2924),", 1),
        ("MAT.plate = new THREE.MeshStandardMaterial({ color: 0x6f6a62,", "MAT.plate = new THREE.MeshStandardMaterial({ color: lin(0x6f6a62),", 1),
        # demonstration camera: framed on the stock and its workholding at any frame shape
        ("    follow = name !== 'iso';\n    const T = controls;\n",
         "    if (name === 'demo') {\n"
         "      const vf = THREE.MathUtils.degToRad(camera.fov), hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);\n"
         "      const fit = Math.sin(Math.min(vf, hf) / 2), s = M.setup.stock, C = controls;\n"
         "      follow = true;\n"
         "      if (M.type === 'mill') { C.r = 0.62 * Math.hypot(s.x, s.y, s.z) / fit; C.th = 0.62; C.ph = 0.88; M.head.visible = true; }\n"
         "      else { follow = false; C.target.set(M.ox + s.stickout * 0.5, 0, 0); C.r = 0.55 * Math.hypot(s.stickout * 1.3 + 1, s.dia * 3 + 1) / fit; C.th = 0.08; C.ph = 1.2; }\n"
         "      C.userMoved = false; updateFollow(); C.apply(); return;\n"
         "    }\n"
         "    follow = name !== 'iso';\n    const T = controls;\n", 1),
        ("if(!['part','top','front','iso','finished'].includes(name)) throw Error('Invalid camera view');",
         "if(!['part','top','front','iso','finished','demo'].includes(name)) throw Error('Invalid camera view');", 1),
        # a narrow or portrait view backs the camera off so the whole part stays in frame
        ("    if (M.type === 'mill') M.head.visible = name !== 'top';\n    T.userMoved = false;",
         "    if (name !== 'iso') { const a = camera.aspect || 1; if (a < 1.3) T.r *= Math.min(2.2, 1.3 / a); }\n"
         "    if (M.type === 'mill') M.head.visible = name !== 'top';\n    T.userMoved = false;", 1),
    ])

    # ---- the DWG reader code goes: nothing in the app loads from another site ----
    s = open(page, encoding="utf8").read()
    a0, b0 = s.find("  // ---------- DWG: @mlightcad/libredwg-web"), s.find("  // ---------- STEP: occt-import-js")
    if a0 < 0 or b0 < a0 or s.count("// ---------- DWG: @mlightcad/libredwg-web") != 1:
        MISSES.append("index.html: DWG loader block not found once")
    else:
        s = s[:a0] + s[b0:]
        open(page, "w", encoding="utf8").write(s)

    # ---- machine badge decal from the current badge ----
    png = os.path.join(tempfile.gettempdir(), "cnc-decal.png")
    badge_png(png)
    s = open(page, encoding="utf8").read()
    s, k = re.subn(r"(brandMachineTexture = new THREE\.TextureLoader\(\)\.load\('data:image/png;base64,)[A-Za-z0-9+/=]+",
                   lambda m: m.group(1) + base64.b64encode(open(png, "rb").read()).decode(), s)
    if k != 1:
        MISSES.append("index.html: badge decal found %d times, expected 1" % k)
    open(page, "w", encoding="utf8").write(s)

    # ---- earth palette: the theme's own tokens, then every colour set in the styles and scripts ----
    edit(os.path.join(OUT, "theme.css"), [
        ("/* Ferralith Learning — shared simulator appearance. */\n:root {\n"
         "  --acc-red:#C25A2C; --acc-red-deep:#B4552D; --acc-gold:#FFBC00;\n"
         "  --acc-ink:#1A1A1A; --acc-slate:#4A4E54; --acc-mist:#F4F5F6;\n"
         "  --bg:#171719; --panel:#242427; --panel-2:#303034; --line:#59595F;\n"
         "  --text:#F4F5F6; --muted:#C3C3C8; --accent:#FFBC00;\n"
         "  --start:#247853; --hold:#FFBC00; --stop:#D2181F; --info:#99C8EE;\n"
         "  --f-display:Archivo,\"Arial\",sans-serif;\n"
         "  --f-body:\"IBM Plex Sans\",\"Segoe UI\",Arial,sans-serif;\n",
         "/* Ferralith Learning — simulator appearance, earth and ferrous palette. ferralith.css finishes it. */\n"
         "@font-face{font-family:\"Space Grotesk\";font-style:normal;font-weight:300 700;font-display:swap;src:url(fonts/space-grotesk.woff2) format(\"woff2\")}\n"
         "@font-face{font-family:\"Inter\";font-style:normal;font-weight:100 900;font-display:swap;src:url(fonts/inter.woff2) format(\"woff2\")}\n"
         "@font-face{font-family:\"IBM Plex Mono\";font-style:normal;font-weight:400;font-display:swap;src:url(fonts/ibm-plex-mono-latin-400-normal.woff2) format(\"woff2\")}\n"
         "@font-face{font-family:\"IBM Plex Mono\";font-style:normal;font-weight:600;font-display:swap;src:url(fonts/ibm-plex-mono-latin-600-normal.woff2) format(\"woff2\")}\n"
         ":root {\n"
         "  --acc-red:#C4602B; --acc-red-deep:#9E3B22; --acc-gold:#DDB15A;\n"
         "  --acc-ink:#15110E; --acc-slate:#4B4F52; --acc-mist:#F2EBE0;\n"
         "  --bg:#15110E; --panel:#241D18; --panel-2:#2F261F; --line:#4A3B2F;\n"
         "  --text:#F2EBE0; --muted:#BCAB97; --accent:#C4602B;\n"
         "  --start:#8C9A5A; --hold:#DDB15A; --stop:#9E3B22; --info:#8D989C;\n"
         "  --f-display:\"Space Grotesk\",system-ui,sans-serif;\n"
         "  --f-body:\"Inter\",system-ui,\"Segoe UI\",Arial,sans-serif;\n", 1),
    ])
    for rel in ("theme.css", "training-studio.css", "manual-builder.css", "training-project-navigation.js",
                "manual-engine.js"):
        recolour(rel)
    # The teaching studio draws its 1280 x 720 recording frame on a canvas: same layout as ferralith.css.
    forge = ("(()=>{const g=c.createLinearGradient(0,0,1280,0);g.addColorStop(0,'#9e3b22');"
             "g.addColorStop(.5,'#c4602b');g.addColorStop(1,'#c98d3a');return g})()")
    edit(os.path.join(OUT, "training-studio.js"), [
        ("const text=(v,x,y,size,col='#1A1A1A',", "const text=(v,x,y,size,col='#F2EBE0',", 1),
        ("rect(0,0,1280,720,'#24272b');", "rect(0,0,1280,720,'#1C1713');", 1),
        ("rect(840,64,440,556,'#F4F5F6');rect(840,64,2,556,'#E5E7E9');", "rect(840,64,440,556,'#241D18');rect(840,64,2,556,'#4A3B2F');", 1),
        ("text(project.id,1135,40,19,'#FFEBB2',700);", "text(project.id,1135,40,19,'#DDB15A',700);", 1),
        ("rect(22,81,opWidth,43,'rgba(36,39,43,.93)');", "rect(22,81,opWidth,43,'rgba(21,17,14,.93)');", 1),
        ("'PROJECT & ACTIVE PROGRAM':'PROJECT · READY TO RUN',866,95,12,'#9E1217',700);",
         "'PROJECT & ACTIVE PROGRAM':'PROJECT · READY TO RUN',866,95,12,'#8C9A5A',700);", 1),
        ("wrap(project.title,866,128,390,25,29,'#1A1A1A',750,2);", "wrap(project.title,866,128,390,25,29,'#F2EBE0',750,2);", 1),
        ("text(project.material.name,866,191,14,'#4A4E54',500);", "text(project.material.name,866,191,14,'#BCAB97',500);", 1),
        ("rect(866,207,390,183,'#1A1A1A');", "rect(866,207,390,183,'#15110E');", 1),
        ("rect(870,216+i*26,386,26,'#FFBC00');", "rect(870,216+i*26,386,26,'#DDB15A');", 1),
        ("line.classList.contains('active')?'#1A1A1A':'#F4F5F6'", "line.classList.contains('active')?'#15110E':'#F2EBE0'", 1),
        ("text(v[0],866+i*130,421,11,'#4A4E54');", "text(v[0],866+i*130,421,11,'#BCAB97');", 1),
        ("text(q(v[1]).textContent,866+i*130,447,19,'#1A1A1A',750);", "text(q(v[1]).textContent,866+i*130,447,19,'#F2EBE0',750);", 1),
        ("rect(866,460,390,1,'#E5E7E9');", "rect(866,460,390,1,'#4A3B2F');", 1),
        ("wrap(line,866,my,390,17,24,'#9E1217',600,2)", "wrap(line,866,my,390,17,24,'#DDB15A',600,2)", 1),
        ("rect(24,583,370,27,'rgba(36,39,43,.9)');", "rect(24,583,370,27,'rgba(21,17,14,.9)');", 1),
        ("33,601,12,'#F4F5F6');", "33,601,12,'#F2EBE0');", 1),
        ("rect(0,620,1280,97,'#24272b');", "rect(0,620,1280,97,'#1C1713');", 1),
        ("rect(0,717,1280,3,'#8E9298');", "rect(0,717,1280,3,'#4A3B2F');", 1),
        ("/100,3,'#FFBC00');", "/100,3,%s);" % forge, 1),
    ])
    shutil.copy(os.path.join(APP, "src", "ferralith.css"), os.path.join(OUT, "ferralith.css"))

    os.makedirs(os.path.join(OUT, "fonts"), exist_ok=True)
    for f in ("inter.woff2", "space-grotesk.woff2", "OFL-inter.txt", "OFL-space-grotesk.txt"):
        shutil.copy(os.path.join(SITE_FONTS, f), os.path.join(OUT, "fonts", f))
    for f in ("ibm-plex-mono-latin-400-normal.woff2", "ibm-plex-mono-latin-600-normal.woff2"):
        shutil.copy(os.path.join(PLEX, "files", f), os.path.join(OUT, "fonts", f))
    shutil.copy(os.path.join(PLEX, "LICENSE"), os.path.join(OUT, "fonts", "OFL-ibm-plex-mono.txt"))

    # ---- documentation travels with the app ----
    edit(os.path.join(OUT, "README.md"), [
        ("Open `index.html`, or choose **CNC machining** in Numeracy Hub.",
         "Open `index.html`, or choose **CNC machining** in Numeracy Hub, which opens this app. "
         "The CNC workshop is a stand-alone Ferralith Learning app: it installs on its own and works offline after the first visit.", 1),
        ("The simulator, manual builder, examples, DXF/SVG/CSV and STL imports work locally without a network. Optional DWG and STEP/IGES readers download on demand and need internet access.",
         "The simulator, manual builder, examples, and DXF/SVG/CSV, STL and STEP/IGES imports work locally without a network. DWG drawings are not opened: save them as DXF first.", 1),
        ("The machine models and interface carry the Ferralith Learning badge from `../brand/`, using the Ferralith colour palette.",
         "The machine models and interface carry the Ferralith Learning badge from `brand/`, in the Ferralith earth and ferrous palette "
         "(hematite, rust, limonite, goethite, steel and lichen on iron-black) with Space Grotesk and Inter type from `fonts/`.", 1),
        ("Optional external readers are `@mlightcad/libredwg-web` 0.7.15 (GPL-3.0) and `occt-import-js` 0.0.23 (LGPL-2.1); they are not bundled.",
         "`occt-import-js` 0.0.23 (LGPL-2.1) is bundled unmodified in `vendor/occt-import-js/` with its licence files. "
         "No DWG reader is included.", 1),
        ("Shared branding is in `theme.css` and `brand.js`.",
         "Shared branding is in `theme.css`, `ferralith.css` and `brand.js`.", 1),
    ])
    open(os.path.join(OUT, "THIRD-PARTY-NOTICES.md"), "a", encoding="utf8").write(
        "\n# occt-import-js 0.0.23 and Open CASCADE Technology\n\n"
        "The STEP/IGES reader in `vendor/occt-import-js/` is occt-import-js 0.0.23 by Viktor Kovacs, built on\n"
        "Open CASCADE Technology. Both are distributed under the GNU Lesser General Public License 2.1. The\n"
        "full texts are `vendor/occt-import-js/license.occt-import-js.txt` and `vendor/occt-import-js/license.occt.txt`.\n"
        "The files are unmodified copies of the published npm package and load as separate files, so they\n"
        "can be replaced with another build of the same library. Source: https://github.com/kovacsv/occt-import-js\n"
        "\n# Fonts\n\nSpace Grotesk, Inter and IBM Plex Mono are used under the SIL Open Font License 1.1. See `fonts/`.\n")

    # ---- nothing may still reach into the Hub or carry the old palette ----
    old = re.compile(r"#(ffbc00|ffebb2|fff8e6|ffd766|c60016|d2181f|9e1217|4a4e54|f4f5f6|1a1a1a)\b|0xFFBC00|0xD2181F", re.I)
    for root, _, fs in os.walk(OUT):
        if "vendor" in root:
            continue
        for f in fs:
            if f.endswith((".js", ".html", ".css")):
                p = os.path.join(root, f)
                t = open(p, encoding="utf8", errors="replace").read()
                rel = os.path.relpath(p, OUT)
                for bad in ("'../", '"../', "../index.html", "../brand/", "../icons/", "occt-import-js@", "jsdelivr", "libredwg", "readDwg"):
                    if bad in t:
                        MISSES.append("%s still contains %r" % (rel, bad))
                hits = sorted(set(m.group(0) for m in old.finditer(t)))
                if hits and f != "index.html":
                    MISSES.append("%s still has old colours %s" % (rel, hits))
                # Brand and privacy gate: the text itself and every embedded base64 image.
                blobs = [t] + [base64.b64decode(m.group(1) + "=" * (-len(m.group(1)) % 4)).decode("utf8", "ignore")
                               for m in re.finditer(r"base64,([A-Za-z0-9+/]{40,})=*", t)]
                for blob in blobs:
                    for bad in BRAND_GATE.findall(blob):
                        MISSES.append("%s carries %r" % (rel, bad))
    if MISSES:
        sys.exit("build stopped:\n  " + "\n  ".join(MISSES))
    print("built %s and pointed the Hub at it" % OUT)


if __name__ == "__main__":
    main()
