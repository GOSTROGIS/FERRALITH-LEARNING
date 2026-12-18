#!/usr/bin/env node
/*
 * Builds the CNC project library: CNC-041 to CNC-500, 230 mill and 230 lathe projects.
 *
 * Every project is computed, not written by hand: the NC program, the narration, the math board and the
 * expected removed volume all come from the same feature list, so they cannot disagree. Cutting data are
 * assigned training assumptions run through the standard formulas n = 1000 Vc / (pi D) and F = n z fz.
 * The output is deterministic: the same script always writes the same file.
 *
 * Usage: node apps/cnc-workshop/tools/gen_projects.js <output .js>
 */
'use strict';
const fs = require('fs');

const IN = 25.4, inch = mm => mm / IN;
const PI = Math.PI;

// ---------- deterministic choice ----------
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pick = (r, list) => list[Math.floor(r() * list.length)];
const between = (r, lo, hi, step) => lo + step * Math.floor(r() * (Math.round((hi - lo) / step) + 1));

// ---------- number formats ----------
const trim = v => { const s = (Math.round(v * 1000) / 1000).toFixed(3).replace(/\.?0+$/, ''); return s === '-0' ? '0' : s; };
const mf = v => trim(v);                                    // mill words: X25, Z-0.5
const lf = v => { const s = trim(v); return s.includes('.') ? s : s + '.'; }; // lathe words: X34., Z-1.5
const nice = v => trim(v);

// ---------- materials (assigned training assumptions) ----------
const MATERIALS = {
  al6061: { name: '6061-T6 aluminium', em: 180, emFz: 0.0031, fm: 180, fmFz: 0.05, spot: 60, spotF: 0.05, drill: 60, drillF: 0.01,
            lathe: 120, rough: 0.18, finish: 0.08, groove: 0.06, cap: 2200, partRpm: 800, ap: 1.0 },
  al7075: { name: '7075-T6 aluminium', em: 150, emFz: 0.0028, fm: 150, fmFz: 0.05, spot: 50, spotF: 0.05, drill: 50, drillF: 0.01,
            lathe: 100, rough: 0.16, finish: 0.08, groove: 0.05, cap: 2200, partRpm: 700, ap: 1.0 },
  brass:  { name: 'C360 free-machining brass', em: 140, emFz: 0.0028, fm: 140, fmFz: 0.05, spot: 50, spotF: 0.05, drill: 50, drillF: 0.01,
            lathe: 110, rough: 0.16, finish: 0.08, groove: 0.05, cap: 2200, partRpm: 700, ap: 1.0 },
  steel:  { name: '1018 low-carbon steel', em: 90, emFz: 0.002, fm: 100, fmFz: 0.06, spot: 20, spotF: 0.04, drill: 22, drillF: 0.008,
            lathe: 90, rough: 0.15, finish: 0.08, groove: 0.04, cap: 1800, partRpm: 450, ap: 0.5 },
  acetal: { name: 'Acetal (POM) engineering plastic', em: 160, emFz: 0.003, fm: 160, fmFz: 0.05, spot: 50, spotF: 0.05, drill: 50, drillF: 0.01,
            lathe: 120, rough: 0.18, finish: 0.08, groove: 0.06, cap: 2200, partRpm: 800, ap: 1.0 },
};
const MAT_KEYS = Object.keys(MATERIALS);

const MILL_CAP = 8000;
const rpmOf = (vc, d, cap) => Math.min(cap, Math.floor(1000 * vc / (PI * d) / 10) * 10);
const uncapped = (vc, d) => 1000 * vc / (PI * d);

// ---------- mill tools ----------
const MILL_TOOLS = {
  face40: { no: 1, name: '40 mm four-insert face mill', type: 'face', shape: 'face', d: 40, fl: 4, kind: 'face_mill' },
  em12:   { no: 2, name: '12 mm three-flute centre-cutting end mill', type: 'endmill', shape: 'flat', d: 12, fl: 3, kind: 'em_square' },
  em10:   { no: 3, name: '10 mm three-flute centre-cutting end mill', type: 'endmill', shape: 'flat', d: 10, fl: 3, kind: 'em_square' },
  em8:    { no: 4, name: '8 mm three-flute centre-cutting end mill', type: 'endmill', shape: 'flat', d: 8, fl: 3, kind: 'em_square' },
  em6:    { no: 5, name: '6 mm three-flute centre-cutting end mill', type: 'endmill', shape: 'flat', d: 6, fl: 3, kind: 'em_square' },
  spot10: { no: 6, name: '10 mm 120 degree spot drill', type: 'spot', shape: 'cone', d: 10, fl: 1, ang: 120, kind: 'spot_drill' },
  dr5:    { no: 7, name: '5 mm 118 degree HSS drill', type: 'drill', shape: 'drill', d: 5, fl: 1, ang: 118, kind: 'drill_hss' },
  dr6:    { no: 8, name: '6 mm 118 degree HSS drill', type: 'drill', shape: 'drill', d: 6, fl: 1, ang: 118, kind: 'drill_hss' },
  dr8:    { no: 9, name: '8 mm 118 degree HSS drill', type: 'drill', shape: 'drill', d: 8, fl: 1, ang: 118, kind: 'drill_hss' },
  dr10:   { no: 10, name: '10 mm 118 degree HSS drill', type: 'drill', shape: 'drill', d: 10, fl: 1, ang: 118, kind: 'drill_hss' },
};
const EM_BY_D = { 12: 'em12', 10: 'em10', 8: 'em8', 6: 'em6' };
const DR_BY_D = { 5: 'dr5', 6: 'dr6', 8: 'dr8', 10: 'dr10' };

// cutting data for one tool in one material
function cut(toolKey, mat) {
  const t = MILL_TOOLS[toolKey], m = MATERIALS[mat];
  let vc, fz, perRev = false;
  if (t.type === 'face') { vc = m.fm; fz = m.fmFz; }
  else if (t.type === 'endmill') { vc = m.em; fz = Math.round(m.emFz * t.d * 1000) / 1000; }
  else if (t.type === 'spot') { vc = m.spot; fz = m.spotF; perRev = true; }
  else { vc = m.drill; fz = Math.round(m.drillF * t.d * 1000) / 1000; perRev = true; }
  const n = rpmOf(vc, t.d, MILL_CAP);
  const z = perRev ? 1 : t.fl;
  const feed = Math.round(n * z * fz * 10) / 10;
  const plunge = Math.max(20, Math.round(feed * 0.25 / 5) * 5);
  return { tool: t, key: toolKey, vc, fz, perRev, n, z, feed, plunge, nRaw: uncapped(vc, t.d), actualVc: PI * t.d * n / 1000 };
}
const nLine = c => `n = ${Math.round(c.vc * 1000)}/(π${c.tool.d}) → S${c.n}`;
const fLine = c => c.perRev ? `F = ${c.n} × ${c.fz} = ${nice(c.feed)} mm/min` : `F = ${c.n} × ${c.z} × ${c.fz} = ${nice(c.feed)} mm/min`;
const fullN = c => `n = 1000 x ${c.vc} / (pi x ${c.tool.d}) = ${c.nRaw.toFixed(2)} rpm, programmed ${c.n} rpm` +
  (c.nRaw > MILL_CAP ? ` (${MILL_CAP} rpm teaching cap).` : ' (rounded down to 10 rpm).');
const fullF = c => (c.perRev ? `F = ${c.n} x ${c.fz} mm/rev = ${nice(c.feed)} mm/min` : `F = ${c.n} x ${c.z} x ${c.fz} = ${nice(c.feed)} mm/min`) +
  `, actual Vc = ${c.actualVc.toFixed(2)} m/min.`;

// ---------- mill program builder ----------
const STOCK = { x: 120, y: 80, z: 25 }, GRIP = 8, JAW_TOP = -(STOCK.z - GRIP), CLEAR = 15;
const MARGIN_BELOW = 6;            // every floor stays at least this far above the jaw tops

class Prog {
  constructor() { this.lines = []; this.n = 0; this.ops = []; }
  block(s) { this.n += 10; this.lines.push(`N${this.n} ${s}`); return this.n; }
  open(op) { op.startN = this.n + 10; this.cur = op; this.ops.push(op); }
  close() { this.cur.endN = this.n; }
}
function millTool(p, c) {
  p.block(`T${c.tool.no} M06`);
  p.block(`S${c.n} M03`);
}
function millHome(p) { p.block(`G00 Z${CLEAR}`); p.block('M09'); p.block('M05'); p.block('G91 G28 Z0'); p.block('G90'); }

function levels(top, floor, ap) {
  const out = [], n = Math.max(1, Math.ceil((floor - top) / ap - 1e-9));
  for (let k = 1; k <= n; k++) out.push(-(top + (floor - top) * k / n));
  return out;
}

// Face the whole top in 0.5 mm levels. Returns removed volume.
function faceOp(p, c, depth) {
  p.block(`G90 G54 G00 X-23 Y15`);
  p.block(`G43 H${c.tool.no} Z${CLEAR} M08`);
  const zs = levels(0, depth, 0.5);
  zs.forEach((z, k) => {
    if (k > 0) { p.block(`G00 Z${CLEAR}`); p.block('G00 X-23 Y15'); }
    p.block(`G01 Z${mf(z)} F${c.plunge}`);
    p.block(`G01 X143 F${nice(c.feed)}`);
    p.block('G01 Y45'); p.block('G01 X-23');
    p.block('G01 Y75'); p.block('G01 X143');
  });
  millHome(p);
  return STOCK.x * STOCK.y * depth;
}

