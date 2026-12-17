// Tightening sequence, Level 1 C9. After the Millwright Level 1 Installation and Removal of Fasteners
// module. An eight bolt pipe flange seen at an angle. Modes: sequence (bolts numbered in a cross order,
// the next bolt to tighten highlighted as the scene steps 1 to 8) and stages (each bolt labelled with the
// three passes, 1/3, 2/3 and full torque, for a 120 ft-lb final). The sequence is illustrative.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const grp = new THREE.Group(); scene.add(grp);
  const notes = [];
  const note = (t, p, cls) => { const l = ctx.label(t, p, { cls }); notes.push(l); return l; };
  const Y = 1.0, RB = 0.55;
  const flange = P.cyl(0.8, 0.12, m.steel, 64); flange.rotation.x = Math.PI / 2; flange.position.set(0, Y, 0); grp.add(flange);
  const pipe = P.cyl(0.32, 1.0, m.charcoal, 48); pipe.rotation.x = Math.PI / 2; pipe.position.set(0, Y, -0.55); grp.add(pipe);
  const order = { 0: 1, 4: 2, 2: 3, 6: 4, 1: 5, 5: 6, 3: 7, 7: 8 };
  const nuts = [];
  for (let pos = 0; pos < 8; pos++) {
    const a = Math.PI / 2 - pos * Math.PI / 4;
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.07, 6), m.charcoal.clone());
    nut.rotation.x = Math.PI / 2; nut.position.set(RB * Math.cos(a), Y + RB * Math.sin(a), 0.095); grp.add(nut);
    nuts.push({ nut, a, n: order[pos] });
  }
  let mode = 'sequence', t = 0, step = -1;
  const show = () => {
    notes.forEach(l => { l.visible = false; }); notes.length = 0;
    nuts.forEach(({ nut, a, n }) => {
      const p = V(1.05 * RB * Math.cos(a) * 1.25, Y + 1.25 * RB * Math.sin(a), 0.15);
      if (mode === 'sequence') {
        nut.material.color.set(n - 1 === step ? 0xd2181f : (n - 1 < step ? 0x16338c : 0x303034));
        note(String(n), p, n - 1 === step ? 'hi' : 'lo');
      } else {
        nut.material.color.set(0x303034);
        if (n === 1) note('every bolt: 40, then 80, then 120 ft-lb', V(-1.0, Y + 1.05, 0), 'hi');
        note(String(n), p, 'lo');
      }
    });
    note(mode === 'sequence' ? 'cross pattern: each bolt is followed by the one opposite' : 'three passes, each through the whole pattern', V(-1.1, Y - 1.05, 0), 'lo');
  };
  show();
  return {
    camera: { pos: [0.9, 1.6, 2.7], target: [0, 1.0, 0], fov: 45 },
    modes: [{ id: 'sequence', label: 'Sequence' }, { id: 'stages', label: 'Stages' }],
    setMode(id) { mode = id; step = -1; t = 0; show(); },
    update(dt) {
      if (mode !== 'sequence') return;
      t += dt || 0.016;
      const s = Math.floor(t / 0.8) % 9 - 1;
      if (s !== step) { step = s; show(); }
    },
    settle() { step = 3; show(); },
    info: {},
  };
}
