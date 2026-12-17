#!/usr/bin/env python3
"""Move the book sources to the Ferralith earth and ferrous palette.

Usage:  python3 books/tools/recolour_earth.py

Walks books/ (not node_modules, vendor, build output or editions) and rewrites colours in
CSS, SVG, HTML, JavaScript, JSON and Markdown sources: the old gold family, slate, mist and
cool greys, the royal blue, the pink error tints, and the earlier pink and purple brand palette
all move to their earth and ferrous counterparts. It is the same map the Numeracy Hub and Shape
Canvas builds use. Running it again changes nothing, since no new colour is also an old one.
"""
import os, re, sys

BOOKS = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
SKIP_DIRS = {"node_modules", "vendor", "out", "editions", ".git", "__pycache__"}
EXT = (".css", ".svg", ".html", ".js", ".md", ".json")   # scripts keep their own colour maps
SELF = os.path.abspath(__file__)

HEX = {
    # gold family to goethite and ochre
    "FFBC00": "DDB15A", "FFD766": "E8C27A", "FFEBB2": "F1DDB0", "FFF8E6": "FAF3E4", "BF8D00": "A8742A",
    "FFE08A": "ECCB86", "FFE7A3": "EFD59E", "4A3C14": "4A3519", "5A4716": "5A4020", "2B2412": "2B2016",
    "3A3020": "3A2A1C", "2C2414": "2C2018",
    # royal blue to blued steel
    "16338C": "3F5563", "102364": "2D3F4A", "DDE8FF": "DCE3E6", "99C8EE": "A9B8C0",
    # cool ink and greys to warm
    "1A1A1A": "1A1512", "4A4E54": "4B4F52", "F4F5F6": "F3EEE9", "E5E7E9": "E5E0DA", "8E9298": "8D989C",
    # the old reds and pink tints to rust and hematite
    "D2181F": "C4602B", "C60016": "B4552D", "9E1217": "9E3B22", "E47479": "C9705A", "F08F93": "D9946E",
    "F7B9BC": "EDC6B0", "F6C6C9": "EDC6B0", "FDECEE": "F8EDE6",
    # the earlier site palette and the pink and purple F
    "07081A": "15110E", "0E1030": "1C1713", "13163A": "241D18", "1B1F4D": "2F261F", "232860": "2F261F",
    "2A2F66": "4A3B2F", "F6F4FF": "F2EBE0", "AEB0D6": "BCAB97", "FF6A2B": "C4602B", "FF2E88": "9E3B22",
    "7A5CFF": "8D989C", "16E0B0": "8C9A5A", "3AB8FF": "C98D3A", "FFC83D": "DDB15A", "FF3F5E": "A8442A",
    "B8308F": "6E2A1A", "FFD36A": "E8C27A", "FF9A5C": "D98A4A", "7C1C52": "4A1F12", "FF4A4A": "E0702A",
    "16C49A": "C08A4E", "0F7D63": "8A5A2E",
}
RGB = {("255", "188", "0"): ("221", "177", "90"), ("210", "24", "31"): ("196", "96", "43"),
       ("0", "95", "204"): ("63", "85", "99"), ("26", "26", "26"): ("26", "21", "18")}
HEX_RE = re.compile(r"#(%s)\b" % "|".join(HEX), re.I)


def recolour(s):
    n = 0

    def hx(m):
        nonlocal n
        n += 1
        new = HEX[m.group(1).upper()]
        return "#" + (new.lower() if m.group(1).islower() else new)
    s = HEX_RE.sub(hx, s)
    for a, b in RGB.items():
        s, k = re.subn(r"(rgba?\(\s*)%s(\s*[,)])" % r"\s*,\s*".join(a), lambda m: m.group(1) + ", ".join(b) + m.group(2), s)
        n += k
    return s, n


def main():
    total, files = 0, 0
    for root, dirs, fs in os.walk(BOOKS):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for f in fs:
            p = os.path.join(root, f)
            if not f.endswith(EXT) or os.path.abspath(p) == SELF:
                continue
            s = open(p, encoding="utf8", errors="surrogateescape").read()
            new, n = recolour(s)
            if n:
                open(p, "w", encoding="utf8", errors="surrogateescape").write(new)
                total += n
                files += 1
    print("recoloured %d values in %d files" % (total, files))


if __name__ == "__main__":
    sys.exit(main())
