// Moving a load over equipment, Level 1 B7. After the Millwright Level 1 Rigging Procedures module.
// Two chain falls hang from a roof beam. Modes: lift (chain fall A raises the load while a snub line wrapped
// around a column holds it back until it clears the machine) and transfer (chain fall B takes the load as A
// lowers, so it hangs straight under B above the machine). Sizes are illustrative.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const at = (o, x, y, z, parent) => { o.position.set(x, y, z); parent.add(o); return o; };
  const grp = new THREE.Group(); scene.add(grp);
  const BEAM = 4.2, AX = -0.6, BX = 1.4, MX = 1.4;
  at(P.box(6.5, 0.3, 0.25, m.charcoal, 0.01), 0.3, BEAM + 0.15, 0, grp);             // roof beam
  at(P.box(0.3, BEAM + 0.3, 0.3, m.charcoal, 0.01), -2.8, (BEAM + 0.3) / 2, 0, grp); // column
  at(P.box(1.4, 1.2, 1.0, m.bluePaint, 0.03), MX, 0.6, 0, grp);                     // machine in the way
  const fall = x => {
    const g = new THREE.Group(); g.position.set(x, BEAM - 0.35, 0); grp.add(g);
    at(P.box(0.32, 0.4, 0.22, m.redPaint, 0.03), 0, 0, 0, g);
    at(P.box(0.06, 0.1, 0.06, m.steel, 0.01), 0, 0.25, 0, g);
    return g;
  };
  fall(AX); fall(BX);
  const dyn = new THREE.Group(); grp.add(dyn);
  const load = new THREE.Group(); grp.add(load);
  at(P.box(0.8, 0.55, 0.6, m.yellowPaint, 0.03), 0, 0, 0, load);
  const notes = [];
  const note = (t, p, cls) => { const l = ctx.label(t, p, { cls }); notes.push(l); return l; };
  let mode = 'lift';
  const pose = () => {
    while (dyn.children.length) dyn.remove(dyn.children[0]);
    notes.forEach(l => { l.visible = false; }); notes.length = 0;
    const top = BEAM - 0.55;
    if (mode === 'lift') {
      const lx = AX - 0.35, ly = 1.9;
      load.position.set(lx, ly, 0); load.rotation.z = 0.08;
      dyn.add(P.tube([V(AX, top), V(lx + 0.1, ly + 0.3)], 0.025, m.steel));
      dyn.add(P.tube([V(lx - 0.4, ly), V(-2.62, ly + 0.15), V(-2.62, ly - 0.05, 0.17), V(-2.95, ly - 0.05, 0.17), V(-2.95, ly - 0.25, -0.17), V(-2.55, ly - 0.6, 0.3)], 0.018, new THREE.MeshStandardMaterial({ color: 0xd9b45a, roughness: 0.85 }), { bend: 0.002 }));
      note('chain fall A raises', V(AX + 0.2, 3.3, 0.2), 'lo');
      note('snub line around the column pays out slowly', V(-2.5, ly + 0.55, 0.3), 'hi');
      note('machine in the way', V(MX + 0.2, 1.45, 0.5), 'lo');
    } else {
      const lx = BX, ly = 2.0;
      load.position.set(lx, ly, 0); load.rotation.z = 0;
      dyn.add(P.tube([V(BX, top), V(lx, ly + 0.28)], 0.025, m.steel));
      dyn.add(P.tube([V(AX, top), V(lx - 0.3, ly + 0.28)], 0.02, m.steel, { bend: 0.002 }));
      note('B raises while A lowers', V(BX + 0.3, 3.4, 0.2), 'hi');
      note('A goes slack once the load hangs under B', V(AX - 0.4, 2.9, 0.2), 'lo');
      note('load clears the machine', V(BX + 0.5, 1.55, 0.5), 'lo');
    }
    note('beam rigging carries the load, the lifting pull and the snub pull', V(-1.2, BEAM + 0.6, 0), 'lo');
  };
  pose();
  return {
    camera: { pos: [0.2, 3.0, 8.6], target: [0.0, 2.1, 0], fov: 45 },
    modes: [{ id: 'lift', label: 'Lift' }, { id: 'transfer', label: 'Transfer' }],
    setMode(id) { mode = id; pose(); },
    update() {},
    settle() { pose(); },
    info: {},
  };
}