// Rectangular pocket L x W (finished), corners = tool radius. top = current surface depth (>=0).
function rectPocketOp(p, c, f, top) {
  const r = c.tool.d / 2, x0 = f.cx - f.L / 2 + r, x1 = f.cx + f.L / 2 - r, y0 = f.cy - f.W / 2 + r, y1 = f.cy + f.W / 2 - r;
  const step = c.tool.d * 0.6, rows = [];
  const nr = Math.max(1, Math.ceil((y1 - y0) / step - 1e-9));
  for (let k = 0; k <= nr; k++) rows.push(y0 + (y1 - y0) * k / nr);
  p.block(`G90 G54 G00 X${mf(x0)} Y${mf(y0)}`);
  p.block(`G43 H${c.tool.no} Z${CLEAR} M08`);
  p.block(`G01 Z${mf(-top)} F${c.plunge}`);
  const zs = levels(top, f.depth, f.ap);
  for (const z of zs) {
    p.block(`G01 X${mf(x1)} Z${mf(z)} F${c.plunge * 2}`);
    p.block(`G01 X${mf(x0)} F${nice(c.feed)}`);
    let atLeft = true;
    for (let k = 1; k < rows.length; k++) {
      p.block(`G01 Y${mf(rows[k])}`);
      p.block(`G01 X${mf(atLeft ? x1 : x0)}`); atLeft = !atLeft;
    }
    p.block(`G01 X${mf(x0)} Y${mf(y0)}`);
    p.block(`G01 X${mf(x1)}`); p.block(`G01 Y${mf(y1)}`); p.block(`G01 X${mf(x0)}`); p.block(`G01 Y${mf(y0)}`);
  }
  millHome(p);
  return { vol: (f.L * f.W - (4 - PI) * r * r) * (f.depth - top), rows: rows.length, levels: zs.length, box: [x1 - x0, y1 - y0] };
}

// Circular pocket of diameter D, cleared in rings.
function circPocketOp(p, c, f, top) {
  const R = (f.D - c.tool.d) / 2, s = c.tool.d * 0.4;
  const rings = []; const nr = Math.max(1, Math.ceil(R / s - 1e-9));
  for (let k = 1; k <= nr; k++) rings.push(R * k / nr);
  p.block(`G90 G54 G00 X${mf(f.cx)} Y${mf(f.cy)}`);
  p.block(`G43 H${c.tool.no} Z${CLEAR} M08`);
  p.block(`G01 Z${mf(-top)} F${c.plunge}`);
  const zs = levels(top, f.depth, f.ap);
  for (const z of zs) {
    p.block(`G01 Z${mf(z)} F${c.plunge}`);
    for (const q of rings) {
      p.block(`G01 X${mf(f.cx + q)} Y${mf(f.cy)} F${nice(c.feed)}`);
      p.block(`G03 X${mf(f.cx - q)} Y${mf(f.cy)} I${mf(-q)} J0`);
      p.block(`G03 X${mf(f.cx + q)} Y${mf(f.cy)} I${mf(q)} J0`);
    }
    p.block(`G01 X${mf(f.cx)} Y${mf(f.cy)}`);
  }
  millHome(p);
  return { vol: PI * (f.D / 2) ** 2 * (f.depth - top), rings: rings.length, levels: zs.length, R };
}

// Closed straight slot, width = tool diameter, between two centres.
function slotOp(p, c, f, top) {
  const r = c.tool.d / 2;
  p.block(`G90 G54 G00 X${mf(f.xa)} Y${mf(f.ya)}`);
  p.block(`G43 H${c.tool.no} Z${CLEAR} M08`);
  p.block(`G01 Z${mf(-top)} F${c.plunge}`);
  const zs = levels(top, f.depth, f.ap);
  let atA = true;
  for (const z of zs) {
    p.block(`G01 Z${mf(z)} F${c.plunge}`);
    p.block(atA ? `G01 X${mf(f.xb)} Y${mf(f.yb)} F${nice(c.feed)}` : `G01 X${mf(f.xa)} Y${mf(f.ya)} F${nice(c.feed)}`);
    atA = !atA;
  }
  millHome(p);
  const len = Math.hypot(f.xb - f.xa, f.yb - f.ya);
  return { vol: (len * c.tool.d + PI * r * r) * (f.depth - top), len, levels: zs.length };
}

// Open channel along X, entered from outside the stock.
function channelOp(p, c, f, top) {
  const r = c.tool.d / 2, xs = -(r + 3), xe = STOCK.x + r + 3;
  p.block(`G90 G54 G00 X${mf(xs)} Y${mf(f.cy)}`);
  p.block(`G43 H${c.tool.no} Z${CLEAR} M08`);
  const zs = levels(top, f.depth, f.ap);
  let fwd = true;
  for (const z of zs) {
    p.block(`G01 Z${mf(z)} F${c.plunge}`);
    p.block(`G01 X${mf(fwd ? xe : xs)} F${nice(c.feed)}`); fwd = !fwd;
  }
  millHome(p);
  return { vol: STOCK.x * c.tool.d * (f.depth - top), levels: zs.length };
}

// Edge step (shoulder) at one X end, cut in Y-direction passes, open on three sides.
function stepOp(p, c, f, top) {
  const r = c.tool.d / 2, right = f.side === 'right';
  const ys = -(r + 3), ye = STOCK.y + r + 3;
  const xin = right ? STOCK.x - (f.w - r) : f.w - r;          // tool centre at the finished wall
  const xout = right ? STOCK.x + r - 1 : -r + 1;              // outermost pass still overlaps the edge by 1 mm
  const n = Math.max(1, Math.ceil(Math.abs(xin - xout) / (c.tool.d * 0.6) - 1e-9)) + 1;
  const centres = [];
  for (let k = 0; k < n; k++) centres.push(xout + (xin - xout) * k / (n - 1));
  p.block(`G90 G54 G00 X${mf(centres[0])} Y${mf(ys)}`);
  p.block(`G43 H${c.tool.no} Z${CLEAR} M08`);
  const zs = levels(top, f.depth, f.ap);
  zs.forEach((z, j) => {
    if (j > 0) p.block(`G00 X${mf(centres[0])} Y${mf(ys)}`);
    p.block(`G01 Z${mf(z)} F${c.plunge}`);
    let fwd = true;
    for (let k = 0; k < centres.length; k++) {
      if (k > 0) p.block(`G01 X${mf(centres[k])}`);
      p.block(`G01 Y${mf(fwd ? ye : ys)} F${nice(c.feed)}`); fwd = !fwd;
    }
    p.block(`G00 Z${CLEAR}`);
  });
  millHome(p);
  return { vol: f.w * STOCK.y * (f.depth - top), passes: centres.length, levels: zs.length };
}

// Spot then drill a hole pattern.
function drillPoint(d) { return (d / 2) / Math.tan(59 * PI / 180); }
function spotOp(p, c, holes, top, drillD) {
  const h = (drillD / 2) / Math.tan(60 * PI / 180);
  const z = -(top + h);
  p.block(`G90 G54 G00 X${mf(holes[0][0])} Y${mf(holes[0][1])}`);
  p.block(`G43 H${c.tool.no} Z${CLEAR} M08`);
  p.block(`G98 G81 X${mf(holes[0][0])} Y${mf(holes[0][1])} Z${mf(z)} R${mf(3 - top)} F${nice(c.feed)}`);
  for (let k = 1; k < holes.length; k++) p.block(`X${mf(holes[k][0])} Y${mf(holes[k][1])}`);
  p.block('G80');
  millHome(p);
  return { h, z };
}
function drillOp(p, c, holes, top, depth) {
  const d = c.tool.d, peck = depth - top > 3 * d;
  p.block(`G90 G54 G00 X${mf(holes[0][0])} Y${mf(holes[0][1])}`);
  p.block(`G43 H${c.tool.no} Z${CLEAR} M08`);
  const q = Math.max(2, Math.round(d * 0.5 * 2) / 2);
  p.block(peck
    ? `G98 G83 X${mf(holes[0][0])} Y${mf(holes[0][1])} Z${mf(-depth)} R${mf(3 - top)} Q${mf(q)} F${nice(c.feed)}`
    : `G98 G81 X${mf(holes[0][0])} Y${mf(holes[0][1])} Z${mf(-depth)} R${mf(3 - top)} F${nice(c.feed)}`);
  for (let k = 1; k < holes.length; k++) p.block(`X${mf(holes[k][0])} Y${mf(holes[k][1])}`);
  p.block('G80');
  millHome(p);
  const tip = drillPoint(d), full = depth - top - tip;
  return { vol: holes.length * (PI * (d / 2) ** 2 * full + PI / 3 * (d / 2) ** 2 * tip), peck, q, tip, full };
}

// ---------- hole patterns ----------
function gridHoles(cx, cy, nx, ny, px, py) {
  const rows = [];
  for (let j = 0; j < ny; j++) {
    const row = [];
    for (let i = 0; i < nx; i++) row.push([Math.round((cx + (i - (nx - 1) / 2) * px) * 1000) / 1000, Math.round((cy + (j - (ny - 1) / 2) * py) * 1000) / 1000]);
    rows.push(j % 2 ? row.reverse() : row);      // serpentine order keeps rapid travel short
  }
  return [].concat(...rows);
}
function circleHoles(cx, cy, n, pcd, start) {
  const h = [];
  for (let k = 0; k < n; k++) {
    const a = (start + 360 * k / n) * PI / 180;
    h.push([Math.round((cx + pcd / 2 * Math.cos(a)) * 1000) / 1000, Math.round((cy + pcd / 2 * Math.sin(a)) * 1000) / 1000]);
  }
  return h;
}

// ---------- common text ----------
const SOURCES_MILL = [
  { title: 'Sandvik Coromant metric milling formulas',
    url: 'https://cdn.sandvik.coromant.com/files/sitecollectiondocuments/services/metal-cutting-e-learning/formulas-and-definitions/formulas-and-deinitions-for-milling-metric-enu.pdf',
    use: 'n=1000 Vc/(pi D), table feed=n z fz, actual Vc=pi D n/1000. Numerical cutting data are assigned assumptions, not a recommendation from this source.' },
  { title: 'Haas milling programming workbook',
    url: 'https://www.haascnc.com/content/dam/haascnc/en/service/reference/programming-workbooks/mill---programming-workbook.pdf',
    use: 'Metric modes, incremental I/J arc centres, drilling-cycle R/depth and G98 initial-height return.' },
];
const SOURCES_LATHE = [
  { title: 'Sandvik Coromant: metric turning formulas',
    url: 'https://cdn.sandvik.coromant.com/files/sitecollectiondocuments/services/metal-cutting-e-learning/formulas-and-definitions/formulas-and-deinitions-for-turning-metric-enu.pdf',
    supports: 'n = 1000 Vc / (pi D), cutting speed and feed-based cutting time. Numerical cutting conditions are assigned training assumptions, not manufacturer recommendations.' },
  { title: 'Haas lathe G-code list',
    url: 'https://www.haascnc.com/service/service-content/guide-procedures/lathe---g-codes.html',
    supports: 'Lathe meanings of G18, G21, G50, G70/G71, G90/G94, G97 and G99.' },
  { title: 'Haas G71 stock removal',
    url: 'https://www.haascnc.com/service/codes-settings.type%3Dgcode.machine%3Dlathe.value%3DG71.html',
    supports: 'P/Q profile and rough/finish allowance terminology.' },
];
const MILL_LIMITS = [
  'Stock is a height-field geometric removal model: no cutting force, chatter, true chips, tool wear or metrology certification.',
  'Fixed toolholder geometry and workholding defaults must be checked in the actual trainer.',
  'Spindle and feed values are assigned teaching data, not approval for physical shop execution.',
];
const LATHE_LIMITS = [
  'The trainer represents a revolved exterior with 0.005 inch axial samples, not an internal solid model.',
  'External profiles progress from smaller front to larger rear diameters. Recesses use the finite-width parting model.',
  'No tool-nose compensation, bore or thread geometry, turret collision, tolerance certification or chip physics is claimed.',
];
// NC comments stay plain ASCII: real controls reject other characters.
const UP = s => s.replace(/×/g, 'X').replace(/Ø/g, 'D').replace(/[–—−]/g, '-').replace(/[()]/g, '').toUpperCase();

