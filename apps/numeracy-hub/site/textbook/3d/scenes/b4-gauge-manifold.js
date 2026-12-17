// A two valve gauge manifold with a see-through body, so the passages show. Each gauge always reads its own side, through
// the chamber above its hose port, whether its valve is open or not. A valve only opens its side to the centre channel and
// the yellow utility hose. Closed: the compound gauge reads 99 kPa and the high gauge 915 kPa, the R-134a cycle from C6.
// Charging: the low side valve is open and refrigerant goes from the yellow hose into the low side. Evacuating: both
// valves are open to a vacuum pump on the yellow hose, the compound gauge falls into vacuum and the high gauge sits on 0,
// because it cannot read a vacuum.
import * as L from '../lab.js';

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const Y = 0.34;
  const stand = P.box(0.5, 0.03, 0.3, m.charcoal, 0.006); stand.position.y = 0.015; scene.add(stand);
  const hook = P.tube([[0, Y + 0.035, -0.01], [0, Y + 0.2, -0.01], [0.03, Y + 0.23, -0.01]], 0.003, m.steel, { bend: 0.02 }); scene.add(hook);

  // body: clear, so the passages inside can be seen
  const body = P.box(0.25, 0.064, 0.05, new THREE.MeshPhysicalMaterial({ color: 0xd4d8dc, metalness: 0.2, roughness: 0.15, transmission: 0.6, thickness: 0.02, transparent: true, opacity: 0.45, depthWrite: false }), 0.008);
  body.position.set(0, Y, 0); scene.add(body);
  const bore = new THREE.MeshStandardMaterial({ color: 0x8a8f96, metalness: 0.7, roughness: 0.35, transparent: true, opacity: 0.55 });
  const chan = (a, b, r = 0.006) => { const d = b.clone().sub(a), c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 16), bore); c.position.copy(a).add(b).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); scene.add(c); };
  const XL = -0.065, XR = 0.065, XS = 0.098;                  // chambers under each gauge, valve seats either side of the centre
  chan(V(XL, Y - 0.032, 0), V(XL, Y + 0.032, 0)); chan(V(XR, Y - 0.032, 0), V(XR, Y + 0.032, 0)); chan(V(0, Y - 0.032, 0), V(0, Y, 0));
  chan(V(-XS + 0.02, Y, 0), V(XS - 0.02, Y, 0), 0.0045);
  chan(V(XL, Y + 0.005, 0), V(-XS, Y + 0.005, 0), 0.0045); chan(V(XR, Y + 0.005, 0), V(XS, Y + 0.005, 0), 0.0045);

  // gauges on top
  const low = P.gauge({ kind: 'low', r: 0.055 }), high = P.gauge({ kind: 'high', r: 0.055 });
  low.position.set(XL - 0.012, Y + 0.1, 0.005); high.position.set(XR + 0.012, Y + 0.1, 0.005); scene.add(low, high);
  [XL, XR].forEach(x => { const s = P.cyl(0.006, 0.05, m.brass, 16); s.position.set(x, Y + 0.05, 0); scene.add(s); });

  // valves: knob, stem and needle. The needle sits in the seat between its chamber and the centre channel.
  const valve = (side, mat) => {
    const g = new THREE.Group(); g.position.set(side * 0.125, Y + 0.005, 0); scene.add(g);
    const knob = new THREE.Group(); g.add(knob);
    const k = P.lathe([[0, 0], [0.026, 0], [0.028, 0.006], [0.028, 0.03], [0.022, 0.036], [0, 0.036]], mat, 40); k.rotation.z = side * -Math.PI / 2; k.position.x = side * 0.012; knob.add(k);
    for (let i = 0; i < 12; i++) { const rib = P.box(0.03, 0.004, 0.003, mat, 0.001); const a = i / 12 * Math.PI * 2; rib.position.set(side * 0.03, Math.cos(a) * 0.028, Math.sin(a) * 0.028); rib.rotation.x = a; knob.add(rib); }
    const stem = new THREE.Group(); g.add(stem);
    const rod = P.cyl(0.003, 0.05, m.chrome, 12); rod.rotation.z = Math.PI / 2; rod.position.x = side * -0.012; stem.add(rod);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.012, 16), m.chrome); tip.rotation.z = side * Math.PI / 2; tip.position.x = side * -0.04; stem.add(tip);
    return { knob, stem };
  };
  const vL = valve(-1, m.bluePaint), vR = valve(1, m.redPaint);

  // ports and hoses
  const hose = (pts, color) => { const c = new THREE.CatmullRomCurve3(pts); const mesh = new THREE.Mesh(new THREE.TubeGeometry(c, 90, 0.0075, 14, false), new THREE.MeshPhysicalMaterial({ color, roughness: 0.45, clearcoat: 0.4 })); scene.add(mesh); return c; };
  [XL, 0, XR].forEach(x => { const p = P.cyl(0.008, 0.03, m.brass, 16); p.position.set(x, Y - 0.045, 0); scene.add(p); const n = P.hexNut(0.011, 0.014, m.brass); n.position.set(x, Y - 0.066, 0); scene.add(n); });
  hose([V(XL, Y - 0.07, 0), V(XL - 0.02, Y - 0.17, 0.04), V(-0.18, 0.08, 0.08), V(-0.24, 0.045, 0.06)], 0x16338c);
  hose([V(0, Y - 0.07, 0), V(0.0, Y - 0.17, 0.05), V(0.02, 0.1, 0.1), V(0.05, 0.045, 0.12)], 0xf0b400);
  hose([V(XR, Y - 0.07, 0), V(XR + 0.02, Y - 0.17, 0.04), V(0.18, 0.08, 0.08), V(0.24, 0.045, 0.06)], 0xb3171d);
  // what the yellow hose goes to: a refrigerant cylinder for charging, a vacuum pump for evacuating
  const cyl = new THREE.Group(); cyl.position.set(0.08, 0.03, 0.17); scene.add(cyl);
  const cb = P.cyl(0.035, 0.13, m.cabinet, 32); cb.position.y = 0.065; cyl.add(cb);
  const cd = new THREE.Mesh(new THREE.SphereGeometry(0.035, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), m.cabinet); cd.position.y = 0.13; cyl.add(cd);
  const cv = P.cyl(0.008, 0.02, m.brass, 16); cv.position.y = 0.17; cyl.add(cv);
  const vp = new THREE.Group(); vp.position.set(0.1, 0.03, 0.16); scene.add(vp);
  const vb = P.box(0.12, 0.07, 0.07, new THREE.MeshPhysicalMaterial({ color: 0x2a5aa8, metalness: 0.3, roughness: 0.4, clearcoat: 0.6 }), 0.012); vb.position.y = 0.035; vp.add(vb);
  const vm = P.cyl(0.03, 0.06, m.compPaint, 24); vm.rotation.z = Math.PI / 2; vm.position.set(-0.08, 0.035, 0); vp.add(vm);

  // particles: low side blue, high side red, refrigerant from the cylinder, gas to the pump
  const mk = (pts, opts) => { const s = L.stream(pts, opts); scene.add(s); return s; };
  const lowChamber = mk([V(XL, Y - 0.03, 0.001), V(XL, Y + 0.03, 0.001)], { f0: 0.05, f1: 0.05, n: 5, size: 0.004, speed: 0.02 });
  const highChamber = mk([V(XR, Y - 0.03, 0.001), V(XR, Y + 0.03, 0.001)], { f0: 1, f1: 1, n: 5, size: 0.004, speed: 0.02 });
  const charge = mk([V(0.05, 0.05, 0.12), V(0.02, 0.1, 0.1), V(0, Y - 0.17, 0.05), V(0, Y - 0.07, 0), V(0, Y, 0), V(-XS + 0.02, Y, 0), V(XL, Y + 0.005, 0), V(XL, Y - 0.07, 0), V(XL - 0.02, Y - 0.17, 0.04), V(-0.18, 0.08, 0.08), V(-0.24, 0.045, 0.06)], { f0: 0.3, f1: 0.1, n: 40, size: 0.0045, speed: 0.12 });
  const evL = mk([V(-0.24, 0.045, 0.06), V(-0.18, 0.08, 0.08), V(XL - 0.02, Y - 0.17, 0.04), V(XL, Y - 0.07, 0), V(XL, Y + 0.005, 0), V(-XS + 0.02, Y, 0), V(0, Y, 0), V(0, Y - 0.07, 0), V(0, Y - 0.17, 0.05), V(0.02, 0.1, 0.1), V(0.05, 0.05, 0.12)], { color: 0x9aa0a6, n: 30, size: 0.004, speed: 0.15 });
  const evR = mk([V(0.24, 0.045, 0.06), V(0.18, 0.08, 0.08), V(XR + 0.02, Y - 0.17, 0.04), V(XR, Y - 0.07, 0), V(XR, Y + 0.005, 0), V(XS - 0.02, Y, 0), V(0, Y, 0), V(0, Y - 0.07, 0), V(0, Y - 0.17, 0.05), V(0.02, 0.1, 0.1), V(0.05, 0.05, 0.12)], { color: 0x9aa0a6, n: 30, size: 0.004, speed: 0.15 });

  // labels
  const Lb = (t, p, cls) => ctx.label(t, V(...p), cls ? { cls } : {});
  Lb('Compound gauge: vacuum and pressure', [XL - 0.1, Y + 0.18, 0.02], 'lo');
  Lb('High pressure gauge', [XR + 0.09, Y + 0.18, 0.02], 'hi');
  Lb('Low side valve', [-0.2, Y + 0.04, 0.02]); Lb('High side valve', [0.2, Y + 0.04, 0.02]);
  Lb('Blue: low side', [-0.24, 0.09, 0.07], 'lo'); Lb('Yellow: utility', [0.02, 0.21, 0.12]); Lb('Red: high side', [0.24, 0.09, 0.07], 'hi');
  const lowRead = Lb('', [XL - 0.012, Y + 0.035, 0.07]), highRead = Lb('', [XR + 0.012, Y + 0.035, 0.07]), state = Lb('', [0, Y + 0.27, 0], 'hi');

  let mode = 'closed', t0 = 0, tt = 0, lowP = 99, highP = 915;
  const open = { L: 0, R: 0 };
  const pose = (t, dt) => {
    const c = t - t0;
    const want = { closed: [0, 0], charge: [1, 0], evac: [1, 1] }[mode];
    const k = dt ? Math.min(1, dt * 4) : 1;
    open.L += (want[0] - open.L) * k; open.R += (want[1] - open.R) * k;
    [[vL, open.L, -1], [vR, open.R, 1]].forEach(([v, o, s]) => { v.knob.rotation.x = o * 5; v.knob.position.x = s * o * 0.008; v.stem.position.x = s * o * 0.008; });
    const tLow = mode === 'evac' ? -100 + 199 * Math.exp(-c * 0.7) : mode === 'charge' ? 99 + 40 * Math.min(1, c / 3) : 99;
    const tHigh = mode === 'evac' ? Math.max(0, 915 * Math.exp(-c * 0.9)) : 915;
    const kp = dt ? Math.min(1, dt * 3) : 1;
    lowP += (tLow - lowP) * kp; highP += (tHigh - highP) * kp;
    low.userData.setValue(lowP); high.userData.setValue(highP);
    lowRead.setText(lowP < 0 ? Math.round(lowP) + ' kPa (vacuum)' : Math.round(lowP) + ' kPa'); highRead.setText(Math.round(highP) + ' kPa');
    state.setText(mode === 'closed' ? 'Both valves closed: each gauge still reads its own side' : mode === 'charge' ? 'Low side valve open: charging vapour into the low side' : 'Both valves open to the vacuum pump');
    charge.visible = mode === 'charge'; evL.visible = evR.visible = mode === 'evac';
    cyl.visible = mode !== 'evac'; vp.visible = mode === 'evac'; highChamber.visible = mode !== 'evac';
    [lowChamber, highChamber, charge, evL, evR].forEach(s => s.userData.update(dt, true));
  };
  return {
    camera: { pos: [0.06, 0.42, 0.95], target: [0, 0.26, 0], fov: 36 },
    minDistance: 0.25,
    modes: [{ id: 'closed', label: 'Valves closed' }, { id: 'charge', label: 'Charging the low side' }, { id: 'evac', label: 'Evacuating' }],
    setMode(id) { mode = id; t0 = tt; pose(tt, 0); },
    phase(t) { tt = t; pose(t, 0); },
    update(dt) { tt += dt; pose(tt, dt); },
    info: {},
  };
}
