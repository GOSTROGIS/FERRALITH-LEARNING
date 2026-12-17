// Single phase, three wire, 120/240 V service from a centre tapped transformer secondary.
// L1 to N and L2 to N are each half the winding (120 V). L1 to L2 is the whole winding (240 V).
// Loads: a 100 W lamp from L1 to N, a 100 W lamp from L2 to N, and a 1500 W heater from L1 to L2.
// For resistive loads the two halves are in opposition at the neutral, so the neutral carries the
// difference between the two 120 V loads: IN = | Ia - Ib |.
import * as E from '../eparts.js';

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0.012) => new THREE.Vector3(x, y, z);
  const phys = o => new THREE.MeshPhysicalMaterial(o);
  const m = P.mats();

  const brd = E.board(1.5, 0.95, ['SINGLE PHASE, THREE WIRE', '120/240 V from a centre tapped secondary']);
  brd.position.y = 0.48; scene.add(brd);
  const root = new THREE.Group(); scene.add(root);
  const segs = [];
  const run = (pts, color, r = 0.0045) => { const w = E.wire(pts.map(p => V(p[0], p[1], p[2] ?? 0.012)), color, r); root.add(w); const s = { curve: w.userData.curve, amps: 0 }; segs.push(s); return s; };
  const bridge = pts => { const s = { curve: P.polyCurve(pts.map(p => V(...p))), amps: 0 }; segs.push(s); return s; };
  const put = (o, x, y, z = 0) => { o.position.set(x, y, z); root.add(o); return o; };
  const L = (t, q, cls) => ctx.label(t, V(...q), { cls });

  // ---------------------------------------------------------------- the secondary winding with its centre tap
  const lam = phys({ color: 0x6b7077, metalness: 0.75, roughness: 0.42 });
  const core = put(P.box(0.08, 0.36, 0.06, lam, 0.004), -0.55, 0.5, 0.04);
  const pts = []; const turns = 16;
  for (let i = 0; i <= turns * 24; i++) { const a = i / 24 * Math.PI * 2; pts.push(V(-0.55 + Math.cos(a) * 0.055, 0.36 + i / (turns * 24) * 0.28, 0.04 + Math.sin(a) * 0.055)); }
  const coilMat = phys({ color: 0xc98a3a, metalness: 0.85, roughness: 0.3 });
  root.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 1500, 0.004, 6), coilMat));
  const top = pts[pts.length - 1], mid = pts[Math.round(pts.length / 2)], bot = pts[0];
  L('Transformer secondary', [-0.55, 0.72, 0.1]);
  L('Centre tap', [-0.43, 0.52, 0.1]);

  // service conductors to a small bus: L1 black on top, N white in the middle, L2 red at the bottom
  const yL1 = 0.74, yN = 0.5, yL2 = 0.26, xBus = -0.2;
  const w = {};
  w.l1 = run([[top.x, top.y, top.z], [-0.42, yL1, 0.03], [xBus, yL1]], E.WIRE.black);
  w.n = run([[xBus, yN], [-0.42, yN, 0.03], [mid.x + 0.06, mid.y, mid.z]], E.WIRE.white);
  w.l2 = run([[xBus, yL2], [-0.42, yL2, 0.03], [bot.x, bot.y, bot.z]], E.WIRE.red);
  const gnd = put(P.cyl(0.008, 0.12, m.copperWarm, 12), -0.34, yN - 0.08, 0.02);
  L('Neutral bonded to ground', [-0.34, yN - 0.16, 0.06]);
  [yL1, yN, yL2].forEach(y => { put(P.box(0.05, 0.03, 0.02, m.brass, 0.004), xBus, y, 0.012); });
  L('L1', [xBus, yL1 + 0.04, 0.05]); L('N', [xBus, yN + 0.04, 0.05]); L('L2', [xBus, yL2 + 0.04, 0.05]);

  // ---------------------------------------------------------------- loads
  const la = put(E.lamp(), 0.05, 0.62, 0); la.rotation.z = Math.PI / 2;
  const lb = put(E.lamp(), 0.05, 0.38, 0); lb.rotation.z = Math.PI / 2;
  // 240 V heater: a coil of resistance wire between two ceramic posts
  const hx = 0.42;
  const heatMat = phys({ color: 0x8a8f96, metalness: 0.9, roughness: 0.35, emissive: 0x000000 });
  const hp = []; for (let i = 0; i <= 500; i++) { const a = i / 500 * Math.PI * 2 * 24; hp.push(V(hx + Math.cos(a) * 0.016, 0.34 + i / 500 * 0.32, 0.05 + Math.sin(a) * 0.016)); }
  root.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hp), 1000, 0.0022, 6), heatMat));
  for (const y of [0.33, 0.67]) put(P.box(0.05, 0.03, 0.05, m.whitePlastic, 0.004), hx, y, 0.03);
  L('100 W lamp, L1 to N', [0.17, 0.62, 0.08]);
  L('100 W lamp, L2 to N', [0.17, 0.38, 0.08]);
  L('1500 W heater, L1 to L2', [hx + 0.12, 0.5, 0.06]);

  const b = {};
  b.a1 = run([[xBus + 0.025, yL1], [0.05, yL1], [0.05, 0.62 + 0.034]], E.WIRE.black, 0.0032);
  b.ala = bridge([[0.05, 0.62 + 0.034, 0.012], [0.05, 0.63, 0.14], [0.05, 0.61, 0.14], [0.05, 0.62 - 0.034, 0.012]]);
  b.a2 = run([[0.05, 0.62 - 0.034], [0.05, yN + 0.02], [xBus + 0.025, yN + 0.02]], E.WIRE.white, 0.0032);
  b.b1 = run([[xBus + 0.025, yL2], [0.05, yL2], [0.05, 0.38 - 0.034]], E.WIRE.red, 0.0032);
  b.blb = bridge([[0.05, 0.38 - 0.034, 0.012], [0.05, 0.37, 0.14], [0.05, 0.39, 0.14], [0.05, 0.38 + 0.034, 0.012]]);
  b.b2 = run([[0.05, 0.38 + 0.034], [0.05, yN - 0.02], [xBus + 0.025, yN - 0.02]], E.WIRE.white, 0.0032);
  b.h1 = run([[xBus + 0.025, yL1 + 0.006], [hx, yL1 + 0.006], [hx, 0.68]], E.WIRE.black, 0.0032);
  b.hh = bridge([[hx, 0.67, 0.05], [hx, 0.33, 0.05]]);
  b.h2 = run([[hx, 0.32], [hx, yL2 - 0.006], [xBus + 0.025, yL2 - 0.006]], E.WIRE.red, 0.0032);
  // the second lamp's current returns on the neutral the other way, so flip those paths
  ['b1', 'blb', 'b2'].forEach(k => { b[k].curve = new P.Reversed(b[k].curve); });

  const flowG = E.current(segs, { k: 0.08, size: 0.0038 }); root.add(flowG);

  // ---------------------------------------------------------------- meter
  const kit = E.meterKit(root, V(-0.05, 0.12, 0.04), { scale: 0.9 });
  const reading = L('', [-0.05, 0.24, 0.1], 'hi');
  const lI = L('', [0.2, 0.86, 0.06]);

  let onA = true, onB = false, onH = false, test = 'l1n';
  const solve = () => {
    const Ia = onA ? 100 / 120 : 0, Ib = onB ? 100 / 120 : 0, Ih = onH ? 1500 / 240 : 0;
    const I1 = Ia + Ih, I2 = Ib + Ih, IN = Math.abs(Ia - Ib);
    w.l1.amps = I1; w.l2.amps = I2;
    w.n.amps = Ia >= Ib ? IN : -IN;
    b.a1.amps = b.ala.amps = b.a2.amps = Ia;
    b.b1.amps = b.blb.amps = b.b2.amps = Ib;
    b.h1.amps = b.hh.amps = b.h2.amps = Ih;
    la.userData.set(Ia * Ia * 144 / 100); lb.userData.set(Ib * Ib * 144 / 100);
    heatMat.emissive.setRGB(onH ? 1 : 0, onH ? 0.2 : 0, 0);
    lI.setText('L1 ' + I1.toFixed(2) + ' A, L2 ' + I2.toFixed(2) + ' A, neutral ' + IN.toFixed(2) + ' A');
    const at = { l1n: [[xBus, yL1, 0.03], [xBus, yN, 0.03]], l2n: [[xBus, yL2, 0.03], [xBus, yN, 0.03]], l1l2: [[xBus, yL1, 0.03], [xBus, yL2, 0.03]] }[test];
    kit.place(at[0], at[1], 1.6, 1.6);
    reading.setText({ l1n: 'L1 to N: 120 V', l2n: 'L2 to N: 120 V', l1l2: 'L1 to L2: 240 V' }[test]);
  };
  solve();

  return {
    camera: { pos: [0.25, 0.6, 1.45], target: [-0.02, 0.47, 0], fov: 38 },
    modes: [{ id: 'l1n', label: 'L1 to N' }, { id: 'l2n', label: 'L2 to N' }, { id: 'l1l2', label: 'L1 to L2' }],
    setMode(id) { test = id; solve(); },
    toggles: [{ id: 'a', label: 'Lamp on L1', on: true }, { id: 'b', label: 'Lamp on L2', on: false }, { id: 'h', label: '240 V heater', on: false }],
    setToggle(id, on) { if (id === 'a') onA = on; if (id === 'b') onB = on; if (id === 'h') onH = on; solve(); },
    legend: [[E.AMP, 'Current: the neutral carries only the difference']],
    update(dt) { flowG.userData.update(dt); },
    info: {},
  };
}
