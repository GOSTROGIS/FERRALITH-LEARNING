/* Ferralith P-1 CAS checks in Node: worked examples from the original calculator's User Guide (third edition,
   December 2017), chapter "Functions and commands", section "Keyboard functions" (printed pages 381 to 385), and chapter 2, "Fractions",
   each with the page it comes from, typed key by key in Home view with the angle set to Degrees.
   Usage: node p1-check.cjs */
'use strict';
var fs = require('fs'), path = require('path'), vm = require('vm');
var dir = path.join(__dirname, '..');
var ctx = { console: console, Math: Math, JSON: JSON };
ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx;
vm.createContext(ctx);
['nspirecx2cas/vendor/nerdamer-prime/all.min.js', 'nspirecx2cas/g2-cas.js', 'nspirecx2cas/nspirecx2cas.js', 'hpprime/hpprime.js']
  .forEach(function (f) { vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx, { filename: f }); });
var F = ctx.FerralithP1, runs = 0, fails = 0;
/* keys: space-separated ids, a "s:" prefix presses Shift first */
function play(keys, view) {
  var c = new F.Calc();
  if (view === 'cas') c.press('cas');
  keys.split(' ').forEach(function (k) { if (k.slice(0, 2) === 's:') { c.press('shift'); k = k.slice(2); } c.press(k); });
  return c;
}
function check(page, keys, want, view) {
  runs++;
  var c = play(keys, view), d = c.display(), got = d.error ? 'ERROR ' + d.error : d.main;
  if (got !== want) { fails++; console.log('FAIL p' + page + ' ' + keys + '\n   got  ' + got + '\n   want ' + want); }
}
check(381, 's:sq d3 d2 d0 enter', '17.88854382');
check(381, 's:sq d3 d2 d0 enter', '8*√5', 'cas');
check(381, 'ln d1 enter', '0');
check(382, 's:ln d5 enter', '148.413159103');
check(382, 'log d1 d0 d0 enter', '2');
check(382, 's:log d3 enter', '1000');
check(382, 'tan d4 d5 enter', '1');
check(382, 's:sin d1 enter', '90');
check(383, 's:cos d1 enter', '0');
check(383, 's:tan d1 enter', '45');
check(383, 'd1 d8 sq enter', '324');
check(383, 'd2 pow d8 enter', '256');
check(384, 'd3 s:div enter', '.333333333333');
check(385, 'd3 eex d2 enter', '300');
check(384, 's:neg neg d1 enter', '1');
/* the fraction key, chapter 2, "Fractions" (printed page 15): 5.25, then 21/4, then 5 + 1/4, then 5.25 again */
check(15, 'd5 dot d2 d5 enter frac', '21/4');
check(15, 'd5 dot d2 d5 enter frac frac', '5+1/4');
check(15, 'd5 dot d2 d5 enter frac frac frac', '5.25');
console.log((fails ? 'FAIL ' : 'PASS ') + (runs - fails) + ' of ' + runs);
process.exit(fails ? 1 : 0);
