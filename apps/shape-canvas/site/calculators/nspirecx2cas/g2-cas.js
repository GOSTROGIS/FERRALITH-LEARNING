/* Ferralith G-2 CAS: the algebra layer behind the Calculator app.
   Reads an entry line the way the handheld does, works it out with the bundled algebra engine
   (window.nerdamer), and writes the answer back in the handheld's order and notation. */
var G2CAS = (function (G) {
  'use strict';
  function N() {
    var n = G.nerdamer;
    if (!n) throw new Error('The algebra engine is not loaded.');
    return n;
  }
  function Err(msg) { var e = new Error(msg); e.g2 = true; return e; }

  /* ---------- reading the entry line ---------- */
  var FUNCS = {
    factor: 1, expand: 1, solve: 1, csolve: 1, zeros: 1, limit: 1, lim: 1, d: 1, derivative: 1, integral: 1, '∫': 1,
    approx: 1, exact: 1, propfrac: 1, comdenom: 1, sqrt: 1, '√': 1, sin: 1, cos: 1, tan: 1, asin: 1, acos: 1, atan: 1,
    'sin⁻¹': 1, 'cos⁻¹': 1, 'tan⁻¹': 1, ln: 1, log: 1, abs: 1, gcd: 1, lcm: 1, isprime: 1, left: 1, right: 1, nsolve: 1,
    arcsin: 1, arccos: 1, arctan: 1, sinh: 1, cosh: 1, tanh: 1, arcsinh: 1, arccosh: 1, arctanh: 1, exp: 1
  };
  var TRIG = { sin: 1, cos: 1, tan: 1 }, ATRIG = { asin: 1, acos: 1, atan: 1 };
  var ANGLE = 'rad';
  var ELEMENTWISE = { sin: 1, cos: 1, tan: 1, asin: 1, acos: 1, atan: 1, sinh: 1, cosh: 1, tanh: 1, asinh: 1, acosh: 1, atanh: 1,
    sqrt: 1, ln: 1, log: 1, abs: 1, exp: 1 };
  var SYM = ['≤', '≥', '≠', '<=', '>=', '/=', '<', '>', '=', '+', '-', '−', '*', '×', '·', '/', '÷', '^', '(', ')',
    '{', '}', ',', '|', '!', '√', '∫'];
  var ALIAS = { '−': '-', '×': '*', '·': '*', '÷': '/', '<=': '≤', '>=': '≥', '/=': '≠' };
  function tokens(src) {
    var out = [], i = 0, s = String(src);
    while (i < s.length) {
      var c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      var m = /^(\d+\.?\d*|\.\d+)(?:[Ee\u1D07](-|−)?\d+)?/.exec(s.slice(i));
      if (m) { out.push({ t: 'num', v: m[0].replace(/\u1D07/, 'E').replace('−', '-') }); i += m[0].length; continue; }
      m = /^[A-Za-zθπ∞_][A-Za-z0-9_θ]*(⁻¹)?/.exec(s.slice(i));
      if (m) { out.push({ t: 'id', v: m[0] }); i += m[0].length; continue; }
      var sym = null;
      for (var k = 0; k < SYM.length; k++) if (s.substr(i, SYM[k].length) === SYM[k]) { sym = SYM[k]; break; }
      if (!sym) throw Err('Syntax error');
      out.push({ t: 'op', v: ALIAS[sym] || sym });
      i += sym.length;
    }
    return out;
  }
  function parse(src) {
    var tk = tokens(src), p = 0;
    function peek(v) { var t = tk[p]; return t && (v === undefined || (t.t === 'op' && t.v === v) || (t.t === 'id' && t.v.toLowerCase() === v)); }
    function take(v) { if (!peek(v)) throw Err('Syntax error'); return tk[p++]; }
    function constraint() {
      var e = orExpr();
      if (peek('|')) { p++; return { k: 'with', e: e, c: orExpr() }; }
      return e;
    }
    function orExpr() { var l = andExpr(); while (peek('or')) { p++; l = { k: 'or', a: [l, andExpr()] }; } return l; }
    function andExpr() { var l = notExpr(); while (peek('and')) { p++; l = { k: 'and', a: [l, notExpr()] }; } return l; }
    function notExpr() { if (peek('not')) { p++; return { k: 'not', a: [notExpr()] }; } return rel(); }
    function rel() {
      var l = sum();
      var t = tk[p];
      if (t && t.t === 'op' && /^(=|≠|<|>|≤|≥)$/.test(t.v)) { p++; return { k: 'rel', op: t.v, a: [l, sum()] }; }
      return l;
    }
    function sum() {
      var l = prod();
      while (peek('+') || peek('-')) { var o = tk[p++].v; l = { k: o === '+' ? 'add' : 'sub', a: [l, prod()] }; }
      return l;
    }
    function startsFactor() {
      var t = tk[p];
      if (!t) return false;
      if (t.t === 'num' || t.t === 'id') return !(t.t === 'id' && /^(and|or|not)$/i.test(t.v));
      return t.v === '(' || t.v === '{' || t.v === '√' || t.v === '∫';
    }
    function prod() {
      var l = unary();
      for (;;) {
        if (peek('*') || peek('/')) { var o = tk[p++].v; l = { k: o === '*' ? 'mul' : 'div', a: [l, unary()] }; continue; }
        if (startsFactor()) { l = { k: 'mul', a: [l, unary()] }; continue; }
        return l;
      }
    }
    function unary() { if (peek('-')) { p++; return { k: 'neg', a: [unary()] }; } if (peek('+')) { p++; return unary(); } return power(); }
    function power() {
      var b = postfix();
      if (peek('^')) { p++; return { k: 'pow', a: [b, unary()] }; }
      return b;
    }
    function postfix() { var e = primary(); while (peek('!')) { p++; e = { k: 'call', f: 'factorial', a: [e] }; } return e; }
    function args() {
      take('(');
      var a = [];
      if (!peek(')')) { a.push(constraint()); while (peek(',')) { p++; a.push(constraint()); } }
      take(')');
      return a;
    }
    function primary() {
      var t = tk[p];
      if (!t) throw Err('Syntax error');
      if (t.t === 'num') { p++; return { k: 'num', v: t.v }; }
      if (t.t === 'op' && t.v === '(') { p++; var e = constraint(); take(')'); return e; }
      if (t.t === 'op' && t.v === '{') {
        p++; var items = [];
        if (!peek('}')) { items.push(constraint()); while (peek(',')) { p++; items.push(constraint()); } }
        take('}');
        return { k: 'list', a: items };
      }
      if (t.t === 'op' && t.v === '√') { p++; return { k: 'call', f: 'sqrt', a: peek('(') ? args() : [power()] }; }
      if (t.t === 'op' && t.v === '∫') { p++; return { k: 'call', f: 'integral', a: args() }; }
      if (t.t === 'id') {
        p++;
        var name = t.v, low = name.toLowerCase();
        if (FUNCS[low] && peek('(')) return { k: 'call', f: low, a: args() };
        if (name === 'π' || low === 'pi') return { k: 'sym', v: 'pi' };
        if (name === '∞' || low === 'infinity') return { k: 'sym', v: 'Infinity' };
        if (low === 'true' || low === 'false') return { k: 'bool', v: low === 'true' };
        return { k: 'sym', v: name };
      }
      throw Err('Syntax error');
    }
    var tree = constraint();
    if (p !== tk.length) throw Err('Syntax error');
    return tree;
  }

  /* ---------- engine strings ---------- */
  function str(n) {
    switch (n.k) {
      case 'num': return n.v;
      case 'sym': return n.v;
      case 'add': return '(' + str(n.a[0]) + ')+(' + str(n.a[1]) + ')';
      case 'sub': return '(' + str(n.a[0]) + ')-(' + str(n.a[1]) + ')';
      case 'mul': return '(' + str(n.a[0]) + ')*(' + str(n.a[1]) + ')';
      case 'div': return '(' + str(n.a[0]) + ')/(' + str(n.a[1]) + ')';
      case 'pow': return '(' + str(n.a[0]) + ')^(' + str(n.a[1]) + ')';
      case 'neg': return '-(' + str(n.a[0]) + ')';
      case 'call':
        var f = canon(n.f);
        if (f === 'ln') return 'log(' + str(n.a[0]) + ')';
        if (ANGLE === 'deg' && TRIG[f]) return f + '((' + str(n.a[0]) + ')*pi/180)';
        if (ANGLE === 'deg' && ATRIG[f]) return '(180/pi)*' + f + '(' + str(n.a[0]) + ')';
        if (f === 'log') return n.a.length > 1 ? 'log(' + str(n.a[0]) + ')/log(' + str(n.a[1]) + ')' : 'log10(' + str(n.a[0]) + ')';
        return f + '(' + n.a.map(str).join(',') + ')';
      case 'expr': return n.s;
    }
    throw Err('Data type');
  }
  function canon(f) {
    return { 'sin⁻¹': 'asin', 'cos⁻¹': 'acos', 'tan⁻¹': 'atan', '√': 'sqrt', arcsin: 'asin', arccos: 'acos', arctan: 'atan',
      arcsinh: 'asinh', arccosh: 'acosh', arctanh: 'atanh' }[f] || f;
  }
  function simp(s) { return N()(s).toString(); }
  function num(s) { try { return Number(N()(s).evaluate().text('decimals')); } catch (e) { return NaN; } }
  function vars(s) { try { return N()(s).variables().filter(function (v) { return v !== 'e' && v !== 'pi'; }).sort(); } catch (e) { return []; } }
  function hasI(s) { return /(^|[^A-Za-z])i([^A-Za-z]|$)/.test(s); }
  /* zero at three spread-out points, checked with real-branch numbers first and the engine's numbers second,
     then by simplifying when the numbers cannot decide */
  function isZero(s) {
    var v = vars(s);
    if (!v.length) { var r0 = realValue(s); if (!isFinite(r0)) r0 = num(s); if (isFinite(r0)) return Math.abs(r0) < 1e-9; }
    else {
      var decided = true;
      for (var t = 0; t < 3; t++) {
        var env = {}, sub = {};
        v.forEach(function (x, i) { env[x] = 0.37 + 0.61 * i + 1.13 * t; sub[x] = String(env[x]); });
        var val = realValue(s, env);
        if (!isFinite(val)) { try { val = Number(N()(s).evaluate(sub).text('decimals')); } catch (e) { val = NaN; } }
        if (!isFinite(val)) { decided = false; break; }
        if (Math.abs(val) > 1e-7) return false;
      }
      if (decided) return true;
    }
    try { return simp('simplify(expand(' + s + '))') === '0'; } catch (e) { return false; }
  }
  function substitute(s, sub) {
    var out = N()(s);
    Object.keys(sub).forEach(function (k) { out = out.sub(k, sub[k]); });
    return out.toString();
  }
  function one(v, val) { var o = {}; o[v] = val; return o; }
  function numOf(s) { return N()(s).numerator().toString(); }
  function denOf(s) { return N()(s).denominator().toString(); }
  /* the handheld writes x, y and z first, then the other letters from the end of the alphabet back */
  function varRank(v) {
    var c = v.charAt(0).toLowerCase(), i = 'xyz'.indexOf(c);
    return i >= 0 ? i : 3 + ('w'.charCodeAt(0) - c.charCodeAt(0));
  }
  function orderVars(list) { return list.slice().sort(function (a, b) { return varRank(a) - varRank(b) || (a < b ? -1 : a > b ? 1 : 0); }); }
  /* numbers with real odd roots, as the handheld does in Real mode */
  function realPow(b, e) {
    if (b < 0 && e !== Math.floor(e)) {
      for (var q = 1; q <= 15; q += 2) { var pq = e * q; if (Math.abs(pq - Math.round(pq)) < 1e-12) return (Math.round(pq) % 2 ? -1 : 1) * Math.pow(-b, e); }
      return NaN;
    }
    return Math.pow(b, e);
  }
  var FN = { sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, sqrt: function (x) { return x < 0 ? NaN : Math.sqrt(x); },
    log: Math.log, ln: Math.log, log10: Math.log10, exp: Math.exp, abs: Math.abs };
  function value(t, env) {
    switch (t.k) {
      case 'num': return Number(t.v);
      case 'sym': if (t.v === 'pi') return Math.PI; if (t.v === 'e') return Math.E; if (t.v === 'Infinity') return Infinity; if (t.v in env) return env[t.v]; return NaN;
      case 'add': return value(t.a[0], env) + value(t.a[1], env);
      case 'sub': return value(t.a[0], env) - value(t.a[1], env);
      case 'mul': return value(t.a[0], env) * value(t.a[1], env);
      case 'div': return value(t.a[0], env) / value(t.a[1], env);
      case 'neg': return -value(t.a[0], env);
      case 'pow': return realPow(value(t.a[0], env), value(t.a[1], env));
      case 'call': if (FN[canon(t.f)]) return FN[canon(t.f)](value(t.a[0], env)); return NaN;
    }
    return NaN;
  }
  function realValue(s, env) { try { return value(parse(s), env || {}); } catch (e) { return NaN; } }

  /* ---------- values ---------- */
  function E(s, ap) { return { t: 'expr', s: s, ap: !!ap }; }
  function anyAp(list) { return list.some(function (v) { return v && v.ap; }); }
  function evalNode(n, env) {
    switch (n.k) {
      case 'num': return E(simp(n.v), /[.E]/.test(n.v));
      case 'sym':
        if (env && env[n.v] !== undefined) { var bound = env[n.v]; return typeof bound === 'object' ? bound : E(simp(bound)); }
        return E(simp(str(n)));
      case 'bool': return { t: 'bool', b: n.v };
      case 'list': return { t: 'list', v: n.a.map(function (x) { return evalNode(x, env); }) };
      case 'add': case 'sub': case 'mul': case 'div': case 'pow': case 'neg':
        var parts = n.a.map(function (x) { return evalNode(x, env); });
        if (parts.some(function (v) { return v.t === 'list'; })) return listMap(n, parts);
        parts.forEach(function (v) { if (v.t !== 'expr') throw Err('Data type'); });
        return E(simp(str({ k: n.k, a: parts.map(function (v) { return { k: 'expr', s: v.s }; }) })), anyAp(parts));
      case 'rel': return relValue(n.op, evalNode(n.a[0], env), evalNode(n.a[1], env));
      case 'and': case 'or': case 'not': return logic(n, env);
      case 'with': return withConstraint(n, env);
      case 'call': return call(n, env);
    }
    throw Err('Syntax error');
  }
  function listMap(n, parts) {
    var len = null;
    parts.forEach(function (v) { if (v.t === 'list') { if (len !== null && len !== v.v.length) throw Err('Dimension error'); len = v.v.length; } });
    var out = [];
    for (var i = 0; i < len; i++) {
      var row = parts.map(function (v) { return v.t === 'list' ? v.v[i] : v; });
      var r = evalNode({ k: n.k, a: row.map(function (v) { return { k: 'expr', s: v.s }; }) });
      r.ap = anyAp(row);
      out.push(r);
    }
    return { t: 'list', v: out };
  }
  function relValue(op, l, r) {
    if (l.t !== 'expr' || r.t !== 'expr') throw Err('Data type');
    var diff = simp('(' + l.s + ')-(' + r.s + ')');
    if (!vars(diff).length) {
      var d = num(diff);
      return { t: 'bool', b: { '=': Math.abs(d) < 1e-12, '≠': Math.abs(d) >= 1e-12, '<': d < 0, '>': d > 0, '≤': d <= 0, '≥': d >= 0 }[op] };
    }
    return { t: 'rel', op: op, l: l.s, r: r.s };
  }
  function logic(n, env) {
    var a = n.a.map(function (x) { return evalNode(x, env); });
    if (n.k === 'not') return a[0].t === 'bool' ? { t: 'bool', b: !a[0].b } : { t: 'not', v: a[0] };
    if (a.every(function (v) { return v.t === 'bool'; })) return { t: 'bool', b: n.k === 'and' ? a[0].b && a[1].b : a[0].b || a[1].b };
    return { t: n.k, v: a };
  }
  function withConstraint(n, env) {
    var sub = {};
    (function collect(c) {
      if (c.k === 'and') { collect(c.a[0]); collect(c.a[1]); return; }
      if (c.k === 'rel' && c.op === '=' && c.a[0].k === 'sym') { sub[c.a[0].v] = str(c.a[1]); return; }
      throw Err('Constraint expression');
    })(n.c);
    function put(x) {
      if (x.t === 'expr') return E(simp(substitute(x.s, sub)));
      if (x.t === 'list') return { t: 'list', v: x.v.map(put) };
      if (x.t === 'sol') return { t: 'sol', alts: x.alts.map(function (alt) { return alt.map(function (c) { return { v: c.v, op: c.op, rhs: simp(substitute(c.rhs, sub)) }; }); }) };
      return x;
    }
    return put(evalNode(n.e, env));
  }

  /* ---------- the algebra commands ---------- */
  function argExpr(n, env) { var v = evalNode(n, env); if (v.t !== 'expr') throw Err('Argument error'); return v.s; }
  function varName(n) { if (!n || n.k !== 'sym') throw Err('Argument must be a variable name'); return n.v; }
  function call(n, env) {
    var a = n.a, f = { lim: 'limit', derivative: 'd', '∫': 'integral' }[n.f] || n.f;
    if (/^(factor|expand|d|approx|exact)$/.test(f) && a[0] && a[0].k === 'list') {
      return { t: 'list', v: a[0].a.map(function (item) { return call({ k: 'call', f: f, a: [item].concat(a.slice(1)) }, env); }) };
    }
    switch (f) {
      case 'factor': return E(factor(argExpr(a[0], env), a[1] ? varName(a[1]) : null));
      case 'expand': return E(expand(argExpr(a[0], env), a[1] ? varName(a[1]) : null));
      case 'propfrac': {
        var pe = argExpr(a[0], env);
        return E(simp('partfrac(' + pe + ',' + (a[1] ? varName(a[1]) : (vars(pe)[0] || 'x')) + ')'));
      }
      case 'comdenom': return E(simp('simplify(' + argExpr(a[0], env) + ')'));
      case 'solve': return solve(a[0], a[1], env);
      case 'zeros': return zeros(argExpr(a[0], env), varName(a[1]));
      case 'limit': return E(limit(argExpr(a[0], env), varName(a[1]), argExpr(a[2], env), a[3] ? num(argExpr(a[3], env)) : 0));
      case 'd': {
        var order = a[2] ? Number(argExpr(a[2], env)) : 1;
        if (!(order >= 0) || order !== Math.floor(order)) throw Err('Argument must be an integer');
        return E(simp('diff(' + argExpr(a[0], env) + ',' + varName(a[1]) + ',' + order + ')'));
      }
      case 'integral': return E(integral(a, env));
      case 'approx': return { t: 'approx', s: approx(argExpr(a[0], env)) };
      case 'exact': return E(argExpr(a[0], env));
      case 'gcd': case 'lcm': return E(simp(f + '(' + argExpr(a[0], env) + ',' + argExpr(a[1], env) + ')'));
      case 'isprime': {
        var k = Number(argExpr(a[0], env));
        if (k !== Math.floor(k)) throw Err('Argument must be an integer');
        return { t: 'bool', b: isPrime(Math.abs(k)) };
      }
      case 'left': case 'right': {
        var r = evalNode(a[0], env);
        if (r.t !== 'rel') throw Err('Data type');
        return E(f === 'left' ? r.l : r.r);
      }
    }
    var vals = a.map(function (x) { return evalNode(x, env); });
    if (ELEMENTWISE[canon(f)] && vals.length === 1 && vals[0].t === 'list') {
      return { t: 'list', v: vals[0].v.map(function (item) { return E(exactCall(f, [item.s]), item.ap); }) };
    }
    vals.forEach(function (v) { if (v.t !== 'expr') throw Err('Data type'); });
    return E(exactCall(f, vals.map(function (v) { return v.s; })), anyAp(vals));
  }
  /* exact values the engine leaves unevaluated: whole-number answers of a function at a number, and inverse trig
     answers that are a simple fraction of π (or a whole number of degrees) */
  function exactCall(f, args) {
    var out = simp(str({ k: 'call', f: f, a: args.map(function (x) { return { k: 'expr', s: x }; }) }));
    if (args.length !== 1 || vars(args[0]).length || !/[a-z]\(/.test(out)) return out;
    var x = num(out);
    if (!isFinite(x)) return out;
    if (Math.abs(x - Math.round(x)) < 1e-12) return String(Math.round(x));
    if (ATRIG[canon(f)] && ANGLE === 'rad') {
      for (var d = 1; d <= 12; d++) {
        var k = x / Math.PI * d;
        if (Math.abs(k - Math.round(k)) < 1e-10) return simp('(' + Math.round(k) + ')*pi/' + d);
      }
    }
    return out;
  }
  function isPrime(k) { if (k < 2) return false; for (var i = 2; i * i <= k; i++) if (k % i === 0) return false; return true; }
  function degree(s, v) { try { return Number(simp('deg(' + s + ',' + v + ')')); } catch (e) { return NaN; } }
  function rootsOf(s, v) {
    var res = N().solve(s, v).toString().replace(/^\[|\]$/g, '');
    return res ? splitArgs(res).map(function (r) { return simp(r); }) : [];
  }
  function factor(s, v) {
    var out = simp('factor(' + s + ')');
    if (!v) return out;
    return productParts(out).map(function (part) {
      if (degree(part, v) !== 2) return part;
      var roots = rootsOf(part, v);
      if (roots.length !== 2 || roots.some(hasI)) return part;
      var lead = simp('diff(' + part + ',' + v + ',2)/2');
      return (lead === '1' ? '' : '(' + lead + ')*') + '(' + v + '-(' + roots[0] + '))*(' + v + '-(' + roots[1] + '))';
    }).map(function (p) { return '(' + p + ')'; }).join('*');
  }
  function productParts(s) {
    var parts = [], depth = 0, cur = '';
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (c === '(') depth++;
      if (c === ')') depth--;
      if (c === '*' && depth === 0 && s[i + 1] !== '*') { parts.push(cur); cur = ''; continue; }
      cur += c;
    }
    parts.push(cur);
    return parts.map(function (p) { return /^\((.*)\)$/.test(p) && balanced(p.slice(1, -1)) ? p.slice(1, -1) : p; });
  }
  function balanced(s) { var d = 0; for (var i = 0; i < s.length; i++) { if (s[i] === '(') d++; if (s[i] === ')') d--; if (d < 0) return false; } return d === 0; }
  function expand(s, v) {
    var den = denOf(s);
    if (den === '1' || !vars(den).length) return simp('expand(' + s + ')');
    var order = v ? [v] : orderVars(vars(den));
    var out = partial(s, order[0], !!v);
    if (!v) order.slice(1).forEach(function (x) { out = sumParts(out).map(function (t) { return '(' + partial(t, x, false) + ')'; }).join('+'); });
    out = simp(out);
    return isZero('(' + out + ')-(' + s + ')') ? out : simp('partfrac(' + s + ',' + order[0] + ')');
  }
  function coeffs(p, v) {
    var m = /^\[(.*)\]$/.exec(N()('coeffs(' + simp('expand(' + p + ')') + ',' + v + ')').toString());
    return m ? splitArgs(m[1]).map(simp) : null;
  }
  /* long division in one variable, the coefficients may hold other letters */
  function polyDiv(a, b, v) {
    var A = coeffs(a, v), B = coeffs(b, v);
    if (!A || !B) return null;
    while (B.length > 1 && B[B.length - 1] === '0') B.pop();
    var q = [], lb = B[B.length - 1];
    for (var i = A.length - B.length; i >= 0; i--) {
      var c = simp('(' + A[i + B.length - 1] + ')/(' + lb + ')');
      q[i] = c;
      for (var j = 0; j < B.length; j++) A[i + j] = simp('expand((' + A[i + j] + ')-(' + c + ')*(' + B[j] + '))');
    }
    function poly(cs) { var t = []; cs.forEach(function (c, k) { if (c && c !== '0') t.push('(' + c + ')*' + v + '^' + k); }); return t.length ? simp(t.join('+')) : '0'; }
    return [poly(q), poly(A.slice(0, B.length - 1))];
  }
  function sumParts(s) {
    var t = parse(simp(s)), out = [];
    (function walk(n, sgn) {
      if (n.k === 'add') { walk(n.a[0], sgn); walk(n.a[1], sgn); return; }
      if (n.k === 'sub') { walk(n.a[0], sgn); walk(n.a[1], -sgn); return; }
      out.push((sgn < 0 ? '-' : '') + '(' + str(n) + ')');
    })(t, 1);
    return out;
  }
  /* partial fractions in one variable: the polynomial part, then one term for each distinct factor of the
     denominator. Linear factors use the cover-up rule. With real set, a quadratic factor with real roots is
     split first. Anything else is left over one denominator. */
  function partial(s, v, real) {
    var nu = numOf(s), de = denOf(s);
    if (vars(de).indexOf(v) < 0) return s;
    var parts = productParts(simp('factor(' + de + ')')), consts = [], lin = [], other = [];
    parts.forEach(function (p) {
      var pw = /^(.*)\^(\d+)$/.exec(p), ok = pw && balanced(pw[1]);
      var base = ok ? pw[1].replace(/^\((.*)\)$/, '$1') : p, mult = ok ? Number(pw[2]) : 1;
      var d = degree(base, v);
      if (!d) { consts.push(p); return; }
      if (d === 2 && real && mult === 1) {
        var rr = rootsOf(base, v);
        if (rr.length === 2 && !rr.some(hasI)) {
          consts.push(simp('diff(' + base + ',' + v + ',2)/2'));
          rr.forEach(function (r) { lin.push({ f: simp(v + '-(' + r + ')'), r: r }); });
          return;
        }
      }
      if (d === 1 && mult === 1) {
        var c1 = simp('diff(' + base + ',' + v + ')');
        consts.push(c1);
        lin.push({ f: simp('(' + base + ')/(' + c1 + ')'), r: simp('-(' + substitute(base, one(v, '0')) + ')/(' + c1 + ')') });
        return;
      }
      other.push(p);
    });
    var k = consts.length ? consts.map(function (c) { return '(' + c + ')'; }).join('*') : '1';
    var rest = other.length ? other.map(function (o) { return '(' + o + ')'; }).join('*') : '1';
    var full = lin.map(function (l) { return '(' + l.f + ')'; }).concat(['(' + rest + ')']).join('*');
    var qr = polyDiv(nu, full, v);
    if (!qr) return s;
    var terms = [];
    if (qr[0] !== '0') terms.push('(' + simp('simplify((' + qr[0] + ')/(' + k + '))') + ')');
    lin.forEach(function (l, i) {
      var cover = lin.filter(function (_, j) { return j !== i; }).map(function (o) { return '(' + o.f + ')'; }).concat(['(' + rest + ')']).join('*');
      var A = simp(substitute('(' + qr[1] + ')/(' + cover + ')', one(v, '(' + l.r + ')')));
      if (A !== '0') terms.push('(' + simp('simplify((' + A + ')/(' + k + '))') + ')/(' + l.f + ')');
    });
    if (other.length) {
      var leftover = simp('(' + s + ')-(' + (terms.length ? terms.join('+') : '0') + ')');
      if (leftover !== '0') terms.push('(' + leftover + ')');
    }
    return terms.length ? terms.join('+') : '0';
  }
  function limit(s, v, p, dir) {
    if (dir) {
      var at = num(p), vals = [1e-6, 1e-8, 1e-10].map(function (h) {
        try { return Number(N()(s).evaluate(one(v, String(at + (dir > 0 ? h : -h)))).text('decimals')); } catch (e) { return NaN; }
      });
      if (vals.every(function (x) { return x > 1e6; }) && vals[2] > vals[0]) return 'Infinity';
      if (vals.every(function (x) { return x < -1e6; }) && vals[2] < vals[0]) return '-Infinity';
    }
    var out;
    try { out = settle(simp('limit(' + s + ',' + v + ',' + p + ')')); } catch (e) { out = null; }
    if (!out || /limit\(/.test(out)) {
      var pw = topPower(s);
      if (pw) {
        var inner = limit('(' + pw[1] + ')*log(' + pw[0] + ')', v, p, dir);
        if (!/limit\(/.test(inner)) out = simp('e^(' + inner + ')');
      }
    }
    if (!out) throw Err('Undefined');
    if (!dir && /^-?Infinity$/.test(out) && isFinite(num(p))) {
      var l = sideValue(s, v, p, -1), r = sideValue(s, v, p, 1);
      if ((l > 0) !== (r > 0)) return 'undef';
    }
    return out;
  }
  function sideValue(s, v, p, sgn) {
    try { return Number(N()(s).evaluate(one(v, String(num(p) + sgn * 1e-9))).text('decimals')); } catch (e) { return NaN; }
  }
  /* an answer that still holds limit(f, v, p) with f free of v is just f */
  function settle(out) {
    var guard = 0;
    while (out.indexOf('limit(') >= 0 && guard++ < 5) {
      var i = out.indexOf('limit('), depth = 0, j = i + 5;
      for (; j < out.length; j++) { if (out[j] === '(') depth++; if (out[j] === ')') { depth--; if (depth === 0) break; } }
      var parts = splitArgs(out.slice(i + 6, j));
      if (parts.length < 3 || vars(parts[0]).indexOf(parts[1]) >= 0) break;
      out = simp(out.slice(0, i) + '(' + parts[0] + ')' + out.slice(j + 1));
    }
    return out;
  }
  function splitArgs(s) {
    var out = [], depth = 0, cur = '';
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (c === '(' || c === '[') depth++;
      if (c === ')' || c === ']') depth--;
      if (c === ',' && depth === 0) { out.push(cur); cur = ''; continue; }
      cur += c;
    }
    out.push(cur);
    return out;
  }
  /* base and exponent when the whole entry is one power */
  function topPower(s) {
    try { var t = parse(s); if (t.k === 'pow') return [str(t.a[0]), str(t.a[1])]; } catch (e) { return null; }
    return null;
  }
  function integral(a, env) {
    var e = argExpr(a[0], env), v = varName(a[1]);
    if (a.length >= 4) return simp('defint(' + e + ',' + argExpr(a[2], env) + ',' + argExpr(a[3], env) + ',' + v + ')');
    var anti = simp('integrate(' + e + ',' + v + ')');
    if (a.length === 3) anti = simp('(' + anti + ')+(' + argExpr(a[2], env) + ')');
    return anti;
  }
  function approx(s) { var x = num(s); return isFinite(x) ? fmtFloat(x) : s; }
  /* Float 6: six significant digits, trailing zeros dropped */
  function fmtFloat(x) {
    if (x === 0) return '0.';
    var ax = Math.abs(x), s;
    if (ax >= 1e12 || ax < 1e-3) {
      var exp = Math.floor(Math.log10(ax));
      s = Number((x / Math.pow(10, exp)).toPrecision(6)).toString() + 'E' + exp;
    } else s = Number(x.toPrecision(6)).toString();
    if (!/[.E]/.test(s)) s += '.';
    return s.replace('-', '−');
  }

  /* ---------- solving ---------- */
  function equations(node) {
    if (node.k === 'and') return equations(node.a[0]).concat(equations(node.a[1]));
    if (node.k === 'list') return node.a.reduce(function (acc, x) { return acc.concat(equations(x)); }, []);
    return [node];
  }
  function solve(eqNode, varNode, env) {
    var eqs = equations(eqNode);
    var vs = varNode.k === 'list' ? varNode.a.map(varName) : [varName(varNode)];
    if (eqs.length === 1 && vs.length === 1) return solveOne(eqs[0], vs[0], env);
    return solveSystem(eqs.map(function (e) { return relStrings(e, env); }), vs);
  }
  function relStrings(node, env) {
    if (node.k === 'rel') return { op: node.op, l: argExpr(node.a[0], env), r: argExpr(node.a[1], env) };
    return { op: '=', l: argExpr(node, env), r: '0' };
  }
  function realRoots(s, v) { return rootsOf(s, v).filter(function (r) { return !hasI(r); }); }
  function satisfies(eq, v, r) {
    var d = '(' + eq.l + ')-(' + eq.r + ')';
    if (!vars(r).length && vars(d).length === 1) {
      var x = realValue(r), val = realValue(d, one(v, x));
      if (isFinite(val)) return Math.abs(val) < 1e-9 * Math.max(1, Math.abs(x));
    }
    try { return isZero(substitute(d, one(v, r))); } catch (e) { return false; }
  }
  function solveOne(node, v, env) {
    var eq = relStrings(node, env), diff = simp('(' + eq.l + ')-(' + eq.r + ')');
    if (eq.op === '=') {
      if (diff === '0') return { t: 'bool', b: true };
      if (vars(diff).indexOf(v) < 0) return { t: 'bool', b: false };
      var roots = uniq(realRoots(diff, v).filter(function (r) { return satisfies(eq, v, r); }));
      if (!roots.length) return { t: 'bool', b: false };
      return { t: 'sol', alts: sortRoots(roots).map(function (r) { return [{ v: v, op: '=', rhs: r }]; }) };
    }
    if (eq.op === '≠') throw Err('Argument error');
    var coef = simp('diff(' + diff + ',' + v + ')');
    if (vars(coef).indexOf(v) >= 0) throw Err('Not yet supported');
    var c = num(coef);
    if (!isFinite(c) || c === 0) throw Err('Not yet supported');
    var bound = simp('-(' + substitute(diff, one(v, '0')) + ')/(' + coef + ')');
    var flip = { '<': '>', '>': '<', '≤': '≥', '≥': '≤' };
    return { t: 'sol', alts: [[{ v: v, op: c > 0 ? eq.op : flip[eq.op], rhs: bound }]] };
  }
  function uniq(list) { var out = []; list.forEach(function (r) { if (!out.some(function (o) { return isZero('(' + o + ')-(' + r + ')'); })) out.push(r); }); return out; }
  function sortRoots(list) {
    if (list.every(function (r) { return isFinite(num(r)); })) return list.slice().sort(function (a, b) { return num(a) - num(b); });
    return list;
  }
  /* two or more equations: solve one for a variable it holds to the first power, put that into the rest, repeat */
  function solveSystem(eqs, vs) {
    var diffs = eqs.map(function (e) {
      if (e.op !== '=') throw Err('Not yet supported');
      return simp('(' + e.l + ')-(' + e.r + ')');
    });
    var alts = systemAlts(diffs, vs);
    if (!alts.length) return { t: 'bool', b: false };
    alts = alts.map(function (alt) { return vs.map(function (v) { return { v: v, op: '=', rhs: alt[v] }; }); });
    alts.sort(function (A, B) { return num(A[0].rhs) - num(B[0].rhs); });
    return { t: 'sol', alts: alts };
  }
  function systemAlts(diffs, vs) {
    if (!vs.length) return diffs.every(isZero) ? [{}] : [];
    if (diffs.length === 1 && vs.length === 1) return uniq(realRoots(diffs[0], vs[0])).map(function (r) { return one(vs[0], r); });
    for (var i = 0; i < diffs.length; i++) {
      for (var j = 0; j < vs.length; j++) {
        var v = vs[j], d1;
        try { d1 = simp('diff(' + diffs[i] + ',' + v + ')'); } catch (e) { continue; }
        if (d1 === '0' || vars(d1).indexOf(v) >= 0) continue;
        var expr = realRoots(diffs[i], v);
        if (expr.length !== 1) continue;
        var rest = diffs.filter(function (_, k) { return k !== i; }).map(function (d) { return simp(substitute(d, one(v, '(' + expr[0] + ')'))); });
        return systemAlts(rest, vs.filter(function (x) { return x !== v; })).map(function (alt) {
          var val = expr[0];
          Object.keys(alt).forEach(function (k) { val = substitute(val, one(k, '(' + alt[k] + ')')); });
          alt[v] = simp(val);
          return alt;
        });
      }
    }
    throw Err('Not yet supported');
  }
  function zeros(s, v) { return { t: 'list', v: sortRoots(uniq(realRoots(s, v))).map(E) }; }

  /* ---------- writing the answer ---------- */
  var PREC = { or: 1, and: 2, rel: 3, add: 4, sub: 4, mul: 5, div: 5, neg: 6, pow: 7 };
  function fmt(s) {
    var t;
    try { t = parse(s); } catch (e) { return s; }
    return out(t, 0);
  }
  function negPow(e) { return e.k === 'neg' || (e.k === 'num' && Number(e.v) < 0); }
  function posOf(e) { return e.k === 'neg' ? e.a[0] : { k: 'num', v: String(-Number(e.v)) }; }
  function isHalf(e) { return e.k === 'div' && e.a[0].k === 'num' && e.a[0].v === '1' && e.a[1].k === 'num' && e.a[1].v === '2'; }
  function out(t, ctx) {
    var s, p = PREC[t.k] || 9;
    switch (t.k) {
      case 'num': s = t.v; break;
      case 'sym': s = t.v === 'pi' ? 'π' : t.v === 'Infinity' ? '∞' : t.v; break;
      case 'add': case 'sub': s = sumOut(t); break;
      case 'mul': case 'div': s = prodOut(t); if (s.charAt(0) === '−') p = PREC.neg; break;
      case 'neg': s = '−' + out(t.a[0], PREC.neg); break;
      case 'pow':
        if (isHalf(t.a[1])) { s = root(t.a[0]); p = 9; break; }
        if (negPow(t.a[1])) { s = prodOut({ k: 'div', a: [{ k: 'num', v: '1' }, { k: 'pow', a: [t.a[0], posOf(t.a[1])] }] }); p = PREC.div; break; }
        if (t.a[1].k === 'num' && t.a[1].v === '1') { s = out(t.a[0], ctx); p = 9; break; }
        s = out(t.a[0], PREC.pow + 1) + '^' + out(t.a[1], PREC.pow + 1);
        break;
      case 'call':
        if (t.f === 'sqrt') { s = root(t.a[0]); break; }
        s = ({ log: 'ln', log10: 'log', asin: 'sin⁻¹', acos: 'cos⁻¹', atan: 'tan⁻¹' }[t.f] || t.f) + '(' + t.a.map(function (x) { return out(x, 0); }).join(',') + ')';
        break;
      default: s = '?';
    }
    return p < ctx ? '(' + s + ')' : s;
  }
  function root(x) { var inner = out(x, 9); return '√' + (/^[A-Za-z0-9.]+$/.test(inner) ? inner : '(' + out(x, 0) + ')'); }
  /* terms in a sum: by the power of each variable in alphabetical order, highest first, numbers last */
  function sumOut(t) {
    var terms = [];
    (function walk(n, sign) {
      if (n.k === 'add') { walk(n.a[0], sign); walk(n.a[1], sign); return; }
      if (n.k === 'sub') { walk(n.a[0], sign); walk(n.a[1], -sign); return; }
      if (n.k === 'neg') { walk(n.a[0], -sign); return; }
      if (n.k === 'num' && Number(n.v) < 0) { walk({ k: 'num', v: String(-Number(n.v)) }, -sign); return; }
      if (n.k === 'mul' && lead(n) < 0) { walk(dropSign(n), -sign); return; }
      terms.push({ n: n, sign: sign });
    })(t, 1);
    var all = orderVars(vars(str(t)));
    terms.forEach(function (x) { var s = str(x.n); x.c = vars(s).length === 0; x.key = all.map(function (v) { var d = degree(s, v); return isFinite(d) ? d : 0; }); });
    terms.sort(function (a, b) {
      if (a.c !== b.c) return a.c ? 1 : -1;
      for (var i = 0; i < all.length; i++) if (a.key[i] !== b.key[i]) return b.key[i] - a.key[i];
      return 0;
    });
    return terms.map(function (x, i) {
      var body = out(x.n, PREC.add + 1);
      return (x.sign < 0 ? '−' : i ? '+' : '') + body;
    }).join('');
  }
  function lead(n) { while (n.k === 'mul') n = n.a[0]; return n.k === 'neg' || (n.k === 'num' && Number(n.v) < 0) ? -1 : 1; }
  function dropSign(n) {
    if (n.k === 'mul') return { k: 'mul', a: [dropSign(n.a[0]), n.a[1]] };
    if (n.k === 'neg') return n.a[0];
    if (n.k === 'num') return { k: 'num', v: String(-Number(n.v)) };
    return n;
  }
  function prodOut(t) {
    var top = [], bottom = [], sign = 1;
    (function walk(n, inv) {
      if (n.k === 'mul') { walk(n.a[0], inv); walk(n.a[1], inv); return; }
      if (n.k === 'div') { walk(n.a[0], inv); walk(n.a[1], !inv); return; }
      if (n.k === 'neg') { sign = -sign; walk(n.a[0], inv); return; }
      if (n.k === 'pow' && negPow(n.a[1])) {
        var e = posOf(n.a[1]);
        walk(e.k === 'num' && e.v === '1' ? n.a[0] : { k: 'pow', a: [n.a[0], e] }, !inv);
        return;
      }
      if (n.k === 'pow' && n.a[1].k === 'num' && n.a[1].v === '1') { walk(n.a[0], inv); return; }
      if (n.k === 'num' && Number(n.v) < 0) { sign = -sign; (inv ? bottom : top).push({ k: 'num', v: String(-Number(n.v)) }); return; }
      if (n.k === 'num' && n.v === '1') return;
      (inv ? bottom : top).push(n);
    })(t, false);
    function rank(n) {
      if (n.k === 'num') return 0;
      if (n.k === 'sym' && /^(pi|e)$/.test(n.v)) return 1;
      if (!vars(str(n)).length) return 2;
      if (n.k === 'sym' || (n.k === 'pow' && n.a[0].k === 'sym')) return 3;
      return 4;
    }
    function key(n) { return vars(str(n)).join(' '); }
    function order(list) {
      return list.slice().sort(function (a, b) {
        return rank(a) - rank(b) || (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0) || constTerm(a) - constTerm(b);
      });
    }
    function constTerm(n) { var vs = vars(str(n)), o = {}; vs.forEach(function (v) { o[v] = '0'; }); try { return Number(N()(str(n)).evaluate(o).text('decimals')) || 0; } catch (e) { return 0; } }
    function join(list) { return list.length ? order(list).map(function (n) { return out(n, PREC.mul + 1); }).join('·') : '1'; }
    /* a square root of a number under the line moves to the top: 1/√2 is written √2/2 */
    bottom.slice().forEach(function (n) {
      var r = n.k === 'call' && n.f === 'sqrt' ? n.a[0] : n.k === 'pow' && isHalf(n.a[1]) ? n.a[0] : null;
      if (!r || r.k !== 'num') return;
      bottom.splice(bottom.indexOf(n), 1);
      top.push({ k: 'call', f: 'sqrt', a: [r] });
      bottom.push({ k: 'num', v: r.v });
    });
    var tn = 1, bn = 1;
    if (bottom.length) top = top.filter(function (n) { if (n.k === 'num' && /^\d+$/.test(n.v)) { tn *= Number(n.v); return false; } return true; });
    if (bottom.length) bottom = bottom.filter(function (n) { if (n.k === 'num' && /^\d+$/.test(n.v)) { bn *= Number(n.v); return false; } return true; });
    var g = (function gcd(a, b) { return b ? gcd(b, a % b) : a; })(tn, bn) || 1;
    tn /= g; bn /= g;
    if (tn !== 1) top.unshift({ k: 'num', v: String(tn) });
    if (bn !== 1) bottom.unshift({ k: 'num', v: String(bn) });
    var s = join(top);
    if (bottom.length) {
      var den = join(bottom);
      s += '/' + (bottom.length > 1 || /[+−·]/.test(den) ? '(' + den + ')' : den);
    }
    return (sign < 0 ? '−' : '') + s;
  }
  function relSym(op) { return op; }
  function show(v) {
    switch (v.t) {
      case 'expr':
        if (v.s === 'undef') return 'undef';
        if (v.ap && !vars(v.s).length) { var x = num(v.s); if (isFinite(x)) return fmtFloat(x); }
        return fmt(v.s);
      case 'approx': return v.s;
      case 'bool': return v.b ? 'true' : 'false';
      case 'list': return '{' + v.v.map(show).join(',') + '}';
      case 'rel': return fmt(v.l) + relSym(v.op) + fmt(v.r);
      case 'sol': return v.alts.map(function (alt) { return alt.map(function (c) { return c.v + relSym(c.op) + fmt(c.rhs); }).join(' and '); }).join(' or ');
      case 'and': case 'or': return v.v.map(show).join(' ' + v.t + ' ');
      case 'not': return 'not ' + show(v.v);
    }
    return '';
  }

  function run(src, env, opts) {
    var keep = ANGLE;
    ANGLE = opts && opts.angle === 'deg' ? 'deg' : 'rad';
    try {
      var v = evalNode(parse(src), env || {});
      if (opts && opts.approx) v = approxAll(v);
      return { value: v, text: show(v) };
    } finally { ANGLE = keep; }
  }
  function approxAll(v) {
    if (v.t === 'expr') return E(v.s, true);
    if (v.t === 'list') return { t: 'list', v: v.v.map(approxAll) };
    return v;
  }
  return { run: run, parse: parse, show: show, fmt: fmt, isZero: isZero, fmtFloat: fmtFloat, Err: Err };
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined' && module.exports) module.exports = G2CAS;
