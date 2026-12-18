/* Ferralith calculators: on-paper key order for calculators that take an expression as it is written
   (the S-32, the N-99 and the G-2 CAS).
   The kit writes every worked solution once, as an S-30 key sequence. CalcTranslate.readTI turns that sequence
   into an expression tree. CalcInfix.emit writes the tree back out in written order (functions before their
   argument, then a closing bracket) as abstract steps, and a model's spec turns each step into its own keys.
   A step the spec has no keys for throws CalcTranslate.Unsupported, so the kit shows the S-30 keys with a note.
   Spec: { keys(name, arg) -> [{key, shift}|{num}] or null, angle: 'DEG' start mode, fnClose: true when a
   function opens its own bracket } */
var CalcInfix = (function (G) {
  'use strict';
  function X() { return G.CalcTranslate; }
  function unsupported(what) { var U = X().Unsupported; throw new U(what); }

  /* how tightly each node binds when written out (higher binds tighter) */
  var POST = { sq: 1, cube: 1, inv: 1, fact: 1 };
  var PRE = { sin: 1, cos: 1, tan: 1, asin: 1, acos: 1, atan: 1, sinh: 1, cosh: 1, tanh: 1, asinh: 1, acosh: 1, atanh: 1,
    sqrt: 1, cbrt: 1, log: 1, ln: 1, tenx: 1, ex: 1 };
  function prio(n, tplMode) {
    switch (n.t) {
      case 'num': return n.neg ? 6 : 11;
      case 'frac': return n.neg ? 6 : tplMode ? 11 : 9.5;
      case 'pi': case 'mem': case 'coordref': case 'coord': return 11;
      case 'dmslit': return 9;
      case 'un':
        if (n.fn === 'neg') return 6;
        if (POST[n.fn]) return 9;
        return 11;
      case 'bin': return { pow: 8, root: 8, ncr: 5, npr: 5, mul: 3, div: 3, add: 2, sub: 2 }[n.op];
      case 'pct': return 9;
      case 'pctof': return 3;
    }
    return 11;
  }

  function emit(prog, spec, st) {
    var out = [];
    st = st || { mode: spec.angle || 'DEG', fix: null, notation: 'FLO' };
    function put(name, arg) {
      var t = spec.keys(name, arg);
      if (!t) unsupported(name + (arg !== undefined ? ' ' + arg : ''));
      t.forEach(function (x) { out.push(x.num != null ? { num: String(x.num) } : { key: x.key, shift: x.shift || null }); });
    }
    var T = !!spec.tpl;
    /* templates (spec.tpl): a key opens a fraction, root or power with slots, and ► leaves each slot */
    var TPLFN = { sqrt: 1, cbrt: 1, tenx: 1, ex: 1 };
    function opt(name, arg) { var t = spec.keys(name, arg); if (t) t.forEach(function (x) { out.push(x.num != null ? { num: String(x.num) } : { key: x.key, shift: x.shift || null }); }); }
    function digits(s) { put('num', s); }
    function number(n) {
      if (n.neg) put('neg');
      digits(n.s);
      if (n.ee !== null && n.ee !== undefined) { put('ee'); if (n.eeNeg) put('neg'); digits(n.ee || '0'); if (T) put('eeEnd'); }
    }
    function wrap(fn) { put('lp'); fn(); put('rp'); }
    function sub(n, need) { if (prio(n, T) < need) wrap(function () { node(n); }); else node(n); }
    function node(n) {
      switch (n.t) {
        case 'num': number(n); return;
        case 'pi': put('pi'); return;
        case 'mem': put('mem', n.slot); return;
        case 'coordref': unsupported('coordinate part inside an expression');
        case 'frac':
          if (n.neg) put('neg');
          if (T) {
            if (n.w !== null) { put('mixedOpen'); digits(n.w); put('slotNext'); }
            else put('fracOpen');
            digits(n.n); put('fracDown'); digits(n.d); put('slotEnd');
            return;
          }
          if (n.w !== null) { digits(n.w); put('fracsep', 'unit'); }
          digits(n.n); put('fracsep', 'num'); digits(n.d);
          return;
        case 'dmslit':
          if (n.neg) put('neg');
          digits(n.d); put('deg'); digits(n.m); put('min'); digits(n.s); put('sec');
          return;
        case 'un': {
          if (n.fn === 'neg') { put('neg'); sub(n.a, 6.5); return; }
          if (n.fn === 'dmsdd') { var dl = dmsLiteral(n.a); if (!dl) unsupported('DMS to decimal of a result'); node(dl); return; }
          if (POST[n.fn]) { sub(n.a, 9.5); put('post', n.fn); return; }
          if (n.fn === 'cbrt' && !spec.keys('fn', 'cbrt')) { node({ t: 'bin', op: 'root', l: n.a, r: { t: 'num', s: '3', neg: false, ee: null } }); return; }
          if (!PRE[n.fn]) unsupported('function ' + n.fn);
          put('fn', n.fn);
          node(n.a);
          put(T && TPLFN[n.fn] ? 'slotEnd' : 'close', n.fn);
          return;
        }
        case 'bin': {
          var pr = prio(n);
          if (n.op === 'root') {
            /* the S-30's y ˣ√ x is the x-th root of y: written index first, ˣ√, then the radicand */
            if (T) { put('root'); node(n.r); put('slotNext'); node(n.l); put('slotEnd'); return; }
            sub(n.r, pr + 0.5); put('root'); sub(n.l, pr + 0.5); return;
          }
          if (T && n.op === 'pow') { sub(n.l, pr + 0.5); put('pow'); node(n.r); put('slotEnd'); return; }
          sub(n.l, pr + (n.op === 'pow' ? 0.5 : 0));
          put(n.op);
          sub(n.r, pr + 0.5);
          return;
        }
        case 'pct': sub(n.a, 9.5); put('post', 'pct'); return;
        case 'pctof': sub(n.base, 3.5); put('mul'); sub(n.a, 3.5); put('div'); digits('100'); return;
        case 'coord':
          put('coord', (n.kind === 'r2p' ? 'r2p' : 'p2r') + n.part);
          node(n.a); put('comma'); node(n.b); put('close');
          return;
        case 'drgc': unsupported('angle unit conversion');
      }
      unsupported('node ' + n.t);
    }
    function dmsLiteral(a) {
      if (a.t !== 'num' || a.ee !== null && a.ee !== undefined) return null;
      var s = a.s, ip = s.split('.')[0] || '0', fp = (s.split('.')[1] || '');
      var mm = (fp + '00').slice(0, 2), ss = fp.length > 2 ? fp.slice(2, 4) + (fp.length > 4 ? '.' + fp.slice(4) : '') : '0';
      return { t: 'dmslit', d: String(parseInt(ip, 10)), m: String(parseInt(mm, 10)), s: String(Number(ss)), neg: a.neg };
    }
    /* angle units inside one expression must all be the same: the model is set once, before it */
    function trigModes(n, acc) {
      if (!n || typeof n !== 'object') return acc;
      if ((n.t === 'un' && n.mode) || n.t === 'coord') acc[n.mode] = 1;
      ['a', 'b', 'l', 'r', 'base'].forEach(function (k) { trigModes(n[k], acc); });
      return acc;
    }
    function setMode(m) { if (m === 'GRAD') m = 'GRD'; if (m && m !== st.mode) { put('mode', { from: st.mode, to: m }); st.mode = m; } }
    prog.events.forEach(function (ev) {
      if (ev.mode) return;
      if (ev.store) {
        var md = Object.keys(trigModes(ev.node, {}));
        if (md.length > 1) unsupported('angle unit changed inside one expression');
        setMode(md[0]);
        node(ev.node); put('store', ev.store); put('eq'); put('clear');
        return;
      }
      if (ev.fmt !== undefined) { if (ev.fmt !== st.fix) put('fix', { from: st.fix, to: ev.fmt }); st.fix = ev.fmt; return; }
      if (ev.notation) { var nt = ev.notation.toUpperCase(); if (nt !== st.notation) put('notation', { from: st.notation, to: nt }); st.notation = nt; return; }
    });
    var x = prog.x, modes = Object.keys(trigModes(x, {}));
    if (modes.length > 1) unsupported('angle unit changed inside one expression');
    /* a sequence that stops part way shows the value worked out so far: that value is the whole entry here */
    setMode(modes[0]);
    if (x.t === 'drgc') {
      /* convert an angle: set the target unit, then mark the value with the unit it is in */
      setMode(x.to);
      sub(x.a, 9.5); put('unit', x.from);
    } else node(x);
    put('eq');
    if (x.t === 'coord') opt('coordPick', x.part);
    if (prog.showDms) { put('todms'); put('eq'); }
    (prog.disp || []).forEach(function (d) { put(d === 'fd' ? 'fd' : 'dc'); put('eq'); });
    return out;
  }

  /* rows of a worked solution are joined with " ON/C ON/C " in the S-30 sequence: each row is written on its own,
     with the model's own clear between rows */
  function translate(seq, spec) {
    var rows = String(seq).trim().split(/\s+ON\/C\s+ON\/C\s+/), out = [], st = { mode: 'DEG', fix: null, notation: 'FLO' };
    rows.forEach(function (r, i) {
      if (i) out = out.concat(spec.separator);
      out = out.concat(emit(X().readTI(r), spec, st));
    });
    return out;
  }

  return { emit: emit, translate: translate, prio: prio };
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined' && module.exports) module.exports = CalcInfix;
