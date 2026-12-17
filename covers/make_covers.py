#!/usr/bin/env python3
"""Make the Ferralith Learning book covers.

For each book it writes, into books/<book>/covers/:
  <Name>-cover-front.pdf      front cover at trim size (8.5 x 11 in), for listings and proofs
  <Name>-cover-wrap.pdf       full paperback wrap: back, spine and front with 0.125 in bleed
  <Name>-ebook-cover.jpg      ebook cover, 1600 x 2560 px
  <Name>-cover-preview.png    small preview of the wrap

The wrap follows the KDP paperback rules: spine = page count x thickness per page
(rounded up to an even page count), 0.125 in bleed on the outside edges, and
spine text only above 79 pages. The page count is read from the book's edition PDF.

Usage:  python3 covers/make_covers.py [--paper standard-colour|premium-colour|white|cream]
Needs rsvg-convert, ImageMagick, PyMuPDF and the Inter font.
"""
import argparse, importlib.util, math, os, subprocess
from html import escape
import pymupdf

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
PT = 72.0                     # points per inch
TRIM_W, TRIM_H = 8.5 * PT, 11 * PT
BLEED = 0.125 * PT
PAPER = {"standard-colour": 0.002252, "premium-colour": 0.002347, "white": 0.002252, "cream": 0.0025}

BG = "#07081A"
PAPER_INK = "#F6F4FF"
MUTED = "#AEB0D6"
STRATA = ["#1B1F4D", "#2A2F66", "#232860", "#13163A"]
# Ferralith design system gradients: forge (molten, ember, cobalt) and tide (malachite, sky, cobalt)
DEFS = ('<defs><linearGradient id="forge" x1="0" y1="0" x2="1" y2="0.3"><stop offset="0" stop-color="#FF6A2B"/>'
        '<stop offset="0.48" stop-color="#FF2E88"/><stop offset="1" stop-color="#7A5CFF"/></linearGradient>'
        '<linearGradient id="tide" x1="0" y1="0" x2="1" y2="0.3"><stop offset="0" stop-color="#16E0B0"/>'
        '<stop offset="0.55" stop-color="#3AB8FF"/><stop offset="1" stop-color="#7A5CFF"/></linearGradient>'
        '<radialGradient id="glowA" cx="0.92" cy="0.05" r="0.6"><stop offset="0" stop-color="#7A5CFF" stop-opacity="0.45"/>'
        '<stop offset="1" stop-color="#7A5CFF" stop-opacity="0"/></radialGradient>'
        '<radialGradient id="glowB" cx="0.05" cy="0.95" r="0.55"><stop offset="0" stop-color="#FF2E88" stop-opacity="0.28"/>'
        '<stop offset="1" stop-color="#FF2E88" stop-opacity="0"/></radialGradient></defs>')
# The 3D Strata F comes from the company brand builder in the ferralith site repository.
_spec = importlib.util.spec_from_file_location(
    "brand", os.path.normpath(os.path.join(ROOT, "..", "ferralith", "_brand-src", "build.py")))
BR = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(BR)
DEFS = DEFS.replace("</defs>", BR.defs("cv", "dark") + "</defs>")

