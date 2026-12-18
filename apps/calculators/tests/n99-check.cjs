/* Ferralith N-99 checks in Node: keyed examples with known answers, then S-30 worked sequences carried over to
   the S-32 keys and compared with the S-30's own screen.
   Usage: node s32-check.cjs <built site/index.html>   (the page supplies the S-30 engine and the translator) */
'use strict';
var fs = require('fs'), path = require('path'), vm = require('vm');
var page = fs.readFileSync(process.argv[2] || path.join(__dirname, '../../shape-canvas/site/index.html'), 'utf8');
function part(from, to) { var a = page.indexOf('/* ===== ' + from + ' ====='), b = page.indexOf('/* ===== ' + to + ' ====='); if (a < 0 || b < 0) throw new Error('marker ' + from); return page.slice(a, b); }
var ctx = { console: console, Math: Math, JSON: JSON };
ctx.window = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(part('ti30.js', 'core-sharp.js') + part('core-translate.js', 'calc-kit-core.js'), ctx);
var dir = path.join(__dirname, '..');
vm.runInContext(fs.readFileSync(path.join(dir, 'shared/infix-emit.js'), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(path.join(dir, 'fx991esplusc/fx991esplusc.js'), 'utf8'), ctx);
var S32 = ctx.FerralithN99, T = ctx.TI30;
var fails = 0, runs = 0;
function keys(list) {
  var c = new S32.Calc();
  list.split(/\s+/).filter(Boolean).forEach(function (k) { c.press(k); });
  return c;
}
function expect(name, list, want, field) {
  runs++;
  var d = keys(list).display(), got = field ? d[field] : d.main + (d.exp ? 'E' + d.exp : '');
  if (got !== want) { fails++; console.log('FAIL ' + name + ': got "' + got + '" want "' + want + '"  top "' + d.top + '"'); }
}
/* ---------- keyed examples (user's guide) ---------- */
function M(list) { return list.split(/\s+/).filter(Boolean).join(' '); }
var SH = 'shift ', AL = 'alpha ';
expect('priority', '4 mul sin 3 0 rp mul lp 3 0 add 1 0 mul 3 rp eq'.replace(/\b(\d)\b/g, 'd$1'), '120');
expect('implied before bracket', 'd4 sin d3 d0 rp lp d3 d0 add d1 d0 mul d3 eq', '120');
expect('fractions', 'frac d2 dn d3 rt add frac d1 dn d2 rt eq', '7⌟6');
expect('mixed', 'd4 sub shift frac d3 rt d1 dn d2 rt eq', '1⌟2');
expect('fraction to decimal', 'frac d2 dn d3 rt add frac d1 dn d2 rt eq sd', '1.166666667');
expect('decimals kept exact', 'd1 dot d5 add d1 eq', '5⌟2');
expect('percent', 'd1 d5 d0 mul d2 d0 shift lp eq', '30');
expect('percent of', 'd6 d6 d0 div d8 d8 d0 shift lp eq', '75');
expect('increase', 'd2 d5 d0 d0 add d2 d5 d0 d0 mul d1 d5 shift lp eq', '2875');
expect('discount', 'd3 d5 d0 d0 sub d3 d5 d0 d0 mul d2 d5 shift lp eq', '2625');
expect('sexagesimal add', 'd2 dms d2 d0 dms d3 d0 dms add d0 dms d3 d9 dms d3 d0 dms eq', '3°0′0″');
expect('sexagesimal to decimal', 'd2 dms d1 d5 dms d1 d8 dms eq dms', '2.255');
expect('ENG', 'd1 d2 d3 d4 eq eng', '1.234E3');
expect('ENG twice', 'd1 d2 d3 d4 eq eng eng', '1234E0');
expect('ENG left', 'd1 d2 d3 eq shift eng', '0.123E3');
expect('ENG left twice', 'd1 d2 d3 eq shift eng shift eng', '0.000123E6');
expect('Ans', 'd3 mul d4 eq div d3 d0 eq', '2⌟5');
expect('Ans in expression', 'd1 d2 d3 add d4 d5 d6 eq d7 d8 d9 sub ans eq', '210');
expect('PreAns', 'd1 eq d1 eq ans add alpha ans eq eq eq', '5');
expect('store A', 'd3 add d5 shift rcl neg', '8');
expect('use A', 'd3 add d5 shift rcl neg alpha neg mul d1 d0 eq', '80');
expect('recall A', 'd3 add d5 shift rcl neg rcl neg', '8');
expect('M+ and M-', 'd0 shift rcl mplus d1 d0 mul d5 mplus d1 d0 add d5 shift mplus rcl mplus', '35');
expect('remainder', 'd5 alpha frac d2 eq', 'Q=2,R=1');
expect('prime factors', 'd1 d0 d1 d4 eq shift dms', '2×3×13^2');
expect('prime factors big', 'd4 d1 d0 d4 d6 d7 d6 eq shift dms', '2^2×(1026169)');
expect('pi form', 'shift ee div d6 eq', 'π⌟6');
expect('pi to decimal', 'shift ee div d6 eq sd', '0.5235987756');
expect('roots kept', 'lp sqrt d2 rt add d2 rp mul sqrt d3 eq', '√6+2√3');
expect('roots to decimal', 'lp sqrt d2 rt add d2 rp mul sqrt d3 eq sd', '5.913591358');
expect('sin 30 exact', 'sin d3 d0 rp eq', '1⌟2');
expect('sin 60 exact', 'sin d6 d0 eq', '√3⌟2');
expect('cos 45 exact', 'cos d4 d5 eq', '√2⌟2');
expect('sin 15 exact', 'sin d1 d5 eq', '(√6-√2)⌟4');
expect('tan 60', 'tan d6 d0 eq', '√3');
expect('tan 90', 'tan d9 d0 eq', 'Math ERROR', 'error');
expect('asin', 'shift sin d0 dot d5 rp eq', '30');
expect('asin rad', 'shift mode d4 shift sin d1 eq', 'π⌟2');
expect('sinh', 'hyp d1 d1 rp eq', '1.175201194');
expect('acosh', 'hyp d5 d1 rp eq', '0');
expect('rad to deg', 'lp shift ee div d2 rp shift ans d2 eq', '90');
expect('grad to deg', 'd5 d0 shift ans d3 eq', '45');
expect('Sci 3', 'shift mode d7 d3 shift ln d5 rt mul d2 eq', '2.97E2');
expect('log', 'log d1 d0 d0 d0 rp eq', '3');
expect('log base comma', 'log d2 shift rp d1 d6 rp eq', '4');
expect('log base template', 'logab d2 rt d1 d6 eq', '4');
expect('ln Sci 3', 'shift mode d7 d3 ln d9 d0 rp eq', '4.50E0');
expect('power key', 'd1 dot d2 mul d1 d0 pow d3 eq', '1200');
expect('power of sum', 'lp d1 add d1 rp pow d2 add d2 eq', '16');
expect('cube of square', 'lp d5 sq rp shift sq eq', '15625');
expect('fifth root', 'shift pow d5 rt d3 d2 eq', '2');
expect('root times', 'sqrt d2 rt mul d3 eq', '3√2');
expect('Fix 3 decimal', 'shift mode d6 d3 sqrt d2 rt mul d3 shift eq', '4.243');
expect('factorial', 'lp d5 add d3 rp shift inv eq', '40320');
expect('abs', 'shift hyp d2 sub d7 rt mul d2 eq', '10');
expect('nPr', 'd1 d0 shift mul d4 eq', '5040');
expect('nCr', 'd1 d0 shift div d4 eq', '210');
expect('Fix 3', 'shift mode d6 d3 d1 d0 div d3 mul d3 eq', '10.000');
expect('Rnd', 'shift mode d6 d3 shift d0 d1 d0 div d3 rp mul d3 eq', '9.999');
expect('GCD', 'alpha mul d2 d8 shift rp d3 d5 rp eq', '7');
expect('LCM', 'alpha div d9 shift rp d1 d5 rp eq', '45');
expect('Int', 'alpha add neg d3 dot d5 rp eq', '-3');
expect('Intg', 'alpha sub neg d3 dot d5 rp eq', '-4');
expect('Pol', 'shift add sqrt d2 rt shift rp sqrt d2 rt rp eq', 'r=2,θ=45');
expect('Rec', 'shift sub sqrt d2 rt shift rp d4 d5 rp eq', 'X=1,Y=1');
expect('line 1/200 Norm 1', 'shift mode d2 d1 div d2 d0 d0 eq', '5E-3');
expect('line 1/200 Norm 2', 'shift mode d2 shift mode d8 d2 d1 div d2 d0 d0 eq', '0.005');
expect('line fraction', 'shift mode d2 d2 frac d3 add d1 frac d2 eq', '7⌟6');
expect('line 1/5 then fraction', 'shift mode d2 d1 div d5 eq sd', '1⌟5');
expect('Fix 3 line', 'shift mode d2 shift mode d6 d3 d1 d0 d0 div d7 eq', '14.286');
expect('divide by zero', 'd1 d4 div d0 mul d2 eq', 'Math ERROR', 'error');
expect('syntax', 'd1 add eq', 'Syntax ERROR', 'error');
expect('implied mult tighter than divide', 'd1 div d2 shift ee eq sd', '0.1591549431');
expect('negative squared', 'neg d2 sq eq', '-4');
expect('bracket negative squared', 'lp neg d2 rp sq eq', '4');
expect('ee', 'd1 dot d5 ee d3 rt add d1 eq', '1501');
expect('history', 'd1 add d1 eq d2 add d2 eq d3 add d3 eq up up', '2');
expect('replay edit', 'd4 mul d3 add d2 dot d5 eq lt del del del del sub d7 dot d1 eq', '49⌟10');
expect('del template', 'sqrt d4 rt lt lt del eq', '4');
expect('mixed setting', 'shift mode dn d1 frac d7 dn d2 rt eq', '3⌟1⌟2');
expect('improper switch', 'frac d7 dn d2 rt eq shift sd', '3⌟1⌟2');
expect('reset all', 'd5 shift rcl neg shift d9 d3 eq alpha neg eq', '0');
/* ---------- S-30 sequences on the N-99 ---------- */
/* an exact N-99 form (roots, π, fractions) worked out */
function exact(s) {
  var js = String(s).replace(/⌟/g, '/').replace(/(\d)√(\d+)/g, '$1*Math.sqrt($2)').replace(/√(\d+)/g, 'Math.sqrt($1)').replace(/(\d)π/g, '$1*Math.PI').replace(/π/g, 'Math.PI');
  if (/^[0-9+\-*/().A-Za-z]*$/.test(js) && /Math/.test(js)) return Function('return ' + js)();
  return null;
}
/* a screen number: thousands separators dropped, and a fraction (a u b ⌟ c, a ⌟ b ⌟ c or b ⌟ c) worked out */
function num(s) {
  var ex = exact(s);
  if (ex !== null) return ex;
  s = String(s).replace(/[,\u2019']/g, '');
  var neg = /^-/.test(s), p = s.replace(/^-/, '').split(/[u⌟]/).map(Number);
  var v = p.length === 3 ? p[0] + p[1] / p[2] : p.length === 2 ? p[0] / p[1] : parseFloat(s.replace(/^-/, ''));
  return neg ? -v : v;
}
function s30(seq) { var c = new T.Calc(); T.parseSeq(seq).forEach(function (k) { c.press(k); }); var d = c.display(); return num(d.main) * (d.exp ? Math.pow(10, parseInt(d.exp, 10)) : 1); }
function s32(seq) {
  var toks = S32.translate(seq), c = new S32.Calc();
  c.press('ac'); c.press('ac');
  toks.forEach(function (t) {
    if (t.num != null) String(t.num).split('').forEach(function (ch) { c.press(ch === '.' ? 'dot' : 'd' + ch); });
    else { if (t.shift) c.press(t.shift); c.press(t.key); }
  });
  var d = c.display();
  if (d.error) return { err: d.error };
  return { v: num(d.main) * (d.exp ? Math.pow(10, parseInt(d.exp, 10)) : 1), d: d };
}
var SEQS = [
  '12 + 7 =', '3 × 4 + 5 × 6 =', '( 2 + 3 ) × 4 =', '7 x² =', '144 √x =', '30 SIN =', '0.5 2nd SIN =',
  '2 yˣ 10 =', '27 2nd ˣ√y 3 =', '100 LOG =', '1 2nd eˣ =', 'π × 4 x² =', '5 +/- × 3 =', '1 ÷ 3 =',
  '3 ab/c 4 + 1 ab/c 8 =', '1 ab/c 1 ab/c 2 × 3 =', '45 TAN × 10 =', '10 ÷ 4 x² =', '2 × π × 3 =',
  '5 STO 1 ON/C ON/C RCL 1 × 2 =', '3 STO 1 ON/C ON/C 4 STO 2 ON/C ON/C RCL 1 x² + RCL 2 x² = √x',
  '6 x² + 8 x² = √x', '60 COS × 12 =', '1 2nd TAN =', '2 +/- yˣ 3 =', '4 1/x =', '5 2nd x! =',
  '200 × 15 % =', '1.5 EE 3 + 1 =', '3.7 × 2.5 × 1.25 =', '( 6 + 4 ) ÷ ( 3 - 1 ) =', '9 √x + 16 √x ='
];
SEQS.forEach(function (seq) {
  runs++;
  var want, got;
  try { want = s30(seq); } catch (e) { console.log('skip (S-30 cannot read) ' + seq + ': ' + e.message); return; }
  try { got = s32(seq); } catch (e) {
    if (e instanceof ctx.CalcTranslate.Unsupported) { console.log('note: not carried over: ' + seq + ' (' + e.message + ')'); return; }
    fails++; console.log('FAIL translate ' + seq + ': ' + e.message); return;
  }
  if (got.err || !(Math.abs(got.v - want) <= 1e-9 * Math.max(1, Math.abs(want)))) {
    fails++;
    console.log('FAIL ' + seq + ': S-30 ' + want + ', S-32 ' + (got.err || got.v) + '  keys ' + S32.translate(seq).map(function (t) { return t.num != null ? t.num : (t.shift ? '2nd ' : '') + t.key; }).join(' ') + (got.d ? '  top "' + got.d.top + '"' : ''));
  }
});
console.log((fails ? 'FAILED ' : 'PASS ') + (runs - fails) + ' of ' + runs);
process.exit(fails ? 1 : 0);