function setupOperation(p) {
  p.open({ id: 'setup', title: 'Establish the stock datum and safe modes', math: [], view: 'iso',
    narration: `The stock is gripped ${GRIP} millimetres deep on parallels, placing both jaw tops at Z ${JAW_TOP}. Every milling floor in this project stays above that level. G21 selects millimetres, G17 the XY plane, G90 absolute coordinates and G94 feed per minute. G40, G49 and G80 cancel any compensation, length offset and canned cycle left from an earlier program.` });
  p.block('(ESTABLISH THE STOCK DATUM AND SAFE MODES)');
  p.block('G21 G17 G40 G49 G80 G90 G94');
  p.close();
}
function verifyOperation(p, inspect) {
  p.open({ id: 'verify', title: 'Retract and inspect the result', math: [], view: 'part',
    narration: `The tool has retracted to Z ${CLEAR} and the machine Z axis has returned home. Inspect ${inspect}. The drawing dimensions are the target. The simulator shows ideal geometric removal and cannot certify size, finish, tool deflection or burr condition.` });
  p.block('(RETRACT AND INSPECT THE RESULT)');
  p.block('G54');
  p.block('M30');
  p.close();
}

// ---------- mill project assembly ----------
function millProject(num, title, mat, steps, inspectText, intro, objectives, family, level) {
  const p = new Prog(); const used = {}; const calcs = []; const featureList = {};
  let vol = 0, top = 0;
  setupOperation(p);
  for (const s of steps) {
    const c = cut(s.tool, mat); used[s.tool] = c;
    p.open({ id: s.id, title: s.title, view: s.view || 'top' });
    p.block(`(${UP(s.title)})`);
    millTool(p, c);
    const res = s.run(p, c, top);
    vol += res.vol || 0;
    if (s.setsTop != null) top = s.setsTop;
    p.cur.math = [nLine(c), fLine(c)].concat(s.math(res, c)).slice(0, 4);
    p.cur.mathDetails = [fullN(c), fullF(c)].concat(s.details(res, c));
    p.cur.narration = s.narrate(res, c);
    calcs.push({ operation: s.id, lines: p.cur.mathDetails });
    Object.assign(featureList, s.feature || {});
    p.close();
  }
  verifyOperation(p, inspectText);
  const tools = {}, lib = {}, data = {};
  for (const c of Object.values(used)) {
    const t = c.tool;
    tools[t.no] = Object.assign({ name: t.name, type: t.type, shape: t.shape, dia: inch(t.d), len: inch(100), flutes: t.fl }, t.ang ? { ang: t.ang } : {});
    lib[t.no] = Object.assign({ kind: t.kind, d: inch(t.d), fl: t.fl, len: inch(100) }, t.ang ? { ang: t.ang } : {});
    data[t.no] = { number: t.no, name: t.name, diameter_mm: t.d, flutes: t.fl, assumed_Vc_m_min: c.vc,
      [c.perRev ? 'assumed_f_mm_rev' : 'assumed_fz_mm']: c.fz, programmed_rpm: c.n, programmed_feed_mm_min: c.feed, actual_Vc_m_min: c.actualVc };
  }
  const id = 'CNC-' + String(num).padStart(3, '0'), O = 41000 + num;
  const text = ['%', `O${O} (${UP(title)})`].concat(p.lines, ['%', '']).join('\n');
  return {
    id, title, machine: 'mill', programNumber: O, family, level,
    material: { name: MATERIALS[mat].name,
      cutting_data_basis: 'Assigned training assumptions for generic carbide milling and spotting tools and HSS drills. No toolmaker series or validated machine process is claimed.',
      coolant: 'M08 enabled during cutting. Flow and thermal effects are not modelled.' },
    stock: { x: inch(STOCK.x), y: inch(STOCK.y), z: inch(STOCK.z) },
    setup: { method: 'vise', params: { grip: inch(GRIP), parallels: 'jaws' } },
    dimensions: { units: 'mm', stock: { ...STOCK }, G54: 'X0/Y0 lower-left stock corner, Z0 original stock top',
      features: featureList, jaw_top_z: JAW_TOP, program_clearance_z: CLEAR },
    learningObjectives: objectives, introNarration: intro, calculations: calcs, sources: SOURCES_MILL,
    text, operations: p.ops, tools, toolLibrary: lib, cuttingData: data,
    conclusionNarration: `The ${title.charAt(0).toLowerCase() + title.slice(1)} is ready for inspection. Check ${inspectText}. Explain which sizes come from the cutter diameter, which come from programmed travel, and which come from the Z datum. A physical machine would also need a reviewed setup, verified tool data and a first-off inspection.`,
    simulationLimits: MILL_LIMITS,
    expected: { removedVolume_mm3: Math.round(vol * 10) / 10, measureAt: 'end' },
  };
}

