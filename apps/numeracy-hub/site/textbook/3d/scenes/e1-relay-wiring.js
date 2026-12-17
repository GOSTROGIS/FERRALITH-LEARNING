// A relay lets a 24 V control circuit switch a 240 V load.
// Control: transformer R -> thermostat contact -> relay coil CR -> C.
// Load: L1 -> CR normally open contact -> fan motor -> L2.
// The relay is shown in a clear cover so the armature can be seen pulling in.
import * as E from '../eparts.js';

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0.012) => new THREE.Vector3(x, y, z);
  const phys = o => new THREE.MeshPhysicalMaterial(o);
  const m = P.mats();

  const brd = E.board(1.5, 0.95, ['RELAY', '24 V control switching a 240 V fan']);
  brd.position.y = 0.48; scene.add(brd);
  const root = new THREE.Group(); scene.add(root);
  const segs = [];
  const run = (pts, color, r = 0.0038) => { const w = E.wire(pts.map(p => V(p[0], p[1], p[2] ?? 0.012)), color, r); root.add(w); const s = { curve: w.userData.curve, amps: 0 }; segs.push(s); return s; };
  const bridge = pts => { const s = { curve: P.polyCurve(pts.map(p => V(...p))), amps: 0 }; segs.push(s); return s; };
  const put = (o, x, y, z = 0) => { o.position.set(x, y, z); root.add(o); return o; };
  const L = (t, q, cls) => ctx.label(t, V(...q), { cls });

  // ---------------------------------------------------------------- relay in a clear cover
  const rx = 0.0, ry = 0.5;
  const relay = new THREE.Group(); put(relay, rx, ry, 0);
  relay.add(P.box(0.2, 0.24, 0.012, m.plastic, 0.004));
  const cover = P.box(0.18, 0.22, 0.1, phys({ color: 0xf2f6fa, roughness: 0.05, transparent: true, opacity: 0.18, depthWrite: false, clearcoat: 1 }), 0.01); cover.position.z = 0.056; relay.add(cover);
  const coilG = E.coil(0.03, 0.06); coilG.rotation.x = 0; coilG.position.set(-0.03, -0.04, 0.04); coilG.scale.setScalar(1); relay.add(coilG);
  const core = P.cyl(0.012, 0.07, m.steel, 20); core.rotation.x = Math.PI / 2; core.position.set(-0.03, -0.04, 0.045); relay.add(core);
  const arm = new THREE.Group(); arm.position.set(-0.08, 0.0, 0.085); relay.add(arm);
  const armBar = P.box(0.12, 0.012, 0.006, m.steel, 0.002); armBar.position.x = 0.06; arm.add(armBar);
  const fixedC = P.box(0.03, 0.012, 0.01, m.brass, 0.002); fixedC.position.set(0.03, 0.062, 0.085); relay.add(fixedC);
  const moveC = P.box(0.012, 0.03, 0.006, m.brass, 0.002); moveC.position.set(0.11, 0.0, 0); arm.add(moveC);
  const spring = P.tube([V(0.07, -0.02, 0.085), V(0.08, -0.06, 0.07), V(0.08, -0.09, 0.02)], 0.002, m.chrome, { bend: 0.01 }); relay.add(spring);
  const tp = { A1: [-0.07, -0.1], A2: [0.01, -0.1], c1: [0.05, 0.1], c2: [0.08, -0.1] };
  Object.values(tp).forEach(([x, y]) => { const t = E.terminal(); t.position.set(x, y, 0.012); relay.add(t); });
  L('Relay coil CR', [rx - 0.03, ry - 0.15, 0.1]);
  L('Contacts CR (NO)', [rx + 0.09, ry + 0.16, 0.1]);
  const at = k => [rx + tp[k][0], ry + tp[k][1]];

  // ---------------------------------------------------------------- control side, left
  const xf = put(P.box(0.12, 0.14, 0.07, phys({ color: 0x5a5f66, metalness: 0.7, roughness: 0.45 }), 0.006), -0.55, 0.35, 0.035);
  const np = P.nameplate(['24 V', 'Transformer'], 0.09, 0.04); np.position.set(-0.55, 0.37, 0.071); root.add(np);
  const sw = put(E.toggle(), -0.32, 0.6); L('Thermostat', [-0.32, 0.68, 0.06]);
  const c = {};
  c.a = run([[-0.52, 0.42, 0.07], [-0.52, 0.48], [-0.42, 0.48], [-0.42, 0.53], [-0.32, 0.56]], E.WIRE.red);
  c.sw = bridge([[-0.32, 0.56, 0.03], [-0.32, 0.6, 0.04], [-0.32, 0.64, 0.03]]);
  c.b = run([[-0.32, 0.64], [-0.32, 0.72], [-0.18, 0.72], [-0.18, at('A1')[1] - 0.04], [at('A1')[0], at('A1')[1] - 0.04], [at('A1')[0], at('A1')[1]]], E.WIRE.yellow);
  c.coil = bridge([[at('A1')[0], at('A1')[1], 0.03], [rx - 0.03, ry - 0.04, 0.09], [at('A2')[0], at('A2')[1], 0.03]]);
  c.c = run([[at('A2')[0], at('A2')[1]], [at('A2')[0], 0.25], [-0.52, 0.25], [-0.52, 0.28, 0.07]], E.WIRE.blue);
  L('24 V control circuit', [-0.38, 0.2, 0.05], 'lo');

  // ---------------------------------------------------------------- load side, right
  put(E.supply('240 V AC'), 0.58, 0.78);
  const fan = put(E.motorFan(), 0.52, 0.32); fan.scale.setScalar(0.9);
  L('240 V fan motor', [0.52, 0.15, 0.12]);
  const p = {};
  p.a = run([[0.545, 0.71, 0.078], [0.545, 0.66, 0.078], [0.545, 0.64], [at('c1')[0], 0.64], [at('c1')[0], at('c1')[1]]], E.WIRE.black, 0.0048);
  p.k = bridge([[at('c1')[0], at('c1')[1], 0.03], [rx + 0.055, ry + 0.05, 0.1], [rx + 0.03, ry, 0.1], [at('c2')[0], at('c2')[1], 0.03]]);
  p.b = run([[at('c2')[0], at('c2')[1]], [at('c2')[0], 0.3], [0.44, 0.3], [0.5, 0.38, 0.06]], E.WIRE.black, 0.0048);
  p.c = run([[0.54, 0.38, 0.06], [0.615, 0.5], [0.615, 0.66, 0.078], [0.615, 0.71, 0.078]], E.WIRE.red, 0.0048);
  L('240 V load circuit', [0.25, 0.86, 0.05], 'hi');

  const flowG = E.current(segs, { k: 0.3, size: 0.0036 }); root.add(flowG);

  let call = true, pull = 1, spd = 1;
  const apply = () => {
    Object.values(c).forEach(s => { s.amps = call ? 0.5 : 0; });
    Object.values(p).forEach(s => { s.amps = call ? 1.5 : 0; });
    sw.userData.set(call); coilG.userData.set(call);
  };
  apply();

  return {
    camera: { pos: [0.18, 0.62, 1.4], target: [0.0, 0.48, 0], fov: 38 },
    toggles: [{ id: 'call', label: 'Thermostat calls', on: true }],
    setToggle(id, on) { call = on; apply(); },
    legend: [[E.AMP, 'Current']],
    update(dt) {
      pull += ((call ? 1 : 0) - pull) * Math.min(1, dt * 10);
      arm.rotation.z = 0.32 - pull * 0.32;            // armature swings down onto the core, the moving contact up to the fixed one
      moveC.position.y = pull * 0.045;
      spd += ((call ? 1 : 0) - spd) * Math.min(1, dt * 1.2);
      fan.userData.fan.userData.spin(dt, 1000 * spd);
      flowG.userData.update(dt);
    },
    settle() { pull = call ? 1 : 0; spd = pull; },
    info: {},
  };
}
