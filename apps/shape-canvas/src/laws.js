/* Shape Canvas: law of sines and law of cosines on every shape that holds a triangle.
   Adds a "Law of sines and cosines" group to the Formulas tab (through SC.X.items, the hook the tab already reads).
   Every value comes from the shape's own worked sizes (the engine's full calculation), so the numbers always match
   the drawing. Each row has the law, the numbers put in, and the answer, in the same form as the engine's rows, so
   "Run on calculator" works on them. An angle is found by the law of sines only when it cannot be obtuse
   (it is not across from the longest side). Otherwise the law of cosines is used. */
(function () {
  'use strict';
  var SC = window.SC, E = window.Shapes;
  if (!SC || !SC.X || !SC.M || !E) return;
  var D2R = Math.PI / 180, HEAD = 'Law of sines and cosines';

  function v(n) { return E.fmt(n); }
  function r2(n) { return Math.round(n * 100) / 100; }
  function row(key, name, sym, formula, subst, value, unit, hl) {
    var exact = Math.abs(r2(value) - value) < 1e-9, us = unit === '°' ? '°' : unit ? ' ' + unit : '';
    return { key: 'law:' + key, sym: sym, name: name, value: value, unit: unit, hl: (hl || []).slice(),
      lines: [sym + ' = ' + formula, sym + ' = ' + subst, sym + (exact ? ' = ' : ' ≈ ') + v(value) + us] };
  }
  /* a side from two sides and the angle between them */
  function side(key, name, sym, p, q, ang, names, u, hl) {
    var val = Math.sqrt(Math.max(0, p * p + q * q - 2 * p * q * Math.cos(ang * D2R)));
    return row(key, name, sym, '√(' + names[0] + '² + ' + names[1] + '² − 2 × ' + names[0] + ' × ' + names[1] + ' × cos ' + names[2] + ')',
      '√(' + v(p) + '² + ' + v(q) + '² − 2 × ' + v(p) + ' × ' + v(q) + ' × cos ' + v(ang) + '°)', val, u, hl);
  }
  /* an angle from three sides: opp is the side across from it, names = [opp, p, q] */
  function angCos(key, name, sym, opp, p, q, names, hl) {
    var val = Math.acos(Math.max(-1, Math.min(1, (p * p + q * q - opp * opp) / (2 * p * q)))) / D2R;
    return row(key, name, sym, 'cos⁻¹((' + names[1] + '² + ' + names[2] + '² − ' + names[0] + '²) ÷ (2 × ' + names[1] + ' × ' + names[2] + '))',
      'cos⁻¹((' + v(p) + '² + ' + v(q) + '² − ' + v(opp) + '²) ÷ (2 × ' + v(p) + ' × ' + v(q) + '))', val, '°', hl);
  }
  /* an angle by the law of sines: sin X = opp × sin K ÷ known, where K is the angle across from the side "known".
     tri = [opp, p, q] are the three sides of that triangle. When opp is the longest side the angle could be obtuse,
     so the law of cosines is used instead. */
  function angSin(key, name, sym, opp, known, angK, names, tri, triNames, hl) {
    if (tri[0] > tri[1] + 1e-9 && tri[0] > tri[2] + 1e-9)
      return angCos(key, name.replace('law of sines', 'law of cosines'), sym, tri[0], tri[1], tri[2], triNames, hl);
    var val = Math.asin(Math.max(-1, Math.min(1, opp * Math.sin(angK * D2R) / known))) / D2R;
    return row(key, name, sym, 'sin⁻¹(' + names[0] + ' × sin ' + names[2] + ' ÷ ' + names[1] + ')',
      'sin⁻¹(' + v(opp) + ' × sin ' + v(angK) + '° ÷ ' + v(known) + ')', val, '°', hl);
  }
  /* a side by the law of sines: x = known × sin X ÷ sin K */
  function sideSin(key, name, sym, known, angX, angK, names, u, hl) {
    var val = known * Math.sin(angX * D2R) / Math.sin(angK * D2R);
    return row(key, name, sym, names[0] + ' × sin ' + names[1] + ' ÷ sin ' + names[2],
      v(known) + ' × sin ' + v(angX) + '° ÷ sin ' + v(angK) + '°', val, u, hl);
  }
  /* the common ratio of the law of sines, which is the diameter of the circle through the three corners */
  function ratio(key, name, sym, s, ang, names, u, hl) {
    return row(key, name, sym, names[0] + ' ÷ sin ' + names[1], v(s) + ' ÷ sin ' + v(ang) + '°', s / Math.sin(ang * D2R), u, hl);
  }
  function hlOf(m, k) { return m[k] && m[k].hl ? m[k].hl : []; }

  /* each builder gets g(key): the engine's worked size or the shape's own size, m: the engine items by key, u: the length unit */
  var B = {
    'right-triangle': function (g, m, u) {
      var b = g('b'), h = g('h'), c = g('c'), C = 90;
      return [side('c', 'Hypotenuse c (law of cosines: with C = 90°, cos C = 0, so it becomes Pythagoras)', 'c', b, h, C, ['b', 'h', 'C'], u, hlOf(m, 'c')),
        angSin('A', 'Angle A (law of sines: h ÷ sin A = c ÷ sin C)', '∠A', h, c, C, ['h', 'c', 'C'], [h, b, c], ['h', 'b', 'c'], hlOf(m, 'angA')),
        ratio('k', 'Law of sines ratio (c ÷ sin C, the diameter of the circle through the corners)', '2R', c, C, ['c', 'C'], u, hlOf(m, 'R'))];
    },
    'equilateral-triangle': function (g, m, u) {
      var s = g('s');
      return [side('s', 'Side from the other two (law of cosines, every angle is 60°)', 's', s, s, 60, ['s', 's', 'A'], u, hlOf(m, 'P')),
        ratio('k', 'Law of sines ratio (s ÷ sin A, the diameter of the circle through the corners)', '2R', s, 60, ['s', 'A'], u, hlOf(m, 'R'))];
    },
    'isosceles-triangle': function (g, m, u) {
      var a = g('a'), b = g('b'), C = g('angC');
      return [side('b', 'Base b from the equal sides and the top angle (law of cosines)', 'b', a, a, C, ['a', 'a', 'C'], u, hlOf(m, 'a')),
        angSin('A', 'Base angle A (law of sines: a ÷ sin A = b ÷ sin C)', '∠A', a, b, C, ['a', 'b', 'C'], [a, a, b], ['a', 'a', 'b'], hlOf(m, 'angA')),
        ratio('k', 'Law of sines ratio (b ÷ sin C, the diameter of the circle through the corners)', '2R', b, C, ['b', 'C'], u, hlOf(m, 'R'))];
    },
    'scalene-triangle': function (g, m, u) {
      var a = g('a'), A = g('angA'), B2 = g('angB');
      return [sideSin('b', 'Side b from side a and two angles (law of sines)', 'b', a, B2, A, ['a', 'B', 'A'], u, hlOf(m, 'angB'))];
    },
    parallelogram: function (g, m, u) {
      var b = g('b'), s = g('s'), A = g('angA'), Bn = 180 - A, d2 = Math.sqrt(b * b + s * s - 2 * b * s * Math.cos(A * D2R));
      return [side('d1', 'Long diagonal d₁ (law of cosines, across angle B)', 'd₁', b, s, Bn, ['b', 's', 'B'], u, hlOf(m, 'd1')),
        side('d2', 'Short diagonal d₂ (law of cosines, across angle A)', 'd₂', b, s, A, ['b', 's', 'A'], u, hlOf(m, 'd2')),
        angSin('e', 'Angle between the base and the short diagonal (law of sines)', '∠e', s, d2, A, ['s', 'd₂', 'A'], [s, b, d2], ['s', 'b', 'd₂'], hlOf(m, 'd2'))];
    },
    rhombus: function (g, m, u) {
      var s = g('s'), A = g('angA'), Bn = g('angB');
      return [side('d2', 'Diagonal d₂ from two sides and angle A (law of cosines)', 'd₂', s, s, A, ['s', 's', 'A'], u, hlOf(m, 's')),
        side('d1', 'Diagonal d₁ from two sides and angle B (law of cosines)', 'd₁', s, s, Bn, ['s', 's', 'B'], u, hlOf(m, 's'))];
    },
    trapezoid: function (g, m, u) {
      var b = g('b'), c = g('c'), Bn = g('angB'), d = Math.sqrt(b * b + c * c - 2 * b * c * Math.cos(Bn * D2R));
      return [side('d', 'Diagonal d from the bottom side, the slanted side and angle B (law of cosines)', 'd', b, c, Bn, ['b', 'c', 'B'], u, hlOf(m, 'd')),
        angSin('e', 'Angle between the bottom side and the diagonal (law of sines)', '∠e', c, d, Bn, ['c', 'd', 'B'], [c, b, d], ['c', 'b', 'd'], hlOf(m, 'd'))];
    },
    kite: function (g, m, u) {
      var x = g('x'), y = g('y'), A = g('angA'), C = g('angC'), d1 = g('d1');
      return [side('d2a', 'Diagonal d₂ from the two short sides and angle A (law of cosines)', 'd₂', x, x, A, ['x', 'x', 'A'], u, hlOf(m, 'x')),
        side('d2c', 'Diagonal d₂ from the two long sides and angle C (law of cosines)', 'd₂', y, y, C, ['y', 'y', 'C'], u, hlOf(m, 'y')),
        angCos('B', 'Side angle B from x, y and d₁ (law of cosines)', '∠B', d1, x, y, ['d₁', 'x', 'y'], hlOf(m, 'angB'))];
    },
    sector: function (g, m, u) { return arcLaws(g('r'), g('t'), 'r', 'θ', u, hlOf(m, 'c'), 'Chord c'); },
    'quarter-circle': function (g, m, u) { return arcLaws(g('r'), 90, 'r', 'A', u, hlOf(m, 'c'), 'Chord c'); },
    'ring-sector': function (g, m, u) {
      var t = g('t'), r = g('r');
      var t2 = t > 180 ? 360 - t : t, tn = t > 180 ? '(360° − θ)' : 'θ';
      return arcLaws(g('R'), t, 'R', 'θ', u, hlOf(m, 'c'), 'Outer chord c').concat(t > 0 && t < 360 && Math.abs(t - 180) > 1e-9 ?
        [side('ci', 'Inner chord cᵢ from the two inner radii and the angle (law of cosines)', 'cᵢ', r, r, t2, ['r', 'r', tn], u, hlOf(m, 'ci'))] : []);
    },
    pentagon: function (g, m, u) { return polyLaws(5, g('s'), u, m).concat([side('d', 'Diagonal d from two sides and the corner angle (law of cosines)', 'd', g('s'), g('s'), 108, ['s', 's', 'A'], u, hlOf(m, 'd'))]); },
    hexagon: function (g, m, u) { return polyLaws(6, g('s'), u, m); },
    octagon: function (g, m, u) { return polyLaws(8, g('s'), u, m); },
    'hexagonal-prism': function (g, m, u) { return polyLaws(6, g('s'), u, m); },
    'polygon-prism': function (g, m, u) { return polyLaws(Math.round(g('n')), g('s'), u, m); },
    'triangular-prism': function (g, m, u) {
      var b = g('b'), h = g('h'), a = Math.hypot(b / 2, h), C = g('angC');
      return [side('b', 'Base b of the end triangle from the sloped sides and the apex angle (law of cosines)', 'b', a, a, C, ['a', 'a', 'C'], u, hlOf(m, 'angC')),
        ratio('k', 'Law of sines ratio for the end triangle (b ÷ sin C)', '2R', b, C, ['b', 'C'], u, hlOf(m, 'angC'))];
    },
    'square-pyramid': function (g, m, u) {
      var b = g('b'), l = g('l'), e = Math.hypot(l, b / 2), phi = g('apex'), psi = g('psi');
      return [angCos('phi', 'Apex angle φ of a face from its three edges (law of cosines)', 'φ', b, e, e, ['b', 'e', 'e'], hlOf(m, 'apex')),
        sideSin('e', 'Sloped edge e of a face (law of sines: e ÷ sin ψ = b ÷ sin φ)', 'e', b, psi, phi, ['b', 'ψ', 'φ'], u, hlOf(m, 'beta'))];
    },
    'pyramid-frustum': function (g, m, u) {
      var a = g('a'), b = g('b'), l = g('l'), e = Math.hypot(l, (b - a) / 2), psi = g('psi');
      return [side('df', 'Diagonal of a face from the bottom edge, the sloped edge e and angle ψ (law of cosines)', 'df', b, e, psi, ['b', 'e', 'ψ'], u, hlOf(m, 'Af'))];
    },
    cone: function (g, m, u) {
      var l = g('l'), D = g('D'), phi = g('apex'), base = (180 - phi) / 2;
      return [angCos('phi', 'Apex angle φ from the side profile (law of cosines)', 'φ', D, l, l, ['D', 'l', 'l'], hlOf(m, 'apex')),
        sideSin('D', 'Base diameter D (law of sines: D ÷ sin φ = l ÷ sin β, β the base angle)', 'D', l, phi, base, ['l', 'φ', 'β'], u, hlOf(m, 'D'))];
    },
    frustum: function (g, m, u) {
      var D = g('D'), l = g('l'), R = g('R'), r = g('r'), h = g('h'), beta = Math.atan2(h, R - r) / D2R;
      return [side('dp', 'Diagonal of the side profile from D, l and the base angle β (law of cosines)', 'dp', D, l, beta, ['D', 'l', 'β'], u, hlOf(m, 'l'))];
    },
    tetrahedron: function (g, m, u) { return triFace(g('a'), u, m); },
    octahedron: function (g, m, u) { return triFace(g('a'), u, m); },
    icosahedron: function (g, m, u) { return triFace(g('a'), u, m); },
    dodecahedron: function (g, m, u) {
      var a = g('a');
      return [side('df', 'Diagonal of a face from two edges and the 108° corner (law of cosines)', 'df', a, a, 108, ['a', 'a', 'φ'], u, hlOf(m, 'Af')),
        sideSin('Rf', 'Radius to a corner of a face (law of sines: Rf ÷ sin 54° = a ÷ sin 72°)', 'Rf', a, 54, 72, ['a', '54°', '72°'], u, hlOf(m, 'Af'))];
    }
  };
  /* the triangle of the two radii and the chord. Past 180° the triangle sits on the other side, at 360° − θ. */
  function arcLaws(r, t, rn, tn, u, hl, label) {
    if (!(t > 0 && t < 360) || Math.abs(t - 180) < 1e-9) return [];
    if (t > 180) { t = 360 - t; tn = '(360° − ' + tn + ')'; label += ' (the triangle is on the other side, so the angle is 360° − θ)'; }
    var c = Math.sqrt(2 * r * r * (1 - Math.cos(t * D2R)));
    return [side('c', label + ' from the two radii and the angle between them (law of cosines)', 'c', r, r, t, [rn, rn, tn], u, hl),
      row('e', 'Angle between a radius and the chord (law of sines)', '∠e', 'sin⁻¹(' + rn + ' × sin ' + tn + ' ÷ c)', 'sin⁻¹(' + v(r) + ' × sin ' + v(t) + '° ÷ ' + v(c) + ')',
        Math.asin(Math.max(-1, Math.min(1, r * Math.sin(t * D2R) / c))) / D2R, '°', hl)];
  }
  function polyLaws(n, s, u, m) {
    if (!(n >= 3 && s > 0)) return [];
    var th = 360 / n, base = (180 - th) / 2, R = s * Math.sin(base * D2R) / Math.sin(th * D2R);
    return [sideSin('R', 'Radius to a corner from the side (law of sines: R ÷ sin β = s ÷ sin θ, β the base angle)', 'R', s, base, th, ['s', 'β', 'θ'], u, hlOf(m, 'R')),
      side('s', 'Side from two radii and the central angle θ (law of cosines)', 's', R, R, th, ['R', 'R', 'θ'], u, hlOf(m, 'P'))];
  }
  function triFace(a, u, m) {
    return [ratio('k', 'Law of sines ratio for a face (a ÷ sin 60°, the diameter of the circle through its corners)', '2Rf', a, 60, ['a', '60°'], u, hlOf(m, 'Af'))];
  }

  function lawItems(o) {
    if (!o || o.type !== 'shape' || !B[o.shape]) return [];
    try {
      var full = SC.M.calcFull(o.shape, o.params, o.ao).items, m = {}, p = {}, k;
      full.forEach(function (it) { m[it.key] = it; });
      var d = E.defaults(o.shape);
      for (k in d) p[k] = d[k];
      for (k in (o.params || {})) if (isFinite(+o.params[k])) p[k] = +o.params[k];
      var g = function (key) { return m[key] && isFinite(m[key].value) ? m[key].value : isFinite(p[key]) ? p[key] : NaN; };
      var u = SC.U.unitStr(SC.M.unit(), 1), out = B[o.shape](g, m, u).filter(function (it) { return it && isFinite(it.value); });
      if (out.length) out[0].head = HEAD;
      return out;
    } catch (e) { return []; }
  }
  var base = SC.X.items;
  SC.X.items = function (o) { return base.apply(this, arguments).concat(lawItems(o)); };
  SC.Laws = { items: lawItems, shapes: Object.keys(B), builders: B };
})();