// ---------- mill step factories ----------
const S = {
  face: depth => ({ id: 'face', title: 'Face a continuous datum', tool: 'face40', view: 'part', setsTop: depth,
    feature: { face: `top faced to Z-${nice(depth)} across the full blank` },
    run: (p, c) => ({ vol: faceOp(p, c, depth), depth }),
    math: () => ['Passes Y15, Y45, Y75 · 30 mm step', `Face depth ${nice(depth)} mm`],
    details: () => ['Three 40 mm passes at Y15, Y45 and Y75 overlap by 10 mm and cover the 80 mm width.', `Face depth ${nice(depth)} mm in ${levels(0, depth, 0.5).length} level(s).`],
    narrate: (r, c) => `The face mill clears the top ${nice(depth)} millimetres with passes along X at Y 15, 45 and 75. Each pass starts and ends clear of the blank, so the cutter enters and leaves in air. The 40 millimetre cutter on a 30 millimetre step overlaps each previous pass by 10 millimetres. At ${c.n} rpm and ${nice(c.feed)} millimetres per minute, the faced surface becomes the new top for every later depth.` }),

  pocket: f => ({ id: f.id || 'pocket', title: 'Clear a rectangular pocket', tool: EM_BY_D[f.d],
    feature: { [f.id || 'pocket']: `${nice(f.L)} x ${nice(f.W)} pocket, depth ${nice(f.depth)}, centre (${nice(f.cx)},${nice(f.cy)}), corner R${nice(f.d / 2)}` },
    run: (p, c, top) => rectPocketOp(p, c, f, top),
    math: (r, c) => [`Box ${nice(r.box[0])} × ${nice(r.box[1])} = size − ${c.tool.d}`, `Floor Z−${nice(f.depth)} · ${r.levels} level(s)`],
    details: (r, c) => [`Tool-centre box = (${nice(f.L)} - ${c.tool.d}) x (${nice(f.W)} - ${c.tool.d}) = ${nice(r.box[0])} x ${nice(r.box[1])} mm.`,
      `Row step ${nice(c.tool.d * 0.6)} mm maximum (60% of D), ${r.rows} rows per level.`, `Floor Z-${nice(f.depth)} in ${r.levels} ramped level(s).`],
    narrate: (r, c) => `The pocket is ${nice(f.L)} by ${nice(f.W)} millimetres and ${nice(f.depth)} deep, centred at X ${nice(f.cx)}, Y ${nice(f.cy)}. The tool centre stays half a cutter diameter inside each wall, so its path box is ${nice(r.box[0])} by ${nice(r.box[1])}. Each level begins with a ramp along the first row instead of a straight plunge, then zig-zag rows clear the floor and a perimeter pass cleans the walls. The corners finish at the cutter radius, ${nice(c.tool.d / 2)} millimetres.` }),

  circle: f => ({ id: f.id || 'bore', title: 'Interpolate and clear a circular recess', tool: EM_BY_D[f.d],
    feature: { [f.id || 'bore']: `D${nice(f.D)} recess, depth ${nice(f.depth)}, centre (${nice(f.cx)},${nice(f.cy)})` },
    run: (p, c, top) => circPocketOp(p, c, f, top),
    math: (r, c) => [`Path R = (${nice(f.D)} − ${c.tool.d})/2 = ${nice(r.R)} mm`, `Floor Z−${nice(f.depth)} · ${r.rings} ring(s)`],
    details: (r, c) => [`Finished diameter ${nice(f.D)}, cutter ${c.tool.d}, final centre radius = (${nice(f.D)} - ${c.tool.d}) / 2 = ${nice(r.R)} mm.`,
      `${r.rings} ring(s) per level, ${r.levels} level(s) to Z-${nice(f.depth)}.`],
    narrate: r => `The recess is ${nice(f.D)} millimetres across, centred at X ${nice(f.cx)}, Y ${nice(f.cy)}. The end mill enters at the centre and clears growing rings, each made of two G03 semicircles with signed I values. The rings overlap, so the middle is removed rather than just outlined. The last ring runs at a ${nice(r.R)} millimetre centre radius: the finished radius minus the cutter radius.` }),

  slot: f => ({ id: f.id || 'slot', title: 'Cut a closed slot', tool: EM_BY_D[f.d],
    feature: { [f.id || 'slot']: `${f.d} mm wide slot from (${nice(f.xa)},${nice(f.ya)}) to (${nice(f.xb)},${nice(f.yb)}), depth ${nice(f.depth)}` },
    run: (p, c, top) => slotOp(p, c, f, top),
    math: r => [`Centres ${nice(r.len)} mm apart`, `Length ${nice(r.len + f.d)} · Z−${nice(f.depth)}`],
    details: r => [`Overall slot length = centre distance + D = ${nice(r.len)} + ${f.d} = ${nice(r.len + f.d)} mm.`, `${r.levels} level(s) to Z-${nice(f.depth)}, alternating direction.`],
    narrate: r => `A ${f.d} millimetre end mill cuts a slot exactly its own width. Both slot ends are half circles of the cutter, so the overall length is the ${nice(r.len)} millimetre centre distance plus one diameter, ${nice(r.len + f.d)} millimetres. The tool steps down at each end in turn and cuts back the other way, so no level needs a retract.` }),

  channel: f => ({ id: 'channel', title: 'Cut an open channel', tool: EM_BY_D[f.d],
    feature: { channel: `${f.d} mm open channel along X at Y${nice(f.cy)}, depth ${nice(f.depth)}` },
    run: (p, c, top) => channelOp(p, c, f, top),
    math: r => [`Width = D = ${f.d} mm`, `Z−${nice(f.depth)} in ${r.levels} level(s)`],
    details: r => [`Open channel along X, entering and leaving ${nice(f.d / 2 + 3)} mm beyond each end.`, `${r.levels} level(s) to Z-${nice(f.depth)}.`],
    narrate: r => `The channel runs the full 120 millimetre length at Y ${nice(f.cy)}. Each level steps down outside the blank and feeds straight through, so the cutter never plunges into material. Its width is the cutter diameter, ${f.d} millimetres, and ${r.levels} level${r.levels > 1 ? 's reach' : ' reaches'} the ${nice(f.depth)} millimetre floor.` }),

  step: f => ({ id: 'step', title: 'Mill an edge step', tool: EM_BY_D[f.d], view: 'part',
    feature: { step: `${nice(f.w)} wide x ${nice(f.depth)} deep step along the ${f.side} end` },
    run: (p, c, top) => stepOp(p, c, f, top),
    math: r => [`Step ${nice(f.w)} wide × ${nice(f.depth)} deep`, `${r.passes} passes · ${r.levels} level(s)`],
    details: (r, c) => [`Finished wall at X${nice(f.side === 'right' ? STOCK.x - f.w : f.w)}, tool centre ${nice(c.tool.d / 2)} mm off the wall.`, `${r.passes} Y-direction passes, ${r.levels} level(s).`],
    narrate: (r, c) => `This step leaves a shoulder ${nice(f.w)} millimetres in from the ${f.side} end, ${nice(f.depth)} millimetres deep. The passes run in Y from beyond one side of the blank to beyond the other, so every pass is open at both ends. The last pass puts the cutter centre ${nice(c.tool.d / 2)} millimetres from the finished wall.` }),

  spot: (holes, drillD) => ({ id: 'spot', title: 'Spot the hole locations', tool: 'spot10',
    run: (p, c, top) => Object.assign(spotOp(p, c, holes, top, drillD), { vol: 0 }),
    math: r => [`120° spot: h = ${nice(drillD / 2)}/tan60° = ${nice(r.h)}`],
    details: r => [`Spot to a ${drillD} mm diameter: depth = (${drillD}/2)/tan 60 = ${r.h.toFixed(4)} mm below the surface.`],
    narrate: r => `A 120 degree spot drill marks all ${holes.length} positions first, so the drill starts true instead of wandering. Spotting to ${drillD} millimetres across takes a depth of ${nice(r.h)} millimetres: half the diameter divided by the tangent of 60 degrees. G98 returns the tool to its starting height between holes, and G80 cancels the cycle.` }),

  drill: (holes, d, depth, pattern) => ({ id: 'drill', title: 'Drill the specified pattern', tool: DR_BY_D[d],
    feature: { holes: `${holes.length} x D${d} blind holes to Z-${nice(depth)} (tip), ${pattern}` },
    run: (p, c, top) => drillOp(p, c, holes, top, depth),
    math: r => [`Point h = ${d}/(2tan59°) = ${nice(r.tip)}`, r.peck ? `G83 peck Q${nice(r.q)} · tip Z−${nice(depth)}` : `G81 · tip Z−${nice(depth)}`],
    details: r => [`Drill point height = ${d}/(2 tan 59) = ${r.tip.toFixed(4)} mm.`, `Full-diameter depth below the surface = ${r.full.toFixed(4)} mm.`,
      r.peck ? `Depth exceeds 3 x D, so G83 pecks ${nice(r.q)} mm at a time to clear chips.` : 'Depth is within 3 x D, so a single G81 feed is used.'],
    narrate: r => `The ${d} millimetre drill follows the same ${holes.length} positions: ${pattern}. The programmed Z is the drill tip, ${nice(depth)} millimetres below the original top. The 118 degree point is ${nice(r.tip)} millimetres long, so the full diameter stops that much short of the tip. ${r.peck ? `Because the hole is deeper than three diameters, G83 pecks ${nice(r.q)} millimetres at a time and retracts to clear chips.` : 'The hole is no deeper than three diameters, so G81 drills it in one feed.'}` }),
};

// ---------- mill families ----------
const MILL_NAMES = {
  face: ['Datum surfacing plate', 'Inspection reference block', 'Fixture base blank', 'Squared tooling plate', 'Machine-bed shim blank', 'Surface-finish coupon'],
  pocket: ['Sensor housing pocket', 'Parts-tray recess', 'Battery-bay plate', 'Gauge-block cradle', 'Control-box cover pocket', 'Instrument bezel pocket', 'Relief-pocket plate', 'Tool-holder nest'],
  circle: ['Bearing seat recess', 'Gauge-dial recess', 'Locating-puck seat', 'Lens-cell recess', 'Spindle-nose seat', 'Cup counterbore plate'],
  slot: ['Adjustment-slot bracket', 'Keyway practice block', 'Tension-slot plate', 'Clamp-guide slot', 'Cam-follower track'],
  channel: ['Cable-guide channel', 'Coolant-trough plate', 'Drain-channel block', 'Rail-seat channel'],
  holes: ['Mounting-hole plate', 'Manifold drilling blank', 'Breadboard plate', 'Bolt-circle flange', 'Fixture dowel plate', 'Terminal-strip plate'],
  step: ['Shouldered clamp block', 'Edge-step locator', 'Rebated base plate', 'Shoulder datum block'],
  combo: ['Motor mount plate', 'Pump adaptor plate', 'Instrument base', 'Junction-box lid', 'Encoder mount', 'Valve body blank', 'Bracket base plate'],
  flange: ['Flange register plate', 'Bearing housing plate', 'Spigot adaptor plate', 'Pilot-bore flange'],
};

