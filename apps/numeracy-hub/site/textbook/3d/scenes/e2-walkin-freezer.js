// The walk-in freezer control circuit, Level 2 E2, built on a trainer board rung for rung as in the 2D ladder:
// 1 timer N + box thermostat -> liquid line solenoid (LLS)
// 2 timer N + fan delay (closes cold) -> evaporator fans
// 3 timer D + defrost termination (opens warm) -> defrost heaters
// 4 defrost termination (closes warm) -> timer termination solenoid
// 5 low pressure control + oil safety / HP -> compressor contactor coil (pump down control)
// The modes step through the sequence of operation in the text: cooling, satisfied (pump down), defrost,
// termination, fan delay. Contacts open and close, energized rungs carry current dots, the heaters glow and the
// fans turn. Simplified like the 2D figure: a real unit has more devices.
import * as E from '../eparts.js';

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0.012) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const brd = E.board(2.1, 1.3, ['WALK-IN FREEZER CONTROL CIRCUIT', 'Simplified: always work from the unit wiring diagram']);
  brd.position.y = 0.65; scene.add(brd);
  const root = new THREE.Group(); scene.add(root);
  const put = (o, x, y, z = 0) => { o.position.set(x, y, z); root.add(o); return o; };
  const Lb = (t, q, cls) => { const l = ctx.label(t, V(...q), cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  const segs = [];
  const run = (pts, color, r = 0.0042) => { const w = E.wire(pts.map(p => V(p[0], p[1], p[2] ?? 0.012)), color, r); root.add(w); const s = { curve: w.userData.curve, amps: 0 }; segs.push(s); return s; };
  const bridge = pts => { const s = { curve: P.polyCurve(pts.map(p => V(...p))), amps: 0 }; segs.push(s); return s; };

  const XL = -0.9, XR = 0.9, RY = [1.02, 0.84, 0.66, 0.48, 0.3];
  put(E.supply('120 V AC control'), 0, 1.2).scale.setScalar(0.8);
  Lb('L1', [XL, 1.12, 0.04], 'lo'); Lb('L2 / N', [XR, 1.12, 0.04], 'lo');
  const railL = run([[-0.028, 1.144, 0.06], [-0.028, 1.12], [XL, 1.12], [XL, RY[4]]], E.WIRE.black, 0.0055);
  const railR = run([[XR, RY[4]], [XR, 1.12], [0.028, 1.12], [0.028, 1.144, 0.06]], E.WIRE.white, 0.0055);

  // a contact with its bridge segment
  const sw = (x, y, nc, name, below) => {
    const c = put(E.contact(nc), x, y);
    Lb(name, [x, y + (below ? -0.06 : 0.055), 0.04]);
    return { c, b: bridge([[x - 0.028, y, 0.03], [x, y, 0.036], [x + 0.028, y, 0.03]]) };
  };
  const rung = (y, parts, loadX0, loadX1) => {                     // wires between L1, the contacts and the load
    const out = []; let x = XL;
    parts.forEach(p => { out.push(run([[x, y], [p.c.position.x - 0.028, y]], E.WIRE.red)); out.push(p.b); x = p.c.position.x + 0.028; });
    out.push(run([[x, y], [loadX0, y]], E.WIRE.red));
    out.push(run([[loadX1, y], [XR, y]], E.WIRE.white));
    return out;
  };

  // defrost timer: one mechanism, three contact sets on rungs 1 to 3
  put(P.decal(0.2, 0.6, (g, W, H) => { g.fillStyle = '#' + 'dfe2e6'; g.fillRect(0, 0, W, H); g.strokeStyle = '#' + '4a4e54'; g.lineWidth = 6; g.strokeRect(3, 3, W - 6, H - 6); g.fillStyle = '#' + '1a1a1a'; g.font = 'bold ' + Math.round(W * 0.12) + 'px Arial'; g.textAlign = 'center'; g.fillText('DEFROST TIMER', W / 2, H * 0.97); }, 900), -0.6, 0.82, 0.004);
  const dial = put(P.cyl(0.05, 0.015, new THREE.MeshPhysicalMaterial({ color: 0xf4f5f6, roughness: 0.4, clearcoat: 0.5 }), 40), -0.6, 1.06, 0.02); dial.rotation.x = Math.PI / 2;
  const ptr = new THREE.Group(); ptr.position.set(-0.6, 1.06, 0.03); root.add(ptr);
  const needle = P.box(0.006, 0.045, 0.004, m.charcoal, 0.001); needle.position.y = 0.022; ptr.add(needle);
  const tN1 = sw(-0.6, RY[0] - 0.04, false, 'timer N', true);
  const tN2 = sw(-0.6, RY[1], false, 'timer N', true);
  const tD = sw(-0.6, RY[2], false, 'timer D (defrost)');
  // rung 1
  const tst = sw(-0.3, RY[0] - 0.04, false, 'box thermostat');
  const lls = put(E.coil(0.03, 0.04), 0.55, RY[0] - 0.04, 0.02);
  const llsBody = put(P.solenoidValve(), 0.66, RY[0] - 0.04, 0.03); llsBody.scale.setScalar(1.3);
  Lb('liquid line solenoid', [0.55, RY[0] + 0.03, 0.05]);
  const r1 = rung(RY[0] - 0.04, [tN1, tst], 0.52, 0.58);
  // rung 2
  const fd = sw(-0.3, RY[1], false, 'fan delay (closes cold)', true);
  const fans = [0.48, 0.66].map(x => { const f = put(E.motorFan(), x, RY[1], 0.0); f.scale.setScalar(0.6); return f; });
  Lb('evaporator fans', [0.8, RY[1] + 0.06, 0.08]);
  const r2 = rung(RY[1], [tN2, fd], 0.45, 0.69);
  // rung 3
  const dt1 = sw(-0.3, RY[2], true, 'DT (opens warm)');
  const heatM = new THREE.MeshStandardMaterial({ color: 0x5c4a42, metalness: 0.5, roughness: 0.4, emissive: 0xff3a10, emissiveIntensity: 0 });
  [0, 1, 2].forEach(i => { const rod = P.cyl(0.007, 0.26, heatM, 16); rod.rotation.z = Math.PI / 2; rod.position.set(0.57, RY[2] - 0.025 + i * 0.025, 0.03); root.add(rod); });
  Lb('defrost heaters', [0.57, RY[2] + 0.06, 0.05]);
  const r3 = rung(RY[2], [tD, dt1], 0.44, 0.7);
  // rung 4
  const dt2 = sw(-0.3, RY[3], false, 'DT (closes warm)');
  const term = put(E.coil(0.03, 0.04), 0.55, RY[3], 0.02);
  Lb('timer termination solenoid', [0.55, RY[3] + 0.06, 0.05]);
  const r4 = rung(RY[3], [dt2], 0.52, 0.58);
  // rung 5
  const lpc = sw(-0.3, RY[4], false, 'low pressure control', true);
  const os = sw(-0.02, RY[4], true, 'oil safety, HP', true);
  const K = put(E.contactor('120 V coil'), 0.55, RY[4] + 0.02); K.scale.setScalar(0.8);
  Lb('compressor contactor', [0.75, RY[4] + 0.1, 0.1]);
  const r5 = rung(RY[4], [lpc, os], 0.49, 0.61);
  [['1', RY[0] - 0.04], ['2', RY[1]], ['3', RY[2]], ['4', RY[3]], ['5', RY[4]]].forEach(([n, y]) => Lb(n, [XL - 0.07, y, 0.04], 'lo'));

  const flow = E.current(segs, { k: 0.3, size: 0.0045 }); root.add(flow);
  const state = Lb('', [0, 1.38, 0.06], 'hi');
  const coilT = Lb('', [0.2, 0.12, 0.05]);

  // the sequence of operation from the text
  const SEQ = {
    cooling: { tN: 1, tst: 1, fdC: 1, warm: 0, lpc: 1, dial: 0, coil: 'Coil cold', msg: '1 Cooling: the thermostat opens the LLS, the LPC closes and the compressor runs. The coil is cold, so the fans run' },
    satisfied: { tN: 1, tst: 0, fdC: 1, warm: 0, lpc: 1, dial: 0.3, coil: 'Coil cold', msg: '2 Satisfied: the LLS closes, and the compressor pumps the low side down until the LPC cuts out' },
    defrost: { tN: 0, tst: 1, fdC: 1, warm: 0, lpc: 0, dial: 1.2, coil: 'Coil warming under the heaters', msg: '3 Defrost: timer N opens and timer D closes. LLS shut, compressor pumped down, fans off, heaters on' },
    terminate: { tN: 0, tst: 1, fdC: 0, warm: 1, lpc: 0, dial: 1.6, coil: 'Coil warm: frost cleared', msg: '4 Termination: the warm coil opens DT to the heaters and closes DT to the termination solenoid, which returns the timer' },
    fandelay: { tN: 1, tst: 1, fdC: 0, warm: 0, lpc: 1, dial: 2.0, coil: 'Coil cooling, still too warm for the fans', msg: '5 Fan delay: the LLS opens and the compressor starts, but the fan delay keeps the fans off until the coil is cold' },
  };
  let s = SEQ.cooling, fanSpd = 1, heat = 0;
  const solve = () => {
    const tD_ = !s.tN;
    tN1.c.userData.set(!!s.tN); tN2.c.userData.set(!!s.tN); tD.c.userData.set(tD_);
    tst.c.userData.set(!!s.tst); fd.c.userData.set(!!s.fdC); dt1.c.userData.set(!s.warm); dt2.c.userData.set(!!s.warm);
    lpc.c.userData.set(!!s.lpc); os.c.userData.set(true);
    const on = [s.tN && s.tst, s.tN && s.fdC, tD_ && !s.warm, s.warm, s.lpc];
    [r1, r2, r3, r4, r5].forEach((r, i) => r.forEach(seg => { seg.amps = on[i] ? 0.8 : 0; }));
    const any = on.some(Boolean); railL.amps = railR.amps = any ? 1.2 : 0;
    lls.userData.set(!!on[0]); term.userData.set(!!on[3]); K.userData.set(!!on[4]);
    s._fans = on[1] ? 1 : 0; s._heat = on[2] ? 1 : 0;
    ptr.rotation.z = -s.dial;
    state.setText(s.msg); coilT.setText(s.coil);
  };
  const S = {
    camera: { pos: [0.05, 0.68, 2.05], target: [0.0, 0.68, 0], fov: 40 },
    modes: [{ id: 'cooling', label: '1 Cooling' }, { id: 'satisfied', label: '2 Pump down' }, { id: 'defrost', label: '3 Defrost' }, { id: 'terminate', label: '4 Termination' }, { id: 'fandelay', label: '5 Fan delay' }],
    setMode(id) { s = SEQ[id]; solve(); },
    legend: [[E.AMP, 'Current']],
    settle() { fanSpd = s._fans; heat = s._heat; heatM.emissiveIntensity = heat * 1.6; },
    update(dt) {
      fanSpd += (s._fans - fanSpd) * Math.min(1, dt * 1.5); heat += (s._heat - heat) * Math.min(1, dt * 1.2);
      fans.forEach(f => f.userData.fan.userData.spin(dt, 1100 * fanSpd));
      heatM.emissiveIntensity = heat * 1.6;
      flow.userData.update(dt);
    },
    info: {},
  };
  solve();
  return S;
}
