// Hand taps and the three wire method, Level 1 C9. After the Millwright Level 1 Threaded Fasteners and
// Locking Devices module. Modes: taps (taper, plug and bottoming taps standing side by side, the starting
// chamfer running over about 6, 3 and 1 threads) and wires (three wires in a thread, two on one side and
// one on the other, between a micrometer's anvil and spindle). Sizes are illustrative.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const grp = new THREE.Group(); scene.add(grp);
  const notes = [];
  const note = (t, p, cls) => { const l = ctx.label(t, p, { cls }); notes.push(l); return l; };
  const at = (o, x, y, z) => { o.position.set(x, y, z); grp.add(o); return o; };
  const hss = new THREE.MeshPhysicalMaterial({ color: 0x9aa1a8, metalness: 1, roughness: 0.3 });
  const tap = (x, taperThreads, name) => {
    const R = 0.12, PITCH = 0.06, L = 1.1, y0 = 0.25;
    at(P.box(0.14, 0.3, 0.14, m.charcoal, 0.01), x, y0 + L + 0.35, 0);
    at(P.cyl(R * 0.9, 0.25, hss, 24), x, y0 + L + 0.08, 0);
    // thread helix with a tapered start at the bottom
    const pts = [], n = Math.round(L / PITCH * 32);
    for (let i = 0; i <= n; i++) {
      const y = y0 + L * i / n, a = 2 * Math.PI * (y - y0) / PITCH;
      const fromTip = (y - y0) / PITCH, k = Math.min(1, fromTip / taperThreads);
      const r = R * (0.5 + 0.5 * k);
      pts.push(V(x + r * Math.cos(a), y, r * Math.sin(a)));
    }
    grp.add(P.tube(pts, 0.012, hss, { bend: 0.001 }));
    const core = P.cyl(R * 0.55, L, hss, 24); at(core, x, y0 + L / 2, 0);
    note(name, V(x - 0.25, y0 - 0.12, 0.25), 'lo');
  };
  const build = mode => {
    while (grp.children.length) grp.remove(grp.children[0]);
    notes.forEach(l => { l.visible = false; }); notes.length = 0;
    if (mode === 'taps') {
      tap(-0.6, 6, 'taper: 5 to 6 threads');
      tap(0, 3, 'plug: about 3 threads');
      tap(0.6, 1, 'bottoming: 45° chamfer');
      note('used in this order on a blind hole', V(-0.7, 2.0, 0), 'hi');
    } else {
      const R = 0.25, PITCH = 0.16, L = 1.4, Y = 1.0;
      const shaft = P.cyl(R * 0.8, L, m.steel, 32); shaft.rotation.z = Math.PI / 2; at(shaft, 0, Y, 0);
      const pts = [], n = Math.round(L / PITCH * 32);
      for (let i = 0; i <= n; i++) { const x = -L / 2 + L * i / n, a = 2 * Math.PI * (x + L / 2) / PITCH; pts.push(V(x, Y + R * 0.9 * Math.cos(a), R * 0.9 * Math.sin(a))); }
      grp.add(P.tube(pts, 0.035, m.steel, { bend: 0.001 }));
      const wire = (x, side) => { const w = P.cyl(0.035, 0.7, m.bluePaint, 16); w.rotation.x = Math.PI / 2; at(w, x, Y + side * (R + 0.02), 0); };
      wire(-PITCH / 2, 1); wire(PITCH / 2, 1); wire(0, -1);
      at(P.box(0.5, 0.06, 0.4, m.charcoal, 0.01), 0, Y + R + 0.09, 0);
      at(P.box(0.5, 0.06, 0.4, m.charcoal, 0.01), 0, Y - R - 0.09, 0);
      note('two wires on one side', V(0.2, Y + R + 0.35, 0), 'lo');
      note('one wire on the other', V(0.2, Y - R - 0.35, 0), 'lo');
      note('micrometer reads over the wires: 0.388 in for 3/8-16', V(-0.9, Y + 0.85, 0), 'hi');
    }
  };
  let mode = 'taps';
  build(mode);
  return {
    camera: { pos: [0.3, 1.6, 3.4], target: [0, 1.0, 0], fov: 45 },
    modes: [{ id: 'taps', label: 'Taps' }, { id: 'wires', label: 'Three wires' }],
    setMode(id) { mode = id; build(mode); },
    update() {},
    settle() { build(mode); },
    info: {},
  };
}