function millFamily(kind, k, num) {
  const r = rng(num * 7919 + 17);
  const mat = pick(r, MAT_KEYS), m = MATERIALS[mat];
  const ap = m.ap, cx = 60, cy = 40;
  const maxFloor = STOCK.z - GRIP - MARGIN_BELOW;     // 11 mm: floors never go deeper than Z-11
  const base = MILL_NAMES[kind][k % MILL_NAMES[kind].length];
  const blank = `a 120 by 80 by 25 millimetre ${m.name} blank`;
  if (kind === 'face') {
    const depth = pick(r, [0.3, 0.5, 0.8, 1.0, 1.5, 2.0]);
    return millProject(num, `${base}, ${nice(depth)} mm face`, mat, [S.face(depth)],
      `the faced top for flatness and the ${nice(depth)} millimetre stock reduction`,
      `This project faces ${blank} to make a clean datum surface. The lower left stock corner is X zero, Y zero, and the original top is Z zero. Watch how the three passes overlap to cover the full width.`,
      ['Choose a face-mill stepover that covers the full width', 'Calculate spindle speed and table feed from Vc and fz', 'Explain why a faced top becomes the Z reference'],
      'Facing', 1);
  }
  if (kind === 'pocket') {
    const d = pick(r, [6, 8, 10, 12]);
    const L = between(r, 30, 90, 2), W = between(r, 20, 56, 2), depth = Math.min(maxFloor, between(r, 2, 8, 0.5));
    const px = between(r, -1, 1, 1) * Math.max(0, (STOCK.x - L) / 2 - 10), py = between(r, -1, 1, 1) * Math.max(0, (STOCK.y - W) / 2 - 10);
    const f = { L, W, depth, cx: cx + px, cy: cy + py, d, ap };
    return millProject(num, `${base} ${L} × ${W}`, mat, [S.pocket(f)],
      `the ${L} by ${W} millimetre pocket, its ${nice(depth)} millimetre depth and the ${nice(d / 2)} millimetre corner radii`,
      `This project clears a rectangular pocket in ${blank}. The pocket is ${L} by ${W} millimetres and ${nice(depth)} deep. Follow how the tool-centre path sits inside the walls, how each level ramps in, and how a final perimeter pass cleans the walls.`,
      ['Offset a pocket outline to the cutter centre', 'Ramp into a level instead of plunging', 'Explain why pocket corners finish at the cutter radius'],
      'Pockets', d <= 6 || depth > 6 ? 2 : 1);
  }
  if (kind === 'circle') {
    const d = pick(r, [6, 8, 10, 12]);
    const D = between(r, Math.max(16, d + 6), 56, 2), depth = Math.min(maxFloor, between(r, 2, 7, 0.5));
    const f = { D, depth, cx: cx + between(r, -1, 1, 1) * Math.max(0, 50 - D / 2), cy, d, ap };
    return millProject(num, `${base} D${D}`, mat, [S.circle(f)],
      `the ${D} millimetre recess diameter and its ${nice(depth)} millimetre depth`,
      `This project interpolates a round recess ${D} millimetres across and ${nice(depth)} deep in ${blank}. No hole-sized tool is used: the diameter comes from the arc radius the program commands. Watch the rings grow outward on each level.`,
      ['Compute the tool-centre radius for an internal circle', 'Write full circles from two G03 semicircles with I and J', 'Clear the centre before finishing the wall'],
      'Circular recesses', D > 40 ? 2 : 1);
  }
  if (kind === 'slot') {
    const d = pick(r, [6, 8, 10, 12]);
    const len = between(r, 20, 70, 2), depth = Math.min(maxFloor, between(r, 2, 8, 0.5));
    const along = r() < 0.6 ? 'x' : 'y';
    const ln = along === 'x' ? len : Math.min(len, 40);
    const f = along === 'x' ? { xa: cx - ln / 2, ya: cy, xb: cx + ln / 2, yb: cy, depth, d, ap }
                            : { xa: cx, ya: cy - ln / 2, xb: cx, yb: cy + ln / 2, depth, d, ap };
    return millProject(num, `${base} ${d} × ${ln + d}`, mat, [S.slot(f)],
      `the ${d} millimetre slot width, its ${ln + d} millimetre overall length and ${nice(depth)} millimetre depth`,
      `This project cuts a closed slot ${d} millimetres wide in ${blank}, running along ${along.toUpperCase()}. The slot width is the cutter itself, so the only programmed sizes are the centre distance and the depth.`,
      ['Relate slot width to cutter diameter', 'Calculate overall slot length from centre distance', 'Step down at alternating ends without retracting'],
      'Slots', 1);
  }
  if (kind === 'channel') {
    const d = pick(r, [8, 10, 12]), depth = Math.min(maxFloor, between(r, 2, 6, 0.5));
    const f = { cy: between(r, 25, 55, 5), depth, d, ap };
    return millProject(num, `${base} ${d} × ${nice(depth)}`, mat, [S.channel(f)],
      `the ${d} millimetre channel width, its ${nice(depth)} millimetre depth and its Y${nice(f.cy)} position`,
      `This project cuts an open channel through the full length of ${blank}. Entering from outside the stock means the end mill never plunges into material.`,
      ['Enter a cut from outside the stock', 'Step a channel to depth in equal levels'], 'Channels', 1);
  }
  if (kind === 'step') {
    const d = pick(r, [10, 12]), w = between(r, 8, 24, 2), depth = Math.min(maxFloor, between(r, 3, 10, 1));
    const f = { w, depth, d, ap, side: r() < 0.5 ? 'left' : 'right' };
    return millProject(num, `${base} ${w} × ${depth}`, mat, [S.step(f)],
      `the ${w} millimetre step width, its ${depth} millimetre depth and the square inside corner`,
      `This project mills a step along the ${f.side} end of ${blank}. Every pass is open at both ends, which makes this one of the simplest ways to put a shoulder on a part.`,
      ['Plan stepover passes across a shoulder width', 'Keep the cutter centre offset from a finished wall'], 'Steps and shoulders', 1);
  }
  if (kind === 'holes') {
    const d = pick(r, [5, 6, 8, 10]);
    const depth = Math.min(maxFloor + 2, between(r, Math.max(6, d), Math.min(13, 4 * d), 0.5));
    let holes, pattern;
    const style = pick(r, ['grid', 'grid', 'circle', 'line']);
    if (style === 'grid') {
      const nx = between(r, 2, 4, 1), ny = between(r, 2, 3, 1);
      const px = Math.min(between(r, 16, 40, 2), Math.floor(90 / (nx - 1))), py = Math.min(between(r, 16, 40, 2), Math.floor(50 / (ny - 1)));
      holes = gridHoles(cx, cy, nx, ny, px, py);
      pattern = `a ${nx} by ${ny} grid at ${px} by ${py} millimetre pitch`;
    } else if (style === 'circle') {
      const n = pick(r, [3, 4, 5, 6, 8]), pcd = between(r, 30, 56, 2);
      holes = circleHoles(cx, cy, n, pcd, pick(r, [0, 45, 90]));
      pattern = `${n} holes on a ${pcd} millimetre pitch circle`;
    } else {
      const n = between(r, 3, 6, 1), pitch = between(r, 14, Math.floor(96 / (n - 1)), 2);
      holes = gridHoles(cx, cy, n, 1, pitch, 0);
      pattern = `${n} holes in a line at ${pitch} millimetre pitch`;
    }
    return millProject(num, `${base}, ${holes.length} × D${d}`, mat, [S.spot(holes, d), S.drill(holes, d, depth, pattern)],
      `${holes.length} holes of ${d} millimetre diameter, ${pattern}, drilled to a ${nice(depth)} millimetre tip depth`,
      `This project spots and drills ${pattern} in ${blank}. Each hole is ${d} millimetres across with its tip ${nice(depth)} millimetres down. The spot drill and the drill share the same coordinates.`,
      ['Spot before drilling so the drill starts true', 'Separate programmed tip depth from full-diameter depth', 'Choose G81 or G83 from the depth-to-diameter ratio'],
      'Hole patterns', depth > 3 * d ? 2 : 1);
  }
  if (kind === 'combo') {
    const face = pick(r, [0.5, 1.0]);
    const d = pick(r, [8, 10, 12]);
    const L = between(r, 30, 56, 2), W = between(r, 20, 36, 2), depth = between(r, face + 2, Math.min(maxFloor, face + 6), 0.5);
    const f = { L, W, depth, cx, cy, d, ap };
    const hd = pick(r, [5, 6, 8]);
    const hx = Math.min(52, L / 2 + 10 + hd / 2), hy = Math.min(30, W / 2 + 8 + hd / 2);
    const holes = gridHoles(cx, cy, 2, 2, 2 * hx, 2 * hy);
    const hdepth = between(r, Math.max(face + 6, 8), 13, 0.5);
    return millProject(num, `${base} ${L} × ${W}`, mat,
      [S.face(face), S.pocket(f), S.spot(holes, hd), S.drill(holes, hd, hdepth, `four corner holes ${nice(2 * hx)} by ${nice(2 * hy)} apart`)],
      `the faced datum, the ${L} by ${W} pocket ${nice(depth)} millimetres below the original top, and the four ${hd} millimetre holes`,
      `This project combines facing, pocketing and drilling on ${blank}. The top is faced first, so the pocket and holes start from a clean surface. Every depth is still measured from the original Z zero.`,
      ['Sequence face, pocket and drill operations', 'Measure later depths from the original Z zero', 'Space holes clear of a pocket wall'],
      'Combined parts', 3);
  }
  if (kind === 'flange') {
    const d = pick(r, [8, 10]), D = between(r, 22, 40, 2), depth = between(r, 3, 7, 0.5);
    const hd = pick(r, [5, 6]), n = pick(r, [3, 4, 6]), pcd = Math.min(66, D + hd + between(r, 10, 20, 2));
    const holes = circleHoles(cx, cy, n, pcd, pick(r, [0, 30, 45]));
    const hdepth = between(r, 8, 13, 0.5);
    const f = { D, depth, cx, cy, d, ap };
    return millProject(num, `${base} D${D}, ${n} holes`, mat,
      [S.circle(f), S.spot(holes, hd), S.drill(holes, hd, hdepth, `${n} holes on a ${nice(pcd)} millimetre pitch circle`)],
      `the ${D} millimetre register, its ${nice(depth)} millimetre depth and the ${n} holes on their pitch circle`,
      `This project makes a register recess with a bolt circle around it, the way a motor or bearing flange locates on a plate. The recess and the pitch circle share one centre, X 60, Y 40, in ${blank}.`,
      ['Locate a bolt circle concentric with a recess', 'Compute hole positions from a pitch circle and angle', 'Combine interpolated and drilled features'],
      'Combined parts', 2);
  }
  throw Error('unknown mill kind ' + kind);
}

// ---------- lathe ----------
const LATHE_TOOLS = {
  1: { name: '80 degree carbide OD roughing and facing tool', type: 'turn', dia: 0, len: 0, insAngle: 80, color: '#c4602b' },
  2: { name: '35 degree carbide OD finishing tool', type: 'turn', dia: 0, len: 0, insAngle: 35, color: '#8c9a5a' },
  3: { name: '2 mm straight parting blade, front edge at programmed Z', type: 'part', width: inch(2), dia: 0, len: 0, color: '#8d989c' },
  4: { name: '2 mm radial grooving insert, front edge at programmed Z', type: 'part', width: inch(2), dia: 0, len: 0, color: '#c98d3a' },
};
const EXTRA = 0.8;

// Integral of d(z)^2 over one profile segment: exact for lines, numerical on the true circle for arcs.
function segD2(s) {
  if (s.type === 'L') { const dz = Math.abs(s.z1 - s.z0); return dz * (s.x0 * s.x0 + s.x0 * s.x1 + s.x1 * s.x1) / 3; }
  const n = 2000, pts = arcPoints(s, n); let acc = 0;
  for (let k = 0; k < n; k++) { const a = pts[k], b = pts[k + 1]; acc += Math.abs(b[1] - a[1]) * ((2 * a[0]) ** 2 + (2 * b[0]) ** 2) / 2; }
  return acc;
}
// Points [radius, z] along an arc segment. A convex nose (G03) has its centre on the smaller-radius side,
// a concave fillet (G02) on the larger-radius side.
function arcPoints(s, n) {
  const r0 = s.x0 / 2, r1 = s.x1 / 2, z0 = s.z0, z1 = s.z1, R = s.R;
  const mz = (z0 + z1) / 2, mr = (r0 + r1) / 2, dz = z1 - z0, dr = r1 - r0, q = Math.hypot(dz, dr), h = Math.sqrt(Math.max(0, R * R - (q / 2) ** 2));
  const c1 = [mr - h * dz / q, mz + h * dr / q], c2 = [mr + h * dz / q, mz - h * dr / q];
  const c = s.type === 'G03' ? (c1[0] < c2[0] ? c1 : c2) : (c1[0] > c2[0] ? c1 : c2);
  const a0 = Math.atan2(r0 - c[0], z0 - c[1]), a1 = Math.atan2(r1 - c[0], z1 - c[1]);
  let da = a1 - a0; while (da > PI) da -= 2 * PI; while (da < -PI) da += 2 * PI;
  const pts = []; for (let k = 0; k <= n; k++) { const a = a0 + da * k / n; pts.push([c[0] + R * Math.sin(a), c[1] + R * Math.cos(a)]); }
  return pts;
}

