// Lock-out relay and latching circuit from Level 2 E4, on two boards.
// Lock-out (24 V control): R -> thermostat -> node A -> LOR NC contact -> high pressure control (NC) -> node B ->
// contactor coil -> C. The high resistance LOR coil runs from A to B, across the LOR contact and the safety. While the
// safety is closed it shorts the LOR coil out. When the safety opens, the LOR coil and the contactor coil are in series:
// the LOR coil takes nearly all the voltage, the contactor drops out and the LOR opens its own contact. The safety
// closing again does not restart the compressor. Opening the thermostat (or the power) resets it.
// Latching: L1 -> STOP (NC) -> START (NO) -> M coil -> L2, with an M auxiliary NO contact around START. The aux contact
// seals the coil in after START is released. STOP or a power failure breaks the seal, so there is no restart on its own.
import * as E from '../eparts.js';

export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const V = (x, y, z = 0.012) => new THREE.Vector3(x, y, z);
  const Z = 0.08;
  const brd = E.board(1.84, 0.84); scene.add(brd);
  const seg = {}, wires = [];
  const w = (pts, color, key, r = 0.0042) => { const mesh = E.wire(pts.map(p => V(...p)), color, r); scene.add(mesh); if (key) (seg[key] ||= []).push({ curve: mesh.userData.curve, amps: 0 }); wires.push(mesh); return mesh; };
  const term = (x, y, n) => { const t = E.terminal(); t.position.set(x, y, 0.004); scene.add(t); ctx.label(n, V(x, y + 0.035, 0.02)); };
  const put = (o, x, y) => { o.position.set(x, y, 0); scene.add(o); return o; };

  // ================================================================ lock-out relay, left board half
  const a = -0.46;
  term(a - 0.38, 0.27, 'R 24 V'); term(a + 0.38, 0.27, 'C');
  const tstat = put(E.contact(false), a - 0.26, 0.27);
  const lorK = put(E.contact(true), a - 0.06, 0.27);
  const hps = put(E.contact(true), a + 0.08, 0.27);
  const lorCoil = put(E.coil(0.018, 0.026), a + 0.01, 0.14);
  const lorBody = P.box(0.2, 0.22, 0.004, new THREE.MeshStandardMaterial({ color: 0x9fc3e8, transparent: true, opacity: 0.22 }), 0.01); lorBody.position.set(a - 0.025, 0.2, 0.003); scene.add(lorBody);
  const M1 = put(E.contactor('24 V coil'), a + 0.24, -0.1);
  const T1 = Object.fromEntries(Object.entries(M1.userData.terminals).map(([k, [x, y]]) => [k, [a + 0.24 + x, -0.1 + y, Z]]));
  const nA = a - 0.17, nB = a + 0.15;
  w([[a - 0.38, 0.27], [a - 0.288, 0.27]], E.WIRE.red, 'th');
  w([[a - 0.232, 0.27], [nA, 0.27]], E.WIRE.red, 'th');
  w([[nA, 0.27], [a - 0.088, 0.27]], E.WIRE.red, 'sb');
  w([[a - 0.032, 0.27], [a + 0.052, 0.27]], E.WIRE.red, 'sb');
  w([[a + 0.108, 0.27], [nB, 0.27], [nB, 0.14]], E.WIRE.red, 'sb');
  w([[nA, 0.27], [nA, 0.14], [a - 0.01, 0.14]], E.WIRE.orange, 'lc', 0.003);
  w([[a + 0.03, 0.14], [nB, 0.14]], E.WIRE.orange, 'lc', 0.003);
  w([[nB, 0.14], [nB, 0.03], T1.A1], E.WIRE.red, 'cc');
  w([T1.A2, [T1.A2[0], 0.03], [a + 0.38, 0.03], [a + 0.38, 0.27]], E.WIRE.blue, 'cc');
  ctx.label('Thermostat', V(a - 0.26, 0.31, 0.05));
  ctx.label('LOR contact (NC)', V(a - 0.06, 0.31, 0.05));
  ctx.label('High pressure control (NC)', V(a + 0.1, 0.34, 0.05));
  ctx.label('LOR coil: high resistance, across the contact and the safety', V(a - 0.03, 0.09, 0.05));
  ctx.label('Compressor contactor', V(a + 0.24, -0.25, 0.1));
  const loHead = ctx.label('', V(a, 0.43, 0.02), { cls: 'hi' });

  // ================================================================ latching circuit, right board half
  const b = 0.46;
  term(b - 0.38, 0.27, 'L1'); term(b + 0.38, 0.27, 'L2');
  const stop = put(E.pushbutton('red', 'STOP'), b - 0.24, 0.27);
  const start = put(E.pushbutton('green', 'START'), b - 0.06, 0.27);
  const aux = put(E.contact(false), b - 0.06, 0.12);
  const M2 = put(E.contactor('120 V coil'), b + 0.2, -0.08);
  const T2 = Object.fromEntries(Object.entries(M2.userData.terminals).map(([k, [x, y]]) => [k, [b + 0.2 + x, -0.08 + y, Z]]));
  const mot = E.motorFan(); mot.scale.setScalar(0.6); mot.position.set(b + 0.2, -0.33, 0); scene.add(mot);
  const nC = b - 0.15, nD = b + 0.05;
  w([[b - 0.38, 0.27], [b - 0.28, 0.27, 0.03]], E.WIRE.black, 'lt');
  w([[b - 0.2, 0.27, 0.03], [nC, 0.27]], E.WIRE.black, 'lt');
  w([[nC, 0.27], [b - 0.1, 0.27, 0.03]], E.WIRE.black, 'ls');
  w([[b - 0.02, 0.27, 0.03], [nD, 0.27]], E.WIRE.black, 'ls');
  w([[nC, 0.27], [nC, 0.12], [b - 0.088, 0.12]], E.WIRE.orange, 'la');
  w([[b - 0.032, 0.12], [nD, 0.12], [nD, 0.27]], E.WIRE.orange, 'la');
  w([[nD, 0.27], [T2.A1[0], 0.27], T2.A1], E.WIRE.black, 'lm');
  w([T2.A2, [T2.A2[0], 0.21], [b + 0.38, 0.21], [b + 0.38, 0.27]], E.WIRE.white, 'lm');
  // power poles to the motor
  w([[b - 0.38, 0.27], [b - 0.38, 0.36], [b + 0.3, 0.36], [b + 0.3, 0.16], [T2.L1[0], 0.16], T2.L1], E.WIRE.black, 'pw', 0.0055);
  w([[b + 0.38, 0.27], [b + 0.42, 0.27], [b + 0.42, 0.12], [T2.L2[0], 0.12], T2.L2], E.WIRE.white, 'pw', 0.0055);
  w([T2.T1, [T2.T1[0], -0.24], [b + 0.19, -0.29, 0.04]], E.WIRE.black, 'pw', 0.0055);
  w([T2.T2, [T2.T2[0], -0.24], [b + 0.21, -0.29, 0.04]], E.WIRE.white, 'pw', 0.0055);
  ctx.label('STOP (NC)', V(b - 0.24, 0.33, 0.06));
  ctx.label('START (NO, momentary)', V(b - 0.06, 0.33, 0.06));
  ctx.label('M auxiliary contact (NO) around START', V(b - 0.06, 0.07, 0.05));
  ctx.label('Contactor M', V(b + 0.33, -0.05, 0.1));
  const laHead = ctx.label('', V(b, 0.43, 0.02), { cls: 'hi' });

  const flow = E.current(Object.values(seg).flat()); scene.add(flow);
  const amp = (k, v) => (seg[k] || []).forEach(s => { s.amps = v; });

  // ================================================================ states
  const LO = {
    'lo-run': { t: true, hp: true, lor: false, text: 'Running: the closed safety shorts out the LOR coil' },
    'lo-trip': { t: true, hp: false, lor: true, text: 'High pressure trips: LOR coil in series with the contactor coil, LOR pulls in, contactor drops out' },
    'lo-hold': { t: true, hp: true, lor: true, text: 'Pressure falls and the safety closes again: the open LOR contact keeps the compressor off' },
    'lo-reset': { t: false, hp: true, lor: false, text: 'Reset: open the thermostat or the power, the LOR drops out and its contact closes' },
  };
  const LA = {
    'la-off': { start: false, run: false, power: true, text: 'Stopped: START open, aux contact open' },
    'la-start': { start: true, run: true, power: true, text: 'START pressed: the coil pulls in and the aux contact closes' },
    'la-seal': { start: false, run: true, power: true, text: 'START released: the aux contact holds the coil in (sealed in)' },
    'la-stop': { start: false, run: false, power: true, text: 'STOP pressed: the seal breaks and the motor stops' },
    'la-power': { start: false, run: false, power: false, text: 'Power failure and return: the seal is broken, so no restart on its own' },
  };
  let lo = 'lo-run', la = 'la-seal', stopHeld = false;
  const applyLo = () => {
    const s = LO[lo];
    tstat.userData.set(s.t); hps.userData.set(s.hp); lorK.userData.set(!s.lor); lorCoil.userData.set(s.lor);
    const run = s.t && s.hp && !s.lor;
    M1.userData.set(run);
    amp('th', s.t ? (run ? 0.9 : 0.25) : 0); amp('sb', run ? 0.9 : 0); amp('lc', s.t && s.lor ? 0.25 : 0); amp('cc', s.t ? (run ? 0.9 : 0.25) : 0);
    loHead.setText(s.text);
  };
  const applyLa = () => {
    const s = LA[la];
    stop.userData.set(la === 'la-stop'); start.userData.set(s.start);
    M2.userData.set(s.run); aux.userData.set(s.run);
    amp('lt', s.run ? 0.6 : 0); amp('ls', s.start ? 0.6 : 0); amp('la', s.run && !s.start ? 0.6 : 0); amp('lm', s.run ? 0.6 : 0); amp('pw', s.run ? 1.3 : 0);
    laHead.setText(s.text);
  };
  applyLo(); applyLa();

  const VIEWS = { all: [V(0, 0.05, 2.0), V(0, 0.03, 0)], lo: [V(a, 0.12, 1.4), V(a, 0.09, 0)], la: [V(b, 0.1, 1.4), V(b, 0.04, 0)] };
  let want = VIEWS.all, moveT = 0;
  return {
    camera: { pos: VIEWS.all[0].toArray(), target: VIEWS.all[1].toArray(), fov: 34 },
    minDistance: 0.3,
    modes: [
      { id: 'all', label: 'Both' },
      { id: 'lo-run', label: 'LOR: running' }, { id: 'lo-trip', label: 'LOR: safety trips' }, { id: 'lo-hold', label: 'LOR: safety recloses' }, { id: 'lo-reset', label: 'LOR: reset' },
      { id: 'la-start', label: 'Latch: press START' }, { id: 'la-seal', label: 'Latch: sealed in' }, { id: 'la-stop', label: 'Latch: press STOP' }, { id: 'la-power', label: 'Latch: power failure' },
    ],
    setMode(id) {
      if (id === 'all') want = VIEWS.all;
      else if (id.startsWith('lo')) { lo = id; applyLo(); want = VIEWS.lo; }
      else { la = id; applyLa(); want = VIEWS.la; }
      moveT = 1.2;
    },
    settle() { camera.position.copy(want[0]); controls.target.copy(want[1]); flow.userData.update(0.6); },
    update(dt) {
      if (moveT > 0) { const k = 1 - Math.pow(0.002, dt); camera.position.lerp(want[0], k); controls.target.lerp(want[1], k); moveT -= dt * 0.8; }
      mot.userData.fan.rotation.z += dt * (LA[la].run ? 14 : 0);
      flow.userData.update(dt);
    },
    info: {},
  };
}
