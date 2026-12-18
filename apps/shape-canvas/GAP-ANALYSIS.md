# Shape Canvas: gap analysis

Audit of the build in this repo (`apps/shape-canvas/site`), 18 December 2026. All 52 shapes were placed on a sheet in the running app, and their size fields, Formulas sections and labels were read back. The Page panel and the Menu were checked the same way.

Each gap is ranked by value to a learner in the fabrication and pipe trades (**High**, **Medium**, **Low**) and by effort (**S**, **M**, **L**). **Building now** marks what this round of work delivers.

## 1. What the app has

- **52 shapes** in four groups:
  - Flat shapes (19): square, rectangle, right, equilateral, isosceles and scalene triangles, parallelogram, rhombus, trapezoid, kite, circle, semicircle, quarter circle, sector, ring (washer), ellipse, regular pentagon, hexagon and octagon.
  - 3D solids (12): cube, rectangular, triangular and hexagonal prisms, cylinder, pipe, cone, cone frustum, square pyramid, square pyramid frustum, sphere, hemisphere.
  - Unusual flat shapes (5): stadium, Reuleaux triangle, ring sector, star, lune.
  - Unusual 3D shapes (16): torus, pipe elbow, mitred cylinder, tool tray, J-hook, spherical cap, capsule, I-beam, channel, angle iron, rectangular tube (HSS), regular polygon prism, tetrahedron, octahedron, dodecahedron, icosahedron.
- For every shape: editable sizes, worked-out sizes that can be edited to work back to the size that gives them, worked formulas (formula, numbers put in, answer) with a calculator key sequence for each line, 3D views and flat patterns for solids.
- Page settings: inch sizes as decimals, to the nearest 1/16 or 1/32, or in feet and inches, snapping, grid, groups, layers, linked sizes, and a practice mode where hidden values become blanks to fill in.
- Pen, highlighter, text, text boxes and callouts, pages, presenter mode, export to PNG and SVG, save and open as a file.
- Three calculator emulators with on-screen key sequences.

## 2. Law of sines and law of cosines

Today 3 of 52 shapes use either law: scalene triangle (angles by the law of cosines and the law of sines ratio), star (edge length and tip angle) and lune (overlap and tip angles). Everywhere else a triangle is solved with right-triangle trigonometry only, so a learner rarely sees the general laws on the shapes where they apply.

**Done, 18 December 2026:** 25 shapes now carry 50 law rows at their starting sizes, checked against the engine's own values for those sizes and 200 random sizes each (10,007 rows, no differences, `tests/laws-check.js`), and every row runs on the calculator.

**What was added (High, M):** a "Law of sines and cosines" group in the Formulas tab of every shape below. Each line shows the law, the numbers put in, the answer and a calculator key sequence, and every answer is checked numerically against the shape's own sizes before release.

| Shape | Triangle used | Added |
| --- | --- | --- |
| Right, isosceles, equilateral triangle | the triangle itself | law of cosines for a side, law of sines for an angle, the common ratio a ÷ sin A |
| Parallelogram, rhombus | two sides and the angle between them | both diagonals by the law of cosines |
| Trapezoid | slanted side, bottom side, base angle | diagonal by the law of cosines |
| Kite | short side, long side, diagonal | corner angles by the law of cosines |
| Sector, quarter circle, ring sector | two radii and the angle between them | chord by the law of cosines, base angle by the law of sines |
| Regular pentagon, hexagon, octagon, hexagonal prism, polygon prism | centre and two corners | side from the corner radius by the law of cosines, corner radius from the side by the law of sines |
| Triangular prism | its end triangle | the end triangle by both laws |
| Square pyramid, pyramid frustum | a sloped face | face angle by the law of cosines |
| Cone, cone frustum | the side profile through the axis | slant by the law of cosines, apex angle by the law of sines |
| Tetrahedron, octahedron, dodecahedron, icosahedron | one face | face angles and edges by both laws |

## 3. Missing shapes

**Done, 18 December 2026:** six new shapes in the Unusual flat shapes group (`src/engine-shapes.js`, added inside the shape engine at build time). Every value was checked against formulas worked out separately, at the starting sizes and 300 random sizes each (8,729 values, no differences, `tests/new-shapes-check.js`), and all 34 formula rows run on the calculator.

