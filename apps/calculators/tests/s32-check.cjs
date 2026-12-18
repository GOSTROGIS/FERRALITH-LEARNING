/* Ferralith S-32 checks in Node: keyed examples with known answers, then S-30 worked sequences carried over to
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
vm.runInContext(fs.readFileSync(path.join(dir, 'ti30xiis/ti30xiis.js'), 'utf8'), ctx);
var S32 = ctx.FerralithS32, T = ctx.TI30;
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
/* ---------- keyed examples ---------- */
expect('add', 'd4 add d4 enter', '8.');
expect('Ans first', 'd2 add d2 enter add d2 enter', '6.');
expect('Ans times', 'd3 mul d3 enter mul d3 enter', '27.');
expect('cube root of Ans', 'd3 mul d3 enter mul d3 enter d3 2nd pow 2nd neg enter', '3.');
expect('order', 'd6 d0 add d5 mul d1 d2 enter', '120.');
expect('negation', 'd1 add neg d8 add d1 d2 enter', '5.');
expect('fractions', 'd5 abc d6 add d1 abc d1 d0 enter', '14⌟15');
expect('mixed', 'd1 abc d2 abc d3 add d1 enter', '2u2⌟3');
expect('F to D', 'd5 abc d6 add d1 abc d1 d0 enter 2nd prb enter', '0.933333333');
expect('D to F', 'd0 dot d7 d5 2nd prb enter', '3⌟4');
expect('improper', 'd1 abc d2 abc d3 2nd abc enter', '5⌟3');
expect('factorial', 'd4 prb rt rt enter enter', '24.');
expect('nCr', 'd5 prb rt enter d2 enter', '10.');
expect('nPr', 'd5 prb enter d2 enter', '20.');
expect('sin 30', 'sin d3 d0 enter', '0.5');
expect('cos 60 closed', 'cos d6 d0 rp enter', '0.5');
expect('tan 90', 'tan d9 d0 enter', 'DOMAIN ERROR', 'top');
expect('asin', '2nd sin d1 enter', '90.');
expect('rad mode', 'drg rt enter sin pi div d6 enter', '0.5');
expect('degree mark in RAD', 'drg rt enter d1 d8 d0 ang enter enter', '3.141592654');
expect('dms in', 'd3 d0 ang enter d1 d5 ang rt enter d3 d6 ang rt rt enter enter', '30.26');
expect('to dms', 'd3 d0 dot d2 d6 ang rt rt rt rt rt enter enter', '30°15\'36"');
expect('R to P r', '2nd ang enter d3 2nd rp d4 enter', '5.');
expect('R to P theta', '2nd ang rt enter d3 2nd rp d4 enter', '53.13010235');
expect('P to R x', '2nd ang rt rt enter d2 2nd rp d6 d0 enter', '1.');
expect('sqrt', '2nd sq d1 d4 d4 enter', '12.');
expect('square', 'd1 d2 sq enter', '144.');
expect('inverse', 'd4 inv enter', '0.25');
expect('power', 'd2 pow d1 d0 enter', '1024.');
expect('powers left to right', 'd2 pow d3 pow d2 enter', '64.');
expect('neg square', 'neg d2 sq enter', '-4.');
expect('log', 'log d1 d0 d0 d0 enter', '3.');
expect('ln e', 'ln 2nd ln d1 enter', '1.');
expect('ten to', '2nd log d3 enter', '1000.');
expect('EE', 'd1 dot d5 2nd inv d3 enter', '1500.');
expect('EE negative', 'd2 2nd inv neg d3 enter', '0.002');
expect('percent', 'd2 d0 d0 mul d1 d5 2nd lp enter', '30.');
expect('divide by 0', 'd1 div d0 enter', 'DIVIDE BY 0 ERROR', 'top');
expect('syntax', 'd1 add enter', 'SYNTAX ERROR', 'top');
expect('implied', 'd2 pi enter', '6.283185307');
expect('implied bracket', 'd2 lp d3 add d4 rp enter', '14.');
expect('open brackets closed by ENTER', 'd2 mul lp d3 add d4 enter', '14.');
expect('FIX 2', '2nd dot d2 d1 div d3 enter', '0.33');
expect('FIX 0 rounding', '2nd dot d0 d2 dot d5 enter', '3.');
expect('SCI', '2nd drg rt enter d1 d2 d3 d4 d5 enter', '1.2345E04');
expect('ENG', '2nd drg rt rt enter d1 d2 d3 d4 d5 enter', '12.345E03');
expect('big', 'd9 d9 d9 d9 d9 d9 mul d9 d9 d9 d9 d9 d9 enter', '9.99998E11');
expect('tiny', 'd1 div d3 d0 d0 d0 d0 d0 d0 d0 d0 d0 d0 enter', '3.333333333E-11');
expect('store and recall', 'd5 sto enter enter memvar enter mul d2 enter', '10.');
expect('store to C', 'd7 sto rt rt enter enter clear memvar rt rt enter add d1 enter', '8.');
expect('constant', '2nd div add d5 enter d1 d0 enter enter', '20.');
expect('history up', 'd2 add d3 enter d4 add d5 enter up up enter', '5.');
expect('del', 'd1 d2 d3 del enter', '12.');
expect('edit with left', 'd1 d2 d3 lt lt d9 enter', '193.');
expect('insert', 'd1 d3 lt 2nd del d2 enter', '123.');
expect('stats 1-VAR mean', '2nd data enter data d4 d5 dn dn d5 d5 dn d3 dn clear statvar rt', '52.5');
expect('stats 1-VAR Sx', '2nd data enter data d4 d5 dn dn d5 d5 dn d3 dn clear statvar rt rt', '5.');
expect('stats 1-VAR sigma', '2nd data enter data d4 d5 dn dn d5 d5 dn d3 dn clear statvar rt rt rt', '4.330127019');
expect('stats 1-VAR sum x2', '2nd data enter data d4 d5 dn dn d5 d5 dn d3 dn clear statvar rt rt rt rt rt', '11100.');
expect('stats 2-VAR slope', '2nd data rt enter data d1 dn d2 dn d2 dn d4 dn d3 dn d6 dn clear statvar ' + 'rt '.repeat(12), '2.');
expect('stats 2-VAR r', '2nd data rt enter data d1 dn d2 dn d2 dn d4 dn d3 dn d6 dn clear statvar ' + 'rt '.repeat(14), '1.');
expect('stats y prime', '2nd data rt enter data d1 dn d2 dn d2 dn d4 dn d3 dn d6 dn clear statvar ' + 'rt '.repeat(16) + 'enter d1 d0 enter', '20.');
expect('stats var in calc', '2nd data enter data d2 dn dn d4 dn clear statvar rt enter mul d2 enter', '6.');
expect('no stat data', 'statvar', 'STAT ERROR', 'top');
expect('hyperbolic', '2nd pi sin d0 enter', '0.');
expect('hyperbolic cosh 0', '2nd pi cos d0 enter', '1.');
expect('random int range', '2nd neg', 'Ans', 'top');
expect('reset', 'd5 sto enter enter 2nd d0 rt enter memvar', '0.');
expect('grad', 'drg rt rt enter sin d1 d0 d0 enter', '1.');
/* ---------- S-30 sequences on the S-32 ---------- */
/* a screen number: thousands separators dropped, and a fraction (a u b ⌟ c, a ⌟ b ⌟ c or b ⌟ c) worked out */
function num(s) {
  s = String(s).replace(/[,\u2019']/g, '');
  var neg = /^-/.test(s), p = s.replace(/^-/, '').split(/[u⌟]/).map(Number);
  var v = p.length === 3 ? p[0] + p[1] / p[2] : p.length === 2 ? p[0] / p[1] : parseFloat(s.replace(/^-/, ''));
  return neg ? -v : v;
}
function s30(seq) { var c = new T.Calc(); T.parseSeq(seq).forEach(function (k) { c.press(k); }); var d = c.display(); return num(d.main) * (d.exp ? Math.pow(10, parseInt(d.exp, 10)) : 1); }
function s32(seq) {
  var toks = S32.translate(seq), c = new S32.Calc();
  c.press('clear'); c.press('clear');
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
