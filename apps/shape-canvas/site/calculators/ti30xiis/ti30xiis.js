/* Ferralith S-32: a two-line scientific calculator. The top line holds the entry as it is written, the bottom line
   the result. Entries are worked out in this order of operations when ENTER is pressed:
   1 brackets, 2 functions written before their argument (they open a bracket), 3 fractions, 4 functions written
   after their argument (x², x⁻¹, !, %, angle marks), 5 powers and roots, 6 negation, 7 nPr and nCr,
   8 × ÷ and implied multiplication, 9 + −, 10 conversions (F◄►D, Ab/c◄►d/e, ►DMS). ENTER closes open brackets.
   Memories A to E, Ans, history (▲ ▼), menus (◄ ► to move, ENTER to choose, CLEAR to leave), constant K,
   one- and two-variable statistics with frequencies, fractions kept exact, FIX, FLO/SCI/ENG, DEG/RAD/GRD.
   The module registers itself with CalcKit when the kit is on the page. */
var FerralithS32 = (function (G) {
  'use strict';

  /* ---------- keys: id, face, 2nd label ---------- */
  var KEYS = {
    '2nd': ['2nd', ''], drg: ['DRG', 'SCI/ENG'], del: ['DEL', 'INS'], lt: ['◄', ''], rt: ['►', ''], up: ['▲', ''], dn: ['▼', ''],
    log: ['LOG', '10ˣ'], prb: ['PRB', 'F◄►D'], ang: ['°\'"', 'R◄►P'],
    ln: ['LN', 'eˣ'], abc: ['Ab/c', 'Ab/c◄►d/e'], data: ['DATA', 'STAT'], statvar: ['STATVAR', 'EXIT STAT'], clear: ['CLEAR', ''],
    pi: ['π', 'HYP'], sin: ['SIN', 'SIN⁻¹'], cos: ['COS', 'COS⁻¹'], tan: ['TAN', 'TAN⁻¹'], div: ['÷', 'K'],
    pow: ['^', 'ˣ√'], inv: ['x⁻¹', 'EE'], lp: ['(', '%'], rp: [')', ','], mul: ['×', ''],
    sq: ['x²', '√'], d7: ['7', ''], d8: ['8', ''], d9: ['9', ''], sub: ['−', ''],
    memvar: ['MEMVAR', 'CLRVAR'], d4: ['4', ''], d5: ['5', ''], d6: ['6', ''], add: ['+', ''],
    sto: ['STO►', 'RCL'], d1: ['1', ''], d2: ['2', ''], d3: ['3', ''], enter: ['ENTER', '='],
    on: ['ON', 'OFF'], d0: ['0', 'RESET'], dot: ['.', 'FIX'], neg: ['(-)', 'ANS']
  };
  /* faceplate rows. The cursor pad sits beside the first two rows. */
  var LAYOUT = [
    ['2nd', 'drg', 'del'],
    ['log', 'prb', 'ang'],
    ['ln', 'abc', 'data', 'statvar', 'clear'],
    ['pi', 'sin', 'cos', 'tan', 'div'],
    ['pow', 'inv', 'lp', 'rp', 'mul'],
    ['sq', 'd7', 'd8', 'd9', 'sub'],
    ['memvar', 'd4', 'd5', 'd6', 'add'],
    ['sto', 'd1', 'd2', 'd3', 'enter'],
    ['on', 'd0', 'dot', 'neg']
  ];

  /* ---------- numbers ---------- */
  var MAXD = 1000;
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function sig13(v) { return (v === 0 || !isFinite(v)) ? v : Number(v.toPrecision(13)); }
  function isInt(v) { return isFinite(v) && Math.abs(v - Math.round(v)) < 1e-9 && Math.abs(v) < 1e15; }
  function Err(name) { this.name = name; }
  /* a value: v the number, q an exact fraction [n, d] while the calculation stays exact, fr when a fraction
     was keyed (the result is then shown as a fraction when it fits) */
  function num(v) { return { v: v, q: isInt(v) ? [Math.round(v), 1] : null, fr: false }; }
  function check(v) {
    if (isNaN(v)) throw new Err('DOMAIN');
    if (!isFinite(v) || Math.abs(v) >= 1e100) throw new Err('OVERFLOW');
    return Math.abs(v) < 1e-99 ? 0 : v;
  }
  function rat(n, d, fr) {
    if (d === 0) throw new Err('DIVIDE BY 0');
    if (d < 0) { n = -n; d = -d; }
    var g = gcd(n, d);
    n /= g; d /= g;
    check(n / d);
    if (Math.abs(n) > 9e15 || d > 9e15) return { v: n / d, q: null, fr: fr !== false };
    return { v: n / d, q: [n, d], fr: fr !== false };
  }
  function fv(v, fr) { var r = num(check(sig13(v))); r.fr = !!fr; return r; }
  function negate(x) { return x.q ? rat(-x.q[0], x.q[1], x.fr) : fv(-x.v, x.fr); }
  function arith(op, a, b) {
    var fr = a.fr || b.fr;
    if (a.q && b.q) {
      var an = a.q[0], ad = a.q[1], bn = b.q[0], bd = b.q[1], r;
      if (op === '+') r = [an * bd + bn * ad, ad * bd];
      else if (op === '-') r = [an * bd - bn * ad, ad * bd];
      else if (op === '×') r = [an * bn, ad * bd];
      else { if (bn === 0) throw new Err('DIVIDE BY 0'); r = [an * bd, ad * bn]; }
      if (Math.abs(r[0]) < 9e15 && Math.abs(r[1]) < 9e15) return rat(r[0], r[1], fr);
    }
    var v;
    if (op === '+') v = a.v + b.v;
    else if (op === '-') v = a.v - b.v;
    else if (op === '×') v = a.v * b.v;
    else { if (b.v === 0) throw new Err('DIVIDE BY 0'); v = a.v / b.v; }
    return fv(v, fr);
  }
  function powv(a, b) {
    if (a.v === 0 && b.v === 0) throw new Err('DOMAIN');
    if (a.v === 0 && b.v < 0) throw new Err('DIVIDE BY 0');
    if (a.v < 0 && !isInt(b.v)) throw new Err('DOMAIN');
    if (a.q && isInt(b.v) && Math.abs(b.v) <= 60) {
      var k = Math.round(b.v), n = Math.pow(a.q[0], Math.abs(k)), d = Math.pow(a.q[1], Math.abs(k));
      if (Math.abs(n) < 9e15 && d < 9e15) return k >= 0 ? rat(n, d, a.fr || b.fr) : rat(d, n, a.fr || b.fr);
    }
    return fv(Math.pow(a.v, b.v), a.fr || b.fr);
  }
  /* y ˣ√ x: the y-th root of x */
  function rootv(y, x) {
    if (y.v === 0) throw new Err('DOMAIN');
    if (x.v < 0) {
      if (!(isInt(y.v) && Math.abs(Math.round(y.v)) % 2 === 1)) throw new Err('DOMAIN');
      return fv(-Math.pow(-x.v, 1 / y.v));
    }
    var r = Math.pow(x.v, 1 / y.v), rr = Math.round(r);
    if (Math.abs(r - rr) < 1e-9 && Math.abs(Math.pow(rr, y.v) - x.v) < 1e-9 * Math.max(1, Math.abs(x.v))) r = rr;
    return fv(r);
  }
  function fact(v) {
    if (!isInt(v) || v < 0 || v > 69) throw new Err('DOMAIN');
    var r = 1;
    for (var i = 2; i <= Math.round(v); i++) r *= i;
    return fv(r);
  }
  function comb(n, r, perm) {
    if (!isInt(n) || !isInt(r) || n < 0 || r < 0) throw new Err('DOMAIN');
    n = Math.round(n); r = Math.round(r);
    if (r > n) return num(0);
    var p = 1, i;
    if (perm) { for (i = 0; i < r; i++) p *= n - i; }
    else { r = Math.min(r, n - r); for (i = 1; i <= r; i++) p = p * (n - r + i) / i; p = Math.round(p); }
    return fv(p);
  }

  /* ---------- display ---------- */
  var SEP_U = 'u', SEP_F = '⌟';
  function digitsOf(s) { return s.replace(/[^0-9]/g, '').length; }
  function stripZeros(s) { return s.indexOf('.') >= 0 ? s.replace(/0+$/, '') : s; }
  function noLead(s) { return s.replace(/^(-?)0\./, '$1.'); }
  function pad2(e) { var a = Math.abs(e); return (e < 0 ? '-' : '') + (a < 10 ? '0' : '') + a; }
  function fmtSciAt(v, e, fix) {
    var m = v / Math.pow(10, e), intDigits = Math.max(1, Math.floor(Math.log10(Math.abs(m) || 1)) + 1);
    var dec = fix !== null ? Math.min(fix, 10 - intDigits) : 10 - intDigits;
    var s = m.toFixed(Math.max(0, dec));
    if (fix === null) s = stripZeros(s);
    if (s.indexOf('.') < 0) s += '.';
    return { main: s, exp: pad2(e) };
  }
  function fmtSci(v, fix, eng) {
    var a = Math.abs(v), e = a === 0 ? 0 : Math.floor(Math.log10(a));
    if (eng) e = Math.floor(e / 3) * 3;
    var out = fmtSciAt(v, e, fix);
    if (Math.abs(parseFloat(out.main)) >= (eng ? 1000 : 10)) out = fmtSciAt(v, e + (eng ? 3 : 1), fix);
    return out;
  }
  function fmtFlo(v, fix) {
    var a = Math.abs(v);
    if (a !== 0 && (a >= 9999999999.5 || a < 1e-9)) return fmtSci(v, fix, false);
    var k = a >= 1 ? Math.floor(Math.log10(a)) + 1 : 0, dec = Math.max(0, 10 - k);
    if (fix !== null) dec = Math.min(dec, fix);
    var s = v.toFixed(dec);
    if (digitsOf(noLead(s)) > 10) s = v.toFixed(Math.max(0, dec - 1));
    if (fix === null) s = stripZeros(s);
    if (s.indexOf('.') < 0) s += '.';
    if (/^-?0*\.0*$/.test(s)) s = fix === null ? '0.' : s.replace(/^-/, '');
    return { main: s === '0.' ? s : noLead(s), exp: '' };
  }
  /* exact results that fit the screen: a whole number up to 3 digits in a mixed number, a numerator up to
     6 digits in a simple fraction, a denominator up to 1000 */
  function fracText(q, improper) {
    var n = q[0], d = q[1], sg = n < 0 ? '-' : '';
    n = Math.abs(n);
    if (d === 1 || d > MAXD) return null;
    if (improper || n < d) return n > 999999 ? null : sg + n + SEP_F + d;
    var w = Math.floor(n / d), r = n - w * d;
    if (w > 999) return n > 999999 ? null : sg + n + SEP_F + d;
    return sg + w + SEP_U + r + SEP_F + d;
  }
  /* a decimal as a fraction with a denominator up to 1000, when one matches the decimal to 10 digits */
  function toFrac(v) {
    for (var d = 1; d <= MAXD; d++) {
      var n = Math.round(v * d);
      if (Math.abs(n / d - v) <= 5e-11 * Math.max(1, Math.abs(v))) return [n, d];
    }
    return null;
  }
  function fmtDMS(v) {
    var sg = v < 0 ? '-' : '', a = Math.abs(v), t = Math.round(a * 360000);
    var d = Math.floor(t / 360000), rem = t - d * 360000, m = Math.floor(rem / 6000);
    rem -= m * 6000;
    var s = rem / 100;
    return sg + d + '°' + m + '\'' + (s % 1 ? s.toFixed(2).replace(/0+$/, '') : String(s)) + '"';
  }

  /* ---------- entry tokens ---------- */
  /* each token is one place for the cursor, and .t is what the top line shows */
  var FN = {
    sin: 'sin(', cos: 'cos(', tan: 'tan(', asin: 'sin⁻¹(', acos: 'cos⁻¹(', atan: 'tan⁻¹(',
    sinh: 'sinh(', cosh: 'cosh(', tanh: 'tanh(', asinh: 'sinh⁻¹(', acosh: 'cosh⁻¹(', atanh: 'tanh⁻¹(',
    log: 'log(', ln: 'ln(', tenx: '10^(', ex: 'e^(', sqrt: '√(',
    rpr: 'R►Pr(', rpt: 'R►Pθ(', prx: 'P►Rx(', pry: 'P►Ry(', randi: 'RANDI(', xp: 'x\'(', yp: 'y\'('
  };
  var POSTT = { sq: '²', inv: '⁻¹', fact: '!', pct: '%', deg: '°', min: '\'', sec: '"', rad: 'r', grd: 'g' };
  var BIN = { add: '+', sub: '−', mul: '×', div: '÷', pow: '^', root: 'ˣ√', npr: ' nPr ', ncr: ' nCr ' };
  var CONV = { fd: '►F◄►D', dc: '►Ab/c◄►d/e', dms: '►DMS' };
  var STATV = { n: 'n', mx: 'x̄', sx: 'Sx', px: 'σx', sumx: 'Σx', sumx2: 'Σx²', my: 'ȳ', sy: 'Sy', py: 'σy', sumy: 'Σy', sumy2: 'Σy²', sumxy: 'Σxy', a: 'a', b: 'b', r: 'r' };
  function tok(k, a) {
    if (/^[0-9.]$/.test(k)) return { k: 'dig', c: k, t: k };
    if (k === 'ee') return { k: 'ee', t: 'E' };
    if (k === 'neg') return { k: 'neg', t: '⁻' };
    if (k === 'fsep') return { k: 'fsep', t: SEP_F };
    if (k === 'usep') return { k: 'usep', t: SEP_U };
    if (k === 'lp') return { k: 'lp', t: '(' };
    if (k === 'rp') return { k: 'rp', t: ')' };
    if (k === 'comma') return { k: 'comma', t: ',' };
    if (k === 'pi') return { k: 'pi', t: 'π' };
    if (k === 'ans') return { k: 'ans', t: 'Ans' };
    if (k === 'rand') return { k: 'rand', t: 'rand' };
    if (k === 'var') return { k: 'var', a: a, t: a };
    if (k === 'stat') return { k: 'stat', a: a, t: STATV[a] };
    if (k === 'store') return { k: 'store', t: '→' };
    if (FN[k]) return { k: 'fn', a: k, t: FN[k] };
    if (POSTT[k]) return { k: 'post', a: k, t: POSTT[k] };
    if (BIN[k]) return { k: 'bin', a: k, t: BIN[k] };
    if (CONV[k]) return { k: 'conv', a: k, t: CONV[k] };
    throw new Error('S-32 token ' + k);
  }
  function text(toks) { return toks.map(function (t) { return t.t; }).join(''); }

  /* ---------- parser and evaluator ---------- */
  function Parser(calc, toks) { this.c = calc; this.t = toks; this.i = 0; this.depth = 0; }
  Parser.prototype.peek = function () { return this.t[this.i]; };
  Parser.prototype.at = function (k, a) { var t = this.t[this.i]; return !!t && t.k === k && (a === undefined || t.a === a); };
  Parser.prototype.next = function () { return this.t[this.i++]; };
  /* 9: + − */
  Parser.prototype.sum = function () {
    var v = this.prod();
    while (this.at('bin', 'add') || this.at('bin', 'sub')) {
      var op = this.next().a;
      v = arith(op === 'add' ? '+' : '-', v, this.prod());
    }
    return v;
  };
  /* 8: × ÷ and implied multiplication */
  function startsValue(t) { return !!t && (t.k === 'dig' || t.k === 'lp' || t.k === 'pi' || t.k === 'ans' || t.k === 'rand' || t.k === 'var' || t.k === 'stat' || t.k === 'fn'); }
  Parser.prototype.prod = function () {
    var v = this.perm();
    for (;;) {
      if (this.at('bin', 'mul') || this.at('bin', 'div')) { var op = this.next().a; v = arith(op === 'mul' ? '×' : '÷', v, this.perm()); }
      else if (startsValue(this.peek())) v = arith('×', v, this.perm());
      else return v;
    }
  };
  /* 7: nPr nCr */
  Parser.prototype.perm = function () {
    var v = this.neg();
    while (this.at('bin', 'npr') || this.at('bin', 'ncr')) {
      var op = this.next().a;
      v = comb(v.v, this.neg().v, op === 'npr');
    }
    return v;
  };
  /* 6: negation */
  Parser.prototype.neg = function () {
    if (this.at('neg')) { this.next(); return negate(this.neg()); }
    return this.pw();
  };
  /* 5: ^ and ˣ√, worked left to right. A negative exponent or index is keyed with (-) right after the key. */
  Parser.prototype.pw = function () {
    var v = this.post();
    while (this.at('bin', 'pow') || this.at('bin', 'root')) {
      var op = this.next().a, r;
      if (this.at('neg')) { this.next(); r = negate(this.post()); }
      else r = this.post();
      v = op === 'pow' ? powv(v, r) : rootv(v, r);
    }
    return v;
  };
  /* 4: functions written after their argument */
  Parser.prototype.post = function () {
    var v = this.atom(), c = this.c;
    while (this.at('post')) {
      var a = this.next().a;
      if (a === 'sq') v = powv(v, num(2));
      else if (a === 'inv') { if (v.v === 0) throw new Err('DIVIDE BY 0'); v = v.q ? rat(v.q[1], v.q[0], v.fr) : fv(1 / v.v, v.fr); }
      else if (a === 'fact') v = fact(v.v);
      else if (a === 'pct') v = arith('÷', v, num(100));
      else if (a === 'deg' || a === 'min' || a === 'sec') {
        /* d°m's": the parts are added as degrees, then given in the angle mode */
        var deg = a === 'deg' ? v.v : a === 'min' ? v.v / 60 : v.v / 3600;
        while (this.at('dig')) {
          var save = this.i, part = this.atomNum();
          if (this.at('post', 'min')) { this.next(); deg += part.v / 60; }
          else if (this.at('post', 'sec')) { this.next(); deg += part.v / 3600; }
          else { this.i = save; break; }
        }
        v = fv(c.fromUnit(deg, 'DEG'));
      }
      else if (a === 'rad') v = fv(c.fromUnit(v.v, 'RAD'));
      else if (a === 'grd') v = fv(c.fromUnit(v.v, 'GRD'));
    }
    return v;
  };
  /* a number as keyed: digits, a decimal point, E and an exponent, or a fraction a u b ⌟ c */
  Parser.prototype.atomNum = function () {
    var parts = [''], seps = [];
    while (this.at('dig') || this.at('fsep') || this.at('usep')) {
      var t = this.next();
      if (t.k === 'dig') parts[parts.length - 1] += t.c;
      else { seps.push(t.k); parts.push(''); }
    }
    if (seps.length) {
      parts.forEach(function (p) { if (!/^[0-9]+$/.test(p)) throw new Err('SYNTAX'); });
      var w = 0, n, d;
      if (seps.length === 1 && seps[0] === 'fsep') { n = +parts[0]; d = +parts[1]; }
      else if (seps.length === 2 && seps[0] === 'usep' && seps[1] === 'fsep') { w = +parts[0]; n = +parts[1]; d = +parts[2]; }
      else throw new Err('SYNTAX');
      if (d === 0) throw new Err('DIVIDE BY 0');
      return rat(w * d + n, d, true);
    }
    var s = parts[0];
    if ((s.match(/\./g) || []).length > 1 || s === '.') throw new Err('SYNTAX');
    var v = s === '' ? NaN : parseFloat(s);
    if (this.at('ee')) {
      this.next();
      var ng = false, e = '';
      if (this.at('neg')) { this.next(); ng = true; }
      while (this.at('dig') && /[0-9]/.test(this.peek().c)) e += this.next().c;
      if (e === '') throw new Err('SYNTAX');
      if (isNaN(v)) v = 1;
      v = v * Math.pow(10, (ng ? -1 : 1) * parseInt(e, 10));
    }
    if (isNaN(v)) throw new Err('SYNTAX');
    return fv(v);
  };
  /* a closing bracket, or the end of the entry (ENTER closes open brackets) */
  Parser.prototype.close = function () {
    if (this.at('rp')) this.next();
    else if (this.i < this.t.length) throw new Err('SYNTAX');
    this.depth--;
  };
  Parser.prototype.atom = function () {
    var t = this.peek(), c = this.c;
    if (!t) throw new Err('SYNTAX');
    if (t.k === 'dig' || t.k === 'ee') return this.atomNum();
    this.next();
    if (t.k === 'pi') return fv(Math.PI);
    if (t.k === 'ans') return c.ansV;
    if (t.k === 'rand') return fv(c.random());
    if (t.k === 'var') return c.memV[t.a];
    if (t.k === 'stat') return fv(c.statVar(t.a));
    if (t.k === 'lp' || t.k === 'fn') {
      if (++this.depth > 23) throw new Err('SYNTAX');
      var list = [this.sum()];
      while (this.at('comma')) { this.next(); list.push(this.sum()); }
      this.close();
      if (t.k === 'lp') { if (list.length !== 1) throw new Err('SYNTAX'); return list[0]; }
      return c.fn(t.a, list);
    }
    throw new Err('SYNTAX');
  };

  /* ---------- the calculator ---------- */
  var MENUS = {
    drg: { items: ['DEG', 'RAD', 'GRD'] },
    sci: { items: ['FLO', 'SCI', 'ENG'] },
    fix: { items: ['F', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9'], tight: true },
    prb: { items: ['nPr', 'nCr', '!', 'RAND', 'RANDI'] },
    ang: { items: ['°', '\'', '"', 'r', 'g', '►DMS'] },
    rp: { items: ['R►Pr(', 'R►Pθ(', 'P►Rx(', 'P►Ry('] },
    mem: { items: ['A', 'B', 'C', 'D', 'E'] },
    sto: { items: ['A', 'B', 'C', 'D', 'E'] },
    rcl: { items: ['A', 'B', 'C', 'D', 'E'] },
    stat: { items: ['1-VAR', '2-VAR', 'CLRDATA'] },
    exitstat: { items: ['N', 'Y'], head: 'EXIT ST: ' },
    reset: { items: ['N', 'Y'], head: 'RESET: ' },
    clrvar: { items: ['N', 'Y'], head: 'CLRVAR: ' }
  };
  var STAT1 = ['n', 'mx', 'sx', 'px', 'sumx', 'sumx2'];
  var STAT2 = ['n', 'mx', 'sx', 'px', 'my', 'sy', 'py', 'sumx', 'sumx2', 'sumy', 'sumy2', 'sumxy', 'a', 'b', 'r', 'xp', 'yp'];
  var ANGLES = ['DEG', 'RAD', 'GRD'], NOTES = ['FLO', 'SCI', 'ENG'];

  function Calc() { this.reset(); }
  var P = Calc.prototype;
  P.reset = function () {
    this.off = false;
    this.angle = 'DEG';
    this.fix = null;
    this.notation = 'FLO';
    this.memV = { A: num(0), B: num(0), C: num(0), D: num(0), E: num(0) };
    this.ansV = num(0);
    this.hist = [];
    this.line = [];
    this.cur = 0;
    this.ins = false;
    this.second = false;
    this.hyp = false;
    this.menu = null;
    this.K = null;
    this.kEntry = false;
    this.stat = 0;
    this.data = [];
    this.editor = null;
    this.err = null;
    this.res = null;
    this.resTop = '';
    this.view = null;
    this.improper = false;
    this.dispMode = null;
    this.seed = [12345, 67890];
  };
  /* ---------- angle units ---------- */
  var PER = { DEG: 180, RAD: Math.PI, GRD: 200 };
  P.fromUnit = function (v, unit) { return v / PER[unit] * PER[this.angle]; };
  P.toRad = function (v) { return v / PER[this.angle] * Math.PI; };
  P.fromRad = function (v) { return v / Math.PI * PER[this.angle]; };
  /* ---------- random numbers: two combined multiplicative generators, seeded through STO► rand ---------- */
  P.random = function () {
    var s = this.seed;
    s[0] = (40014 * s[0]) % 2147483563;
    s[1] = (40692 * s[1]) % 2147483399;
    var z = (s[0] - s[1]) % 2147483562;
    if (z < 1) z += 2147483562;
    return Number((z * 4.656613057e-10).toPrecision(9));
  };
  P.setSeed = function (v) {
    var n = Math.abs(Math.floor(v)) % 2147483562;
    this.seed = [n === 0 ? 12345 : n, 67890];
  };
  /* ---------- functions with brackets ---------- */
  P.fn = function (f, a) {
    var x = a[0].v, self = this;
    function one() { if (a.length !== 1) throw new Err('ARGUMENT'); }
    function two() { if (a.length !== 2) throw new Err('ARGUMENT'); }
    function trigIn(v) { if (Math.abs(v) >= 1e10) throw new Err('OVERFLOW'); return self.toRad(v); }
    function clean(v) { return Math.abs(v) < 1e-12 ? 0 : v; }
    switch (f) {
      case 'sin': one(); return fv(clean(Math.sin(trigIn(x))));
      case 'cos': one(); return fv(clean(Math.cos(trigIn(x))));
      case 'tan': {
        one();
        var q = PER[this.angle] / 2;
        if (Math.abs(x) >= 1e10) throw new Err('OVERFLOW');
        if (isInt(x / q) && Math.round(x / q) % 2 !== 0) throw new Err('DOMAIN');
        return fv(clean(Math.tan(trigIn(x))));
      }
      case 'asin': one(); if (Math.abs(x) > 1) throw new Err('DOMAIN'); return fv(this.fromRad(Math.asin(x)));
      case 'acos': one(); if (Math.abs(x) > 1) throw new Err('DOMAIN'); return fv(this.fromRad(Math.acos(x)));
      case 'atan': one(); return fv(this.fromRad(Math.atan(x)));
      case 'sinh': one(); if (Math.abs(x) >= 1e10) throw new Err('OVERFLOW'); return fv(Math.sinh(x));
      case 'cosh': one(); if (Math.abs(x) >= 1e10) throw new Err('OVERFLOW'); return fv(Math.cosh(x));
      case 'tanh': one(); return fv(Math.tanh(x));
      case 'asinh': one(); return fv(Math.asinh(x));
      case 'acosh': one(); if (x < 1) throw new Err('DOMAIN'); return fv(Math.acosh(x));
      case 'atanh': one(); if (Math.abs(x) >= 1) throw new Err('DOMAIN'); return fv(Math.atanh(x));
      case 'log': one(); if (x <= 0) throw new Err('DOMAIN'); return fv(Math.log10(x));
      case 'ln': one(); if (x <= 0) throw new Err('DOMAIN'); return fv(Math.log(x));
      case 'tenx': one(); return isInt(x) && Math.abs(x) <= 15 ? powv(num(10), num(x)) : fv(Math.pow(10, x));
      case 'ex': one(); return fv(Math.exp(x));
      case 'sqrt': one(); if (x < 0) throw new Err('DOMAIN'); return rootv(num(2), a[0]);
      case 'rpr': two(); return fv(Math.sqrt(x * x + a[1].v * a[1].v));
      case 'rpt': two(); return fv(this.fromRad(Math.atan2(a[1].v, x)));
      case 'prx': two(); return fv(clean(x * Math.cos(trigIn(a[1].v))));
      case 'pry': two(); return fv(clean(x * Math.sin(trigIn(a[1].v))));
      case 'randi': {
        two();
        var lo = a[0].v, hi = a[1].v;
        if (!isInt(lo) || !isInt(hi)) throw new Err('DOMAIN');
        if (lo > hi) { var t = lo; lo = hi; hi = t; }
        return num(Math.round(lo) + Math.floor(this.random() * (Math.round(hi) - Math.round(lo) + 1)));
      }
      case 'xp': { one(); this.needStat(2); var s1 = this.stats(); if (!s1.a) throw new Err('DIVIDE BY 0'); return fv((x - s1.b) / s1.a); }
      case 'yp': { one(); this.needStat(2); var s2 = this.stats(); if (s2.a === null) throw new Err('DIVIDE BY 0'); return fv(s2.a * x + s2.b); }
    }
    throw new Err('SYNTAX');
  };
  /* ---------- statistics ---------- */
  P.needStat = function (k) { if (!this.stat || (k && this.stat !== k)) throw new Err('STAT'); };
  P.stats = function () {
    var two = this.stat === 2, n = 0, sx = 0, sx2 = 0, sy = 0, sy2 = 0, sxy = 0;
    this.data.forEach(function (p) {
      var f = two ? 1 : p.f;
      if (!f) return;
      n += f; sx += f * p.x; sx2 += f * p.x * p.x;
      if (two) { sy += p.y; sy2 += p.y * p.y; sxy += p.x * p.y; }
    });
    if (!n) throw new Err('STAT');
    var mx = sx / n, my = sy / n;
    var vx = Math.max(0, sx2 - n * mx * mx), vy = Math.max(0, sy2 - n * my * my), cxy = sxy - n * mx * my;
    var r = { n: n, mx: mx, sumx: sx, sumx2: sx2, px: Math.sqrt(vx / n), my: my, sumy: sy, sumy2: sy2, sumxy: sxy, py: Math.sqrt(vy / n) };
    r.sx = n > 1 ? Math.sqrt(vx / (n - 1)) : null;
    r.sy = n > 1 ? Math.sqrt(vy / (n - 1)) : null;
    if (two) {
      r.a = vx ? cxy / vx : null;
      r.b = r.a === null ? null : my - r.a * mx;
      r.r = vx && vy ? cxy / Math.sqrt(vx * vy) : null;
    }
    return r;
  };
  P.statVar = function (k) {
    this.needStat();
    var s = this.stats(), v = s[k];
    if (v === undefined) throw new Err('STAT');
    if (v === null) throw new Err('DIVIDE BY 0');
    return v;
  };
  /* ---------- results ---------- */
  P.format = function (x) {
    var mode = this.dispMode;
    if (mode === 'dms') return { main: fmtDMS(x.v), exp: '' };
    if (x.q && x.q[1] !== 1 && (x.fr || mode === 'frac') && mode !== 'dec') {
      var ft = fracText(x.q, this.improper);
      if (ft) return { main: ft, exp: '' };
    }
    var v = sig13(x.v);
    if (this.notation === 'SCI') return v === 0 ? { main: this.fix !== null ? (0).toFixed(this.fix) : '0.', exp: '00' } : fmtSci(v, this.fix, false);
    if (this.notation === 'ENG') return v === 0 ? { main: this.fix !== null ? (0).toFixed(this.fix) : '0.', exp: '00' } : fmtSci(v, this.fix, true);
    return fmtFlo(v, this.fix);
  };
  /* ---------- entering ---------- */
  function opFirst(t) { return t.k === 'bin' || t.k === 'post' || t.k === 'conv' || t.k === 'store'; }
  P.put = function (t) {
    this.view = null;
    /* an operator as the first key of an entry works on the last answer: Ans goes in front of it */
    if (this.line.length === 0 && !this.kEntry && this.res !== null && opFirst(t)) { this.line = [tok('ans')]; this.cur = 1; }
    if (this.line.length >= (this.kEntry ? 44 : 88)) { this.fail('EQUATION LENGTH ERROR'); return; }
    if (this.ins || this.cur >= this.line.length) this.line.splice(this.cur, 0, t);
    else this.line[this.cur] = t;
    this.cur++;
    if (!this.kEntry) this.res = null;
  };
  P.fail = function (name) { this.err = name; this.menu = null; this.editor = null; this.second = false; this.hyp = false; };
  P.enter = function () {
    var toks = this.line.slice();
    this.view = null;
    if (this.kEntry) {
      if (!toks.length || toks[0].k !== 'bin') { this.fail('SYNTAX'); return; }
      this.K = toks; this.kEntry = false; this.line = []; this.cur = 0; return;
    }
    if (!toks.length) {
      if (this.K) toks = [tok('ans')];
      else if (this.hist.length) toks = this.hist[this.hist.length - 1].toks.slice();
      else return;
    }
    if (this.K) toks = toks.concat(this.K);
    this.run(toks);
  };
  P.run = function (toks) {
    var store = -1, i, conv = [];
    for (i = 0; i < toks.length; i++) if (toks[i].k === 'store') { store = i; break; }
    var expr = store >= 0 ? toks.slice(0, store) : toks.slice(), target = store >= 0 ? toks[store + 1] : null;
    if (store >= 0 && (!target || store + 2 !== toks.length || !(target.k === 'var' || target.k === 'rand'))) { this.fail('SYNTAX'); return; }
    while (expr.length && expr[expr.length - 1].k === 'conv') conv.unshift(expr.pop().a);
    try {
      if (expr.some(function (t) { return t.k === 'conv'; })) throw new Err('SYNTAX');
      var p = new Parser(this, expr), v = p.sum();
      if (p.i !== expr.length) throw new Err('SYNTAX');
      if (target && target.k === 'var') this.memV[target.a] = v;
      if (target && target.k === 'rand') this.setSeed(v.v);
      var disp = null, imp = false;
      conv.forEach(function (c) {
        if (c === 'fd') {
          var showsFrac = v.q && v.q[1] !== 1 && (v.fr || disp === 'frac') && disp !== 'dec' && fracText(v.q, imp);
          if (showsFrac) disp = 'dec';
          else { var f = toFrac(v.v); if (f && f[1] !== 1) { v = rat(f[0], f[1], true); disp = 'frac'; } else disp = 'dec'; }
        } else if (c === 'dc') {
          if (!v.q || v.q[1] === 1) { var g = toFrac(v.v); if (g) v = rat(g[0], g[1], true); }
          if (v.q) v = rat(v.q[0], v.q[1], true);
          imp = !imp; disp = 'frac';
        } else disp = 'dms';
      });
      this.dispMode = disp; this.improper = imp;
      this.ansV = v;
      this.res = v;
      this.hist.push({ toks: toks.slice(), v: v, disp: disp, imp: imp });
      if (this.hist.length > 30) this.hist.shift();
      this.resTop = text(toks);
      this.line = []; this.cur = 0; this.ins = false;
    } catch (e) {
      if (!(e instanceof Err)) throw e;
      this.fail(e.name);
    }
  };
  /* ---------- menus ---------- */
  P.openMenu = function (id) {
    var m = MENUS[id] || {}, sel = 0, items = m.items;
    if (id === 'drg') sel = ANGLES.indexOf(this.angle);
    if (id === 'sci') sel = NOTES.indexOf(this.notation);
    if (id === 'fix') sel = this.fix === null ? 0 : this.fix + 1;
    if (id === 'stat') sel = this.stat ? this.stat - 1 : 0;
    if (id === 'statvar') items = (this.stat === 2 ? STAT2 : STAT1).map(function (k) { return k === 'xp' ? 'x\'' : k === 'yp' ? 'y\'' : STATV[k]; });
    this.menu = { id: id, items: items, sel: Math.max(0, sel), head: m.head || '', tight: !!m.tight };
  };
  P.menuKey = function (id) {
    var m = this.menu;
    if (id === 'rt') { m.sel = (m.sel + 1) % m.items.length; return; }
    if (id === 'lt') { m.sel = (m.sel + m.items.length - 1) % m.items.length; return; }
    if (id === 'clear') {
      if (m.id === 'sto') { this.line.splice(this.cur - 1, 1); this.cur--; }
      this.menu = null; return;
    }
    if (id === 'enter') { this.choose(m.id, m.sel); return; }
    /* a digit in the FIX menu chooses that many decimal places, the point chooses F */
    if (m.id === 'fix' && /^d[0-9]$/.test(id)) { this.choose('fix', +id.slice(1) + 1); return; }
    if (m.id === 'fix' && id === 'dot') { this.choose('fix', 0); return; }
  };
  P.choose = function (id, i) {
    this.menu = null;
    var L = 'ABCDE'.charAt(i), me = this;
    switch (id) {
      case 'drg': this.angle = ANGLES[i]; return;
      case 'sci': this.notation = NOTES[i]; return;
      case 'fix': this.fix = i === 0 ? null : i - 1; return;
      case 'prb': this.put(tok(['npr', 'ncr', 'fact', 'rand', 'randi'][i])); return;
      case 'ang': this.put(tok(['deg', 'min', 'sec', 'rad', 'grd', 'dms'][i])); return;
      case 'rp': this.put(tok(['rpr', 'rpt', 'prx', 'pry'][i])); return;
      case 'mem': case 'rcl': case 'sto': this.put(tok('var', L)); return;
      case 'stat':
        if (i === 2) { this.data = []; return; }
        if (this.stat !== i + 1) this.data = [];
        this.stat = i + 1; return;
      case 'statvar': {
        var k = (this.stat === 2 ? STAT2 : STAT1)[i];
        this.put(k === 'xp' || k === 'yp' ? tok(k) : tok('stat', k)); return;
      }
      case 'exitstat': if (i === 1) { this.stat = 0; this.data = []; } return;
      case 'reset': if (i === 1) this.reset(); return;
      case 'clrvar': if (i === 1) 'ABCDE'.split('').forEach(function (c) { me.memV[c] = num(0); }); return;
    }
  };
  /* ---------- data editor ---------- */
  P.openData = function () {
    if (!this.stat) { this.fail('STAT'); return; }
    this.editor = { row: this.data.length, field: 0, typed: '' };
  };
  P.edField = function () {
    var e = this.editor, p = this.data[e.row];
    if (!p) return e.field === 0 ? null : (this.stat === 1 ? 1 : 0);
    return e.field === 0 ? p.x : this.stat === 1 ? p.f : p.y;
  };
  P.edCommit = function () {
    var e = this.editor;
    if (e.typed === '' || e.typed === '-') { e.typed = ''; return true; }
    var v = parseFloat(e.typed);
    e.typed = '';
    if (isNaN(v)) return true;
    if (e.field === 1 && this.stat === 1 && (!isInt(v) || v < 0 || v > 99)) { this.fail('FRQ DOMAIN'); return false; }
    if (!this.data[e.row]) {
      if (e.field !== 0 || this.data.length >= 42) return true;
      this.data.push(this.stat === 1 ? { x: v, f: 1 } : { x: v, y: 0 });
    } else if (e.field === 0) this.data[e.row].x = v;
    else if (this.stat === 1) this.data[e.row].f = Math.round(v);
    else this.data[e.row].y = v;
    return true;
  };
  P.edKey = function (id) {
    var e = this.editor;
    if (/^d[0-9]$/.test(id)) { if (e.typed.length < 14) e.typed += id.slice(1); return; }
    if (id === 'dot') { if (e.typed.indexOf('.') < 0) e.typed += '.'; return; }
    if (id === 'neg') { e.typed = e.typed.charAt(0) === '-' ? e.typed.slice(1) : '-' + e.typed; return; }
    if (id === 'del') {
      if (e.typed) { e.typed = e.typed.slice(0, -1); return; }
      if (this.data[e.row]) { this.data.splice(e.row, 1); e.field = 0; }
      return;
    }
    if (id === 'clear') { if (e.typed) e.typed = ''; else this.editor = null; return; }
    if (id === 'dn' || id === 'enter') {
      if (!this.edCommit()) return;
      if (!this.data[e.row]) { if (id === 'enter') this.editor = null; return; }
      if (e.field === 0) e.field = 1; else { e.row++; e.field = 0; }
      return;
    }
    if (id === 'up') {
      if (!this.edCommit()) return;
      if (e.field === 1) e.field = 0;
      else if (e.row > 0) { e.row--; e.field = 1; }
      return;
    }
    if (id === 'statvar') { if (!this.edCommit()) return; this.editor = null; this.openStatvar(); }
  };
  P.openStatvar = function () {
    if (!this.stat || !this.data.some(function (p) { return p.f !== 0; })) { this.fail('STAT'); return; }
    this.openMenu('statvar');
  };
  /* ---------- keys ---------- */
  P.press = function (id) {
    if (id === 'on') {
      if (this.second) { this.second = false; this.off = true; return; }
      if (this.off) { this.off = false; return; }
      this.err = null; this.menu = null; this.editor = null; this.hyp = false;
      return;
    }
    if (this.off) return;
    if (id === '2nd') { this.second = !this.second; return; }
    var sec = this.second;
    this.second = false;
    if (this.err) {
      if (id === 'clear' || id === 'lt' || id === 'rt' || id === 'enter') {
        this.err = null;
        if (id === 'clear') { this.line = []; this.cur = 0; }
        else this.cur = Math.min(this.cur, this.line.length);
      }
      return;
    }
    if (this.menu) {
      if (this.menu.id === 'sto' && id === 'prb' && !sec) { this.menu = null; this.put(tok('rand')); return; }
      this.menuKey(id);
      return;
    }
    if (this.editor) {
      if (sec) { if (!this.edCommit()) return; this.editor = null; this.second2(id); return; }
      this.edKey(id);
      return;
    }
    if (sec) { this.second2(id); return; }
    this.first(id);
  };
  P.second2 = function (id) {
    switch (id) {
      case 'drg': this.openMenu('sci'); return;
      case 'del': this.ins = true; return;
      case 'log': this.put(tok('tenx')); return;
      case 'prb': this.put(tok('fd')); return;
      case 'ang': this.openMenu('rp'); return;
      case 'ln': this.put(tok('ex')); return;
      case 'abc': this.put(tok('dc')); return;
      case 'data': this.openMenu('stat'); return;
      case 'statvar': if (this.stat) this.openMenu('exitstat'); else this.fail('STAT'); return;
      case 'pi': this.hyp = true; return;
      case 'sin': case 'cos': case 'tan': {
        var f = this.hyp ? 'a' + id + 'h' : 'a' + id;
        this.hyp = false;
        this.put(tok(f));
        return;
      }
      case 'div':
        if (this.K || this.kEntry) { this.K = null; this.kEntry = false; }
        else this.kEntry = true;
        this.line = []; this.cur = 0;
        return;
      case 'pow': this.put(tok('root')); return;
      case 'inv': this.put(tok('ee')); return;
      case 'lp': this.put(tok('pct')); return;
      case 'rp': this.put(tok('comma')); return;
      case 'sq': this.put(tok('sqrt')); return;
      case 'memvar': this.openMenu('clrvar'); return;
      case 'sto': this.openMenu('rcl'); return;
      case 'enter': this.enter(); return;
      case 'd0': this.openMenu('reset'); return;
      case 'dot': this.openMenu('fix'); return;
      case 'neg': this.put(tok('ans')); return;
    }
    this.first(id);
  };
  P.first = function (id) {
    if (/^d[0-9]$/.test(id)) { this.put(tok(id.slice(1))); return; }
    switch (id) {
      case 'dot': this.put(tok('.')); return;
      case 'neg': this.put(tok('neg')); return;
      case 'add': case 'sub': case 'mul': case 'div': case 'pow': this.put(tok(id)); return;
      case 'lp': case 'rp': case 'sq': case 'inv': case 'pi': case 'log': case 'ln': this.put(tok(id)); return;
      case 'sin': case 'cos': case 'tan':
        if (this.hyp) { this.hyp = false; this.put(tok(id + 'h')); } else this.put(tok(id));
        return;
      case 'abc': {
        /* the first press splits numerator and denominator. A second press in the same number makes the
           first part the whole number. */
        var j = this.cur - 1, seen = null;
        while (j >= 0 && (this.line[j].k === 'dig' || this.line[j].k === 'fsep' || this.line[j].k === 'usep')) {
          if (this.line[j].k !== 'dig' && seen === null) seen = j;
          j--;
        }
        if (seen !== null && this.line[seen].k === 'fsep') this.line[seen] = tok('usep');
        this.put(tok('fsep'));
        return;
      }
      case 'prb': this.openMenu('prb'); return;
      case 'ang': this.openMenu('ang'); return;
      case 'drg': this.openMenu('drg'); return;
      case 'memvar': this.openMenu('mem'); return;
      case 'sto': this.put(tok('store')); this.openMenu('sto'); return;
      case 'data': this.openData(); return;
      case 'statvar': this.openStatvar(); return;
      case 'enter': this.enter(); return;
      case 'clear':
        this.hyp = false; this.view = null;
        if (this.line.length) { this.line = []; this.cur = 0; this.ins = false; }
        else if (this.kEntry) this.kEntry = false;
        else { this.res = null; this.resTop = ''; }
        return;
      case 'del':
        if (this.cur < this.line.length) this.line.splice(this.cur, 1);
        else if (this.line.length) { this.line.pop(); this.cur = this.line.length; }
        return;
      case 'lt': if (this.line.length) { this.cur = Math.max(0, Math.min(this.cur, this.line.length) - 1); this.ins = false; } return;
      case 'rt': if (this.line.length) { this.cur = Math.min(this.line.length, this.cur + 1); this.ins = false; } return;
      case 'up': case 'dn': this.scroll(id === 'up' ? -1 : 1); return;
    }
  };
  /* ▲ ▼ with an empty entry bring back earlier entries and their results. ENTER works one out again, and any
     key edits it. */
  P.scroll = function (dir) {
    if (this.line.length && this.view === null) return;
    if (!this.hist.length) return;
    var i = this.view === null ? this.hist.length : this.view;
    i = Math.max(0, Math.min(this.hist.length - 1, i + dir));
    this.view = i;
    this.line = this.hist[i].toks.slice();
    this.cur = this.line.length;
  };
  /* ---------- what the screen shows ---------- */
  P.ind = function () {
    return {
      second: this.second, hyp: this.hyp, fix: this.fix !== null, sci: this.notation === 'SCI', eng: this.notation === 'ENG',
      stat: !!this.stat, k: !!this.K || this.kEntry, angle: this.angle,
      up: this.hist.length > 0 && (this.view === null || this.view > 0), dn: this.view !== null && this.view < this.hist.length - 1
    };
  };
  P.display = function () {
    if (this.off) return { main: '', exp: '', top: '', ind: {}, off: true };
    var ind = this.ind();
    if (this.err) return { main: '', exp: '', top: this.err + (/ERROR$/.test(this.err) ? '' : ' ERROR'), ind: ind, error: this.err };
    if (this.menu) {
      var m = this.menu, prev = '';
      if (m.id === 'mem' || m.id === 'rcl' || m.id === 'sto') prev = this.format(this.memV['ABCDE'.charAt(m.sel)]).main;
      if (m.id === 'statvar') {
        var k = (this.stat === 2 ? STAT2 : STAT1)[m.sel];
        if (k !== 'xp' && k !== 'yp') { try { prev = this.format(fv(this.statVar(k))).main; } catch (e) { prev = ''; } }
      }
      return { main: prev, exp: '', top: m.head + m.items.join(m.tight ? '' : ' '), menu: { items: m.items, sel: m.sel, head: m.head, tight: m.tight }, ind: ind };
    }
    if (this.editor) {
      var e = this.editor, lab = (e.field === 0 ? 'X' : this.stat === 1 ? 'FRQ' : 'Y') + (e.row + 1) + '=';
      var cur = this.edField();
      return { main: e.typed !== '' ? e.typed : cur === null ? '' : this.format(num(cur)).main, exp: '', top: lab, ind: ind, editing: true };
    }
    if (this.kEntry) return { main: '', exp: '', top: 'K=' + text(this.line), cursor: text(this.line.slice(0, this.cur)).length + 2, ind: ind };
    if (this.line.length || this.res === null) {
      var shown = { main: '', exp: '', top: text(this.line), cursor: text(this.line.slice(0, this.cur)).length, ins: this.ins, ind: ind };
      if (this.view !== null) { var f = this.formatHist(this.hist[this.view]); shown.main = f.main; shown.exp = f.exp; }
      return shown;
    }
    var r = this.format(this.res);
    return { main: r.main, exp: r.exp, top: this.resTop, ind: ind, result: true };
  };
  P.formatHist = function (h) {
    var keep = [this.dispMode, this.improper];
    this.dispMode = h.disp; this.improper = h.imp;
    var r = this.format(h.v);
    this.dispMode = keep[0]; this.improper = keep[1];
    return r;
  };
  P.value = function () { return this.res ? this.res.v : 0; };
  P.text = function () { var d = this.display(); return d.main + (d.exp ? ' ' + d.exp : ''); };
  P.clone = function () {
    var c = new Calc(), self = this;
    Object.keys(this).forEach(function (k) { c[k] = self[k] === undefined ? undefined : JSON.parse(JSON.stringify(self[k])); });
    return c;
  };

  /* ---------- translation of the canonical S-30 key sequences ---------- */
  function K(key, shift) { return { key: key, shift: shift || null }; }
  function rights(n) { var a = []; for (var i = 0; i < n; i++) a.push(K('rt')); return a; }
  function moves(from, to) { var a = [], k = to > from ? 'rt' : 'lt'; for (var i = 0; i < Math.abs(to - from); i++) a.push(K(k)); return a; }
  var FNKEYS = {
    sin: [K('sin')], cos: [K('cos')], tan: [K('tan')], asin: [K('sin', '2nd')], acos: [K('cos', '2nd')], atan: [K('tan', '2nd')],
    sinh: [K('pi', '2nd'), K('sin')], cosh: [K('pi', '2nd'), K('cos')], tanh: [K('pi', '2nd'), K('tan')],
    asinh: [K('pi', '2nd'), K('sin', '2nd')], acosh: [K('pi', '2nd'), K('cos', '2nd')], atanh: [K('pi', '2nd'), K('tan', '2nd')],
    log: [K('log')], ln: [K('ln')], tenx: [K('log', '2nd')], ex: [K('ln', '2nd')], sqrt: [K('sq', '2nd')]
  };
  var MODEI = { DEG: 0, RAD: 1, GRAD: 2, GRD: 2 };
  var SPEC = {
    separator: [K('clear'), K('clear')],
    keys: function (name, arg) {
      switch (name) {
        case 'num': return [{ num: arg }];
        case 'neg': return [K('neg')];
        case 'ee': return [K('inv', '2nd')];
        case 'lp': return [K('lp')];
        case 'rp': case 'close': return [K('rp')];
        case 'comma': return [K('rp', '2nd')];
        case 'add': case 'sub': case 'mul': case 'div': case 'pow': return [K(name)];
        case 'root': return [K('pow', '2nd')];
        case 'npr': return [K('prb'), K('enter')];
        case 'ncr': return [K('prb'), K('rt'), K('enter')];
        case 'pi': return [K('pi')];
        case 'mem': return [K('memvar')].concat(rights(arg - 1), [K('enter')]);
        case 'store': return [K('sto')].concat(rights(arg - 1), [K('enter')]);
        case 'fn': return FNKEYS[arg] || null;
        case 'post':
          if (arg === 'sq') return [K('sq')];
          if (arg === 'inv') return [K('inv')];
          if (arg === 'cube') return [K('pow'), { num: '3' }];
          if (arg === 'fact') return [K('prb')].concat(rights(2), [K('enter')]);
          if (arg === 'pct') return [K('lp', '2nd')];
          return null;
        case 'fracsep': return [K('abc')];
        case 'deg': return [K('ang'), K('enter')];
        case 'min': return [K('ang'), K('rt'), K('enter')];
        case 'sec': return [K('ang')].concat(rights(2), [K('enter')]);
        case 'unit': return [K('ang')].concat(rights(arg === 'DEG' ? 0 : arg === 'RAD' ? 3 : 4), [K('enter')]);
        case 'todms': return [K('ang')].concat(rights(5), [K('enter')]);
        case 'fd': return [K('prb', '2nd')];
        case 'dc': return [K('abc', '2nd')];
        case 'coord': return [K('ang', '2nd')].concat(rights({ r2p0: 0, r2p1: 1, p2r0: 2, p2r1: 3 }[arg]), [K('enter')]);
        case 'mode': return [K('drg')].concat(moves(MODEI[arg.from], MODEI[arg.to]), [K('enter')]);
        case 'fix': return [K('dot', '2nd')].concat(moves(arg.from === null ? 0 : arg.from + 1, arg.to === null ? 0 : arg.to + 1), [K('enter')]);
        case 'notation': { var o = { FLO: 0, SCI: 1, ENG: 2 }; return [K('drg', '2nd')].concat(moves(o[arg.from], o[arg.to]), [K('enter')]); }
        case 'eq': return [K('enter')];
        case 'clear': return [K('clear')];
      }
      return null;
    }
  };
  function translate(seq) { return G.CalcInfix.translate(seq, SPEC); }

  /* ---------- faceplate ---------- */
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  var NUMK = { d0: 1, d1: 1, d2: 1, d3: 1, d4: 1, d5: 1, d6: 1, d7: 1, d8: 1, d9: 1, dot: 1, neg: 1 };
  var OPK = { div: 1, mul: 1, sub: 1, add: 1, enter: 1 };
  function cls(id) { return id === '2nd' ? 's32-k2nd' : NUMK[id] ? 's32-knum' : OPK[id] ? 's32-kop' : id === 'on' ? 's32-kon' : 's32-kfn'; }
  function cell(id) {
    var k = KEYS[id], aria = k[0] + (k[1] ? ', 2nd ' + k[1] : '');
    return '<div class="s32-cell s32-c-' + id + '"><span class="s32-k2" aria-hidden="true">' + esc(k[1]) + '</span>' +
      '<button type="button" class="ti-k ' + cls(id) + '" data-k="' + id + '" aria-label="' + esc(aria) + '">' + esc(k[0]) + '</button></div>';
  }
  function faceHtml() {
    var h = '<div class="ti-keys s32-face"><div class="s32-grid">';
    LAYOUT.forEach(function (row, r) {
      row.forEach(function (id) { h += cell(id); });
      if (r === 0) {
        h += '<div class="s32-pad" role="group" aria-label="Cursor keys">' +
          '<button type="button" class="s32-ar s32-up" data-k="up" aria-label="Up">▲</button>' +
          '<button type="button" class="s32-ar s32-lt" data-k="lt" aria-label="Left">◄</button>' +
          '<button type="button" class="s32-ar s32-rt" data-k="rt" aria-label="Right">►</button>' +
          '<button type="button" class="s32-ar s32-dn" data-k="dn" aria-label="Down">▼</button></div>';
      }
    });
    return h + '</div></div>';
  }
  var IND = [['second', '2nd'], ['hyp', 'HYP'], ['fix', 'FIX'], ['sci', 'SCI'], ['eng', 'ENG'], ['stat', 'STAT'], ['angle', null], ['k', 'K']];
  function screenHtml() {
    return '<div class="s32-head"><span class="s32-solar" aria-hidden="true"></span>' +
      '<div class="ti-lcd s32-lcd"><div class="ti-ind s32-ind" aria-hidden="true"></div>' +
      '<div class="s32-top" aria-hidden="true"></div>' +
      '<div class="ti-num s32-res" aria-hidden="true"><span class="ti-main"></span><span class="s32-x10"></span><span class="ti-exp"></span></div></div>' +
      '<p class="s32-name">Ferralith S-32</p></div>';
  }
  var WIDTH = 11;
  function topHtml(d) {
    var s = d.top || '';
    if (d.menu) {
      var m = d.menu, hw = (m.head || '').length, pages = [], page = [], used = hw;
      m.items.forEach(function (it, i) {
        var w = it.length + (page.length && !m.tight ? 1 : 0);
        if (page.length && used + w > WIDTH) { pages.push(page); page = []; used = hw; w = it.length; }
        page.push(i); used += w;
      });
      if (page.length) pages.push(page);
      var mine = pages.filter(function (p) { return p.indexOf(m.sel) >= 0; })[0] || pages[0];
      return esc(m.head || '') + mine.map(function (i) { return '<span class="' + (i === m.sel ? 's32-sel' : '') + '">' + esc(m.items[i]) + '</span>'; }).join(m.tight ? '' : ' ');
    }
    if (d.cursor === undefined) return esc(s.length > WIDTH ? s.slice(s.length - WIDTH) : s);
    var start = Math.max(0, Math.min(d.cursor - WIDTH + 1, s.length - WIDTH + 1));
    var vis = s.slice(start, start + WIDTH), c = d.cursor - start;
    return esc(vis.slice(0, c)) + '<span class="s32-cur' + (d.ins ? ' s32-ins' : '') + '">' + esc(vis.charAt(c) || ' ') + '</span>' + esc(vis.slice(c + 1));
  }
  function paint(root, d) {
    var lcd = root.querySelector('.s32-lcd');
    if (!lcd) return;
    lcd.classList.toggle('is-off', !!d.off);
    root.querySelector('.s32-top').innerHTML = d.off ? '' : topHtml(d);
    root.querySelector('.s32-res .ti-main').textContent = d.off ? '' : d.main;
    root.querySelector('.s32-res .ti-exp').textContent = d.exp || '';
    root.querySelector('.s32-x10').textContent = d.exp ? '×10' : '';
    var h = '';
    IND.forEach(function (it) {
      var on = it[1] === null ? !d.off : !!(d.ind && d.ind[it[0]]);
      var txt = it[1] === null ? ((d.ind && d.ind.angle) || 'DEG') : it[1];
      h += '<span class="' + (on ? 'on' : '') + '">' + esc(txt) + '</span>';
    });
    h += '<span class="s32-arrows"><span class="' + (d.ind && d.ind.up ? 'on' : '') + '">▲</span><span class="' + (d.ind && d.ind.dn ? 'on' : '') + '">▼</span></span>';
    root.querySelector('.s32-ind').innerHTML = h;
  }
  function label(t) { var k = KEYS[t.key]; return k ? (t.shift && k[1] ? k[1] : k[0]) : t.key; }
  function kind(t) {
    if (t.key === '2nd') return '2nd';
    if (t.shift) return 'fn';
    if (NUMK[t.key]) return 'num';
    if (OPK[t.key] || t.key === 'clear') return 'op';
    return 'fn';
  }
  var KB = {
    '0': 'd0', '1': 'd1', '2': 'd2', '3': 'd3', '4': 'd4', '5': 'd5', '6': 'd6', '7': 'd7', '8': 'd8', '9': 'd9', '.': 'dot',
    '+': 'add', '-': 'sub', '*': 'mul', '/': 'div', '^': 'pow', '(': 'lp', ')': 'rp', Enter: 'enter', '=': 'enter',
    Backspace: 'del', Delete: 'del', Escape: 'clear', ArrowLeft: 'lt', ArrowRight: 'rt', ArrowUp: 'up', ArrowDown: 'dn'
  };
  var plugin = {
    id: 'ti30xiis', name: 'Ferralith S-32', short: 'S-32', logic: 'algebraic',
    start: [K('clear'), K('clear')],
    sub: { pre: 'Start with ', post: ' and DEG on the screen.' },
    label: label, kind: kind, translate: translate,
    newCalc: function () { return new Calc(); },
    examIntro: 'Use the Ferralith S-32 in DEG mode.',
    screenHtml: screenHtml, faceHtml: faceHtml, paint: paint,
    faceLabel: function (id) { return KEYS[id] ? KEYS[id][0] : id; },
    help: 'Keyboard: digits, + − × ÷ ^ ( ), Enter for ENTER, Backspace for DEL, Esc for CLEAR, arrow keys for ◄ ► ▲ ▼. Key the whole entry as it is written, then ENTER.',
    ind: IND, keyboard: KB
  };
  function hook() {
    if (G.CalcKit && G.CalcKit.register && G.CalcInfix) { G.CalcKit.register(plugin); return true; }
    return false;
  }
  if (!hook() && G.document) G.document.addEventListener('DOMContentLoaded', hook);
  return { Calc: Calc, KEYS: KEYS, LAYOUT: LAYOUT, translate: translate, SPEC: SPEC, plugin: plugin, Err: Err, toFrac: toFrac };
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined' && module.exports) module.exports = FerralithS32;
