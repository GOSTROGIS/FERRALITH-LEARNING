// Fleet angle, Level 1 B7. After the Millwright Level 1 Rigging Procedures module.
// An air tugger strapped to a column, its rope running to a snatch block on the floor. Worked example 9 values
// (illustrative): drum 24 in between flanges, sheave 40 ft away on the centreline, fleet angle 1.43 degrees.
// The scene shortens the distance to 4 m and keeps the true angle readout in the labels.
// Modes: centre (sheave on the drum centreline, equal angles) and offset (sheave 6 in to one side,
// so the angles become tan^-1(18/480) = 2.15 and tan^-1(6/480) = 0.72 degrees).
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const at = (o, x, y, z, parent) => { o.position.set(x, y, z); parent.add(o); return o; };
  const grp = new THREE.Group(); scene.add(grp);
  const DW = 0.61, DR = 0.16, DY = 0.75, DIST = 4.0;     // drum width (24 in), radius, axis height, sheave distance (shortened)
  // column and tugger
  at(P.box(0.3, 3.0, 0.3, m.charcoal, 0.01), -0.55, 1.5, 0, grp);
  at(P.box(0.5, 0.12, 0.9, m.redPaint, 0.01), -0.15, DY - 0.32, 0, grp);
  const drum = P.cyl(DR, DW, m.steel, 40); drum.rotation.x = Math.PI / 2; at(drum, 0, DY, 0, grp);
  [-1, 1].forEach(s => { const fl = P.cyl(DR + 0.08, 0.03, m.redPaint, 40); fl.rotation.x = Math.PI / 2; at(fl, 0, DY, s * (DW / 2 + 0.015), grp); });
  at(P.box(0.32, 0.3, 0.34, m.redPaint, 0.03), -0.28, DY, 0, grp);    // air motor
  [0.6, 1.6].forEach(y => at(P.box(0.36, 0.06, 0.36, m.yellowPaint, 0.005), -0.55, y, 0, grp));   // straps
  // wound rope on the drum
  for (let i = 0; i < 14; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(DR + 0.012, 0.012, 8, 40), m.steel); t.position.set(0, DY, -DW / 2 + 0.03 + i * 0.042); grp.add(t); }
  // snatch block
  const sb = new THREE.Group(); grp.add(sb);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 12, 32), m.bluePaint); wheel.rotation.x = Math.PI / 2; sb.add(wheel);
  at(P.box(0.06, 0.06, 0.06, m.steel, 0.005), 0, 0, 0, sb);
  const ropeG = new THREE.Group(); grp.add(ropeG);
  const notes = [];
  const note = (t, p, cls) => { const l = ctx.label(t, p, { cls }); notes.push(l); return l; };
  const deg = (o, d) => (Math.atan(o / d) * 180 / Math.PI).toFixed(2);

  let mode = 'centre';
  const pose = () => {
    while (ropeG.children.length) ropeG.remove(ropeG.children[0]);
    notes.forEach(l => { l.visible = false; }); notes.length = 0;
    const off = mode === 'centre' ? 0 : 0.152;         // 6 in in the real layout
    const sx = DIST, sy = DY + DR, sz = off;
    sb.position.set(sx + 0.16, sy, sz);
    // rope from top of drum near the left flange to the sheave, and the ghost line to the right flange
    ropeG.add(P.tube([V(0, DY + DR + 0.012, -DW / 2 + 0.02), V(sx, sy, sz)], 0.013, m.steel, { bend: 0.002 }));
    const ghost = new THREE.MeshBasicMaterial({ color: 0xd2181f, transparent: true, opacity: 0.55 });
    ropeG.add(P.tube([V(0, DY + DR + 0.012, DW / 2 - 0.02), V(sx, sy, sz)], 0.006, ghost));
    ropeG.add(P.tube([V(0, DY + DR + 0.012, 0), V(sx, sy, 0)], 0.004, new THREE.MeshBasicMaterial({ color: 0x625d58 })));
    const a1 = deg(12 + (mode === 'centre' ? 0 : 6), 480), a2 = deg(12 - (mode === 'centre' ? 0 : 6), 480);
    note(`left fleet angle ${a1}°`, V(1.6, DY + DR + 0.35, -0.25), 'hi');
    note(`right fleet angle ${a2}°`, V(1.6, DY + DR - 0.35, 0.35), 'hi');
    note(mode === 'centre' ? 'sheave on the drum centreline' : 'sheave 6 in off centre', V(sx - 0.6, sy + 0.55, sz), 'lo');
    note('24 in drum, 40 ft to the sheave (distance shortened here)', V(0.2, 2.6, 0), 'lo');
    note('tugger strapped to a column', V(-0.4, 0.15, 0.6), 'lo');
  };
  pose();
  return {
    camera: { pos: [1.9, 3.6, 6.6], target: [1.8, 1.0, 0], fov: 45 },
    modes: [{ id: 'centre', label: 'Centred' }, { id: 'offset', label: 'Off centre' }],
    setMode(id) { mode = id; pose(); },
    update() {},
    settle() { pose(); },
    info: {},
  };
}
