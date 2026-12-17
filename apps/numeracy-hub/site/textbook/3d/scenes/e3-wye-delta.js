// Three stator windings connected in wye or in delta on a 480 V three phase supply.
// Locked rotor example from Herman, Industrial Motor Control, chapter 39, with 0.5 ohm per winding.

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const copper = new THREE.MeshStandardMaterial({ color: 0xb4622c, metalness: 0.85, roughness: 0.35 });
  const lead = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.5 });
  const tie = new THREE.MeshStandardMaterial({ color: 0xd2181f, roughness: 0.45 });

  const coils = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group();
    const core = P.cyl(0.018, 0.2, m.steel, 16); g.add(core);
    for (let k = 0; k < 12; k++) {
      const turn = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 8, 24), copper);
      turn.rotation.x = Math.PI / 2; turn.position.y = -0.085 + k * 0.0155; g.add(turn);
    }
    scene.add(g); coils.push(g);
  }
  const wires = new THREE.Group(); scene.add(wires);
  const lineL = ['L1', 'L2', 'L3'].map(t => ctx.label(t, V(0, 0, 0)));
  const vLab = ctx.label('', V(0.55, 0.42, 0.02), { cls: 'lo' });
  const iLab = ctx.label('', V(0.55, 0.32, 0.02), { cls: 'hi' });
  const nLab = ctx.label('', V(0, 0, 0.04));

  const place = (g, a, b) => {
    const mid = a.clone().add(b).multiplyScalar(0.5);
    g.position.copy(mid);
    const dir = b.clone().sub(a).normalize();
    g.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
    g.scale.set(1, a.distanceTo(b) / 0.2, 1);
  };
  const build = mode => {
    wires.clear();
    if (mode === 'wye') {
      const c = V(0, 0.3, 0);
      const tips = [V(0, 0.62, 0), V(-0.28, 0.14, 0), V(0.28, 0.14, 0)];
      tips.forEach((t, i) => {
        const a = c.clone().lerp(t, 0.18), b = c.clone().lerp(t, 0.82);
        place(coils[i], a, b);
        wires.add(P.tube([c, a], 0.004, tie));
        wires.add(P.tube([b, t], 0.004, lead));
        lineL[i].position.copy(t.clone().add(V(0, i === 0 ? 0.05 : -0.05, 0.02)));
      });
      const star = new THREE.Mesh(new THREE.SphereGeometry(0.014, 16, 12), tie); star.position.copy(c); wires.add(star);
      nLab.position.copy(c.clone().add(V(0.1, 0.02, 0.02))); nLab.setText('Star point T4 T5 T6'); nLab.visible = true;
      vLab.setText('Each winding gets 480 ÷ 1.732 = 277 V');
      iLab.setText('Line current = winding current = 277 ÷ 0.5 = 554 A');
    } else {
      const P3 = [V(0, 0.62, 0), V(-0.3, 0.1, 0), V(0.3, 0.1, 0)];
      for (let i = 0; i < 3; i++) {
        const a = P3[i], b = P3[(i + 1) % 3];
        place(coils[i], a.clone().lerp(b, 0.22), a.clone().lerp(b, 0.78));
        wires.add(P.tube([a, a.clone().lerp(b, 0.22)], 0.004, lead));
        wires.add(P.tube([a.clone().lerp(b, 0.78), b], 0.004, lead));
        lineL[i].position.copy(P3[i].clone().add(V(0, i === 0 ? 0.05 : -0.05, 0.02)));
      }
      nLab.setText(''); nLab.visible = false;
      vLab.setText('Each winding gets the full 480 V');
      iLab.setText('Winding 960 A, line 960 × 1.732 = 1663 A');
    }
  };
  let mode = 'wye';
  build(mode);

  return {
    camera: { pos: [0.18, 0.36, 1.35], target: [0.18, 0.36, 0], fov: 40 },
    noFloor: true,
    modes: [{ id: 'wye', label: 'Wye (start)' }, { id: 'delta', label: 'Delta (run)' }],
    setMode(id) { mode = id; build(id); },
    update() {},
    settle() {},
    info: {},
  };
}
