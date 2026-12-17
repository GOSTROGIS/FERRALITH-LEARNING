// Vernier caliper scales, Level 1 B5. After the Millwright Level 1 Precision Measuring Tools module.
// The beam and sliding jaw of a caliper with scale lines built from the real geometry.
// Inch mode: main scale lines every 0.025 in, 25 vernier lines every 0.024 in, vernier zero at
// 2.385 in, line 10 meets the 2.625 in main line. Metric mode: 1 mm main lines, 50 vernier lines
// every 0.98 mm, vernier zero at 42.60 mm, line 30 meets the 72 mm line. Matching line is red.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const grp = new THREE.Group(); scene.add(grp);
  const beam = P.box(5.2, 0.5, 0.06, m.steel, 0.01); beam.position.set(2.6, 1.25, 0); grp.add(beam);
  const jaw = P.box(0.25, 1.2, 0.06, m.steel, 0.01); jaw.position.set(-0.1, 0.9, 0); grp.add(jaw);
  const slider = P.box(2.0, 0.42, 0.09, m.yellowPaint, 0.01); grp.add(slider);
  const ink = m.charcoal, redM = m.redPaint;
  let ticks = [];
  const tick = (x, y0, h, mat, w = 0.006) => {
    const t = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.01), mat);
    t.position.set(x, y0, 0.06); grp.add(t); ticks.push(t);
  };
  const tags = [];
  const tag = (t, p, cls) => { const l = ctx.label(t, p, { cls }); tags.push(l); return l; };
  const result = ctx.label('', V(2.6, 0.15), { cls: 'hi' });
  const build = (id) => {
    ticks.forEach(t => grp.remove(t)); ticks = [];
    tags.forEach(l => { l.visible = false; }); tags.length = 0;
    const inch = id === 'inch';
    const U = inch ? 1.6 : 0.064; // scene units per inch or per mm
    const lo = inch ? 1.5 : 30, hi = inch ? 4.2 : 100, step = inch ? 0.025 : 1;
    const zero = inch ? 2.385 : 42.6, vstep = inch ? 0.024 : 0.98, vn = inch ? 25 : 50, hit = inch ? 10 : 30;
    const off = inch ? -1.5 : -30;
    const X = (v) => (v + off) * U + 0.2;
    for (let k = Math.round(lo / step); k <= Math.round(hi / step); k++) {
      const v = k * step;
      const big = inch ? k % 40 === 0 : k % 10 === 0;
      const mid = inch ? k % 4 === 0 : k % 5 === 0;
      const h = big ? 0.26 : (mid ? 0.18 : 0.11);
      tick(X(v), 1.07 + h / 2, h, ink);
      if (big) tag(inch ? `${Math.round(v)} in` : `${Math.round(v)}`, V(X(v), 1.62), 'lo');
    }
    const span = vn * vstep * U;
    slider.scale.x = (span + 0.3) / 2.0;
    slider.position.set(X(zero) + span / 2, 0.83, 0);
    for (let i = 0; i <= vn; i++) {
      const x = X(zero + i * vstep);
      const h = i % (inch ? 5 : 10) === 0 ? 0.16 : 0.1;
      tick(x, 1.04 - h / 2, h, i === hit ? redM : ink, i === hit ? 0.014 : 0.006);
    }
    tag(`vernier line ${hit} lines up`, V(X(zero + hit * vstep), 0.45), 'hi');
    result.setText(inch ? '2.375 + 10 x 0.001 = 2.385 in' : '42 + 30 x 0.02 = 42.60 mm');
  };
  build('inch');
  return {
    camera: { pos: [2.4, 1.0, 3.6], target: [2.4, 1.0, 0], fov: 38 },
    modes: [{ id: 'inch', label: 'Inch' }, { id: 'metric', label: 'Metric' }],
    setMode(id) { build(id); },
    update() {},
    settle() {},
    info: {},
  };
}
