// Three-wire start-stop control with a holding (seal-in) contact, built on a trainer board.
// Control rung, left to right: L1, overload contact (NC), STOP (NC), START (NO) with the M auxiliary
// contact (NO) in parallel, contactor coil M, back to the neutral.
// Power: a separate 240 V supply feeds the motor through the M main contacts.
// The logic is live: the coil is energized when STOP and the overload are closed and either START is held
// or the auxiliary contact is already closed. Once the coil pulls in, the auxiliary contact holds it in.
import * as E from '../eparts.js';

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0.012) => new THREE.Vector3(x, y, z);

  const brd = E.board(1.5, 0.95, ['START-STOP CONTROL', 'Three-wire control with a holding contact']);
  brd.position.y = 0.48; scene.add(brd);
  const root = new THREE.Group(); scene.add(root);
  const segs = [];
  const run = (pts, color, z = 0.012) => {
    const w = E.wire(pts.map(p => V(p[0], p[1], p[2] ?? z)), color); root.add(w);
    const s = { curve: w.userData.curve, amps: 0 }; segs.push(s); return s;
  };
  const bridge = (pts) => { const s = { curve: P.polyCurve(pts.map(p => V(...p))), amps: 0 }; segs.push(s); return s; };
  const put = (o, x, y, z = 0) => { o.position.set(x, y, z); root.add(o); return o; };

  // ---------------------------------------------------------------- control supply and rails
  const yR = 0.62, yA = 0.53;
  put(E.supply('120 V AC'), 0, 0.84);
  const c = {};
  c.l1 = run([[-0.035, 0.77, 0.078], [-0.035, 0.73, 0.078], [-0.035, 0.72], [-0.62, 0.72], [-0.62, yR], [-0.528, yR]], E.WIRE.black);
  const ol = put(E.contact(true), -0.5, yR);
  c.ol = bridge([[-0.528, yR, 0.012], [-0.5, yR, 0.02], [-0.472, yR, 0.012]]);
  c.r1 = run([[-0.472, yR], [-0.37, yR]], E.WIRE.red);
  const stop = put(E.pushbutton('red', 'STOP'), -0.33, yR);
  c.stop = bridge([[-0.37, yR, 0.03], [-0.33, yR, 0.03], [-0.29, yR, 0.03]]);
  c.r2 = run([[-0.29, yR], [-0.2, yR]], E.WIRE.red);
  c.r3 = run([[-0.2, yR], [-0.15, yR]], E.WIRE.red);
  const start = put(E.pushbutton('green', 'START'), -0.11, yR);
  c.start = bridge([[-0.15, yR, 0.03], [-0.11, yR, 0.03], [-0.07, yR, 0.03]]);
  c.r4 = run([[-0.07, yR], [-0.02, yR]], E.WIRE.red);
  // holding contact branch under START
  c.s1 = run([[-0.2, yR], [-0.2, yA], [-0.138, yA]], E.WIRE.red);
  const aux = put(E.contact(false), -0.11, yA);
  c.aux = bridge([[-0.138, yA, 0.012], [-0.11, yA, 0.02], [-0.082, yA, 0.012]]);
  c.s2 = run([[-0.082, yA], [-0.02, yA], [-0.02, yR]], E.WIRE.red);
  // to the coil, through it, and back on the white neutral
  const K = put(E.contactor(), 0.25, 0.5);
  const T = K.userData.terminals;
  const tp = k => [0.25 + T[k][0], 0.5 + T[k][1]];
  c.r5 = run([[-0.02, yR], [0.1, yR], [0.1, 0.65], [tp('A1')[0], 0.65], [tp('A1')[0], tp('A1')[1], 0.08]], E.WIRE.red);
  c.coil = bridge([[tp('A1')[0], tp('A1')[1], 0.085], [0.25, 0.54, 0.1], [tp('A2')[0], tp('A2')[1], 0.085]]);
  c.n = run([[tp('A2')[0], tp('A2')[1], 0.08], [tp('A2')[0], 0.65], [0.62, 0.65], [0.62, 0.72], [0.035, 0.72], [0.035, 0.73, 0.078], [0.035, 0.77, 0.078]], E.WIRE.white);

  // ---------------------------------------------------------------- power circuit
  put(E.supply('240 V AC'), 0.6, 0.3);
  const p = {};
  p.a = run([[0.565, 0.23, 0.078], [0.565, 0.18, 0.078], [0.565, 0.16, 0.024], [0.46, 0.16, 0.024], [0.46, 0.8, 0.024], [tp('L1')[0], 0.8, 0.024], [tp('L1')[0], tp('L1')[1], 0.08]], E.WIRE.black);
  p.b = run([[0.635, 0.23, 0.078], [0.635, 0.13, 0.078], [0.635, 0.11, 0.03], [0.5, 0.11, 0.03], [0.5, 0.76, 0.03], [tp('L2')[0], 0.76, 0.03], [tp('L2')[0], tp('L2')[1], 0.08]], E.WIRE.red);
  p.ma = bridge([[tp('L1')[0], tp('L1')[1], 0.09], [tp('T1')[0], tp('T1')[1], 0.09]]);
  p.mb = bridge([[tp('T2')[0], tp('T2')[1], 0.09], [tp('L2')[0], tp('L2')[1], 0.09]]);
  const mot = put(E.motorFan(), -0.25, 0.22);
  p.c = run([[tp('T1')[0], tp('T1')[1], 0.08], [tp('T1')[0], 0.3], [-0.24, 0.3], [-0.24, 0.29, 0.06]], E.WIRE.black);
  p.d = run([[-0.26, 0.29, 0.06], [-0.26, 0.33], [tp('T2')[0], 0.33], [tp('T2')[0], tp('T2')[1], 0.08]], E.WIRE.red);
  p.b.curve = new P.Reversed(p.b.curve);   // the second line carries the return

  const flowG = E.current(segs, { k: 0.5 }); root.add(flowG);

  // ---------------------------------------------------------------- labels
  const L = (t, q, cls) => ctx.label(t, V(...q), { cls });
  L('Overload (NC)', [-0.5, yR + 0.05, 0.04]);
  L('Holding contact M (NO)', [-0.11, yA - 0.04, 0.04]);
  L('Coil M', [0.25, 0.63, 0.12]);
  L('Main contacts M', [0.25, 0.37, 0.1]);
  L('Motor', [-0.4, 0.3, 0.1]);
  const st = L('', [0.0, 0.13, 0.06], 'hi');

  let startHeld = false, stopHeld = false, olTrip = false, sealed = false, speed = 0;
  const solve = () => {
    const path = !stopHeld && !olTrip;
    const coil = path && (startHeld || sealed);
    sealed = coil;
    const ia = coil ? 1 : 0;
    const viaStart = coil && startHeld, viaSeal = coil && aux.userData.closed;
    c.l1.amps = c.ol.amps = c.r1.amps = c.stop.amps = c.r2.amps = c.r5.amps = c.coil.amps = c.n.amps = ia;
    const split = (viaStart ? 1 : 0) + (viaSeal ? 1 : 0) || 1;
    c.r3.amps = c.start.amps = c.r4.amps = viaStart ? ia / split : 0;
    c.s1.amps = c.aux.amps = c.s2.amps = viaSeal ? ia / split : 0;
    Object.values(p).forEach(s => { if (s.curve) s.amps = coil ? 1.6 : 0; });
    K.userData.set(coil);
    aux.userData.set(coil); aux.userData.closed = coil;
    ol.userData.set(!olTrip);
    start.userData.set(startHeld); stop.userData.set(stopHeld);
    st.setText(olTrip ? 'Overload tripped: the control rung is open, the coil drops out and the motor stops.'
      : stopHeld ? 'STOP pressed: the rung opens, coil M drops out, the holding contact opens.'
      : coil && startHeld ? 'START held: coil M pulls in. The holding contact closes beside START.'
      : coil ? 'Running: START released, the holding contact keeps coil M energized.'
      : 'Stopped. Press START to energize coil M.');
    return coil;
  };
  aux.userData.closed = false;
  let running = solve();

  return {
    camera: { pos: [0.3, 0.68, 1.5], target: [0.0, 0.47, 0], fov: 38 },
    toggles: [
      { id: 'start', label: 'Hold START', on: false },
      { id: 'stop', label: 'Hold STOP', on: false },
      { id: 'ol', label: 'Trip the overload', on: false },
    ],
    setToggle(id, on) { if (id === 'start') startHeld = on; if (id === 'stop') stopHeld = on; if (id === 'ol') olTrip = on; running = solve(); },
    modes: [{ id: 'stopped', label: 'Stopped' }, { id: 'running', label: 'Running' }],
    setMode(id) { startHeld = false; stopHeld = false; olTrip = false; sealed = id === 'running'; aux.userData.closed = sealed; running = solve(); },
    legend: [[E.AMP, 'Conventional current']],
    update(dt) {
      speed += ((running ? 1 : 0) - speed) * Math.min(1, dt * (running ? 1.2 : 0.5));
      mot.userData.fan.userData.spin(dt, 1100 * speed);
      flowG.userData.update(dt);
    },
    settle() { speed = running ? 1 : 0; },
    info: {},
  };
}
