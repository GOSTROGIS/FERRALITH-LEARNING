// Contactor pole carrying a 20 A heater load on 240 V, with a voltmeter across the closed contact.
// Good mode: clean contact, about 0 V across it. Pitted mode: 6 V across it, so the contact turns 120 W into heat.
// The load current and readings are illustrative values.

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const phys = o => new THREE.MeshPhysicalMaterial(o);

  const body = P.box(0.3, 0.36, 0.14, phys({ color: 0x3a3d42, roughness: 0.5, clearcoat: 0.3 }), 0.015);
  body.position.set(-0.2, 0.3, 0); scene.add(body);
  ctx.label('Contactor, coil energized', V(-0.2, 0.52, 0.08));
  // fixed and moving contact pads of one pole, seen through a cutaway window
  const win = P.box(0.2, 0.12, 0.01, phys({ color: 0x111316, roughness: 0.7 }), 0.006); win.position.set(-0.2, 0.3, 0.071); scene.add(win);
  const heatMat = new THREE.MeshStandardMaterial({ color: 0xd8dadf, metalness: 0.6, roughness: 0.4, emissive: 0xff4a10, emissiveIntensity: 0 });
  const barL = P.box(0.07, 0.025, 0.012, m.copperWarm, 0.003); barL.position.set(-0.255, 0.3, 0.08); scene.add(barL);
  const barR = P.box(0.07, 0.025, 0.012, m.copperWarm, 0.003); barR.position.set(-0.145, 0.3, 0.08); scene.add(barR);
  const padL = P.box(0.02, 0.03, 0.016, heatMat, 0.003); padL.position.set(-0.21, 0.3, 0.082); scene.add(padL);
  const padR = P.box(0.02, 0.03, 0.016, heatMat, 0.003); padR.position.set(-0.19, 0.3, 0.082); scene.add(padR);
  const glow = new THREE.PointLight(0xff6a20, 0, 0.4); glow.position.set(-0.2, 0.3, 0.12); scene.add(glow);
  const conLabel = ctx.label('', V(-0.2, 0.2, 0.1), { cls: 'lo' });

  // line and load wiring
  scene.add(P.tube([V(-0.6, 0.3, 0.08), V(-0.29, 0.3, 0.08)], 0.006, m.charcoal));
  scene.add(P.tube([V(-0.11, 0.3, 0.08), V(0.15, 0.3, 0.08)], 0.006, m.charcoal));
  ctx.label('L1', V(-0.6, 0.34, 0.08));
  const heater = P.box(0.3, 0.1, 0.06, phys({ color: 0x8a8f96, metalness: 0.5, roughness: 0.4 }), 0.01); heater.position.set(0.32, 0.3, 0.05); scene.add(heater);
  ctx.label('Heater load, 20 A', V(0.32, 0.38, 0.08));

  // voltmeter
  const meter = P.box(0.12, 0.2, 0.035, phys({ color: 0xf0b400, roughness: 0.45, clearcoat: 0.4 }), 0.012); meter.position.set(-0.2, 0.0, 0.1); scene.add(meter);
  const lcdL = ctx.label('', V(-0.2, 0.05, 0.14));
  const leadMat = new THREE.MeshStandardMaterial({ color: 0xd2181f, roughness: 0.5 });
  const leadMatB = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.5 });
  scene.add(P.tube([V(-0.23, 0.09, 0.12), V(-0.26, 0.2, 0.12), V(-0.255, 0.3, 0.09)], 0.003, leadMatB, { bend: 0.03 }));
  scene.add(P.tube([V(-0.17, 0.09, 0.12), V(-0.14, 0.2, 0.12), V(-0.145, 0.3, 0.09)], 0.003, leadMat, { bend: 0.03 }));
  const ohm = ctx.label('', V(0.32, 0.18, 0.1), { cls: 'hi' });

  let mode = 'good';
  const draw = () => {
    const bad = mode === 'pitted';
    heatMat.emissiveIntensity = bad ? 1.2 : 0;
    heatMat.color.setHex(bad ? 0x6a5a50 : 0xd8dadf);
    glow.intensity = bad ? 0.8 : 0;
    lcdL.setText(bad ? '6.0 V AC' : '0.0 V AC');
    conLabel.setText(bad ? 'Pitted contact: 6 V × 20 A = 120 W of heat' : 'Clean contact: almost no voltage drop');
    ohm.setText(bad ? 'Load gets 240 − 6 = 234 V' : 'Load gets the full 240 V');
  };
  draw();

  return {
    camera: { pos: [0, 0.27, 1.25], target: [0, 0.25, 0], fov: 40 },
    noFloor: true,
    modes: [{ id: 'good', label: 'Clean contact' }, { id: 'pitted', label: 'Pitted contact' }],
    setMode(id) { mode = id; draw(); },
    update() {},
    settle() {},
    info: {},
  };
}
