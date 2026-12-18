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
  var MATH = 'Math ERROR', SYNTAX = 'Syntax ERROR', ARG = 'Argument ERROR';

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
  function add(a, b) { return V(a.v + b.v, exAdd(a.x, b.x), a.dms || b.dms); }
  function neg(a) { return V(-a.v, exScale(a.x, [-1, 1]), a.dms); }
  function sub(a, b) { return add(a, neg(b)); }
  function mul(a, b) { return V(a.v * b.v, exMul(a.x, b.x), (a.dms && !b.dms) || (b.dms && !a.dms)); }
  function div(a, b) {
    if (b.v === 0) throw new Err(MATH);
    return V(a.v / b.v, exDiv(a.x, b.x), a.dms && !b.dms);
  }
  function isIntV(a) { return Math.abs(a.v - Math.round(a.v)) < 1e-9 && Math.abs(a.v) < 1e15; }
  function powi(a, n) {
    if (n === 0) { if (a.v === 0) throw new Err(MATH); return vint(1); }
    var r = vint(1), b = a, k = Math.abs(n);
    if (k > 64) return null;
    for (var i = 0; i < k; i++) r = mul(r, b);
    return n < 0 ? div(vint(1), r) : r;
  }
  function pow(a, b) {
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
  function sqrtv(a) { if (a.v < 0) throw new Err(MATH); return V(Math.sqrt(a.v), exSqrt(a.x)); }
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
    var ks = Object.keys(x.s).map(Number).sort(function (a, b) { return b - a; });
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
    frac: 2, mixed: 3, sqrt: 1, cbrt: 1, root: 2, pow: 1, sq: 0, tenpow: 1, epow: 1, logab: 2, abs: 1, ee: 1
  };
  function ch(a, t) { return { k: 'ch', a: a, t: t === undefined ? a : t }; }
  function tpl(a) { var s = []; for (var i = 0; i < TPL[a]; i++) s.push([]); return { k: 'tpl', a: a, s: s }; }
  var FNT = {
    sin: 'sin(', cos: 'cos(', tan: 'tan(', asin: 'sin⁻¹(', acos: 'cos⁻¹(', atan: 'tan⁻¹(',
    sinh: 'sinh(', cosh: 'cosh(', tanh: 'tanh(', asinh: 'sinh⁻¹(', acosh: 'cosh⁻¹(', atanh: 'tanh⁻¹(',
    log: 'log(', ln: 'ln(', pol: 'Pol(', rec: 'Rec(', gcd: 'GCD(', lcm: 'LCM(', int: 'Int(', intg: 'Intg(', ranint: 'RanInt#(', rnd: 'Rnd(',
    sqrtl: '√(', cbrtl: '∛(', tenl: '10^(', expl: 'e^(', absl: 'Abs(', powl: '^(', rootl: 'ˣ√('
  };
  var POST = { x2: '²', x3: '³', xinv: '⁻¹', fact: '!', pct: '%', dmsm: '°', ru: 'ʳ', gu: 'ᵍ', du: '°' };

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
      v = op === '+' ? add(v, r) : sub(v, r);
    }
    return v;
  };
  P.prototype.prod = function () {
    var v = this.perm();
    while (this.at('×') || this.at('÷') || this.at('÷R')) {
      var op = this.next().a, r = this.perm();
      if (op === '×') v = mul(v, r);
      else if (op === '÷') v = div(v, r);
      else v = this.c.divR(v, r);
    }
    return v;
  };
  P.prototype.perm = function () {
    var v = this.impl();
    while (this.at('nPr') || this.at('nCr')) {
      var op = this.next().a;
      v = comb(v, this.impl(), op === 'nPr');
    }
    return v;
  };
  function startsValue(t) {
    if (!t) return false;
    if (t.k === 'tpl') return t.a !== 'pow' && t.a !== 'sq';
    return /^[0-9.]$/.test(t.a) || t.a === '(' || t.a === 'π' || t.a === 'e' || t.a === 'Ans' || t.a === 'PreAns' || t.a === 'Ran#' || t.a === 'var' || t.a === 'fn';
  }
  /* implied multiplication binds tighter than nPr, × and ÷ */
  P.prototype.impl = function () {
    var v = this.neg();
    while (startsValue(this.peek())) v = mul(v, this.neg());
    return v;
  };
  P.prototype.neg = function () {
    if (this.at('(−)')) { this.next(); return neg(this.neg()); }
    return this.lfrac();
  };
  /* fractions keyed on one line: a⌟b or a⌟b⌟c */
  P.prototype.lfrac = function () {
    var a = this.post();
    if (!this.at('⌟')) return a;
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
      switch (t.a) {
        case 'x2': v = pow(v, vint(2)); break;
        case 'x3': v = pow(v, vint(3)); break;
        case 'xinv': v = div(vint(1), v); break;
        case 'fact': v = fact(v); break;
        case 'pct': v = div(v, vint(100)); break;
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
      if ((parts[0] + fr).replace(/^0+/, '').length > 15) v = V(parseFloat(s));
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
      }
      throw new Err(SYNTAX);
    }
    this.next();
    switch (t.a) {
      case 'π': return V(Math.PI, { p: [1, 1] });
      case 'e': return V(Math.E);
      case 'Ans': return c.ansV;
      case 'PreAns': return c.preV;
      case 'Ran#': return VQ(q(Math.floor(c.random() * 1000), 1000));
      case 'var': return c.mem[t.v];
      case '(': { var v = this.sum(); this.close(); return v; }
      case 'fn': return c.fn(t.f, this.args());
    }
    throw new Err(SYNTAX);
  };

  /* ---------- the calculator ---------- */
  function Calc() { this.reset('all'); }
  var C = Calc.prototype;
  C.reset = function (what) {
    if (what === 'all' || what === 'setup') {
      this.set = { io: 'math', angle: 'Deg', fix: null, sci: null, norm: 1, frac: 'dc', rdec: false, comma: false };
      this.mode = 'COMP';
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
  C.fn = function (f, a) {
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
        var cx = mul(a[0], this.fn('cos', [a[1]])), sy = mul(a[0], this.fn('sin', [a[1]]));
        this.mem.X = cx; this.mem.Y = sy;
        return { v: cx.v, x: cx.x, pair: ['X=', 'Y=', cx, sy] };
      }
      case 'gcd': case 'lcm': {
        two();
        if (!isIntV(a[0]) || !isIntV(a[1])) throw new Err(MATH);
        var g = gcd(Math.round(a[0].v), Math.round(a[1].v));
        return f === 'gcd' ? vint(g) : vint(Math.abs(Math.round(a[0].v) * Math.round(a[1].v)) / g);
      }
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
  C.execute = function (approx) {
    var row = this.root;
    if (!row.length) { if (this.hist.length) { this.root = JSON.parse(JSON.stringify(this.hist[this.hist.length - 1].row)); row = this.root; } else return; }
    var sto = this.pendingSto;
    this.pendingSto = null;
    try {
      var v = this.evalRow(row);
      if (sto) this.mem[sto] = V(v.v, v.x, v.dms);
      this.preV = this.ansV;
      this.ansV = V(v.v, v.x, v.dms);
      this.res = { v: v, approx: !!approx, shown: approx || !v.x ? 'dec' : 'exact', dms: v.dms, eng: null, sto: sto, pair: v.pair || null, factors: null };
      if (this.set.io === 'line') {
        /* linear display: a fraction answer only when the entry has a fraction and no decimal point */
        var hasFrac = false, hasDot = false;
        (function walk(rw) { rw.forEach(function (it) { if (it.k === 'tpl') { if (it.a === 'frac' || it.a === 'mixed') hasFrac = true; it.s.forEach(walk); } else if (it.a === '⌟') hasFrac = true; else if (it.a === '.') hasDot = true; }); })(row);
        var lp = v.x && exactParts(v.x, true);
        if (!(hasFrac && !hasDot && lp && lp.kind === 'q')) this.res.shown = 'dec';
      }
      this.hist.push({ row: JSON.parse(JSON.stringify(row)), res: this.res });
      if (this.hist.length > 20) this.hist.shift();
      this.editing = false;
      this.view = null;
      this.path = []; this.i = row.length;
    } catch (e) {
      if (!(e instanceof Err)) throw e;
      this.err = e.name;
    }
  };
  C.startNew = function (keepAns) {
    this.root = keepAns ? [ch('Ans')] : [];
    this.path = []; this.i = this.root.length;
    this.res = null; this.editing = true; this.view = null;
  };
  /* a key that types something: after a result it starts a new entry (an operator first puts Ans in front) */
  var OPFIRST = { '+': 1, '−': 1, '×': 1, '÷': 1, x2: 1, x3: 1, xinv: 1, fact: 1, pct: 1, nPr: 1, nCr: 1, '÷R': 1, powl: 1, rootl: 1, dmsm: 1 };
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
  C.toggleSD = function () {
    var r = this.res;
    if (!r || r.pair || r.factors) return;
    if (r.dms) { r.dms = false; r.shown = 'dec'; return; }
    if (r.shown === 'exact') { r.shown = 'dec'; return; }
    if (r.v.x && exactParts(r.v.x, this.set.frac === 'dc')) { if (this.set.io === 'math' || exactParts(r.v.x, true).kind === 'q') r.shown = 'exact'; return; }
    /* a decimal with a short fraction form */
    for (var d = 2; d <= 10000; d++) {
      var n = Math.round(r.v.v * d);
      if (Math.abs(n / d - r.v.v) < 1e-13 * Math.max(1, Math.abs(r.v.v))) { r.v = VQ(q(n, d)); r.shown = 'exact'; return; }
    }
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
    table: [['1:f(x)', '2:f(x),g(x)']],
    disp: [['1:Dot', '2:Comma']]
  };
  C.openMenu = function (id, extra) { this.menu = { id: id, page: 0, extra: extra || null }; };
  C.menuKey = function (id) {
    var m = this.menu;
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
    if (id === 'ac') { this.menu = null; return; }
    if (id === 'dn' && MENUS[m.id].length > m.page + 1) { m.page++; return; }
    if (id === 'up' && m.page > 0) { m.page--; return; }
    if (!/^d[1-9]$/.test(id)) return;
    var k = +id.slice(1);
    if (k > MENUS[m.id][m.page].length) return;
    this.menu = null;
    this.choose(m.id, m.page, k, m.extra);
  };
  C.choose = function (id, page, k, extra) {
    var st = this.set;
    switch (id) {
      case 'mode':
        if (page === 0) this.mode = ['COMP', 'CMPLX', 'STAT', 'BASE-N', 'EQN', 'MATRIX', 'TABLE', 'VECTOR'][k - 1];
        else this.mode = ['INEQ', 'VERIF', 'DIST'][k - 1];
        this.hist = []; this.preV = vint(0); this.clearEntry();
        return;
      case 'setup':
        if (page === 0) {
          if (k === 1) { this.openMenu('mthio'); return; }
          if (k === 2) { st.io = 'line'; this.hist = []; this.clearEntry(); return; }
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
      case 'mthio': st.io = 'math'; st.lineOut = k === 2; this.hist = []; this.clearEntry(); return;
      case 'hyp': this.type({ k: 'ch', a: 'fn', f: ['sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh'][k - 1], t: FNT[['sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh'][k - 1]] }); return;
      case 'drg': this.type(ch(['du', 'ru', 'gu'][k - 1], ['°', 'ʳ', 'ᵍ'][k - 1])); return;
      case 'clr': this.openMenu('reset', ['setup', 'memory', 'all'][k - 1]); return;
      case 'onoff': if (extra === 'rdec') st.rdec = k === 1; else st.statFreq = k === 1; return;
      case 'cmplx': st.cmplx = k === 1 ? 'a+bi' : 'r∠θ'; return;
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
  C.mathTpl = function (a, line) {
    if (this.set.io === 'math') this.type(tpl(a));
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
        if (this.set.io === 'math') this.type(tpl('pow')); else this.type(ch('powl', '^('));
        return;
      case 'logab':
        if (this.set.io === 'math') this.type(tpl('logab')); else this.type(fnItem('log'));
        return;
      case 'ee':
        if (this.set.io === 'math') this.type(tpl('ee')); else this.type(ch('E'));
        return;
      case 'rcl': this.rclWait = true; return;
      case 'eng': this.eng(-3); return;
      case 'sd': if (this.done()) this.toggleSD(); return;
      case 'mplus': this.memAdd(1); return;
      case 'mode': this.openMenu('mode'); return;
      case 'del':
        if (this.done()) { this.editing = true; this.res = null; }
        this.del(); return;
      case 'ac': this.startNew(false); this.res = null; this.prompt = null; return;
      case 'eq':
        if (this.done() && this.res.factors) { this.res.factors = null; return; }
        this.execute(false); return;
      case 'lt': case 'rt':
        if (this.done()) { this.editing = true; this.res = null; this.path = []; this.i = id === 'lt' ? this.root.length : 0; return; }
        if (id === 'lt') this.left(); else this.right();
        return;
      case 'up': case 'dn':
        if (this.editing && this.root.length && this.vert(id === 'dn' ? 1 : -1)) return;
        this.scroll(id === 'up' ? -1 : 1);
        return;
      case 'calc': case 'integ': return;
    }
  };
  C.shifted = function (id) {
    switch (id) {
      case 'mode': this.openMenu('setup'); return;
      case 'ac': this.off = true; return;
      case 'inv': this.type(ch('fact', '!')); return;
      case 'frac': if (this.set.io === 'math') this.type(tpl('mixed')); else this.type(ch('⌟')); return;
      case 'sqrt': this.mathTpl('cbrt', fnItem('cbrtl')); return;
      case 'sq': this.type(ch('x3', '³')); return;
      case 'pow': if (this.set.io === 'math') this.type(tpl('root')); else this.type(ch('rootl', 'ˣ√(')); return;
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
    if (r.dms) { var d = fmtDMS(v.v); return { main: d, exp: '', html: esc(d) }; }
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
  C.ind = function () {
    var st = this.set;
    return {
      shift: this.shift, alpha: this.alpha, M: this.mem.M.v !== 0, STO: !!this.storing, RCL: !!this.rclWait,
      STAT: this.mode === 'STAT', CMPLX: this.mode === 'CMPLX', MAT: this.mode === 'MATRIX', VCT: this.mode === 'VECTOR',
      angle: st.angle.charAt(0), FIX: st.fix !== null, SCI: st.sci !== null, Math: st.io === 'math',
      hist: this.hist.length > 0 && (this.done() || this.view !== null)
    };
  };
  C.menuText = function (m) {
    if (m.id === 'fix') return { head: 'Fix 0~9?', items: [] };
    if (m.id === 'sci') return { head: 'Sci 0~9?', items: [] };
    if (m.id === 'norm') return { head: 'Norm 1~2?', items: [] };
    if (m.id === 'reset') return { head: ({ setup: 'Reset Setup?', memory: 'Clear Memory?', all: 'Reset All?' })[m.extra], items: ['[=] :Yes', '[AC] :Cancel'] };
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
    if (this.recall) {
      var rv = this.result({ v: this.mem[this.recall], shown: this.mem[this.recall].x ? 'exact' : 'dec' });
      return { main: rv.main, exp: rv.exp, ind: ind, top: this.recall + '=', inHtml: esc(this.recall) + '=', outHtml: rv.html };
    }
    var math = this.set.io === 'math';
    var inHtml = math ? this.rowHtml(this.root, this.done() ? null : this.path, 0) : this.lineHtml();
    var top = this.lineText(this.root);
    if (this.res && this.done()) {
      var r = this.result(this.res), extra = '';
      if (this.res.sto) { inHtml += '<span class="nk">→' + esc(this.res.sto) + '</span>'; top += '→' + this.res.sto; }
      if (this.res.mplus) { extra = this.res.mplus > 0 ? 'M+' : 'M−'; inHtml += '<span class="nk"> ' + extra + '</span>'; top += ' ' + extra; }
      return { main: r.main, exp: r.exp, ind: ind, top: top, inHtml: inHtml, outHtml: r.html, result: true, pair: r.pair || null };
    }
    return { main: '', exp: '', ind: ind, top: top, inHtml: inHtml || (math ? '' : ''), outHtml: '', editing: true };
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
  var IND = [['shift', 'S'], ['alpha', 'A'], ['M', 'M'], ['STO', 'STO'], ['RCL', 'RCL'], ['STAT', 'STAT'], ['CMPLX', 'CMPLX'], ['MAT', 'MAT'], ['VCT', 'VCT'], ['angle', null], ['FIX', 'FIX'], ['SCI', 'SCI'], ['Math', 'Math']];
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
      inEl.innerHTML = (d.menu.head ? '<div class="n99-mh">' + esc(d.menu.head) + '</div>' : '') + '<div class="n99-menu">' + d.menu.items.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>';
      outEl.innerHTML = '';
      lcd.classList.add('is-menu');
      return;
    }
    lcd.classList.remove('is-menu');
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
    help: 'Keyboard: digits, + − × ÷ ^ ( ), Enter for =, Backspace for DEL, Esc for AC, arrow keys for the cursor. Fractions, roots and powers are drawn as written. S⇔D switches an exact answer and its decimal.',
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
