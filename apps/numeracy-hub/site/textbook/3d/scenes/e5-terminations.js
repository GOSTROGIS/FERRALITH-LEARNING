// A four position screw terminal strip on a control panel.
// Good mode: every conductor is stripped to the clamp, with no bare copper showing.
// Faults mode: positions 2 to 4 show a conductor stripped too long, stray strands, and two conductors under one clamp.

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const copper = new THREE.MeshStandardMaterial({ color: 0xb87333, metalness: 0.8, roughness: 0.3 });
  const insul = [0x1f3fa8, 0xd2181f, 0xf2f2f2, 0x1d5e2c].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55 }));

  const plate = P.box(0.9, 0.62, 0.02, new THREE.MeshStandardMaterial({ color: 0xc9ccd0, metalness: 0.3, roughness: 0.6 }), 0.01);
  plate.position.set(0, 0.3, -0.05); scene.add(plate);
  const block = P.box(0.6, 0.12, 0.07, m.charcoal, 0.008); block.position.set(0, 0.42, 0); scene.add(block);

  const xs = [-0.225, -0.075, 0.075, 0.225];
  const screws = [];
  xs.forEach((x, i) => {
    const s = P.cyl(0.022, 0.012, m.steel, 24); s.rotation.x = Math.PI / 2; s.position.set(x, 0.445, 0.04); scene.add(s); screws.push(s);
    const slot = P.box(0.034, 0.005, 0.004, m.charcoal); slot.position.set(x, 0.445, 0.047); scene.add(slot);
    const clamp = P.box(0.05, 0.03, 0.02, m.steel, 0.004); clamp.position.set(x, 0.39, 0.03); scene.add(clamp);
    ctx.label(String(i + 1), V(x, 0.51, 0.04));
  });

  // conductor parts, rebuilt for each mode
  const wires = new THREE.Group(); scene.add(wires);
  const labels = xs.map((x, i) => ctx.label('', V(x, 0.06, 0.06), { cls: i === 0 ? 'lo' : 'hi' }));
  const addWire = (x, col, bareLen) => {
    const bare = P.cyl(0.0065, bareLen, copper, 16); bare.position.set(x, 0.4 - bareLen / 2, 0.035); wires.add(bare);
    const ins = P.cyl(0.011, 0.3, insul[col], 20); ins.position.set(x, 0.4 - bareLen - 0.15, 0.035); wires.add(ins);
  };
  const build = mode => {
    wires.clear();
    if (mode === 'good') {
      xs.forEach((x, i) => { addWire(x, i, 0.035); labels[i].setText('Good'); labels[i].visible = true; });
      return;
    }
    addWire(xs[0], 0, 0.035); labels[0].setText('Good');
    addWire(xs[1], 1, 0.1); labels[1].setText('Stripped too long');
    addWire(xs[2], 2, 0.035);
    for (const [dx, dy, rz] of [[0.016, 0.385, -0.9], [0.02, 0.4, -1.2]]) {
      const st = P.cyl(0.0015, 0.04, copper, 8); st.position.set(xs[2] + dx, dy, 0.045); st.rotation.z = rz; wires.add(st);
    }
    labels[2].setText('Stray strands');
    addWire(xs[3] - 0.012, 1, 0.035); addWire(xs[3] + 0.012, 0, 0.035); labels[3].setText('Two under one clamp');
    labels.forEach(l => { l.visible = true; });
  };
  let mode = 'good';
  build(mode);

  return {
    camera: { pos: [0, 0.3, 1.0], target: [0, 0.3, 0], fov: 40 },
    noFloor: true,
    modes: [{ id: 'good', label: 'Good terminations' }, { id: 'faults', label: 'Common faults' }],
    setMode(id) { mode = id; build(id); },
    update() {},
    settle() {},
    info: {},
  };
}
