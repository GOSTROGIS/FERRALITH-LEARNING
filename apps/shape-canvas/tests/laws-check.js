/* Numeric check of src/laws.js against the shape engine: every law row must equal the engine's own value for the
   same size, for the default sizes and for 200 random sizes per shape. Run: node tests/laws-check.js <engine.js> */
const path = require('path'), fs = require('fs');
const S = require(path.resolve(process.argv[2]));
global.window = { Shapes: S, SC: { X: { items: () => [] }, M: { calcFull: (id, p, ao) => S.calcFull(id, p, 'mm', ao), unit: () => 'mm' }, U: { unitStr: (u, p) => u } } };
eval(fs.readFileSync(path.join(__dirname, '..', 'src', 'laws.js'), 'utf8'));
const L = window.SC.Laws, D2R = Math.PI / 180;
/* the engine value each law row must match: [law key, engine key or function(engine values, params)] */
const REF = {
  'right-triangle': { c: 'c', A: 'angA', k: e => 2 * e.R },
  'equilateral-triangle': { s: (e, p) => p.s, k: e => 2 * e.R },
  'isosceles-triangle': { b: (e, p) => p.b, A: 'angA', k: e => 2 * e.R },
  'scalene-triangle': { b: (e, p) => p.b },
  parallelogram: { d1: 'd1', d2: 'd2', e: (e, p) => Math.acos((p.b ** 2 + e.d2 ** 2 - p.s ** 2) / (2 * p.b * e.d2)) / D2R },
  rhombus: { d2: (e, p) => p.d2, d1: (e, p) => p.d1 },
  trapezoid: { d: 'd' },
  kite: { d2a: (e, p) => p.d2, d2c: (e, p) => p.d2, B: 'angB' },
  sector: { c: 'c', e: (e, p) => Math.abs(180 - p.t) / 2 },
  'quarter-circle': { c: 'c', e: () => 45 },
  'ring-sector': { c: 'c', ci: 'ci', e: (e, p) => Math.abs(180 - p.t) / 2 },
  pentagon: { R: 'R', s: (e, p) => p.s, d: 'd' },
  hexagon: { R: 'R', s: (e, p) => p.s },
  octagon: { R: 'R', s: (e, p) => p.s },
  'hexagonal-prism': { R: e => e.AC / 2, s: (e, p) => p.s },
  'polygon-prism': { R: 'R', s: (e, p) => p.s },
  'triangular-prism': { b: (e, p) => p.b },
  'square-pyramid': { phi: 'apex', e: (e, p) => Math.hypot(p.h, p.b / Math.SQRT2) },
  'pyramid-frustum': { df: (e, p) => { const o = (p.b - p.a) / 2; return Math.hypot(p.b - o, e.l) } },
  cone: { phi: 'apex', D: 'D' },
  frustum: { dp: (e, p) => Math.hypot(2 * p.R - (p.R - p.r), p.h) },
  tetrahedron: { k: (e, p) => 2 * p.a / Math.sqrt(3) },
  octahedron: { k: (e, p) => 2 * p.a / Math.sqrt(3) },
  icosahedron: { k: (e, p) => 2 * p.a / Math.sqrt(3) },
  dodecahedron: { df: (e, p) => p.a * (1 + Math.sqrt(5)) / 2, Rf: (e, p) => p.a / (2 * Math.sin(36 * D2R)) }
};
let rows = 0, bad = 0, shapes = 0;
for (const id of L.shapes) {
  shapes++;
  const ref = REF[id]; if (!ref) { console.log('NO REF', id); bad++; continue; }
  const runs = [S.defaults(id)].concat(Array.from({ length: 200 }, () => S.random(id, 'tenth')));
  for (const p of runs) {
    if (S.validate(id, p)) continue;
    const items = S.calcFull(id, p, 'mm', {}).items, e = {}; items.forEach(it => e[it.key] = it.value);
    const law = L.items({ type: 'shape', shape: id, params: p, ao: {} });
    if (!law.length) { if (!(/sector/.test(id) && Math.abs(p.t - 180) < 1e-9)) { console.log('EMPTY', id, JSON.stringify(p)); bad++; } continue; }
    for (const it of law) {
      rows++;
      const k = it.key.slice(4), r = ref[k];
      if (!isFinite(it.value)) { console.log('NaN', id, k, JSON.stringify(p)); bad++; continue; }
      if (it.lines.length !== 3 || !/^.+ = .+$/.test(it.lines[0])) { console.log('LINES', id, k, it.lines); bad++; }
      if (r === undefined) continue;
      const want = typeof r === 'string' ? e[r] : r(e, p);
      if (!isFinite(want) || Math.abs(want - it.value) > 1e-6 * Math.max(1, Math.abs(want))) { console.log('MISMATCH', id, k, it.value, want, JSON.stringify(p)); bad++; }
    }
  }
}
console.log(`${shapes} shapes, ${rows} law rows checked, ${bad} problems`);
process.exit(bad ? 1 : 0);
