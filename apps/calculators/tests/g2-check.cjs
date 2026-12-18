/* Ferralith G-2 CAS checks in Node: worked examples from the original CAS Reference Guide (version 4.5),
   each with the page it comes from. "shown" compares the answer as written, "same" checks that the answer is
   mathematically equal to the guide's answer.
   Usage: node g2-check.cjs */
'use strict';
var fs = require('fs'), path = require('path'), vm = require('vm');
var dir = path.join(__dirname, '..', 'nspirecx2cas');
var ctx = { console: console, Math: Math, JSON: JSON };
ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(dir, 'vendor/nerdamer-prime/all.min.js'), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(path.join(dir, 'g2-cas.js'), 'utf8'), ctx);
var C = ctx.G2CAS, runs = 0, fails = 0;
function got(entry, opts) { try { return C.run(entry, {}, opts).text; } catch (e) { return 'ERROR ' + e.message; } }
function shown(page, entry, want, opts) {
  runs++;
  var g = got(entry, opts);
  if (g !== want) { fails++; console.log('FAIL p' + page + ' ' + entry + '\n   got  ' + g + '\n   want ' + want); }
}
function same(page, entry, want) {
  runs++;
  var g, ok = false;
  try { g = C.run(entry).value; ok = g.t === 'expr' && C.isZero('(' + g.s + ')-(' + want + ')'); } catch (e) { g = { s: 'ERROR ' + e.message }; }
  if (!ok) { fails++; console.log('FAIL p' + page + ' ' + entry + '\n   got  ' + (g.s || C.show(g)) + '\n   want ' + want); }
}
function sols(page, entry, wants) {
  runs++;
  var g, ok = false;
  try {
    g = C.run(entry).value;
    ok = g.t === 'sol' && g.alts.length === wants.length && g.alts.every(function (alt, i) {
      return alt.length === 1 && C.isZero('(' + alt[0].rhs + ')-(' + wants[i] + ')');
    });
  } catch (e) { g = { t: 'err', s: e.message }; }
  if (!ok) { fails++; console.log('FAIL p' + page + ' ' + entry + '\n   got  ' + (g.t === 'err' ? g.s : C.show(g)) + '\n   want ' + wants.join(' or ')); }
}
/* factor(), page 68 and 69 */
shown(68, 'factor(a^3*x^2-a*x^2-a^3+a)', 'a·(a−1)·(a+1)·(x−1)·(x+1)');
shown(68, 'factor(x^2+1)', 'x^2+1');
shown(68, 'factor(x^2-4)', '(x−2)·(x+2)');
shown(68, 'factor(x^2-3)', 'x^2−3');
shown(68, 'factor(x^2-a)', 'x^2−a');
same(68, 'factor(a^3*x^2-a*x^2-a^3+a,x)', 'a*(a^2-1)*(x-1)*(x+1)');
same(68, 'factor(x^2-3,x)', '(x+sqrt(3))*(x-sqrt(3))');
same(68, 'factor(x^2-a,x)', '(x+sqrt(a))*(x-sqrt(a))');
shown(69, 'factor(152417172689)', '123457·1234577');
shown(69, 'isPrime(152417172689)', 'false');
/* expand(), page 65 and 66 */
shown(65, 'expand((x+y+1)^2)', 'x^2+2·x·y+2·x+y^2+2·y+1');
same(65, 'expand((x^2-x+y^2-y)/(x^2*y^2-x^2*y-x*y^2+x*y))', '1/(x-1)-1/x+1/(y-1)-1/y');
same(65, 'expand((x+y+1)^2,y)', 'y^2+2*y*(x+1)+(x+1)^2');
same(66, 'expand((x^3+x^2-2)/(x^2-2))', '2*x/(x^2-2)+x+1');
same(66, 'expand((x^3+x^2-2)/(x^2-2),x)', '1/(x-sqrt(2))+1/(x+sqrt(2))+x+1');
/* limit(), page 97 */
shown(97, 'limit(2x+3,x,5)', '13');
shown(97, 'limit(1/x,x,0,1)', '∞');
shown(97, 'limit(sin(x)/x,x,0)', '1');
shown(97, 'limit((sin(x+h)-sin(x))/h,h,0)', 'cos(x)');
shown(97, 'limit((1+1/n)^n,n,∞)', 'e');
/* solve(), page 171 and 172 */
sols(171, 'solve(a*x^2+b*x+c=0,x)', ['(sqrt(b^2-4*a*c)-b)/(2*a)', '-(sqrt(b^2-4*a*c)+b)/(2*a)']);
shown(171, 'solve(5x-2≥2x,x)', 'x≥2/3');
shown(172, 'solve(x=x+1,x)', 'false');
shown(172, 'solve(x=x,x)', 'true');
shown(172, 'solve(x^(1/3)=-1,x)', 'x=−1');
shown(172, 'solve(√(x)=-2,x)', 'false');
shown(172, 'solve(-√(x)=-2,x)', 'x=4');
shown(172, 'solve(y=x^2-2 and x+2y=-1,{x,y})', 'x=−3/2 and y=1/4 or x=1 and y=−1');
/* derivative and integral, page 221 and 222 */
shown(221, 'd(d(x^2*y^3,x),y)', '6·x·y^2');
shown(221, 'd({x^2,x^3,x^4},x)', '{2·x,3·x^2,4·x^3}');
same(221, '∫(x^2,x,a,b)', 'b^3/3-a^3/3');
same(222, '∫(x^2,x)', 'x^3/3');
same(222, '∫(a*x^2,x,c)', 'a*x^3/3+c');
/* sin(), sin⁻¹() and sinh(), page 167 and 168 */
var DEG = { angle: 'deg' }, RAD = { angle: 'rad' };
shown(167, 'sin(π/4)', '√2/2', RAD);
shown(167, 'sin(45)', '√2/2', DEG);
shown(167, 'sin({0,60,90})', '{0,√3/2,1}', DEG);
shown(168, 'sin⁻¹(1)', '90', DEG);
shown(168, 'arcsin(1)', '90', DEG);
shown(168, 'sin⁻¹({0,0.2,0.5})', '{0,0.201358,0.523599}', RAD);
shown(168, 'sinh(1.2)', '1.50946', RAD);
shown(168, 'sinh({0,1.2,3.})', '{0,1.50946,10.0179}', RAD);
console.log((fails ? 'FAIL ' : 'PASS ') + (runs - fails) + ' of ' + runs);
process.exitCode = fails ? 1 : 0;