function latheProject(num, title, mat, D, prof, grooves, family, level, story) {
  const m = MATERIALS[mat], p = new Prog();
  const L = -prof[prof.length - 1].z1;
  const raw = 1000 * m.lathe / (PI * D), rpm = Math.min(m.cap, Math.floor(raw / 10) * 10);
  const vr = Math.round(m.rough * rpm * 10) / 10, vf = Math.round(m.finish * rpm * 10) / 10;
  const XC = D + 4;
  const first = prof[0];
  const pathLines = () => {
    const out = [`G00 X${lf(first.x0)} Z2.`, `G01 X${lf(first.x0)} Z0. F${m.finish}`];
    for (const s of prof) out.push(s.type === 'L' ? `G01 X${lf(s.x1)} Z${lf(s.z1)}` : `${s.type} X${lf(s.x1)} Z${lf(s.z1)} R${lf(s.R)}`);
    return out;
  };
  p.open({ id: 'face', title: 'Establish the front-face datum', view: 'part' });
  p.block('G18 G21 G40 G54 G80 G99');
  p.block('G28 U0. W0.');
  p.block(`G50 S${m.cap}`);
  p.block('T0101');
  p.block(`G97 S${rpm} M03`);
  p.block(`G00 X${lf(XC)} Z2. M08`);
  p.block(`G01 Z0. F${m.finish}`);
  p.block('X-0.4');
  p.block('G00 Z2.');
  p.close();
  p.open({ id: 'rough', title: 'Rough the outside profile with G71', view: 'part' });
  p.block(`X${lf(XC)}`);
  const pl = pathLines(), P0 = p.n + 20, Q0 = P0 + 10 * (pl.length - 1);
  p.block(`G71 P${P0} Q${Q0} D1. U0.4 W0. F${m.rough}`);
  for (const s of pl) p.block(s);
  p.block(`G00 X${lf(XC)} Z2.`);
  p.block('M09');
  p.block('G28 U0. W0.');
  p.close();
  p.open({ id: 'finish', title: 'Finish the functional outline', view: 'part' });
  p.block('T0202');
  p.block(`G97 S${rpm} M03`);
  p.block(`G00 X${lf(XC)} Z2. M08`);
  const fl = pathLines(); fl[0] = `G00 X${lf(first.x0)}`;
  for (const s of fl) p.block(s);
  p.block(`G01 X${lf(XC)}`);
  p.block('G00 Z2.');
  p.block('M09');
  p.block('G28 U0. W0.');
  p.close();
  let gvol = 0;
  if (grooves.length) {
    p.open({ id: 'groove', title: grooves.length > 1 ? 'Plunge the grooves' : 'Plunge the groove', view: 'part' });
    p.block('T0404');
    p.block(`G97 S${m.partRpm} M03`);
    p.block(`G00 X${lf(XC)} Z2. M08`);
    for (const g of grooves) {
      for (const xd of g.passes) {
        p.block(`G00 Z${lf(-g.front)}`);
        p.block(`G01 X${lf(xd)} F${m.groove}`);
        p.block(`G00 X${lf(XC)}`);
      }
      gvol += PI / 4 * (g.dout * g.dout - g.dg * g.dg) * 2;
    }
    p.block('G00 Z2.');
    p.block('M09');
    p.block('G28 U0. W0.');
    p.close();
  }
  p.open({ id: 'part', title: 'Part off and inspect the result', view: 'part' });
  const partN = p.n + 10;
  p.block('T0303');
  p.block(`G97 S${m.partRpm} M03`);
  p.block(`G00 X${lf(XC)} Z2. M08`);
  p.block(`G00 Z${lf(-L)}`);
  p.block(`G01 X-0.4 F${m.groove}`);
  p.block(`G00 X${lf(XC)}`);
  p.block('G00 Z2. M09');
  p.block('M05');
  p.block('G28 U0. W0.');
  p.block('M30');
  p.close();

  let vprof = 0; for (const s of prof) vprof += segD2(s);
  const vol = PI / 4 * D * D * EXTRA + (PI / 4) * (D * D * L - vprof) + gvol;

  const id = 'CNC-' + String(num).padStart(3, '0'), O = 32000 + num;
  const op = k => p.ops.find(o => o.id === k);
  op('face').math = [`n = 1000×${m.lathe}/(π×${D}) = ${Math.round(raw)} rpm`, `Command ${rpm} rpm · limit ${m.cap} rpm`, `vf = ${m.finish}×${rpm} = ${nice(vf)} mm/min`];
  op('face').narration = `We are making ${story.what}. The blank is ${D} millimetres in diameter, with ${EXTRA} millimetres left in front of the finished face. X is a diameter, and every negative Z is measured back from this face. For the assigned ${m.lathe} metres per minute, 1000 times ${m.lathe} divided by pi times ${D} gives ${Math.round(raw)} rpm, and the program commands ${rpm}. Facing past centre to X minus 0.4 leaves no pip.`;
  op('rough').math = ['ap ≤ 1 mm radial per roughing pass', 'U = 0.4 mm diameter = 0.2 mm radial', `vf = ${m.rough}×${rpm} = ${nice(vr)} mm/min`];
  op('rough').narration = `G71 roughs the profile written between N ${P0} and N ${Q0}. D one takes one millimetre radially per pass. U 0.4 leaves four tenths on diameter, two tenths per side, for the finishing tool. The profile only grows toward the chuck, which is what lets one roughing cycle clear it. A roughing feed of ${m.rough} millimetres per revolution at ${rpm} rpm is ${nice(vr)} millimetres per minute.`;
  op('finish').math = story.math.slice(0, 4);
  op('finish').narration = story.finish;
  if (grooves.length) {
    const g = grooves[0];
    op('groove').math = [`Groove Ø${nice(g.dg)} × 2 at Z−${nice(g.front)}`, `Depth = (${nice(g.dout)}−${nice(g.dg)})/2 = ${nice((g.dout - g.dg) / 2)} mm`, `${m.partRpm} rpm · fn = ${m.groove} mm/rev`];
    op('groove').narration = `The 2 millimetre grooving insert cuts with its front edge at the programmed Z, so a groove programmed at Z minus ${nice(g.front)} occupies Z minus ${nice(g.front)} to minus ${nice(g.front + 2)}. It plunges in ${g.passes.length} steps to ${nice(g.dg)} millimetres, a radial depth of ${nice((g.dout - g.dg) / 2)}.${grooves.length > 1 ? ` The second groove repeats the same cycle at Z minus ${nice(grooves[1].front)}.` : ''}`;
  }
  op('part').math = [`Parting edge: Z−${nice(L)} mm`, `Blade: Z−${nice(L)} to Z−${nice(L + 2)} mm`, `${m.partRpm} rpm · fn = ${m.groove} mm/rev`];
  op('part').narration = `The finished length is ${nice(L)} millimetres. The front edge of the 2 millimetre parting blade sits at Z minus ${nice(L)}, and its width extends behind the part, so the blade width is not subtracted from the drawing length. A fixed ${m.partRpm} rpm means cutting speed falls as the blade nears centre.`;

  const dims = { units: 'mm', stockDiameter: D, finishedLength: L, finishedFrontFaceZ: 0,
    outsideProfile: [{ diameter: first.x0, z: 0 }].concat(prof.map(s => Object.assign({ diameter: s.x1, z: s.z1 }, s.type !== 'L' ? { arc: s.type, R: s.R } : {}))),
    grooves: grooves.map(g => ({ front: g.front, width: 2, dia: g.dg, outsideDiameter: g.dout, radialPassDiameters: g.passes })) };
  return {
    schema: 'cnc-project-video-v1', id, title, machine: 'lathe', programNumber: O, family, level,
    material: { name: m.name, condition: 'Assigned training stock with positive carbide OD tools and matching groove and parting tools', trainingConditions: true,
      vc_m_min: m.lathe, roughFeed_mm_rev: m.rough, finishFeed_mm_rev: m.finish, grooveFeed_mm_rev: m.groove, rpmCap: m.cap,
      selectionBasis: 'Deliberate training assumptions. Sources establish formulas, and no manufacturer-specific speed or feed recommendation is claimed.' },
    stock: { dia: inch(D), stickout: inch(L + 25), extra: inch(EXTRA) },
    setup: { method: 'chuck3', params: {} },
    tools: Object.fromEntries(Object.entries(LATHE_TOOLS).filter(([k]) => k !== '4' || grooves.length)),
    text: ['%', `O${O} (${UP(title)})`, '(TRAINING PROGRAM - METRIC X DIAMETER AND Z AXIAL)', '(G54 Z0 FINISHED FRONT FACE - ALL LENGTHS FROM THIS FACE)',
      '(FIXED RPM ASSUMPTIONS - VERIFY TOOL AND MACHINE DATA BEFORE REAL USE)'].concat(p.lines, ['%', '']).join('\n'),
    operations: p.ops,
    introNarration: `This project makes ${story.what}. ${story.why} We face the blank, rough and finish its outside shape${grooves.length ? ', cut ' + (grooves.length > 1 ? 'two grooves' : 'a groove') : ''}, and part it from the bar.`,
    conclusionNarration: `The turning sequence for ${story.what} is complete. ${story.inspect} The face datum kept the length chain under control, while diametral X values had to be halved for every radial depth.`,
    learningObjectives: story.objectives,
    dimensions: dims,
    calculations: { rpmUncapped: raw, rpmCommanded: rpm, rpmCap: m.cap, roughFeedRate_mm_min: vr, finishFeedRate_mm_min: vf, partRPM: m.partRpm,
      unsupportedLength_mm: L + 25 + EXTRA, unsupportedLengthToDiameterRatio: (L + 25 + EXTRA) / D, roughAllowance_diameter_mm: 0.4, roughDepth_radius_mm: 1,
      featureCalculations: story.calc },
    sources: SOURCES_LATHE, simulationLimitations: LATHE_LIMITS,
    expected: { removedVolume_mm3: Math.round(vol * 10) / 10, measureAt: 'beforeN', beforeN: partN },
  };
}

function chainProfile(startX, moves) {
  const out = []; let x = startX, z = 0;
  for (const mv of moves) { out.push(Object.assign({ x0: x, z0: z }, mv)); x = mv.x1; z = mv.z1; }
  return out;
}

