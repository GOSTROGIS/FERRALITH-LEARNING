// Low pressure control used as a temperature control on an R-134a walk-in cooler.
// Off cycle: the evaporator warms toward box air, so suction pressure climbs the saturation curve to cut in.
// Running: the coil boils about 10 K below the box, so pressure falls to cut out.
// Saturation pressures are R-134a dew point values from CoolProp, in kPa gauge. Box range and the 10 K value are illustrative.
import * as E from '../eparts.js';

const PT = [[-15, 62.6], [-14, 69.5], [-13, 76.6], [-12, 83.9], [-11, 91.5], [-10, 99.3], [-9, 107.3], [-8, 115.6],
  [-7, 124.2], [-6, 133.0], [-5, 142.0], [-4, 151.4], [-3, 161.0], [-2, 170.8], [-1, 181.0], [0, 191.5],
  [1, 202.2], [2, 213.3], [3, 224.7], [4, 236.3], [5, 248.3], [6, 260.7], [7, 273.3], [8, 286.3],
  [9, 299.6], [10, 313.3]];
const satP = t => {
  const i = Math.max(0, Math.min(PT.length - 2, Math.floor(t + 15)));
  const [t0, p0] = PT[i], [t1, p1] = PT[i + 1];
  return p0 + (p1 - p0) * (t - t0) / (t1 - t0);
};

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const phys = o => new THREE.MeshPhysicalMaterial(o);
  const m = P.mats();

  // ---------------------------------------------------------------- walk-in box with evaporator coil
  const box = P.box(0.5, 0.42, 0.34, phys({ color: 0xdfe6ee, transparent: true, opacity: 0.22, roughness: 0.3 }), 0.01);
  box.position.set(-0.55, 0.3, 0); scene.add(box);
  const coil = new THREE.Group(); coil.position.set(-0.55, 0.43, 0.02); scene.add(coil);
  coil.add(P.box(0.3, 0.08, 0.08, m.steel, 0.006));
  const finMat = new THREE.MeshStandardMaterial({ color: 0x9fb4c8, metalness: 0.6, roughness: 0.35 });
  for (let i = 0; i < 18; i++) { const fin = P.box(0.003, 0.075, 0.085, finMat); fin.position.x = -0.13 + i * 0.0155; coil.add(fin); }
  const frostMat = new THREE.MeshStandardMaterial({ color: 0x7cc4ff, emissive: 0x2a6fb0, emissiveIntensity: 0, transparent: true, opacity: 0.0 });
  const frost = P.box(0.31, 0.085, 0.09, frostMat, 0.006); coil.add(frost);
  ctx.label('Walk-in cooler, box air 1 to 4 °C', V(-0.55, 0.56, 0.05));
  const coilL = ctx.label('', V(-0.55, 0.36, 0.2));

  // ---------------------------------------------------------------- suction line, low pressure control and gauge
  scene.add(P.tube([V(-0.4, 0.43, 0.02), V(-0.22, 0.43, 0.02), V(-0.22, 0.16, 0.02), V(-0.05, 0.16, 0.02)], 0.006, m.copperWarm, { bend: 0.03 }));
  const ctl = new THREE.Group(); ctl.position.set(-0.13, 0.27, 0.03); scene.add(ctl);
  ctl.add(P.box(0.08, 0.11, 0.05, phys({ color: 0x8a8f96, metalness: 0.5, roughness: 0.4 }), 0.008));
  const contact = E.contact(true); contact.position.set(0, -0.02, 0.03); contact.scale.setScalar(0.6); ctl.add(contact);
  ctx.label('LP control', V(-0.13, 0.36, 0.06));
  const gauge = P.gauge({ kind: 'low', r: 0.05 }); gauge.position.set(-0.13, 0.07, 0.03); scene.add(gauge);
  const lampMat = new THREE.MeshStandardMaterial({ color: 0x103010, emissive: 0x2f8f48, emissiveIntensity: 0 });
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.02, 24, 16), lampMat); lamp.position.set(-0.03, 0.27, 0.03); scene.add(lamp);
  const lampL = ctx.label('', V(-0.03, 0.31, 0.06));

  // ---------------------------------------------------------------- saturation chart panel
  const panel = P.box(0.74, 0.52, 0.02, phys({ color: 0x16181c, roughness: 0.6 }), 0.01); panel.position.set(0.44, 0.3, -0.02); scene.add(panel);
  const X0 = 0.12, X1 = 0.76, Y0 = 0.09, Y1 = 0.5;
  const cx = t => X0 + (X1 - X0) * (t + 15) / 25;
  const cy = p => Y0 + (Y1 - Y0) * p / 320;
  const gm = new THREE.LineBasicMaterial({ color: 0x2f3640 });
  for (let p = 0; p <= 320; p += 40) scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(X0, cy(p)), V(X1, cy(p))]), gm));
  const band = new THREE.Mesh(new THREE.PlaneGeometry(cx(4) - cx(1), Y1 - Y0), new THREE.MeshBasicMaterial({ color: 0x5a4a10, transparent: true, opacity: 0.5 }));
  band.position.set((cx(1) + cx(4)) / 2, (Y0 + Y1) / 2, 0.001); scene.add(band);
  const curve = new THREE.Line(new THREE.BufferGeometry().setFromPoints(PT.map(([t, p]) => V(cx(t), cy(p), 0.002))), new THREE.LineBasicMaterial({ color: 0x7cc4ff }));
  scene.add(curve);
  const mk = (p, col) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(X0, cy(p), 0.003), V(X1, cy(p), 0.003)]), new THREE.LineBasicMaterial({ color: col })); scene.add(l); };
  mk(236.3, 0x4ade80); mk(107.3, 0xff6b5a);
  ctx.label('Cut in 236 kPa (4 °C)', V(X0 + 0.12, cy(236.3) + 0.025, 0.02), { cls: 'lo' });
  ctx.label('Cut out 107 kPa (−9 °C)', V(X0 + 0.12, cy(107.3) - 0.025, 0.02), { cls: 'hi' });
  ctx.label('R-134a saturation, kPa gauge against °C', V(0.44, 0.03, 0.02));
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.014, 24, 16), new THREE.MeshStandardMaterial({ color: 0xffbc00, emissive: 0xffbc00, emissiveIntensity: 0.8 }));
  scene.add(dot);
  const dotL = ctx.label('', V(0, 0, 0.03));

  // ---------------------------------------------------------------- state: saturation temperature in the coil
  let mode = 'off', t = -9, on = false;
  const draw = () => {
    const p = satP(t);
    dot.position.set(cx(t), cy(p), 0.01);
    dotL.position.set(cx(t) + 0.03, cy(p) + 0.03, 0.03);
    dotL.setText(t.toFixed(1) + ' °C  ' + Math.round(p) + ' kPa');
    gauge.userData.setValue(p);
    contact.userData.set(on);
    lampMat.emissiveIntensity = on ? 1.4 : 0;
    lampL.setText(on ? 'Compressor running' : 'Compressor off');
    frostMat.opacity = on ? 0.45 : 0.0;
    frostMat.emissiveIntensity = on ? 0.6 : 0;
    coilL.setText(on ? 'Coil boiling about 10 K below the box' : 'Coil warming toward box air');
  };
  const step = dt => {
    if (mode === 'off') { t = Math.min(4, t + 3 * dt); on = t >= 4; }
    else { t = Math.max(-9, t - 3 * dt); on = t > -9; }
  };
  draw();

  return {
    camera: { pos: [0.0, 0.32, 1.45], target: [0.0, 0.3, 0], fov: 40 },
    noFloor: true,
    modes: [{ id: 'off', label: 'Off cycle: pressure rises to cut in' }, { id: 'run', label: 'Running: pressure falls to cut out' }],
    setMode(id) { mode = id; t = id === 'off' ? -9 : 4; on = id !== 'off'; draw(); },
    legend: [[0x7cc4ff, 'Saturation curve'], [0x4ade80, 'Cut in'], [0xff6b5a, 'Cut out']],
    update(dt) { step(dt); draw(); },
    settle() { for (let i = 0; i < 200; i++) step(1 / 60); draw(); },
    info: {},
  };
}
