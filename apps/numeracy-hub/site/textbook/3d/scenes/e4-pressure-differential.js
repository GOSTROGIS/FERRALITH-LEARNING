// Low pressure control cycling a compressor on suction pressure, with live cut in, cut out and differential.
// While the compressor runs, suction pressure falls. At cut out the contacts open and the compressor stops.
// With the compressor off, pressure rises. At cut in the contacts close and it starts again.
// The settings are example values chosen with the sliders. Pressures are gauge pressures in kPa.
import * as E from '../eparts.js';

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const phys = o => new THREE.MeshPhysicalMaterial(o);
  const m = P.mats();

  // ---------------------------------------------------------------- the control: case, bellows, range and differential screws
  const ctl = new THREE.Group(); ctl.position.set(-0.6, 0.38, 0); scene.add(ctl);
  ctl.add(P.box(0.16, 0.22, 0.09, phys({ color: 0x8a8f96, metalness: 0.5, roughness: 0.4 }), 0.01));
  const face = P.box(0.13, 0.18, 0.01, m.charcoal, 0.006); face.position.z = 0.047; ctl.add(face);
  for (const [x, txt] of [[-0.035, 'RANGE'], [0.035, 'DIFF']]) {
    const sc = P.cyl(0.012, 0.03, m.brass, 20); sc.rotation.x = Math.PI / 2; sc.position.set(x, 0.05, 0.06); ctl.add(sc);
    const np = P.nameplate([txt], 0.05, 0.016); np.position.set(x, 0.015, 0.053); ctl.add(np);
  }
  const contact = E.contact(true); contact.position.set(0, -0.05, 0.052); ctl.add(contact);
  const bel = P.cyl(0.025, 0.04, m.chrome, 28); bel.position.set(0, -0.13, 0); ctl.add(bel);
  scene.add(P.tube([V(-0.6, 0.23), V(-0.6, 0.12), V(-0.3, 0.12), V(-0.3, 0.22)], 0.003, m.copperWarm, { bend: 0.03 }));
  ctx.label('Low pressure control', V(-0.6, 0.56, 0.05));

  // ---------------------------------------------------------------- suction gauge and compressor
  const gauge = P.gauge({ kind: 'low', r: 0.07 }); gauge.position.set(-0.3, 0.32, 0.02); scene.add(gauge);
  const lampMat = new THREE.MeshStandardMaterial({ color: 0x103010, emissive: 0x2f8f48, emissiveIntensity: 0 });
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.025, 24, 16), lampMat); lamp.position.set(-0.45, 0.62, 0.02); scene.add(lamp);
  const lampL = ctx.label('', V(-0.45, 0.68, 0.04));

  // ---------------------------------------------------------------- chart panel: pressure over time
  const panel = P.box(0.82, 0.5, 0.02, phys({ color: 0x16181c, roughness: 0.6 }), 0.01); panel.position.set(0.3, 0.38, -0.02); scene.add(panel);
  const X0 = -0.08, X1 = 0.68, Y0 = 0.17, Y1 = 0.6, PMAX = 300;
  const py = p => Y0 + (Y1 - Y0) * p / PMAX;
  const gm = new THREE.LineBasicMaterial({ color: 0x2f3640 });
  for (let p = 0; p <= PMAX; p += 50) scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(X0, py(p)), V(X1, py(p))]), gm));
  const cutIn = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(X0, 0), V(X1, 0)]), new THREE.LineBasicMaterial({ color: 0x4ade80 }));
  const cutOut = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(X0, 0), V(X1, 0)]), new THREE.LineBasicMaterial({ color: 0xff6b5a }));
  cutIn.position.z = cutOut.position.z = 0.002; scene.add(cutIn, cutOut);
  const NP = 260;
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NP * 3), 3));
  const trace = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0x7cc4ff })); trace.position.z = 0.003; scene.add(trace);
  const lIn = ctx.label('', V(X1 + 0.02, 0, 0.02), { cls: 'lo' });
  const lOut = ctx.label('', V(X1 + 0.02, 0, 0.02), { cls: 'hi' });
  const lDiff = ctx.label('', V(0.3, 0.68, 0.02));
  ctx.label('Suction pressure, kPa gauge', V(0.3, 0.12, 0.02));

  let cin = 180, diff = 100, p = 150, on = true, hist = [], tick = 0;
  const apply = () => {
    const cout = cin - diff;
    cutIn.position.y = py(cin); cutOut.position.y = py(cout);
    lIn.position.y = py(cin); lOut.position.y = py(cout);
    lIn.setText('Cut in ' + cin + ' kPa'); lOut.setText('Cut out ' + cout + ' kPa');
    lDiff.setText('Differential = ' + cin + ' − ' + cout + ' = ' + diff + ' kPa');
  };
  apply();
  const step = dt => {
    const cout = cin - diff;
    p += (on ? -60 : 45) * dt;                       // example rates: falls while running, rises while off
    if (on && p <= cout) { p = cout; on = false; }
    if (!on && p >= cin) { p = cin; on = true; }
    if (++tick % 4 === 0) { hist.push(p); if (hist.length > NP) hist.shift(); }
  };

  return {
    camera: { pos: [0.02, 0.42, 1.45], target: [0.02, 0.38, 0], fov: 40 },
    noFloor: true,
    sliders: [{ id: 'cin', label: 'Cut in', min: 120, max: 280, step: 10, value: 180, unit: ' kPa' }, { id: 'diff', label: 'Differential', min: 30, max: 110, step: 10, value: 100, unit: ' kPa' }],
    setSlider(id, v) { if (id === 'cin') cin = v; else diff = v; apply(); },
    legend: [[0x7cc4ff, 'Suction pressure'], [0x4ade80, 'Cut in'], [0xff6b5a, 'Cut out']],
    update(dt) {
      step(dt);
      const a = geo.attributes.position.array;
      for (let i = 0; i < NP; i++) { const v = hist[Math.max(0, hist.length - NP + i)] ?? p; a[i * 3] = X0 + (X1 - X0) * i / (NP - 1); a[i * 3 + 1] = py(v); a[i * 3 + 2] = 0; }
      geo.attributes.position.needsUpdate = true;
      gauge.userData.setValue(p);
      contact.userData.set(on);
      lampMat.emissiveIntensity = on ? 1.4 : 0;
      lampL.setText(on ? 'Compressor running' : 'Compressor off');
    },
    settle() { for (let i = 0; i < 1400; i++) step(1 / 60); },
    info: {},
  };
}
