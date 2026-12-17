// Hitches, Level 1 B7 worked example 4. After the Millwright Level 1 Rigging Procedures module.
// Modes: bridle (two legs of 14 ft = 4.267 m, hook 9 ft = 2.743 m above the lugs, so the lugs sit
// sqrt(14^2 - 9^2) = 10.72 ft = 3.268 m either side of centre, each leg about 5,133 lb on a 6,600 lb load),
// choker (one choker on a pipe, rated about 3/4 of vertical), basket (sling under a pipe, legs vertical,
// rated 2 x vertical). The load in the choker and basket modes is an illustrative pipe.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const at = (o, x, y, z, parent) => { o.position.set(x, y, z); parent.add(o); return o; };
  const FT = 0.3048, L = 14 * FT, VH = 9 * FT, HALF = Math.sqrt(L * L - VH * VH);
  const rig = new THREE.Group(); scene.add(rig);
  const rope = m.steel, R = 0.022;
  const hook = (x, y, parent) => {
    const g = new THREE.Group(); g.position.set(x, y, 0); parent.add(g);
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.03, 16, 40, Math.PI * 1.5), m.yellowPaint); t.rotation.z = Math.PI * 0.75; g.add(t);
    at(P.box(0.06, 0.35, 0.06, m.yellowPaint, 0.01), 0, 0.26, 0, g);
    at(P.box(0.3, 0.4, 0.16, m.charcoal, 0.02), 0, 0.62, 0, g);
    const line = P.cyl(0.015, 1.5, m.steel); at(line, 0, 1.57, 0, g);
    return g;
  };
  const shackle = (x, y, parent) => { const s = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.016, 12, 32), m.redPaint); s.position.set(x, y, 0); parent.add(s); };
  const notes = [];
  const note = (t, p, cls) => { const l = ctx.label(t, p, { cls }); notes.push(l); return l; };

  const build = mode => {
    while (rig.children.length) rig.remove(rig.children[0]);
    notes.forEach(l => { l.visible = false; });
    notes.length = 0;
    if (mode === 'bridle') {
      const loadTop = 0.9, hy = loadTop + 0.1 + VH;
      at(P.box(7.4, 0.8, 1.0, m.bluePaint, 0.03), 0, 0.5, 0, rig);
      [-HALF, HALF].forEach(x => { at(P.box(0.16, 0.2, 0.06, m.steel, 0.01), x, loadTop + 0.05, 0, rig); shackle(x, loadTop + 0.12, rig); });
      hook(0, hy, rig);
      [-HALF, HALF].forEach(x => rig.add(P.tube([V(0, hy - 0.08), V(x, loadTop + 0.17)], R, rope, { bend: 0.002 })));
      const dim = new THREE.Mesh(new THREE.BoxGeometry(0.012, VH - 0.1, 0.012), new THREE.MeshBasicMaterial({ color: 0x625d58 })); dim.position.set(0.0, loadTop + 0.1 + VH / 2, 0.3); rig.add(dim);
      note('V = 9 ft (2.74 m)', V(0.08, loadTop + VH / 2, 0.3), 'lo');
      note('L = 14 ft (4.27 m)', V(-HALF / 2 - 0.4, loadTop + VH / 2 + 0.4, 0), 'lo');
      note('T = 6600 / 2 x 14 / 9 = 5,133 lb per leg', V(HALF / 2 + 0.2, loadTop + VH / 2 + 0.3, 0), 'hi');
      note('load 6,600 lb', V(-0.6, 0.5, 0.55), 'lo');
    } else {
      const outer = rig;
      const sg = new THREE.Group(); sg.scale.setScalar(2.0); outer.add(sg);
      const rig2 = sg, Rp = 0.012;  // pipe 0.5 m across is about 21 rope diameters of 0.024 m
      const pr = 0.25, py = 0.6;
      const pipe = P.cyl(pr, 4.5, m.charcoal, 48); pipe.rotation.z = Math.PI / 2; at(pipe, 0, py, 0, rig2);
      [-2.3, 2.3].forEach(x => at(P.box(0.4, py - pr, 0.4, new THREE.MeshStandardMaterial({ color: 0xb98a55, roughness: 0.8 }), 0.01), x * 0.8, (py - pr) / 2, 0.0, rig2));
      if (mode === 'choker') {
        const hy = py + 1.6;
        hook(0, hy, rig2);
        const pts = [];
        for (let i = 0; i <= 40; i++) { const a = Math.PI / 2 - i / 40 * 2 * Math.PI * 0.95; pts.push(V(0.02 * i / 40, py + (pr + Rp) * Math.sin(a), (pr + Rp) * Math.cos(a))); }
        pts.push(V(0.02, py + pr + 0.12, 0.06));
        pts.push(V(0, hy - 0.08, 0));
        rig2.add(P.tube(pts, Rp, rope, { bend: 0.002 }));
        note('choker: about 3/4 of the vertical rating', V(0.5, 2 * (py + 0.95), 0), 'hi');
        note('the sharp bend at the choke point costs capacity', V(0.5, 2 * (py + 0.45), 0.6), 'lo');
      } else {
        const hy = py + 1.6, w = pr + Rp;
        const g = hook(0, hy, rig2);
        at(P.box(2 * w + 0.12, 0.06, 0.1, m.yellowPaint, 0.01), 0, -0.05, 0, g);
        const pts = [V(-w, hy - 0.1)];
        for (let i = 0; i <= 30; i++) { const a = Math.PI - i / 30 * Math.PI; pts.push(V(w * Math.cos(a), py - w * Math.sin(a))); }
        pts.push(V(w, hy - 0.1));
        rig2.add(P.tube(pts, Rp, rope, { bend: 0.002 }));
        note('basket: 2 x vertical with the legs vertical', V(0.8, 2 * (py + 1.1), 0), 'hi');
        note('wire rope: load at least 20 x rope diameter', V(0.8, 2 * (py + 0.7), 0), 'lo');
      }
    }
  };

  const TITLE = { bridle: 'Two leg bridle: tape measure method', choker: 'Single choker hitch', basket: 'Single basket hitch, legs vertical' };
  const lT = ctx.label('', V(0, 4.9, 0));
  let mode = 'bridle';
  const pose = () => { build(mode); lT.setText(TITLE[mode]); lT.position.set(0, mode === 'bridle' ? 4.75 : 5.5, 0); };
  pose();

  return {
    camera: { pos: [2.2, 3.2, 9.6], target: [0, 2.0, 0], fov: 45 },
    modes: [{ id: 'bridle', label: 'Bridle' }, { id: 'choker', label: 'Choker' }, { id: 'basket', label: 'Basket' }],
    setMode(id) { mode = id; pose(); },
    update() {},
    settle() { pose(); },
    info: {},
  };
}
