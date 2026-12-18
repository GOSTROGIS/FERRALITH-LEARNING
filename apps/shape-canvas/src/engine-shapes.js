  /* ======== MORE SHAPES (Ferralith, added at build time inside the shape engine) ========
     Circle segment, regular polygon with any number of sides, pipe offset, rolling offset, and two triangle
     solvers that, with the scalene triangle (three sides, or two sides and the angle between), cover every way to
     give a triangle three facts: two angles and the side between them, and two sides with an angle not between them
     (the ambiguous case). Each uses the engine's own drawing parts and formula rows. */
  function segOf(p) {
    var c = p.c, s = p.s, R = (c * c / 4 + s * s) / (2 * s), t = 2 * Math.asin(Math.min(1, c / (2 * R))) / D2R;
    if (s > R) t = 360 - t;
    return { R: R, t: t, O: [0, R - s] };
  }
  U({
    id: 'circle-segment', name: 'Circle segment (chord and rise)', kind: 'flat',
    params: [P('c', 'Chord (straight edge)', 'c', 120, [30, 250]), P('s', 'Rise (height of the arc above the chord)', 's', 30, function (p) { return [5, Math.max(5, Math.floor(p.c / 2))]; })],
    rndOrder: ['c', 's'],
    validate: function (p) { return p.s > p.c / 2 + 1e-9 ? { k: 's', msg: 'Rise s can be at most half the chord (that makes a half circle).' } : null; },
    rings: function (p, n) { var g = segOf(p); return [arc(g.O, g.R, 90 - g.t / 2, 90 + g.t / 2, n || 128)]; },
    draw: function (p, n) {
      var g = segOf(p), c = p.c, s = p.s, E1 = [-c / 2, 0], E2 = [c / 2, 0], L = g.t / 360 * 2 * PI * g.R;
      return [shape(this.rings(p, n)[0]), dotP(g.O), aux(g.O, E1, { derived: true }), aux(g.O, E2, { derived: true }),
        dim(E1, E2, LB('c', c), { side: [0, 1] }), ann([0, 0], [0, -s], LB('s', s), { dash: true, at: 0.5 }),
        ann(g.O, E2, LB('R', g.R, 1, true), { at: 0.55 }),
        { t: 'angle', c: g.O, a0: -(90 + g.t / 2) * D2R, a1: -(90 - g.t / 2) * D2R, rp: 22, lab: LB('θ', g.t, 1, true, { unit: '°' }) },
        { t: 'text', p: [0, -s], dir: [0, -1], lab: LB('L', L, 1, true), color: COL.ink, glow: arc(g.O, g.R, 90 - g.t / 2, 90 + g.t / 2, 128) }];
    },
    hl: { R: ['dim:R', 'dim:c', 'dim:s'], t: ['ang:θ', 'dim:R', 'dim:c'], L: ['dim:L', 'ang:θ', 'dim:R'], A: ['fill', 'dim:R', 'ang:θ'], P: ['outline', 'dim:L', 'dim:c'] },
    calc: function (p, u) {
      var c = p.c, s = p.s, g = segOf(p), R = g.R, t = g.t, L = t / 360 * 2 * PI * R, A = t / 360 * PI * R * R - R * R * Math.sin(t * D2R) / 2;
      return [item('Radius of the circle (from the chord and the rise)', 'R', '((c ÷ 2)² + s²) ÷ (2 × s)', ['((' + v(c) + ' ÷ 2)² + ' + v(s) + '²) ÷ (2 × ' + v(s) + ')'], R, u, 1),
        angItem('Angle at the centre (law of cosines: c² = R² + R² − 2 × R × R × cos θ)', 'θ', 'cos⁻¹((R² + R² − c²) ÷ (2 × R × R))', ['cos⁻¹((' + v(R) + '² + ' + v(R) + '² − ' + v(c) + '²) ÷ (2 × ' + v(R) + ' × ' + v(R) + '))'], t, 't'),
        item('Arc length', 'L', '(θ ÷ 360) × 2 × π × R', ['(' + v(t) + ' ÷ 360) × 2 × π × ' + v(R)], L, u, 1),
        item('Area (the slice of the circle minus the triangle under the chord)', 'A', '(θ ÷ 360) × π × R² − ½ × R² × sin θ', ['(' + v(t) + ' ÷ 360) × π × ' + v(R) + '² − ½ × ' + v(R) + '² × sin ' + v(t) + '°'], A, u, 2),
        item('Perimeter (arc + chord)', 'P', 'L + c', [v(L) + ' + ' + v(c)], L + c, u, 1)];
    },
    notes: ['A circle segment is what you lay out for a tank head, an arched opening or a curved cut: measure the straight edge c and how high the curve rises s, and the radius follows.']
  });

  function ngonPts(n, s) { var R = s / (2 * Math.sin(PI / n)), pts = []; for (var k = 0; k < n; k++) pts.push(pol([0, 0], R, -90 - 180 / n + k * 360 / n)); return pts; }
  U({
    id: 'regular-polygon', name: 'Regular polygon (any number of sides)', kind: 'flat',
    params: [P('n', 'Number of sides', 'n', 7, [3, 24], { int: true }), P('s', 'Side', 's', 40, [10, 120])],
    rndOrder: ['n', 's'],
    validate: function (p) { return !whole(p.n, 3, 100) ? { k: 'n', msg: 'Number of sides n must be a whole number, 3 or more.' } : null; },
    rings: function (p) { return [ngonPts(Math.round(p.n), p.s)]; },
    draw: function (p) {
      var n = Math.round(p.n), s = p.s, pts = ngonPts(n, s), R = s / (2 * Math.sin(PI / n)), a = s / (2 * Math.tan(PI / n));
      var M = [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2], th = 360 / n;
      return [shape(pts), dotP([0, 0]), dim(pts[0], pts[1], LB('s', s), { side: [0, 1] }),
        ann([0, 0], pts[1], LB('R', R, 1, true), { at: 0.6 }), ann([0, 0], M, LB('a', a, 1, true), { dash: true, at: 0.5 }), ra(M, [-(pts[1][0] - pts[0][0]) / s, -(pts[1][1] - pts[0][1]) / s], [-M[0] / a, -M[1] / a], { derived: true }),
        angAt([0, 0], pts[0], pts[1], LB('θ', th, 1, true, { unit: '°' }))];
    },
    hl: { R: ['dim:R', 'dim:s', 'ang:θ'], a: ['dim:a', 'dim:s'], A: ['fill', 'dim:s', 'dim:a'], P: ['outline', 'dim:s'], t: ['ang:θ'], angA: ['dim:s'] },
    calc: function (p, u) {
      var n = Math.round(p.n), s = p.s, th = 360 / n, half = 180 / n, R = s / (2 * Math.sin(half * D2R)), a = s / (2 * Math.tan(half * D2R)), base = (180 - th) / 2;
      return [angItem('Central angle (between two spokes)', 'θ', '360 ÷ n', ['360 ÷ ' + v(n)], th, 't'),
        angItem('Interior angle at each corner', '∠A', '(n − 2) × 180 ÷ n', ['(' + v(n) + ' − 2) × 180 ÷ ' + v(n)], 180 * (n - 2) / n, 'angA'),
        item('Radius to a corner (law of sines: R ÷ sin β = s ÷ sin θ, β the base angle (180 − θ) ÷ 2)', 'R', 's × sin β ÷ sin θ', [v(s) + ' × sin ' + v(base) + '° ÷ sin ' + v(th) + '°'], R, u, 1),
        item('Apothem (centre to the middle of a side, TOA)', 'a', '(s ÷ 2) ÷ tan(180 ÷ n)', ['(' + v(s) + ' ÷ 2) ÷ tan ' + v(half) + '°'], a, u, 1),
        item('Perimeter', 'P', 'n × s', [v(n) + ' × ' + v(s)], n * s, u, 1),
        item('Area (n triangles, each ½ × s × a)', 'A', '½ × n × s × a', ['½ × ' + v(n) + ' × ' + v(s) + ' × ' + v(a)], n * s * a / 2, u, 2)];
    },
    notes: ['A regular polygon has every side and every corner the same. It splits into n equal triangles from the centre, which is where the radius R, the apothem a and the central angle θ come from.']
  });

  function offOf(p) { var Ro = p.R || 0, O = Math.sqrt(p.S * p.S + Ro * Ro), t = p.t; return { O: O, T: O / Math.sin(t * D2R), run: O / Math.tan(t * D2R) }; }
  function offDef(id, name, roll) {
    var params = [P('S', 'Set (how far the pipe moves up or over)', 'S', 300, [50, 1000])];
    if (roll) params.push(P('R', 'Roll (how far it also moves sideways)', 'Ro', 200, [50, 800]));
    params.push(P('t', 'Fitting angle', 'θ', 45, [30, 60], { deg: true, min: 1, max: 89 }));
    return {
      id: id, name: name, kind: 'flat', params: params, rndOrder: roll ? ['S', 'R', 't'] : ['S', 't'],
      validate: function (p) { return !(p.t > 0 && p.t < 90) ? { k: 't', msg: 'The fitting angle θ must be between 0° and 90°.' } : null; },
      rings: function (p) { var g = offOf(p); return [[[0, 0], [g.run, 0], [g.run, -g.O]]]; },
      draw: function (p) {
        var g = offOf(p), run = g.run, O = g.O, ext = Math.max(60, run * 0.6);
        return [shape([[0, 0], [run, 0], [run, -O]]), aux([-ext, 0], [0, 0]), aux([run, -O], [run + ext, -O]),
          ra([run, 0], [-1, 0], [0, -1], { derived: true }),
          dim([run, 0], [run, -O], roll ? LB('O', O, 1, true) : LB('S', p.S), { side: [1, 0] }),
          dim([0, 0], [run, 0], LB('Ru', run, 1, true), { side: [0, 1] }),
          dim([0, 0], [run, -O], LB('T', g.T, 1, true), { side: [-1, -1] }),
          angAt([0, 0], [run, 0], [run, -O], LB('θ', p.t, 1, false, { unit: '°' }))];
      },
      hl: { O: ['dim:O'], T: ['dim:T', 'ang:θ'], Ru: ['dim:Ru', 'ang:θ'], Ruc: ['dim:T', 'dim:Ru', 'ang:θ'] },
      calc: function (p, u) {
        var S = p.S, t = p.t, g = offOf(p), O = g.O, out = [], on = roll ? 'O' : 'S';
        if (roll) out.push(item('True offset (set and roll are at right angles)', 'O', '√(S² + Ro²)', ['√(' + v(S) + '² + ' + v(p.R) + '²)'], O, u, 1, 'O'));
        out.push(item('Travel (law of sines: T ÷ sin 90° = ' + on + ' ÷ sin θ)', 'T', on + ' ÷ sin θ', [v(O) + ' ÷ sin ' + v(t) + '°'], g.T, u, 1, 'T'),
          item('Run (TOA: tan θ = ' + on + ' ÷ run)', 'Ru', on + ' ÷ tan θ', [v(O) + ' ÷ tan ' + v(t) + '°'], g.run, u, 1, 'Ru'),
          item('Run checked by the law of cosines (travel, ' + (roll ? 'true offset' : 'set') + ' and the 90° − θ angle between them)', 'Ru', '√(T² + ' + on + '² − 2 × T × ' + on + ' × cos(90 − θ))',
            ['√(' + v(g.T) + '² + ' + v(O) + '² − 2 × ' + v(g.T) + ' × ' + v(O) + ' × cos ' + v(90 - t) + '°)'], Math.sqrt(g.T * g.T + O * O - 2 * g.T * O * Math.cos((90 - t) * D2R)), u, 1, 'Ruc'),
          item('Travel multiplier for this fitting angle (1 ÷ sin θ)', 'k', '1 ÷ sin θ', ['1 ÷ sin ' + v(t) + '°'], 1 / Math.sin(t * D2R), '', 0, 'k'));
        return out;
      },
      notes: roll ? ['A rolling offset moves up and over at once. Set and roll are at right angles, so the true offset is √(set² + roll²), and it takes the place of the set in the travel and run.',
        'Cut lengths come from the travel minus the take-out of the two fittings, which depends on the fittings used.'] :
        ['Set is how far the pipe moves, travel is the centre-to-centre length of the angled piece, and run is how far along the pipe the offset takes. For a 45° fitting the travel is set × 1.414.',
          'Cut lengths come from the travel minus the take-out of the two fittings, which depends on the fittings used.']
    };
  }
  U(offDef('pipe-offset', 'Pipe offset (set, travel, run)', false));
  U(offDef('rolling-offset', 'Rolling pipe offset (set and roll)', true));

  /* triangles from three facts, drawn like the scalene triangle: base a along the bottom, angle A at the top */
  function triOf(a, b, c) { var x = (a * a + c * c - b * b) / (2 * a); return [[0, 0], [a, 0], [x, -Math.sqrt(Math.max(0, c * c - x * x))]]; }
  function triDraw(a, b, c, A, B, C, given) {
    var V = triOf(a, b, c), g = function (k) { return given.indexOf(k) < 0; };
    return [shape(V), dim(V[0], V[1], LB('a', a, 1, g('a')), { side: [0, 1] }), dim(V[1], V[2], LB('b', b, 1, g('b'))), dim(V[0], V[2], LB('c', c, 1, g('c'))),
      angAt(V[2], V[0], V[1], angLab('A', A, g('A'))), angAt(V[0], V[1], V[2], angLab('B', B, g('B'))), angAt(V[1], V[2], V[0], angLab('C', C, g('C')))];
  }
  function asaOf(p) { var C = 180 - p.A - p.B, s = p.c / Math.sin(C * D2R); return { C: C, a: s * Math.sin(p.A * D2R), b: s * Math.sin(p.B * D2R) }; }
  U({
    id: 'triangle-asa', name: 'Triangle from two angles and a side', kind: 'flat',
    params: [P('A', 'Angle A', 'A', 50, [25, 80], { deg: true, min: 1, max: 178 }), P('B', 'Angle B', 'B', 60, [25, 80], { deg: true, min: 1, max: 178 }),
      P('c', 'Side c (between angles A and B)', 'c', 100, [40, 200])],
    rndOrder: ['A', 'B', 'c'],
    validate: function (p) { return p.A + p.B >= 180 ? { k: 'B', msg: 'Angles A and B must add to less than 180°. The three angles of a triangle add to 180°.' } : null; },
    rings: function (p) { var q = asaOf(p); return [triOf(q.a, q.b, p.c)]; },
    draw: function (p) { var q = asaOf(p); return triDraw(q.a, q.b, p.c, p.A, p.B, q.C, ['A', 'B', 'c']); },
    hl: { angC: ['ang:C', 'ang:A', 'ang:B'], a: ['dim:a', 'dim:c', 'ang:A', 'ang:C'], b: ['dim:b', 'dim:c', 'ang:B', 'ang:C'], A: ['fill', 'dim:a', 'dim:b', 'ang:C'], P: ['outline', 'dim:a', 'dim:b', 'dim:c'] },
    calc: function (p, u) {
      var q = asaOf(p), A = p.A, B = p.B, c = p.c, C = q.C, area = q.a * q.b * Math.sin(C * D2R) / 2;
      return [angItem('Angle C (the angles add to 180°)', '∠C', '180 − ∠A − ∠B', ['180 − ' + v(A) + ' − ' + v(B)], C, 'angC'),
        item('Side a (law of sines: a ÷ sin A = c ÷ sin C)', 'a', 'c × sin A ÷ sin C', [v(c) + ' × sin ' + v(A) + '° ÷ sin ' + v(C) + '°'], q.a, u, 1),
        item('Side b (law of sines: b ÷ sin B = c ÷ sin C)', 'b', 'c × sin B ÷ sin C', [v(c) + ' × sin ' + v(B) + '° ÷ sin ' + v(C) + '°'], q.b, u, 1),
        item('Side c checked by the law of cosines', 'c', '√(a² + b² − 2 × a × b × cos C)', ['√(' + v(q.a) + '² + ' + v(q.b) + '² − 2 × ' + v(q.a) + ' × ' + v(q.b) + ' × cos ' + v(C) + '°)'],
          Math.sqrt(q.a * q.a + q.b * q.b - 2 * q.a * q.b * Math.cos(C * D2R)), u, 1, 'cc'),
        item('Area (two sides and the angle between them)', 'A', '½ × a × b × sin C', ['½ × ' + v(q.a) + ' × ' + v(q.b) + ' × sin ' + v(C) + '°'], area, u, 2),
        item('Perimeter', 'P', 'a + b + c', [v(q.a) + ' + ' + v(q.b) + ' + ' + v(c)], q.a + q.b + c, u, 1),
        sumItem([A, B, C])];
    },
    notes: ['With two angles known, the third is 180° minus the two. Then the law of sines gives the other two sides. If the side you know is not between the two angles, work out the third angle first: the side across from it is then the one to use.']
  });

  /* two sides and an angle not between them: a, b and angle A (across from a). There can be two triangles. */
  function ssaOf(p) {
    var a = p.a, b = p.b, A = p.A, sB = b * Math.sin(A * D2R) / a;
    if (sB > 1 + 1e-12) return null;
    var B1 = Math.asin(Math.min(1, sB)) / D2R, two = a < b && sB < 1 - 1e-9 && A < 90, B = two && Math.round(p.k) === 2 ? 180 - B1 : B1, C = 180 - A - B;
    if (C <= 0) return null;
    return { B: B, B1: B1, two: two, C: C, c: a * Math.sin(C * D2R) / Math.sin(A * D2R) };
  }
  U({
    id: 'triangle-ssa', name: 'Triangle from two sides and an angle not between them', kind: 'flat',
    params: [P('a', 'Side a (across from angle A)', 'a', 80, [40, 200]), P('b', 'Side b', 'b', 100, [40, 200]),
      P('A', 'Angle A', 'A', 40, [20, 70], { deg: true, min: 1, max: 178 }), P('k', 'Which triangle, when two fit (1 or 2)', 'k', 1, [1, 2], { int: true })],
    rndOrder: ['a', 'b', 'A', 'k'],
    validate: function (p) {
      if (p.A >= 180) return { k: 'A', msg: 'Angle A must be less than 180°.' };
      if (!ssaOf(p)) return { k: 'a', msg: 'No triangle fits these sizes: side a is too short to reach the base line (a must be at least b × sin A).' };
      if (Math.round(p.k) !== 1 && Math.round(p.k) !== 2) return { k: 'k', msg: 'Which triangle is 1 or 2.' };
      return null;
    },
    rings: function (p) { var q = ssaOf(p) || { c: p.b, C: 60, B: 60 }; return [triOf(p.a, p.b, q.c)]; },
    draw: function (p) { var q = ssaOf(p) || { c: p.b, C: 60, B: 60 }; return triDraw(p.a, p.b, q.c, p.A, q.B, q.C, ['a', 'b', 'A']); },
    hl: { angB: ['ang:B', 'dim:b', 'dim:a', 'ang:A'], angC: ['ang:C', 'ang:A', 'ang:B'], c: ['dim:c', 'dim:a', 'ang:C', 'ang:A'], A: ['fill', 'dim:a', 'dim:b', 'ang:C'], P: ['outline', 'dim:a', 'dim:b', 'dim:c'] },
    calc: function (p, u) {
      var q = ssaOf(p);
      if (!q) return [];
      var a = p.a, b = p.b, A = p.A, sub = 'sin⁻¹(' + v(b) + ' × sin ' + v(A) + '° ÷ ' + v(a) + ')', second = q.two && Math.round(p.k) === 2, out = [];
      out.push(angItem('Angle B (law of sines: sin B = b × sin A ÷ a)', '∠B₁', 'sin⁻¹(b × sin A ÷ a)', [sub], q.B1, 'angB1'));
      if (q.two) out.push(angItem('The other angle B that fits (the ambiguous case: sin B is the same for B and 180° − B)', '∠B₂', '180 − sin⁻¹(b × sin A ÷ a)', ['180 − ' + sub], 180 - q.B1, 'angB2'));
      out.push(angItem('Angle C for triangle ' + (second ? '2' : '1') + ' (the angles add to 180°)', '∠C', '180 − ∠A − ∠B', ['180 − ' + v(A) + ' − ' + v(q.B)], q.C, 'angC'),
        item('Side c (law of sines: c ÷ sin C = a ÷ sin A)', 'c', 'a × sin C ÷ sin A', [v(a) + ' × sin ' + v(q.C) + '° ÷ sin ' + v(A) + '°'], q.c, u, 1),
        item('Area (two sides and the angle between them)', 'A', '½ × a × b × sin C', ['½ × ' + v(a) + ' × ' + v(b) + ' × sin ' + v(q.C) + '°'], a * b * Math.sin(q.C * D2R) / 2, u, 2),
        item('Perimeter', 'P', 'a + b + c', [v(a) + ' + ' + v(b) + ' + ' + v(q.c)], a + b + q.c, u, 1),
        sumItem([A, q.B, q.C]));
      return out;
    },
    notes: ['Two sides and an angle that is not between them can fit two different triangles (the ambiguous case). It happens when angle A is acute and side a is shorter than side b but longer than b × sin A. Set "Which triangle" to 1 or 2 to see each one.']
  });

