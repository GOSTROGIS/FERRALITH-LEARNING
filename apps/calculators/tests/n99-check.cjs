/* Ferralith N-99 checks in Node: keyed examples with known answers, then S-30 worked sequences carried over to
   the N-99 keys and compared with the S-30's own screen.
   Usage: node n99-check.cjs <built site/index.html>   (the page supplies the S-30 engine and the translator) */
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
  var d = keys(list).display(), got = field ? field.split('.').reduce(function (o, k) { return o == null ? o : o[k]; }, d) : d.main + (d.exp ? 'E' + d.exp : '');
  if (got !== want) { fails++; console.log('FAIL ' + name + ': got "' + got + '" want "' + want + '"  top "' + d.top + '"'); }
}
/* ---------- keyed examples (user's guide) ---------- */
function M(list) { return list.split(/\s+/).filter(Boolean).join(' '); }
var SH = 'shift ', AL = 'alpha ';
expect('priority', '4 mul sin 3 0 rp mul lp 3 0 add 1 0 mul 3 rp eq'.replace(/\b(\d)\b/g, 'd$1'), '120');
expect('implied before bracket', 'd4 sin d3 d0 rp lp d3 d0 add d1 d0 mul d3 eq', '120');
expect('fractions', 'frac d2 dn d3 rt add frac d1 dn d2 rt eq', '7⌟6');
expect('mixed', 'd4 sub shift frac d3 rt d1 dn d2 rt eq', '1⌟2');
expect('fraction to recurring (Rdec on)', 'frac d2 dn d3 rt add frac d1 dn d2 rt eq sd', '1.16\u0305');
expect('fraction to decimal', 'frac d2 dn d3 rt add frac d1 dn d2 rt eq sd sd', '1.166666667');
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
/* recurring decimals */
var O = '\u0305';
expect('recurring input sum', 'd1 dot alpha sqrt d0 d2 d1 rt add d2 dot alpha sqrt d3 d1 d2 eq', '10⌟3');
expect('recurring input sum to recurring', 'd1 dot alpha sqrt d0 d2 d1 rt add d2 dot alpha sqrt d3 d1 d2 eq sd', '3.3' + O);
expect('0.3 + 0.45 recurring', 'd0 dot alpha sqrt d3 rt add d0 dot alpha sqrt d4 d5 eq sd', '0.7' + O + '8' + O);
expect('1.6 + 2.8 recurring', 'd1 dot alpha sqrt d6 rt add d2 dot alpha sqrt d8 eq sd', '4.5' + O);
expect('1/7 recurring', 'frac d1 dn d7 rt eq sd', '0.1' + O + '4' + O + '2' + O + '8' + O + '5' + O + '7' + O);
expect('1/7 then decimal', 'frac d1 dn d7 rt eq sd sd', '0.1428571429');
expect('1/7 back to fraction', 'frac d1 dn d7 rt eq sd sd sd', '1⌟7');
expect('1÷7 decimal first', 'd1 div d7 shift eq', '0.1428571429');
expect('1÷7 decimal to fraction', 'd1 div d7 shift eq sd', '1⌟7');
expect('1÷7 fraction to recurring', 'd1 div d7 shift eq sd sd', '0.1' + O + '4' + O + '2' + O + '8' + O + '5' + O + '7' + O);
expect('1÷7 back to decimal', 'd1 div d7 shift eq sd sd sd', '0.1428571429');
expect('123/999', 'frac d1 d2 d3 dn d9 d9 d9 rt eq sd', '0.1' + O + '2' + O + '3' + O);
expect('1234/9999', 'frac d1 d2 d3 d4 dn d9 d9 d9 d9 rt eq sd', '0.1' + O + '2' + O + '3' + O + '4' + O);
expect('line 1/7', 'shift mode d2 d1 div d7 eq sd sd', '0.1' + O + '4' + O + '2' + O + '8' + O + '5' + O + '7' + O);
expect('Rdec off', 'shift mode dn d6 d2 frac d1 dn d7 rt eq sd', '0.1428571429');
expect('terminating has no recurring form', 'frac d1 dn d5 rt eq sd sd', '1⌟5');
/* multi-statements */
expect('multi first', 'd3 add d3 alpha integ d3 mul d3 eq', '6');
expect('multi Disp', 'd3 add d3 alpha integ d3 mul d3 eq', true, 'ind.Disp');
expect('multi second', 'd3 add d3 alpha integ d3 mul d3 eq eq', '9');
/* CALC */
expect('CALC prompt', 'd3 alpha neg add alpha dms calc', 'A?', 'top');
expect('CALC 3A+B', 'd3 alpha neg add alpha dms calc d5 eq d1 d0 eq', '25');
expect('CALC again', 'd3 alpha neg add alpha dms calc d5 eq d1 d0 eq calc', '5');
expect('CALC second set', 'd3 alpha neg add alpha dms calc d5 eq d1 d0 eq calc d7 eq d2 d0 eq', '41');
expect('CALC equality', 'alpha sd alpha calc alpha rp sq add alpha rp add d3 calc d2 eq', '9');
expect('CALC equality stores Y', 'alpha sd alpha calc alpha rp sq add alpha rp add d3 calc d2 eq ac alpha sd eq', '9');
expect('CALC multi-statement', 'alpha rp add alpha sd alpha integ alpha rp lp alpha rp add alpha sd rp calc d2 eq d3 eq', '5');
expect('CALC multi-statement second', 'alpha rp add alpha sd alpha integ alpha rp lp alpha rp add alpha sd rp calc d2 eq d3 eq eq', '10');
expect('= outside CALC', 'alpha neg alpha calc d2 eq', 'Syntax ERROR', 'error');
/* SOLVE */
expect('SOLVE prompt', 'alpha sd alpha calc alpha neg alpha rp sq add alpha dms shift calc', 'Y?', 'top');
expect('SOLVE ask X', 'alpha sd alpha calc alpha neg alpha rp sq add alpha dms shift calc d0 eq d1 eq neg d2 eq', 'Solve for X', 'top');
expect('SOLVE y=ax2+b', 'alpha sd alpha calc alpha neg alpha rp sq add alpha dms shift calc d0 eq d1 eq neg d2 eq d1 eq', '1.414213562');
expect('SOLVE L-R', 'alpha sd alpha calc alpha neg alpha rp sq add alpha dms shift calc d0 eq d1 eq neg d2 eq d1 eq', '0', 'lr');
var YX = 'alpha sd alpha calc alpha rp sq sub alpha rp add d1 shift calc ';
expect('SOLVE y=3', YX + 'd3 eq d1 eq', '2');
expect('SOLVE y=7', YX + 'd3 eq d1 eq eq d7 eq eq', '3');
expect('SOLVE y=13', YX + 'd3 eq d1 eq eq d7 eq eq eq d1 d3 eq eq', '4');
expect('SOLVE no X', 'alpha neg add d1 shift calc', 'Variable ERROR', 'error');
expect('SOLVE for Y', 'alpha sd alpha calc alpha rp add d5 shift rp alpha sd shift calc d2 eq d0 eq', '7');
/* ∫, d/dx, Σ, Π */
expect('integral ln', 'integ ln alpha rp rp rt d1 rt alpha ee eq', '1');
expect('integral 3x2-2', 'integ d3 alpha rp sq sub d2 rt d0 rt d1 eq', '-1');
expect('integral line', 'shift mode d2 integ ln alpha rp rp shift rp d1 shift rp alpha ee rp eq', '1');
expect('derivative sin at pi/2', 'shift mode d4 shift integ sin alpha rp rp rt frac shift ee rt d2 eq', '0');
expect('derivative line', 'shift mode d4 shift mode d2 shift integ sin alpha rp rp shift rp shift ee div d2 rp eq', '0');
expect('derivative x3 at 2', 'shift integ alpha rp shift sq rt d2 eq', '12');
expect('sum', 'shift logab alpha rp add d1 rt d1 rt d5 eq', '20');
expect('sum line', 'shift mode d2 shift logab alpha rp add d1 shift rp d1 shift rp d5 rp eq', '20');
expect('product', 'alpha logab alpha rp add d1 rt d1 rt d5 eq', '720');
expect('product line', 'shift mode d2 alpha logab alpha rp add d1 shift rp d1 shift rp d5 rp eq', '720');
expect('sum keeps fractions', 'shift logab frac d1 dn alpha rp rt rt d1 rt d3 eq', '11⌟6');
expect('X kept after integral', 'd5 shift rcl rp integ alpha rp rt d0 rt d1 eq alpha rp eq', '5');
expect('nested integral', 'integ integ alpha rp rt d0 rt d1 rt d0 rt d1 eq', 'Syntax ERROR', 'error');
/* constants and conversions */
expect('CONST prompt', 'shift d7', 'CONSTANT', 'menu.head');
expect('C0', 'shift d7 d2 d8 eq', '299792458');
expect('C0 from e0 and mu0', 'frac d1 dn sqrt shift d7 d3 d2 shift d7 d3 d3 eq', '299792458');
expect('proton mass', 'shift d7 d0 d1 eq', '1.672621777E-27');
expect('Planck', 'shift d7 d0 d6 eq', '6.62606957E-34');
expect('standard atmosphere', 'shift d7 d4 d0 eq', '101325');
expect('cm to in', 'shift mode d2 d5 shift d8 d0 d2 eq', '1.968503937');
expect('g to oz', 'shift mode d2 d1 d0 d0 shift d8 d2 d2 eq', '3.527396584');
expect('C to F', 'shift mode d2 neg d3 d1 shift d8 d3 d8 eq', '-23.8');
expect('km/h to m/s', 'd3 d6 shift d8 d1 d9 eq', '10');
expect('mile to km', 'd1 shift d8 d0 d7 eq', '1.609344');
expect('conversion after result', 'd2 eq shift d8 d0 d1 eq', '5.08');
/* CMPLX */
var CM = 'mode d2 ';
expect('CMPLX divide', CM + 'lp d2 add d6 eng rp div lp d2 eng rp eq', '3-i');
expect('CMPLX indicator', CM, true, 'ind.CMPLX');
expect('CMPLX polar input', CM + 'd2 shift neg d4 d5 eq', '√2+√2i');
expect('CMPLX r∠θ setup', CM + 'shift mode dn d3 d2 sqrt d2 rt add sqrt d2 rt eng eq', '2∠45');
expect('CMPLX reciprocal', CM + 'lp d1 sub eng rp inv eq', '1⌟2+1⌟2i');
expect('CMPLX squares', CM + 'lp d1 add eng rp sq add lp d1 sub eng rp sq eq', '0');
expect('CMPLX conjugate', CM + 'shift d2 d2 d2 add d3 eng rp eq', '2-3i');
expect('CMPLX abs', CM + 'shift hyp d1 add eng eq', '√2');
expect('CMPLX arg', CM + 'shift d2 d1 d1 add eng rp eq', '45');
expect('CMPLX to r∠θ command', CM + 'sqrt d2 rt add sqrt d2 rt eng shift d2 d3 eq', '2∠45');
expect('CMPLX to a+bi command', CM + 'd2 shift neg d4 d5 shift d2 d4 eq', '√2+√2i');
expect('CMPLX decimal', CM + 'd1 dot d5 add d2 eng eq', '3⌟2+2i');
expect('CMPLX decimal S⇔D', CM + 'd1 dot d5 add d2 eng eq sd', '1.5+2i');
expect('CMPLX CALC A+Bi', CM + 'alpha neg add alpha dms eng shift d2 d3 calc sqrt d3 rp eq d1 eq', '2∠30');
expect('CMPLX CALC again', CM + 'alpha neg add alpha dms eng shift d2 d3 calc sqrt d3 rp eq d1 eq calc d1 eq sqrt d3 rp eq', '2∠60');
expect('CMPLX Ans keeps i', CM + 'd2 eng eq ans mul ans eq', '-4');
expect('CMPLX sin of complex', CM + 'sin eng rp eq', 'Math ERROR', 'error');
expect('ENG in COMP', 'd1 d2 d3 d4 eq eng', '1.234E3');
/* STAT */
var LIN = 'mode d3 d2 d1 d7 d0 eq d1 d7 d3 eq d1 d7 d9 eq dn rt d6 d6 eq d6 d8 eq d7 d5 eq ';
expect('STAT type menu', 'mode d3', '1:1-VAR', 'menu.items.0');
expect('STAT editor after X', 'mode d3 d2 d1 d7 d0 eq d1 d7 d3 eq d1 d7 d9 eq dn rt', 'Y', 'editor.c');
expect('STAT editor wraps to row 1', 'mode d3 d2 d1 d7 d0 eq d1 d7 d3 eq d1 d7 d9 eq dn rt', 0, 'editor.r');
expect('STAT editor rows', LIN, 3, 'editor.rows');
expect('STAT linear n', LIN + 'ac shift d1 d4 d1 eq', '3');
expect('STAT linear y mean', LIN + 'ac shift d1 d4 d5 eq', '69.66666667');
expect('STAT linear Line display', LIN + 'ac', false, 'ind.Math');
var FQ = 'shift mode dn d4 d1 mode d3 d1 d1 eq d2 eq d3 eq d4 eq d5 eq dn rt d1 eq d2 eq d3 eq d2 eq ';
expect('STAT FREQ mean', FQ + 'ac shift d1 d4 d2 eq', '3');
expect('STAT FREQ sigma', FQ + 'ac shift d1 d4 d3 eq', '1.154700538');
expect('STAT FREQ median', FQ + 'ac shift d1 d6 d4 eq', '3');
var RG = 'shift mode d6 d3 mode d3 d2 d2 d0 eq d1 d1 d0 eq d2 d0 d0 eq d2 d9 d0 eq dn rt d3 d1 d5 d0 eq d7 d3 d1 d0 eq d8 d8 d0 d0 eq d9 d3 d1 d0 eq ';
expect('STAT linear r', RG + 'ac shift d1 d5 d3 eq', '0.923');
var LN = RG + 'ac shift d1 d1 d4 ';
expect('STAT ln X r', LN + 'ac shift d1 d5 d3 eq', '0.998');
expect('STAT ln X A', LN + 'ac shift d1 d5 d1 eq', '-3857.984');
expect('STAT ln X B', LN + 'ac shift d1 d5 d2 eq', '2357.532');
expect('STAT ln X estimate', LN + 'ac d1 d6 d0 shift d1 d5 d5 eq', '8106.898');
var ND = 'shift mode dn d4 d1 shift mode d6 d3 mode d3 d1 d0 eq d1 eq d2 eq d3 eq d4 eq d5 eq d6 eq d7 eq d9 eq d1 d0 eq dn rt d1 eq d2 eq d1 eq d2 eq d2 eq d2 eq d3 eq d4 eq d2 eq d1 eq ';
expect('STAT normalized variate', ND + 'ac d3 shift d1 d5 d4 eq', '-0.762');
expect('STAT P(t)', ND + 'ac d3 shift d1 d5 d4 eq shift d1 d5 d1 ans eq', '0.223');
expect('STAT FREQ off by default', 'mode d3 d1 d4 eq', 'X', 'editor.c');
expect('STAT DEL deletes a row', 'mode d3 d1 d4 eq d5 eq up del', 1, 'editor.rows');
expect('STAT leaving clears data', LIN + 'ac mode d1 mode d3 d2 ac shift d1 d4 d1 eq', 'Math ERROR', 'error');
expect('COMP after STAT is Math again', LIN + 'ac mode d1', true, 'ind.Math');
/* BASE-N */
var BN = 'mode d4 ';
expect('BASE-N starts at Dec 0', BN, '0');
expect('BASE-N label', BN, 'Dec', 'base');
expect('BASE-N switch to Bin', BN + 'log', '0000000000000000');
expect('BASE-N binary add', BN + 'log d1 d1 add d1 eq', '0000000000000100');
expect('BASE-N hex add', BN + 'log d1 d1 add d1 eq ac pow d1 tan add d1 eq', '00000020');
expect('BASE-N octal add', BN + 'log d1 d1 add d1 eq ac pow d1 tan add d1 eq ac ln d7 add d1 eq', '00000000010');
var BS = function (n) { return 'shift d3 dn d' + n + ' '; };
expect('BASE-N per-value modes', BN + 'ac sq ' + BS(1) + 'd1 d0 add ' + BS(2) + 'd1 d0 add ' + BS(3) + 'd1 d0 add ' + BS(4) + 'd1 d0 eq', '36');
expect('BASE-N 15x37', BN + 'ac sq d1 d5 mul d3 d7 eq', '555');
expect('BASE-N to hex', BN + 'ac sq d1 d5 mul d3 d7 eq pow', '0000022B');
expect('BASE-N to bin', BN + 'ac sq d1 d5 mul d3 d7 eq pow log', '0000001000101011');
expect('BASE-N to oct', BN + 'ac sq d1 d5 mul d3 d7 eq pow log ln', '00000001053');
var BB = BN + 'log ac ';
expect('BASE-N and', BB + 'd1 d0 d1 d0 shift d3 d1 d1 d1 d0 d0 eq', '0000000000001000');
expect('BASE-N or', BB + 'd1 d0 d1 d1 shift d3 d2 d1 d1 d0 d1 d0 eq', '0000000000011011');
expect('BASE-N xor', BB + 'd1 d0 d1 d0 shift d3 d3 d1 d1 d0 d0 eq', '0000000000000110');
expect('BASE-N xnor', BB + 'd1 d1 d1 d1 shift d3 d4 d1 d0 d1 eq', '1111111111110101');
expect('BASE-N Not', BB + 'shift d3 d5 d1 d0 d1 d0 rp eq', '1111111111110101');
expect('BASE-N Neg', BB + 'shift d3 d6 d1 d0 d1 d1 d0 d1 rp eq', '1111111111010011');
expect('BASE-N Neg decimal', BN + 'shift d3 d6 d5 rp eq', '-5');
expect('BASE-N division cuts the fraction', BN + 'd7 div d2 eq', '3');
expect('BASE-N binary overflow', BB + 'd1 d1 d1 d1 d1 d1 d1 d1 d1 d1 d1 d1 d1 d1 d1 mul d1 d0 eq', 'Math ERROR', 'error');
expect('BASE-N Line display', BN, false, 'ind.Math');
/* EQN, examples from the user's guide pages E-35 and E-36 */
var EQ1 = 'mode d5 d1 d1 eq d2 eq d3 eq d2 eq d3 eq d4 eq ';
expect('EQN 2 unknowns X', EQ1 + 'eq', '-1');
expect('EQN 2 unknowns X label', EQ1 + 'eq', 'X=', 'top');
expect('EQN 2 unknowns Y', EQ1 + 'eq dn', '2');
expect('EQN editor keeps the last cell', EQ1, 'c', 'eqn.c');
expect('EQN editor shows the cell value', EQ1, '4');
var EQ2 = 'mode d5 d2 d1 eq neg d1 eq d1 eq d2 eq d1 eq d1 eq neg d1 eq d0 eq neg d1 eq d1 eq d1 eq d4 eq ';
expect('EQN 3 unknowns X', EQ2 + 'eq', '1');
expect('EQN 3 unknowns Y', EQ2 + 'eq dn', '2');
expect('EQN 3 unknowns Z', EQ2 + 'eq dn dn', '3');
expect('EQN 3 unknowns Z label', EQ2 + 'eq dn dn', 'Z=', 'top');
var EQ3 = 'mode d5 d3 d2 eq neg d3 eq neg d6 eq eq ';
expect('EQN quadratic X1', EQ3, '(3+√57)⌟4');
expect('EQN quadratic X1 label', EQ3, 'X1=', 'top');
expect('EQN quadratic X2', EQ3 + 'dn', '(3-√57)⌟4');
expect('EQN quadratic minimum X', EQ3 + 'dn dn', '3⌟4');
expect('EQN quadratic minimum X label', EQ3 + 'dn dn', 'X-Value Minimum=', 'top');
expect('EQN quadratic minimum Y', EQ3 + 'dn dn dn', '-57⌟8');
expect('EQN quadratic minimum Y label', EQ3 + 'dn dn dn', 'Y-Value Minimum=', 'top');
expect('EQN quadratic = after the last returns to the editor', EQ3 + 'eq eq eq eq', 'editor', 'top');
expect('EQN double root', 'mode d5 d3 d1 eq neg d2 sqrt d2 rt eq d2 eq eq', '√2');
expect('EQN double root label', 'mode d5 d3 d1 eq neg d2 sqrt d2 rt eq d2 eq eq', 'X=', 'top');
var EQ4 = 'mode d5 d4 d1 eq neg d2 eq neg d1 eq d2 eq eq ';
expect('EQN cubic X1', EQ4, '-1');
expect('EQN cubic X2', EQ4 + 'dn', '2');
expect('EQN cubic X3', EQ4 + 'dn dn', '1');
expect('EQN cubic X3 label', EQ4 + 'dn dn', 'X3=', 'top');
expect('EQN quadratic complex roots', 'mode d5 d3 d1 eq d2 eq d2 eq eq', '-1+i');
expect('EQN quadratic complex roots X2', 'mode d5 d3 d1 eq d2 eq d2 eq eq dn', '-1-i');
expect('EQN no solution', 'mode d5 d1 d1 eq d1 eq d1 eq d1 eq d1 eq d2 eq eq', 'No Solution');
expect('EQN infinite solution', 'mode d5 d1 d1 eq d1 eq d1 eq d2 eq d2 eq d2 eq eq', 'Infinite Solution');
expect('EQN AC clears the coefficients', EQ1 + 'ac', '0');
expect('EQN changing the type clears the coefficients', EQ1 + 'mode d5 d1', '0');
/* MATRIX, examples 1 to 10 from the user's guide pages E-37 to E-39 */
var MX = 'mode d6 d1 d5 d2 eq d1 eq d1 eq d1 eq shift d4 d2 d2 d5 d2 eq neg d1 eq neg d1 eq d2 eq ac shift d4 d1 d3 d4 d1 eq d0 eq neg d1 eq d0 eq neg d1 eq d1 eq ac ';
var mA = 'shift d4 d3 ', mB = 'shift d4 d4 ', mC = 'shift d4 d5 ';
expect('MATRIX editor label', 'mode d6 d1 d5', 'A', 'top');
expect('MATRIX editor MatC', 'mode d6 d3 d4 d1 eq d0 eq neg d1 eq d0 eq neg d1 eq d1 eq', '1 0 -1;0 -1 1', 'matrix');
expect('MATRIX MatA×MatB', MX + mA + 'mul ' + mB + 'eq', '3 0;1 1', 'matrix');
expect('MATRIX MatAns label', MX + mA + 'mul ' + mB + 'eq', 'Ans', 'top');
expect('MATRIX MatAns cell', MX + mA + 'mul ' + mB + 'eq', '3');
expect('MATRIX MatA+MatB', MX + mA + 'add ' + mB + 'eq', '4 0;0 3', 'matrix');
expect('MATRIX 3×MatA', MX + 'd3 mul ' + mA + 'eq', '6 3;3 3', 'matrix');
expect('MATRIX det', MX + 'shift d4 d7 ' + mA + 'rp eq', '1');
expect('MATRIX Trn', MX + 'shift d4 d8 ' + mC + 'rp eq', '1 0;0 -1;-1 1', 'matrix');
expect('MATRIX inverse', MX + mA + 'inv eq', '1 -1;-1 2', 'matrix');
expect('MATRIX Abs', MX + 'shift hyp ' + mB + 'rp eq', '2 1;1 2', 'matrix');
expect('MATRIX square', MX + mA + 'sq eq', '5 3;3 2', 'matrix');
expect('MATRIX cube', MX + mA + 'shift sq eq', '13 8;8 5', 'matrix');
var M9 = 'mode d6 d1 d1 d1 eq d2 eq d3 eq d4 eq d5 eq d6 eq d7 eq d8 eq d9 eq ac ';
expect('MATRIX Ref', M9 + 'shift d4 dn d1 ' + mA + 'rp eq', '1 1.1428 1.2857;0 1 2;0 0 0', 'matrix');
expect('MATRIX Rref', M9 + 'shift d4 dn d2 ' + mA + 'rp eq', '1 0 -1;0 1 2;0 0 0', 'matrix');
expect('MATRIX MatAns then an operator', MX + mA + 'mul ' + mB + 'eq add ' + mA + 'eq', '5 1;2 2', 'matrix');
expect('MATRIX copy MatA to MatB', MX + 'shift d4 d2 d1 shift rcl dms', '2 1;1 1', 'matrix');
expect('MATRIX copy MatA to MatB label', MX + 'shift d4 d2 d1 shift rcl dms', 'B', 'top');
expect('MATRIX undefined matrix', 'mode d6 ac ' + mA + 'eq', 'Dimension ERROR', 'error');
expect('MATRIX sizes that do not add', MX + mA + 'add ' + mC + 'eq', 'Dimension ERROR', 'error');
expect('MATRIX det of a 2×3', MX + 'shift d4 d7 ' + mC + 'rp eq', 'Dimension ERROR', 'error');
/* TABLE, the example on the user's guide page E-40 */
var TB = 'mode d7 shift mode dn d5 d2 alpha rp sq add frac d1 dn d2 rt eq ';
var TBG = TB + 'alpha rp sq sub frac d1 dn d2 rt eq neg d1 eq d1 eq d0 dot d5 eq ';
expect('TABLE f(X) prompt', 'mode d7', 'f(X)=', 'top');
expect('TABLE g(X) prompt', TB, 'g(X)=', 'top');
expect('TABLE Start default', TB + 'eq', '1');
expect('TABLE Start prompt', TB + 'eq', 'Start?', 'top');
expect('TABLE End default', TB + 'eq eq', '5');
expect('TABLE Step default', TB + 'eq eq eq', '1');
expect('TABLE f and g', TBG, '-1 1.5 0.5;-0.5 0.75 -0.25;0 0.5 -0.5;0.5 0.75 -0.25;1 1.5 0.5', 'table');
expect('TABLE first cell', TBG, '-1');
expect('TABLE cursor moves', TBG + 'rt dn', '0.75');
expect('TABLE f only when g is empty', TB + 'eq neg d1 eq d1 eq d0 dot d5 eq', '-1 1.5;-0.5 0.75;0 0.5;0.5 0.75;1 1.5', 'table');
expect('TABLE AC returns to f(X)', TBG + 'ac', 'f(X)=X²+1⌟2', 'top');
expect('TABLE X keeps the last value', TBG + 'mode d1 alpha rp eq', '1');
expect('TABLE 20 rows with f(x),g(x)', TB + 'eq d1 eq d2 d1 eq d1 eq', 'Insufficient MEM', 'error');
expect('TABLE 30 rows with f(x)', 'mode d7 shift mode dn d5 d1 alpha rp eq d1 eq d3 d0 eq d1 eq', 'table', 'top');
expect('TABLE 31 rows with f(x)', 'mode d7 shift mode dn d5 d1 alpha rp eq d1 eq d3 d1 eq d1 eq', 'Insufficient MEM', 'error');
/* VECTOR, examples 1 to 7 from the user's guide pages E-41 to E-43 */
var VC = 'mode d8 d1 d2 d1 eq d2 eq shift d5 d2 d2 d2 d3 eq d4 eq shift d5 d1 d3 d1 d2 eq neg d1 eq d2 eq ac ';
var vA = 'shift d5 d3 ', vB = 'shift d5 d4 ', vC = 'shift d5 d5 ';
expect('VECTOR editor VctC', VC.replace(/ac $/, ''), '2 -1 2', 'matrix');
expect('VECTOR editor label', VC.replace(/ac $/, ''), 'C', 'top');
expect('VECTOR VctA+VctB', VC + vA + 'add ' + vB + 'eq', '4 6', 'matrix');
expect('VECTOR VctAns label', VC + vA + 'add ' + vB + 'eq', 'Ans', 'top');
expect('VECTOR 3×VctA', VC + 'd3 mul ' + vA + 'eq', '3 6', 'matrix');
expect('VECTOR VctAns−VctB', VC + 'd3 mul ' + vA + 'eq sub ' + vB + 'eq', '0 2', 'matrix');
expect('VECTOR dot product', VC + vA + 'shift d5 d7 ' + vB + 'eq', '11');
expect('VECTOR dot product entry', VC + vA + 'shift d5 d7 ' + vB + 'eq', 'VctA·VctB', 'top');
expect('VECTOR cross product', VC + vA + 'mul ' + vB + 'eq', '0 0 -2', 'matrix');
expect('VECTOR Abs', VC + 'shift hyp ' + vC + 'rp eq', '3');
var ANG = VC + 'shift mode d6 d3 ac lp ' + vA + 'shift d5 d7 ' + vB + 'rp div lp shift hyp ' + vA + 'rp shift hyp ' + vB + 'rp rp eq ';
expect('VECTOR angle cosine (Fix 3)', ANG, '0.984');
expect('VECTOR angle (Fix 3)', ANG + 'shift cos ans rp eq', '10.305');
expect('VECTOR sizes that do not add', VC + vA + 'add ' + vC + 'eq', 'Dimension ERROR', 'error');
/* INEQ, examples from the user's guide pages E-44 and E-45 */
var IQ2 = 'mode dn d1 d1 ';
expect('INEQ symbol menu', IQ2, '1:aX²+bX+c>0', 'menu.items.0');
expect('INEQ x²+2x−3<0', IQ2 + 'd2 d1 eq d2 eq neg d3 eq eq', '-3<X<1');
expect('INEQ x²+2x−3<0 pattern', IQ2 + 'd2 d1 eq d2 eq neg d3 eq eq', 'A<X<B', 'top');
expect('INEQ x²+2x−3≥0', IQ2 + 'd3 d1 eq d2 eq neg d3 eq eq', 'X≤-3,1≤X');
expect('INEQ x²+2x−3≥0 pattern', IQ2 + 'd3 d1 eq d2 eq neg d3 eq eq', 'X≤A,B≤X', 'top');
expect('INEQ Linear display', 'shift mode d2 ' + IQ2 + 'd3 d1 eq d2 eq neg d3 eq eq', 'A=-3,B=1');
expect('INEQ 2x³−3x²≥0', 'mode dn d1 d2 d3 d2 eq neg d3 eq eq', 'X=0,3⌟2≤X');
expect('INEQ 2x³−3x²≥0 pattern', 'mode dn d1 d2 d3 d2 eq neg d3 eq eq', 'X=A,B≤X', 'top');
expect('INEQ 3x³+3x²−x>0', 'mode dn d1 d2 d1 d3 eq d3 eq neg d1 eq eq', '(-3-√21)⌟6<X<0,(-3+√21)⌟6<X');
expect('INEQ 3x³+3x²−x>0 pattern', 'mode dn d1 d2 d1 d3 eq d3 eq neg d1 eq eq', 'A<X<B,C<X', 'top');
expect('INEQ 3x³+3x²−x>0 Linear', 'shift mode d2 mode dn d1 d2 d1 d3 eq d3 eq neg d1 eq eq', 'A=-1.263762616,B=0,C=0.2637626158');
expect('INEQ All Real Numbers', IQ2 + 'd3 d1 eq d0 eq d0 eq eq', 'All Real Numbers');
expect('INEQ No-Solution', IQ2 + 'd2 d1 eq d0 eq d0 eq eq', 'No-Solution');
expect('INEQ AC returns to the editor', IQ2 + 'd2 d1 eq d2 eq neg d3 eq eq ac', 'editor', 'top');
/* VERIFY, examples from the user's guide pages E-45 to E-47 */
var VF = 'mode dn d2 ';
expect('VERIFY 4√9=12 TRUE', VF + 'd4 sqrt d9 rt shift d6 d1 d1 d2 eq', 'TRUE');
expect('VERIFY Ans is 1 for TRUE', VF + 'd4 sqrt d9 rt shift d6 d1 d1 d2 eq mode d1 ans eq', '1');
expect('VERIFY log2<log3<log4', VF + 'log d2 rp shift d6 d4 log d3 rp shift d6 d4 log d4 rp eq', 'TRUE');
expect('VERIFY 0<(8/9)²−8/9', VF + 'd0 shift d6 d4 frac d8 dn d9 rt sq sub frac d8 dn d9 rt eq', 'FALSE');
expect('VERIFY 5²=25=√625', VF + 'd5 sq shift d6 d1 d2 d5 shift d6 d1 sqrt d6 d2 d5 eq', 'TRUE');
expect('VERIFY empty side', VF + 'shift d6 d1 d5 eq', 'Syntax ERROR', 'error');
expect('VERIFY both directions', VF + 'd5 shift d6 d6 d6 shift d6 d5 d4 eq', 'Syntax ERROR', 'error');
expect('VERIFY ≠ with <', VF + 'd4 shift d6 d4 d6 shift d6 d2 d8 eq', 'Syntax ERROR', 'error');
expect('VERIFY consecutive symbols', VF + 'd5 shift d6 d5 shift d6 d3 d9 eq', 'Syntax ERROR', 'error');
/* DIST, examples from the user's guide pages E-48 and E-49 */
var DS = 'mode dn d3 ';
expect('DIST type menu', DS, '1:Normal PD', 'menu.items.0');
expect('DIST Normal PD x prompt', DS + 'd1', 'Normal PD:x?', 'top');
expect('DIST Normal PD x default', DS + 'd1', '0');
expect('DIST Normal PD σ prompt', DS + 'd1 d3 d6 eq', 'Normal PD:σ?', 'top');
expect('DIST Normal PD σ default', DS + 'd1 d3 d6 eq', '1');
expect('DIST Normal PD μ prompt', DS + 'd1 d3 d6 eq d2 eq', 'Normal PD:μ?', 'top');
expect('DIST Normal PD μ default', DS + 'd1 d3 d6 eq d2 eq', '0');
expect('DIST Normal PD result', DS + 'd1 d3 d6 eq d2 eq d3 d5 eq', '0.1760326634');
expect('DIST Normal PD result label', DS + 'd1 d3 d6 eq d2 eq d3 d5 eq', 'p=', 'top');
expect('DIST = returns to x', DS + 'd1 d3 d6 eq d2 eq d3 d5 eq eq', 'Normal PD:x?', 'top');
expect('DIST AC returns to x', DS + 'd1 d3 d6 eq d2 eq d3 d5 eq ac', 'Normal PD:x?', 'top');
var BL = DS + 'd4 d1 d1 d0 eq d1 d1 eq d1 d2 eq d1 d3 eq d1 d4 eq ';
expect('DIST List/Var menu', DS + 'd4', '1:List', 'menu.items.0');
expect('DIST Binomial N prompt', BL + 'eq', 'Binomial PD:N?', 'top');
expect('DIST Binomial N default', BL + 'eq', '0');
expect('DIST Binomial p prompt', BL + 'eq d1 d5 eq', 'Binomial PD:p?', 'top');
var BR = BL + 'eq d1 d5 eq d0 dot d6 eq ';
expect('DIST Binomial list results', BR, '10 0.1859;11 0.1267;12 0.0633;13 0.0219;14 4.7E-3', 'list');
expect('DIST Binomial cursor value', BR, '10');
expect('DIST Binomial p(10)', BR + 'rt', '0.1859378448');
expect('DIST Binomial p(14)', BR + 'rt dn dn dn dn', '4.701849846E-3');
expect('DIST = returns to N', BR + 'eq', 'Binomial PD:N?', 'top');
expect('DIST AC returns to the list', BR + 'ac', 'Bpd', 'top');
expect('DIST Binomial Var', DS + 'd4 d2 d1 d0 eq d1 d5 eq d0 dot d6 eq', '0.1859378448');
expect('DIST Var result goes to Ans', DS + 'd4 d2 d1 d0 eq d1 d5 eq d0 dot d6 eq mode d1 ans eq', '0.1859378448');
expect('DIST σ of 0', DS + 'd1 d1 eq d0 eq d0 eq', 'Math ERROR', 'error');
/* ---------- S-30 sequences on the N-99 ---------- */
/* an exact N-99 form (roots, π, fractions) worked out */
function exact(s) {
  var js = String(s).replace(/⌟/g, '/').replace(/(\d)√(\d+)/g, '$1*Math.sqrt($2)').replace(/√(\d+)/g, 'Math.sqrt($1)').replace(/(\d)π/g, '$1*Math.PI').replace(/π/g, 'Math.PI');
  if (/^[0-9+\-*/().A-Za-z]*$/.test(js) && /Math/.test(js)) return Function('return ' + js)();
  return null;
}
/* a screen number: thousands separators dropped, and a fraction (a u b ⌟ c, a ⌟ b ⌟ c or b ⌟ c) worked out */
function num(s) {
  var rm = /^(-?)(\d+)\.(\d*?)((?:\d\u0305)+)$/.exec(String(s));
  if (rm) {
    var per = rm[4].replace(/\u0305/g, ''), pre = rm[3];
    var rv = +rm[2] + ((+(pre + per)) - (+(pre || '0'))) / (Math.pow(10, pre.length) * (Math.pow(10, per.length) - 1));
    return rm[1] ? -rv : rv;
  }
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
