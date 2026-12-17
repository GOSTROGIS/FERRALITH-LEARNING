# Catalogue and source audit

Audited 2026-12-17. Source repositories are read-only for this
programme; rebranded editions are built here.

## Books

### 1. Skills for Success — Learner Textbook
- Source: `GOSTROGIS/Business` → `curriculum/skills-for-success/`
  (authoring source; chapters in `learner/`, manifest
  `book-manifest.json`, builder `tools/build_books.py`,
  verifier `tools/verify_books.py`)
- Synced copy: `GOSTROGIS/LEGACY_oldb` → `textbook/`
  (`source/textbook/sync.py`, provenance in
  `source/textbook/SOURCE.json`, Business commit 917ba2a, 2026-10-30)
- Current edition: Edition 4, 30 October 2026
- Built files: `learner-textbook.pdf` 7,234,642 bytes;
  `learner-textbook.html` 582,842 bytes
- Working title in manifest: "Nine skills for learning, work and
  community" (Book 1 · Learner textbook)

### 2. Skills for Success — Practitioner Guide
- Source: same Business curriculum tree (`practitioner/`, `answers/`)
- Synced copy: `LEGACY_oldb/textbook/`
- Built files: `practitioner-guide.pdf` 15,897,271 bytes;
  `practitioner-guide.html` 801,354 bytes
- Working title in manifest: "Teaching the nine Skills for Success"
  (Book 2 · Practitioner guide)

### 3. Trades Numeracy — Textbook
- Source: `LEGACY_oldb/source/book/` (`build.js`, `chapters/`,
  `engine/`, `styles/`, `BOOK-BRIEF.md`)
- Built files: `skills/numeracy/books/LEGACY-Trades-Numeracy-Textbook.pdf`
  9,566,131 bytes; web edition 3,153,569 bytes

### 4. Trades Numeracy — Exercise Book
- Source: `LEGACY_oldb/source/book/` (`exercises/`,
  `fillable-pdf.py`, `EXERCISE-BRIEF.md`)
- Built files: `LEGACY-Trades-Numeracy-Exercise-Book.pdf`
  4,334,514 bytes (fillable); web edition 1,608,569 bytes

### 5. Trades Numeracy — Answer Key
- Source: `LEGACY_oldb/source/book/`
- Built files: `LEGACY-Trades-Numeracy-Answer-Key.pdf`
  308,341 bytes; web edition 1,058,631 bytes

## Apps

- **Shape Canvas** — source `LEGACY_oldb/source/canvas/`, live at
  `skills/numeracy/shape-canvas/`.
- **Numeracy Hub** — source `LEGACY_oldb/source/hub/`, live at
  `skills/numeracy/hub/` (includes CNC trainer, calculators under
  `source/calculators/`, exam builder under `source/exam/`).

## Legacy branding to strip

- `LEGACY_oldb/brand/`: LEGACY lockups/symbol SVGs, OLDB badge
  SVG/PNG set, `access-project.css/js`, `BRAND.md`.
- File names carrying the LEGACY prefix (Trades Numeracy set).
- In-text LEGACY / OLDB references throughout chapters, headers,
  footers, and metadata (thousands of occurrences repo-wide;
  per-edition audit required, zero is the gate).

## Build route for rebranded editions

1. Copy authoring sources (Business curriculum tree for the two
   Skills for Success books; `source/book/` for Trades Numeracy;
   `source/canvas/` + `source/hub/` for apps) into this repo —
   never edit the originals.
2. Apply Ferralith Learning identity: covers, title/copyright
   pages, headers/footers, file names, metadata.
3. Rebuild with the existing builders (`build_books.py`,
   `source/book/build.js`) and run the existing verifiers.
4. Assign one ISBN per format per book once the ISBN Canada
   publisher account is approved; print ISBNs on copyright pages
   and back covers.
5. Release paperback (print-on-demand) and ebook editions;
   wrap apps for Google Play, App Store, and Steam.