const LATHE_NAMES = {
  pin: ['Machine stop pin', 'Dowel blank', 'Hinge pin', 'Locating pin', 'Pivot pin'],
  step2: ['Shouldered spacer', 'Stepped locating stud', 'Bushing blank', 'Shoulder bolt blank', 'Indexing stud'],
  step3: ['Three-step shaft', 'Gear arbor blank', 'Spindle stub', 'Pulley shaft', 'Stepped axle'],
  taper: ['Tapered drift', 'Centre-punch blank', 'Taper plug gauge', 'Tapered locating pin', 'Valve-stem blank'],
  nose: ['Radiused contact button', 'Rounded probe tip', 'Bumper stop', 'Push-rod end'],
  fillet: ['Filleted shoulder stud', 'Stress-relief shaft', 'Fillet practice shaft', 'Radiused-shoulder pin'],
  dome: ['Ball-nose pin', 'Domed knob blank', 'Hemispherical plug', 'Ball-end locator'],
  groove: ['Retaining-groove pin', 'Circlip shaft', 'O-ring groove plug', 'Clevis pin blank', 'Snap-ring stud'],
  combo: ['Capstone spindle blank', 'Pump shaft blank', 'Grooved taper arbor', 'Motor shaft stub', 'Combination training shaft'],
};
const DIAS = [20, 22, 25, 28, 30, 32, 35, 38, 40, 45, 50];

function latheFamily(kind, k, num) {
  const r = rng(num * 104729 + 3);
  const mat = pick(r, MAT_KEYS);
  const D = pick(r, DIAS);
  const maxL = Math.min(70, 2 * D);
  const base = LATHE_NAMES[kind][k % LATHE_NAMES[kind].length];
  const what = `a ${base.charAt(0).toLowerCase() + base.slice(1)}`;
  const top = D - 2;                                  // largest finished diameter
  const ch = pick(r, [0.5, 1]);
  const even = v => Math.round(v * 2) / 2;
  if (kind === 'pin') {
    const d = even(between(r, Math.max(8, D - 10), top, 1)), L = between(r, 16, maxL, 2);
    const prof = chainProfile(d - 2 * ch, [{ type: 'L', x1: d, z1: -ch }, { type: 'L', x1: d, z1: -L }]);
    return latheProject(num, `${base} Ø${nice(d)} × ${L}`, mat, D, prof, [], 'Turning basics', 1, {
      what, why: `It is a straight ${nice(d)} millimetre diameter with a ${nice(ch)} millimetre chamfer on the front edge.`,
      math: [`Finish Ø${nice(d)} × ${L} mm`, `Radial stock = (${D}−${nice(d)})/2 = ${nice((D - d) / 2)} mm`, `Chamfer ΔX ${nice(2 * ch)} / 2 = ${nice(ch)} mm`],
      finish: `The finishing tool follows the outline once: from X ${nice(d - 2 * ch)} at the face, out to ${nice(d)} over ${nice(ch)} millimetre of Z for a 45 degree chamfer, then straight back to Z minus ${L}. Because X is a diameter, the ${nice(2 * ch)} millimetre X change is only ${nice(ch)} millimetre radially. The bar started at ${D}, so ${nice((D - d) / 2)} millimetres came off each side.`,
      inspect: `Check the ${nice(d)} millimetre diameter, the ${L} millimetre length and the ${nice(ch)} millimetre chamfer.`,
      objectives: ['Convert diametral X changes to radial depth', 'Program a 45 degree chamfer in diameter mode', 'Calculate spindle speed from cutting speed'],
      calc: [`Radial stock removed = (${D} - ${nice(d)}) / 2 = ${nice((D - d) / 2)} mm`, `Chamfer: (${nice(d)} - ${nice(d - 2 * ch)}) / 2 = ${nice(ch)} mm radial over ${nice(ch)} mm in Z`] });
  }
  if (kind === 'step2' || kind === 'step3') {
    const n = kind === 'step2' ? 2 : 3;
    const ds = []; let lo = Math.max(8, D - 14);
    for (let i = 0; i < n; i++) { const d = even(between(r, lo, top - 2 * (n - 1 - i), 1)); ds.push(d); lo = d + 2; }
    const L = between(r, 10 * n + 6, Math.max(10 * n + 6, maxL), 2);
    const cuts = []; let zprev = 0;
    for (let i = 0; i < n - 1; i++) {
      const room = L - zprev - 6 * (n - 1 - i);
      const z = even(zprev + between(r, 6, Math.max(6, Math.floor(room / (n - i))), 1)); cuts.push(z); zprev = z;
    }
    const moves = [{ type: 'L', x1: ds[0], z1: -ch }];
    for (let i = 0; i < n; i++) {
      const zEnd = i < n - 1 ? -cuts[i] : -L;
      moves.push({ type: 'L', x1: ds[i], z1: zEnd });
      if (i < n - 1) moves.push({ type: 'L', x1: ds[i + 1], z1: zEnd });
    }
    const prof = chainProfile(ds[0] - 2 * ch, moves);
    const steps = ds.map(d => `Ø${nice(d)}`).join(' / ');
    const shoulders = ds.slice(1).map((d, i) => nice((d - ds[i]) / 2));
    return latheProject(num, `${base} ${steps}`, mat, D, prof, [], 'Stepped shafts', n === 2 ? 1 : 2, {
      what, why: `It steps through ${n} diameters, ${steps}, every length measured from the front face.`,
      math: [`Steps ${steps}`, `Shoulders ${shoulders.join(', ')} mm radial`, `Breaks at Z−${cuts.map(nice).join(', Z−')}`, `Length ${L} mm`],
      finish: `The outline steps out ${n === 2 ? 'once' : 'twice'}, at Z minus ${cuts.map(nice).join(' and Z minus ')}. Each shoulder height is half the change in diameter: ${shoulders.join(' and ')} millimetres. All Z values come from the one face datum, so no length depends on the error of another length.`,
      inspect: `Check each diameter, ${steps}, and each shoulder position from the front face, then the ${L} millimetre overall length.`,
      objectives: ['Dimension every shoulder from one face datum', 'Calculate shoulder heights from diameter changes', 'Order a profile that grows toward the chuck for G71'],
      calc: ds.slice(1).map((d, i) => `Shoulder ${i + 1} radial height = (${nice(d)} - ${nice(ds[i])}) / 2 = ${shoulders[i]} mm`) });
  }
  if (kind === 'taper') {
    const d1 = even(between(r, Math.max(8, D - 14), top - 4, 1)), d2 = even(between(r, d1 + 2, top, 1));
    const L = between(r, 24, maxL, 2), zf = even(between(r, 4, Math.floor(L / 3), 1)), zt = even(between(r, zf + 6, L - 4, 1));
    const prof = chainProfile(d1 - 2 * ch, [{ type: 'L', x1: d1, z1: -ch }, { type: 'L', x1: d1, z1: -zf }, { type: 'L', x1: d2, z1: -zt }, { type: 'L', x1: d2, z1: -L }]);
    const half = Math.atan((d2 - d1) / 2 / (zt - zf)) * 180 / PI;
    return latheProject(num, `${base} Ø${nice(d1)}–${nice(d2)}`, mat, D, prof, [], 'Tapers', 2, {
      what, why: `A taper grows from ${nice(d1)} to ${nice(d2)} millimetres between Z minus ${nice(zf)} and Z minus ${nice(zt)}.`,
      math: [`Taper Ø${nice(d1)} → Ø${nice(d2)}`, `Over ${nice(zt - zf)} mm of Z`, `tan a = ${nice((d2 - d1) / 2)}/${nice(zt - zf)}`, `Half angle = ${half.toFixed(2)}°`],
      finish: `One G01 move with both X and Z changing cuts the taper: from X ${nice(d1)} at Z minus ${nice(zf)} to X ${nice(d2)} at Z minus ${nice(zt)}. The radial rise is ${nice((d2 - d1) / 2)} millimetres over ${nice(zt - zf)} millimetres of length, so the half angle is the arctangent of their ratio, ${half.toFixed(2)} degrees.`,
      inspect: `Check both ends of the taper, ${nice(d1)} and ${nice(d2)} millimetres, its start and end positions, and the ${L} millimetre length.`,
      objectives: ['Program a taper with one two-axis G01 move', 'Calculate a taper half angle from diameters and length', 'Halve diametral changes for radial geometry'],
      calc: [`Taper half angle = atan(((${nice(d2)} - ${nice(d1)}) / 2) / ${nice(zt - zf)}) = ${half.toFixed(3)} degrees`] });
  }
  if (kind === 'nose') {
    const R = pick(r, [2, 3, 4, 5]);
    const d = even(between(r, Math.max(2 * R + 6, D - 12), top, 1)), L = between(r, Math.max(16, R + 10), maxL, 2);
    const prof = chainProfile(d - 2 * R, [{ type: 'G03', x1: d, z1: -R, R }, { type: 'L', x1: d, z1: -L }]);
    return latheProject(num, `${base} R${R} × Ø${nice(d)}`, mat, D, prof, [], 'Radii and arcs', 2, {
      what, why: `Its front edge is rounded to a ${R} millimetre radius instead of a chamfer.`,
      math: [`Nose R${R}: X ${nice(d - 2 * R)} → ${nice(d)}`, `Z 0 → −${R}`, `ΔX ${2 * R} = 2R on diameter`, `Body Ø${nice(d)} × ${L}`],
      finish: `G03 cuts the convex nose. It starts at X ${nice(d - 2 * R)} on the face and ends at X ${nice(d)}, Z minus ${R}: a quarter circle of radius ${R}. The X change is ${2 * R} because X is a diameter, twice the radius. After the arc, a straight cut finishes the ${nice(d)} millimetre body.`,
      inspect: `Check the ${R} millimetre nose radius with a radius gauge, the ${nice(d)} millimetre body and the ${L} millimetre length.`,
      objectives: ['Program a convex quarter-circle nose with G03', 'Find arc end points in diameter mode', 'Explain arc direction on a lathe'],
      calc: [`Arc from X${nice(d - 2 * R)} Z0 to X${nice(d)} Z-${R}: radial change ${R} equals axial change ${R}, a quarter circle`] });
  }
  if (kind === 'fillet') {
    const R = pick(r, [1, 2, 3]);
    const d1 = even(between(r, Math.max(8, D - 14), top - 2 * R - 2, 1)), d2 = Math.min(top, even(between(r, d1 + 2 * R + 2, top, 1)));
    const L = between(r, 26, maxL, 2), zs = even(between(r, 8, L - 10, 1));
    const prof = chainProfile(d1 - 2 * ch, [{ type: 'L', x1: d1, z1: -ch }, { type: 'L', x1: d1, z1: -zs }, { type: 'G02', x1: d1 + 2 * R, z1: -zs - R, R },
      { type: 'L', x1: d2, z1: -zs - R }, { type: 'L', x1: d2, z1: -L }]);
    return latheProject(num, `${base} R${R} at Z−${nice(zs)}`, mat, D, prof, [], 'Radii and arcs', 2, {
      what, why: `A ${R} millimetre fillet blends the ${nice(d1)} millimetre pilot into the shoulder, which spreads stress at the corner.`,
      math: [`Fillet R${R}: X ${nice(d1)} → ${nice(d1 + 2 * R)}`, `Z −${nice(zs)} → −${nice(zs + R)}`, `Shoulder Ø${nice(d2)}`, `Length ${L} mm`],
      finish: `G02 cuts the concave fillet at the root of the shoulder, from X ${nice(d1)} at Z minus ${nice(zs)} to X ${nice(d1 + 2 * R)} at Z minus ${nice(zs + R)}. On this lathe a fillet like this runs clockwise, while a rounded nose runs counter-clockwise. The shoulder face then rises to ${nice(d2)} millimetres.`,
      inspect: `Check the ${nice(d1)} millimetre pilot, the ${R} millimetre fillet, the ${nice(d2)} millimetre shoulder and the ${L} millimetre length.`,
      objectives: ['Program a concave fillet with G02', 'Contrast G02 fillets with G03 noses', 'Explain why fillets reduce stress concentration'],
      calc: [`Fillet end diameter = ${nice(d1)} + 2 x ${R} = ${nice(d1 + 2 * R)} mm`] });
  }
  if (kind === 'dome') {
    const d = even(between(r, Math.max(12, D - 10), top, 2)), R = d / 2, L = between(r, Math.max(Math.ceil(R) + 10, 20), Math.max(Math.ceil(R) + 10, maxL), 2);
    const prof = chainProfile(0, [{ type: 'G03', x1: d, z1: -R, R }, { type: 'L', x1: d, z1: -L }]);
    return latheProject(num, `${base} SR${nice(R)}`, mat, D, prof, [], 'Radii and arcs', 3, {
      what, why: `Its front end is a full hemisphere of ${nice(R)} millimetre radius on a ${nice(d)} millimetre body.`,
      math: [`Dome SR${nice(R)} = Ø${nice(d)}/2`, `X0 Z0 → X${nice(d)} Z−${nice(R)}`, `Body Ø${nice(d)} × ${L}`],
      finish: `The finishing tool starts on the centre line, X zero, Z zero, and G03 sweeps a quarter circle out to X ${nice(d)} at Z minus ${nice(R)}. Turned, that quarter circle becomes a hemisphere. The radius equals half the body diameter, so the dome meets the body without a step.`,
      inspect: `Check the hemisphere with a ${nice(R)} millimetre radius gauge, the ${nice(d)} millimetre body and the ${L} millimetre length.`,
      objectives: ['Turn a hemisphere from a single G03 quarter circle', 'Start a profile on the centre line', 'Relate sphere radius to body diameter'],
      calc: [`Sphere radius = ${nice(d)} / 2 = ${nice(R)} mm, so the arc spans ${nice(R)} mm in Z`] });
  }
  if (kind === 'groove') {
    const d = even(between(r, Math.max(12, D - 10), top, 1)), L = between(r, 26, maxL, 2);
    const prof = chainProfile(d - 2 * ch, [{ type: 'L', x1: d, z1: -ch }, { type: 'L', x1: d, z1: -L }]);
    const depth = pick(r, [1, 1.5, 2]);
    const g1 = { front: even(between(r, 5, L - 10, 1)), dout: d, dg: d - 2 * depth };
    const grooves = [g1];
    if (r() < 0.4 && L - 6 - (g1.front + 6) >= 0) grooves.push({ front: even(between(r, g1.front + 6, L - 6, 1)), dout: d, dg: d - 2 * depth });
    for (const g of grooves) { const ps = []; for (let x = g.dout - 1; x > g.dg + 1e-6; x -= 1) ps.push(even(x)); ps.push(g.dg); g.passes = [...new Set(ps)]; }
    return latheProject(num, `${base} Ø${nice(d)}, ${grooves.length === 2 ? 'two grooves' : 'groove'} Ø${nice(g1.dg)}`, mat, D, prof, grooves, 'Grooves', 2, {
      what, why: `A ${nice(d)} millimetre body carries ${grooves.length === 2 ? 'two retaining grooves' : 'a retaining groove'} ${nice(depth)} millimetres deep.`,
      math: [`Body Ø${nice(d)} × ${L} mm`, `Chamfer ${nice(ch)} × 45°`, `Groove front Z−${nice(g1.front)}`],
      finish: `The finishing tool makes the ${nice(d)} millimetre body with a ${nice(ch)} millimetre front chamfer. The grooves are not in this profile: a G71 profile has to grow toward the chuck, so recesses are cut afterwards by a tool made for plunging.`,
      inspect: `Check the ${nice(d)} millimetre body, the groove diameter ${nice(g1.dg)}, its 2 millimetre width and its position from the front face.`,
      objectives: ['Explain why grooves are cut outside the G71 profile', 'Locate a groove by the insert front edge', 'Plunge a groove in radial steps'],
      calc: grooves.map((g, i) => `Groove ${i + 1}: Z-${nice(g.front)} to Z-${nice(g.front + 2)}, radial depth (${nice(g.dout)} - ${nice(g.dg)}) / 2 = ${nice((g.dout - g.dg) / 2)} mm`) });
  }
  if (kind === 'combo') {
    const d1 = even(between(r, Math.max(10, D - 14), top - 8, 1)), d2 = even(between(r, d1 + 2, top - 4, 1)), d3 = even(between(r, d2 + 4, top, 1));
    const L = Math.max(44, maxL), zf = 6, zt = even(between(r, 14, Math.min(22, L - 24), 1)), zg = even(between(r, zt + 4, L - 14, 1)), Rf = 1;
    const prof = chainProfile(d1 - 2 * ch, [{ type: 'L', x1: d1, z1: -ch }, { type: 'L', x1: d1, z1: -zf }, { type: 'L', x1: d2, z1: -zt },
      { type: 'L', x1: d2, z1: -(zg + 6) }, { type: 'G02', x1: d2 + 2 * Rf, z1: -(zg + 6 + Rf), R: Rf }, { type: 'L', x1: d3, z1: -(zg + 6 + Rf) }, { type: 'L', x1: d3, z1: -L }]);
    const g = { front: zg, dout: d2, dg: d2 - 2, passes: [d2 - 1, d2 - 2] };
    return latheProject(num, `${base} Ø${nice(d1)}/${nice(d2)}/${nice(d3)}`, mat, D, prof, [g], 'Combined parts', 3, {
      what, why: 'It joins a chamfered pilot, a taper, a grooved journal and a filleted shoulder in one setup.',
      math: [`Pilot Ø${nice(d1)} · taper to Ø${nice(d2)}`, `Journal Ø${nice(d2)} · fillet R${Rf}`, `Shoulder Ø${nice(d3)} × ${L} mm`],
      finish: `The finishing pass runs the whole outline in order: the chamfer, the ${nice(d1)} millimetre pilot, a taper out to ${nice(d2)} ending at Z minus ${nice(zt)}, the journal, a ${Rf} millimetre G02 fillet, and the ${nice(d3)} millimetre shoulder. Every feature grows toward the chuck, so one G71 cycle roughs it all.`,
      inspect: `Check the pilot, taper ends, journal, groove, fillet and shoulder diameters, each position from the front face, and the ${L} millimetre length.`,
      objectives: ['Sequence a multi-feature profile for one G71 cycle', 'Combine taper, fillet and groove in one setup', 'Keep every length on one face datum'],
      calc: [`Taper ${nice(d1)} to ${nice(d2)} over ${nice(zt - zf)} mm`, `Groove radial depth = (${nice(d2)} - ${nice(d2 - 2)}) / 2 = 1 mm`, `Fillet end = ${nice(d2)} + 2 = ${nice(d2 + 2)} mm`] });
  }
  throw Error('unknown lathe kind ' + kind);
}