| Shape | Why it matters | Value | Effort | |
| --- | --- | --- | --- | --- |
| Circle segment (chord and rise) | Layout of arcs, tank heads and cut plates. Chord, rise and area are everyday trade math | High | S | **Done**: radius, centre angle (law of cosines), arc, area, perimeter |
| Regular polygon, any number of sides | Flat polygons exist only with 5, 6 and 8 sides | High | S | **Done**: 3 to 24 sides, radius by the law of sines, apothem, angles, area |
| Pipe offset (set, travel, run, angle) | The most used calculation in pipe fitting, rolling offsets included | High | M | **Done** as two shapes, pipe offset and rolling pipe offset: travel by the law of sines, run by TOA and checked by the law of cosines, travel multiplier |
| General triangle from any three facts (SSS, SAS, ASA, AAS, SSA with the ambiguous case) | The full law of sines and cosines tool | High | M | **Done**: two new shapes, two angles and a side (ASA, AAS), and two sides and an angle not between them (SSA, both triangles when two fit). SSS and SAS were already in the scalene triangle |
| Rounded rectangle (plate with corner radii) | Base plates, gaskets, cover plates | Medium | S | Next round |
| Triangular and hexagonal pyramids | Completes the pyramid family | Medium | M | Next round |
| Square-to-round transition (flat pattern) | Core sheet metal layout piece | High | L | Later: needs a triangulated net |
| Pipe branch (tee) saddle template | Core pipe layout piece | High | L | Later |

## 4. Labels

Seen on a desktop at 222% zoom with a trapezoid and a scalene triangle on one page:

1. **Labels grow with zoom.** The type is sized in drawing units, so zooming in to read a small shape makes every label large (about 30 px) and they cover the drawing.
2. **Labels overlap.** Angle labels sit on dimension labels.
3. **No size control.** The Page panel has no label size setting.
4. **Hard to work through.** With ten or more labels on one shape there is no way to show only the main sizes.

**Done, 18 December 2026:** all four items below are in (`src/labels.js`). Measured on desktop and phone: label text stays about 15 to 18 px high from 87% to 259% zoom (it was about 30 px at 222%), and no labels cover each other after placement.

**What was added (High, M):**

- Labels keep a steady size on screen as you zoom, a little smaller than today.
- A Label size setting (Small, Medium, Large) on the Page tab.
- A "Main sizes only" switch that hides the worked-out labels and keeps the sizes you type.
- Labels that would cover each other are moved apart.

## 5. Quality of life

| Gap | Value | Effort | |
| --- | --- | --- | --- |
| "Run on calculator" had no key sequence for any angle worked out with sin⁻¹, cos⁻¹ or tan⁻¹, because the key builder could not read inverse trig | High | S | **Done**: the key builder now reads them (2nd SIN, 2nd COS, 2nd TAN on all three calculators). 73 of the 87 angle rows across the 52 shapes now run on the calculator |
| Two shapes placed with Enter land on top of each other | High | S | **Done** (`src/placement.js`): the new one goes to the right of whatever it would cover, and the view follows it |
| No list of keyboard shortcuts in the app | Medium | S | **Done** (`src/help.js`): a Help panel from the Menu or the ? key, with short explanations of each part of the app and the shortcuts. Every shortcut listed was found in the app's own key handling and checked working in a browser |

## 6. Calculators

The three emulators carry other companies' names and model numbers.

