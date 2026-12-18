/* Numeric check of the shapes added by src/engine-shapes.js, against formulas worked out here independently, for the
   starting sizes and 300 random sizes each. Also checks every drawing renders with no NaN.
   Run: node tests/new-shapes-check.js <engine.js> (the shape engine cut from site/index.html) */
const S = require(require('path').resolve(process.argv[2]));
const D = Math.PI / 180, near = (x, y) => Math.abs(x - y) <= 1e-6 * Math.max(1, Math.abs(y));
const REF = {
  'circle-segment': p => { const R = (p.c * p.c / 4 + p.s * p.s) / (2 * p.s), h = R - p.s, t = 2 * Math.atan2(p.c / 2, h) / D;
    const A = R * R * Math.acos(h / R) - h * Math.sqrt(2 * R * p.s - p.s * p.s); return { R, t, L: R * t * D, A, P: R * t * D + p.c }; },
  'regular-polygon': p => { const n = p.n, R = p.s / 2 / Math.sin(Math.PI / n), a = Math.sqrt(R * R - p.s * p.s / 4);
    return { t: 360 / n, angA: 180 - 360 / n, R, a, P: n * p.s, A: n * p.s * a / 2 }; },
  'pipe-offset': p => ({ T: p.S * Math.SQRT2 / Math.SQRT2 / Math.sin(p.t * D), Ru: p.S * Math.cos(p.t * D) / Math.sin(p.t * D), Ruc: p.S / Math.tan(p.t * D), k: 1 / Math.sin(p.t * D) }),
  'rolling-offset': p => { const O = Math.hypot(p.S, p.R); return { O, T: O / Math.sin(p.t * D), Ru: O / Math.tan(p.t * D), Ruc: O / Math.tan(p.t * D) }; },
  'triangle-asa': p => { const C = 180 - p.A - p.B, a = p.c * Math.sin(p.A * D) / Math.sin(C * D), b = p.c * Math.sin(p.B * D) / Math.sin(C * D);
    /* Heron from the three sides as an independent area */
    const s = (a + b + p.c) / 2; return { angC: C, a, b, cc: p.c, A: Math.sqrt(s * (s - a) * (s - b) * (s - p.c)), P: a + b + p.c }; },
  'triangle-ssa': p => {
    /* place A at the origin, side b along the x axis, then side a from the far corner meets the ray at angle A */
    const ux = Math.cos(p.A * D), uy = Math.sin(p.A * D), disc = p.a * p.a - p.b * p.b * uy * uy;
    if (disc < 0) return null;
    const roots = [p.b * ux - Math.sqrt(disc), p.b * ux + Math.sqrt(disc)].filter(r => r > 1e-9).sort((x, y) => y - x);
    const c = roots.length === 2 && Math.round(p.k) === 2 ? roots[1] : roots[0];
    const B = Math.acos((p.a * p.a + c * c - p.b * p.b) / (2 * p.a * c)) / D, C = 180 - p.A - B;
    return { c, angC: C, A: 0.5 * p.b * c * uy, P: p.a + p.b + c, two: roots.length === 2 };
  }
};
let bad = 0, rows = 0;
for (const id of Object.keys(REF)) {
  const runs = [S.defaults(id)].concat(Array.from({ length: 300 }, () => S.random(id, 'tenth')));
  let ok = 0;
  for (const p of runs) {
    if (S.validate(id, p)) continue;
    const want = REF[id](p);
    if (!want) { console.log('NO TRIANGLE BUT VALID', id, JSON.stringify(p)); bad++; continue; }
    const items = S.calcFull(id, p, 'mm', {}).items, got = {};
    items.forEach(it => { got[it.key] = it.value; if (!isFinite(it.value)) { console.log('NaN', id, it.key, JSON.stringify(p)); bad++; } });
    for (const k of Object.keys(want)) {
      if (k === 'two') continue;
      rows++;
      if (!(k in got)) { console.log('MISSING', id, k); bad++; continue; }
      if (!near(got[k], want[k])) { console.log('MISMATCH', id, k, got[k], want[k], JSON.stringify(p)); bad++; }
    }
    if (id === 'triangle-ssa' && want.two !== ('angB2' in got)) { console.log('AMBIGUOUS FLAG', id, JSON.stringify(p)); bad++; }
    const svg = S.render(id, p, {});
    if (/NaN|Infinity/.test(svg)) { console.log('BAD SVG', id, JSON.stringify(p)); bad++; }
    ok++;
  }
  console.log(id, ok, 'valid sizes checked');
}
console.log(rows + ' values checked, ' + bad + ' problems');
process.exit(bad ? 1 : 0);