TN = "url(#forge)"
SFS = "url(#tide)"
BOOKS = [
    dict(folder="trades-numeracy", name="Ferralith-Trades-Numeracy-Textbook", pdf="Ferralith-Trades-Numeracy-Textbook.pdf",
         series=("Trades ", "Numeracy"), kind="Textbook", accent=TN,
         sub="Whole numbers to trigonometry, with key-by-key calculator steps for the TI-30Xa and the Sharp EL-531XT.",
         blurb=["Workplace mathematics for the trades: whole numbers, fractions, decimals, percent and ratio, units, "
                "formulas, perimeter, area, volume, right triangles and trigonometry.",
                "Whole numbers to trigonometry, with key-by-key calculator steps for the TI-30Xa and the Sharp EL-531XT. "
                "For fabrication, pipe trades, millwright and carpentry pre-apprentices.",
                "Metric and imperial throughout."],
         series_list=["Trades Numeracy: Textbook", "Trades Numeracy: Exercise Book", "Trades Numeracy: Answer Key"]),
    dict(folder="trades-numeracy", name="Ferralith-Trades-Numeracy-Exercise-Book", pdf="Ferralith-Trades-Numeracy-Exercise-Book.pdf",
         series=("Trades ", "Numeracy"), kind="Exercise Book", accent=TN,
         sub="Practice for every chapter of the Trades Numeracy Textbook, in metric and imperial.",
         blurb=["Practice for every chapter of the Trades Numeracy Textbook: skills, shop problems and Shape Canvas "
                "drawings, in metric and imperial.",
                "For fabrication, pipe trades, millwright and carpentry pre-apprentices.",
                "Answers are in the Trades Numeracy Answer Key."],
         series_list=["Trades Numeracy: Textbook", "Trades Numeracy: Exercise Book", "Trades Numeracy: Answer Key"]),
    dict(folder="trades-numeracy", name="Ferralith-Trades-Numeracy-Answer-Key", pdf="Ferralith-Trades-Numeracy-Answer-Key.pdf",
         series=("Trades ", "Numeracy"), kind="Answer Key", accent=TN,
         sub="Answers to the Trades Numeracy Textbook and Exercise Book.",
         blurb=["Answers to every Try it set and worksheet in the Trades Numeracy Textbook, and to every exercise in "
                "the Trades Numeracy Exercise Book, with working for the longer problems."],
         series_list=["Trades Numeracy: Textbook", "Trades Numeracy: Exercise Book", "Trades Numeracy: Answer Key"]),
    dict(folder="skills-for-success", name="Ferralith-Skills-for-Success-Learner-Textbook",
         pdf="Ferralith-Skills-for-Success-Learner-Textbook.pdf",
         series=("Skills for ", "Success"), kind="Learner Textbook", accent=SFS,
         sub="Nine skills for learning, work and community.",
         blurb=["Learn the nine Skills for Success through illustrated explanations, complete practice cases, "
                "individual checks and projects for learning, work and community.",
                "Reading, writing, numeracy, digital, problem solving, communication, collaboration, adaptability, "
                "and creativity and innovation."],
         series_list=["Skills for Success: Learner Textbook", "Skills for Success: Practitioner Guide"]),
    dict(folder="skills-for-success", name="Ferralith-Skills-for-Success-Practitioner-Guide",
         pdf="Ferralith-Skills-for-Success-Practitioner-Guide.pdf",
         series=("Skills for ", "Success"), kind="Practitioner Guide", accent=SFS,
         sub="Teaching the nine Skills for Success.",
         blurb=["Teach the nine Skills for Success with complete cases, visual models, learning routes, lesson plans, "
                "observation tools and answer guidance."],
         series_list=["Skills for Success: Learner Textbook", "Skills for Success: Practitioner Guide"]),
]


def wrap(text, width_pt, size):
    """Greedy word wrap, using an average glyph width of 0.53 em for Inter."""
    per_line = max(8, int(width_pt / (size * 0.53)))
    lines, cur = [], ""
    for w in text.split():
        if len(cur) + len(w) + (1 if cur else 0) > per_line:
            lines.append(cur)
            cur = w
        else:
            cur = (cur + " " + w) if cur else w
    if cur:
        lines.append(cur)
    return lines


def t(x, y, s, size, fill, weight=400, anchor="start", spacing=0, extra="", family="Inter"):
    return ('<text x="%.2f" y="%.2f" font-family="%s" font-size="%.2f" font-weight="%d" fill="%s" '
            'text-anchor="%s" letter-spacing="%.2f"%s>%s</text>') % (x, y, family, size, weight, fill, anchor, spacing, extra, escape(s))


