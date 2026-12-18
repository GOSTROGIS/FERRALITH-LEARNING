#!/usr/bin/env python3
"""Release gate for the Nine Skills books: zero legacy branding, zero personal names.

Usage:  python3 tools/audit.py
Checks every file under source/ and tools/ and every file in editions/ and covers/:
text files as text, PDFs by page text, metadata and raw bytes, Office and zip files by
every member inside them, HTML by its text and the decoded contents of every base64
data URI. Images, audio and video are checked by file name. Exits 1 on any hit.
The ordinary word "access" is allowed, and so is the upper-case phrase in ALLOWED
(a file-permission label taught in the digital-skills chapter). Brand forms are not.
"""
import base64, io, os, re, sys, zipfile
import pymupdf

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
# The names are assembled from parts so this file never contains them in plain text.
_ORG, _BADGE, _S4S = "AC" + "CESS", "is" + "4s", "skills\\s*4\\s*" + "success"
_SURNAME, _GIVEN, _OLD = "ostro" + "widzki", "Gab" + "riel", "land" + "braid"
PATTERNS = [
    r"\b%s\b" % _ORG, r"\b%s (Trades|Indigenous|Association)\b" % _ORG.title(), r"(?i)\b%s\b" % _BADGE,
    r"(?i)%s" % _S4S, r"(?i)%s[-_](%s|trades|project|calc|book)" % (_ORG.lower(), _BADGE),
    r"(?i)%s" % _SURNAME, r"\b%s\b" % _GIVEN, r"(?i)%s" % _OLD,
    r"(?i)skills?\s*for\s*" + "success", r"(?i)\bsfs[-_][a-z]{3}",
]
ALLOWED = [re.compile(r"FILE ACCESS")]
RX = [re.compile(p) for p in PATTERNS]
SKIP_DIRS = {"node_modules", "out", "__pycache__"}
MEDIA = (".png", ".jpg", ".jpeg", ".gif", ".webp", ".mp4", ".webm", ".mp3", ".wav", ".ogg", ".ttf", ".woff", ".woff2", ".ico")
ZIPS = (".zip", ".docx", ".xlsx", ".pptx", ".odt", ".ods", ".epub")
SELF = os.path.abspath(__file__)


def allowed(text, m):
    return any(a.match(text, m.start()) or a.search(text[max(0, m.start() - 6):m.end() + 6]) for a in ALLOWED)


def hits(label, text):
    found = []
    for rx in RX:
        for m in rx.finditer(text):
            if allowed(text, m):
                continue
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


def check_pdf(label, data):
    found = []
    doc = pymupdf.open(stream=data, filetype="pdf")
    found += hits(label + " (metadata)", " ".join(str(v) for v in doc.metadata.values()))
    for page in doc:
        found += hits("%s p%d" % (label, page.number + 1), page.get_text())
    found += hits(label + " (raw bytes)", data.decode("latin-1"))
    return found


def check(label, name, data):
    found = hits(label + " (file name)", name)
    low = name.lower()
    if low.endswith(MEDIA):
        return found
    if low.endswith(".pdf"):
        return found + check_pdf(label, data)
    if low.endswith(ZIPS):
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            for member in z.namelist():
                found += check("%s!%s" % (label, member), member, z.read(member))
        return found
    text = data.decode("utf8", "ignore")
    found += hits(label, text)
    if low.endswith((".html", ".htm", ".svg", ".css")):
        for i, d in enumerate(data_uris(text)):
            found += hits("%s data-uri %d" % (label, i), d)
    return found


def main():
    found, files = [], 0
    for sub in ("source", "tools", "editions", "covers"):
        for root, dirs, fs in os.walk(os.path.join(ROOT, sub)):
            dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
            found += hits(os.path.relpath(root, ROOT) + " (folder name)", os.path.basename(root))
            for f in fs:
                p = os.path.join(root, f)
                if os.path.abspath(p) == SELF:
                    continue
                files += 1
                found += check(os.path.relpath(p, ROOT), f, open(p, "rb").read())
    print("audited %d files" % files)
    for h in found[:60]:
        print("HIT", h)
    print("RESULT:", "PASS (0 occurrences)" if not found else "FAIL (%d occurrences)" % len(found))
    sys.exit(1 if found else 0)


if __name__ == "__main__":
    main()
