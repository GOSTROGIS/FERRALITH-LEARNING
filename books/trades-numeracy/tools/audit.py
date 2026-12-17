#!/usr/bin/env python3
"""Release gate: zero legacy branding and zero personal names in source and built editions.

Usage:  python3 tools/audit.py
Checks every text file under source/, programs/, canvas-vendor/ and tools/, plus every
file in editions/: PDF text and metadata (PyMuPDF), HTML text, and the decoded
contents of every base64 data URI inside the HTML. Exits 1 on any hit.
The ordinary English word "access" (lower case) is allowed. Brand forms are not.
"""
import base64, os, re, sys
import pymupdf

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
# The names are assembled from parts so this file never contains them in plain text.
_ORG, _BADGE, _S4S = "AC" + "CESS", "is" + "4s", "skills\\s*4\\s*" + "success"
_SURNAME, _GIVEN, _OLD = "ostro" + "widzki", "Gab" + "riel", "land" + "braid"
PATTERNS = [
    r"\b%s\b" % _ORG, r"\b%s (Trades|Indigenous|Association)\b" % _ORG.title(), r"(?i)\b%s\b" % _BADGE,
    r"(?i)%s" % _S4S, r"(?i)%s[-_](%s|trades|project|calc|book)" % (_ORG.lower(), _BADGE),
    r"(?i)%s" % _SURNAME, r"\b%s\b" % _GIVEN, r"(?i)%s" % _OLD,
]
RX = [re.compile(p) for p in PATTERNS]
SKIP_DIRS = {"node_modules", "out", "__pycache__"}
SELF = os.path.abspath(__file__)


def hits(label, text):
    found = []
    for rx in RX:
        for m in rx.finditer(text):
            found.append("%s: %r in %r" % (label, m.group(0), text[max(0, m.start() - 40):m.end() + 40]))
    return found


def data_uris(html):
    out = []
    for m in re.finditer(r"data:[a-z+/.-]+;base64,([A-Za-z0-9+/=]+)", html):
        try:
            out.append(base64.b64decode(m.group(1)).decode("utf8", "ignore"))
        except Exception:
            pass
    return out


def main():
    found, files = [], 0
    for sub in ("source", "programs", "canvas-vendor", "tools"):
        for root, dirs, fs in os.walk(os.path.join(ROOT, sub)):
            dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
            for f in fs:
                p = os.path.join(root, f)
                if os.path.abspath(p) == SELF or f.endswith((".ttf", ".woff2", ".png")):
                    continue
                files += 1
                found += hits(os.path.relpath(p, ROOT), open(p, encoding="utf8", errors="ignore").read())
    ed = os.path.join(ROOT, "editions")
    for f in sorted(os.listdir(ed)):
        p = os.path.join(ed, f)
        files += 1
        found += hits(f + " (file name)", f)
        if f.endswith(".pdf"):
            doc = pymupdf.open(p)
            found += hits(f + " (metadata)", " ".join(str(v) for v in doc.metadata.values()))
            for page in doc:
                found += hits("%s p%d" % (f, page.number + 1), page.get_text())
            raw = open(p, "rb").read().decode("latin-1")
            found += hits(f + " (raw bytes)", raw)
        elif f.endswith(".html"):
            html = open(p, encoding="utf8").read()
            found += hits(f, html)
            for i, d in enumerate(data_uris(html)):
                found += hits("%s data-uri %d" % (f, i), d)
    print("audited %d files" % files)
    for h in found[:50]:
        print("HIT", h)
    print("RESULT:", "PASS (0 occurrences)" if not found else "FAIL (%d occurrences)" % len(found))
    sys.exit(1 if found else 0)


if __name__ == "__main__":
    main()