def mark(x, y, h, accent):
    """The 3D Strata F with its front face in the box the flat mark used: top-left (x, y), height h."""
    s = h / 50.0 * 0.86          # the extruded side and top stay inside the flat mark's footprint
    return BR.f_body("dark", p="cv", dx=x - 10 * s, dy=y - 7 * s + h * 0.08, s=s)


def front(b, x0, y0, w, h):
    """The front panel, drawn into the box (x0, y0, w, h) of trim size w x h."""
    m = 0.07 * w
    out = ""
    # strata band in the lower half, one accent bar
    top = y0 + 0.56 * h
    bar_h = 0.034 * h
    gap = 0.012 * h
    lengths = [0.92, 0.66, 0.80, 0.54, 0.72, 0.46]
    for i, L in enumerate(lengths):
        y = top + i * (bar_h + gap)
        col = b["accent"] if i == 2 else STRATA[i % len(STRATA)]
        out += '<rect x="%.2f" y="%.2f" width="%.2f" height="%.2f" fill="%s"/>' % (x0, y, L * w, bar_h, col)
    out += t(x0 + m, y0 + 0.095 * h, "FERRALITH LEARNING", 0.019 * h, MUTED, 600, spacing=0.004 * h)
    size = 0.085 * h
    out += t(x0 + m, y0 + 0.195 * h, b["series"][0].strip(), size, PAPER_INK, 700, family="Space Grotesk")
    out += t(x0 + m, y0 + 0.285 * h, b["series"][1], size, b["accent"], 700, family="Space Grotesk")
    out += t(x0 + m, y0 + 0.355 * h, b["kind"], 0.045 * h, PAPER_INK, 600, family="Space Grotesk")
    out += '<rect x="%.2f" y="%.2f" width="%.2f" height="%.2f" fill="%s"/>' % (x0 + m, y0 + 0.382 * h, 0.16 * w, 0.006 * h, b["accent"])
    for i, line in enumerate(wrap(b["sub"], w - 2 * m, 0.024 * h)):
        out += t(x0 + m, y0 + 0.435 * h + i * 0.034 * h, line, 0.024 * h, PAPER_INK, 400)
    # imprint
    mh = 0.05 * h
    out += mark(x0 + m, y0 + h - m - mh, mh, b["accent"])
    out += t(x0 + m + mh * 1.05, y0 + h - m - mh * 0.55, "Ferralith Learning", 0.019 * h, PAPER_INK, 600)
    out += t(x0 + m + mh * 1.05, y0 + h - m - mh * 0.08, "An imprint of Ferralith Group Inc.", 0.015 * h, MUTED, 400)
    return out


def back(b, x0, y0, w, h):
    m = 0.07 * w
    out = t(x0 + m, y0 + 0.095 * h, "FERRALITH LEARNING", 0.019 * h, MUTED, 600, spacing=0.004 * h)
    y = y0 + 0.16 * h
    size = 0.022 * h
    for para in b["blurb"]:
        for line in wrap(para, w - 2 * m, size):
            out += t(x0 + m, y, line, size, PAPER_INK, 400)
            y += size * 1.45
        y += size * 0.9
    y += size
    out += '<rect x="%.2f" y="%.2f" width="%.2f" height="%.2f" fill="%s"/>' % (x0 + m, y, 0.16 * w, 0.005 * h, b["accent"])
    y += size * 2
    out += t(x0 + m, y, "IN THIS SERIES", 0.015 * h, MUTED, 600, spacing=0.003 * h)
    y += size * 1.5
    for s in b["series_list"]:
        out += t(x0 + m, y, s, 0.018 * h, PAPER_INK, 500)
        y += 0.018 * h * 1.6
    # imprint, bottom left. The bottom right stays clear for the printer's barcode.
    out += t(x0 + m, y0 + h - m - 0.03 * h, "Ferralith Learning, an imprint of Ferralith Group Inc.", 0.014 * h, PAPER_INK, 500)
    out += t(x0 + m, y0 + h - m, "ferralith.com", 0.014 * h, MUTED, 400)
    return out


