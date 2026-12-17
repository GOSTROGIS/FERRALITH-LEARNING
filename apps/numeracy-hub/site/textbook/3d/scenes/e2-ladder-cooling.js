// A simple condensing unit, built on a trainer board to match the ladder diagram in E2.
// Rung 3 (24 V): R -> thermostat Y -> HPS (NC, opens on high pressure) -> LPS (closes on rising pressure)
// -> contactor coil C -> common.
// Rungs 1 and 2 (240 V): the C contacts run the compressor and the condenser fan motor (CFM).
import * as E from '../eparts.js';

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0.012) => new THREE.Vector3(x, y, z);
  const phys = o => new THREE.MeshPhysicalMaterial(o);
  const m = P.mats();

  const brd = E.board(1.6, 0.95, ['CONDENSING UNIT CONTROLS', 'Rung 3 is 24 V control, rungs 1 and 2 are 240 V power']);
  brd.position.y = 0.48; scene.add(brd);
  const root = new THREE.Group(); scene.add(root);
  const segs = [];
  const run = (pts, color, r = 0.0038) => { const w = E.wire(pts.map(p => V(p[0], p[1], p[2] ?? 0.012)), color, r); root.add(w); const s = { curve: w.userData.curve, amps: 0 }; segs.push(s); return s; };
  const bridge = pts => { const s = { curve: P.polyCurve(pts.map(p => V(...p))), amps: 0 }; segs.push(s); return s; };
  const put = (o, x, y, z = 0) => { o.position.set(x, y, z); root.add(o); return o; };
  const L = (t, q, cls) => ctx.label(t, V(...q), { cls });
  const pswitch = (x, y, name, nc) => {             // pressure switch: bellows body, capillary, contact below
    const body = put(P.box(0.07, 0.07, 0.04, m.charcoal, 0.006), x, y + 0.07, 0.02);
    const bel = put(P.cyl(0.02, 0.03, m.chrome, 24), x, y + 0.125, 0.02);
    root.add(P.tube([V(x, y + 0.14, 0.02), V(x, y + 0.17, 0.02), V(x + 0.08, y + 0.17, 0.02)], 0.0025, m.copperWarm, { bend: 0.015 }));
    const c = put(E.contact(nc), x, y);
    L(name, [x, y + 0.21, 0.04]);
    return c;
  };

  // ---------------------------------------------------------------- rung 3: 24 V control along the bottom
  const y3 = 0.24;
  const xf = put(P.box(0.12, 0.13, 0.07, phys({ color: 0x5a5f66, metalness: 0.7, roughness: 0.45 }), 0.006), -0.66, 0.36, 0.035);
  const npx = P.nameplate(['24 V', 'Transformer'], 0.09, 0.04); npx.position.set(-0.66, 0.38, 0.071); root.add(npx);
  const ty = put(E.contact(false), -0.44, y3); L('Thermostat Y', [-0.44, y3 - 0.05, 0.04]);
  const hps = pswitch(-0.2, y3, 'HPS (opens on high pressure)', true);
  const lps = pswitch(0.04, y3, 'LPS (closes on pressure)', false);
  const K = put(E.contactor('24 V coil'), 0.34, 0.52); K.scale.setScalar(0.95);
  const kt = K.userData.terminals; const kp = t => [0.34 + kt[t][0] * 0.95, 0.52 + kt[t][1] * 0.95];
  L('Contactor C', [0.34, 0.66, 0.1]);
  const c = {};
  c.a = run([[-0.63, 0.43, 0.07], [-0.63, 0.46], [-0.56, 0.46], [-0.56, y3], [-0.468, y3]], E.WIRE.red);
  c.t = bridge([[-0.468, y3, 0.03], [-0.44, y3, 0.035], [-0.412, y3, 0.03]]);
  c.b = run([[-0.412, y3], [-0.228, y3]], E.WIRE.yellow);
  c.h = bridge([[-0.228, y3, 0.03], [-0.2, y3, 0.035], [-0.172, y3, 0.03]]);
  c.c = run([[-0.172, y3], [0.012, y3]], E.WIRE.yellow);
  c.l = bridge([[0.012, y3, 0.03], [0.04, y3, 0.035], [0.068, y3, 0.03]]);
  c.d = run([[0.068, y3], [0.2, y3], [0.2, 0.62], [kp('A1')[0], 0.62], [kp('A1')[0], kp('A1')[1], 0.07]], E.WIRE.yellow);
  c.k = bridge([[kp('A1')[0], kp('A1')[1], 0.08], [0.34, 0.56, 0.09], [kp('A2')[0], kp('A2')[1], 0.08]]);
  c.e = run([[kp('A2')[0], kp('A2')[1], 0.07], [kp('A2')[0], 0.64], [0.5, 0.64], [0.5, 0.12], [-0.69, 0.12], [-0.69, 0.29, 0.07]], E.WIRE.blue);
  L('Rung 3: 24 V control', [-0.3, 0.08, 0.04], 'lo');

  // ---------------------------------------------------------------- rungs 1 and 2: 240 V power at the top
  put(E.supply('240 V AC'), -0.55, 0.78);
  const comp = put(P.hermeticCompressor({ h: 0.2, r: 0.075 }), 0.6, 0.64, 0.04); comp.rotation.y = -0.2; comp.scale.setScalar(0.8);
  const cfm = put(E.motorFan(), 0.62, 0.3); cfm.scale.setScalar(0.75);
  L('Compressor', [0.62, 0.86, 0.12]); L('Condenser fan (CFM)', [0.62, 0.14, 0.12]);
  const p = {};
  p.a = run([[-0.585, 0.71, 0.078], [-0.585, 0.68, 0.078], [-0.585, 0.66], [-0.3, 0.66], [-0.3, 0.86, 0.03], [kp('L1')[0], 0.86, 0.03], [kp('L1')[0], kp('L1')[1], 0.07]], E.WIRE.black, 0.0046);
  p.b = run([[-0.515, 0.71, 0.078], [-0.515, 0.7, 0.078], [-0.515, 0.69], [-0.26, 0.69], [-0.26, 0.82, 0.036], [kp('L2')[0], 0.82, 0.036], [kp('L2')[0], kp('L2')[1], 0.07]], E.WIRE.red, 0.0046);
  p.b.curve = new P.Reversed(p.b.curve);
  p.m1 = bridge([[kp('L1')[0], kp('L1')[1], 0.09], [kp('T1')[0], kp('T1')[1], 0.09]]);
  p.m2 = bridge([[kp('T2')[0], kp('T2')[1], 0.09], [kp('L2')[0], kp('L2')[1], 0.09]]);
  p.c1 = run([[kp('T1')[0], kp('T1')[1], 0.07], [kp('T1')[0], 0.4], [0.56, 0.4], [0.56, 0.66, 0.1]], E.WIRE.black, 0.0046);
  p.c2 = run([[0.6, 0.66, 0.12], [0.6, 0.46], [kp('T2')[0], 0.46], [kp('T2')[0], kp('T2')[1], 0.07]], E.WIRE.red, 0.0046);
  p.f1 = run([[0.56, 0.4], [0.56, 0.36, 0.05]], E.WIRE.black, 0.0036);
  p.f2 = run([[0.6, 0.36, 0.05], [0.6, 0.46]], E.WIRE.red, 0.0036);
  L('Rungs 1 and 2: 240 V power', [-0.05, 0.9, 0.04], 'hi');

  const flowG = E.current(segs, { k: 0.3, size: 0.0036 }); root.add(flowG);
  const st = L('', [-0.1, 0.5, 0.06], 'hi');

  let call = true, hpsOpen = false, lpsOpen = false, run3 = false, spd = 0;
  const solve = () => {
    run3 = call && !hpsOpen && !lpsOpen;
    Object.values(c).forEach(s => { s.amps = run3 ? 0.6 : 0; });
    Object.values(p).forEach(s => { s.amps = run3 ? 1.4 : 0; });
    p.f1.amps = p.f2.amps = run3 ? 0.5 : 0;
    ty.userData.set(call); hps.userData.set(!hpsOpen); lps.userData.set(!lpsOpen); K.userData.set(run3);
    st.setText(!call ? 'No call: Y is open, coil C is off.' : hpsOpen ? 'HPS open on high pressure: rung 3 is broken, the unit stops.' : lpsOpen ? 'LPS open, pressure too low: the coil cannot energize.' : 'Cooling: Y, HPS and LPS closed. Coil C pulls in and both motors run.');
  };
  solve();

  return {
    camera: { pos: [0.1, 0.6, 1.6], target: [0.02, 0.48, 0], fov: 40 },
    toggles: [{ id: 'call', label: 'Thermostat calls', on: true }, { id: 'hps', label: 'High pressure trip', on: false }, { id: 'lps', label: 'Low pressure trip', on: false }],
    setToggle(id, on) { if (id === 'call') call = on; if (id === 'hps') hpsOpen = on; if (id === 'lps') lpsOpen = on; solve(); },
    legend: [[E.AMP, 'Current']],
    update(dt) {
      spd += ((run3 ? 1 : 0) - spd) * Math.min(1, dt * 1.2);
      cfm.userData.fan.userData.spin(dt, 1000 * spd);
      flowG.userData.update(dt);
    },
    settle() { spd = run3 ? 1 : 0; },
    info: {},
  };
}
