// Reactions of a simply supported beam, Level 1 C1. After PE 4th Class Part A Book 1 ch 10, example 7.
// A 3 m steel beam on two supports carries crates of 400 N at 0.75 m, 200 N at 1.5 m and 120 N at 2.5 m
// from the left support (illustrative loads). Scale: 1 scene unit = 1 m. Modes: reactions (the load arrows
// and the support reactions drawn to one force scale, R1 = 420 N, R2 = 300 N) and moments (each load's lever
// arm about R1 drawn along the beam with its moment, adding to 900 N·m, balanced by R2 × 3 m).
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const grp = new THREE.Group(); scene.add(grp);
  const notes = [];
  const note = (t, p, cls) => { const l = ctx.label(t, p, { cls }); notes.push(l); return l; };
  const X0 = -1.5, Y = 1.0, F = 0.0018;          // left support x, beam centre height, metres of arrow per newton
  const X = d => X0 + d;

  const beam = P.box(3.2, 0.12, 0.2, m.steel, 0.01); beam.position.set(0, Y, 0); grp.add(beam);
  [0, 3].forEach(d => {
    const s = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.26, 3), m.charcoal);
    s.position.set(X(d), Y - 0.19, 0); grp.add(s);
    const base = P.box(0.4, 0.04, 0.3, m.charcoal, 0.005); base.position.set(X(d), Y - 0.34, 0); grp.add(base);
  });

  const loads = [[0.75, 400], [1.5, 200], [2.5, 120]];
  loads.forEach(([d, n]) => {
    const s = 0.16 + n * 0.0005;
    const crate = P.box(s, s, s, m.yellowPaint, 0.01); crate.position.set(X(d), Y + 0.06 + s / 2, 0); grp.add(crate);
  });

  const arrows = [];
  const arrow = (from, dir, len, col) => {
    const a = new THREE.ArrowHelper(dir, from, len, col, 0.09, 0.06); grp.add(a); arrows.push(a); return a;
  };
  const lines = [];
  const seg = (a, b, col) => {
    const g = new THREE.BufferGeometry().setFromPoints([a, b]);
    const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: col })); grp.add(l); lines.push(l); return l;
  };

  let mode = 'reactions';
  const clear = () => {
    notes.forEach(l => { l.visible = false; }); notes.length = 0;
    arrows.forEach(a => grp.remove(a)); arrows.length = 0;
    lines.forEach(l => grp.remove(l)); lines.length = 0;
  };
  const show = () => {
    clear();
    if (mode === 'reactions') {
      loads.forEach(([d, n]) => {
        const tip = Y + 0.06 + 0.16 + n * 0.0005 + 0.04, len = n * F;
        arrow(V(X(d), tip + len, 0), V(0, -1, 0), len, 0xd2181f);
        note(`${n} N`, V(X(d), tip + len + 0.1, 0), 'hi');
      });
      [[0, 420, 'R1'], [3, 300, 'R2']].forEach(([d, n, lab]) => {
        const len = n * F;
        arrow(V(X(d), Y - 0.36 - len, 0.25), V(0, 1, 0), len, 0x16338c);
        note(`${lab} = ${n} N`, V(X(d), Y - 0.5 - len, 0.25), 'lo');
      });
      note('up equals down: 420 + 300 = 400 + 200 + 120 = 720 N', V(0, Y + 1.75, 0), 'lo');
    } else {
      loads.forEach(([d, n], i) => {
        const h = Y - 0.5 - i * 0.18, z = 0.15;
        seg(V(X(0), h, z), V(X(d), h, z), 0x16338c);
        seg(V(X(d), h - 0.05, z), V(X(d), h + 0.05, z), 0x16338c);
        note(`${n} × ${d} = ${n * d} N·m`, V(X(d) + 0.08, h, z), 'lo');
      });
      const h2 = Y - 1.12;
      seg(V(X(0), h2, 0.15), V(X(3), h2, 0.15), 0xd2181f);
      seg(V(X(3), h2 - 0.05, 0.15), V(X(3), h2 + 0.05, 0.15), 0xd2181f);
      seg(V(X(0), Y - 0.4, 0.15), V(X(0), h2 - 0.05, 0.15), 0x16338c);
      note('R2 × 3 m = 900 N·m, so R2 = 300 N', V(X(1.5), h2 - 0.14, 0.15), 'hi');
      note('moments about R1: 300 + 300 + 300 = 900 N·m clockwise', V(0, Y + 0.85, 0), 'lo');
    }
  };
  show();
  return {
    camera: { pos: [0.4, 1.9, 4.6], target: [0, 1.0, 0], fov: 42 },
    modes: [{ id: 'reactions', label: 'Reactions' }, { id: 'moments', label: 'Moments about R1' }],
    setMode(id) { mode = id; show(); },
    update() {},
    settle() {},
    info: {},
  };
}
