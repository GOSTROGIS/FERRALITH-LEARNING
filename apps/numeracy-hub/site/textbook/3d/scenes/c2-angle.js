// Glass box, first and third angle projection, Level 1 C2. After the Millwright Level 1 Sketching and
// Drawings module. An L shaped block (2 wide, 1.6 high, 1.2 deep, step at x = -0.2, y = 0.6) sits in
// a box of viewing planes with the front, top and right side views traced on them.
// Third mode: planes between the viewer and the block (top above, right on the right, front in front).
// First mode: block between the viewer and the planes (top on the floor, right view on the left wall,
// front on the back wall).
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const grp = new THREE.Group(); scene.add(grp);
  const base = P.box(2, 0.6, 1.2, m.yellowPaint, 0.01); base.position.set(0, 0.3, 0); grp.add(base);
  const up = P.box(0.8, 1.0, 1.2, m.yellowPaint, 0.01); up.position.set(-0.6, 1.1, 0); grp.add(up);
  const glass = m.steel.clone(); glass.transparent = true; glass.opacity = 0.18; glass.depthWrite = false;
  const ink = new THREE.LineBasicMaterial({ color: 0x16338c });
  const parts = [];
  const add = (o) => { grp.add(o); parts.push(o); return o; };
  const loop = (pts) => add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), ink));
  const seg = (a, b) => add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), ink));
  const tags = [];
  const tag = (t, p, cls) => { const l = ctx.label(t, p, { cls }); tags.push(l); return l; };
  const plane = (w, h, pos, rot) => {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glass); g.material.side = THREE.DoubleSide;
    g.position.copy(pos); if (rot) g.rotation.set(rot[0], rot[1], rot[2]); return add(g);
  };
  const L = [[-1, 0], [1, 0], [1, 0.6], [-0.2, 0.6], [-0.2, 1.6], [-1, 1.6]];
  const frontOn = (z) => loop(L.map(([x, y]) => V(x, y, z)));
  const topOn = (y) => { loop([V(-1, y, -0.6), V(1, y, -0.6), V(1, y, 0.6), V(-1, y, 0.6)]); seg(V(-0.2, y, -0.6), V(-0.2, y, 0.6)); };
  const rightOn = (x) => { loop([V(x, 0, -0.6), V(x, 0, 0.6), V(x, 1.6, 0.6), V(x, 1.6, -0.6)]); seg(V(x, 0.6, -0.6), V(x, 0.6, 0.6)); };
  const note = ctx.label('', V(0, 3.2), { cls: 'hi' });
  const build = (id) => {
    parts.forEach(o => grp.remove(o)); parts.length = 0;
    tags.forEach(l => { l.visible = false; }); tags.length = 0;
    if (id === 'third') {
      plane(2.6, 2.2, V(0, 0.8, 1.3)); frontOn(1.31);
      plane(2.6, 1.8, V(0, 2.2, 0), [-Math.PI / 2, 0, 0]); topOn(2.21);
      plane(1.8, 2.2, V(1.6, 0.8, 0), [0, Math.PI / 2, 0]); rightOn(1.61);
      tag('front view (in front)', V(0, -0.35, 1.3), 'lo');
      tag('top view (above)', V(0, 2.5, 0), 'lo');
      tag('right side view (on the right)', V(1.9, 1.8, 0), 'lo');
      note.setText('third angle: you look through the glass, views traced on the near faces');
    } else {
      plane(2.6, 2.2, V(0, 0.8, -1.3)); frontOn(-1.31);
      plane(2.6, 1.8, V(0, -0.6, 0), [-Math.PI / 2, 0, 0]); topOn(-0.61);
      plane(1.8, 2.2, V(-1.6, 0.8, 0), [0, Math.PI / 2, 0]); rightOn(-1.61);
      tag('front view (back wall)', V(0, 2.1, -1.3), 'lo');
      tag('top view (floor below)', V(0.6, -0.9, 0.6), 'lo');
      tag('right side view (left wall)', V(-1.9, 2.1, 0), 'lo');
      note.setText('first angle: views cast through the block onto the far faces');
    }
  };
  build('third');
  return {
    camera: { pos: [4.2, 3.4, 5.2], target: [0, 0.8, 0], fov: 40 },
    modes: [{ id: 'third', label: 'Third angle' }, { id: 'first', label: 'First angle' }],
    setMode(id) { build(id); },
    update() {},
    settle() {},
    info: {},
  };
}
