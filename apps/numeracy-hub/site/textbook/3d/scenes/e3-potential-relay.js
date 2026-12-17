// Capacitor start, capacitor run (CSR) compressor with a potential relay.
// L1 -> C. L2 -> R. Run capacitor between R and S. Start capacitor from R to relay terminal 1,
// relay contacts 1-2 (normally closed) to S. Relay coil between 2 and 5, with 5 to C, so the coil sees
// the voltage across the start winding. As the motor speeds up, that voltage rises above line voltage,
// the coil picks up, contacts 1-2 open and the start capacitor drops out.
import * as E from '../eparts.js';

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0.012) => new THREE.Vector3(x, y, z);
  const phys = o => new THREE.MeshPhysicalMaterial(o);
  const m = P.mats();

  const brd = E.board(1.5, 0.95, ['POTENTIAL RELAY', 'CSR compressor: start and run capacitors']);
  brd.position.y = 0.48; scene.add(brd);
  const root = new THREE.Group(); scene.add(root);
  const segs = [];
  const run = (pts, color, r = 0.0042) => { const w = E.wire(pts.map(p => V(p[0], p[1], p[2] ?? 0.012)), color, r); root.add(w); const s = { curve: w.userData.curve, amps: 0 }; segs.push(s); return s; };
  const bridge = pts => { const s = { curve: P.polyCurve(pts.map(p => V(...p))), amps: 0 }; segs.push(s); return s; };
  const put = (o, x, y, z = 0) => { o.position.set(x, y, z); root.add(o); return o; };
  const L = (t, q, cls) => ctx.label(t, V(...q), { cls });

  // ---------------------------------------------------------------- compressor terminal block (C, S, R)
  const tb = put(P.box(0.22, 0.12, 0.05, m.charcoal, 0.008), 0.42, 0.5, 0.025);
  const T = { C: [0.42, 0.53], S: [0.36, 0.47], R: [0.48, 0.47] };
  Object.entries(T).forEach(([k, [x, y]]) => { put(E.terminal(), x, y, 0.05); L(k, [x, y + 0.035, 0.07], k === 'C' ? 'hi' : undefined); });
  L('Compressor terminals', [0.42, 0.62, 0.06]);
  // windings drawn beside the block as a reminder: run C-R, start C-S
  const speedBar = put(P.box(0.02, 0.2, 0.01, phys({ color: 0x2f8f48, roughness: 0.4, emissive: 0x0a3a14 }), 0.003), 0.62, 0.4, 0.02);
  put(P.box(0.03, 0.21, 0.006, m.charcoal, 0.003), 0.62, 0.4, 0.012);
  L('Motor speed', [0.62, 0.54, 0.05]);
  const vBar = put(P.box(0.02, 0.2, 0.01, phys({ color: 0xd2342a, roughness: 0.4, emissive: 0x3a0a0a }), 0.003), 0.68, 0.4, 0.02);
  put(P.box(0.03, 0.21, 0.006, m.charcoal, 0.003), 0.68, 0.4, 0.012);
  const lineMark = put(P.box(0.05, 0.004, 0.012, m.whitePlastic, 0.001), 0.68, 0.4 - 0.1 + 0.2 * 0.6, 0.025);
  const pickMark = put(P.box(0.05, 0.004, 0.012, m.yellowPaint, 0.001), 0.68, 0.4 - 0.1 + 0.2 * 0.82, 0.025);
  L('Start winding voltage', [0.72, 0.56, 0.05]);
  L('line', [0.73, 0.41, 0.05]); L('pick up', [0.74, 0.47, 0.05]);

  // ---------------------------------------------------------------- capacitors and relay
  const runCap = new THREE.Group(); put(runCap, 0.1, 0.24, 0.04);
  const rc = P.cyl(0.035, 0.12, m.alu, 40); rc.rotation.x = Math.PI / 2; rc.scale.set(1.5, 1, 1); runCap.add(rc);
  const rcn = P.nameplate(['RUN', 'CAPACITOR'], 0.08, 0.03); rcn.position.z = 0.061; runCap.add(rcn);
  L('Run capacitor (R to S, always in)', [0.1, 0.14, 0.08]);
  const stCap = new THREE.Group(); put(stCap, -0.2, 0.66, 0.04);
  const sc = P.cyl(0.04, 0.11, phys({ color: 0x1c1c1e, roughness: 0.4, clearcoat: 0.5 }), 40); sc.rotation.x = Math.PI / 2; stCap.add(sc);
  const scn = P.nameplate(['START', 'CAPACITOR'], 0.07, 0.03); scn.position.z = 0.056; stCap.add(scn);
  L('Start capacitor', [-0.2, 0.75, 0.08]);
  const relay = new THREE.Group(); put(relay, -0.2, 0.36, 0);
  relay.add(P.box(0.16, 0.14, 0.06, phys({ color: 0x2a2c30, roughness: 0.5 }), 0.008));
  const rT = { 1: [-0.05, 0.05], 2: [0.0, 0.05], 5: [0.05, 0.05] };
  Object.entries(rT).forEach(([k, [x, y]]) => { const t = E.terminal(); t.position.set(x, y, 0.06); relay.add(t); L(k, [-0.2 + x, 0.36 + y + 0.03, 0.08]); });
  const relC = E.contact(true); relC.position.set(-0.025, -0.02, 0.06); relay.add(relC);
  const relCoil = E.coil(0.018, 0.02); relCoil.position.set(0.04, -0.03, 0.06); relay.add(relCoil);
  L('Potential relay: contacts 1-2 (NC), coil 2-5', [-0.2, 0.25, 0.08]);
  const rp = k => [-0.2 + rT[k][0], 0.36 + rT[k][1]];

  // ---------------------------------------------------------------- supply and wiring
  put(E.supply('240 V AC'), -0.58, 0.62);
  const w = {};
  w.l1 = run([[-0.615, 0.55, 0.078], [-0.615, 0.5, 0.078], [-0.615, 0.48], [-0.4, 0.48], [-0.4, 0.86], [0.42, 0.86], [T.C[0], T.C[1], 0.05]], E.WIRE.black);
  w.l2 = run([[T.R[0], T.R[1], 0.05], [0.53, 0.47], [0.53, 0.1], [-0.545, 0.1], [-0.545, 0.5, 0.078], [-0.545, 0.55, 0.078]], E.WIRE.red);
  w.run1 = run([[T.R[0], T.R[1], 0.05], [0.5, 0.3], [0.16, 0.3], [0.16, 0.24, 0.1]], E.WIRE.blue, 0.0034);
  w.run2 = run([[0.04, 0.24, 0.1], [0.04, 0.33], [0.36, 0.33], [T.S[0], T.S[1], 0.05]], E.WIRE.blue, 0.0034);
  w.st1 = run([[T.R[0], T.R[1], 0.055], [0.48, 0.78], [-0.14, 0.78], [-0.14, 0.66, 0.1]], E.WIRE.orange, 0.0034);
  w.st2 = run([[-0.26, 0.66, 0.1], [-0.3, 0.66], [-0.3, 0.5], [rp(1)[0], 0.5], [rp(1)[0], rp(1)[1], 0.06]], E.WIRE.orange, 0.0034);
  w.rc = bridge([[rp(1)[0], rp(1)[1], 0.07], [-0.225, 0.34, 0.09], [rp(2)[0], rp(2)[1], 0.07]]);
  w.s = run([[rp(2)[0], rp(2)[1], 0.06], [rp(2)[0] + 0.002, 0.44], [0.2, 0.44], [T.S[0], 0.44], [T.S[0], T.S[1], 0.055]], E.WIRE.yellow, 0.0034);
  w.coil = run([[rp(5)[0], rp(5)[1], 0.06], [rp(5)[0], 0.56], [0.3, 0.56], [T.C[0] - 0.02, T.C[1], 0.055]], E.WIRE.white, 0.0028);
  // the start capacitor branch returns toward the R side in this drawing, so the dots run R -> cap -> relay -> S
  const flowG = E.current(segs, { k: 0.18, size: 0.0036 }); root.add(flowG);
  const st = L('', [-0.05, 0.92, 0.04], 'hi');

  let mode = 'start', t = 0, speed = 0, picked = false, loop = false;
  const draw = () => {
    const inStart = !picked;
    w.l1.amps = inStart ? 3 : 1.2; w.l2.amps = inStart ? 3 : 1.2;
    w.run1.amps = w.run2.amps = 0.4;
    w.st1.amps = w.st2.amps = w.rc.amps = w.s.amps = inStart ? 1.4 : 0;
    w.coil.amps = 0.06;
    relC.userData.set(!picked); relCoil.userData.set(picked);
    stCap.children.forEach(o => { if (o.material) o.material.emissive = new THREE.Color(inStart ? 0x332200 : 0x000000); });
    speedBar.scale.y = Math.max(0.02, speed); speedBar.position.y = 0.3 + 0.1 * Math.max(0.02, speed);
    const vs = 0.25 + speed * 0.65;
    vBar.scale.y = vs; vBar.position.y = 0.3 + 0.1 * vs;
    st.setText(picked ? 'Running: the start winding voltage passed the pick up point, contacts 1-2 opened, the start capacitor is out. The run capacitor stays in.'
      : 'Starting: contacts 1-2 are closed, so the start capacitor adds to the run capacitor for a strong start.');
  };

  const setMode = id => { mode = id; if (id === 'running') { speed = 0.95; picked = true; } else { speed = 0.12; picked = false; t = 0; } draw(); };
  setMode('start');

  return {
    camera: { pos: [0.08, 0.58, 1.62], target: [0.04, 0.48, 0], fov: 40 },
    modes: [{ id: 'start', label: 'Starting' }, { id: 'running', label: 'Running' }],
    setMode,
    toggles: [{ id: 'loop', label: 'Play a start', on: false }],
    setToggle(id, on) { loop = on; t = 0; speed = 0; picked = false; draw(); },
    legend: [[E.AMP, 'Current'], [0xe36a12, 'Start capacitor circuit'], [0x1f4fb4, 'Run capacitor']],
    update(dt) {
      if (loop) {
        t += dt;
        if (t < 3) speed = Math.min(0.95, speed + dt * (picked ? 0.15 : 0.45));
        if (!picked && speed > 0.72) picked = true;
        if (t > 6) { t = 0; speed = 0; picked = false; }
        draw();
      }
      flowG.userData.update(dt);
    },
    settle() { draw(); },
    info: {},
  };
}