// ---------- plan ----------
const MILL_PLAN = [['face', 12], ['pocket', 40], ['circle', 30], ['slot', 25], ['channel', 15], ['holes', 40], ['step', 18], ['combo', 25], ['flange', 25]];
const LATHE_PLAN = [['pin', 25], ['step2', 30], ['step3', 30], ['taper', 30], ['nose', 25], ['fillet', 25], ['dome', 20], ['groove', 25], ['combo', 20]];

function build() {
  const out = []; let num = 41;
  for (const [kind, count] of MILL_PLAN) for (let k = 0; k < count; k++) out.push(millFamily(kind, k, num++));
  for (const [kind, count] of LATHE_PLAN) for (let k = 0; k < count; k++) out.push(latheFamily(kind, k, num++));
  const seen = new Set();
  for (const p of out) {
    if (seen.has(p.title)) p.title = `${p.title}, ${p.material.name.split(' ')[0]}`;
    if (seen.has(p.title)) p.title = `${p.title} (${p.id.slice(4)})`;
    seen.add(p.title);
  }
  for (const p of out) {
    for (const o of p.operations) for (const l of o.math || []) if ([...l].length > 46) throw Error(`${p.id} ${o.id}: math line over 46 characters: ${l}`);
    if (p.operations.some(o => (o.math || []).length > 4)) throw Error(p.id + ' math board over 4 lines');
    if (/[^\x0a\x20-\x7e]/.test(p.text)) throw Error(p.id + ' program text is not plain ASCII');
  }
  return out;
}

if (require.main === module) {
  const target = process.argv[2];
  if (!target) { console.error('usage: gen_projects.js <output .js>'); process.exit(2); }
  const lib = build();
  const body = '/* CNC project library: CNC-041 to CNC-500. Generated by tools/gen_projects.js. Edit the generator, not this file. */\n' +
    'window.CNC_PROJECTS = (window.CNC_PROJECTS || []).concat(' + JSON.stringify(lib) + ');\n';
  fs.writeFileSync(target, body);
  const mill = lib.filter(p => p.machine === 'mill').length;
  console.log(`wrote ${lib.length} projects (${mill} mill, ${lib.length - mill} lathe) to ${target}`);
}
module.exports = { build };
