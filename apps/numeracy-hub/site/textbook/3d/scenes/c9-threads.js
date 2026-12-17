// Threads and bolt grades, Level 1 C9. After the Millwright Level 1 Threaded Fasteners and Locking
// Devices module. A 3/8-16 UNC bolt drawn 24 times full size.
// Modes: thread (the bolt with a helical thread and a half nut cut away to show the threads meeting,
// with the major, pitch and minor diameters marked) and grade (grade 5 and grade 8 hex heads, with three
// and six radial lines: grade = lines + 2).
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const grp = new THREE.Group(); scene.add(grp);
  const S = 24 * 0.0254;                    // 1 in drawn as 24 in
  const RMAJ = 0.1875 * S, PITCH = S / 16, DEP = 0.6134 * PITCH, RMIN = RMAJ - DEP;
  const notes = [];
  const note = (t, p, cls) => { const l = ctx.label(t, p, { cls }); notes.push(l); return l; };
  const at = (o, x, y, z) => { o.position.set(x, y, z); grp.add(o); return o; };
  const hexHead = (x, lines, label) => {
    const g = new THREE.Group(); g.position.set(x, 1.15, 0); grp.add(g);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 6), m.steel); g.add(head);
    const sh = P.cyl(0.19, 0.9, m.steel, 32); sh.position.y = -0.55; g.add(sh);
    for (let i = 0; i < lines; i++) {
      const a = i * 2 * Math.PI / lines, b = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.012, 0.16), m.charcoal);
      b.position.set(0.14 * Math.sin(a), 0.106, 0.14 * Math.cos(a)); b.rotation.y = a; g.add(b);
    }
    note(label, V(x - 0.3, 1.6, 0), 'hi');
  };
  const build = mode => {
    while (grp.children.length) grp.remove(grp.children[0]);
    notes.forEach(l => { l.visible = false; }); notes.length = 0;
    if (mode === 'thread') {
      const L = 1.3, Y = 1.0;
      const core = P.cyl(RMIN, L, m.steel, 48); core.rotation.z = Math.PI / 2; at(core, 0, Y, 0);
      const pts = [], n = Math.round(L / PITCH * 40);
      for (let i = 0; i <= n; i++) { const x = -L / 2 + L * i / n, a = 2 * Math.PI * (x + L / 2) / PITCH; pts.push(V(x, Y + (RMIN + DEP * 0.45) * Math.cos(a), (RMIN + DEP * 0.45) * Math.sin(a))); }
      grp.add(P.tube(pts, DEP * 0.55, m.steel, { bend: 0.001 }));
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.15 * S * 3.2, 0.15 * S * 3.2, 0.26, 6), m.steel); head.rotation.z = Math.PI / 2; at(head, -L / 2 - 0.13, Y, 0);
      // half nut cut away
      const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.3, 6, 1, false, Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: 0xbf8d00, metalness: 0.6, roughness: 0.35, side: THREE.DoubleSide }));
      nut.rotation.z = Math.PI / 2; at(nut, 0.45, Y, 0);
      note('major diameter 0.375 in', V(0.1, Y + RMAJ + 0.18, 0), 'lo');
      note('pitch 1/16 = 0.0625 in', V(-0.5, Y + RMAJ + 0.4, 0), 'hi');
      note('minor diameter 0.298 in', V(-0.3, Y - RMAJ - 0.2, 0.1), 'lo');
      note('nut cut away: threads meet on the flanks', V(0.6, Y - 0.35, 0.3), 'lo');
    } else {
      hexHead(-0.55, 3, 'grade 5: 3 lines');
      hexHead(0.55, 6, 'grade 8: 6 lines');
      note('grade = number of lines + 2', V(-0.6, 0.45, 0.4), 'lo');
    }
  };
  let mode = 'thread';
  build(mode);
  return {
    camera: { pos: [0.4, 1.7, 2.4], target: [0, 1.0, 0], fov: 45 },
    modes: [{ id: 'thread', label: 'Thread' }, { id: 'grade', label: 'Grade' }],
    setMode(id) { mode = id; build(mode); },
    update() {},
    settle() { build(mode); },
    info: {},
  };
}