def spine(b, x0, y0, sw, h, pages):
    if pages <= 79:
        return ""
    clear = 0.0625 * PT + 0.0625 * PT      # KDP text clearance plus binding variance
    room = sw - 2 * clear
    size = min(0.022 * h, room * 0.78)
    if size < 7:
        return ""
    cx = x0 + sw / 2
    out = ('<g transform="translate(%.2f,%.2f) rotate(90)">' % (cx, y0 + 0.06 * h))
    label = b["series"][0] + b["series"][1] + "  \u00b7  " + b["kind"]
    out += t(0, size * 0.36, label, size, PAPER_INK, 700)
    out += "</g>"
    mh = min(room * 0.9, 0.04 * h)
    out += mark(cx - mh * 0.44 * 1.0, y0 + h - 0.06 * h - mh, mh, b["accent"])
    return out


def svg(w, h, body):
    return ('<svg xmlns="http://www.w3.org/2000/svg" width="%.2f" height="%.2f" viewBox="0 0 %.2f %.2f">'
            '%s<rect width="100%%" height="100%%" fill="%s"/><rect width="100%%" height="100%%" fill="url(#glowA)"/>'
            '<rect width="100%%" height="100%%" fill="url(#glowB)"/>%s</svg>') % (w, h, w, h, DEFS, BG, body)


def run(*a):
    subprocess.run(a, check=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--paper", default="standard-colour", choices=sorted(PAPER))
    args = ap.parse_args()
    per_page = PAPER[args.paper]
    for b in BOOKS:
        bdir = os.path.join(ROOT, "books", b["folder"])
        out = os.path.join(bdir, "covers")
        os.makedirs(out, exist_ok=True)
        pages = len(pymupdf.open(os.path.join(bdir, "editions", b["pdf"])))
        pages_even = pages + (pages % 2)
        sw = pages_even * per_page * PT
        base = os.path.join(out, b["name"])
        # front at trim size
        open(base + "-front.svg", "w").write(svg(TRIM_W, TRIM_H, front(b, 0, 0, TRIM_W, TRIM_H)))
        run("rsvg-convert", "-f", "pdf", "-o", base + "-cover-front.pdf", base + "-front.svg")
        # full wrap: bleed | back | spine | front | bleed
        W = BLEED + TRIM_W + sw + TRIM_W + BLEED
        H = BLEED + TRIM_H + BLEED
        body = back(b, BLEED, BLEED, TRIM_W, TRIM_H) + spine(b, BLEED + TRIM_W, BLEED, sw, TRIM_H, pages_even) \
            + front(b, BLEED + TRIM_W + sw, BLEED, TRIM_W, TRIM_H)
        open(base + "-wrap.svg", "w").write(svg(W, H, body))
        run("rsvg-convert", "-f", "pdf", "-o", base + "-cover-wrap.pdf", base + "-wrap.svg")
        run("rsvg-convert", "-w", "1400", "-o", base + "-cover-preview.png", base + "-wrap.svg")
        # ebook, 1600 x 2560 px
        EW, EH = 1600.0, 2560.0
        open(base + "-ebook.svg", "w").write(svg(EW, EH, front(b, 0, 0, EW, EH)))
        run("rsvg-convert", "-w", "1600", "-h", "2560", "-o", base + "-ebook.png", base + "-ebook.svg")
        run("convert", base + "-ebook.png", "-quality", "92", base + "-ebook-cover.jpg")
        for tmp in ("-front.svg", "-wrap.svg", "-ebook.svg", "-ebook.png"):
            os.remove(base + tmp)
        print("%s: %d pages, spine %.4f in (%s), wrap %.3f x %.3f in" % (
            b["name"], pages_even, sw / PT, args.paper, W / PT, H / PT))


if __name__ == "__main__":
    main()
