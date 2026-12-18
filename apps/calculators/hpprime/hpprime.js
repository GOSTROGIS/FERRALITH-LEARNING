/* Ferralith P-1 CAS: a colour touch-screen graphing calculator with a Home view for numbers and a CAS view for
   exact algebra. This module is its Home and CAS views. Entries are typed in textbook order on one line: a
   function key writes its name with a pair of brackets and leaves the cursor inside, and the right arrow steps
   out. Home answers are decimals to 12 significant digits, CAS answers are exact. The angle setting is Degrees.
   The algebra comes from G2CAS (calculators/nspirecx2cas/g2-cas.js), loaded by the G-2 module before this one.
   The module registers itself with CalcKit when the kit is on the page. */
var FerralithP1 = (function (G) {
  'use strict';

  /* ---------- keys: id, face, shift (blue), alpha (orange) ---------- */
  var KEYS = {
    apps: ['Apps', 'Info', ''], symb: ['Symb', 'Setup', ''], help: ['Help', 'User', ''], esc: ['Esc', 'Clear', ''],
    home: ['⌂', 'Settings', ''], plot: ['Plot', 'Setup', ''], view: ['View', 'Copy', ''], cas: ['CAS', 'Settings', ''],
    num: ['Num', 'Setup', ''], menu: ['Menu', 'Paste', ''],
    up: ['▲', '', ''], dn: ['▼', '', ''], lt: ['◄', '', ''], rt: ['►', '', ''],
    vars: ['Vars', 'Chars', 'A'], tbx: ['Toolbox', 'Mem', 'B'], tmpl: ['▢√▢', 'Units', 'C'], xt: ['x t θ n', 'Define', 'D'],
    frac: ['a b/c', '', 'E'], del: ['⌫', 'Del', ''],
    pow: ['xʸ', 'ⁿ√', 'F'], sin: ['SIN', 'ASIN', 'G'], cos: ['COS', 'ACOS', 'H'], tan: ['TAN', 'ATAN', 'I'],
    ln: ['LN', 'eˣ', 'J'], log: ['LOG', '10ˣ', 'K'],
    sq: ['x²', '√', 'L'], neg: ['+/−', '|x|', 'M'], paren: ['( )', '', 'N'], comma: [',', 'Eval', 'O'], enter: ['Enter', '≈', ''],
    eex: ['EEX', 'Sto ▸', 'P'], d7: ['7', 'List', 'Q'], d8: ['8', '{ }', 'R'], d9: ['9', '!,∞,→', 'S'], div: ['÷', 'x⁻¹', 'T'],
    alpha: ['ALPHA', 'alpha', ''], d4: ['4', 'Matrix', 'U'], d5: ['5', '[ ]', 'V'], d6: ['6', '≤,≥,≠', 'W'], mul: ['×', '∡', 'X'],
    shift: ['Shift', '', ''], d1: ['1', 'Program', 'Y'], d2: ['2', 'i', 'Z'], d3: ['3', 'π', '#'], sub: ['−', 'Base', ':'],
    on: ['On', 'Off', ''], d0: ['0', 'Notes', '"'], dot: ['.', '=', ''], space: ['␣', '_', ''], add: ['+', 'Ans', ';']
  };
  /* what a key writes on the entry line, as [text, how far the cursor steps back into it] */
  var PLAIN = {
    d0: '0', d1: '1', d2: '2', d3: '3', d4: '4', d5: '5', d6: '6', d7: '7', d8: '8', d9: '9', dot: '.',
    add: '+', sub: '−', mul: '×', div: '÷', pow: '^', sq: '^2', neg: '−', eex: 'ᴇ', comma: ',', space: ' ',
    sin: ['SIN()', 1], cos: ['COS()', 1], tan: ['TAN()', 1], ln: ['LN()', 1], log: ['LOG()', 1], paren: ['()', 1]
  };
  var SHIFTED = {
    sin: ['ASIN()', 1], cos: ['ACOS()', 1], tan: ['ATAN()', 1], ln: ['e^()', 1], log: ['ALOG()', 1],
    sq: ['√()', 1], neg: ['ABS()', 1], div: '^−1', d3: 'π', d2: 'i', add: 'Ans', dot: '=', space: '_', d8: ['{}', 1]
  };
  var OPS = { add: 1, sub: 1, mul: 1, div: 1, pow: 1, sq: 1 };
  /* in CAS view the same keys write lower-case names */
  var CAS_NAMES = { 'SIN(': 'sin(', 'COS(': 'cos(', 'TAN(': 'tan(', 'ASIN(': 'asin(', 'ACOS(': 'acos(', 'ATAN(': 'atan(',
    'LN(': 'ln(', 'LOG(': 'log(', 'ALOG(': 'alog(', 'ABS(': 'abs(' };

  var MENUS = {
    tbx: { title: 'CAS', items: [['Algebra ▸ Factor', 'factor()'], ['Algebra ▸ Expand', 'expand()'], ['Solve ▸ Solve', 'solve()'],
      ['Solve ▸ Zeros', 'zeros()'], ['Calculus ▸ Differentiate', 'diff()'], ['Calculus ▸ Integrate', 'int()'],
      ['Calculus ▸ Limit', 'limit()'], ['Integer ▸ GCD', 'gcd()'], ['Integer ▸ LCM', 'lcm()'], ['Integer ▸ Is prime?', 'isprime()']] },
    rel: { title: 'Relations', items: [['≤', '≤'], ['≥', '≥'], ['≠', '≠'], ['<', '<'], ['>', '>'], ['=', '=']] }
  };

  /* ---------- numbers as the Home view writes them: 12 significant digits, no leading zero ---------- */
  function homeNum(x) {
    if (!isFinite(x)) return null;
    if (x === 0) return '0';
    var ax = Math.abs(x), s;
    if (ax >= 1e12 || ax < 1e-11) {
      s = x.toExponential(11).replace(/\.?0+e/, 'e').replace('e+', 'ᴇ').replace('e', 'ᴇ');
    } else {
      s = String(Number(x.toPrecision(12)));
      if (/e/.test(s)) s = Number(s).toFixed(12).replace(/0+$/, '').replace(/\.$/, '');
    }
    return s.replace(/^(-?)0\./, '$1.');
  }
  /* the fraction key: the nearest fraction with a denominator up to 10^6 that matches to 12 digits */
  function toFrac(x) {
    var sign = x < 0 ? -1 : 1, a = Math.abs(x), h0 = 0, h1 = 1, k0 = 1, k1 = 0, b = a;
    for (var i = 0; i < 40; i++) {
      var n = Math.floor(b), h = n * h1 + h0, k = n * k1 + k0;
      if (k > 1e6) break;
      h0 = h1; h1 = h; k0 = k1; k1 = k;
      if (Math.abs(h / k - a) <= 1e-12 * Math.max(1, a)) return { n: sign * h, d: k };
      if (b === n) break;
      b = 1 / (b - n);
    }
    return null;
  }

  /* ---------- the Home and CAS views ---------- */
  function Calc() { this.reset(); }
  var P = Calc.prototype;
  P.reset = function () {
    this.view = 'home'; this.line = ''; this.cur = 0; this.hist = { home: [], cas: [] }; this.sel = null;
    this.shift = false; this.alpha = 0; this.lower = false; this.menu = null; this.err = null;
    this.ans = { home: null, cas: null }; this.off = false; this.lastKey = null;
  };
  P.insert = function (s, back) {
    if (this.sel !== null) this.sel = null;
    if (this.view === 'cas') Object.keys(CAS_NAMES).forEach(function (k) { s = s.split(k).join(CAS_NAMES[k]); });
    this.line = this.line.slice(0, this.cur) + s + this.line.slice(this.cur);
    this.cur += s.length - (back || 0);
  };
  P.backspace = function () {
    if (!this.cur) return;
    var before = this.line.slice(0, this.cur), after = this.line.slice(this.cur);
    var m = /([A-Za-z]+\(|e\^\(|√\(|\(|\{|Ans)$/.exec(before), n = m ? m[0].length : 1;
    if (m && /[({]$/.test(m[0]) && /^[)}]/.test(after)) after = after.slice(1);
    this.line = before.slice(0, -n) + after;
    this.cur -= n;
  };
  P.deleteRight = function () { this.line = this.line.slice(0, this.cur) + this.line.slice(this.cur + 1); };
  /* the entry written for the algebra engine */
  P.source = function (src) {
    var s = src.replace(/ᴇ/g, 'E').replace(/Ans/g, 'ans');
    s = s.replace(/ALOG\(/gi, '10^(').replace(/\b(SIN|COS|TAN|ASIN|ACOS|ATAN|LN|LOG|ABS)\(/g, function (a, f) { return f.toLowerCase() + '('; });
    s = s.replace(/(^|[^A-Za-z])diff\(/g, '$1d(').replace(/(^|[^A-Za-z])int\(/g, '$1integral(');
    return s;
  };
  P.evaluate = function (approx) {
    var src = this.line.trim(), view = this.view, hist = this.hist[view];
    if (!src) {
      if (this.sel !== null) { this.line = hist[this.sel].input; this.cur = this.line.length; this.sel = null; return; }
      if (!hist.length) return;
      src = hist[hist.length - 1].input;
    }
    var env = {}, C = G.G2CAS, r, out, num = null;
    if (this.ans[view]) env.ans = this.ans[view];
    try {
      if (/(^|[^≤≥<>])=([^=]|$)/.test(src) && view === 'home') throw { g2: true, message: 'Syntax Error' };
      r = C.run(this.source(src), env, { angle: 'deg', approx: view === 'home' || approx });
    } catch (e) { this.err = e && e.g2 ? e.message : 'Syntax Error'; return; }
    if (view === 'home') {
      if (r.value.t !== 'expr') { this.err = 'Syntax Error'; return; }
      var t = G.nerdamer(r.value.s).evaluate().text('decimals');
      num = Number(t);
      if (!isFinite(num)) { this.err = /i/.test(t) ? 'Complex result' : 'Error: Undefined result'; return; }
      out = homeNum(num);
      this.ans.home = { t: 'expr', s: String(num), ap: true };
    } else {
      out = r.text.replace(/·/g, '*').replace(/−/g, '-');
      this.ans.cas = r.value;
    }
    hist.push({ input: src, out: out, num: num, form: 0 });
    if (hist.length > 40) hist.shift();
    this.line = ''; this.cur = 0;
  };
  /* a b/c on the last Home answer: decimal, fraction, mixed number, then back to the decimal */
  P.fracKey = function () {
    var hist = this.hist.home, h = hist[hist.length - 1];
    if (this.view !== 'home' || !h || h.num === null || this.line) return;
    var f = toFrac(h.num);
    if (!f || f.d === 1) return;
    var mixed = Math.abs(f.n) > f.d && f.n > 0;
    h.form = h.form === 0 ? 1 : h.form === 1 && mixed ? 2 : 0;
    var w = Math.floor(f.n / f.d);
    h.out = h.form === 0 ? homeNum(h.num) : h.form === 1 ? f.n + '/' + f.d : w + '+' + (f.n - w * f.d) + '/' + f.d;
  };
  P.openMenu = function (id) { this.menu = { id: id, sel: 0 }; };
  P.menuKey = function (id) {
    var m = MENUS[this.menu.id], n = m.items.length;
    if (id === 'up') { this.menu.sel = (this.menu.sel + n - 1) % n; return; }
    if (id === 'dn') { this.menu.sel = (this.menu.sel + 1) % n; return; }
    if (id === 'esc' || id === 'lt') { this.menu = null; return; }
    var pick = null, dg = /^d([0-9])$/.exec(id);
    if (id === 'enter' || id === 'rt') pick = this.menu.sel;
    if (dg) pick = dg[1] === '0' ? 9 : Number(dg[1]) - 1;
    if (pick === null || pick >= n) return;
    var text = m.items[pick][1];
    this.menu = null;
    if (/\)$/.test(text)) this.insert(text, 1); else this.insert(text);
  };
  P.press = function (id) {
    if (this.off) { if (id === 'on') this.off = false; return; }
    if (id === 'shift') { this.shift = !this.shift; return; }
    var shift = this.shift;
    this.shift = false;
    if (id === 'alpha') {
      if (shift) { this.alpha = 1; this.lower = true; return; }
      this.alpha = this.alpha ? 0 : 1; this.lower = false; return;
    }
    if (this.err) { this.err = null; if (id === 'esc' || id === 'enter') return; }
    if (this.menu) { this.menuKey(id); return; }
    if (this.alpha && KEYS[id] && KEYS[id][2]) {
      var ch = KEYS[id][2], low = (this.view === 'cas') !== this.lower;
      this.alpha = 0; this.lower = false;
      this.insert(/[A-Z]/.test(ch) && low ? ch.toLowerCase() : ch);
      this.lastKey = id;
      return;
    }
    this.alpha = 0; this.lower = false;
    switch (id) {
      case 'enter': this.evaluate(shift); break;
      case 'esc':
        if (shift) { this.hist[this.view] = []; this.ans[this.view] = null; }
        this.line = ''; this.cur = 0; this.sel = null;
        break;
      case 'del': if (shift) this.deleteRight(); else this.backspace(); break;
      case 'lt': this.cur = Math.max(0, this.cur - 1); break;
      case 'rt': this.cur = Math.min(this.line.length, this.cur + 1); break;
      case 'up': {
        var hist = this.hist[this.view];
        if (!hist.length || this.line) break;
        this.sel = this.sel === null ? hist.length - 1 : Math.max(0, this.sel - 1);
        break;
      }
      case 'dn':
        if (this.sel === null) break;
        this.sel = this.sel >= this.hist[this.view].length - 1 ? null : this.sel + 1;
        break;
      case 'home': if (!shift) { this.view = 'home'; this.line = ''; this.cur = 0; this.sel = null; } break;
      case 'cas': if (!shift) { this.view = 'cas'; this.line = ''; this.cur = 0; this.sel = null; } break;
      case 'tbx': if (!shift) this.openMenu('tbx'); break;
      case 'xt': if (!shift) this.insert(this.view === 'cas' ? 'x' : 'X'); break;
      case 'frac': if (!shift) this.fracKey(); break;
      case 'on': if (shift) this.off = true; else { this.line = ''; this.cur = 0; } break;
      case 'd6': if (shift) { this.openMenu('rel'); break; } this.type(id, false); break;
      default: this.type(id, shift);
    }
    this.lastKey = id;
  };
  P.type = function (id, shift) {
    var t = shift ? SHIFTED[id] : PLAIN[id];
    if (t === undefined) return;
    /* an operator first on an empty line works on the last answer */
    if (!shift && OPS[id] && !this.line.length && this.ans[this.view]) { this.line = 'Ans'; this.cur = 3; }
    if (Array.isArray(t)) this.insert(t[0], t[1]); else this.insert(t);
  };

  /* ---------- what the screen shows ---------- */
  P.display = function () {
    var hist = this.hist[this.view], last = hist.length ? hist[hist.length - 1].out : '';
    var first = Math.max(0, hist.length - 6);
    return {
      main: last.replace(/−/g, '-'), exp: '', top: this.line, cursor: this.cur, off: this.off, view: this.view,
      hist: hist.slice(first), sel: this.sel === null ? null : this.sel - first,
      menu: this.menu ? { title: MENUS[this.menu.id].title, items: MENUS[this.menu.id].items.map(function (x) { return x[0]; }), sel: this.menu.sel } : null,
      error: this.err, ind: { shift: this.shift, alpha: this.alpha ? (((this.view === 'cas') !== this.lower) ? 'a' : 'A') : '' }
    };
  };
  P.value = function () { var h = this.hist.home; return h.length && h[h.length - 1].num !== null ? h[h.length - 1].num : NaN; };
  P.text = function () { return this.display().main; };
  P.clone = function () {
    var c = new Calc(), self = this;
    Object.keys(this).forEach(function (k) { c[k] = self[k] === undefined ? undefined : JSON.parse(JSON.stringify(self[k])); });
    return c;
  };

  /* ---------- faceplate ---------- */
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function aria(id) {
    var k = KEYS[id];
    return k[0] + (k[1] ? ', shift ' + k[1] : '') + (k[2] ? ', alpha ' + k[2] : '');
  }
  function key(id, cls) {
    var k = KEYS[id];
    return '<div class="p1-cell p1-c-' + id + '"><button type="button" class="ti-k ' + cls + '" data-k="' + id + '" aria-label="' + esc(aria(id)) + '">' +
      '<span class="p1-face">' + esc(k[0]) + '</span><span class="p1-sub" aria-hidden="true"><span class="p1-sh">' + esc(k[1]) +
      '</span><span class="p1-al">' + esc(k[2]) + '</span></span></button></div>';
  }
  var MAIN = [
    ['vars', 'tbx', 'tmpl', 'xt', 'frac', 'del'],
    ['pow', 'sin', 'cos', 'tan', 'ln', 'log'],
    ['sq', 'neg', 'paren', 'comma', 'enter'],
    ['eex', 'd7', 'd8', 'd9', 'div'],
    ['alpha', 'd4', 'd5', 'd6', 'mul'],
    ['shift', 'd1', 'd2', 'd3', 'sub'],
    ['on', 'd0', 'dot', 'space', 'add']
  ];
  function keyClass(id) {
    if (/^d\d$/.test(id) || id === 'dot' || id === 'space') return 'p1-knum';
    if (id === 'alpha') return 'p1-kalpha';
    if (id === 'shift') return 'p1-kshift';
    return 'p1-kfn';
  }
  function faceHtml() {
    var h = '<div class="ti-keys p1-face-plate"><div class="p1-top">';
    h += key('apps', 'p1-ktop') + key('symb', 'p1-ktop') + key('help', 'p1-ktop') + key('esc', 'p1-ktop') +
      key('home', 'p1-ktop') + key('plot', 'p1-ktop') + key('view', 'p1-ktop') + key('cas', 'p1-ktop') +
      key('num', 'p1-ktop') + key('menu', 'p1-ktop');
    h += '<div class="p1-wheel" role="group" aria-label="Cursor keys">' +
      '<button type="button" class="ti-k p1-ar p1-up" data-k="up" aria-label="Up">▴</button>' +
      '<button type="button" class="ti-k p1-ar p1-lt" data-k="lt" aria-label="Left">◂</button>' +
      '<button type="button" class="ti-k p1-ar p1-rt" data-k="rt" aria-label="Right">▸</button>' +
      '<button type="button" class="ti-k p1-ar p1-dn" data-k="dn" aria-label="Down">▾</button></div></div>';
    h += MAIN.map(function (row, i) {
      return '<div class="p1-row p1-row' + (i < 3 ? 'a' : 'b') + '">' + row.map(function (id) { return key(id, keyClass(id)); }).join('') + '</div>';
    }).join('');
    return h + '</div>';
  }
  function screenHtml() {
    return '<div class="p1-head"><p class="p1-name">Ferralith <b>P-1</b> <span>CAS</span></p>' +
      '<div class="ti-lcd p1-lcd"><div class="p1-bar" aria-hidden="true"></div>' +
      '<div class="p1-work" aria-hidden="true"></div><div class="p1-entry" aria-hidden="true"></div>' +
      '<div class="p1-pop" aria-hidden="true"></div><span class="ti-main p1-sr"></span><span class="ti-exp p1-sr"></span></div></div>';
  }
  function pretty(s) {
    var F = G.FerralithG2;
    if (F && F.pretty) { try { return F.pretty(s); } catch (e) { /* plain text below */ } }
    return esc(s);
  }
  function entryHtml(d) {
    var s = d.top || '', c = Math.min(d.cursor === undefined ? s.length : d.cursor, s.length);
    return esc(s.slice(0, c)) + '<span class="p1-cur"></span>' + esc(s.slice(c));
  }
  function paint(root, d) {
    var lcd = root.querySelector('.p1-lcd');
    if (!lcd) return;
    lcd.classList.toggle('is-off', !!d.off);
    var ind = d.ind || {};
    root.querySelector('.p1-bar').innerHTML = '<span class="p1-view">' + (d.view === 'cas' ? 'CAS' : 'Function') + '</span>' +
      '<span class="p1-flags">' + (ind.shift ? '<span class="p1-flag p1-fs">Shift</span>' : '') +
      (ind.alpha ? '<span class="p1-flag p1-fa">' + ind.alpha + '</span>' : '') + '<span>∡°</span></span>';
    var cas = d.view === 'cas';
    root.querySelector('.p1-work').innerHTML = d.off ? '' : (d.hist || []).map(function (h, i) {
      return '<div class="p1-pair' + (d.sel === i ? ' p1-sel' : '') + '"><div class="p1-in">' + (cas ? pretty(h.input) : esc(h.input)) +
        '</div><div class="p1-out">' + (cas ? pretty(h.out) : esc(h.out)) + '</div></div>';
    }).join('');
    var work = root.querySelector('.p1-work');
    work.scrollTop = work.scrollHeight;
    root.querySelector('.p1-entry').innerHTML = d.off ? '' : entryHtml(d);
    var pop = root.querySelector('.p1-pop');
    if (d.error) pop.innerHTML = '<div class="p1-dlg"><p>' + esc(d.error) + '</p><p class="p1-ok">OK</p></div>';
    else if (d.menu) pop.innerHTML = '<div class="p1-menu"><p class="p1-menu-t">' + esc(d.menu.title) + '</p>' + d.menu.items.map(function (it, i) {
      return '<p class="' + (i === d.menu.sel ? 'p1-on' : '') + '"><span>' + (i < 9 ? i + 1 : i === 9 ? 0 : '') + '</span>' + esc(it) + '</p>';
    }).join('') + '</div>';
    else pop.innerHTML = '';
    root.querySelector('.ti-main').textContent = d.off ? '' : d.main;
  }

  /* ---------- keys for the worked solutions ---------- */
  function K(k, shift) { return { key: k, shift: shift || null }; }
  var FNKEYS = {
    sin: [K('sin')], cos: [K('cos')], tan: [K('tan')], asin: [K('sin', 'shift')], acos: [K('cos', 'shift')], atan: [K('tan', 'shift')],
    sqrt: [K('sq', 'shift')], log: [K('log')], ln: [K('ln')], tenx: [K('log', 'shift')], ex: [K('ln', 'shift')]
  };
  var SPEC = {
    angle: 'DEG',
    separator: [K('esc')],
    keys: function (name, arg) {
      switch (name) {
        case 'num': return [{ num: arg }];
        case 'neg': return [K('neg')];
        case 'ee': return [K('eex')];
        case 'lp': return [K('paren')];
        case 'rp': case 'close': return [K('rt')];
        case 'comma': return [K('comma')];
        case 'add': case 'sub': case 'mul': case 'div': case 'pow': return [K(name)];
        case 'pi': return [K('d3', 'shift')];
        case 'fn': return FNKEYS[arg] || null;
        case 'post':
          if (arg === 'sq') return [K('sq')];
          if (arg === 'inv') return [K('div', 'shift')];
          if (arg === 'cube') return [K('pow'), { num: '3' }];
          return null;
        case 'fracsep': return arg === 'num' ? [K('div')] : null;
        case 'eq': return [K('enter')];
        case 'clear': return [K('esc')];
      }
      return null;
    }
  };
  function translate(seq) { return G.CalcInfix.translate(seq, SPEC); }
  function label(t) { var k = KEYS[t.key]; return k ? (t.shift && k[1] ? k[1] : k[0]) : t.key; }
  function kind(t) {
    if (t.key === 'shift') return '2nd';
    if (t.shift) return 'fn';
    if (/^d\d$/.test(t.key) || t.key === 'dot' || t.key === 'neg') return 'num';
    if ({ add: 1, sub: 1, mul: 1, div: 1, enter: 1 }[t.key]) return 'op';
    return 'fn';
  }
  var KB = {
    '0': 'd0', '1': 'd1', '2': 'd2', '3': 'd3', '4': 'd4', '5': 'd5', '6': 'd6', '7': 'd7', '8': 'd8', '9': 'd9', '.': 'dot',
    '+': 'add', '-': 'sub', '*': 'mul', '/': 'div', '^': 'pow', '(': 'paren', ',': 'comma', ' ': 'space',
    Enter: 'enter', Backspace: 'del', ArrowLeft: 'lt', ArrowRight: 'rt', ArrowUp: 'up', ArrowDown: 'dn'
  };
  /* a letter typed on the computer keyboard goes in as typed; ) steps out of the brackets */
  var LETTER = {};
  Object.keys(KEYS).forEach(function (id) { var a = KEYS[id][2]; if (/^[A-Z]$/.test(a)) LETTER[a] = id; });
  function keydown(e, calc) {
    if (e.key === ')') return 'rt';
    if (/^[a-zA-Z]$/.test(e.key) && LETTER[e.key.toUpperCase()]) {
      calc.alpha = 1;
      calc.lower = (e.key === e.key.toLowerCase()) === (calc.view === 'home');
      return LETTER[e.key.toUpperCase()];
    }
    return null;
  }
  var plugin = {
    id: 'hpprime', name: 'Ferralith P-1 CAS', short: 'P-1', logic: 'algebraic',
    start: [K('esc'), K('esc')],
    sub: { pre: 'Start with ', post: ' in Home view, with the angle set to Degrees.' },
    label: label, kind: kind, translate: translate,
    newCalc: function () { return new Calc(); },
    examIntro: 'Use the Ferralith P-1 CAS in Home view with the angle set to Degrees.',
    screenHtml: screenHtml, faceHtml: faceHtml, paint: paint, keydown: keydown,
    faceLabel: function (id) { return KEYS[id] ? KEYS[id][0] : id; },
    help: 'Keyboard: digits, + − × ÷ ^ and commas type into the entry line, ( opens a pair of brackets and ) or the right arrow steps out. Letters type with ALPHA. Enter works it out, Backspace deletes and ▲ ▼ pick an earlier entry. ⌂ opens Home view, where answers are decimals, and CAS opens CAS view, where answers are exact. Shift then Enter gives a decimal in CAS view. a b/c turns the last Home answer into a fraction. Toolbox opens the CAS menu.',
    ind: [], keyboard: KB, shiftLabels: { shift: 'Shift' }
  };
  function hook() {
    if (G.CalcKit && G.CalcKit.register && G.CalcInfix && G.G2CAS) { G.CalcKit.register(plugin); return true; }
    return false;
  }
  if (!hook() && G.document) G.document.addEventListener('DOMContentLoaded', hook);
  return { Calc: Calc, KEYS: KEYS, SPEC: SPEC, plugin: plugin, homeNum: homeNum, toFrac: toFrac };
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined' && module.exports) module.exports = FerralithP1;
