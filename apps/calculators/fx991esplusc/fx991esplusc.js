/* Ferralith N-99: a natural textbook display scientific calculator.
   Input is a tree: rows of keys, with templates (fractions, roots, powers, log with a base, absolute value,
   ×10 exponents) that hold rows of their own. The cursor moves through the tree with ◄ ► ▲ ▼.
   Results stay exact while they can: fractions, square roots of whole numbers (up to two terms over one
   denominator) and multiples of π. S⇔D switches between the exact form and a decimal.
   Priority order (user's guide): brackets, functions with a closing bracket, functions after the value
   (x², x³, x⁻¹, x!, °'", °, r, g, %), powers and roots, fractions, the negative sign, implied multiplication,
   nPr and nCr, × ÷ ÷R, + −.
   The module registers itself with CalcKit when the kit is on the page. */
var FerralithN99 = (function (G) {
  'use strict';

  /* ---------- keys: id, face, SHIFT label, ALPHA label ---------- */
  var KEYS = {
    shift: ['SHIFT', '', ''], alpha: ['ALPHA', '', ''], mode: ['MODE', 'SETUP', ''], on: ['ON', '', ''],
    up: ['▲', '', ''], dn: ['▼', '', ''], lt: ['◄', '', ''], rt: ['►', '', ''],
    calc: ['CALC', 'SOLVE', '='], integ: ['∫□', 'd/dx', ':'], inv: ['x⁻¹', 'x!', ''], logab: ['log□□', 'Σ', 'Π'],
    frac: ['□/□', '■□/□', '÷R'], sqrt: ['√□', '∛□', '◌̅'], sq: ['x²', 'x³', ''], pow: ['x■', 'ˣ√□', ''], log: ['log', '10■', ''], ln: ['ln', 'e■', ''],
    neg: ['(−)', '∠', 'A'], dms: ['°\'"', 'FACT', 'B'], hyp: ['hyp', 'Abs', 'C'], sin: ['sin', 'sin⁻¹', 'D'], cos: ['cos', 'cos⁻¹', 'E'], tan: ['tan', 'tan⁻¹', 'F'],
    rcl: ['RCL', 'STO', ''], eng: ['ENG', '←', ''], lp: ['(', '%', ''], rp: [')', ',', 'X'], sd: ['S⇔D', 'aᵇ⁄c⇔ᵈ⁄c', 'Y'], mplus: ['M+', 'M−', 'M'],
    d7: ['7', 'CONST', ''], d8: ['8', 'CONV', ''], d9: ['9', 'CLR', ''], del: ['DEL', 'INS', ''], ac: ['AC', 'OFF', ''],
    d4: ['4', 'MATRIX', ''], d5: ['5', 'VECTOR', ''], d6: ['6', 'VERIFY', ''], mul: ['×', 'nPr', 'GCD'], div: ['÷', 'nCr', 'LCM'],
    d1: ['1', 'STAT/DIST', ''], d2: ['2', 'CMPLX', ''], d3: ['3', 'BASE', ''], add: ['+', 'Pol', 'Int'], sub: ['−', 'Rec', 'Intg'],
    d0: ['0', 'Rnd', ''], dot: ['.', 'Ran#', 'RanInt'], ee: ['×10ˣ', 'π', 'e'], ans: ['Ans', 'DRG►', 'PreAns'], eq: ['=', '', '']
  };
  /* rows below the cursor pad, as on the faceplate */
  var ROWS = [
    ['frac', 'sqrt', 'sq', 'pow', 'log', 'ln'],
    ['neg', 'dms', 'hyp', 'sin', 'cos', 'tan'],
    ['rcl', 'eng', 'lp', 'rp', 'sd', 'mplus'],
    ['d7', 'd8', 'd9', 'del', 'ac'],
    ['d4', 'd5', 'd6', 'mul', 'div'],
    ['d1', 'd2', 'd3', 'add', 'sub'],
    ['d0', 'dot', 'ee', 'ans', 'eq']
  ];
  var VARKEY = { neg: 'A', dms: 'B', hyp: 'C', sin: 'D', cos: 'E', tan: 'F', rp: 'X', sd: 'Y', mplus: 'M' };

  function Err(name) { this.name = name; }
  var MATH = 'Math ERROR', SYNTAX = 'Syntax ERROR', ARG = 'Argument ERROR', DIM = 'Dimension ERROR';

  /* ---------- exact numbers ----------
     A rational is [n, d] with d > 0 and gcd 1. An exact value is either a sum of terms c·√r (r square-free,
     r = 1 for the rational part) or c·π. Anything past the limits falls back to a decimal. */
  var BIG = 9e15;
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function q(n, d) {
    if (d === undefined) d = 1;
    if (d === 0) throw new Err(MATH);
    if (d < 0) { n = -n; d = -d; }
    var g = gcd(n, d);
    n /= g; d /= g;
    return Math.abs(n) > BIG || d > BIG || !isFinite(n) ? null : [n, d];
  }
  function qadd(a, b) { return a && b ? q(a[0] * b[1] + b[0] * a[1], a[1] * b[1]) : null; }
  function qmul(a, b) { return a && b ? q(a[0] * b[0], a[1] * b[1]) : null; }
  function qdiv(a, b) { if (!a || !b) return null; if (b[0] === 0) throw new Err(MATH); return q(a[0] * b[1], a[1] * b[0]); }
  function qv(a) { return a[0] / a[1]; }
  /* square-free split: n = o² · i */
  function sqfree(n) {
    if (n > 1e12) return null;
    var o = 1, i = n, f;
    for (f = 2; f * f <= i; f++) { while (i % (f * f) === 0) { i /= f * f; o *= f; } }
    return [o, i];
  }
  function exS(terms) {
    var t = {}, k = 0;
    Object.keys(terms).forEach(function (r) { if (terms[r] && terms[r][0] !== 0) { t[r] = terms[r]; k++; } });
    if (k > 3) return null;
    return { s: t };
  }
  function exQ(a) { if (!a) return null; var t = {}; t[1] = a; return a[0] === 0 ? { s: {} } : { s: t }; }
  function exRational(x) {
    if (!x || !x.s) return null;
    var ks = Object.keys(x.s);
    if (!ks.length) return [0, 1];
    return ks.length === 1 && ks[0] === '1' ? x.s[1] : null;
  }
  function exValue(x) {
    if (x.p) return qv(x.p) * Math.PI;
    var v = 0;
    Object.keys(x.s).forEach(function (r) { v += qv(x.s[r]) * Math.sqrt(+r); });
    return v;
  }
  function exScale(x, c) {
    if (!x || !c) return null;
    if (x.p) { var p = qmul(x.p, c); return p ? (p[0] === 0 ? { s: {} } : { p: p }) : null; }
    var t = {}, ok = true;
    Object.keys(x.s).forEach(function (r) { var m = qmul(x.s[r], c); if (!m) ok = false; t[r] = m; });
    return ok ? exS(t) : null;
  }
  function exAdd(a, b) {
    if (!a || !b) return null;
    var ra = exRational(a), rb = exRational(b);
    if (ra && ra[0] === 0) return b;
    if (rb && rb[0] === 0) return a;
    if (a.p && b.p) { var p = qadd(a.p, b.p); return p ? (p[0] === 0 ? { s: {} } : { p: p }) : null; }
    if (a.p || b.p) return null;
    var t = {}, ok = true;
    Object.keys(a.s).forEach(function (r) { t[r] = a.s[r]; });
    Object.keys(b.s).forEach(function (r) { t[r] = t[r] ? qadd(t[r], b.s[r]) : b.s[r]; if (!t[r]) ok = false; });
    return ok ? exS(t) : null;
  }
  function exMul(a, b) {
    if (!a || !b) return null;
    var ra = exRational(a), rb = exRational(b);
    if (ra) return exScale(b, ra);
    if (rb) return exScale(a, rb);
    if (a.p || b.p) return null;
    var t = {}, ok = true;
    Object.keys(a.s).forEach(function (r1) {
      Object.keys(b.s).forEach(function (r2) {
        var f = sqfree(+r1 * +r2);
        if (!f) { ok = false; return; }
        var c = qmul(qmul(a.s[r1], b.s[r2]), [f[0], 1]);
        if (!c) { ok = false; return; }
        t[f[1]] = t[f[1]] ? qadd(t[f[1]], c) : c;
        if (!t[f[1]]) ok = false;
      });
    });
    return ok ? exS(t) : null;
  }
  function exInv(b) {
    if (!b) return null;
    if (b.p) return null;
    var ks = Object.keys(b.s);
    if (!ks.length) throw new Err(MATH);
    if (ks.length === 1) {
      /* 1 / (c√r) = √r / (c·r) */
      var r = +ks[0], c = b.s[ks[0]], inv = qdiv([1, 1], qmul(c, [r, 1]));
      if (!inv) return null;
      var t = {}; t[r] = inv;
      return exS(t);
    }
    if (ks.length === 2 && ks.indexOf('1') >= 0) {
      /* 1 / (x + y√r) = (x − y√r) / (x² − y²r) */
      var rr = ks[0] === '1' ? ks[1] : ks[0], x = b.s[1], y = b.s[rr];
      var den = qadd(qmul(x, x), qmul(qmul(y, y), [-rr, 1]));
      if (!den || den[0] === 0) return null;
      var u = {}; u[1] = qdiv(x, den); u[rr] = qdiv([-y[0], y[1]], den);
      return u[1] && u[rr] ? exS(u) : null;
    }
    return null;
  }
  function exDiv(a, b) {
    if (!a || !b) return null;
    if (a.p && b.p) { var r = qdiv(a.p, b.p); return exQ(r); }
    if (b.p) return null;
    return exMul(a, exInv(b));
  }
  function exSqrt(a) {
    var r = exRational(a);
    if (!r || r[0] < 0) return null;
    if (r[0] === 0) return { s: {} };
    var f = sqfree(r[0] * r[1]);
    if (!f || r[0] * r[1] > 1e12) return null;
    var t = {}; t[f[1]] = q(f[0], r[1]);
    return t[f[1]] ? exS(t) : null;
  }
  function icbrt(n) { var c = Math.round(Math.cbrt(n)); return c * c * c === n ? c : null; }

  /* a value: v the number, x the exact form or null, dms when it came from °'" input */
  function V(v, x, dms) {
    if (isNaN(v)) throw new Err(MATH);
    if (!isFinite(v) || Math.abs(v) >= 1e100) throw new Err(MATH);
    if (Math.abs(v) < 1e-99) v = 0;
    return { v: v, x: x || null, dms: !!dms };
  }
  function VQ(r) { return V(qv(r), exQ(r)); }
  function vint(n) { return VQ([n, 1]); }
  function snap(v) {
    /* a decimal that is a whole number within rounding is kept exact */
    var r = Math.round(v);
    return Math.abs(v - r) < 1e-12 * Math.max(1, Math.abs(v)) && Math.abs(r) < BIG ? VQ([r, 1]) : V(v);
  }
  function rAdd(a, b) { return V(a.v + b.v, exAdd(a.x, b.x), a.dms || b.dms); }
  function rNeg(a) { return V(-a.v, exScale(a.x, [-1, 1]), a.dms); }
  function rMul(a, b) { return V(a.v * b.v, exMul(a.x, b.x), (a.dms && !b.dms) || (b.dms && !a.dms)); }
  function rDiv(a, b) {
    if (b.v === 0) throw new Err(MATH);
    return V(a.v / b.v, exDiv(a.x, b.x), a.dms && !b.dms);
  }
  /* complex numbers (CMPLX mode): the real part is v and x as usual, the imaginary part is iv and ix */
  function reP(a) { return { v: a.v, x: a.x, dms: false }; }
  function imP(a) { return a.iv ? { v: a.iv, x: a.ix || null, dms: false } : vint(0); }
  function cx(re, im) {
    var r = V(re.v, re.x);
    if (im.v === 0) return r;
    var m = V(im.v, im.x);
    if (m.v === 0) return r;
    r.iv = m.v; r.ix = m.x;
    return r;
  }
  function keep(v) { var r = V(v.v, v.x, v.dms); if (v.iv) { r.iv = v.iv; r.ix = v.ix; } return r; }
  function add(a, b) { return a.iv || b.iv ? cx(rAdd(reP(a), reP(b)), rAdd(imP(a), imP(b))) : rAdd(a, b); }
  function neg(a) { return a.iv ? cx(rNeg(reP(a)), rNeg(imP(a))) : rNeg(a); }
  function sub(a, b) { return add(a, neg(b)); }
  function mul(a, b) {
    if (!a.iv && !b.iv) return rMul(a, b);
    var ar = reP(a), ai = imP(a), br = reP(b), bi = imP(b);
    return cx(rAdd(rMul(ar, br), rNeg(rMul(ai, bi))), rAdd(rMul(ar, bi), rMul(ai, br)));
  }
  function div(a, b) {
    if (!a.iv && !b.iv) return rDiv(a, b);
    var ar = reP(a), ai = imP(a), br = reP(b), bi = imP(b), den = rAdd(rMul(br, br), rMul(bi, bi));
    if (den.v === 0) throw new Err(MATH);
    return cx(rDiv(rAdd(rMul(ar, br), rMul(ai, bi)), den), rDiv(rAdd(rMul(ai, br), rNeg(rMul(ar, bi))), den));
  }
  function realOnly(a) { if (a.iv) throw new Err(MATH); return a; }
  function isIntV(a) { return Math.abs(a.v - Math.round(a.v)) < 1e-9 && Math.abs(a.v) < 1e15; }
  function powi(a, n) {
    if (n === 0) { if (a.v === 0 && !a.iv) throw new Err(MATH); return vint(1); }
    var r = vint(1), b = a, k = Math.abs(n);
    if (k > 64) return null;
    for (var i = 0; i < k; i++) r = mul(r, b);
    return n < 0 ? div(vint(1), r) : r;
  }
  function pow(a, b) {
    if (a.iv || b.iv) {
      /* a complex number takes whole-number powers only */
      if (b.iv || !isIntV(b) || Math.abs(b.v) > 64) throw new Err(MATH);
      var rc = powi(a, Math.round(b.v));
      if (!rc) throw new Err(MATH);
      return rc;
    }
    if (a.v === 0 && b.v <= 0) throw new Err(MATH);
    if (isIntV(b) && Math.abs(b.v) <= 64) {
      var r = powi(a, Math.round(b.v));
      if (r) { var dv = Math.pow(a.v, Math.round(b.v)); return V(isFinite(dv) ? dv : r.v, r.x); }
    }
    var rb = exRational(b.x), ra = exRational(a.x);
    if (rb && ra && ra[0] >= 0 && (rb[1] === 2 || rb[1] === 3)) {
      var base = powi(VQ(ra), rb[0]);
      if (base) { var rt = rb[1] === 2 ? sqrtv(base) : cbrtv(base); return V(Math.pow(a.v, b.v), rt.x); }
    }
    if (a.v < 0) {
      /* a negative base takes a fractional power only when the denominator is odd */
      if (rb && rb[1] % 2 === 1) { var m = -Math.pow(-a.v, b.v); return snap(rb[0] % 2 === 0 ? -m : m); }
      throw new Err(MATH);
    }
    return snap(Math.pow(a.v, b.v));
  }
  function sqrtv(a) { realOnly(a); if (a.v < 0) throw new Err(MATH); return V(Math.sqrt(a.v), exSqrt(a.x)); }
  function cbrtv(a) {
    var r = exRational(a.x), x = null;
    if (r) { var n = icbrt(Math.abs(r[0])), d = icbrt(r[1]); if (n !== null && d !== null) x = exQ(q(r[0] < 0 ? -n : n, d)); }
    return V(Math.cbrt(a.v), x);
  }
  /* y-th root of a */
  function xroot(y, a) {
    if (y.v === 0) throw new Err(MATH);
    if (isIntV(y) && Math.round(y.v) === 2) return sqrtv(a);
    if (isIntV(y) && Math.round(y.v) === 3) return cbrtv(a);
    if (a.v < 0) {
      if (!(isIntV(y) && Math.abs(Math.round(y.v)) % 2 === 1)) throw new Err(MATH);
      return snap(-Math.pow(-a.v, 1 / y.v));
    }
    return snap(Math.pow(a.v, 1 / y.v));
  }
  function fact(a) {
    if (!isIntV(a) || a.v < 0 || a.v > 69) throw new Err(MATH);
    var r = 1;
    for (var i = 2; i <= Math.round(a.v); i++) r *= i;
    return r < BIG ? VQ([r, 1]) : V(r);
  }
  function comb(n, r, perm) {
    if (!isIntV(n) || !isIntV(r) || n.v < 0 || r.v < 0 || r.v > n.v || n.v >= 1e10) throw new Err(MATH);
    var N = Math.round(n.v), R = Math.round(r.v), p = 1, i;
    if (perm) { for (i = 0; i < R; i++) p *= N - i; }
    else { R = Math.min(R, N - R); for (i = 1; i <= R; i++) p = p * (N - R + i) / i; p = Math.round(p); }
    return p < BIG ? VQ([p, 1]) : V(p);
  }

  /* ---------- trigonometry with exact values at multiples of 15° ---------- */
  var S2 = function (c, d) { var t = {}; t[2] = [c, d]; return t; };
  function surd(terms) { return exS(terms); }
  var SIN15 = [
    { s: {} },
    surd({ 6: [1, 4], 2: [-1, 4] }),
    { s: { 1: [1, 2] } },
    { s: S2(1, 2) },
    { s: { 3: [1, 2] } },
    surd({ 6: [1, 4], 2: [1, 4] }),
    { s: { 1: [1, 1] } }
  ];
  function sinExactDeg(deg) {
    /* deg a whole multiple of 15 */
    var k = ((Math.round(deg / 15) % 24) + 24) % 24, sign = 1;
    if (k >= 12) { k -= 12; sign = -1; }
    if (k > 6) k = 12 - k;
    var x = SIN15[k];
    return sign < 0 ? exScale(x, [-1, 1]) : x;
  }
  var PER = { Deg: 180, Rad: Math.PI, Gra: 200 };
  /* the angle as an exact number of degrees, when it is one */
  function exactDeg(a, unit) {
    if (unit === 'Deg') { var r = exRational(a.x); return r ? qv(r) : null; }
    if (unit === 'Rad') { if (a.x && a.x.p) return qv(a.x.p) * 180; var z = exRational(a.x); return z && z[0] === 0 ? 0 : null; }
    var g = exRational(a.x); return g ? qv(g) * 0.9 : null;
  }
  var ASIN_T = [[0, 0], [0.5, 30], [Math.SQRT2 / 2, 45], [Math.sqrt(3) / 2, 60], [1, 90]];
  var ATAN_T = [[0, 0], [Math.sqrt(3) / 3, 30], [1, 45], [Math.sqrt(3), 60]];
  function fromDeg(deg, unit) {
    /* an exact angle in degrees, given in the angle unit */
    if (unit === 'Deg') return VQ(q(Math.round(deg * 4), 4));
    if (unit === 'Gra') return VQ(q(Math.round(deg * 40 / 9 * 9), 36));
    var p = q(Math.round(deg), 180);
    return p[0] === 0 ? vint(0) : V(qv(p) * Math.PI, { p: p });
  }

  /* ---------- decimal display ---------- */
  function trim(s) { return s.indexOf('.') >= 0 ? s.replace(/0+$/, '').replace(/\.$/, '') : s; }
  function sciParts(v, sig) {
    if (v === 0) return { m: '0', e: 0 };
    var s = v.toExponential(sig - 1), i = s.indexOf('e');
    return { m: s.slice(0, i), e: parseInt(s.slice(i + 1), 10) };
  }
  /* setup: norm 1 or 2, fix 0-9 or null, sci 1-10 or null */
  function fmtDec(v, set) {
    var a = Math.abs(v);
    if (set.fix !== null) {
      if (a !== 0 && (a >= 1e10 || a < 0.5 * Math.pow(10, -set.fix) && a < 1e-99)) { var f0 = sciParts(v, 10); return { main: trim(f0.m), exp: String(f0.e) }; }
      var s = v.toFixed(set.fix);
      if (/^-0\.?0*$/.test(s)) s = s.slice(1);
      if (s.replace(/[^0-9]/g, '').length > 10 + set.fix) { var f1 = sciParts(v, 10); return { main: trim(f1.m), exp: String(f1.e) }; }
      return { main: s, exp: '' };
    }
    if (set.sci !== null) { var p = sciParts(v, set.sci); return { main: p.m, exp: String(p.e) }; }
    var lo = set.norm === 1 ? 0.01 : 1e-9;
    if (a !== 0 && (a < lo || a >= 1e10)) { var p2 = sciParts(v, 10); return { main: trim(p2.m), exp: String(p2.e) }; }
    var t = trim(Number(v.toPrecision(10)).toFixed(Math.max(0, 9 - (a >= 1 ? Math.floor(Math.log10(a)) : -1))));
    if (Number(t) === 0) t = '0';
    if (t.replace(/[^0-9]/g, '').length > 10) t = trim(v.toPrecision(10));
    return { main: t, exp: '' };
  }
  function fmtDMS(v) {
    var sg = v < 0 ? '-' : '', a = Math.abs(v), t = Math.round(a * 360000);
    var d = Math.floor(t / 360000), rem = t - d * 360000, m = Math.floor(rem / 6000);
    rem -= m * 6000;
    var s = rem / 100;
    return sg + d + '°' + m + '′' + (s % 1 ? trim(s.toFixed(2)) : String(s)) + '″';
  }

  /* ---------- exact forms as text and as drawn screen ---------- */
  function digits(n) { return String(Math.abs(n)).length; }
  /* the exact form when it fits the screen: a fraction with at most 10 characters including marks, at most two
     root terms over one denominator, or a multiple of π up to 10⁶ */
  function exactParts(x, improper) {
    if (!x) return null;
    if (x.p) {
      if (Math.abs(qv(x.p)) * Math.PI > 1e6 || digits(x.p[0]) + digits(x.p[1]) > 9) return null;
      return { kind: 'pi', c: x.p };
    }
    /* terms are written with the larger root first, as the user's guide prints them: √6+2√3, (√6−√2)/4 */
    var ks = Object.keys(x.s).map(Number).sort(function (a, b) { return a === 1 ? -1 : b === 1 ? 1 : b - a; });
    if (!ks.length) return { kind: 'q', n: 0, d: 1 };
    if (ks.length === 1 && ks[0] === 1) {
      var r = x.s[1];
      if (r[1] === 1) return Math.abs(r[0]) < 1e10 ? { kind: 'q', n: r[0], d: 1 } : null;
      var len = digits(r[0]) + digits(r[1]) + 1;
      if (!improper && Math.abs(r[0]) > r[1]) {
        var w = Math.trunc(r[0] / r[1]), rem = Math.abs(r[0]) - Math.abs(w) * r[1];
        if (digits(w) + digits(rem) + digits(r[1]) + 2 > 10) return len > 10 ? null : { kind: 'q', n: r[0], d: r[1] };
        return { kind: 'mixed', w: w, n: rem, d: r[1] };
      }
      return len > 10 ? null : { kind: 'q', n: r[0], d: r[1] };
    }
    if (ks.length > 2) return null;
    /* common denominator of the terms */
    var D = 1;
    ks.forEach(function (k) { var c = x.s[k]; D = D / gcd(D, c[1]) * c[1]; });
    if (D > 1e6) return null;
    var terms = ks.map(function (k) { var c = x.s[k]; return { c: c[0] * (D / c[1]), r: k }; });
    if (terms.some(function (t) { return Math.abs(t.c) > 1e6 || t.r > 1e6; })) return null;
    return { kind: 'surd', terms: terms, d: D };
  }
  function termText(t, first) {
    var sg = t.c < 0 ? '-' : first ? '' : '+', c = Math.abs(t.c);
    if (t.r === 1) return sg + c;
    return sg + (c === 1 ? '' : c) + '√' + t.r;
  }
  function exactText(p) {
    if (p.kind === 'q') return p.d === 1 ? String(p.n) : p.n + '⌟' + p.d;
    if (p.kind === 'mixed') return p.w + '⌟' + p.n + '⌟' + p.d;
    if (p.kind === 'pi') { var c = p.c, n = Math.abs(c[0]); return (c[0] < 0 ? '-' : '') + (n === 1 ? '' : n) + 'π' + (c[1] === 1 ? '' : '⌟' + c[1]); }
    var num = p.terms.map(function (t, i) { return termText(t, i === 0); }).join('');
    if (p.d === 1) return num;
    return (p.terms.length > 1 ? '(' + num + ')' : num) + '⌟' + p.d;
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function fracHtml(n, d) { return '<span class="nf"><span class="nn">' + n + '</span><span class="nd">' + d + '</span></span>'; }
  function rootHtml(r) { return '<span class="nr"><span class="nrs">√</span><span class="nra">' + r + '</span></span>'; }
  function termHtml(t, first) {
    var sg = t.c < 0 ? '−' : first ? '' : '+', c = Math.abs(t.c);
    if (t.r === 1) return sg + c;
    return sg + (c === 1 ? '' : c) + rootHtml(t.r);
  }
  function exactHtml(p) {
    if (p.kind === 'q') return p.d === 1 ? String(p.n).replace('-', '−') : (p.n < 0 ? '−' : '') + fracHtml(Math.abs(p.n), p.d);
    if (p.kind === 'mixed') return (p.w < 0 ? '−' : '') + Math.abs(p.w) + fracHtml(p.n, p.d);
    if (p.kind === 'pi') {
      var c = p.c, n = Math.abs(c[0]), top = (n === 1 ? '' : n) + 'π';
      return (c[0] < 0 ? '−' : '') + (c[1] === 1 ? top : fracHtml(n === 1 ? '1' : n, c[1]) + 'π');
    }
    var num = p.terms.map(function (t, i) { return termHtml(t, i === 0); }).join('');
    return p.d === 1 ? num : fracHtml(num, p.d);
  }
  function decHtml(f) {
    var m = esc(f.main).replace(/^-/, '−');
    return f.exp ? m + '<span class="nx">×10<sup>' + esc(f.exp).replace('-', '−') + '</sup></span>' : m;
  }

  /* ---------- input tree ---------- */
  /* an item is {k:'ch', a, t} for a key with plain text, or a template {k:'tpl', a, s: [rows]} */
  var TPL = {
    frac: 2, mixed: 3, sqrt: 1, cbrt: 1, root: 2, pow: 1, sq: 0, tenpow: 1, epow: 1, logab: 2, abs: 1, ee: 1,
    integ: 3, deriv: 2, sum: 3, prod: 3, rec: 1
  };
  function ch(a, t) { return { k: 'ch', a: a, t: t === undefined ? a : t }; }
  function tpl(a) { var s = []; for (var i = 0; i < TPL[a]; i++) s.push([]); return { k: 'tpl', a: a, s: s }; }
  var FNT = {
    sin: 'sin(', cos: 'cos(', tan: 'tan(', asin: 'sin⁻¹(', acos: 'cos⁻¹(', atan: 'tan⁻¹(',
    sinh: 'sinh(', cosh: 'cosh(', tanh: 'tanh(', asinh: 'sinh⁻¹(', acosh: 'cosh⁻¹(', atanh: 'tanh⁻¹(',
    log: 'log(', ln: 'ln(', pol: 'Pol(', rec: 'Rec(', arg: 'arg(', conjg: 'Conjg(', gcd: 'GCD(', lcm: 'LCM(', int: 'Int(', intg: 'Intg(', ranint: 'RanInt#(', rnd: 'Rnd(',
    sqrtl: '√(', cbrtl: '∛(', tenl: '10^(', expl: 'e^(', absl: 'Abs(', powl: '^(', rootl: 'ˣ√(',
    det: 'det(', trn: 'Trn(', ref: 'Ref(', rref: 'Rref(', integl: '∫(', derivl: 'd/dx(', suml: 'Σ(', prodl: 'Π(', normP: 'P(', normQ: 'Q(', normR: 'R(', bnot: 'Not(', bneg: 'Neg('
  };
  var POST = { x2: '²', x3: '³', xinv: '⁻¹', fact: '!', pct: '%', dmsm: '°', ru: 'ʳ', gu: 'ᵍ', du: '°' };

  /* ---------- rows: statements, equalities, variables ---------- */
  /* linear functions whose arguments are worked out for each x, not once */
  var LAZY = { integl: 'integ', derivl: 'deriv', suml: 'sum', prodl: 'prod' };
  var CALCULUS = { integ: 1, deriv: 1, sum: 1, prod: 1 };
  function opens(it) { return it.k === 'ch' && (it.a === '(' || it.a === 'fn' || it.a === 'powl' || it.a === 'rootl'); }
  /* split a row at a mark (':' for statements, 'EQ' for an equality, ',' for SOLVE) outside brackets */
  function splitTop(row, a) {
    var out = [[]], depth = 0;
    row.forEach(function (it) {
      if (opens(it)) depth++;
      else if (it.k === 'ch' && it.a === ')' && depth > 0) depth--;
      else if (depth === 0 && it.k === 'ch' && it.a === a) { out.push([]); return; }
      out[out.length - 1].push(it);
    });
    return out;
  }
  function varsIn(row, out) {
    out = out || [];
    row.forEach(function (it) {
      if (it.k === 'ch' && it.a === 'var' && out.indexOf(it.v) < 0) out.push(it.v);
      if (it.k === 'tpl') it.s.forEach(function (r) { varsIn(r, out); });
    });
    return out;
  }
  /* ∫, d/dx, Σ and Π cannot hold another of them, and f(x) cannot hold Pol, Rec or ÷R */
  function checkInner(row, inF) {
    row.forEach(function (it) {
      if (it.k === 'tpl') { if (CALCULUS[it.a]) throw new Err(SYNTAX); it.s.forEach(function (r) { checkInner(r, inF); }); return; }
      if (it.a === 'fn' && LAZY[it.f]) throw new Err(SYNTAX);
      if (inF && ((it.a === 'fn' && (it.f === 'pol' || it.f === 'rec')) || it.a === '÷R')) throw new Err(SYNTAX);
    });
  }

  /* ---------- recurring decimals ----------
     A fraction shows as a recurring decimal when its mixed form uses at most 10 characters and the
     recurring form needs at most 99 bytes (one per digit and the point, plus one per digit of the period). */
  function recurParts(r) {
    if (!r || r[1] === 1) return null;
    var n = Math.abs(r[0]), d = r[1], w = Math.floor(n / d), fn = n - w * d;
    if ((w ? digits(w) + 1 : 0) + digits(fn) + digits(d) + 1 > 10) return null;
    var rem = fn, seen = {}, digs = '', pos = 0;
    while (rem && seen[rem] === undefined) {
      seen[rem] = pos++;
      rem *= 10;
      digs += Math.floor(rem / d);
      rem %= d;
    }
    if (!rem) return null;
    var pre = digs.slice(0, seen[rem]), per = digs.slice(seen[rem]);
    if (String(w).length + pre.length + per.length + 1 + per.length > 99) return null;
    return { neg: r[0] < 0, w: w, pre: pre, per: per };
  }
  var OVER = '\u0305';
  function recurText(p) { return (p.neg ? '-' : '') + p.w + '.' + p.pre + p.per.split('').map(function (c) { return c + OVER; }).join(''); }
  function recurHtml(p) { return (p.neg ? '−' : '') + p.w + '.' + p.pre + '<span class="nrd">' + p.per + '</span>'; }

  /* ---------- scientific constants (CODATA 2010) and metric conversions (NIST SP 811) ---------- */
  var MU0 = 4 * Math.PI * 1e-7, C0 = 299792458;
  var CONST = [
    ['mp', 1.672621777e-27], ['mn', 1.674927351e-27], ['me', 9.10938291e-31], ['mμ', 1.883531475e-28],
    ['a0', 0.52917721092e-10], ['h', 6.62606957e-34], ['μN', 5.05078353e-27], ['μB', 927.400968e-26],
    ['ħ', 1.054571726e-34], ['α', 7.2973525698e-3], ['re', 2.8179403267e-15], ['λc', 2.4263102389e-12],
    ['γp', 2.675222005e8], ['λcp', 1.32140985623e-15], ['λcn', 1.3195909068e-15], ['R∞', 10973731.568539],
    ['u', 1.660538921e-27], ['μp', 1.410606743e-26], ['μe', -928.476430e-26], ['μn', -0.96623647e-26],
    ['μμ', -4.49044807e-26], ['F', 96485.3365], ['e', 1.602176565e-19], ['NA', 6.02214129e23],
    ['k', 1.3806488e-23], ['Vm', 22.710953e-3], ['R', 8.3144621], ['C0', C0],
    ['C1', 3.74177153e-16], ['C2', 1.4387770e-2], ['σ', 5.670373e-8], ['ε0', 1 / (MU0 * C0 * C0)],
    ['μ0', MU0], ['φ0', 2.067833758e-15], ['g', 9.80665], ['G0', 7.7480917346e-5],
    ['Z0', MU0 * C0], ['t', 273.15], ['G', 6.67384e-11], ['atm', 101325]
  ];
  /* from, to, factor, 1 when the value is divided by the factor */
  var CONV = [
    ['in', 'cm', 2.54, 0], ['cm', 'in', 2.54, 1], ['ft', 'm', 0.3048, 0], ['m', 'ft', 0.3048, 1],
    ['yd', 'm', 0.9144, 0], ['m', 'yd', 0.9144, 1], ['mile', 'km', 1.609344, 0], ['km', 'mile', 1.609344, 1],
    ['n mile', 'm', 1852, 0], ['m', 'n mile', 1852, 1], ['acre', 'm²', 4046.873, 0], ['m²', 'acre', 4046.873, 1],
    ['gal(US)', 'ℓ', 3.785412, 0], ['ℓ', 'gal(US)', 3.785412, 1], ['gal(UK)', 'ℓ', 4.54609, 0], ['ℓ', 'gal(UK)', 4.54609, 1],
    ['pc', 'km', 3.085678e13, 0], ['km', 'pc', 3.085678e13, 1], ['km/h', 'm/s', 3.6, 1], ['m/s', 'km/h', 3.6, 0],
    ['oz', 'g', 28.34952, 0], ['g', 'oz', 28.34952, 1], ['lb', 'kg', 0.4535924, 0], ['kg', 'lb', 0.4535924, 1],
    ['atm', 'Pa', 101325, 0], ['Pa', 'atm', 101325, 1], ['mmHg', 'Pa', 133.3224, 0], ['Pa', 'mmHg', 133.3224, 1],
    ['hp', 'kW', 0.7456999, 0], ['kW', 'hp', 0.7456999, 1], ['kgf/cm²', 'Pa', 98066.5, 0], ['Pa', 'kgf/cm²', 98066.5, 1],
    ['kgf•m', 'J', 9.80665, 0], ['J', 'kgf•m', 9.80665, 1], ['lbf/in²', 'kPa', 6.894757, 0], ['kPa', 'lbf/in²', 6.894757, 1],
    ['°F', '°C', 'F2C', 0], ['°C', '°F', 'C2F', 0], ['J', 'cal', 4.1858, 1], ['cal', 'J', 4.1858, 0]
  ];
  function convert(n, v) {
    var c = CONV[n - 1], x = v.v, r;
    if (c[2] === 'F2C') r = (x - 32) * 5 / 9;
    else if (c[2] === 'C2F') r = x * 9 / 5 + 32;
    else r = c[3] ? x / c[2] : x * c[2];
    return snap(r);
  }

  /* ---------- statistics ---------- */
  var STYPES = ['1-VAR', 'A+BX', '_+CX²', 'ln X', 'e^X', 'A•B^X', 'A•X^B', '1/X'];
  /* the standard normal distribution: P(t) is the area left of t */
  function phiCdf(t) {
    var a = Math.abs(t), pdf = Math.exp(-t * t / 2) / Math.sqrt(2 * Math.PI), tail;
    if (a <= 7) {
      var term = a, sum = a;
      for (var k = 1; k < 400 && Math.abs(term) > 1e-17 * Math.abs(sum); k++) { term *= a * a / (2 * k + 1); sum += term; }
      tail = 0.5 - pdf * sum;
    } else {
      var cf = 0;
      for (var j = 60; j >= 1; j--) cf = j / (a + cf);
      tail = pdf / (a + cf);
    }
    return t < 0 ? tail : 1 - tail;
  }

  var XGK = [0.991455371120812639206854697526329, 0.949107912342758524526189684047851, 0.864864423359769072789712788640926,
    0.741531185599394439863864773280788, 0.586087235467691130294144845693013, 0.405845151377397166906606412076961,
    0.207784955007898467600689403773245, 0];
  var WGK = [0.022935322010529224963732008058970, 0.063092092629978553290700663189204, 0.104790010322250183839876322541518,
    0.140653259715525918745189590510238, 0.169004726639267902826583426598550, 0.190350578064785409913256402421014,
    0.204432940075298892414161999234649, 0.209482141084727828012999174891714];
  var WG = [0.129484966168869693270611432679082, 0.279705391489276667901467771423780, 0.381830050505118944950369775488975,
    0.417959183673469387755102040816327];
  function gk15(F, a, b) {
    var c = (a + b) / 2, h = (b - a) / 2, fc = F(c), K = fc * WGK[7], Gs = fc * WG[3], A = Math.abs(fc) * WGK[7];
    for (var j = 0; j < 7; j++) {
      var dx = h * XGK[j], f1 = F(c - dx), f2 = F(c + dx);
      K += WGK[j] * (f1 + f2);
      A += WGK[j] * (Math.abs(f1) + Math.abs(f2));
      if (j % 2 === 1) Gs += WG[(j - 1) / 2] * (f1 + f2);
    }
    return { a: a, b: b, k: K * h, e: Math.abs((K - Gs) * h), m: Math.abs(A * h) };
  }

  /* ---------- parser ---------- */
  function P(calc, row) { this.c = calc; this.t = row; this.i = 0; }
  P.prototype.peek = function () { return this.t[this.i]; };
  P.prototype.at = function (a) { var t = this.t[this.i]; return !!t && t.k === 'ch' && t.a === a; };
  P.prototype.atT = function (a) { var t = this.t[this.i]; return !!t && t.k === 'tpl' && t.a === a; };
  P.prototype.next = function () { return this.t[this.i++]; };
  P.prototype.all = function () {
    var v = this.sum();
    if (this.i < this.t.length) throw new Err(SYNTAX);
    return v;
  };
  P.prototype.sum = function () {
    var v = this.prod();
    while (this.at('+') || this.at('−')) {
      var op = this.next().a, r = this.prod();
      v = op === '+' ? madd(v, r) : madd(v, mneg(r));
    }
    return v;
  };
  P.prototype.prod = function () {
    var v = this.perm();
    while (this.at('×') || this.at('÷') || this.at('÷R') || this.at('•')) {
      var op = this.next().a, r = this.perm();
      if (op === '•') v = vdot(v, r);
      else if (op === '×') v = mmul(v, r);
      else if (op === '÷') v = mdiv(v, r);
      else v = this.c.divR(v, r);
    }
    return v;
  };
  P.prototype.perm = function () {
    var v = this.impl();
    while (this.at('nPr') || this.at('nCr') || this.at('∠')) {
      var op = this.next().a;
      if (op === '∠') v = this.c.polar(v, this.impl());
      else v = comb(realOnly(v), realOnly(this.impl()), op === 'nPr');
    }
    return v;
  };
  function startsValue(t) {
    if (!t) return false;
    if (t.k === 'tpl') return t.a !== 'pow' && t.a !== 'sq';
    return /^[0-9.]$/.test(t.a) || t.a === '(' || t.a === 'π' || t.a === 'e' || t.a === 'i' || t.a === 'Ans' || t.a === 'PreAns' || t.a === 'Ran#' || t.a === 'var' || t.a === 'fn' || t.a === 'const' || t.a === 'sv' || t.a === 'mat';
  }
  /* implied multiplication binds tighter than nPr, × and ÷ */
  P.prototype.impl = function () {
    var v = this.conv();
    while (startsValue(this.peek())) v = mmul(v, this.conv());
    return v;
  };
  /* metric conversion commands come after the value they convert */
  P.prototype.conv = function () {
    var v = this.neg();
    while (this.at('conv') || this.at('est')) {
      var t = this.next();
      v = t.a === 'conv' ? convert(t.n, v) : this.c.estimate(t.f, realOnly(v));
    }
    return v;
  };
  P.prototype.neg = function () {
    if (this.at('(−)')) { this.next(); return mneg(this.neg()); }
    return this.lfrac();
  };
  /* fractions keyed on one line: a⌟b or a⌟b⌟c */
  P.prototype.lfrac = function () {
    var a = this.post();
    if (!this.at('⌟')) return a;
    realOnly(a);
    this.next();
    var b = this.post();
    if (this.at('⌟')) { this.next(); var c = this.post(); return add(a, div(b, c)); }
    return div(a, b);
  };
  P.prototype.post = function () {
    var v = this.atom(), c = this.c;
    for (;;) {
      var t = this.peek();
      if (!t) return v;
      if (t.k === 'tpl' && t.a === 'pow') { this.next(); v = pow(v, c.evalRow(t.s[0])); continue; }
      if (t.k === 'ch' && t.a === 'powl') { this.next(); var e = this.sum(); this.close(); v = pow(v, e); continue; }
      if (t.k === 'ch' && t.a === 'rootl') { this.next(); var ar = this.sum(); this.close(); v = xroot(v, ar); continue; }
      if (t.k !== 'ch' || !POST[t.a]) return v;
      this.next();
      if (v.mat) {
        if (t.a === 'x2') v = mmul(v, v);
        else if (t.a === 'x3') v = mmul(mmul(v, v), v);
        else if (t.a === 'xinv') v = matInv(v);
        else throw new Err(SYNTAX);
        continue;
      }
      switch (t.a) {
        case 'x2': v = pow(v, vint(2)); break;
        case 'x3': v = pow(v, vint(3)); break;
        case 'xinv': v = div(vint(1), v); break;
        case 'fact': v = fact(realOnly(v)); break;
        case 'pct': v = div(realOnly(v), vint(100)); break;
        case 'du': v = c.fromUnit(v, 'Deg'); break;
        case 'ru': v = c.fromUnit(v, 'Rad'); break;
        case 'gu': v = c.fromUnit(v, 'Gra'); break;
        case 'dmsm': {
          /* d°m°s° : the following numbers marked ° are minutes, then seconds */
          var deg = v, k = 1;
          while (k < 3 && this.peek() && this.peek().k === 'ch' && /^[0-9.]$/.test(this.peek().a)) {
            var save = this.i, part = this.number();
            if (!this.at('dmsm')) { this.i = save; break; }
            this.next();
            deg = add(deg, div(part, vint(k === 1 ? 60 : 3600)));
            k++;
          }
          v = V(deg.v, deg.x, true);
          break;
        }
      }
    }
  };
  P.prototype.close = function () {
    if (this.at(')')) this.next();
    else if (this.i < this.t.length) throw new Err(SYNTAX);
  };
  /* a number as keyed, with an optional ×10 exponent */
  P.prototype.number = function () {
    var s = '';
    while (this.peek() && this.peek().k === 'ch' && /^[0-9.]$/.test(this.peek().a)) s += this.next().a;
    var v;
    if (s === '') v = vint(1);
    else {
      if ((s.match(/\./g) || []).length > 1 || s === '.') throw new Err(SYNTAX);
      var parts = s.split('.'), fr = parts[1] || '';
      if (this.atT('rec')) v = this.recurring(parts[0] || '0', fr, s.indexOf('.') >= 0);
      else if ((parts[0] + fr).replace(/^0+/, '').length > 15) v = V(parseFloat(s));
      else v = VQ(q(parseInt((parts[0] || '0') + fr, 10), Math.pow(10, fr.length)));
    }
    if (this.atT('ee') || this.at('E')) {
      var e;
      if (this.atT('ee')) e = this.c.evalRow(this.next().s[0]);
      else { this.next(); var ng = false, ds = ''; if (this.at('(−)')) { this.next(); ng = true; } while (this.peek() && this.peek().k === 'ch' && /^[0-9]$/.test(this.peek().a)) ds += this.next().a; if (!ds) throw new Err(SYNTAX); e = vint((ng ? -1 : 1) * parseInt(ds, 10)); }
      if (!isIntV(e)) throw new Err(SYNTAX);
      v = mul(v, pow(vint(10), e));
    }
    return v;
  };
  /* a recurring decimal: the integer part, the digits before the period, then the period itself.
     A period longer than 14 digits is taken as ending there. */
  P.prototype.recurring = function (ip, fr, dot) {
    var per = '';
    this.next().s[0].forEach(function (it) { if (it.k !== 'ch' || !/^[0-9]$/.test(it.a)) throw new Err(SYNTAX); per += it.a; });
    if (!dot || !per) throw new Err(SYNTAX);
    if (per.length > 14) { fr += per; per = ''; }
    if (!per) return V(parseFloat(ip + '.' + fr), exQ(q(parseInt(ip + fr, 10), Math.pow(10, fr.length))));
    var A = BigInt(ip + fr + per) - BigInt(ip + fr), D = (BigInt(10) ** BigInt(per.length) - BigInt(1)) * BigInt(10) ** BigInt(fr.length);
    var g = A, h = D, t;
    while (h) { t = g % h; g = h; h = t; }
    A /= g; D /= g;
    if (A > BigInt(BIG) || D > BigInt(BIG)) return V(Number(A) / Number(D));
    return VQ(q(Number(A), Number(D)));
  };
  /* arguments kept as rows, for ∫ d/dx Σ Π keyed on one line */
  P.prototype.rawArgs = function () {
    var args = [[]], depth = 0;
    while (this.i < this.t.length) {
      var it = this.t[this.i++];
      if (it.k === 'ch' && it.a === ')') { if (depth === 0) return args; depth--; }
      else if (opens(it)) depth++;
      else if (depth === 0 && it.k === 'ch' && it.a === ',') { args.push([]); continue; }
      args[args.length - 1].push(it);
    }
    return args;
  };
  P.prototype.args = function () {
    var a = [this.sum()];
    while (this.at(',')) { this.next(); a.push(this.sum()); }
    this.close();
    return a;
  };
  P.prototype.atom = function () {
    var t = this.peek(), c = this.c;
    if (!t) throw new Err(SYNTAX);
    if (t.k === 'ch' && (/^[0-9.]$/.test(t.a) || t.a === 'E')) return this.number();
    if (t.k === 'tpl') {
      this.next();
      switch (t.a) {
        case 'ee': return mul(vint(1), pow(vint(10), c.evalRow(t.s[0])));
        case 'frac': return div(c.evalRow(t.s[0]), c.evalRow(t.s[1]));
        case 'mixed': {
          var w = c.evalRow(t.s[0]), f = div(c.evalRow(t.s[1]), c.evalRow(t.s[2]));
          return w.v < 0 ? sub(w, f) : add(w, f);
        }
        case 'sqrt': return sqrtv(c.evalRow(t.s[0]));
        case 'cbrt': return cbrtv(c.evalRow(t.s[0]));
        case 'root': return xroot(c.evalRow(t.s[0]), c.evalRow(t.s[1]));
        case 'tenpow': return pow(vint(10), c.evalRow(t.s[0]));
        case 'epow': return c.fn('exp', [c.evalRow(t.s[0])]);
        case 'logab': return c.fn('log', [c.evalRow(t.s[0]), c.evalRow(t.s[1])]);
        case 'abs': return c.fn('abs', [c.evalRow(t.s[0])]);
        case 'integ': case 'deriv': case 'sum': case 'prod': return c.calculus(t.a, t.s);
      }
      throw new Err(SYNTAX);
    }
    this.next();
    switch (t.a) {
      case 'π': return V(Math.PI, { p: [1, 1] });
      case 'i': return cx(vint(0), vint(1));
      case 'e': return V(Math.E);
      case 'Ans': return c.ansV;
      case 'PreAns': return c.preV;
      case 'Ran#': return VQ(q(Math.floor(c.random() * 1000), 1000));
      case 'var': return c.mem[t.v];
      case 'const': return V(CONST[t.n - 1][1]);
      case 'sv': return c.statVar(t.f);
      case 'mat': { var mm = c.mats[t.n]; if (!mm) throw new Err(DIM); return { mat: mm.map(function (r) { return r.slice(); }), v: 0, vec: c.mode === 'VECTOR' }; }
      case '(': { var v = this.sum(); this.close(); return v; }
      case 'fn': if (LAZY[t.f]) return c.calculus(LAZY[t.f], this.rawArgs()); return c.fn(t.f, this.args());
    }
    throw new Err(SYNTAX);
  };

  /* ---------- the calculator ---------- */
  function Calc() { this.reset('all'); }
  var C = Calc.prototype;
  C.reset = function (what) {
    if (what === 'all' || what === 'setup') {
      this.set = { io: 'math', angle: 'Deg', fix: null, sci: null, norm: 1, frac: 'dc', rdec: true, comma: false, cmplx: 'a+bi', statFreq: false, table: 2 };
      this.mode = 'COMP';
      this.ioForced = null;
      this.stat = null;
      this.editor = null;
      this.eqn = null;
      this.mats = {}; this.mated = null; this.matSto = false; this.matView = null; this.tbl = null;
    }
    if (what === 'all' || what === 'memory') {
      this.mem = {};
      var me = this;
      'ABCDEFXYM'.split('').forEach(function (k) { me.mem[k] = vint(0); });
      this.ansV = vint(0);
      this.preV = vint(0);
    }
    if (what === 'all') {
      this.off = false;
      this.hist = [];
      this.seed = 4567;
    }
    this.clearEntry();
  };
  C.clearEntry = function () {
    this.root = [];
    this.path = [];
    this.i = 0;
    this.ins = false;
    this.shift = false;
    this.alpha = false;
    this.menu = null;
    this.err = null;
    this.res = null;
    this.view = null;
    this.prompt = null;
    this.ask = null;
  };
  C.random = function () { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; };
  C.fromUnit = function (v, unit) {
    var here = this.set.angle;
    if (unit === here) return v;
    var d = exactDeg(v, unit);
    if (d !== null) return fromDeg(d, here);
    return snap(v.v / PER[unit] * PER[here]);
  };
  C.trigIn = function (a) {
    var lim = this.set.angle === 'Rad' ? 157079632.7 : this.set.angle === 'Deg' ? 9e9 : 1e10;
    if (Math.abs(a.v) > lim) throw new Err(MATH);
    return a.v / PER[this.set.angle] * Math.PI;
  };
  /* the angle of the point (x, y), exact where it can be, in −180° < θ ≤ 180° */
  C.angleOf = function (x, y) {
    var unit = this.set.angle, th;
    if (x.v === 0 && y.v === 0) return vint(0);
    if (x.v === 0) return fromDeg(y.v > 0 ? 90 : -90, unit);
    th = this.fn('atan', [div(y, x)]);
    if (x.v < 0) th = y.v >= 0 ? add(th, fromDeg(180, unit)) : sub(th, fromDeg(180, unit));
    return th;
  };
  C.polar = function (r, th) {
    realOnly(r); realOnly(th);
    return cx(mul(r, this.fn('cos', [th])), mul(r, this.fn('sin', [th])));
  };
  C.modulus = function (z) { return sqrtv(add(mul(reP(z), reP(z)), mul(imP(z), imP(z)))); };
  C.fn = function (f, a) {
    if (MATFN[f] || a.some(function (x) { return x.mat; })) return matFn(f, a);
    if (f === 'abs' || f === 'absl') { if (a.length !== 1) throw new Err(SYNTAX); if (a[0].iv) return this.modulus(a[0]); }
    if (f === 'arg') { if (a.length !== 1) throw new Err(SYNTAX); return this.angleOf(reP(a[0]), imP(a[0])); }
    if (f === 'conjg') { if (a.length !== 1) throw new Err(SYNTAX); return cx(reP(a[0]), rNeg(imP(a[0]))); }
    a.forEach(realOnly);
    var x = a[0], unit = this.set.angle, self = this;
    function one() { if (a.length !== 1) throw new Err(SYNTAX); }
    function two() { if (a.length !== 2) throw new Err(SYNTAX); }
    function exactAngle() { var d = exactDeg(x, unit); return d !== null && Math.abs(d / 15 - Math.round(d / 15)) < 1e-9 ? d : null; }
    function inverse(table, v, sign, kind) {
      for (var i = 0; i < table.length; i++) {
        if (x.x && Math.abs(Math.abs(v) - table[i][0]) < 1e-12) {
          var d = table[i][1];
          if (kind === 'acos') d = sign < 0 ? 180 - (90 - d) : 90 - d;
          else d *= sign;
          return fromDeg(d, unit);
        }
      }
      return null;
    }
    switch (f) {
      case 'sin': case 'cos': {
        one();
        var d = exactAngle(), rad = self.trigIn(x);
        if (d !== null) { var ex = sinExactDeg(f === 'sin' ? d : 90 - d); return V(exValue(ex), ex); }
        return snap(f === 'sin' ? Math.sin(rad) : Math.cos(rad));
      }
      case 'tan': {
        one();
        var dt = exactDeg(x, unit), rt = self.trigIn(x);
        if (dt !== null && Math.abs(((dt % 180) + 180) % 180 - 90) < 1e-9) throw new Err(MATH);
        if (dt !== null && Math.abs(dt / 15 - Math.round(dt / 15)) < 1e-9) {
          var s = sinExactDeg(dt), co = sinExactDeg(90 - dt), tx = exDiv(s, co);
          return V(Math.tan(rt), tx);
        }
        if (Math.abs(Math.cos(rt)) < 1e-15) throw new Err(MATH);
        return snap(Math.tan(rt));
      }
      case 'asin': case 'acos': {
        one();
        if (Math.abs(x.v) > 1) throw new Err(MATH);
        var e1 = inverse(ASIN_T, x.v, x.v < 0 ? -1 : 1, f);
        if (e1) return e1;
        var r1 = f === 'asin' ? Math.asin(x.v) : Math.acos(x.v);
        return snap(r1 / Math.PI * PER[unit]);
      }
      case 'atan': {
        one();
        var e2 = inverse(ATAN_T, x.v, x.v < 0 ? -1 : 1, f);
        if (e2) return e2;
        return snap(Math.atan(x.v) / Math.PI * PER[unit]);
      }
      case 'sinh': one(); if (Math.abs(x.v) > 230.2585092) throw new Err(MATH); return snap(Math.sinh(x.v));
      case 'cosh': one(); if (Math.abs(x.v) > 230.2585092) throw new Err(MATH); return snap(Math.cosh(x.v));
      case 'tanh': one(); return snap(Math.tanh(x.v));
      case 'asinh': one(); return snap(Math.asinh(x.v));
      case 'acosh': one(); if (x.v < 1) throw new Err(MATH); return snap(Math.acosh(x.v));
      case 'atanh': one(); if (Math.abs(x.v) >= 1) throw new Err(MATH); return snap(Math.atanh(x.v));
      case 'log': {
        if (a.length === 1) { if (x.v <= 0) throw new Err(MATH); return snap(Math.log10(x.v)); }
        two();
        var b = a[0], y = a[1];
        if (b.v <= 0 || b.v === 1 || y.v <= 0) throw new Err(MATH);
        return snap(Math.log(y.v) / Math.log(b.v));
      }
      case 'ln': one(); if (x.v <= 0) throw new Err(MATH); return snap(Math.log(x.v));
      case 'exp': one(); if (x.v > 230.2585092) throw new Err(MATH); return x.v === 0 ? vint(1) : V(Math.exp(x.v));
      case 'abs': one(); return x.v < 0 ? neg(x) : x;
      case 'sqrtl': one(); return sqrtv(x);
      case 'cbrtl': one(); return cbrtv(x);
      case 'tenl': one(); return pow(vint(10), x);
      case 'expl': one(); return this.fn('exp', a);
      case 'absl': one(); return this.fn('abs', a);
      case 'pol': {
        two();
        var px = a[0].v, py = a[1].v;
        if (px === 0 && py === 0) throw new Err(MATH);
        var r = sqrtv(add(mul(a[0], a[0]), mul(a[1], a[1]))), th;
        th = this.fn('atan', [div(a[1], a[0].v === 0 ? vint(1) : a[0])]);
        if (px === 0) th = fromDeg(py > 0 ? 90 : -90, unit);
        else if (px < 0) th = py >= 0 ? add(th, fromDeg(180, unit)) : sub(th, fromDeg(180, unit));
        this.mem.X = r; this.mem.Y = th;
        return { v: r.v, x: r.x, pair: ['r=', 'θ=', r, th] };
      }
      case 'rec': {
        two();
        var rx = mul(a[0], this.fn('cos', [a[1]])), sy = mul(a[0], this.fn('sin', [a[1]]));
        this.mem.X = rx; this.mem.Y = sy;
        return { v: rx.v, x: rx.x, pair: ['X=', 'Y=', rx, sy] };
      }
      case 'gcd': case 'lcm': {
        two();
        if (!isIntV(a[0]) || !isIntV(a[1])) throw new Err(MATH);
        var g = gcd(Math.round(a[0].v), Math.round(a[1].v));
        return f === 'gcd' ? vint(g) : vint(Math.abs(Math.round(a[0].v) * Math.round(a[1].v)) / g);
      }
      case 'normP': one(); return snap(phiCdf(x.v));
      case 'normQ': one(); return snap(Math.abs(phiCdf(x.v) - 0.5));
      case 'normR': one(); return snap(1 - phiCdf(x.v));
      case 'int': one(); return VQ([Math.trunc(x.v), 1]);
      case 'intg': one(); return VQ([Math.floor(x.v + 1e-12 * Math.abs(x.v)), 1]);
      case 'ranint': {
        two();
        if (!isIntV(a[0]) || !isIntV(a[1]) || a[0].v > a[1].v) throw new Err(MATH);
        var lo = Math.round(a[0].v), hi = Math.round(a[1].v);
        return vint(lo + Math.floor(this.random() * (hi - lo + 1)));
      }
      case 'rnd': {
        one();
        var st = this.set, rv;
        if (st.fix !== null) rv = Number(x.v.toFixed(st.fix));
        else rv = Number(x.v.toPrecision(st.sci !== null ? st.sci : 10));
        return snap(rv);
      }
    }
    throw new Err(SYNTAX);
  };
  C.divR = function (a, b) {
    realOnly(a); realOnly(b);
    if (isIntV(a) && isIntV(b) && a.v >= 0 && b.v > 0 && a.v < 1e10 && b.v < 1e10) {
      var Q = Math.floor(a.v / b.v), R = a.v - Q * b.v;
      return { v: Q, x: exQ([Q, 1]), dms: false, pair: ['Q=', 'R=', vint(Q), vint(R)] };
    }
    return div(a, b);
  };
  C.evalRow = function (row) {
    if (!row.length) throw new Err(SYNTAX);
    return new P(this, row).all();
  };

  /* ---------- tree navigation ---------- */
  C.rowAt = function (path) {
    var row = this.root;
    for (var k = 0; k < path.length; k++) row = row[path[k][0]].s[path[k][1]];
    return row;
  };
  C.row = function () { return this.rowAt(this.path); };
  C.insert = function (item) {
    var row = this.row();
    if (this.count() >= 99) return false;
    if (this.set.io === 'line' && !this.ins && this.i < row.length) row[this.i] = item;
    else row.splice(this.i, 0, item);
    if (item.k === 'tpl' && item.s.length) { this.path = this.path.concat([[this.i, 0]]); this.i = 0; }
    else this.i++;
    return true;
  };
  C.count = function () {
    var n = 0;
    (function walk(row) { row.forEach(function (it) { n++; if (it.k === 'tpl') it.s.forEach(walk); }); })(this.root);
    return n;
  };
  /* ► and ◄ through the tree */
  C.right = function () {
    var row = this.row();
    if (this.i < row.length) {
      var it = row[this.i];
      if (it.k === 'tpl' && it.s.length) { this.path = this.path.concat([[this.i, 0]]); this.i = 0; }
      else this.i++;
      return;
    }
    if (!this.path.length) { this.i = 0; return; }
    var last = this.path[this.path.length - 1], parent = this.rowAt(this.path.slice(0, -1)), node = parent[last[0]];
    if (last[1] + 1 < node.s.length) { this.path = this.path.slice(0, -1).concat([[last[0], last[1] + 1]]); this.i = 0; }
    else { this.path = this.path.slice(0, -1); this.i = last[0] + 1; }
  };
  C.left = function () {
    var row = this.row();
    if (this.i > 0) {
      var it = row[this.i - 1];
      if (it.k === 'tpl' && it.s.length) { var sl = it.s.length - 1; this.path = this.path.concat([[this.i - 1, sl]]); this.i = it.s[sl].length; }
      else this.i--;
      return;
    }
    if (!this.path.length) { this.i = row.length; return; }
    var last = this.path[this.path.length - 1];
    if (last[1] > 0) { this.path = this.path.slice(0, -1).concat([[last[0], last[1] - 1]]); this.i = this.row().length; }
    else { this.path = this.path.slice(0, -1); this.i = last[0]; }
  };
  /* ▲ ▼ between the numerator and denominator of a fraction (and the slots of a mixed fraction) */
  C.vert = function (dir) {
    for (var k = this.path.length - 1; k >= 0; k--) {
      var p = this.path[k], node = this.rowAt(this.path.slice(0, k))[p[0]];
      var down = node.a === 'frac' ? { 0: 1 } : node.a === 'mixed' ? { 1: 2 } : node.a === 'logab' ? { 0: 1 } : null;
      if (!down) continue;
      var to = null;
      if (dir > 0 && down[p[1]] !== undefined) to = down[p[1]];
      if (dir < 0) Object.keys(down).forEach(function (f) { if (down[f] === p[1]) to = +f; });
      if (to === null) continue;
      this.path = this.path.slice(0, k).concat([[p[0], to]]);
      this.i = Math.min(this.i, this.row().length);
      return true;
    }
    return false;
  };
  C.del = function () {
    var row = this.row();
    if (this.set.io === 'line' && !this.ins && this.i < row.length) { row.splice(this.i, 1); return; }
    if (this.i > 0) {
      var it = row[this.i - 1];
      if (it.k === 'tpl') {
        /* the template goes, its contents stay */
        var inner = [];
        it.s.forEach(function (s) { inner = inner.concat(s); });
        row.splice.apply(row, [this.i - 1, 1].concat(inner));
        this.i = this.i - 1 + inner.length;
      } else { row.splice(this.i - 1, 1); this.i--; }
      return;
    }
    if (this.path.length) {
      var last = this.path[this.path.length - 1], parent = this.rowAt(this.path.slice(0, -1)), node = parent[last[0]];
      if (last[1] === 0) {
        var inner2 = [];
        node.s.forEach(function (s) { inner2 = inner2.concat(s); });
        parent.splice.apply(parent, [last[0], 1].concat(inner2));
        this.path = this.path.slice(0, -1);
        this.i = last[0];
      }
    }
  };

  /* ---------- results ---------- */
  C.done = function () { return this.res !== null && !this.editing; };
  /* a statement: an expression, or (in CALC) a variable = an expression */
  C.evalStmt = function (row) {
    if (this.mode === 'BASE-N') return this.baseEval(row);
    if (this.mode === 'VERIF') return this.verify(row);
    var lr = splitTop(row, 'EQ');
    if (lr.length === 1) return this.evalRow(row);
    if (lr.length !== 2 || !this.ask || lr[0].length !== 1 || lr[0][0].a !== 'var') throw new Err(SYNTAX);
    var v = this.evalRow(lr[1]);
    this.mem[lr[0][0].v] = keep(v);
    return v;
  };
  C.execute = function (approx, pos) {
    var row = this.root;
    if (!row.length) { if (this.hist.length) { this.root = JSON.parse(JSON.stringify(this.hist[this.hist.length - 1].row)); row = this.root; } else return; }
    var sto = this.pendingSto, stmts = splitTop(row, ':');
    pos = pos || 0;
    this.pendingSto = null;
    var stmt = stmts[pos], last = stmt[stmt.length - 1], cform = null;
    if (last && last.k === 'ch' && (last.a === 'torq' || last.a === 'toab')) { cform = last.a === 'torq' ? 'r∠θ' : 'a+bi'; stmt = stmt.slice(0, -1); }
    try {
      var v = this.evalStmt(stmt);
      if (v.mat) {
        this.mats.Ans = v.mat;
        this.matView = { r: 0, c: 0 };
        this.res = { v: v, shown: 'dec', eng: null, more: 0, mat: true };
        this.res.first = 'dec';
        this.editing = false; this.view = null; this.path = []; this.i = row.length;
        return;
      }
      if (sto) this.mem[sto] = keep(v);
      this.preV = this.ansV;
      this.ansV = keep(v);
      this.res = { v: v, approx: !!approx, shown: approx || !v.x ? 'dec' : 'exact', dms: v.dms, eng: null, sto: sto, pair: v.pair || null, factors: null, more: pos + 1 < stmts.length ? pos + 1 : 0, cform: cform };
      if (this.set.io === 'line') {
        /* linear display: a fraction answer only when the entry has a fraction and no decimal point */
        var hasFrac = false, hasDot = false;
        (function walk(rw) { rw.forEach(function (it) { if (it.k === 'tpl') { if (it.a === 'frac' || it.a === 'mixed') hasFrac = true; it.s.forEach(walk); } else if (it.a === '⌟') hasFrac = true; else if (it.a === '.') hasDot = true; }); })(row);
        var lp = v.x && exactParts(v.x, true);
        if (!(hasFrac && !hasDot && lp && lp.kind === 'q')) this.res.shown = 'dec';
      }
      this.res.first = this.res.shown;
      if (!this.res.more) {
        this.hist.push({ row: JSON.parse(JSON.stringify(row)), res: this.res });
        if (this.hist.length > 20) this.hist.shift();
      }
      this.editing = false;
      this.view = null;
      this.path = []; this.i = row.length;
    } catch (e) {
      if (!(e instanceof Err)) throw e;
      this.err = e.name;
    }
  };
  C.startNew = function (keepAns) {
    var matAns = keepAns && this.res && this.res.v && this.res.v.mat;
    this.root = keepAns ? [matAns ? matTok('Ans', this.res.v.vec) : ch('Ans')] : [];
    this.path = []; this.i = this.root.length;
    this.res = null; this.editing = true; this.view = null;
  };
  /* a key that types something: after a result it starts a new entry (an operator first puts Ans in front) */
  var OPFIRST = { band: 1, bor: 1, bxor: 1, bxnor: 1, '+': 1, '−': 1, '×': 1, '÷': 1, x2: 1, x3: 1, xinv: 1, fact: 1, pct: 1, nPr: 1, nCr: 1, '÷R': 1, powl: 1, rootl: 1, dmsm: 1, conv: 1 };
  C.type = function (item) {
    if (this.done() || this.prompt) {
      var opf = (item.k === 'ch' && OPFIRST[item.a]) || (item.k === 'tpl' && (item.a === 'pow' || item.a === 'sq'));
      this.prompt = null;
      this.startNew(opf);
    }
    this.editing = true;
    this.insert(item);
  };
  C.storeTo = function (L) {
    /* STO: the entry (or the result on screen) is worked out and kept in the variable */
    if (this.done()) { this.mem[L] = this.ansV; this.res.sto = L; return; }
    if (!this.root.length) { this.mem[L] = this.ansV; this.res = { v: this.ansV, shown: this.ansV.x ? 'exact' : 'dec', sto: L, eng: null }; return; }
    this.pendingSto = L;
    this.execute(false);
  };
  C.memAdd = function (sign) {
    if (!this.done()) { this.execute(false); if (this.err || !this.res) return; }
    var a = this.ansV;
    this.mem.M = sign > 0 ? add(this.mem.M, a) : sub(this.mem.M, a);
    this.res.mplus = sign;
  };
  /* S⇔D steps through the forms a result has: from a fraction to the recurring decimal (Rdec on) to the decimal,
     or from a decimal to the fraction to the recurring decimal. Roots and π forms switch with the decimal. */
  C.toggleSD = function () {
    var r = this.res;
    if (!r || r.pair || r.factors || r.solve) return;
    if (r.dms) { r.dms = false; r.shown = 'dec'; return; }
    if (r.v.iv) { r.shown = r.shown === 'exact' ? 'dec' : 'exact'; return; }
    if (!r.v.x) {
      /* a decimal with a short fraction form */
      for (var d = 2; d <= 10000; d++) {
        var n = Math.round(r.v.v * d);
        if (Math.abs(n / d - r.v.v) < 1e-13 * Math.max(1, Math.abs(r.v.v))) { r.v = VQ(q(n, d)); break; }
      }
      if (!r.v.x) return;
    }
    var st = this.set, x = r.v.x, ep = exactParts(x, st.frac === 'dc');
    var exactOk = !!ep && (st.io === 'math' || exactParts(x, true).kind === 'q');
    var recOk = !!(st.rdec && recurParts(exRational(x)));
    var order = (r.first === 'dec' ? ['dec', 'exact', 'rec'] : ['exact', 'rec', 'dec']).filter(function (f) {
      return f === 'dec' || (f === 'exact' && exactOk) || (f === 'rec' && recOk);
    });
    var at = order.indexOf(r.shown);
    r.shown = order[(at + 1) % order.length];
    r.eng = null;
  };
  C.factor = function () {
    var r = this.res;
    if (!r) return;
    if (r.factors) { r.factors = null; return; }
    var v = r.v.v;
    if (!isIntV(r.v) || v < 1 || v >= 1e10 || r.pair) { this.err = MATH; return; }
    var n = Math.round(v), out = [];
    for (var p = 2; p <= 999 && p * p <= n; p++) {
      var k = 0;
      while (n % p === 0) { n /= p; k++; }
      if (k) out.push([p, k]);
    }
    if (n > 1) out.push(n <= 999 ? [n, 1] : ['(' + n + ')', 1]);
    if (!out.length) out.push([1, 1]);
    r.factors = out;
  };

  /* ---------- STAT mode ----------
     Data rows hold X, Y and FREQ. The FREQ column shows when the STAT setup item is ON. */
  C.statCols = function () {
    var c = ['X'];
    if (this.stat.type !== '1-VAR') c.push('Y');
    if (this.set.statFreq) c.push('FREQ');
    return c;
  };
  C.statMax = function () {
    var c = this.statCols().length;
    return c === 1 ? 40 : c === 3 ? 26 : this.set.statFreq ? 20 : 40;
  };
  C.setStatType = function (k) {
    var type = STYPES[k - 1], old = this.stat;
    if (!old || (old.type === '1-VAR') !== (type === '1-VAR')) this.stat = { type: type, rows: [] };
    else old.type = type;
    this.editor = { r: 0, c: 0, top: 0 };
    this.root = []; this.path = []; this.i = 0; this.res = null; this.editing = true;
  };
  /* the data as numbers: [x, y, freq] */
  C.statData = function () {
    var self = this;
    if (!this.stat || !this.stat.rows.length) throw new Err(MATH);
    return this.stat.rows.map(function (r) { return [r.X.v, r.Y ? r.Y.v : 0, self.set.statFreq ? r.FREQ.v : 1]; });
  };
  C.sums = function (tx, ty) {
    var S = { n: 0, x: 0, y: 0, xx: 0, yy: 0, xy: 0, x3: 0, x2y: 0, x4: 0 };
    this.statData().forEach(function (d) {
      var x = tx ? tx(d[0]) : d[0], y = ty ? ty(d[1]) : d[1], f = d[2];
      if (f < 0) throw new Err(MATH);
      S.n += f; S.x += f * x; S.y += f * y; S.xx += f * x * x; S.yy += f * y * y; S.xy += f * x * y;
      S.x3 += f * x * x * x; S.x2y += f * x * x * y; S.x4 += f * x * x * x * x;
    });
    return S;
  };
  function lnPos(v) { if (v <= 0) throw new Err(MATH); return Math.log(v); }
  /* regression coefficients for the current type: {A, B, C, r} */
  C.regression = function () {
    var t = this.stat.type, tx = null, ty = null;
    if (t === '1-VAR') throw new Err(MATH);
    if (t === '_+CX²') {
      var Q = this.sums(), M = [[Q.n, Q.x, Q.xx, Q.y], [Q.x, Q.xx, Q.x3, Q.xy], [Q.xx, Q.x3, Q.x4, Q.x2y]], i, j, k;
      for (i = 0; i < 3; i++) {
        var piv = i;
        for (j = i + 1; j < 3; j++) if (Math.abs(M[j][i]) > Math.abs(M[piv][i])) piv = j;
        var tmp = M[i]; M[i] = M[piv]; M[piv] = tmp;
        if (Math.abs(M[i][i]) < 1e-300) throw new Err(MATH);
        for (j = 0; j < 3; j++) if (j !== i) { var fct = M[j][i] / M[i][i]; for (k = i; k < 4; k++) M[j][k] -= fct * M[i][k]; }
      }
      return { A: M[0][3] / M[0][0], B: M[1][3] / M[1][1], C: M[2][3] / M[2][2] };
    }
    if (t === 'ln X' || t === 'A•X^B') tx = lnPos;
    if (t === '1/X') tx = function (x) { if (x === 0) throw new Err(MATH); return 1 / x; };
    if (t === 'e^X' || t === 'A•B^X' || t === 'A•X^B') ty = lnPos;
    var S = this.sums(tx, ty), dx = S.n * S.xx - S.x * S.x, dy = S.n * S.yy - S.y * S.y;
    if (dx === 0) throw new Err(MATH);
    var b = (S.n * S.xy - S.x * S.y) / dx, a = (S.y - b * S.x) / S.n, r = dy === 0 ? NaN : (S.n * S.xy - S.x * S.y) / Math.sqrt(dx * dy);
    if (t === 'e^X' || t === 'A•X^B') return { A: Math.exp(a), B: b, r: r };
    if (t === 'A•B^X') return { A: Math.exp(a), B: Math.exp(b), r: r };
    return { A: a, B: b, r: r };
  };
  function median(vals) { var n = vals.length; if (!n) throw new Err(MATH); return n % 2 ? vals[(n - 1) / 2] : (vals[n / 2 - 1] + vals[n / 2]) / 2; }
  C.statVar = function (f) {
    if (this.mode !== 'STAT') throw new Err(SYNTAX);
    var paired = this.stat.type !== '1-VAR', S;
    function sd(n, s, ss, d) { var v = (ss - s * s / n) / (n - d); if (n - d <= 0) throw new Err(MATH); return Math.sqrt(Math.max(0, v)); }
    switch (f) {
      case 'Sxx': case 'Sx': case 'Syy': case 'Sy': case 'Sxy': case 'Sx3': case 'Sx2y': case 'Sx4': case 'n': S = this.sums();
    }
    switch (f) {
      case 'Sxx': return snap(S.xx);
      case 'Sx': return snap(S.x);
      case 'Syy': return snap(S.yy);
      case 'Sy': return snap(S.y);
      case 'Sxy': return snap(S.xy);
      case 'Sx3': return snap(S.x3);
      case 'Sx2y': return snap(S.x2y);
      case 'Sx4': return snap(S.x4);
      case 'n': return snap(S.n);
    }
    S = this.sums();
    if (S.n === 0) throw new Err(MATH);
    switch (f) {
      case 'mx': return snap(S.x / S.n);
      case 'my': return snap(S.y / S.n);
      case 'ox': return snap(sd(S.n, S.x, S.xx, 0));
      case 'sx': return snap(sd(S.n, S.x, S.xx, 1));
      case 'oy': return snap(sd(S.n, S.y, S.yy, 0));
      case 'sy': return snap(sd(S.n, S.y, S.yy, 1));
    }
    var d = this.statData();
    var xs = d.map(function (e) { return e[0]; }), ys = d.map(function (e) { return e[1]; });
    switch (f) {
      case 'minX': return snap(Math.min.apply(null, xs));
      case 'maxX': return snap(Math.max.apply(null, xs));
      case 'minY': return snap(Math.min.apply(null, ys));
      case 'maxY': return snap(Math.max.apply(null, ys));
    }
    if (f === 'Q1' || f === 'med' || f === 'Q3') {
      /* every value counted by its frequency, then the median of the whole list and of its lower and upper halves */
      var list = [];
      d.forEach(function (e) { if (e[2] !== Math.round(e[2]) || e[2] < 0 || e[2] > 1e4) throw new Err(MATH); for (var k = 0; k < e[2]; k++) list.push(e[0]); });
      list.sort(function (a, b) { return a - b; });
      var n = list.length, h = Math.floor(n / 2);
      if (f === 'med') return snap(median(list));
      if (n === 1) return snap(list[0]);
      return snap(median(f === 'Q1' ? list.slice(0, h) : list.slice(n - h)));
    }
    var R = this.regression();
    if (f === 'A') return snap(R.A);
    if (f === 'B') return snap(R.B);
    if (f === 'C') { if (R.C === undefined) throw new Err(SYNTAX); return snap(R.C); }
    if (f === 'r') { if (!isFinite(R.r)) throw new Err(MATH); return snap(R.r); }
    throw new Err(SYNTAX);
  };
  /* x̂, x̂1, x̂2 and ŷ after a value, and ▶t (the normalized variate) */
  C.estimate = function (f, v) {
    if (this.mode !== 'STAT') throw new Err(SYNTAX);
    var x = v.v;
    if (f === 'tnorm') {
      var S = this.sums();
      var sdv = Math.sqrt(Math.max(0, (S.xx - S.x * S.x / S.n) / S.n));
      if (!sdv) throw new Err(MATH);
      return snap((x - S.x / S.n) / sdv);
    }
    var R = this.regression(), t = this.stat.type, A = R.A, B = R.B, y;
    if (f === 'yhat') {
      switch (t) {
        case 'A+BX': y = A + B * x; break;
        case '_+CX²': y = A + B * x + R.C * x * x; break;
        case 'ln X': y = A + B * lnPos(x); break;
        case 'e^X': y = A * Math.exp(B * x); break;
        case 'A•B^X': y = A * Math.pow(B, x); break;
        case 'A•X^B': y = A * Math.pow(x, B); break;
        case '1/X': if (x === 0) throw new Err(MATH); y = A + B / x; break;
      }
      return snap(y);
    }
    if (t === '_+CX²') {
      if (f === 'xhat') throw new Err(SYNTAX);
      var C2 = R.C, disc = B * B - 4 * C2 * (A - x);
      if (C2 === 0 || disc < 0) throw new Err(MATH);
      return snap((-B + (f === 'xhat1' ? 1 : -1) * Math.sqrt(disc)) / (2 * C2));
    }
    if (f !== 'xhat') throw new Err(SYNTAX);
    if (B === 0) throw new Err(MATH);
    switch (t) {
      case 'A+BX': y = (x - A) / B; break;
      case 'ln X': y = Math.exp((x - A) / B); break;
      case 'e^X': y = lnPos(x / A) / B; break;
      case 'A•B^X': y = lnPos(x / A) / lnPos(B); break;
      case 'A•X^B': if (x / A < 0) throw new Err(MATH); y = Math.pow(x / A, 1 / B); break;
      case '1/X': if (x === A) throw new Err(MATH); y = B / (x - A); break;
    }
    return snap(y);
  };
  /* the Stat Editor: = puts the value in the cell and moves down, ▲ ▼ ◄ ► move, DEL deletes a row, AC leaves */
  C.editorKey = function (id, sh, al) {
    var e = this.editor, plain = !sh && !al, rows = this.stat.rows, cols = this.statCols();
    if (sh && id === 'd1') { this.openMenu('statmenu', 'editor'); return true; }
    if (!plain) {
      if ((sh && (id === 'mplus' || id === 'rcl')) || (al && id === 'integ')) return true;
      return false;
    }
    if (id === 'mplus') return true;
    if (id === 'ac') { this.editor = null; this.startNew(false); this.res = null; return true; }
    if (id === 'eq') {
      if (!this.root.length) return true;
      var v;
      try { v = this.evalRow(this.root); } catch (x) { if (!(x instanceof Err)) throw x; this.err = x.name; return true; }
      if (v.iv) { this.err = MATH; return true; }
      if (e.r >= rows.length) {
        if (rows.length >= this.statMax()) return true;
        rows.push({ X: vint(0), Y: vint(0), FREQ: vint(1) });
        e.r = rows.length - 1;
      }
      rows[e.r][cols[e.c]] = V(v.v, v.x);
      this.root = []; this.path = []; this.i = 0;
      e.r++;
      if (e.r >= this.statMax()) e.r = this.statMax() - 1;
      this.editorScroll();
      return true;
    }
    if (this.root.length && (id === 'lt' || id === 'rt' || id === 'del')) return false;
    if (id === 'dn') { e.r = e.r < rows.length ? e.r + 1 : 0; if (e.r >= this.statMax()) e.r = 0; this.editorScroll(); return true; }
    if (id === 'up') { if (e.r > 0) e.r--; this.editorScroll(); return true; }
    if (id === 'lt') { if (e.c > 0) e.c--; return true; }
    if (id === 'rt') { if (e.c < cols.length - 1) e.c++; return true; }
    if (id === 'del') { if (e.r < rows.length) rows.splice(e.r, 1); this.editorScroll(); return true; }
    if (id === 'mode') return false;
    return false;
  };
  C.editorScroll = function () {
    var e = this.editor;
    if (e.r < e.top) e.top = e.r;
    if (e.r > e.top + 2) e.top = e.r - 2;
  };
  function cellText(v) { var t = trim(Number(v.v.toPrecision(6)).toString()); return t.length > 6 ? v.v.toExponential(1).replace('e+', 'e') : t; }
  C.editorDisplay = function (ind) {
    var e = this.editor, rows = this.stat.rows, cols = this.statCols(), h = '<div class="n99-ed n99-ed' + cols.length + '"><span class="n99-edn"></span>';
    cols.forEach(function (c) { h += '<span class="n99-edh">' + c + '</span>'; });
    for (var k = e.top; k < e.top + 3; k++) {
      h += '<span class="n99-edn">' + (k + 1) + '</span>';
      cols.forEach(function (c, ci) {
        var on = k === e.r && ci === e.c, val = rows[k] ? cellText(rows[k][c]) : '';
        h += '<span class="n99-edc' + (on ? ' is-cur' : '') + '">' + esc(val) + '</span>';
      });
    }
    h += '</div>';
    var cur = rows[e.r] ? rows[e.r][cols[e.c]] : null, out;
    if (this.root.length) out = this.lineHtml();
    else out = cur ? this.result({ v: cur, shown: 'dec' }).html : '';
    var cr = cur ? this.result({ v: cur, shown: 'dec' }) : { main: '', exp: '' };
    return { main: cr.main, exp: cr.exp, ind: ind, top: 'editor', inHtml: h, outHtml: out, editor: { r: e.r, c: cols[e.c], rows: rows.length } };
  };
  var STATSUB = {
    sum1: [['1:Σx²', 'Sxx'], ['2:Σx', 'Sx']],
    sum2: [['1:Σx²', 'Sxx'], ['2:Σx', 'Sx'], ['3:Σy²', 'Syy'], ['4:Σy', 'Sy'], ['5:Σxy', 'Sxy'], ['6:Σx³', 'Sx3'], ['7:Σx²y', 'Sx2y'], ['8:Σx⁴', 'Sx4']],
    var1: [['1:n', 'n'], ['2:x̄', 'mx'], ['3:σx', 'ox'], ['4:sx', 'sx']],
    var2: [['1:n', 'n'], ['2:x̄', 'mx'], ['3:σx', 'ox'], ['4:sx', 'sx'], ['5:ȳ', 'my'], ['6:σy', 'oy'], ['7:sy', 'sy']],
    reg: [['1:A', 'A'], ['2:B', 'B'], ['3:r', 'r'], ['4:x̂', 'xhat'], ['5:ŷ', 'yhat']],
    regq: [['1:A', 'A'], ['2:B', 'B'], ['3:C', 'C'], ['4:x̂1', 'xhat1'], ['5:x̂2', 'xhat2'], ['6:ŷ', 'yhat']],
    mm1: [['1:minX', 'minX'], ['2:maxX', 'maxX'], ['3:Q1', 'Q1'], ['4:med', 'med'], ['5:Q3', 'Q3']],
    mm2: [['1:minX', 'minX'], ['2:maxX', 'maxX'], ['3:minY', 'minY'], ['4:maxY', 'maxY']],
    distr: [['1:P(', 'normP'], ['2:Q(', 'normQ'], ['3:R(', 'normR'], ['4:▶t', 'tnorm']]
  };
  var ESTS = { xhat: 1, xhat1: 1, xhat2: 1, yhat: 1, tnorm: 1 };
  C.statPick = function (list, k) {
    var it = STATSUB[list][k - 1];
    if (!it) return;
    var label = it[0].slice(2), f = it[1];
    if (ESTS[f]) this.type({ k: 'ch', a: 'est', f: f, t: label });
    else if (/^norm/.test(f)) this.type(fnItem(f));
    else this.type({ k: 'ch', a: 'sv', f: f, t: label });
  };

  /* ---------- BASE-N mode ----------
     Whole numbers only: decimal, hexadecimal, binary or octal. Binary uses 16 bits, the others 32, negative
     values as two's complement. A fractional part of a result is cut off. */
  var BASES = { Dec: 10, Hex: 16, Bin: 2, Oct: 8 }, BPRE = { d: 'Dec', h: 'Hex', b: 'Bin', o: 'Oct' };
  function bitsOf(base) { return base === 'Bin' ? 16 : 32; }
  function wrapTo(x, base) {
    if (base === 'Bin') return ((x & 0xFFFF) ^ 0x8000) - 0x8000;
    return x | 0;
  }
  function inRange(x, base) {
    var b = bitsOf(base), lo = -Math.pow(2, b - 1), hi = Math.pow(2, b - 1) - 1;
    if (x < lo || x > hi || !isFinite(x)) throw new Err(MATH);
    return x;
  }
  function baseText(n, base) {
    if (base === 'Dec') return String(n);
    if (base === 'Bin') return ((n & 0xFFFF) >>> 0).toString(2).padStart(16, '0');
    if (base === 'Oct') return (n >>> 0).toString(8).padStart(11, '0');
    return (n >>> 0).toString(16).toUpperCase().padStart(8, '0');
  }
  function BP(calc, row) { this.c = calc; this.t = row; this.i = 0; }
  BP.prototype.at = function (a) { var t = this.t[this.i]; return !!t && t.k === 'ch' && t.a === a; };
  BP.prototype.all = function () { var v = this.orx(); if (this.i < this.t.length) throw new Err(SYNTAX); return v; };
  BP.prototype.orx = function () {
    var v = this.andx(), base = this.c.base;
    while (this.at('bor') || this.at('bxor') || this.at('bxnor')) {
      var op = this.t[this.i++].a, r = this.andx();
      v = wrapTo(op === 'bor' ? (v | r) : op === 'bxor' ? (v ^ r) : ~(v ^ r), base);
    }
    return v;
  };
  BP.prototype.andx = function () {
    var v = this.sum();
    while (this.at('band')) { this.i++; v = wrapTo(v & this.sum(), this.c.base); }
    return v;
  };
  BP.prototype.sum = function () {
    var v = this.prod();
    while (this.at('+') || this.at('−')) { var op = this.t[this.i++].a, r = this.prod(); v = inRange(op === '+' ? v + r : v - r, this.c.base); }
    return v;
  };
  BP.prototype.prod = function () {
    var v = this.unary();
    while (this.at('×') || this.at('÷')) {
      var op = this.t[this.i++].a, r = this.unary();
      if (op === '×') v = inRange(v * r, this.c.base);
      else { if (r === 0) throw new Err(MATH); v = inRange(Math.trunc(v / r), this.c.base); }
    }
    return v;
  };
  BP.prototype.unary = function () {
    if (this.at('(−)')) { this.i++; return inRange(-this.unary(), this.c.base); }
    return this.atom();
  };
  BP.prototype.atom = function () {
    var t = this.t[this.i], c = this.c, base = c.base;
    if (!t || t.k !== 'ch') throw new Err(SYNTAX);
    if (t.a === 'bpre') { this.i++; base = BPRE[t.n]; t = this.t[this.i]; if (!t) throw new Err(SYNTAX); }
    if (/^[0-9]$/.test(t.a) || t.a === 'hx') {
      var s = '';
      while (this.t[this.i] && this.t[this.i].k === 'ch' && (/^[0-9]$/.test(this.t[this.i].a) || this.t[this.i].a === 'hx')) s += this.t[this.i++].t;
      var B = BASES[base];
      for (var k = 0; k < s.length; k++) if (parseInt(s[k], 16) >= B) throw new Err(SYNTAX);
      var val = parseInt(s, B);
      if (base === 'Dec') return inRange(val, 'Dec');
      var bits = bitsOf(base);
      if (val >= Math.pow(2, bits)) throw new Err(MATH);
      if (val >= Math.pow(2, bits - 1)) val -= Math.pow(2, bits);
      return val;
    }
    this.i++;
    switch (t.a) {
      case '(': { var v = this.orx(); if (this.at(')')) this.i++; else if (this.i < this.t.length) throw new Err(SYNTAX); return v; }
      case 'Ans': return inRange(Math.trunc(c.ansV.v), c.base);
      case 'var': return inRange(Math.trunc(c.mem[t.v].v), c.base);
      case 'fn':
        if (t.f === 'bnot' || t.f === 'bneg') {
          var a = this.orx();
          if (this.at(')')) this.i++; else if (this.i < this.t.length) throw new Err(SYNTAX);
          return t.f === 'bnot' ? wrapTo(~a, c.base) : inRange(-a, c.base);
        }
    }
    throw new Err(SYNTAX);
  };
  var BASEKEY = { sq: 'Dec', pow: 'Hex', log: 'Bin', ln: 'Oct' }, HEXKEY = { neg: 'A', dms: 'B', hyp: 'C', sin: 'D', cos: 'E', tan: 'F' };
  C.baseKey = function (id, sh, al) {
    if (sh && id === 'd3') { this.openMenu('basemenu'); return true; }
    if (sh || al) return false;
    if (BASEKEY[id]) { this.base = BASEKEY[id]; return true; }
    if (HEXKEY[id]) { this.type({ k: 'ch', a: 'hx', t: HEXKEY[id] }); return true; }
    if (id === 'dot' || id === 'ee' || id === 'frac' || id === 'sqrt' || id === 'inv' || id === 'logab' || id === 'eng' || id === 'sd') return true;
    return false;
  };
  C.baseEval = function (row) { return vint(new BP(this, row).all()); };

  /* ---------- DIST mode ----------
     Normal PD, Normal CD and Inverse Normal ask for their values in turn and show the answer. Binomial and
     Poisson take one x (Var) or a list of up to 25 (List), whose answers fill the Ans column. */
  var DTYPES = {
    npd: { name: 'Normal PD', vars: ['x', 's', 'm'], res: 'p=' },
    ncd: { name: 'Normal CD', vars: ['lo', 'hi', 's', 'm'], res: 'P=' },
    inv: { name: 'Inverse Normal', vars: ['area', 's', 'm'], res: 'xInv=' },
    bpd: { name: 'Binomial PD', vars: ['x', 'N', 'p'], res: 'p=', tag: 'Bpd', list: true },
    bcd: { name: 'Binomial CD', vars: ['x', 'N', 'p'], res: 'P=', tag: 'Bcd', list: true },
    ppd: { name: 'Poisson PD', vars: ['x', 'm'], res: 'p=', tag: 'Ppd', list: true },
    pcd: { name: 'Poisson CD', vars: ['x', 'm'], res: 'P=', tag: 'Pcd', list: true }
  };
  var DVNAME = { x: 'x', s: 'σ', m: 'μ', lo: 'Lower', hi: 'Upper', area: 'Area', N: 'N', p: 'p' };
  function lnFact(n) { var r = 0; for (var i = 2; i <= n; i++) r += Math.log(i); return r; }
  function wholeNum(v) { return Math.abs(v - Math.round(v)) < 1e-9 && v >= 0; }
  function invNorm(area) {
    if (area <= 0 || area >= 1) throw new Err(MATH);
    var lo = -40, hi = 40;
    for (var i = 0; i < 200; i++) { var mid = (lo + hi) / 2; if (phiCdf(mid) < area) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  }
  /* one answer for the type, x being a number; out-of-range values are a Math ERROR */
  function distValue(type, x, v) {
    var s = v.s.v, m = v.m.v, N = v.N.v, p = v.p.v, k, r;
    switch (type) {
      case 'npd': if (s <= 0) throw new Err(MATH); return Math.exp(-Math.pow((x - m) / s, 2) / 2) / (s * Math.sqrt(2 * Math.PI));
      case 'ncd': if (s <= 0) throw new Err(MATH); return phiCdf((v.hi.v - m) / s) - phiCdf((v.lo.v - m) / s);
      case 'inv': if (s <= 0) throw new Err(MATH); return m + s * invNorm(v.area.v);
      case 'bpd': case 'bcd':
        if (!wholeNum(N) || !wholeNum(x) || x > N || p < 0 || p > 1) throw new Err(MATH);
        N = Math.round(N); x = Math.round(x);
        function b(j) { if (p === 0) return j === 0 ? 1 : 0; if (p === 1) return j === N ? 1 : 0; return Math.exp(lnFact(N) - lnFact(j) - lnFact(N - j) + j * Math.log(p) + (N - j) * Math.log(1 - p)); }
        if (type === 'bpd') return b(x);
        for (r = 0, k = 0; k <= x; k++) r += b(k);
        return Math.min(1, r);
      default:
        if (!wholeNum(x) || m <= 0) throw new Err(MATH);
        x = Math.round(x);
        function q(j) { return Math.exp(-m + j * Math.log(m) - lnFact(j)); }
        if (type === 'ppd') return q(x);
        for (r = 0, k = 0; k <= x; k++) r += q(k);
        return Math.min(1, r);
    }
  }
  C.distType = function (dt) {
    var D = this.dist;
    D.type = dt; D.ans = null; D.list = []; D.r = 0; D.c = 0; D.top = 0;
    if (DTYPES[dt].list) { D.stage = 'menu'; this.openMenu('distlv'); return; }
    this.distStart(false);
  };
  C.distStart = function (useList) {
    var D = this.dist;
    D.useList = useList;
    D.ans = null;
    if (useList) { D.stage = 'list'; D.r = 0; D.c = 0; D.top = 0; }
    else this.distAsk(0);
    this.root = []; this.path = []; this.i = 0; this.res = null; this.editing = true;
  };
  C.distVars = function () { var t = DTYPES[this.dist.type]; return this.dist.useList ? t.vars.slice(1) : t.vars; };
  C.distAsk = function (k) { var D = this.dist; D.stage = 'ask'; D.k = k; this.root = []; this.path = []; this.i = 0; this.res = null; this.editing = true; };
  C.distRun = function () {
    var D = this.dist, t = DTYPES[D.type], vals = D.vals;
    if (D.useList) {
      if (!D.list.length) throw new Err(MATH);
      D.ans = D.list.map(function (x) { try { return V(distValue(D.type, x.v, vals)); } catch (e) { if (!(e instanceof Err)) throw e; return null; } });
      D.stage = 'listres'; D.r = 0; D.c = 0; D.top = 0;
      return;
    }
    var y = V(distValue(D.type, vals.x.v, vals));
    this.ansV = y;
    D.result = y; D.stage = 'result';
  };
  function distCell(v) {
    if (!v) return 'ERROR';
    var a = Math.abs(v.v);
    if (a !== 0 && a < 0.01) { var e = Math.floor(Math.log10(a)), mt = String(Math.trunc(v.v / Math.pow(10, e) * 100) / 100); return (mt + 'E' + e).length <= 6 ? mt + 'E' + e : String(Math.trunc(v.v / Math.pow(10, e) * 10) / 10) + 'E' + e; }
    return matCell(v);
  }
  C.distKey = function (id, sh, al) {
    var D = this.dist, plain = !sh && !al;
    if (!D.type || D.stage === 'menu') return false;
    if (id === 'mode' || id === 'on' || (sh && id === 'mode')) return false;
    if (sh && id === 'd1') { this.openMenu('distmenu'); return true; }
    if (D.stage === 'result') { if (plain && (id === 'eq' || id === 'ac')) this.distAsk(0); return true; }
    if (D.stage === 'listres') {
      if (!plain) return true;
      if (id === 'eq') { this.distAsk(0); return true; }
      if (id === 'ac') { D.stage = 'list'; D.ans = null; D.r = 0; D.c = 0; D.top = 0; return true; }
      if (id === 'dn') { if (D.r < D.list.length - 1) D.r++; if (D.r > D.top + 2) D.top = D.r - 2; return true; }
      if (id === 'up') { if (D.r > 0) D.r--; if (D.r < D.top) D.top = D.r; return true; }
      if (id === 'lt') { D.c = 0; return true; }
      if (id === 'rt') { D.c = 1; return true; }
      return true;
    }
    if ((plain && id === 'mplus') || (sh && (id === 'mplus' || id === 'rcl')) || (al && id === 'integ')) return true;
    if (!plain) return false;
    var typed = this.root.length > 0, v;
    if (id === 'eq' && typed) {
      try { checkInner(this.root, true); v = this.evalRow(this.root); } catch (x) { if (!(x instanceof Err)) throw x; this.err = x.name; return true; }
      if (v.iv) { this.err = MATH; return true; }
      v = V(v.v, v.x);
    }
    if (D.stage === 'list') {
      if (id === 'eq') {
        if (typed) {
          if (D.r >= D.list.length) { if (D.list.length >= 25) return true; D.list.push(v); } else D.list[D.r] = v;
          if (D.r < 25) D.r++;
          if (D.r > D.top + 2) D.top = D.r - 2;
          this.root = []; this.path = []; this.i = 0;
          return true;
        }
        this.distAsk(0);
        return true;
      }
      if (typed && (id === 'lt' || id === 'rt' || id === 'del')) return false;
      if (id === 'dn') { if (D.r < D.list.length) D.r++; if (D.r > D.top + 2) D.top = D.r - 2; return true; }
      if (id === 'up') { if (D.r > 0) D.r--; if (D.r < D.top) D.top = D.r; return true; }
      if (id === 'del') { if (D.r < D.list.length) D.list.splice(D.r, 1); return true; }
      if (id === 'ac') { this.root = []; this.path = []; this.i = 0; return true; }
      if (id === 'lt' || id === 'rt') return true;
      return false;
    }
    /* a value prompt */
    if (id === 'eq') {
      var names = this.distVars();
      if (typed) D.vals[names[D.k]] = v;
      if (D.k < names.length - 1) { this.distAsk(D.k + 1); return true; }
      try { this.distRun(); } catch (x2) { if (!(x2 instanceof Err)) throw x2; this.err = x2.name; this.distAsk(0); }
      this.root = []; this.path = []; this.i = 0;
      return true;
    }
    if (id === 'ac' && !typed) { if (D.useList) { D.stage = 'list'; return true; } return true; }
    return false;
  };
  C.distDisplay = function (ind) {
    var D = this.dist, t = DTYPES[D.type], math = this.set.io === 'math', entry = this.root.length ? (math ? this.rowHtml(this.root, this.path, 0) : this.lineHtml()) : null;
    if (D.stage === 'ask') {
      var nm = this.distVars()[D.k], head = t.name + ':' + DVNAME[nm] + '?', cr = this.result({ v: D.vals[nm], shown: 'dec' });
      return { main: cr.main, exp: cr.exp, ind: ind, top: head, inHtml: '<span class="nk">' + esc(head) + '</span>', outHtml: entry || cr.html, prompt: true };
    }
    if (D.stage === 'result') {
      var rr = this.result({ v: D.result, shown: 'dec' });
      return { main: rr.main, exp: rr.exp, ind: ind, top: t.res, inHtml: esc(t.res), outHtml: rr.html, result: true };
    }
    var rows = D.list, h = '<div class="n99-dl"><div class="n99-ed n99-ed2"><span class="n99-edn"></span><span class="n99-edh">X</span><span class="n99-edh">Ans</span>';
    for (var k = D.top; k < D.top + 3; k++) {
      h += '<span class="n99-edn">' + (k + 1) + '</span>';
      h += '<span class="n99-edc' + (k === D.r && D.c === 0 ? ' is-cur' : '') + '">' + (rows[k] ? esc(matCell(rows[k])) : '') + '</span>';
      h += '<span class="n99-edc' + (k === D.r && D.c === 1 ? ' is-cur' : '') + '">' + (D.ans && k < rows.length ? esc(distCell(D.ans[k])) : '') + '</span>';
    }
    h += '</div><span class="n99-dtag">' + t.tag + '</span></div>';
    var cur = D.c === 1 && D.ans ? D.ans[D.r] : rows[D.r], out;
    if (entry) out = entry;
    else if (D.c === 1 && D.ans && !cur) out = 'ERROR';
    else out = cur ? this.result({ v: cur, shown: 'dec' }).html : '';
    var cv = cur ? this.result({ v: cur, shown: 'dec' }) : { main: '', exp: '' };
    return { main: cv.main, exp: cv.exp, ind: ind, top: t.tag, inHtml: h, outHtml: out, list: rows.map(function (x, i) { return matCell(x) + (D.ans ? ' ' + distCell(D.ans[i]) : ''); }).join(';') };
  };

  /* ---------- TABLE mode ----------
     f(X)= and, with the f(x),g(x) setup, g(X)= are typed, then Start? End? Step?, then the table.
     Up to 30 rows for f(x) and 20 for f(x),g(x). AC on the table returns to f(X)=. */
  var TBLSTAGE = { start: 'Start?', end: 'End?', step: 'Step?' };
  C.tblClear = function () { if (this.tbl) { this.tbl.f = []; this.tbl.g = []; this.tbl.stage = 'f'; this.tbl.cells = null; } };
  C.tblEnter = function (stage) {
    var t = this.tbl;
    t.stage = stage;
    this.root = stage === 'f' || stage === 'g' ? JSON.parse(JSON.stringify(t[stage])) : [];
    this.path = []; this.i = this.root.length; this.res = null; this.editing = true; this.view = null;
  };
  C.tblMake = function () {
    var t = this.tbl, two = this.set.table === 2 && t.g.length > 0, max = this.set.table === 2 ? 20 : 30;
    if (t.step.v <= 0 || t.end.v < t.start.v) throw new Err(MATH);
    var n = Math.floor((t.end.v - t.start.v) / t.step.v + 1e-9) + 1;
    if (n > max) throw new Err('Insufficient MEM');
    checkInner(t.f, true);
    if (two) checkInner(t.g, true);
    var cells = [], self = this;
    function at(row) { try { return self.evalRow(row); } catch (e) { if (!(e instanceof Err)) throw e; return null; } }
    for (var k = 0; k < n; k++) {
      var x = rAdd(t.start, rMul(vint(k), t.step));
      this.mem.X = x;
      var r = [x, at(t.f)];
      if (two) r.push(at(t.g));
      cells.push(r);
    }
    t.cells = cells; t.r = 0; t.c = 0; t.top = 0; t.stage = 'table';
    this.root = []; this.path = []; this.i = 0;
  };
  C.tblKey = function (id, sh, al) {
    var t = this.tbl, plain = !sh && !al;
    if (id === 'mode' || id === 'on' || (sh && id === 'mode')) return false;
    if (t.stage === 'f' || t.stage === 'g') {
      if (!(plain && id === 'eq')) return false;
      if (t.stage === 'f') {
        if (!this.root.length) return true;
        t.f = JSON.parse(JSON.stringify(this.root));
        this.tblEnter(this.set.table === 2 ? 'g' : 'start');
      } else {
        t.g = JSON.parse(JSON.stringify(this.root));
        this.tblEnter('start');
      }
      return true;
    }
    if (TBLSTAGE[t.stage]) {
      if (plain && id === 'ac') { this.tblEnter('f'); return true; }
      if (!(plain && id === 'eq')) return false;
      if (this.root.length) {
        var v;
        try { v = this.evalRow(this.root); } catch (x) { if (!(x instanceof Err)) throw x; this.err = x.name; return true; }
        if (v.iv) { this.err = MATH; return true; }
        t[t.stage] = V(v.v, v.x);
      }
      if (t.stage === 'start') { this.tblEnter('end'); return true; }
      if (t.stage === 'end') { this.tblEnter('step'); return true; }
      try { this.tblMake(); } catch (x2) { if (!(x2 instanceof Err)) throw x2; this.tblEnter('step'); this.err = x2.name; }
      return true;
    }
    /* the table: values to look at only */
    if (!plain) return true;
    var rows = t.cells.length, cols = t.cells[0].length;
    if (id === 'ac') { this.tblEnter('f'); return true; }
    if (id === 'dn') { if (t.r < rows - 1) t.r++; if (t.r > t.top + 2) t.top = t.r - 2; return true; }
    if (id === 'up') { if (t.r > 0) t.r--; if (t.r < t.top) t.top = t.r; return true; }
    if (id === 'lt') { if (t.c > 0) t.c--; return true; }
    if (id === 'rt') { if (t.c < cols - 1) t.c++; return true; }
    return true;
  };
  C.tblDisplay = function (ind) {
    var t = this.tbl, math = this.set.io === 'math';
    if (t.stage === 'f' || t.stage === 'g') {
      var pre = t.stage === 'f' ? 'f(X)=' : 'g(X)=';
      return { main: '', exp: '', ind: ind, top: pre + this.lineText(this.root), inHtml: '<span class="nk">' + pre + '</span>' + (math ? this.rowHtml(this.root, this.path, 0) : this.lineHtml()), outHtml: '', editing: true };
    }
    if (TBLSTAGE[t.stage]) {
      var head = TBLSTAGE[t.stage], cur = t[t.stage], cr = this.result({ v: cur, shown: 'dec' });
      return { main: cr.main, exp: cr.exp, ind: ind, top: head, inHtml: '<span class="nk">' + head + '</span>', outHtml: this.root.length ? (math ? this.rowHtml(this.root, this.path, 0) : this.lineHtml()) : cr.html, prompt: true };
    }
    var cols = t.cells[0].length, heads = ['X', 'F(X)', 'G(X)'].slice(0, cols);
    var h = '<div class="n99-ed n99-ed' + cols + '"><span class="n99-edn"></span>';
    heads.forEach(function (c) { h += '<span class="n99-edh">' + c + '</span>'; });
    for (var k = t.top; k < Math.min(t.top + 3, t.cells.length); k++) {
      h += '<span class="n99-edn">' + (k + 1) + '</span>';
      for (var c = 0; c < cols; c++) { var v = t.cells[k][c]; h += '<span class="n99-edc' + (k === t.r && c === t.c ? ' is-cur' : '') + '">' + esc(v ? matCell(v) : 'ERROR') + '</span>'; }
    }
    h += '</div>';
    var cv = t.cells[t.r][t.c], out = cv ? this.result({ v: cv, shown: 'dec' }) : { main: 'ERROR', exp: '', html: 'ERROR' };
    return { main: out.main, exp: out.exp, ind: ind, top: 'table', inHtml: h, outHtml: out.html, table: t.cells.map(function (r) { return r.map(function (v) { return v ? matCell(v) : 'ERROR'; }).join(' '); }).join(';'), cell: [t.r, t.c] };
  };

  /* ---------- MATRIX mode ----------
     Matrices of up to 3 rows by 3 columns held as rows of values. A result that is a matrix goes to MatAns. */
  var MATFN = { det: 1, trn: 1, ref: 1, rref: 1 };
  function mdims(a) { return [a.mat.length, a.mat[0].length]; }
  function mmap(a, f) { return { mat: a.mat.map(function (r) { return r.map(f); }), v: 0, vec: !!a.vec }; }
  function madd(a, b) {
    if (!a.mat && !b.mat) return add(a, b);
    if (!a.mat || !b.mat) throw new Err(SYNTAX);
    var da = mdims(a), db = mdims(b);
    if (da[0] !== db[0] || da[1] !== db[1]) throw new Err(DIM);
    return { mat: a.mat.map(function (r, i) { return r.map(function (x, j) { return rAdd(x, b.mat[i][j]); }); }), v: 0, vec: !!a.vec };
  }
  function mneg(a) { return a.mat ? mmap(a, rNeg) : neg(a); }
  function mmul(a, b) {
    if (!a.mat && !b.mat) return mul(a, b);
    if (!a.mat) return mmap(b, function (x) { return rMul(a, x); });
    if (!b.mat) return mmap(a, function (x) { return rMul(x, b); });
    if (a.vec || b.vec) return vcross(a, b);
    var da = mdims(a), db = mdims(b);
    if (da[1] !== db[0]) throw new Err(DIM);
    var out = [];
    for (var i = 0; i < da[0]; i++) {
      out.push([]);
      for (var j = 0; j < db[1]; j++) {
        var s = vint(0);
        for (var k = 0; k < da[1]; k++) s = rAdd(s, rMul(a.mat[i][k], b.mat[k][j]));
        out[i].push(s);
      }
    }
    return { mat: out, v: 0 };
  }
  /* VECTOR: a vector is one row; × of two vectors is the cross product, a 2-dimensional one taken with z = 0 */
  function v3(a) { var r = a.mat[0]; return r.length === 3 ? r : [r[0], r[1], vint(0)]; }
  function vcross(a, b) {
    if (!a.vec || !b.vec || a.mat[0].length !== b.mat[0].length) throw new Err(DIM);
    var p = v3(a), q = v3(b);
    function d(i, j) { return rAdd(rMul(p[i], q[j]), rNeg(rMul(p[j], q[i]))); }
    return { mat: [[d(1, 2), d(2, 0), d(0, 1)]], v: 0, vec: true };
  }
  function vdot(a, b) {
    if (!a.vec || !b.vec) throw new Err(SYNTAX);
    if (a.mat[0].length !== b.mat[0].length) throw new Err(DIM);
    var s = vint(0);
    a.mat[0].forEach(function (x, i) { s = rAdd(s, rMul(x, b.mat[0][i])); });
    return s;
  }
  function mdiv(a, b) {
    if (!a.mat && !b.mat) return div(a, b);
    if (b.mat) throw new Err(SYNTAX);
    return mmap(a, function (x) { return rDiv(x, b); });
  }
  function matDet(a) {
    var d = mdims(a), m = a.mat;
    if (d[0] !== d[1]) throw new Err(DIM);
    if (d[0] === 1) return m[0][0];
    if (d[0] === 2) return det2(m[0][0], m[0][1], m[1][0], m[1][1]);
    return det3(m);
  }
  function matInv(a) {
    var D = matDet(a), m = a.mat, n = m.length;
    if (vzero(D)) throw new Err(MATH);
    if (n === 1) return { mat: [[rDiv(vint(1), m[0][0])]], v: 0 };
    if (n === 2) return mmap({ mat: [[m[1][1], rNeg(m[0][1])], [rNeg(m[1][0]), m[0][0]]] }, function (x) { return rDiv(x, D); });
    var out = [];
    for (var i = 0; i < 3; i++) {
      out.push([]);
      for (var j = 0; j < 3; j++) {
        /* the cofactor of element (j, i), for the adjugate */
        var r = [0, 1, 2].filter(function (k) { return k !== j; }), c = [0, 1, 2].filter(function (k) { return k !== i; });
        var cf = det2(m[r[0]][c[0]], m[r[0]][c[1]], m[r[1]][c[0]], m[r[1]][c[1]]);
        out[i].push(rDiv((i + j) % 2 ? rNeg(cf) : cf, D));
      }
    }
    return { mat: out, v: 0 };
  }
  /* row echelon form by Gaussian elimination with partial pivoting, the pivots made 1; reduced also clears above */
  function matRef(a, reduced) {
    var m = a.mat.map(function (r) { return r.slice(); }), rows = m.length, cols = m[0].length, lead = 0;
    for (var c = 0; c < cols && lead < rows; c++) {
      var piv = lead;
      for (var i = lead + 1; i < rows; i++) if (Math.abs(m[i][c].v) > Math.abs(m[piv][c].v)) piv = i;
      if (vzero(m[piv][c]) || Math.abs(m[piv][c].v) < 1e-12) continue;
      var t = m[piv]; m[piv] = m[lead]; m[lead] = t;
      var p = m[lead][c];
      m[lead] = m[lead].map(function (x) { return rDiv(x, p); });
      for (var j = 0; j < rows; j++) {
        if (j === lead || (!reduced && j < lead)) continue;
        var f = m[j][c];
        if (vzero(f)) continue;
        m[j] = m[j].map(function (x, k) { var y = rAdd(x, rNeg(rMul(f, m[lead][k]))); return vzero(y) || Math.abs(y.v) < 1e-12 ? vint(0) : y; });
      }
      lead++;
    }
    return { mat: m, v: 0 };
  }
  function matFn(f, a) {
    if (a.length !== 1) throw new Err(SYNTAX);
    var x = a[0];
    if (!x.mat) throw new Err(SYNTAX);
    switch (f) {
      case 'det': return matDet(x);
      case 'trn': return { mat: x.mat[0].map(function (_, j) { return x.mat.map(function (r) { return r[j]; }); }), v: 0 };
      case 'ref': return matRef(x, false);
      case 'rref': return matRef(x, true);
      case 'abs': case 'absl':
        if (x.vec) { var ss = vint(0); x.mat[0].forEach(function (y) { ss = rAdd(ss, rMul(y, y)); }); return sqrtv(ss); }
        return mmap(x, function (y) { return y.v < 0 ? rNeg(y) : y; });
    }
    if (x.vec) throw new Err(SYNTAX);
    throw new Err(MATH);
  }
  /* the dimension menu, 1:3×3 to 9:1×1 */
  var MATDIMS = [[3, 3], [3, 2], [3, 1], [2, 3], [2, 2], [2, 1], [1, 3], [1, 2], [1, 1]];
  function matTok(n, vec) { return { k: 'ch', a: 'mat', n: n, t: (vec ? 'Vct' : 'Mat') + n }; }
  C.vecDim = function (n, k) { this.mats[n] = [[]]; for (var c = 0; c < (k === 1 ? 3 : 2); c++) this.mats[n][0].push(vint(0)); this.matEdit(n); };
  C.matDim = function (n, k) {
    var d = MATDIMS[k - 1], g = [];
    for (var r = 0; r < d[0]; r++) { g.push([]); for (var c = 0; c < d[1]; c++) g[r].push(vint(0)); }
    this.mats[n] = g;
    this.matEdit(n);
  };
  C.matEdit = function (n) {
    if (!this.mats[n]) return;
    this.mated = { n: n, r: 0, c: 0 };
    this.startNew(false); this.res = null;
  };
  /* STO in the Matrix Editor or on the MatAns screen copies the matrix: (−) MatA, °'" MatB, hyp MatC */
  var MATSTO = { neg: 'A', dms: 'B', hyp: 'C' };
  C.matCopy = function (src, id) {
    var to = MATSTO[id];
    if (!to || !src) return;
    this.mats[to] = src.map(function (r) { return r.slice(); });
    this.matEdit(to);
  };
  C.matedKey = function (id, sh, al) {
    var e = this.mated, g = this.mats[e.n], plain = !sh && !al;
    if (this.matSto) { this.matSto = false; this.matCopy(g, id); return true; }
    if (id === 'mode' || id === 'on' || (sh && (id === 'mode' || id === 'd4' || id === 'd5'))) return false;
    if (sh && id === 'rcl') { this.matSto = true; return true; }
    if ((plain && id === 'mplus') || (sh && id === 'mplus') || (al && id === 'integ')) return true;
    if (!plain) return false;
    if (id === 'ac') {
      if (this.root.length) { this.startNew(false); this.res = null; return true; }
      this.mated = null; this.startNew(false); this.res = null; return true;
    }
    if (id === 'eq') {
      if (!this.root.length) return true;
      var v;
      try { checkInner(this.root, true); v = this.evalRow(this.root); } catch (x) { if (!(x instanceof Err)) throw x; this.err = x.name; return true; }
      if (v.mat || v.iv) { this.err = MATH; return true; }
      g[e.r][e.c] = V(v.v, v.x);
      this.startNew(false); this.res = null;
      if (e.c < g[0].length - 1) e.c++;
      else if (e.r < g.length - 1) { e.r++; e.c = 0; }
      return true;
    }
    if (this.root.length && (id === 'lt' || id === 'rt' || id === 'del')) return false;
    if (id === 'dn') { if (e.r < g.length - 1) e.r++; return true; }
    if (id === 'up') { if (e.r > 0) e.r--; return true; }
    if (id === 'lt') { if (e.c > 0) e.c--; return true; }
    if (id === 'rt') { if (e.c < g[0].length - 1) e.c++; return true; }
    if (id === 'del') return true;
    return false;
  };
  /* the MatAns screen: arrows move over the cells, STO copies, an operator key starts a calculation with MatAns */
  C.matAnsKey = function (id, sh, al) {
    var e = this.matView, g = this.res.v.mat;
    if (this.matSto) { this.matSto = false; this.matCopy(g, id); return true; }
    if (sh && id === 'rcl') { this.matSto = true; return true; }
    if (sh || al) return false;
    if (id === 'dn') { if (e.r < g.length - 1) e.r++; return true; }
    if (id === 'up') { if (e.r > 0) e.r--; return true; }
    if (id === 'lt') { if (e.c > 0) e.c--; return true; }
    if (id === 'rt') { if (e.c < g[0].length - 1) e.c++; return true; }
    return false;
  };
  function matCell(v) {
    var t = trim(Number(v.v.toPrecision(10)).toString());
    if (/e/.test(t)) return v.v.toExponential(0).replace('e+', 'e');
    if (t.length <= 6) return t;
    var neg = t.charAt(0) === '-', body = neg ? t.slice(1) : t, ip = body.split('.')[0];
    if (ip.length + (neg ? 1 : 0) > 6) return v.v.toExponential(0).replace('e+', 'e');
    return t.slice(0, 6).replace(/\.$/, '');
  }
  C.matGrid = function (label, g, cr, cc) {
    var h = '<div class="n99-ed n99-mx n99-ed' + g[0].length + '">';
    g.forEach(function (row, r) {
      h += '<span class="n99-edn">' + (r === 0 ? esc(label) : '') + '</span>';
      row.forEach(function (x, c) { h += '<span class="n99-edc' + (r === cr && c === cc ? ' is-cur' : '') + '">' + esc(matCell(x)) + '</span>'; });
    });
    return h + '</div>';
  };
  C.matDisplay = function (ind, label, g, cr, cc, typing) {
    var cur = this.result({ v: g[cr][cc], shown: 'dec' });
    return { main: cur.main, exp: cur.exp, ind: ind, top: label, inHtml: this.matGrid(label, g, cr, cc), outHtml: typing ? this.lineHtml() : cur.html,
      matrix: g.map(function (r) { return r.map(function (x) { return matCell(x); }).join(' '); }).join(';'), cell: [cr, cc], result: !typing && label === 'Ans' };
  };

  /* ---------- VERIFY mode ----------
     The sides between the relational symbols are worked out and each pair compared. TRUE puts 1 in Ans,
     FALSE puts 0. Symbols inside brackets, fractions or functions, an empty side, symbols pointing both ways
     and ≠ with an order symbol are a Syntax ERROR. */
  var VREL = ['=', '≠', '>', '<', '≥', '≤'];
  C.verify = function (row) {
    var sides = [[]], rels = [];
    row.forEach(function (it, i) {
      if (it.k === 'ch' && it.a === 'rel') { rels.push(it.r); sides.push([]); return; }
      sides[sides.length - 1].push(it);
    });
    if (!rels.length || sides.some(function (sd) { return !sd.length; })) throw new Err(SYNTAX);
    var up = rels.some(function (r) { return r === '<' || r === '≤'; }), down = rels.some(function (r) { return r === '>' || r === '≥'; });
    if ((up && down) || (rels.indexOf('≠') >= 0 && (up || down))) throw new Err(SYNTAX);
    var self = this, vals = sides.map(function (sd) { checkInner(sd, true); var v = self.evalRow(sd); if (v.mat) throw new Err(SYNTAX); return v; });
    var truth = rels.every(function (r, i) {
      var a = vals[i], b = vals[i + 1], d = sub(a, b), zero;
      if (d.iv) zero = false;
      else if (d.x && exRational(d.x)) zero = exRational(d.x)[0] === 0;
      else zero = Math.abs(d.v) <= 1e-10 * Math.max(Math.abs(a.v), Math.abs(b.v), 1e-99);
      if (r === '=') return zero;
      if (r === '≠') return !zero;
      if (d.iv || a.iv || b.iv) throw new Err(MATH);
      if (r === '>') return !zero && d.v > 0;
      if (r === '<') return !zero && d.v < 0;
      if (r === '≥') return zero || d.v > 0;
      return zero || d.v < 0;
    });
    var out = vint(truth ? 1 : 0);
    out.verdict = truth ? 'TRUE' : 'FALSE';
    return out;
  };

  /* ---------- EQN mode ----------
     The Coefficient Editor takes a value with = and moves to the next cell. = with nothing typed solves.
     Each = shows the next solution, ▲ ▼ scroll them, and AC or = after the last one returns to the editor. */
  var EQNTYPES = {
    1: { rows: 2, cols: ['a', 'b', 'c'], sim: true },
    2: { rows: 3, cols: ['a', 'b', 'c', 'd'], sim: true },
    3: { rows: 1, cols: ['a', 'b', 'c'], deg: 2 },
    4: { rows: 1, cols: ['a', 'b', 'c', 'd'], deg: 3 },
    5: { rows: 1, cols: ['a', 'b', 'c'], deg: 2, ineq: 'aX²+bX+c' },
    6: { rows: 1, cols: ['a', 'b', 'c', 'd'], deg: 3, ineq: 'aX³+bX²+cX+d' }
  };
  var IREL = ['>', '<', '≥', '≤'];
  C.setEqnType = function (k, rel) {
    var t = EQNTYPES[k], g = [];
    for (var r = 0; r < t.rows; r++) { g.push([]); for (var c = 0; c < t.cols.length; c++) g[r].push(vint(0)); }
    this.eqn = { type: k, g: g, r: 0, c: 0, sol: null, si: 0, rel: rel || null };
    this.startNew(false); this.res = null;
  };
  function vzero(a) {
    if (a.iv) return false;
    var r = a.x && exRational(a.x);
    if (r) return r[0] === 0;
    return Math.abs(a.v) < 1e-13;
  }
  function det2(a, b, c, d) { return rAdd(rMul(a, d), rNeg(rMul(b, c))); }
  function det3(m) {
    return rAdd(rAdd(rMul(m[0][0], det2(m[1][1], m[1][2], m[2][1], m[2][2])),
      rNeg(rMul(m[0][1], det2(m[1][0], m[1][2], m[2][0], m[2][2])))),
      rMul(m[0][2], det2(m[1][0], m[1][1], m[2][0], m[2][1])));
  }
  /* rank of a matrix of plain numbers, with a tolerance relative to its largest entry */
  function rankOf(m) {
    m = m.map(function (r) { return r.slice(); });
    var big = 0;
    m.forEach(function (r) { r.forEach(function (x) { big = Math.max(big, Math.abs(x)); }); });
    var tol = 1e-10 * Math.max(1, big), rank = 0, cols = m[0].length;
    for (var c = 0; c < cols && rank < m.length; c++) {
      var piv = rank;
      for (var i = rank + 1; i < m.length; i++) if (Math.abs(m[i][c]) > Math.abs(m[piv][c])) piv = i;
      if (Math.abs(m[piv][c]) <= tol) continue;
      var t = m[piv]; m[piv] = m[rank]; m[rank] = t;
      for (var j = rank + 1; j < m.length; j++) {
        var f = m[j][c] / m[rank][c];
        for (var k = c; k < cols; k++) m[j][k] -= f * m[rank][k];
      }
      rank++;
    }
    return rank;
  }
  C.solveSim = function (g) {
    var n = g.length, A = g.map(function (r) { return r.slice(0, n); }), D = n === 2 ? det2(A[0][0], A[0][1], A[1][0], A[1][1]) : det3(A);
    var scale = 1;
    g.forEach(function (r) { r.forEach(function (x) { scale = Math.max(scale, Math.abs(x.v)); }); });
    if (vzero(D) || Math.abs(D.v) < 1e-12 * Math.pow(scale, n)) {
      var fa = g.map(function (r) { return r.slice(0, n).map(function (x) { return x.v; }); }), fb = g.map(function (r) { return r.map(function (x) { return x.v; }); });
      return { msg: rankOf(fa) === rankOf(fb) ? 'Infinite Solution' : 'No Solution' };
    }
    var names = ['X=', 'Y=', 'Z='], out = [];
    for (var k = 0; k < n; k++) {
      var M = g.map(function (r) { var c = r.slice(0, n); c[k] = r[n]; return c; });
      var Dk = n === 2 ? det2(M[0][0], M[0][1], M[1][0], M[1][1]) : det3(M), v = rDiv(Dk, D);
      /* simultaneous solutions are never shown with a root sign */
      var rx = v.x && exRational(v.x);
      out.push({ label: names[k], v: rx ? v : V(v.v) });
    }
    return { list: out };
  };
  /* the roots of a x² + b x + c, X1 = (−b+√D)/2a first, one root when D is 0 */
  function quadRoots(a, b, c) {
    var D = rAdd(rMul(b, b), rNeg(rMul(rMul(vint(4), a), c))), a2 = rMul(vint(2), a), mb = rNeg(b);
    var scale = Math.max(Math.abs(b.v * b.v), Math.abs(4 * a.v * c.v), 1e-300);
    if (vzero(D) || (!D.x && Math.abs(D.v) < 1e-12 * scale)) return [rDiv(mb, a2)];
    if (D.v > 0) {
      var sq = sqrtv(D);
      return [rDiv(rAdd(mb, sq), a2), rDiv(rAdd(mb, rNeg(sq)), a2)];
    }
    var re = rDiv(mb, a2), im = rDiv(sqrtv(rNeg(D)), a2);
    return [cx(re, im), cx(re, rNeg(im))];
  }
  function polyAt(cs, x) { var r = vint(0); cs.forEach(function (k) { r = rAdd(rMul(r, x), k); }); return r; }
  /* a rational root p/d of exact rational coefficients near the number r, or null */
  function rationalRoot(cs, r) {
    if (!cs.every(function (k) { return k.x && exRational(k.x); })) return null;
    for (var d = 1; d <= 1000; d++) {
      var n = Math.round(r * d);
      if (Math.abs(n / d - r) > 1e-6 * Math.max(1, Math.abs(r))) continue;
      var x = VQ(q(n, d)), f = polyAt(cs, x);
      if (vzero(f)) return x;
    }
    return null;
  }
  function cubicRoots(a, b, c, d) {
    /* one real root first, then the quadratic left after dividing it out. The first root is the smallest
       rational root when there is one, so the rest stay exact, else the smallest real root. */
    var A = b.v / a.v, B = c.v / a.v, Cc = d.v / a.v, p = B - A * A / 3, qq = 2 * A * A * A / 27 - A * B / 3 + Cc;
    var disc = qq * qq / 4 + p * p * p / 27, ts = [];
    if (disc > 0) ts.push(Math.cbrt(-qq / 2 + Math.sqrt(disc)) + Math.cbrt(-qq / 2 - Math.sqrt(disc)));
    else if (p === 0) ts.push(Math.cbrt(-qq));
    else {
      var m = 2 * Math.sqrt(-p / 3), th = Math.acos(Math.max(-1, Math.min(1, 3 * qq / (p * m)))) / 3;
      for (var k = 0; k < 3; k++) ts.push(m * Math.cos(th - 2 * Math.PI * k / 3));
    }
    var cs = [a, b, c, d];
    var xs = ts.map(function (t) {
      var x = t - A / 3;
      for (var it = 0; it < 50; it++) {
        var f = ((a.v * x + b.v) * x + c.v) * x + d.v, fp = (3 * a.v * x + 2 * b.v) * x + c.v;
        if (!fp) break;
        var nx = x - f / fp;
        if (Math.abs(nx - x) <= 1e-16 * Math.max(1, Math.abs(x))) { x = nx; break; }
        x = nx;
      }
      return x;
    }).sort(function (u, w) { return u - w; });
    var r1 = null;
    for (var j = 0; j < xs.length && !r1; j++) r1 = rationalRoot(cs, xs[j]);
    if (!r1) r1 = V(xs[0]);
    /* synthetic division by (X − r1) */
    var q1 = a, q2 = rAdd(b, rMul(q1, r1)), q3 = rAdd(c, rMul(q2, r1));
    return [r1].concat(quadRoots(q1, q2, q3));
  }
  function sameRoot(u, w) {
    var s = Math.max(1, Math.abs(u.v), Math.abs(w.v));
    return Math.abs(u.v - w.v) < 1e-9 * s && Math.abs((u.iv || 0) - (w.iv || 0)) < 1e-9 * s;
  }
  C.solvePoly = function (k) {
    var cs = this.eqn.g[0];
    if (vzero(cs[0])) throw new Err(MATH);
    var roots = k === 2 ? quadRoots(cs[0], cs[1], cs[2]) : cubicRoots(cs[0], cs[1], cs[2], cs[3]), uniq = [];
    roots.forEach(function (r) { if (!uniq.some(function (u) { return sameRoot(u, r); })) uniq.push(r); });
    var out = uniq.map(function (r, i) { return { label: uniq.length === 1 ? 'X=' : 'X' + (i + 1) + '=', v: r, exact: true }; });
    if (k === 2) {
      var a = cs[0], b = cs[1], c = cs[2], xv = rDiv(rNeg(b), rMul(vint(2), a)), yv = rAdd(c, rNeg(rDiv(rMul(b, b), rMul(vint(4), a)))), w = a.v > 0 ? 'Minimum' : 'Maximum';
      out.push({ label: 'X-Value ' + w + '=', v: xv, exact: true }, { label: 'Y-Value ' + w + '=', v: yv, exact: true });
    }
    return { list: out };
  };
  /* INEQ: the real roots in order, the sign of the polynomial between them, then the parts of the answer:
     X<A, A<X<B, B<X (≤ with a non-strict symbol) and X=A for a lone point */
  C.solveIneq = function (e) {
    var cs = e.g[0], t = EQNTYPES[e.type];
    if (vzero(cs[0])) throw new Err(MATH);
    var all = t.deg === 2 ? quadRoots(cs[0], cs[1], cs[2]) : cubicRoots(cs[0], cs[1], cs[2], cs[3]), roots = [];
    all.forEach(function (r) { if (!r.iv && !roots.some(function (u) { return sameRoot(u, r); })) roots.push(r); });
    roots.sort(function (a, b) { return a.v - b.v; });
    var gt = e.rel === '>' || e.rel === '≥', strict = e.rel === '>' || e.rel === '<';
    function ok(x) { var f = 0; cs.forEach(function (k) { f = f * x + k.v; }); return gt ? f > 0 : f < 0; }
    /* gaps: before the first root, between roots, after the last */
    var n = roots.length, gaps = [];
    for (var i = 0; i <= n; i++) {
      var lo = i === 0 ? -Infinity : roots[i - 1].v, hi = i === n ? Infinity : roots[i].v;
      var mid = i === 0 ? (n ? hi - 1 - Math.abs(hi) : 0) : i === n ? lo + 1 + Math.abs(lo) : (lo + hi) / 2;
      gaps.push(ok(mid));
    }
    /* the real line as gap 0, root 0, gap 1, ... gap n; a root belongs to the answer with ≥ and ≤ */
    var seq = [];
    for (var q = 0; q <= n; q++) { seq.push(gaps[q]); if (q < n) seq.push(!strict); }
    var pieces = [], st = -1;
    for (var k = 0; k <= seq.length; k++) {
      if (k < seq.length && seq[k]) { if (st < 0) st = k; continue; }
      if (st >= 0) {
        var en = k - 1;
        if (st === en && st % 2 === 1) pieces.push({ point: true, from: (st - 1) / 2 });
        else pieces.push({ from: st === 0 ? -1 : st % 2 ? (st - 1) / 2 : st / 2 - 1, to: en === seq.length - 1 ? n : en % 2 ? (en - 1) / 2 : en / 2 });
        st = -1;
      }
    }
    if (!pieces.length) return { msg: 'No-Solution' };
    if (pieces.length === 1 && pieces[0].from === -1 && pieces[0].to === n) return { msg: 'All Real Numbers' };
    var lt = strict ? '<' : '≤', letters = 'ABC', used = [], parts = [];
    function name(k) { var j = used.indexOf(k); if (j < 0) { used.push(k); j = used.length - 1; } return letters.charAt(j); }
    pieces.forEach(function (pc) {
      if (pc.point) { parts.push(['X=', pc.from]); return; }
      var hasLo = pc.from >= 0, hasHi = pc.to < n;
      if (hasLo && hasHi) parts.push([pc.from, lt + 'X' + lt, pc.to]);
      else if (hasHi) parts.push(['X' + lt, pc.to]);
      else parts.push([pc.from, lt + 'X']);
    });
    var pattern = parts.map(function (pt) { return pt.map(function (x) { return typeof x === 'number' ? name(x) : x; }).join(''); }).join(',');
    return { ineq: { parts: parts, roots: roots, order: used, pattern: pattern } };
  };
  C.eqnSolve = function () {
    var e = this.eqn, t = EQNTYPES[e.type];
    try { e.sol = t.ineq ? this.solveIneq(e) : t.sim ? this.solveSim(e.g) : this.solvePoly(t.deg); }
    catch (x) { if (!(x instanceof Err)) throw x; this.err = x.name; return; }
    e.si = 0;
  };
  C.eqnKey = function (id, sh, al) {
    var e = this.eqn, t = EQNTYPES[e.type], plain = !sh && !al;
    if (id === 'mode' || id === 'on' || (sh && id === 'mode')) return false;
    if (e.sol) {
      if (!plain) return true;
      if (e.sol.ineq || (t.ineq && e.sol.msg)) { if (id === 'ac') e.sol = null; return true; }
      var last = e.sol.msg ? 0 : e.sol.list.length - 1;
      if (id === 'ac' || (id === 'eq' && e.si >= last)) { e.sol = null; return true; }
      if (id === 'eq' || id === 'dn') { if (e.si < last) e.si++; return true; }
      if (id === 'up') { if (e.si > 0) e.si--; return true; }
      return true;
    }
    /* M+, M−, STO and multi-statements are not taken by the Coefficient Editor */
    if ((plain && id === 'mplus') || (sh && (id === 'mplus' || id === 'rcl')) || (al && id === 'integ')) return true;
    if (!plain) return false;
    if (id === 'ac') {
      if (this.root.length) { this.startNew(false); this.res = null; return true; }
      e.g.forEach(function (r) { for (var c = 0; c < r.length; c++) r[c] = vint(0); });
      return true;
    }
    if (id === 'eq') {
      if (!this.root.length) { this.eqnSolve(); return true; }
      var v;
      try { checkInner(this.root, true); v = this.evalRow(this.root); } catch (x) { if (!(x instanceof Err)) throw x; this.err = x.name; return true; }
      if (v.iv) { this.err = MATH; return true; }
      e.g[e.r][e.c] = V(v.v, v.x);
      this.startNew(false); this.res = null;
      if (e.c < t.cols.length - 1) e.c++;
      else if (e.r < t.rows - 1) { e.r++; e.c = 0; }
      return true;
    }
    if (this.root.length && (id === 'lt' || id === 'rt' || id === 'del')) return false;
    if (id === 'dn') { if (e.r < t.rows - 1) e.r++; return true; }
    if (id === 'up') { if (e.r > 0) e.r--; return true; }
    if (id === 'lt') { if (e.c > 0) e.c--; return true; }
    if (id === 'rt') { if (e.c < t.cols.length - 1) e.c++; return true; }
    if (id === 'del') return true;
    return false;
  };
  C.ineqDisplay = function (ind, q) {
    var self = this, math = this.set.io === 'math';
    if (math) {
      var html = '', text = '';
      q.parts.forEach(function (pt, i) {
        if (i) { html += ','; text += ','; }
        pt.forEach(function (x) {
          if (typeof x === 'number') { var r = self.result({ v: q.roots[x], shown: 'exact' }); html += r.html; text += r.main + (r.exp ? 'E' + r.exp : ''); }
          else { html += esc(x); text += x; }
        });
      });
      return { main: text, exp: '', ind: ind, top: q.pattern, inHtml: esc(q.pattern), outHtml: '<span class="n99-iqs">' + html + '</span>', result: true, ineq: q.pattern };
    }
    var lines = q.order.map(function (k, i) { var r = self.result({ v: q.roots[k], shown: 'dec' }); return { n: 'ABC'.charAt(i), r: r }; });
    return { main: lines.map(function (l) { return l.n + '=' + l.r.main + (l.r.exp ? 'E' + l.r.exp : ''); }).join(','), exp: '', ind: ind, top: q.pattern, inHtml: esc(q.pattern),
      outHtml: lines.map(function (l) { return '<div class="n99-sl"><span>' + l.n + '=</span><span>' + l.r.html + '</span></div>'; }).join(''), result: true, ineq: q.pattern };
  };
  C.eqnDisplay = function (ind) {
    var e = this.eqn, t = EQNTYPES[e.type];
    if (e.sol) {
      if (e.sol.ineq) return this.ineqDisplay(ind, e.sol.ineq);
      if (e.sol.msg) return { main: e.sol.msg, exp: '', ind: ind, top: e.sol.msg, inHtml: '<span class="n99-msg">' + esc(e.sol.msg) + '</span>', outHtml: '', eqn: { msg: e.sol.msg } };
      var s = e.sol.list[e.si], math = this.set.io === 'math';
      var r = this.result({ v: s.v, shown: s.exact && s.v.x && math ? 'exact' : s.v.x && exRational(s.v.x) ? 'exact' : 'dec', eng: null });
      return { main: r.main, exp: r.exp, ind: ind, top: s.label, inHtml: esc(s.label), outHtml: r.html, result: true, eqn: { label: s.label, i: e.si, n: e.sol.list.length } };
    }
    var h = '<div class="n99-ed n99-ed' + t.cols.length + '"><span class="n99-edn"></span>';
    t.cols.forEach(function (c) { h += '<span class="n99-edh">' + c + '</span>'; });
    for (var k = 0; k < t.rows; k++) {
      h += '<span class="n99-edn">' + (t.sim ? k + 1 : '') + '</span>';
      for (var ci = 0; ci < t.cols.length; ci++) h += '<span class="n99-edc' + (k === e.r && ci === e.c ? ' is-cur' : '') + '">' + esc(cellText(e.g[k][ci])) + '</span>';
    }
    h += '</div>';
    if (t.ineq) h = '<div class="n99-iqw">' + h + '<div class="n99-iq">' + esc(t.ineq + e.rel + '0') + '</div></div>';
    var cur = e.g[e.r][e.c], cr = this.result({ v: cur, shown: 'dec' });
    return { main: cr.main, exp: cr.exp, ind: ind, top: 'editor', inHtml: h, outHtml: this.root.length ? this.lineHtml() : cr.html, eqn: { r: e.r, c: t.cols[e.c] } };
  };

  /* ---------- ∫, d/dx, Σ, Π ---------- */
  C.withX = function (x, fn) {
    var old = this.mem.X;
    try { this.mem.X = x; return fn(); } finally { this.mem.X = old; }
  };
  /* rows: f(x) then a, b and an optional tol (∫), or f(x), a and an optional tol (d/dx), or f(x), a, b (Σ, Π) */
  C.calculus = function (kind, rows) {
    var self = this, f = rows[0];
    var counts = { integ: [3, 4], deriv: [2, 3], sum: [3, 3], prod: [3, 3] }[kind];
    if (!f || !f.length || rows.length < counts[0] || rows.length > counts[1]) throw new Err(SYNTAX);
    rows.forEach(function (r, i) { checkInner(r, i === 0); });
    var arg = function (i) { return self.evalRow(rows[i]); };
    var F = function (x) { return self.withX(V(x), function () { return self.evalRow(f); }).v; };
    if (kind === 'integ') return this.integrate(F, arg(1).v, arg(2).v, rows[3] ? arg(3).v : 1e-5);
    if (kind === 'deriv') return this.derivative(F, arg(1).v, rows[2] ? arg(2).v : 1e-10);
    var a = arg(1), b = arg(2);
    if (!isIntV(a) || !isIntV(b) || b.v < a.v) throw new Err(MATH);
    var lo = Math.round(a.v), hi = Math.round(b.v), acc = vint(kind === 'sum' ? 0 : 1);
    if (hi - lo > 1e6) throw new Err('Time Out');
    for (var k = lo; k <= hi; k++) {
      var y = this.withX(vint(k), function () { return self.evalRow(f); });
      acc = kind === 'sum' ? add(acc, y) : mul(acc, y);
    }
    return V(acc.v, acc.x);
  };
  C.integrate = function (F, a, b, tol) {
    if (a === b) return vint(0);
    if (!(tol > 0)) throw new Err(MATH);
    var parts = [gk15(F, a, b)];
    for (var n = 0; ; n++) {
      var k = 0, e = 0, m = 0, worst = 0;
      parts.forEach(function (p, i) { k += p.k; e += p.e; m += p.m; if (p.e > parts[worst].e) worst = i; });
      if (!isFinite(k)) throw new Err(MATH);
      if (e <= Math.max(tol * Math.max(1, Math.abs(k)), 1e-15 * m)) {
        if (Math.abs(k) < 1e-12 * m) return vint(0);
        return snap(k);
      }
      if (n > 400) throw new Err('Time Out');
      var w = parts[worst], mid = (w.a + w.b) / 2;
      parts.splice(worst, 1, gk15(F, w.a, mid), gk15(F, mid, w.b));
    }
  };
  /* central differences with Richardson extrapolation */
  C.derivative = function (F, a, tol) {
    var h = 0.01 * Math.max(Math.abs(a), 1e-3), fa = F(a), tries = 0, T = [], err = Infinity, ans = NaN, i, j;
    for (;;) {
      try { T = [[(F(a + h) - F(a - h)) / (2 * h)]]; break; }
      catch (x) { if (!(x instanceof Err) || ++tries > 8) throw x; h /= 10; }
    }
    for (i = 1; i < 12; i++) {
      h /= 1.4;
      T[i] = [(F(a + h) - F(a - h)) / (2 * h)];
      var fac = 1.96;
      for (j = 1; j <= i; j++) {
        T[i][j] = (T[i][j - 1] * fac - T[i - 1][j - 1]) / (fac - 1);
        fac *= 1.96;
        var e = Math.max(Math.abs(T[i][j] - T[i][j - 1]), Math.abs(T[i][j] - T[i - 1][j - 1]));
        if (e <= err) { err = e; ans = T[i][j]; }
      }
      if (Math.abs(T[i][i] - T[i - 1][i - 1]) >= 2 * err) break;
    }
    if (!isFinite(ans)) throw new Err(MATH);
    if (Math.abs(ans) < tol * Math.max(1, Math.abs(fa))) return vint(0);
    return snap(ans);
  };

  /* ---------- CALC and SOLVE ----------
     CALC asks for each variable of the stored expression (its current value shows), then works it out.
     SOLVE asks for the other variables, then for a starting value of the one it solves for (X unless the
     equation ends with a comma and a variable), and uses Newton's method. */
  C.startCalc = function (solve) {
    if (this.mode !== 'COMP' && !(this.mode === 'CMPLX' && !solve)) return;
    var expr = this.root.length ? this.root : this.hist.length ? this.hist[this.hist.length - 1].row : [];
    if (!expr.length) return;
    expr = JSON.parse(JSON.stringify(expr));
    try {
      if (solve) {
        checkInner(expr, true);
        var parts = splitTop(expr, ','), sv = 'X', eq = expr;
        if (parts.length > 2) throw new Err(SYNTAX);
        if (parts.length === 2) {
          if (parts[1].length !== 1 || parts[1][0].a !== 'var') throw new Err(SYNTAX);
          sv = parts[1][0].v; eq = parts[0];
        }
        var lr = splitTop(eq, 'EQ');
        if (lr.length > 2 || !lr[0].length || (lr[1] && !lr[1].length)) throw new Err(SYNTAX);
        var all = varsIn(eq);
        if (all.indexOf(sv) < 0) throw new Err('Variable ERROR');
        this.ask = { kind: 'solve', expr: expr, sv: sv, L: lr[0], R: lr[1] || null, vars: all.filter(function (v) { return v !== sv; }), k: 0 };
      } else {
        var vars = [];
        splitTop(expr, ':').forEach(function (st) {
          var p2 = splitTop(st, 'EQ');
          varsIn(p2.length === 2 ? p2[1] : st, vars);
        });
        this.ask = { kind: 'calc', expr: expr, vars: vars, k: 0 };
      }
    } catch (e) {
      if (!(e instanceof Err)) throw e;
      this.err = e.name;
      return;
    }
    this.askStart();
  };
  C.askStart = function () {
    var s = this.ask;
    s.k = 0;
    this.root = []; this.path = []; this.i = 0; this.res = null; this.editing = true; this.view = null;
    if (s.vars.length) { s.stage = 'prompt'; return; }
    if (s.kind === 'solve') { s.stage = 'init'; return; }
    this.calcRun();
  };
  C.askEnter = function () {
    var s = this.ask, v = null;
    if (this.root.length) {
      try { v = this.evalRow(this.root); } catch (e) { if (!(e instanceof Err)) throw e; this.err = e.name; return; }
    }
    this.root = []; this.path = []; this.i = 0;
    if (s.stage === 'prompt') {
      if (v) this.mem[s.vars[s.k]] = keep(v);
      s.k++;
      if (s.k < s.vars.length) return;
      if (s.kind === 'solve') { s.stage = 'init'; return; }
      this.calcRun();
      return;
    }
    s.x = v ? v.v : this.mem[s.sv].v;
    this.solveRun();
  };
  C.calcRun = function () {
    var s = this.ask;
    s.stage = 'result';
    this.root = JSON.parse(JSON.stringify(s.expr));
    this.path = []; this.i = this.root.length;
    this.execute(false);
  };
  C.solveRun = function () {
    var s = this.ask, self = this, x = s.x;
    function f(t) {
      self.mem[s.sv] = V(t);
      var l = self.evalRow(s.L).v, r = s.R ? self.evalRow(s.R).v : 0;
      return [l - r, l, r];
    }
    try {
      for (var it = 0; it < 100; it++) {
        var fx = f(x)[0];
        if (fx === 0) break;
        var h = 1e-6 * Math.max(1, Math.abs(x)), dv = (f(x + h)[0] - f(x - h)[0]) / (2 * h);
        if (!isFinite(dv)) throw new Err(MATH);
        if (dv === 0) { x += 1e-3 * Math.max(1, Math.abs(x)); continue; }
        var nx = x - fx / dv;
        if (!isFinite(nx)) throw new Err(MATH);
        var close = Math.abs(nx - x) <= 1e-14 * Math.max(1, Math.abs(nx));
        x = nx;
        if (close) { it = -1; break; }
      }
      if (it >= 100) { s.x = x; s.stage = 'continue'; return; }
      var end = f(x), lr = Math.abs(end[0]) <= 1e-13 * Math.max(1, Math.abs(end[1]), Math.abs(end[2])) ? 0 : end[0];
      var sol = snap(x);
      this.mem[s.sv] = sol;
      s.stage = 'solved';
      this.root = JSON.parse(JSON.stringify(s.expr));
      this.path = []; this.i = this.root.length; this.editing = false;
      this.res = { v: sol, shown: 'dec', first: 'dec', eng: null, solve: { name: s.sv, lr: V(lr) } };
    } catch (e) {
      if (!(e instanceof Err)) throw e;
      this.ask = null;
      this.err = "Can't Solve";
    }
  };
  /* keys while CALC or SOLVE is running: true when the key was used here */
  C.askKey = function (id, sh, al) {
    var s = this.ask, plain = !sh && !al;
    if (id === 'ac' && plain) { this.ask = null; this.startNew(false); this.res = null; return true; }
    if (s.stage === 'prompt' || s.stage === 'init') {
      if (id === 'eq' && plain) { this.askEnter(); return true; }
      return false;
    }
    if (s.stage === 'continue') { if (id === 'eq' && plain) this.solveRun(); return true; }
    if (s.kind === 'calc' && s.stage === 'result') {
      if (id === 'eq' && plain && this.done() && this.res.more) return false;
      if ((id === 'calc' || id === 'eq') && plain) { this.askStart(); return true; }
    }
    if (s.kind === 'solve' && s.stage === 'solved') {
      if ((id === 'eq' && plain) || (id === 'calc' && sh)) { this.askStart(); return true; }
    }
    this.ask = null;
    return false;
  };

  /* ---------- menus ---------- */
  var MENUS = {
    mode: [['1:COMP', '2:CMPLX', '3:STAT', '4:BASE-N', '5:EQN', '6:MATRIX', '7:TABLE', '8:VECTOR'], ['1:INEQ', '2:VERIF', '3:DIST']],
    setup: [['1:MthIO', '2:LineIO', '3:Deg', '4:Rad', '5:Gra', '6:Fix', '7:Sci', '8:Norm'], ['1:ab/c', '2:d/c', '3:CMPLX', '4:STAT', '5:TABLE', '6:Rdec', '7:Disp', '8:◄CONT►']],
    mthio: [['1:MathO', '2:LineO']],
    hyp: [['1:sinh', '2:cosh', '3:tanh', '4:sinh⁻¹', '5:cosh⁻¹', '6:tanh⁻¹']],
    drg: [['1:°', '2:ʳ', '3:ᵍ']],
    clr: [['1:Setup', '2:Memory', '3:All']],
    onoff: [['1:ON', '2:OFF']],
    cmplx: [['1:a+bi', '2:r∠θ']],
    cplxfn: [['1:arg', '2:Conjg', '3:▶r∠θ', '4:▶a+bi']],
    stattype: [['1:1-VAR', '2:A+BX', '3:_+CX²', '4:ln X', '5:e^X', '6:A•B^X', '7:A•X^B', '8:1/X']],
    statedit: [['1:Ins', '2:Del-A']],
    statmenu: [['1:Type', '2:Data', '3:Sum', '4:Var', '5:Reg', '6:MinMax']],
    sum1: [STATSUB.sum1.map(function (e) { return e[0]; })], sum2: [STATSUB.sum2.map(function (e) { return e[0]; })],
    var1: [STATSUB.var1.map(function (e) { return e[0]; })], var2: [STATSUB.var2.map(function (e) { return e[0]; })],
    reg: [STATSUB.reg.map(function (e) { return e[0]; })], regq: [STATSUB.regq.map(function (e) { return e[0]; })],
    mm1: [STATSUB.mm1.map(function (e) { return e[0]; })], mm2: [STATSUB.mm2.map(function (e) { return e[0]; })],
    distr: [STATSUB.distr.map(function (e) { return e[0]; })],
    vctsel: [['1:VctA', '2:VctB', '3:VctC']],
    vctdim: [['1:3', '2:2']],
    vctmenu: [['1:Dim', '2:Data', '3:VctA', '4:VctB', '5:VctC', '6:VctAns', '7:Dot']],
    matsel: [['1:MatA', '2:MatB', '3:MatC']],
    matdim: [['1:3×3', '2:3×2', '3:3×1', '4:2×3', '5:2×2', '6:2×1', '7:1×3', '8:1×2', '9:1×1']],
    matmenu: [['1:Dim', '2:Data', '3:MatA', '4:MatB', '5:MatC', '6:MatAns', '7:det', '8:Trn'], ['1:Ref', '2:Rref']],
    ineqtype: [['1:aX²+bX+c', '2:aX³+bX²+cX+d']],
    ineqrel2: [['1:aX²+bX+c>0', '2:aX²+bX+c<0', '3:aX²+bX+c≥0', '4:aX²+bX+c≤0']],
    ineqrel3: [['1:aX³+bX²+cX+d>0', '2:aX³+bX²+cX+d<0', '3:aX³+bX²+cX+d≥0', '4:aX³+bX²+cX+d≤0']],
    verify: [['1:=', '2:≠', '3:>', '4:<', '5:≥', '6:≤']],
    disttype: [['1:Normal PD', '2:Normal CD', '3:Inverse Normal', '4:Binomial PD'], ['1:Binomial CD', '2:Poisson PD', '3:Poisson CD']],
    distlv: [['1:List', '2:Var']],
    distmenu: [['1:Type', '2:Edit']],
    distedit: [['1:Ins', '2:Del-A']],
    eqntype: [['1:aₙX+bₙY=cₙ', '2:aₙX+bₙY+cₙZ=dₙ', '3:aX²+bX+c=0', '4:aX³+bX²+cX+d=0']],
    basemenu: [['1:and', '2:or', '3:xor', '4:xnor', '5:Not', '6:Neg'], ['1:d', '2:h', '3:b', '4:o']],
    table: [['1:f(x)', '2:f(x),g(x)']],
    disp: [['1:Dot', '2:Comma']]
  };
  C.openMenu = function (id, extra) { this.menu = { id: id, page: 0, extra: extra || null }; };
  var FORCE_LINE = { STAT: 1, 'BASE-N': 1, MATRIX: 1, VECTOR: 1 };
  C.enterMode = function (name) {
    if (this.ioForced) { this.set.io = this.ioForced; this.ioForced = null; }
    var prevMode = this.mode;
    this.mode = name;
    this.dist = name === 'DIST' ? { type: null, stage: 'menu', list: [], r: 0, c: 0, top: 0, k: 0, ans: null, vals: { x: vint(0), s: vint(1), m: vint(0), lo: vint(0), hi: vint(0), area: vint(0), N: vint(0), p: vint(0) } } : null;
    this.tbl = name === 'TABLE' ? { f: [], g: [], stage: 'f', start: vint(1), end: vint(5), step: vint(1), cells: null, r: 0, c: 0, top: 0 } : null;
    this.stat = null; this.editor = null; this.eqn = null; this.mated = null; this.matSto = false; this.matView = null;
    if (name !== prevMode) this.mats = {};
    this.hist = []; this.preV = vint(0); this.clearEntry();
    if (FORCE_LINE[name]) { this.ioForced = this.set.io; this.set.io = 'line'; }
    if (name === 'BASE-N') {
      this.base = 'Dec';
      this.ansV = vint(0);
      this.res = { v: vint(0), shown: 'dec', first: 'dec', eng: null };
      this.editing = false;
    }
  };
  C.menuKey = function (id) {
    var m = this.menu;
    if (m.id === 'const' || m.id === 'conv') {
      if (id === 'ac') { this.menu = null; return; }
      if (!/^d[0-9]$/.test(id)) return;
      m.extra = (m.extra || '') + id.slice(1);
      if (m.extra.length < 2) return;
      var num = +m.extra;
      m.extra = '';
      if (num < 1 || num > 40) return;
      this.menu = null;
      if (m.id === 'const') this.type({ k: 'ch', a: 'const', n: num, t: CONST[num - 1][0] });
      else this.type({ k: 'ch', a: 'conv', n: num, t: CONV[num - 1][0] + '▶' + CONV[num - 1][1] });
      return;
    }
    if (m.id === 'fix' || m.id === 'sci' || m.id === 'norm') {
      if (/^d[0-9]$/.test(id)) {
        var n = +id.slice(1);
        if (m.id === 'fix') { this.set.fix = n; this.set.sci = null; }
        else if (m.id === 'sci') { this.set.sci = n === 0 ? 10 : n; this.set.fix = null; }
        else if (n === 1 || n === 2) { this.set.norm = n; this.set.fix = null; this.set.sci = null; }
        else return;
        this.menu = null;
      } else if (id === 'ac') this.menu = null;
      return;
    }
    if (m.id === 'reset') {
      if (id === 'eq') { this.menu = null; this.reset(m.extra); return; }
      if (id === 'ac') this.menu = null;
      return;
    }
    if (id === 'ac') { if (!((m.id === 'disttype' && this.dist && !this.dist.type) || (m.id === 'stattype' && !this.stat) || ((m.id === 'eqntype' || m.id === 'ineqtype' || m.id === 'ineqrel2' || m.id === 'ineqrel3') && !this.eqn))) this.menu = null; return; }
    if (id === 'dn' && MENUS[m.id].length > m.page + 1) { m.page++; return; }
    if (id === 'up' && m.page > 0) { m.page--; return; }
    if (!/^d[1-9]$/.test(id)) return;
    var k = +id.slice(1);
    if (m.id === 'statmenu') { if (k > (m.extra === 'editor' ? 3 : 6)) return; this.menu = null; this.choose(m.id, 0, k, m.extra); return; }
    if (k > MENUS[m.id][m.page].length) return;
    this.menu = null;
    this.choose(m.id, m.page, k, m.extra);
  };
  C.choose = function (id, page, k, extra) {
    var st = this.set;
    switch (id) {
      case 'mode':
        this.enterMode(page === 0 ? ['COMP', 'CMPLX', 'STAT', 'BASE-N', 'EQN', 'MATRIX', 'TABLE', 'VECTOR'][k - 1] : ['INEQ', 'VERIF', 'DIST'][k - 1]);
        if (this.mode === 'STAT') this.openMenu('stattype');
        if (this.mode === 'DIST') this.openMenu('disttype');
        if (this.mode === 'EQN') this.openMenu('eqntype');
        if (this.mode === 'INEQ') this.openMenu('ineqtype');
        if (this.mode === 'MATRIX') this.openMenu('matsel', 'dim');
        if (this.mode === 'VECTOR') this.openMenu('vctsel', 'dim');
        return;
      case 'stattype': this.setStatType(k); return;
      case 'eqntype': if (k <= 4) this.setEqnType(k); return;
      case 'disttype': {
        var dt = page === 0 ? ['npd', 'ncd', 'inv', 'bpd'][k - 1] : ['bcd', 'ppd', 'pcd'][k - 1];
        if (!dt) return;
        this.distType(dt);
        return;
      }
      case 'distlv': if (k <= 2) this.distStart(k === 1); return;
      case 'distmenu':
        if (k === 1) { this.openMenu('disttype'); return; }
        if (k === 2 && this.dist.stage === 'list') this.openMenu('distedit');
        return;
      case 'distedit': {
        var D = this.dist;
        if (k === 1) { if (D.r < D.list.length && D.list.length < 25) D.list.splice(D.r, 0, vint(0)); }
        else if (k === 2) { D.list = []; D.r = 0; D.top = 0; }
        return;
      }
      case 'ineqtype': if (k <= 2) this.openMenu(k === 1 ? 'ineqrel2' : 'ineqrel3'); return;
      case 'ineqrel2': case 'ineqrel3': if (k <= 4) this.setEqnType(id === 'ineqrel2' ? 5 : 6, IREL[k - 1]); return;
      case 'verify': if (k <= 6) this.type({ k: 'ch', a: 'rel', r: VREL[k - 1], t: VREL[k - 1] }); return;
      case 'matsel':
        if (k > 3) return;
        if (extra === 'dim') this.openMenu('matdim', 'ABC'.charAt(k - 1));
        /* Data on a matrix with no dimension yet asks for one, as the guide's MatB example keys it */
        else if (this.mats['ABC'.charAt(k - 1)]) this.matEdit('ABC'.charAt(k - 1));
        else this.openMenu('matdim', 'ABC'.charAt(k - 1));
        return;
      case 'matdim': if (k <= 9) this.matDim(extra, k); return;
      case 'vctsel':
        if (k > 3) return;
        if (extra === 'dim' || !this.mats['ABC'.charAt(k - 1)]) this.openMenu('vctdim', 'ABC'.charAt(k - 1));
        else this.matEdit('ABC'.charAt(k - 1));
        return;
      case 'vctdim': if (k <= 2) this.vecDim(extra, k); return;
      case 'vctmenu':
        if (k === 1) { this.openMenu('vctsel', 'dim'); return; }
        if (k === 2) { this.openMenu('vctsel', 'data'); return; }
        if (k <= 6) { this.type(matTok(['A', 'B', 'C', 'Ans'][k - 3], true)); return; }
        if (k === 7) this.type(ch('•', '·'));
        return;
      case 'matmenu':
        if (page === 1) { if (k <= 2) this.type(fnItem(k === 1 ? 'ref' : 'rref')); return; }
        if (k === 1) { this.openMenu('matsel', 'dim'); return; }
        if (k === 2) { this.openMenu('matsel', 'data'); return; }
        if (k <= 6) { this.type(matTok(['A', 'B', 'C', 'Ans'][k - 3])); return; }
        if (k <= 8) this.type(fnItem(k === 7 ? 'det' : 'trn'));
        return;
      case 'statmenu': {
        var two = this.stat.type !== '1-VAR', q2 = this.stat.type === '_+CX²';
        if (k === 1) { this.openMenu('stattype'); return; }
        if (k === 2) { this.editor = this.editor || { r: 0, c: 0, top: 0 }; this.root = []; this.res = null; this.editing = true; return; }
        if (extra === 'editor') { if (k === 3) this.openMenu('statedit'); return; }
        if (k === 3) this.openMenu(two ? 'sum2' : 'sum1');
        else if (k === 4) this.openMenu(two ? 'var2' : 'var1');
        else if (k === 5) this.openMenu(two ? (q2 ? 'regq' : 'reg') : 'distr');
        else if (k === 6) this.openMenu(two ? 'mm2' : 'mm1');
        return;
      }
      case 'statedit':
        if (k === 1) { this.stat.rows.splice(this.editor.r, 0, { X: vint(0), Y: vint(0), FREQ: vint(1) }); if (this.stat.rows.length > this.statMax()) this.stat.rows.length = this.statMax(); }
        else { this.stat.rows = []; this.editor.r = 0; this.editor.top = 0; }
        return;
      case 'basemenu':
        if (page === 1) { this.type({ k: 'ch', a: 'bpre', n: 'dhbo'.charAt(k - 1), t: 'dhbo'.charAt(k - 1) }); return; }
        if (k <= 4) { var op = ['band', 'bor', 'bxor', 'bxnor'][k - 1]; this.type(ch(op, ' ' + op.slice(1) + ' ')); return; }
        this.type(fnItem(k === 5 ? 'bnot' : 'bneg'));
        return;
      case 'sum1': case 'sum2': case 'var1': case 'var2': case 'reg': case 'regq': case 'mm1': case 'mm2': case 'distr':
        this.statPick(id, k); return;
      case 'setup':
        if (page === 0) {
          if (k === 1) { this.openMenu('mthio'); return; }
          if (k === 2) { st.io = 'line'; this.hist = []; this.clearEntry(); this.tblClear(); return; }
          if (k <= 5) { st.angle = ['Deg', 'Rad', 'Gra'][k - 3]; if (this.res) this.res.factors = null; return; }
          this.openMenu(['fix', 'sci', 'norm'][k - 6]);
          return;
        }
        if (k === 1) { st.frac = 'abc'; return; }
        if (k === 2) { st.frac = 'dc'; return; }
        if (k === 3) { this.openMenu('cmplx'); return; }
        if (k === 4) { this.openMenu('onoff', 'stat'); return; }
        if (k === 5) { this.openMenu('table'); return; }
        if (k === 6) { this.openMenu('onoff', 'rdec'); return; }
        if (k === 7) { this.openMenu('disp'); return; }
        return;
      case 'mthio': st.io = 'math'; st.lineOut = k === 2; this.hist = []; this.clearEntry(); this.tblClear(); return;
      case 'hyp': this.type({ k: 'ch', a: 'fn', f: ['sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh'][k - 1], t: FNT[['sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh'][k - 1]] }); return;
      case 'drg': this.type(ch(['du', 'ru', 'gu'][k - 1], ['°', 'ʳ', 'ᵍ'][k - 1])); return;
      case 'clr': this.openMenu('reset', ['setup', 'memory', 'all'][k - 1]); return;
      case 'onoff':
        if (extra === 'rdec') st.rdec = k === 1;
        else { if (st.statFreq !== (k === 1) && this.stat) { this.stat.rows = []; if (this.editor) { this.editor.r = 0; this.editor.c = 0; this.editor.top = 0; } } st.statFreq = k === 1; }
        return;
      case 'cmplx': st.cmplx = k === 1 ? 'a+bi' : 'r∠θ'; return;
      case 'cplxfn':
        if (k === 1) this.type(fnItem('arg'));
        else if (k === 2) this.type(fnItem('conjg'));
        else this.type(k === 3 ? ch('torq', '▶r∠θ') : ch('toab', '▶a+bi'));
        return;
      case 'table': st.table = k; return;
      case 'disp': st.comma = k === 2; return;
    }
  };

  /* ---------- keys ---------- */
  function fnItem(f) { return { k: 'ch', a: 'fn', f: f, t: FNT[f] }; }
  C.press = function (id) {
    if (id === 'on') { this.off = false; this.clearEntry(); this.hist = []; return; }
    if (this.off) return;
    if (id === 'shift') { this.shift = !this.shift; this.alpha = false; return; }
    if (id === 'alpha') { this.alpha = !this.alpha; this.shift = false; return; }
    var sh = this.shift, al = this.alpha;
    this.shift = false; this.alpha = false;
    if (this.err) {
      if (id === 'ac') { this.err = null; this.startNew(false); this.res = null; return; }
      if (id === 'lt' || id === 'rt') { this.err = null; this.editing = true; this.res = null; return; }
      return;
    }
    if (this.menu) { this.menuKey(id); return; }
    if (this.ask && this.askKey(id, sh, al)) return;
    if (this.editor && this.editorKey(id, sh, al)) return;
    if (this.eqn && this.eqnKey(id, sh, al)) return;
    if (this.mated && this.matedKey(id, sh, al)) return;
    if (this.tbl && this.tblKey(id, sh, al)) return;
    if (this.dist && this.distKey(id, sh, al)) return;
    if (this.mode === 'MATRIX' && sh && id === 'd4') { this.openMenu('matmenu'); return; }
    if (this.mode === 'VERIF' && sh && id === 'd6') { this.openMenu('verify'); return; }
    if (this.mode === 'VECTOR' && sh && id === 'd5') { this.openMenu('vctmenu'); return; }
    if ((this.mode === 'MATRIX' || this.mode === 'VECTOR') && this.done() && this.res.v.mat && this.matAnsKey(id, sh, al)) return;
    if (sh && id === 'd1' && this.mode === 'STAT') { this.openMenu('statmenu', null); return; }
    if (this.mode === 'BASE-N' && this.baseKey(id, sh, al)) return;
    if (this.recall) { this.recall = null; if (id === 'ac') return; }
    if (this.storing) {
      this.storing = false;
      var L = VARKEY[id];
      if (L) this.storeTo(L);
      return;
    }
    if (this.rclWait) {
      this.rclWait = false;
      var R = VARKEY[id];
      if (R) this.recall = R;
      return;
    }
    if (sh) { this.shifted(id); return; }
    if (al) { this.alphaed(id); return; }
    this.plain(id);
  };
  /* templates are typed with Natural Display, except while CALC or SOLVE asks for a value (linear input there) */
  C.mathIn = function () { return this.set.io === 'math' && !(this.ask && (this.ask.stage === 'prompt' || this.ask.stage === 'init')); };
  C.mathTpl = function (a, line) {
    if (this.mathIn()) this.type(tpl(a));
    else this.type(line);
  };
  C.plain = function (id) {
    if (/^d[0-9]$/.test(id)) { this.type(ch(id.slice(1))); return; }
    switch (id) {
      case 'dot': this.type(ch('.')); return;
      case 'add': this.type(ch('+')); return;
      case 'sub': this.type(ch('−')); return;
      case 'mul': this.type(ch('×')); return;
      case 'div': this.type(ch('÷')); return;
      case 'lp': this.type(ch('(')); return;
      case 'rp': this.type(ch(')')); return;
      case 'neg': this.type(ch('(−)', '−')); return;
      case 'ans': this.type(ch('Ans')); return;
      case 'sq': this.type(ch('x2', '²')); return;
      case 'inv': this.type(ch('xinv', '⁻¹')); return;
      case 'dms':
        if (this.done() && !this.res.pair) { this.res.dms = !this.res.dms; if (!this.res.dms) this.res.shown = 'dec'; this.res.eng = null; return; }
        this.type(ch('dmsm', '°')); return;
      case 'sin': case 'cos': case 'tan': case 'log': case 'ln': this.type(fnItem(id)); return;
      case 'hyp': this.openMenu('hyp'); return;
      case 'frac': this.mathTpl('frac', ch('⌟')); return;
      case 'sqrt': this.mathTpl('sqrt', fnItem('sqrtl')); return;
      case 'pow':
        if (this.mathIn()) this.type(tpl('pow')); else this.type(ch('powl', '^('));
        return;
      case 'logab':
        if (this.mathIn()) this.type(tpl('logab')); else this.type(fnItem('log'));
        return;
      case 'ee':
        if (this.mathIn()) this.type(tpl('ee')); else this.type(ch('E'));
        return;
      case 'rcl': this.rclWait = true; return;
      case 'eng': if (this.mode === 'CMPLX') this.type(ch('i')); else this.eng(-3); return;
      case 'sd': if (this.done()) this.toggleSD(); return;
      case 'mplus': this.memAdd(1); return;
      case 'mode': this.openMenu('mode'); return;
      case 'del':
        if (this.done()) { this.editing = true; this.res = null; }
        this.del(); return;
      case 'ac': this.startNew(false); this.res = null; this.prompt = null; return;
      case 'eq':
        if (this.done() && this.res.factors) { this.res.factors = null; return; }
        if (this.done() && this.res.more) { this.execute(false, this.res.more); return; }
        this.execute(false); return;
      case 'lt': case 'rt':
        if (this.done()) { this.editing = true; this.res = null; this.path = []; this.i = id === 'lt' ? this.root.length : 0; return; }
        if (id === 'lt') this.left(); else this.right();
        return;
      case 'up': case 'dn':
        if (this.editing && this.root.length && this.vert(id === 'dn' ? 1 : -1)) return;
        this.scroll(id === 'up' ? -1 : 1);
        return;
      case 'calc': this.startCalc(false); return;
      case 'integ': if (this.mode !== 'COMP') return; if (this.mathIn()) this.type(tpl('integ')); else this.type(fnItem('integl')); return;
    }
  };
  C.shifted = function (id) {
    switch (id) {
      case 'mode': this.openMenu('setup'); return;
      case 'ac': this.off = true; return;
      case 'calc': this.startCalc(true); return;
      case 'neg': if (this.mode === 'CMPLX') this.type(ch('∠')); return;
      case 'd2': if (this.mode === 'CMPLX') this.openMenu('cplxfn'); return;
      case 'integ': if (this.mode !== 'COMP') return; if (this.mathIn()) this.type(tpl('deriv')); else this.type(fnItem('derivl')); return;
      case 'logab': if (this.mathIn()) this.type(tpl('sum')); else this.type(fnItem('suml')); return;
      case 'd7': this.openMenu('const'); return;
      case 'd8': this.openMenu('conv'); return;
      case 'inv': this.type(ch('fact', '!')); return;
      case 'frac': if (this.mathIn()) this.type(tpl('mixed')); else this.type(ch('⌟')); return;
      case 'sqrt': this.mathTpl('cbrt', fnItem('cbrtl')); return;
      case 'sq': this.type(ch('x3', '³')); return;
      case 'pow': if (this.mathIn()) this.type(tpl('root')); else this.type(ch('rootl', 'ˣ√(')); return;
      case 'log': this.mathTpl('tenpow', fnItem('tenl')); return;
      case 'ln': this.mathTpl('epow', fnItem('expl')); return;
      case 'dms': this.factor(); return;
      case 'hyp': this.mathTpl('abs', fnItem('absl')); return;
      case 'sin': this.type(fnItem('asin')); return;
      case 'cos': this.type(fnItem('acos')); return;
      case 'tan': this.type(fnItem('atan')); return;
      case 'rcl': this.storing = true; return;
      case 'eng': this.eng(3); return;
      case 'lp': this.type(ch('pct', '%')); return;
      case 'rp': this.type(ch(',')); return;
      case 'sd': if (this.done() && this.res.v.x && !this.res.pair) { this.set.frac = this.set.frac === 'dc' ? 'abc' : 'dc'; this.res.shown = 'exact'; this.res.swap = true; } return;
      case 'mplus': this.memAdd(-1); return;
      case 'd9': this.openMenu('clr'); return;
      case 'mul': this.type(ch('nPr', 'P')); return;
      case 'div': this.type(ch('nCr', 'C')); return;
      case 'add': this.type(fnItem('pol')); return;
      case 'sub': this.type(fnItem('rec')); return;
      case 'd0': this.type(fnItem('rnd')); return;
      case 'dot': this.type(ch('Ran#')); return;
      case 'ee': this.type(ch('π')); return;
      case 'ans': this.openMenu('drg'); return;
      case 'del': if (this.set.io === 'line') this.ins = !this.ins; return;
      case 'eq': this.execute(true); return;
    }
  };
  C.alphaed = function (id) {
    if (VARKEY[id]) { this.type({ k: 'ch', a: 'var', v: VARKEY[id], t: VARKEY[id] }); return; }
    switch (id) {
      case 'frac': this.type(ch('÷R', '÷R')); return;
      case 'calc': this.type(ch('EQ', '=')); return;
      case 'integ': this.type(ch(':')); return;
      case 'logab': if (this.mathIn()) this.type(tpl('prod')); else this.type(fnItem('prodl')); return;
      case 'sqrt': if (this.mathIn()) this.type(tpl('rec')); return;
      case 'mul': this.type(fnItem('gcd')); return;
      case 'div': this.type(fnItem('lcm')); return;
      case 'add': this.type(fnItem('int')); return;
      case 'sub': this.type(fnItem('intg')); return;
      case 'dot': this.type(fnItem('ranint')); return;
      case 'ee': this.type(ch('e')); return;
      case 'ans': this.type(ch('PreAns')); return;
    }
  };
  C.eng = function (step) {
    var r = this.res;
    if (!this.done() || r.pair) return;
    var v = r.v.v;
    if (v === 0) return;
    if (r.eng === null || r.eng === undefined) {
      var e = Math.floor(Math.log10(Math.abs(v)) / 3) * 3;
      r.eng = step < 0 ? e : e + 3;
    } else r.eng += step;
    r.shown = 'dec';
  };
  C.scroll = function (dir) {
    if (!this.hist.length) return;
    if (!(this.done() || this.view !== null)) return;
    var i = this.view === null ? this.hist.length - 1 : this.view;
    i = Math.max(0, Math.min(this.hist.length - 1, i + dir));
    this.view = i;
    var h = this.hist[i];
    this.root = JSON.parse(JSON.stringify(h.row));
    this.res = h.res;
    this.editing = false;
    this.path = []; this.i = this.root.length;
  };

  /* ---------- drawing ---------- */
  var CUR = '<span class="nc"></span>';
  function itemText(it, io) {
    if (it.k === 'ch') return it.t;
    return '';
  }
  C.rowHtml = function (row, path, depth) {
    var self = this, here = path && path.length === depth, h = '';
    row.forEach(function (it, i) {
      if (here && i === self.i && !self.done()) h += CUR;
      if (it.k === 'ch') { h += '<span class="nk">' + esc(it.t) + '</span>'; return; }
      var sub = function (j) {
        var p = path && path.length > depth && path[depth][0] === i && path[depth][1] === j ? path : null;
        if (!it.s[j].length) return '<span class="nb">' + (p && p.length === depth + 1 && !self.done() ? CUR : '') + '</span>';
        return self.rowHtml(it.s[j], p, depth + 1);
      };
      switch (it.a) {
        case 'frac': h += '<span class="nf"><span class="nn">' + sub(0) + '</span><span class="nd">' + sub(1) + '</span></span>'; break;
        case 'mixed': h += '<span class="nw">' + sub(0) + '</span><span class="nf"><span class="nn">' + sub(1) + '</span><span class="nd">' + sub(2) + '</span></span>'; break;
        case 'sqrt': h += '<span class="nr"><span class="nrs">√</span><span class="nra">' + sub(0) + '</span></span>'; break;
        case 'cbrt': h += '<span class="nr"><span class="nri">3</span><span class="nrs">√</span><span class="nra">' + sub(0) + '</span></span>'; break;
        case 'root': h += '<span class="nr"><span class="nri">' + sub(0) + '</span><span class="nrs">√</span><span class="nra">' + sub(1) + '</span></span>'; break;
        case 'pow': h += '<sup class="np">' + sub(0) + '</sup>'; break;
        case 'tenpow': h += '<span class="nk">10</span><sup class="np">' + sub(0) + '</sup>'; break;
        case 'epow': h += '<span class="nk">e</span><sup class="np">' + sub(0) + '</sup>'; break;
        case 'ee': h += '<span class="nk">×10</span><sup class="np">' + sub(0) + '</sup>'; break;
        case 'logab': h += '<span class="nk">log</span><sub class="nsb">' + sub(0) + '</sub><span class="nk">(</span>' + sub(1) + '<span class="nk">)</span>'; break;
        case 'abs': h += '<span class="nk">|</span>' + sub(0) + '<span class="nk">|</span>'; break;
        case 'integ': h += '<span class="nint"><span class="nis">∫</span><span class="nil"><span class="niu">' + sub(2) + '</span><span class="nid">' + sub(1) + '</span></span></span>' + sub(0) + '<span class="nk">dx</span>'; break;
        case 'deriv': h += '<span class="nf"><span class="nn">d</span><span class="nd">dx</span></span><span class="nk">(</span>' + sub(0) + '<span class="nk">)</span><span class="nbar"></span><sub class="nsb"><span class="nk">x=</span>' + sub(1) + '</sub>'; break;
        case 'sum': case 'prod': h += '<span class="nbig"><span class="niu">' + sub(2) + '</span><span class="nbs">' + (it.a === 'sum' ? 'Σ' : 'Π') + '</span><span class="nid"><span class="nk">x=</span>' + sub(1) + '</span></span><span class="nk">(</span>' + sub(0) + '<span class="nk">)</span>'; break;
        case 'rec': h += '<span class="nrd">' + sub(0) + '</span>'; break;
      }
    });
    if (here && self.i >= row.length && !self.done()) h += CUR;
    return h;
  };
  C.lineText = function (row) {
    var self = this;
    return row.map(function (it) {
      if (it.k === 'ch') return itemText(it);
      var s = it.s.map(function (r) { return self.lineText(r); });
      switch (it.a) {
        case 'frac': return s[0] + '⌟' + s[1];
        case 'mixed': return s[0] + '⌟' + s[1] + '⌟' + s[2];
        case 'sqrt': return '√(' + s[0] + ')';
        case 'cbrt': return '∛(' + s[0] + ')';
        case 'root': return s[0] + 'ˣ√(' + s[1] + ')';
        case 'pow': return '^(' + s[0] + ')';
        case 'tenpow': return '10^(' + s[0] + ')';
        case 'epow': return 'e^(' + s[0] + ')';
        case 'ee': return 'E' + s[0];
        case 'logab': return 'log(' + s[0] + ',' + s[1] + ')';
        case 'abs': return 'Abs(' + s[0] + ')';
        case 'integ': return '∫(' + s[0] + ',' + s[1] + ',' + s[2] + ')';
        case 'deriv': return 'd/dx(' + s[0] + ',' + s[1] + ')';
        case 'sum': return 'Σ(' + s[0] + ',' + s[1] + ',' + s[2] + ')';
        case 'prod': return 'Π(' + s[0] + ',' + s[1] + ',' + s[2] + ')';
        case 'rec': return s[0].split('').map(function (c) { return c + OVER; }).join('');
      }
      return '';
    }).join('');
  };
  /* the result: {main, exp} for text and outHtml for the screen */
  C.result = function (r) {
    var st = this.set, v = r.v, comma = st.comma;
    function dec(x) { var f = fmtDec(x.v, st); if (comma) f.main = f.main.replace('.', ','); return f; }
    if (r.factors) {
      var txt = r.factors.map(function (f) { return f[0] + (f[1] > 1 ? '^' + f[1] : ''); }).join('×');
      var html = r.factors.map(function (f) { return esc(String(f[0])) + (f[1] > 1 ? '<sup>' + f[1] + '</sup>' : ''); }).join('×');
      return { main: txt, exp: '', html: html };
    }
    if (r.pair) {
      var self = this, parts = [r.pair[2], r.pair[3]].map(function (x) { return self.result({ v: x, shown: x.x && st.io === 'math' && exactParts(x.x, true) ? 'exact' : 'dec' }); });
      return { main: r.pair[0] + parts[0].main + (parts[0].exp ? 'E' + parts[0].exp : '') + (comma ? ';' : ',') + r.pair[1] + parts[1].main + (parts[1].exp ? 'E' + parts[1].exp : ''),
        exp: '', html: esc(r.pair[0]) + parts[0].html + (comma ? '; ' : ', ') + esc(r.pair[1]) + parts[1].html, pair: [parts[0].main + (parts[0].exp ? 'E' + parts[0].exp : ''), parts[1].main] };
    }
    if (v.verdict) return { main: v.verdict, exp: '', html: esc(v.verdict) };
    if (v.iv) return this.cplxResult(r);
    if (this.mode === 'BASE-N' && !r.factors) { var bt = baseText(Math.trunc(v.v), this.base); return { main: bt, exp: '', html: esc(bt) }; }
    if (r.dms) { var d = fmtDMS(v.v); return { main: d, exp: '', html: esc(d) }; }
    if (r.shown === 'rec' && v.x) {
      var rp = recurParts(exRational(v.x));
      if (rp) { var rt = recurText(rp); return { main: comma ? rt.replace('.', ',') : rt, exp: '', html: comma ? recurHtml(rp).replace('.', ',') : recurHtml(rp) }; }
    }
    if (r.eng !== null && r.eng !== undefined) {
      var m = v.v / Math.pow(10, r.eng), ms = trim(Number(m.toPrecision(10)).toString());
      if (/e/.test(ms)) ms = trim(m.toFixed(9));
      return { main: ms, exp: String(r.eng), html: decHtml({ main: ms, exp: String(r.eng) }) };
    }
    if (r.shown === 'exact' && v.x) {
      var p = exactParts(v.x, st.frac === 'dc');
      /* a whole number follows Fix and Sci like a decimal */
      if (p && !(p.kind === 'q' && p.d === 1) && (st.io === 'math' && !st.lineOut || p.kind === 'q' || p.kind === 'mixed')) return { main: exactText(p), exp: '', html: exactHtml(p) };
    }
    var f = dec(v);
    return { main: f.main, exp: f.exp, html: decHtml(f) };
  };
  C.cplxResult = function (r) {
    var self = this, st = this.set, v = r.v, form = r.cform || st.cmplx || 'a+bi';
    function part(x) {
      var o = self.result({ v: x, shown: r.shown === 'exact' && x.x ? 'exact' : 'dec' });
      return { t: o.main + (o.exp ? 'E' + o.exp : ''), h: o.html };
    }
    var re = reP(v), im = imP(v), a, b, many;
    if (form === 'r∠θ') {
      a = part(this.modulus(v)); b = part(this.angleOf(re, im));
      if (st.io !== 'math') return { main: a.t + '∠' + b.t, exp: '', html: '<div class="n99-cl">' + a.h + '</div><div class="n99-cl">∠' + b.h + '</div>' };
      return { main: a.t + '∠' + b.t, exp: '', html: a.h + '∠' + b.h };
    }
    var negI = im.v < 0, mag = negI ? rNeg(im) : im;
    b = part(mag);
    many = /[+−\-]/.test(b.t.replace(/^-/, '').replace(/E-?\d+$/, ''));
    var one = b.t === '1', it = (one ? '' : many ? '(' + b.t + ')' : b.t) + 'i', ih = (one ? '' : many ? '(' + b.h + ')' : b.h) + 'i';
    var reZero = re.v === 0;
    a = reZero ? { t: '', h: '' } : part(re);
    var sg = negI ? '-' : reZero ? '' : '+', sh = negI ? '−' : reZero ? '' : '+';
    if (st.io !== 'math' && !reZero) return { main: a.t + sg + it, exp: '', html: '<div class="n99-cl">' + a.h + '</div><div class="n99-cl">' + sh + ih + '</div>' };
    return { main: a.t + sg + it, exp: '', html: a.h + sh + ih };
  };
  C.ind = function () {
    var st = this.set;
    return {
      shift: this.shift, alpha: this.alpha, M: this.mem.M.v !== 0, STO: !!this.storing, RCL: !!this.rclWait,
      STAT: this.mode === 'STAT', CMPLX: this.mode === 'CMPLX', MAT: this.mode === 'MATRIX', VCT: this.mode === 'VECTOR',
      angle: st.angle.charAt(0), FIX: st.fix !== null, SCI: st.sci !== null, Math: st.io === 'math',
      hist: this.hist.length > 0 && (this.done() || this.view !== null),
      Disp: !!(this.res && this.done() && this.res.more)
    };
  };
  C.menuText = function (m) {
    if (m.id === 'fix') return { head: 'Fix 0~9?', items: [] };
    if (m.id === 'sci') return { head: 'Sci 0~9?', items: [] };
    if (m.id === 'norm') return { head: 'Norm 1~2?', items: [] };
    if (m.id === 'reset') return { head: ({ setup: 'Reset Setup?', memory: 'Clear Memory?', all: 'Reset All?' })[m.extra], items: ['[=] :Yes', '[AC] :Cancel'] };
    if (m.id === 'const' || m.id === 'conv') return { head: m.id === 'const' ? 'CONSTANT' : 'CONVERSION', items: ['Number 01~40?', '[' + ((m.extra || '') + '__').slice(0, 2) + ']'], wide: true };
    if (m.id === 'statmenu') return { head: '', items: m.extra === 'editor' ? ['1:Type', '2:Data', '3:Edit'] : ['1:Type', '2:Data', '3:Sum', '4:Var', this.stat.type === '1-VAR' ? '5:Distr' : '5:Reg', '6:MinMax'] };
    return { head: '', items: MENUS[m.id][m.page], more: MENUS[m.id].length > m.page + 1, less: m.page > 0 };
  };
  C.display = function () {
    if (this.off) return { main: '', exp: '', ind: {}, off: true, inHtml: '', outHtml: '' };
    var ind = this.ind();
    if (this.err) return { main: '', exp: '', ind: ind, error: this.err, top: this.err, inHtml: '<span class="ne">' + esc(this.err) + '</span>', outHtml: '<span class="ne2">[AC] :Cancel<br>[◄][►]:Goto</span>' };
    if (this.menu) {
      var mt = this.menuText(this.menu);
      return { main: '', exp: '', ind: ind, menu: mt, top: mt.head + mt.items.join(' '), inHtml: '', outHtml: '' };
    }
    if (this.ask) { var ad = this.askDisplay(ind); if (ad) return ad; }
    if (this.editor && !this.err) return this.editorDisplay(ind);
    if (this.eqn && !this.err) return this.eqnDisplay(ind);
    if (this.tbl && !this.err) return this.tblDisplay(ind);
    if (this.dist && this.dist.type && !this.err) return this.distDisplay(ind);
    if (this.mated && !this.err) { var me = this.mated; return this.matDisplay(ind, me.n, this.mats[me.n], me.r, me.c, this.root.length > 0); }
    if (this.done() && this.res.v.mat) return this.matDisplay(ind, 'Ans', this.res.v.mat, this.matView.r, this.matView.c, false);
    if (this.recall) {
      var rv = this.result({ v: this.mem[this.recall], shown: this.mem[this.recall].x ? 'exact' : 'dec' });
      return { main: rv.main, exp: rv.exp, ind: ind, top: this.recall + '=', inHtml: esc(this.recall) + '=', outHtml: rv.html };
    }
    var math = this.set.io === 'math';
    var inHtml = math ? this.rowHtml(this.root, this.done() ? null : this.path, 0) : this.lineHtml();
    var top = this.lineText(this.root);
    if (this.mode === 'BASE-N') inHtml += '<span class="n99-base">' + esc(this.base) + '</span>';
    if (this.res && this.done()) {
      var r = this.result(this.res), extra = '';
      if (this.res.sto) { inHtml += '<span class="nk">→' + esc(this.res.sto) + '</span>'; top += '→' + this.res.sto; }
      if (this.res.mplus) { extra = this.res.mplus > 0 ? 'M+' : 'M−'; inHtml += '<span class="nk"> ' + extra + '</span>'; top += ' ' + extra; }
      return { main: r.main, exp: r.exp, ind: ind, top: top, inHtml: inHtml, outHtml: r.html, result: true, pair: r.pair || null, base: this.mode === 'BASE-N' ? this.base : null };
    }
    return { main: '', exp: '', ind: ind, top: top, inHtml: inHtml || (math ? '' : ''), outHtml: '', editing: true };
  };
  /* the CALC and SOLVE screens: a prompt with the current value, the continue question, the solution */
  C.askDisplay = function (ind) {
    var s = this.ask, math = this.set.io === 'math';
    if (s.stage === 'prompt' || s.stage === 'init') {
      var name = s.stage === 'prompt' ? s.vars[s.k] : s.sv, cur = this.mem[name];
      var head = s.stage === 'prompt' ? name + '?' : 'Solve for ' + name;
      var typed = this.root.length || this.editing && this.i > 0;
      var out = typed ? (math ? this.rowHtml(this.root, this.path, 0) : this.lineHtml()) : this.result({ v: cur, shown: cur.x ? 'exact' : 'dec' }).html;
      var cr = this.result({ v: cur, shown: cur.x ? 'exact' : 'dec' });
      return { main: cr.main, exp: cr.exp, ind: ind, top: head, inHtml: '<span class="nk">' + esc(head) + '</span>', outHtml: out, prompt: true };
    }
    if (s.stage === 'continue') return { main: '', exp: '', ind: ind, top: 'Continue: [=]', inHtml: '<span class="nk">Continue: [=]</span>', outHtml: '' };
    if (s.stage === 'solved' && this.res && this.res.solve) {
      var r = this.result(this.res), lr = this.result({ v: this.res.solve.lr, shown: 'dec' }), nm = this.res.solve.name;
      var eqHtml = math ? this.rowHtml(this.root, null, 0) : this.lineHtml();
      return { main: r.main, exp: r.exp, ind: ind, top: nm + '=', result: true, solve: true, lr: lr.main + (lr.exp ? 'E' + lr.exp : ''),
        inHtml: eqHtml, outHtml: '<div class="n99-sl"><span>' + esc(nm) + '=</span><span>' + r.html + '</span></div><div class="n99-sl"><span>L−R=</span><span>' + lr.html + '</span></div>' };
    }
    return null;
  };
  C.lineHtml = function () {
    /* linear display: the entry as text with the cursor */
    var flat = [], self = this, curAt = -1;
    (function walk(row, path, depth) {
      var here = path && path.length === depth;
      row.forEach(function (it, i) {
        if (here && i === self.i) curAt = flat.length;
        if (it.k === 'ch') { flat.push(it.t); return; }
        flat.push(self.lineText([it]));
      });
      if (here && self.i >= row.length) curAt = flat.length;
    })(this.root, this.done() ? null : this.path, 0);
    var h = '';
    flat.forEach(function (s, i) { if (i === curAt) h += self.ins ? CUR : '<span class="nc nco"></span>'; h += '<span class="nk">' + esc(s) + '</span>'; });
    if (curAt === flat.length) h += CUR;
    return h;
  };
  C.value = function () { return this.res ? this.res.v.v : 0; };
  C.text = function () { var d = this.display(); return d.main + (d.exp ? ' ' + d.exp : ''); };
  C.clone = function () {
    var c = new Calc(), self = this;
    Object.keys(this).forEach(function (k) { c[k] = self[k] === undefined ? undefined : JSON.parse(JSON.stringify(self[k])); });
    return c;
  };

  /* ---------- translation of the canonical S-30 key sequences ---------- */
  function K(key, shift) { return { key: key, shift: shift || null }; }
  var LET = { 1: 'neg', 2: 'dms', 3: 'hyp', 4: 'sin', 5: 'cos', 6: 'tan' };
  var FNK = {
    sin: [K('sin')], cos: [K('cos')], tan: [K('tan')], asin: [K('sin', 'shift')], acos: [K('cos', 'shift')], atan: [K('tan', 'shift')],
    sinh: [K('hyp'), K('d1')], cosh: [K('hyp'), K('d2')], tanh: [K('hyp'), K('d3')], asinh: [K('hyp'), K('d4')], acosh: [K('hyp'), K('d5')], atanh: [K('hyp'), K('d6')],
    log: [K('log')], ln: [K('ln')], tenx: [K('log', 'shift')], ex: [K('ln', 'shift')], sqrt: [K('sqrt')], cbrt: [K('sqrt', 'shift')]
  };
  var SPEC = {
    tpl: true,
    separator: [K('ac'), K('ac')],
    keys: function (name, arg) {
      switch (name) {
        case 'num': return [{ num: arg }];
        case 'neg': return [K('neg')];
        case 'ee': return [K('ee')];
        case 'eeEnd': case 'slotEnd': case 'slotNext': return [K('rt')];
        case 'fracOpen': return [K('frac')];
        case 'mixedOpen': return [K('frac', 'shift')];
        case 'fracDown': return [K('dn')];
        case 'lp': return [K('lp')];
        case 'rp': case 'close': return [K('rp')];
        case 'comma': return [K('rp', 'shift')];
        case 'add': case 'sub': case 'mul': case 'div': case 'pow': return [K(name)];
        case 'root': return [K('pow', 'shift')];
        case 'npr': return [K('mul', 'shift')];
        case 'ncr': return [K('div', 'shift')];
        case 'pi': return [K('ee', 'shift')];
        case 'mem': return LET[arg] ? [K(LET[arg], 'alpha')] : null;
        case 'store': return LET[arg] ? [K('rcl', 'shift'), K(LET[arg])] : null;
        case 'fn': return FNK[arg] || null;
        case 'post':
          if (arg === 'sq') return [K('sq')];
          if (arg === 'inv') return [K('inv')];
          if (arg === 'cube') return [K('sq', 'shift')];
          if (arg === 'fact') return [K('inv', 'shift')];
          if (arg === 'pct') return [K('lp', 'shift')];
          return null;
        case 'deg': case 'min': case 'sec': return [K('dms')];
        case 'unit': return [K('ans', 'shift'), K(arg === 'DEG' ? 'd1' : arg === 'RAD' ? 'd2' : 'd3')];
        case 'todms': return [K('dms')];
        case 'fd': return [K('sd')];
        case 'dc': return [K('sd', 'shift')];
        case 'coord': return [K(/^r2p/.test(arg) ? 'add' : 'sub', 'shift')];
        case 'coordPick': return [K('rcl'), K(arg ? 'sd' : 'rp')];
        case 'mode': return [K('mode', 'shift'), K({ DEG: 'd3', RAD: 'd4', GRD: 'd5', GRAD: 'd5' }[arg.to])];
        case 'fix': return arg.to === null ? [K('mode', 'shift'), K('d8'), K('d1')] : [K('mode', 'shift'), K('d6'), K('d' + arg.to)];
        case 'eq': return [K('eq')];
        case 'clear': return [K('ac')];
      }
      return null;
    }
  };
  function translate(seq) { return G.CalcInfix.translate(seq, SPEC); }

  /* ---------- faceplate ---------- */
  var NUMK = { d0: 1, d1: 1, d2: 1, d3: 1, d4: 1, d5: 1, d6: 1, d7: 1, d8: 1, d9: 1, dot: 1, ee: 1, ans: 1, eq: 1, mul: 1, div: 1, add: 1, sub: 1 };
  function cls(id) { return id === 'del' || id === 'ac' ? 'n99-kgreen' : NUMK[id] ? 'n99-knum' : 'n99-kfn'; }
  function cell(id) {
    var k = KEYS[id], aria = k[0] + (k[1] ? ', SHIFT ' + k[1] : '') + (k[2] ? ', ALPHA ' + k[2] : '');
    return '<div class="n99-cell n99-c-' + id + '"><span class="n99-lab" aria-hidden="true"><span class="n99-sh">' + esc(k[1]) + '</span><span class="n99-al">' + esc(k[2]) + '</span></span>' +
      '<button type="button" class="ti-k ' + cls(id) + '" data-k="' + id + '" aria-label="' + esc(aria) + '">' + esc(k[0]) + '</button></div>';
  }
  /* the round keys carry their names above them: SHIFT in yellow, ALPHA in red, MODE with SETUP, ON */
  var RLAB = { shift: '<span class="n99-sh">SHIFT</span>', alpha: '<span class="n99-al">ALPHA</span>', mode: 'MODE <span class="n99-sh">SETUP</span>', on: 'ON' };
  function round(id) {
    var k = KEYS[id];
    return '<div class="n99-rcell n99-rc-' + id + '"><span class="n99-rlab" aria-hidden="true">' + RLAB[id] + '</span>' +
      '<button type="button" class="ti-k n99-round" data-k="' + id + '" aria-label="' + esc(k[0] + (k[1] ? ', SHIFT ' + k[1] : '')) + '"></button></div>';
  }
  function faceHtml() {
    var h = '<div class="ti-keys n99-face"><div class="n99-top">';
    h += round('shift') + round('alpha');
    h += '<div class="n99-pad" role="group" aria-label="Cursor keys"><button type="button" class="sh-ar n99-ar n99-up" data-k="up" aria-label="Up">▲</button>' +
      '<button type="button" class="sh-ar n99-ar n99-lt" data-k="lt" aria-label="Left">◄</button><span class="n99-hub" aria-hidden="true"></span>' +
      '<button type="button" class="sh-ar n99-ar n99-rt" data-k="rt" aria-label="Right">►</button><button type="button" class="sh-ar n99-ar n99-dn" data-k="dn" aria-label="Down">▼</button></div>';
    h += round('mode') + round('on');
    h += cell('calc') + cell('integ') + cell('inv') + cell('logab');
    h += '</div><div class="n99-fn">';
    for (var r = 0; r < 3; r++) ROWS[r].forEach(function (id) { h += cell(id); });
    h += '</div><div class="n99-num">';
    for (var s = 3; s < ROWS.length; s++) ROWS[s].forEach(function (id) { h += cell(id); });
    return h + '</div></div>';
  }
  function screenHtml() {
    return '<div class="n99-head"><div class="n99-brand"><span class="n99-name">Ferralith N-99</span><span class="n99-solar" aria-hidden="true"></span></div>' +
      '<div class="ti-lcd n99-lcd"><div class="n99-ind" aria-hidden="true"></div><div class="n99-in" aria-hidden="true"></div><div class="n99-out" aria-hidden="true"></div>' +
      '<span class="ti-main" hidden></span><span class="ti-exp" hidden></span></div></div>';
  }
  var IND = [['shift', 'S'], ['alpha', 'A'], ['M', 'M'], ['STO', 'STO'], ['RCL', 'RCL'], ['STAT', 'STAT'], ['CMPLX', 'CMPLX'], ['MAT', 'MAT'], ['VCT', 'VCT'], ['angle', null], ['FIX', 'FIX'], ['SCI', 'SCI'], ['Math', 'Math'], ['Disp', 'Disp']];
  function paint(root, d) {
    var lcd = root.querySelector('.n99-lcd');
    if (!lcd) return;
    lcd.classList.toggle('is-off', !!d.off);
    var h = '';
    if (!d.off) {
      IND.forEach(function (it) {
        var on = it[1] === null ? true : !!(d.ind && d.ind[it[0]]);
        var txt = it[1] === null ? (d.ind && d.ind.angle) || 'D' : it[1];
        h += '<span class="' + (on ? 'on' : '') + (it[0] === 'Math' ? ' n99-math' : '') + '">' + esc(txt) + '</span>';
      });
      h += '<span class="n99-hist ' + (d.ind && d.ind.hist ? 'on' : '') + '">▲▼</span>';
    }
    root.querySelector('.n99-ind').innerHTML = h;
    var inEl = root.querySelector('.n99-in'), outEl = root.querySelector('.n99-out');
    if (d.menu) {
      inEl.innerHTML = (d.menu.head ? '<div class="n99-mh">' + esc(d.menu.head) + '</div>' : '') + '<div class="n99-menu' + (d.menu.wide ? ' n99-menu1' : '') + '">' + d.menu.items.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>';
      outEl.innerHTML = '';
      lcd.classList.add('is-menu');
      return;
    }
    lcd.classList.remove('is-menu');
    lcd.classList.toggle('is-solve', !!d.solve);
    lcd.classList.toggle('is-editor', !!d.editor);
    inEl.innerHTML = d.inHtml || '';
    outEl.innerHTML = d.outHtml || '';
    var main = root.querySelector('.n99-lcd .ti-main');
    if (main) main.textContent = d.main || '';
  }
  var SHL = { shift: 'SHIFT', alpha: 'ALPHA' };
  function label(t) {
    var k = KEYS[t.key];
    if (!k) return t.key;
    if (t.shift === 'shift' && k[1]) return k[1];
    if (t.shift === 'alpha' && k[2]) return k[2];
    return k[0];
  }
  function kind(t) {
    if (t.key === 'shift' || t.key === 'alpha') return '2nd';
    if (t.shift) return 'fn';
    if (/^d[0-9]$/.test(t.key) || t.key === 'dot' || t.key === 'neg') return 'num';
    if ({ add: 1, sub: 1, mul: 1, div: 1, eq: 1, ac: 1 }[t.key]) return 'op';
    return 'fn';
  }
  var KB = {
    '0': 'd0', '1': 'd1', '2': 'd2', '3': 'd3', '4': 'd4', '5': 'd5', '6': 'd6', '7': 'd7', '8': 'd8', '9': 'd9', '.': 'dot',
    '+': 'add', '-': 'sub', '*': 'mul', '/': 'div', '^': 'pow', '(': 'lp', ')': 'rp', Enter: 'eq', '=': 'eq',
    Backspace: 'del', Delete: 'del', Escape: 'ac', ArrowLeft: 'lt', ArrowRight: 'rt', ArrowUp: 'up', ArrowDown: 'dn'
  };
  var plugin = {
    id: 'fx991esplusc', name: 'Ferralith N-99', short: 'N-99', logic: 'algebraic',
    start: [K('ac'), K('ac')],
    sub: { pre: 'Start with ', post: ' in COMP mode with D on the screen.' },
    label: label, kind: kind, translate: translate,
    newCalc: function () { return new Calc(); },
    examIntro: 'Use the Ferralith N-99 in COMP mode with Deg set.',
    screenHtml: screenHtml, faceHtml: faceHtml, paint: paint,
    faceLabel: function (id) { return KEYS[id] ? KEYS[id][0] : id; },
    help: 'Keyboard: digits, + − × ÷ ^ ( ), Enter for =, Backspace for DEL, Esc for AC, arrow keys for the cursor. Fractions, roots, powers, ∫, d/dx, Σ and Π are drawn as written. S⇔D steps through the fraction, the recurring decimal and the decimal. CALC asks for each variable, SHIFT CALC solves for X. MODE chooses COMP, CMPLX, STAT, BASE-N, EQN, MATRIX, TABLE, VECTOR, INEQ, VERIF or DIST.',
    ind: IND, keyboard: KB, shiftLabels: SHL
  };
  function hook() {
    if (G.CalcKit && G.CalcKit.register && G.CalcInfix) { G.CalcKit.register(plugin); return true; }
    return false;
  }
  if (!hook() && G.document) G.document.addEventListener('DOMContentLoaded', hook);
  return { Calc: Calc, KEYS: KEYS, translate: translate, SPEC: SPEC, plugin: plugin, Err: Err, exactParts: exactParts };
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined' && module.exports) module.exports = FerralithN99;
