// A shell and tube water-cooled condenser rejecting 9.18 kW. 1 unit = 1 m.
// Design flow: 0.398 L/s, water warms 5.5 K. Half flow: the same heat in half the water gives an 11 K rise, and the head pressure climbs.
// The compressor heat and water temperatures are illustrative.

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();

  const shell = P.cyl(0.14, 1.2, m.steel, 40); shell.rotation.z = Math.PI / 2; shell.position.set(0, 0.5, 0); scene.add(shell);
  for (const x of [-0.62, 0.62]) { const head = P.cyl(0.16, 0.06, m.charcoal, 40); head.rotation.z = Math.PI / 2; head.position.set(x, 0.5, 0); scene.add(head); }
  const waterIn = P.tube([V(-0.65, 0.42, 0), V(-0.9, 0.42, 0), V(-0.9, 0.1, 0)], 0.025, m.copperWarm, { bend: 0.06 }); scene.add(waterIn);
  const waterOut = P.tube([V(-0.65, 0.58, 0), V(-0.9, 0.58, 0), V(-0.9, 0.95, 0)], 0.025, m.copperWarm, { bend: 0.06 }); scene.add(waterOut);
  scene.add(P.tube([V(0.1, 0.64, 0), V(0.1, 0.95, 0)], 0.02, m.copperWarm));
  scene.add(P.tube([V(0.3, 0.36, 0), V(0.3, 0.1, 0)], 0.015, m.copperWarm));
  ctx.label('Hot gas in, 9.18 kW to reject', V(0.3, 1.02, 0.05));
  ctx.label('Liquid out', V(0.4, 0.05, 0.05));
  const inLab = ctx.label('Water in 29.5°C', V(-1.15, 0.05, 0.05));
  const outLab = ctx.label('', V(-1.15, 1.02, 0.05), { cls: 'hi' });
  const flowLab = ctx.label('', V(0, 0.22, 0.2), { cls: 'lo' });

  const dotMat = new THREE.MeshStandardMaterial({ color: 0x16338c, emissive: 0x16338c, emissiveIntensity: 0.6 });
  const dots = [];
  for (let i = 0; i < 14; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), dotMat); scene.add(d); dots.push(d); }

  let mode = 'design', t = 0;
  const draw = () => {
    const low = mode === 'low';
    outLab.setText(low ? 'Water out about 40.5°C, ΔT 11 K' : 'Water out 35°C, ΔT 5.5 K');
    flowLab.setText(low ? 'Half the flow, 0.2 L/s: the head pressure rises' : 'Design flow 0.398 L/s, about 24 L/min');
  };
  draw();

  return {
    camera: { pos: [-0.1, 0.65, 2.6], target: [-0.1, 0.5, 0], fov: 42 },
    noFloor: true,
    modes: [{ id: 'design', label: 'Design flow' }, { id: 'low', label: 'Half flow' }],
    setMode(id) { mode = id; draw(); },
    update(dt) {
      t += dt * (mode === 'low' ? 0.5 : 1);
      dots.forEach((d, i) => {
        const s = (t * 0.35 + i / dots.length) % 1;
        d.position.set(-0.6 + s * 1.15, 0.5 + 0.08 * Math.sin(s * Math.PI * 2), 0.15);
      });
    },
    settle() {},
    info: {},
  };
}
