# Catalogue

Updated 2026-12-17. Every edition listed here is built from the source in this
repository and passes its release audit (zero legacy-name occurrences across
source, PDF text, PDF metadata, raw PDF bytes and web editions).

## Books

### 1. Skills for Success: Learner Textbook
- Subtitle: Nine skills for learning, work and community
- Source: `books/skills-for-success/source/` (chapters in `learner/`, manifest
  `book-manifest.json`, builder `tools/build_books.py`, verifier
  `tools/verify_books.py`)
- Print edition: `books/skills-for-success/editions/Ferralith-Skills-for-Success-Learner-Textbook.pdf`,
  217 pages, 7,217,793 bytes
- Web edition: `books/skills-for-success/source/learner-textbook.html` (loads
  `source/assets/`)
- Covers: `books/skills-for-success/covers/`

### 2. Skills for Success: Practitioner Guide
- Subtitle: Teaching the nine Skills for Success
- Source: same tree (`practitioner/`, `answers/`)
- Print edition: `books/skills-for-success/editions/Ferralith-Skills-for-Success-Practitioner-Guide.pdf`,
  288 pages, 15,968,980 bytes
- Web edition: `books/skills-for-success/source/practitioner-guide.html` (loads
  `source/assets/`)
- Covers: `books/skills-for-success/covers/`

### 3. Trades Numeracy: Textbook
- Source: `books/trades-numeracy/source/book/` (`build.js`, `chapters/`,
  `engine/`, `styles/`, `BOOK-BRIEF.md`)
- Print edition: `Ferralith-Trades-Numeracy-Textbook.pdf`, 372 pages,
  9,272,449 bytes
- Web edition: `Ferralith-Trades-Numeracy-Textbook-web.html`, 3,030,310 bytes,
  self-contained
- Building-code plates: `books/trades-numeracy/programs/carpentry/bcbc-part-9/`
  (the 20 BCBC Part 9 plates the chapters cite)

### 4. Trades Numeracy: Exercise Book
- Source: `books/trades-numeracy/source/book/` (`exercises/`,
  `fillable-pdf.py`, `EXERCISE-BRIEF.md`)
- Print edition: `Ferralith-Trades-Numeracy-Exercise-Book.pdf`, 143 pages,
  4,377,795 bytes, fillable (1,826 fields, 848 questions, 65 sets)
- Web edition: `Ferralith-Trades-Numeracy-Exercise-Book-web.html`,
  1,486,162 bytes, self-contained

### 5. Trades Numeracy: Answer Key
- Source: `books/trades-numeracy/source/book/`
- Print edition: `Ferralith-Trades-Numeracy-Answer-Key.pdf`, 54 pages,
  263,458 bytes
- Web edition: `Ferralith-Trades-Numeracy-Answer-Key-web.html`, 936,146 bytes,
  self-contained

Trades Numeracy editions are in `books/trades-numeracy/editions/` and covers in
`books/trades-numeracy/covers/`.

## Covers

`covers/make_covers.py` writes, for each book, a front cover at trim size
(8.5 x 11 in), a full paperback wrap (back, spine, front, 0.125 in bleed), a
1600 x 2560 ebook cover and a preview. The spine is page count x paper
thickness, from the KDP published figures: 0.002252 in per page for white or
standard colour, 0.0025 in for cream, 0.002347 in for premium colour. The page
count is read from the edition PDF and rounded up to an even number. Spine text
is printed only above 79 pages. The back cover keeps its lower right corner
clear for the printer's barcode. Rebuild the covers whenever an edition's page
count changes or the paper choice is settled.

## Apps

- **Shape Canvas**: in development, not yet in this repository.
- **Numeracy Hub** (calculators, CNC trainer, exam builder): in development,
  not yet in this repository.

## Release route

1. Keep each book's source in this repository. Build from it with the existing
   builders (`build_books.py`, `source/book/build.js`) and run the existing
   verifiers.
2. Run the release audit (`books/*/tools/audit.py`). Zero occurrences is the
   gate.
3. Assign one ISBN per format per book once the publisher account is approved.
   Print ISBNs on copyright pages and back covers, then rebuild the covers.
4. Release paperback (print-on-demand) and ebook editions.
