/* Ferralith G-2 CAS: a colour-screen handheld with exact algebra. This module is its Calculator app.
   Entries are typed on one line and worked out with ENTER. The history above shows each entry and its answer in
   textbook form: stacked fractions, roots and powers. Answers are exact unless the entry holds a decimal, or
   ctrl ENTER asks for a decimal. Calculations use the Degree angle setting.
   The algebra comes from G2CAS (g2-cas.js). The module registers itself with CalcKit when the kit is on the page. */
var FerralithG2 = (function (G) {
  'use strict';

  /* ---------- keys: id, face, ctrl label ---------- */
  var KEYS = {
    esc: ['esc', 'undo'], scratch: ['▦', 'save'], tab: ['tab', ''], on: ['⌂ on', 'off'], doc: ['doc ▾', '+ page'], menu: ['menu', '▤'],
    up: ['▲', ''], dn: ['▼', ''], lt: ['◄', ''], rt: ['►', ''], click: ['●', ''],
    ctrl: ['ctrl', ''], shift: ['⇧ shift', 'CAPS'], var: ['var', 'sto→'], del: ['del', 'clear'],
    eq: ['=', '≠≥▸'], trig: ['trig', '?'], tmpl: ['▢{▢', '≔'], cat: ['▤▤', '∞β°'],
    pow: ['^', 'ⁿ√x'], sq: ['x²', '√'], mul: ['×', '""'], div: ['÷', ''],
    exp: ['eˣ', 'ln'], tenx: ['10ˣ', 'log'], add: ['+', ''], sub: ['−', ''],
    lp: ['(', '[ ]'], rp: [')', '{ }'], dot: ['.', 'capture'], neg: ['(−)', 'ans'], enter: ['enter', '≈'],
    ee: ['EE', ''], punc: ['?!▸', ''], pi: ['π▸', ''], flag: ['⚐▸', ''], comma: [',', ''], ret: ['↵', ''], space: ['␣', '']
  };
  '0123456789'.split('').forEach(function (c) { KEYS['d' + c] = [c, '']; });
  'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach(function (c) { KEYS['k' + c] = [c, '']; });
  KEYS.d0[1] = '';

  /* what each key types into the entry line, with and without ctrl. A trailing "(" opens the function. */
  var TYPE = {
    d0: '0', d1: '1', d2: '2', d3: '3', d4: '4', d5: '5', d6: '6', d7: '7', d8: '8', d9: '9', dot: '.', neg: '−',
    add: '+', sub: '−', mul: '×', div: '÷', pow: '^', sq: '^2', exp: 'e^(', tenx: '10^(', lp: '(', rp: ')', eq: '=',
    ee: 'ᴇ', pi: 'π', comma: ',', space: ' '
  };
  var CTRL = { sq: '√(', exp: 'ln(', tenx: 'log(', neg: 'ans', rp: '{', lp: '[' };
  var OPS = { add: 1, sub: 1, mul: 1, div: 1, pow: 1, sq: 1 };

  var MENUS = {
    trig: { title: 'trig', items: [['sin', 'sin('], ['cos', 'cos('], ['tan', 'tan('], ['sin⁻¹', 'sin⁻¹('], ['cos⁻¹', 'cos⁻¹('], ['tan⁻¹', 'tan⁻¹(']] },
    rel: { title: 'Relations', items: [['≠', '≠'], ['≥', '≥'], ['≤', '≤'], ['>', '>'], ['<', '<']] },
    menu: { title: 'Calculator', items: [
      ['Algebra ▸ Solve', 'solve('], ['Algebra ▸ Factor', 'factor('], ['Algebra ▸ Expand', 'expand('], ['Algebra ▸ Zeros', 'zeros('],
      ['Algebra ▸ Proper fraction', 'propFrac('], ['Calculus ▸ Derivative', 'd('], ['Calculus ▸ Integral', '∫('], ['Calculus ▸ Limit', 'limit('],
      ['Number ▸ Approximate', 'approx('], ['Number ▸ Is prime', 'isPrime('], ['Number ▸ Greatest common divisor', 'gcd('],
      ['Number ▸ Least common multiple', 'lcm(']] },
    cat: { title: 'Catalog', items: [['approx(', 'approx('], ['d(', 'd('], ['expand(', 'expand('], ['factor(', 'factor('], ['gcd(', 'gcd('],
      ['integral(', '∫('], ['isPrime(', 'isPrime('], ['lcm(', 'lcm('], ['limit(', 'limit('], ['propFrac(', 'propFrac('], ['solve(', 'solve('],
      ['zeros(', 'zeros(']] }
  };

  /* ---------- the Calculator app ---------- */
  function Calc() { this.reset(); }
  var P = Calc.prototype;
  P.reset = function () {
    this.line = ''; this.cur = 0; this.hist = []; this.sel = null; this.ctrl = false; this.shift = false; this.caps = false;
    this.menu = null; this.err = null; this.ans = null; this.off = false;
  };
  P.insert = function (s) {
    if (this.sel !== null) this.sel = null;
    this.line = this.line.slice(0, this.cur) + s + this.line.slice(this.cur);
    this.cur += s.length;
  };
  P.backspace = function () {
    if (!this.cur) return;
    var before = this.line.slice(0, this.cur), m = /(sin⁻¹\(|cos⁻¹\(|tan⁻¹\(|[A-Za-z]+\(|e\^\(|10\^\(|√\(|ans)$/.exec(before);
    var n = m ? m[0].length : 1;
    this.line = before.slice(0, -n) + this.line.slice(this.cur);
    this.cur -= n;
  };
  P.evaluate = function (approx) {
    var src = this.line.trim();
    if (!src) {
      if (this.sel !== null) { var h = this.hist[this.sel]; this.line = h.input; this.cur = this.line.length; this.sel = null; }
      return;
    }
    var env = {};
    if (this.ans !== null) env.ans = this.ans;
    var C = G.G2CAS, r;
    try { r = C.run(src.replace(/ᴇ/g, 'E'), env, { angle: 'deg', approx: approx }); }
    catch (e) { this.err = e.g2 ? e.message : 'Syntax error'; return; }
    this.ans = r.value;
    this.hist.push({ input: src, out: r.text });
    if (this.hist.length > 40) this.hist.shift();
    this.line = ''; this.cur = 0;
  };
  P.openMenu = function (id) { this.menu = { id: id, sel: 0 }; };
  P.menuKey = function (id) {
    var m = MENUS[this.menu.id], n = m.items.length;
    if (id === 'up') { this.menu.sel = (this.menu.sel + n - 1) % n; return; }
    if (id === 'dn') { this.menu.sel = (this.menu.sel + 1) % n; return; }
    if (id === 'esc' || id === 'lt') { this.menu = null; return; }
    var pick = null;
    if (id === 'enter' || id === 'click' || id === 'rt') pick = this.menu.sel;
    var dg = /^d([1-9])$/.exec(id);
    if (dg && Number(dg[1]) <= n) pick = Number(dg[1]) - 1;
    if (pick === null) return;
    var text = m.items[pick][1];
    this.menu = null;
    this.insert(text);
  };
  P.press = function (id) {
    if (this.off) { if (id === 'on') this.off = false; return; }
    if (id === 'ctrl') { this.ctrl = !this.ctrl; return; }
    var ctrl = this.ctrl;
    this.ctrl = false;
    if (this.err) { this.err = null; if (id === 'esc' || id === 'enter' || id === 'click') return; }
    if (this.menu) { this.menuKey(id); return; }
    if (id === 'shift') { if (ctrl) this.caps = !this.caps; else this.shift = !this.shift; return; }
    var letter = /^k([A-Z])$/.exec(id);
    if (letter) {
      var upper = this.caps !== this.shift;
      this.shift = false;
      this.insert(upper ? letter[1] : letter[1].toLowerCase());
      this.lastKey = id;
      return;
    }
    switch (id) {
      case 'enter': this.evaluate(ctrl); break;
      case 'click': if (this.sel !== null) this.evaluate(false); break;
      case 'del': if (ctrl) { this.line = ''; this.cur = 0; } else this.backspace(); break;
      case 'esc': this.sel = null; break;
      case 'lt': this.cur = Math.max(0, this.cur - 1); break;
      case 'rt': this.cur = Math.min(this.line.length, this.cur + 1); break;
      case 'up':
        if (!this.hist.length) break;
        this.sel = this.sel === null ? this.hist.length - 1 : Math.max(0, this.sel - 1);
        break;
      case 'dn':
        if (this.sel === null) break;
        this.sel = this.sel >= this.hist.length - 1 ? null : this.sel + 1;
        break;
      case 'trig': this.openMenu('trig'); break;
      case 'menu': this.openMenu('menu'); break;
      case 'cat': this.openMenu('cat'); break;
      case 'eq': if (ctrl) this.openMenu('rel'); else this.insert('='); break;
      case 'on': if (ctrl) this.off = true; break;
      case 'rp':
        if (ctrl) { this.insert('{}'); this.cur -= 1; } else this.insert(')');
        break;
      default:
        /* an operator first on an empty line works on the last answer */
        if (!ctrl && OPS[id] && !this.line.length && this.ans !== null) { this.line = 'ans'; this.cur = 3; }
        /* a ctrl function this Calculator app does not have leaves the entry line as it is */
        if (ctrl) { if (CTRL[id]) this.insert(CTRL[id]); break; }
        if (TYPE[id] !== undefined) this.insert(TYPE[id]);
    }
    this.lastKey = id;
  };

  /* ---------- what the screen shows ---------- */
  P.display = function () {
    var last = this.hist.length ? this.hist[this.hist.length - 1].out : '';
    return {
      main: last.replace(/−/g, '-'), exp: '', top: this.line, cursor: this.cur, off: this.off,
      hist: this.hist.slice(-6), sel: this.sel === null ? null : this.sel - Math.max(0, this.hist.length - 6),
      menu: this.menu ? { title: MENUS[this.menu.id].title, items: MENUS[this.menu.id].items.map(function (x) { return x[0]; }), sel: this.menu.sel } : null,
      error: this.err, ind: { ctrl: this.ctrl, shift: this.shift, caps: this.caps }
    };
  };
  P.value = function () { var v = this.ans; return v && v.t === 'expr' ? Number(G.nerdamer(v.s).evaluate().text('decimals')) : NaN; };
  P.text = function () { return this.display().main; };
  P.clone = function () {
    var c = new Calc(), self = this;
    Object.keys(this).forEach(function (k) { c[k] = self[k] === undefined ? undefined : JSON.parse(JSON.stringify(self[k])); });
    return c;
  };

  /* ---------- textbook form ---------- */
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  var REL = { '=': '=', '≠': '≠', '<': '&lt;', '>': '&gt;', '≤': '≤', '≥': '≥' };
  var LEVEL = { or: 1, and: 2, rel: 3, add: 4, sub: 4, mul: 5, div: 5, neg: 6, pow: 7 };
  function half(e) { return e.k === 'div' && e.a[0].k === 'num' && e.a[0].v === '1' && e.a[1].k === 'num' && e.a[1].v === '2'; }
  function br(h) { return '<span class="g2-br">(</span>' + h + '<span class="g2-br">)</span>'; }
  function name(f) { return { sqrt: '√', integral: '∫', log10: 'log', asin: 'sin⁻¹', acos: 'cos⁻¹', atan: 'tan⁻¹' }[f] || f; }
  function tex(t, ctx) {
    var h, lv = LEVEL[t.k] || 9;
    switch (t.k) {
      case 'num': h = esc(t.v.replace('E', 'ᴇ')); break;
      case 'sym': h = t.v === 'pi' ? 'π' : t.v === 'Infinity' ? '∞' : /^[A-Za-z]$/.test(t.v) ? '<i>' + esc(t.v) + '</i>' : esc(t.v); break;
      case 'bool': h = t.v ? 'true' : 'false'; break;
      case 'add': h = tex(t.a[0], 4) + '+' + tex(t.a[1], 5); break;
      case 'sub': h = tex(t.a[0], 4) + '−' + tex(t.a[1], 5); break;
      case 'mul': h = tex(t.a[0], 5) + '·' + tex(t.a[1], 6); break;
      case 'div': h = '<span class="g2-fr"><span class="g2-nu">' + tex(t.a[0], 0) + '</span><span class="g2-de">' + tex(t.a[1], 0) + '</span></span>'; lv = 9; break;
      case 'neg': h = '−' + tex(t.a[0], 6); break;
      case 'pow':
        if (half(t.a[1])) { h = rootHtml(t.a[0]); lv = 9; break; }
        h = tex(t.a[0], 8) + '<sup class="g2-sup">' + tex(t.a[1], 0) + '</sup>';
        break;
      case 'call':
        if (t.f === 'sqrt') { h = rootHtml(t.a[0]); break; }
        h = esc(name(t.f)) + br(t.a.map(function (x) { return tex(x, 0); }).join(','));
        lv = 9;
        break;
      case 'list': h = '{' + t.a.map(function (x) { return tex(x, 0); }).join(',') + '}'; break;
      case 'rel': h = tex(t.a[0], 4) + REL[t.op] + tex(t.a[1], 4); break;
      case 'and': case 'or': h = tex(t.a[0], lv) + ' <span class="g2-w">' + t.k + '</span> ' + tex(t.a[1], lv + 1); break;
      case 'not': h = '<span class="g2-w">not</span> ' + tex(t.a[0], 6); break;
      case 'with': h = tex(t.e, 1) + '|' + tex(t.c, 1); lv = 0; break;
      default: h = '?';
    }
    return lv < ctx ? br(h) : h;
  }
  function rootHtml(x) { return '<span class="g2-root"><span class="g2-rs">√</span><span class="g2-rad">' + tex(x, 0) + '</span></span>'; }
  function pretty(s) {
    try { return tex(G.G2CAS.parse(s.replace(/ᴇ/g, 'E')), 0); } catch (e) { return esc(s); }
  }

  /* ---------- faceplate ---------- */
  var TOP = [['esc', 'pad', 'on'], ['scratch', 'pad', 'doc'], ['tab', 'pad', 'menu']];
  var MID = [
    ['ctrl', 'shift', '', 'var', 'del'],
    [['eq', 'trig'], 'd7', 'd8', 'd9', ['tmpl', 'cat']],
    [['pow', 'sq'], 'd4', 'd5', 'd6', ['mul', 'div']],
    [['exp', 'tenx'], 'd1', 'd2', 'd3', ['add', 'sub']],
    [['lp', 'rp'], 'd0', 'dot', 'neg', 'enter']
  ];
  var LETTERS = [
    ['ee', 'kA', 'kB', 'kC', 'kD', 'kE', 'kF', 'kG', 'punc'],
    ['pi', 'kH', 'kI', 'kJ', 'kK', 'kL', 'kM', 'kN', 'flag'],
    ['comma', 'kO', 'kP', 'kQ', 'kR', 'kS', 'kT', 'kU', 'ret'],
    ['', 'kV', 'kW', 'kX', 'kY', 'kZ', 'space', '']
  ];
  function btn(id, cls) {
    var k = KEYS[id], aria = k[0] + (k[1] ? ', ctrl ' + k[1] : '');
    return '<button type="button" class="ti-k ' + cls + '" data-k="' + id + '" aria-label="' + esc(aria) + '">' + esc(k[0]) + '</button>';
  }
  function cell(id, cls) {
    if (!id) return '<div class="g2-cell g2-gap"></div>';
    if (Array.isArray(id)) {
      return '<div class="g2-cell g2-pair"><span class="g2-c2" aria-hidden="true"><span>' + esc(KEYS[id[0]][1]) + '</span><span>' + esc(KEYS[id[1]][1]) + '</span></span>' +
        '<div class="g2-twin">' + btn(id[0], 'g2-kfn g2-kl') + btn(id[1], 'g2-kfn g2-kr') + '</div></div>';
    }
    return '<div class="g2-cell g2-c-' + id + '"><span class="g2-c2" aria-hidden="true">' + esc(KEYS[id][1]) + '</span>' + btn(id, cls) + '</div>';
  }
  function midClass(id) {
    if (/^d\d$/.test(id) || id === 'dot' || id === 'neg') return 'g2-knum';
    if (id === 'ctrl') return 'g2-kctrl';
    return 'g2-kfn';
  }
  function faceHtml() {
    var h = '<div class="ti-keys g2-face"><div class="g2-top">';
    h += '<div class="g2-col">' + TOP.map(function (r) { return cell(r[0], 'g2-kfn'); }).join('') + '</div>';
    h += '<div class="g2-pad" role="group" aria-label="Touchpad"><div class="g2-pad-in">' +
      '<button type="button" class="ti-k g2-ar g2-up" data-k="up" aria-label="Up">▴</button>' +
      '<button type="button" class="ti-k g2-ar g2-lt" data-k="lt" aria-label="Left">◂</button>' +
      '<button type="button" class="ti-k g2-click" data-k="click" aria-label="Click">●</button>' +
      '<button type="button" class="ti-k g2-ar g2-rt" data-k="rt" aria-label="Right">▸</button>' +
      '<button type="button" class="ti-k g2-ar g2-dn" data-k="dn" aria-label="Down">▾</button></div></div>';
    h += '<div class="g2-col">' + TOP.map(function (r) { return cell(r[2], 'g2-kfn'); }).join('') + '</div></div>';
    h += '<div class="g2-mid">' + MID.map(function (r) { return r.map(function (id) { return cell(id, midClass(id)); }).join(''); }).join('') + '</div>';
    h += '<div class="g2-abc">' + LETTERS.map(function (r) {
      return '<div class="g2-row">' + r.map(function (id) {
        if (!id) return '<span class="g2-lgap"></span>';
        return btn(id, 'g2-klet' + (id === 'space' ? ' g2-kspace' : '') + (/^k[XYZ]$/.test(id) ? ' g2-kxyz' : ''));
      }).join('') + '</div>';
    }).join('') + '</div></div>';
    return h;
  }
  function screenHtml() {
    return '<div class="g2-head"><p class="g2-name">Ferralith <b>G-2</b> <span>CAS</span></p>' +
      '<div class="ti-lcd g2-lcd"><div class="ti-ind g2-tabs" aria-hidden="true"></div>' +
      '<div class="g2-work" aria-hidden="true"></div><div class="g2-entry" aria-hidden="true"></div>' +
      '<div class="g2-pop" aria-hidden="true"></div><span class="ti-main g2-sr"></span><span class="ti-exp g2-sr"></span></div></div>';
  }
  function entryHtml(d) {
    var s = d.top || '', c = Math.min(d.cursor === undefined ? s.length : d.cursor, s.length);
    return esc(s.slice(0, c)) + '<span class="g2-cur"></span>' + esc(s.slice(c));
  }
  function paint(root, d) {
    var lcd = root.querySelector('.g2-lcd');
    if (!lcd) return;
    lcd.classList.toggle('is-off', !!d.off);
    var ind = d.ind || {};
    root.querySelector('.g2-tabs').innerHTML = '<span class="g2-tab on">1.1</span><span class="g2-doc">Calculator</span>' +
      '<span class="g2-flags">' + (ind.ctrl ? '<span class="g2-flag">ctrl</span>' : '') + (ind.shift ? '<span class="g2-flag">⇧</span>' : '') +
      (ind.caps ? '<span class="g2-flag">CAPS</span>' : '') + '<span>DEG</span></span>';
    root.querySelector('.g2-work').innerHTML = d.off ? '' : (d.hist || []).map(function (h, i) {
      return '<div class="g2-pair-row' + (d.sel === i ? ' g2-sel' : '') + '"><div class="g2-in">' + pretty(h.input) + '</div><div class="g2-out">' + pretty(h.out) + '</div></div>';
    }).join('');
    var work = root.querySelector('.g2-work');
    work.scrollTop = work.scrollHeight;
    root.querySelector('.g2-entry').innerHTML = d.off ? '' : entryHtml(d);
    var pop = root.querySelector('.g2-pop');
    if (d.error) pop.innerHTML = '<div class="g2-dlg"><p class="g2-dlg-t">Error</p><p>' + esc(d.error) + '</p><p class="g2-dlg-ok">OK</p></div>';
    else if (d.menu) pop.innerHTML = '<div class="g2-menu"><p class="g2-menu-t">' + esc(d.menu.title) + '</p>' + d.menu.items.map(function (it, i) {
      return '<p class="' + (i === d.menu.sel ? 'g2-on' : '') + '"><span>' + (i < 9 ? i + 1 : '') + '</span>' + esc(it) + '</p>';
    }).join('') + '</div>';
    else pop.innerHTML = '';
    root.querySelector('.ti-main').textContent = d.off ? '' : d.main;
  }

  /* ---------- keys for the worked solutions ---------- */
  function K(key, shift) { return { key: key, shift: shift || null }; }
  function letters(word) { return word.split('').map(function (c) { return K('k' + c.toUpperCase()); }); }
  var FNKEYS = {
    sin: letters('sin').concat([K('lp')]), cos: letters('cos').concat([K('lp')]), tan: letters('tan').concat([K('lp')]),
    asin: letters('arcsin').concat([K('lp')]), acos: letters('arccos').concat([K('lp')]), atan: letters('arctan').concat([K('lp')]),
    sinh: letters('sinh').concat([K('lp')]), cosh: letters('cosh').concat([K('lp')]), tanh: letters('tanh').concat([K('lp')]),
    sqrt: [K('sq', 'ctrl')], log: [K('tenx', 'ctrl')], ln: [K('exp', 'ctrl')], tenx: [K('tenx')], ex: [K('exp')]
  };
  var SPEC = {
    angle: 'DEG',
    separator: [K('del', 'ctrl')],
    keys: function (name, arg) {
      switch (name) {
        case 'num': return [{ num: arg }];
        case 'neg': return [K('neg')];
        case 'ee': return [K('ee')];
        case 'lp': return [K('lp')];
        case 'rp': case 'close': return [K('rp')];
        case 'comma': return [K('comma')];
        case 'add': case 'sub': case 'mul': case 'div': case 'pow': return [K(name)];
        case 'pi': return [K('pi')];
        case 'fn': return FNKEYS[arg] || null;
        case 'post':
          if (arg === 'sq') return [K('sq')];
          if (arg === 'inv') return [K('pow'), K('neg'), { num: '1' }];
          if (arg === 'cube') return [K('pow'), { num: '3' }];
          return null;
        case 'fracsep': return arg === 'num' ? [K('div')] : null;
        case 'eq': return [K('enter', 'ctrl')];
        case 'clear': return [K('del', 'ctrl')];
      }
      return null;
    }
  };
  function translate(seq) { return G.CalcInfix.translate(seq, SPEC); }
  function label(t) { var k = KEYS[t.key]; return k ? (t.shift && k[1] ? k[1] : k[0]) : t.key; }
  function kind(t) {
    if (t.key === 'ctrl') return '2nd';
    if (t.shift) return 'fn';
    if (/^d\d$/.test(t.key) || t.key === 'dot' || t.key === 'neg') return 'num';
    if ({ add: 1, sub: 1, mul: 1, div: 1, enter: 1 }[t.key]) return 'op';
    return 'fn';
  }
  var KB = {
    '0': 'd0', '1': 'd1', '2': 'd2', '3': 'd3', '4': 'd4', '5': 'd5', '6': 'd6', '7': 'd7', '8': 'd8', '9': 'd9', '.': 'dot',
    '+': 'add', '-': 'sub', '*': 'mul', '/': 'div', '^': 'pow', '(': 'lp', ')': 'rp', '=': 'eq', ',': 'comma', ' ': 'space',
    Enter: 'enter', Backspace: 'del', Delete: 'del', ArrowLeft: 'lt', ArrowRight: 'rt', ArrowUp: 'up', ArrowDown: 'dn', Tab: 'tab'
  };
  /* letters from the computer keyboard go in as typed, upper or lower case */
  function keydown(e, calc) {
    if (/^[a-zA-Z]$/.test(e.key)) {
      var up = e.key === e.key.toUpperCase();
      if (up !== (calc.caps !== calc.shift)) calc.shift = !calc.shift;
      return 'k' + e.key.toUpperCase();
    }
    return null;
  }
  var IND = [];
  var plugin = {
    id: 'nspirecx2cas', name: 'Ferralith G-2 CAS', short: 'G-2', logic: 'algebraic',
    start: [K('del', 'ctrl')],
    sub: { pre: 'Start with ', post: ' on an empty Calculator page set to Degree.' },
    label: label, kind: kind, translate: translate,
    newCalc: function () { return new Calc(); },
    examIntro: 'Use the Ferralith G-2 CAS Calculator app with the angle set to Degree.',
    screenHtml: screenHtml, faceHtml: faceHtml, paint: paint, keydown: keydown,
    faceLabel: function (id) { return KEYS[id] ? KEYS[id][0] : id; },
    help: 'Keyboard: digits, letters, + − × ÷ ^ ( ) = and commas type into the entry line. Enter works it out, Backspace deletes, the arrow keys move the cursor and ▲ ▼ pick an earlier entry to copy. Answers are exact. A decimal in the entry, or ctrl then enter, gives a decimal answer. menu opens Algebra (solve, factor, expand, zeros), Calculus (derivative, integral, limit) and Number. trig opens sin, cos and tan.',
    ind: IND, keyboard: KB, shiftLabels: { ctrl: 'ctrl' }
  };
  function hook() {
    if (G.CalcKit && G.CalcKit.register && G.CalcInfix && G.G2CAS) { G.CalcKit.register(plugin); return true; }
    return false;
  }
  if (!hook() && G.document) G.document.addEventListener('DOMContentLoaded', hook);
  return { Calc: Calc, KEYS: KEYS, translate: translate, SPEC: SPEC, plugin: plugin, pretty: pretty };
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined' && module.exports) module.exports = FerralithG2;
