/* Shape Canvas: a shape placed from the library with Enter goes beside the shapes already in the middle of the
   view, not on top of them. It moves right past whatever it would cover, then the view follows it if it went out of
   sight. tools/rebrand.py calls SC.Place.beside(o) right after the shape is made. */
(function () {
  'use strict';
  var SC = window.SC;
  if (!SC) return;
  var GAP = 24;
  function box(o) { try { var b = SC.V.objBox(o); return b && isFinite(b[0]) ? b : null; } catch (e) { return null; } }
  function hit(a, b) { return a[0] < b[2] + GAP && b[0] < a[2] + GAP && a[1] < b[3] + GAP && b[1] < a[3] + GAP; }
  function beside(o) {
    if (!o || !SC.M || !SC.V) return;
    var mine = box(o);
    if (!mine) return;
    var others = SC.M.objs().filter(function (q) { return q !== o && q.type !== 'ink'; }).map(box).filter(Boolean);
    for (var n = 0; n < 60; n++) {
      var over = others.filter(function (b) { return hit(mine, b); });
      if (!over.length) break;
      var dx = Math.max.apply(null, over.map(function (b) { return b[2]; })) + GAP - mine[0];
      o.x += dx; mine = [mine[0] + dx, mine[1], mine[2] + dx, mine[3]];
    }
    if (n && SC.P && SC.P.keepInView) { try { SC.P.keepInView(SC.M.objs().filter(function (q) { return q.type !== "ink"; })); } catch (e) { /* the view stays */ } }
  }
  SC.Place = { beside: beside };
})();