**Done, 18 December 2026** (names proposed, waiting for the owner's OK): the same layouts and colours, renamed. The internal ids stay the same, so a calculator chosen earlier and drawing files saved earlier still open the same one. No maker name or model number shows anywhere on the page, in the calculator menu, faceplates, screen-reader labels or notes, with any of the three calculators open, on desktop or phone. The only matches left are internal script names (SharpEL, HP15C) that never show on screen, and "Sharp (mitre)", the corner style for drawn lines.

| Was | Now |
| --- | --- |
| TI-30Xa | Ferralith S-30 |
| Sharp EL-531XT | Ferralith S-50 |
| HP-15C | Ferralith R-15 RPN |
| TI-30XIIS | Ferralith S-32 |
| fx-991ES PLUS C (2nd edition) | Ferralith N-99 |
| TI CX II CAS (colour handheld) | Ferralith G-2 CAS |
| HP colour CAS graphing calculator | Ferralith P-1 CAS |

**Added, 18 December 2026:** the Ferralith S-32 and Ferralith N-99 are in the app's calculator menu, the help panel and the website demonstration, which now plays all five calculators. The N-99 covers every mode on its MODE menu: COMP, CMPLX, STAT, BASE-N, EQN, MATRIX, TABLE, VECTOR, INEQ, VERIF and DIST. `tests/n99-check.cjs` runs 362 checks taken from the worked examples in the original user guide and `tests/s32-check.cjs` runs 101. Both pass. A short list of N-99 behaviours the guide does not show (some error messages and edge cases) was built to match the guide's pattern and is waiting for a check against a real unit.

**G-2 CAS algebra engine, chosen 18 December 2026:** nerdamer-prime 1.5.0 (MIT licence, read from the LICENSE file in the published npm package). It bundles big-integer (Unlicense) and decimal.js (MIT). All three licences allow use in a paid app and in the app stores, provided the licence texts ship with the app, and they are kept beside the engine in `apps/calculators/nspirecx2cas/vendor/nerdamer-prime/`. Ruled out: Giac (GPL-3.0, which conflicts with app store terms) and Algebrite (MIT, but no limit function and no release since 2022). nerdamer 2.1.0 (Apache-2.0) also works and is the fallback. In a first check the engine factored, expanded, simplified, solved quadratics and cubics, differentiated, integrated, took definite integrals and simple limits, and split partial fractions exactly. It did not finish the limit of (1+1/n)^n as n grows, so harder limits need their own work.

**G-2 CAS Calculator app, added 18 December 2026:** the Ferralith G-2 CAS is the sixth calculator in the menu, the help panel and the website demonstration. It has the Calculator app of the handheld: an entry line, a history in textbook form (stacked fractions, roots, powers), exact answers by default, a decimal answer when the entry holds a decimal or with ctrl then enter, the Algebra, Calculus and Number menus, the trig menu, typed letters and function names, ans, and the Degree angle setting. The algebra layer (`apps/calculators/nspirecx2cas/g2-cas.js`) now settles the limit of (1+1/n)^n, which the engine left open. `apps/calculators/tests/g2-check.cjs` checks 41 worked examples from the CAS Reference Guide version 4.5 (factor, expand, limit, solve, derivative, integral and trig), all passing, and `tests/calc-check.py` keys every formula row on the G-2 as on the other five calculators. Not built yet: the other apps of the handheld (Graphs, Geometry, Lists and Spreadsheet, Data and Statistics, Notes, the program editor) and documents with pages. The ctrl functions that belong to those apps (undo, save, new page, templates, catalog symbols, capture, store) are drawn on the keys and do nothing in the Calculator app. Not checked against a real unit: term order for letters other than x, y and z, the order of the terms under a root in a quadratic answer, and ascending order of roots.

**P-1 CAS, added 18 December 2026:** the Ferralith P-1 CAS is the seventh calculator. Its key layout and legends follow the keyboard illustration in the original calculator's User Guide (third edition, December 2017, downloaded from the maker's own server), and its silver keyboard, black top and blue and orange legends follow the same picture. The owner's virtual calculator folder holds only saved apps and settings, no skin, so the guide is the layout source. It has the Home view (decimal answers to 12 significant digits, written without a leading zero as the guide shows) and the CAS view (exact answers, on the same algebra layer as the G-2), each with its own history, Shift and ALPHA, Ans, the fraction key, the Toolbox CAS menu and the relations palette. `apps/calculators/tests/p1-check.cjs` keys 18 worked examples from the guide's Keyboard functions section (printed pages 381 to 385) and its Fractions section (page 15), all passing, and `tests/calc-check.py` keys every formula row on it. It uses the G-2 module's algebra files, so the G-2 must stay in the build. Not built: the apps (Function, Geometry, Spreadsheet and the rest), Plot, Symb and Num views, Vars, templates, the settings screens, units, lists, matrices and programs. Those keys are drawn and do nothing. Two shift legends are left blank because the guide's picture is too small to read them: the one under ( ) and the one under a b/c. Not checked against a real unit: complex answers in Home view (shown as a message), large and small numbers in scientific form, and the fraction key on negative answers.

**G-2 CAS Graphs app, added 18 December 2026:** the G-2 now has a second page. The ⌂ on key opens Home, where 1 picks the Calculator page and 2 the Graphs page, and each page keeps its own entry line. On the Graphs page the entry line reads f1(x)=, f2(x)= and so on, Enter graphs the function, and each graph gets its own colour and its label. Graphs use radians, the Graphing Angle default given in the handheld guidebook. menu holds Zoom - In and Zoom - Out (a factor of 2, as the maker's knowledge base gives it), Zoom - Standard and Graph Trace. While tracing, ◄ ► step along the graph, ▲ ▼ move to the next graph, the point's coordinates show at the lower right and esc stops, as the guidebook describes. Zoom - Standard centres the origin with equal x and y scales, as the knowledge base describes it. The sources read here give no numbers for that window, so its x range of -10 to 10 is the Ferralith choice, not a copy of the handheld. The trace step of one fiftieth of the window width is also a Ferralith choice. Not built yet: Zoom - Box, Quadrant 1, Standard Trig, Standard Data, Zoom - Fit, Window Settings, Analyze Graph, other graph types (parametric, polar, scatter), the grid setting, documents with more pages, and the Geometry, Lists and Spreadsheet, Data and Statistics, Notes and program editor apps. Checked: the G-2, P-1, N-99 and S-32 example suites and every keyed formula row still pass, and the Graphs page was keyed and photographed in Chromium at desktop and phone sizes with no page errors.

## 7. Demo and video

**Building now:** a watch-only demo for ferralith.com/learning that runs through every shape: it places the shape, changes its sizes, shows its formulas and its 3D view or flat pattern, and runs a calculation on the calculator, with captions explaining each function. A new video is recorded from it.
