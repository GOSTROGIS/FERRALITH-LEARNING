// A 40 VA Class 2 transformer feeding the 24 V coils of a heat pump control. A bar shows the connected VA against the rating.
// Normal mode: 22 VA connected, well inside the rating. Overloaded mode: a 25 VA accessory added, 47 VA on a 40 VA transformer.
// All VA figures are illustrative. Read the nameplates on the job.

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const phys = o => new THREE.MeshPhysicalMaterial(o);

  const panel = P.box(1.3, 0.7, 0.02, phys({ color: 0xdedbd2, roughness: 0.62 }), 0.006);
  panel.position.set(0.05, 0.3, -0.01); scene.add(panel);

  // transformer: laminated core with two windings
  const core = P.box(0.16, 0.14, 0.1, m.charcoal, 0.006); core.position.set(-0.45, 0.42, 0.05); scene.add(core);
  const heatMat = new THREE.MeshStandardMaterial({ color: 0xb87333, metalness: 0.5, roughness: 0.4, emissive: 0xff3a10, emissiveIntensity: 0 });
  for (const sx of [-1, 1]) {
    const w = P.cyl(0.035, 0.11, heatMat, 32); w.rotation.x = Math.PI / 2; w.position.set(-0.45 + sx * 0.045, 0.42, 0.06); scene.add(w);
  }
  ctx.label('Class 2 transformer, 120 V to 24 V, 40 VA', V(-0.45, 0.55, 0.1));

  // coils on the right, each a small block with a lamp style indicator
  const loads = [
    { name: 'Contactor coil 7 VA', y: 0.55 },
    { name: 'Fan relay coil 4 VA', y: 0.43 },
    { name: 'Reversing valve 9 VA', y: 0.31 },
    { name: 'Thermostat 2 VA', y: 0.19 },
  ];
  const extra = { name: 'Added accessory 25 VA', y: 0.07 };
  const coilMat = () => new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.5, emissive: 0xffb400, emissiveIntensity: 0 });
  const blocks = [];
  for (const L of [...loads, extra]) {
    const mat = coilMat();
    const b = P.box(0.12, 0.08, 0.06, mat, 0.008); b.position.set(0.25, L.y, 0.04); scene.add(b);
    const wireR = P.tube([V(-0.37, 0.42, 0.06), V(0.0, 0.42, 0.06), V(0.0, L.y, 0.06), V(0.19, L.y, 0.06)], 0.004, m.copperWarm, { bend: 0.02 });
    scene.add(wireR);
    const lab = ctx.label(L.name, V(0.45, L.y, 0.08));
    blocks.push({ b, mat, wireR, lab, L });
  }

  // VA bar along the bottom
  const barBg = P.box(0.8, 0.05, 0.02, phys({ color: 0xffffff, roughness: 0.5 }), 0.004); barBg.position.set(-0.1, -0.08, 0.03); scene.add(barBg);
  const fillMat = new THREE.MeshStandardMaterial({ color: 0xffbc00, roughness: 0.4 });
  const fill = P.box(0.8, 0.05, 0.024, fillMat, 0.004); scene.add(fill);
  const mark = P.box(0.006, 0.09, 0.03, new THREE.MeshStandardMaterial({ color: 0x16338c }), 0.001); mark.position.set(-0.1 + 0.4 * (40 / 50) * 2 - 0.4, -0.08, 0.04); scene.add(mark);
  ctx.label('40 VA rating', V(mark.position.x, -0.15, 0.05));
  const readout = ctx.label('', V(-0.1, 0.0, 0.06), { cls: 'lo' });
  const note = ctx.label('', V(-0.1, -0.24, 0.06), { cls: 'hi' });

  let mode = 'normal', t = 0, total = 22;
  const draw = () => {
    const over = mode === 'over';
    total = over ? 47 : 22;
    blocks.forEach(o => {
      const on = o.L !== extra || over;
      o.b.visible = o.wireR.visible = o.lab.visible = on;
      o.mat.emissiveIntensity = on ? 0.35 : 0;
    });
    const w = 0.8 * Math.min(total, 50) / 50;
    fill.scale.set(w / 0.8, 1, 1); fill.position.set(-0.5 + w / 2, -0.08, 0.035);
    fillMat.color.setHex(over ? 0xd2181f : 0xffbc00);
    heatMat.emissiveIntensity = over ? 0.6 : 0;
    readout.setText(`Connected load ${total} VA, about ${(total / 24).toFixed(2)} A at 24 V`);
    note.setText(over ? 'Over the 40 VA rating: the transformer runs hot and the coil voltage sags, so contactors can chatter' : 'Inside the rating: 40 ÷ 24 = 1.67 A available');
  };
  draw();

  return {
    camera: { pos: [0.05, 0.25, 1.55], target: [0.05, 0.2, 0], fov: 40 },
    noFloor: true,
    modes: [{ id: 'normal', label: 'Normal load' }, { id: 'over', label: 'Overloaded' }],
    setMode(id) { mode = id; draw(); },
    update(dt) {
      t += dt;
      if (mode === 'over') blocks[0].b.position.z = 0.04 + Math.sin(t * 60) * 0.002;
      else blocks[0].b.position.z = 0.04;
    },
    settle() {},
    info: {},
  };
}
