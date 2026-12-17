// Line duty and pilot duty controls from Level 2 E4, side by side on one board.
// Left: a line duty control in series with the motor. Its heavy contacts carry the full motor current, and it is rated
// in amps and horsepower. Right: a pilot duty control in series with a contactor coil. It carries only the small coil
// current and is rated in VA, while the contactor poles carry the motor current.
// The third mode shows the mistake the chapter warns about: a pilot duty control switching a motor directly, with its
// contacts arcing and burning. Dot speed follows the relative current. Values are illustrative.
import * as E from '../eparts.js';

export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const V = (x, y, z = 0.012) => new THREE.Vector3(x, y, z);
  const Z = 0.08;   // height of the contactor terminals above the board

  const brd = E.board(1.7, 0.8); scene.add(brd);
  const segs = { line: [], coil: [], load: [] };
  const w = (pts, color, kind, r) => { const mesh = E.wire(pts.map(p => V(...p)), color, r); scene.add(mesh); if (kind) segs[kind].push({ curve: mesh.userData.curve, amps: 0 }); return mesh; };
  const term = (x, y, n) => { const t = E.terminal(); t.position.set(x, y, 0.004); scene.add(t); ctx.label(n, V(x, y + 0.035, 0.02)); };

  // ---------------------------------------------------------------- left: line duty
  term(-0.72, 0.32, 'L1'); term(-0.18, 0.32, 'L2');
  const lineK = E.contact(false); lineK.scale.setScalar(1.35); lineK.position.set(-0.55, 0.16, 0); scene.add(lineK);
  const motA = E.motorFan(); motA.scale.setScalar(0.8); motA.position.set(-0.45, -0.17, 0); scene.add(motA);
  w([[-0.72, 0.32], [-0.72, 0.16], [-0.588, 0.16]], E.WIRE.black, 'line', 0.0062);
  w([[-0.512, 0.16], [-0.47, 0.16], [-0.47, -0.04], [-0.46, -0.11, 0.06]], E.WIRE.black, 'line', 0.0062);
  w([[-0.44, -0.11, 0.06], [-0.43, -0.04], [-0.18, -0.04], [-0.18, 0.32]], E.WIRE.red, 'line', 0.0062);
  const lineLab = ctx.label('Line duty control: heavy contacts carry the motor current. Rated in amps and horsepower.', V(-0.55, 0.23, 0.05));
  ctx.label('Small motor', V(-0.3, -0.2, 0.1));
  // arc at the contacts, only in the misuse mode
  const arcMat = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0 });
  const arc = new THREE.Mesh(new THREE.SphereGeometry(0.008, 16, 12), arcMat); arc.position.set(-0.55, 0.16, 0.05); scene.add(arc);
  const haloMat = new THREE.MeshBasicMaterial({ color: 0xff8a1a, transparent: true, opacity: 0, depthWrite: false });
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), haloMat); halo.position.copy(arc.position); scene.add(halo);
  const scorch = new THREE.Mesh(new THREE.CircleGeometry(0.022, 32), new THREE.MeshBasicMaterial({ color: 0x1a1512, transparent: true, opacity: 0 })); scorch.position.set(-0.55, 0.16, 0.045); scene.add(scorch);

  // ---------------------------------------------------------------- right: pilot duty
  term(0.18, 0.32, 'L1'); term(0.68, 0.32, 'L2');
  const C = E.contactor('coil'); C.position.set(0.44, 0.06, 0); scene.add(C);
  const T = Object.fromEntries(Object.entries(C.userData.terminals).map(([k, [x, y]]) => [k, [0.44 + x, 0.06 + y, Z]]));
  const pilotK = E.contact(false); pilotK.scale.setScalar(0.8); pilotK.position.set(0.27, 0.24, 0); scene.add(pilotK);
  const motB = E.motorFan(); motB.scale.setScalar(0.8); motB.position.set(0.44, -0.24, 0); scene.add(motB);
  // control: L1 -> pilot contact -> A1, A2 -> L2 (thin wire, coil current)
  w([[0.18, 0.32], [0.18, 0.24], [0.2476, 0.24]], E.WIRE.blue, 'coil', 0.0032);
  w([[0.2924, 0.24], [T.A1[0], 0.24], T.A1], E.WIRE.blue, 'coil', 0.0032);
  w([T.A2, [T.A2[0], 0.24], [0.68, 0.24], [0.68, 0.32]], E.WIRE.blue, 'coil', 0.0032);
  // load: L1 -> contactor L1 -> T1 -> motor -> T2 -> contactor L2 -> L2 (heavy wire, motor current)
  w([[0.18, 0.32], [0.18, 0.285], [T.L1[0], 0.285], T.L1], E.WIRE.black, 'load', 0.0062);
  w([[0.68, 0.32], [0.68, 0.275], [T.L2[0], 0.275], T.L2], E.WIRE.red, 'load', 0.0062);
  w([T.T1, [T.T1[0], -0.06], [0.43, -0.18, 0.06]], E.WIRE.black, 'load', 0.0062);
  w([T.T2, [T.T2[0], -0.06], [0.45, -0.18, 0.06]], E.WIRE.red, 'load', 0.0062);
  ctx.label('Pilot duty control: switches the coil only. Rated in VA.', V(0.27, 0.205, 0.05));
  ctx.label('Contactor poles carry the motor current', V(0.6, 0.03, 0.12));
  ctx.label('Motor', V(0.58, -0.26, 0.1));

  const flow = E.current([...segs.line, ...segs.coil, ...segs.load]); scene.add(flow);
  const head = ctx.label('', V(0, 0.46, 0.02), { cls: 'hi' });

  // ---------------------------------------------------------------- modes
  const TEXT = {
    run: 'Both controls closed: the line duty contacts carry the motor current, the pilot duty contacts carry only the coil current',
    off: 'Both controls open: both motors stop',
    misuse: 'Wrong: a pilot duty control switching a motor directly. Its contacts arc and burn',
  };
  const VIEWS = { run: [V(0, 0.05, 1.95), V(0, 0.03, 0)], off: [V(0, 0.05, 1.95), V(0, 0.03, 0)], misuse: [V(-0.42, 0.14, 1.3), V(-0.45, 0.06, 0)] };
  let mode = 'run', want = VIEWS.run, moveT = 0, t = 0;
  const apply = () => {
    const on = mode !== 'off';
    lineK.userData.set(on); pilotK.userData.set(on); C.userData.set(on);
    segs.line.forEach(s => { s.amps = on ? 1.4 : 0; });
    segs.coil.forEach(s => { s.amps = on ? 0.18 : 0; });
    segs.load.forEach(s => { s.amps = on ? 1.4 : 0; });
    lineLab.setText(mode === 'misuse' ? 'Pilot duty control on a motor: rated in VA only, contacts burn' : 'Line duty control: heavy contacts carry the motor current. Rated in amps and horsepower.');
    scorch.material.opacity = mode === 'misuse' ? 0.7 : 0;
    head.setText(TEXT[mode]);
  };
  apply();
  return {
    camera: { pos: VIEWS.run[0].toArray(), target: VIEWS.run[1].toArray(), fov: 34 },
    minDistance: 0.3,
    modes: [{ id: 'run', label: 'Running' }, { id: 'off', label: 'Controls open' }, { id: 'misuse', label: 'Pilot duty misused' }],
    setMode(id) { mode = id; want = VIEWS[id]; moveT = 1.2; apply(); },
    settle() { camera.position.copy(want[0]); controls.target.copy(want[1]); flow.userData.update(0.6); },
    update(dt) {
      t += dt;
      if (moveT > 0) { const k = 1 - Math.pow(0.002, dt); camera.position.lerp(want[0], k); controls.target.lerp(want[1], k); moveT -= dt * 0.8; }
      const spin = mode === 'off' ? 0 : 14;
      [motA, motB].forEach(m => { m.userData.fan.rotation.z += dt * spin; });
      const fl = mode === 'misuse' ? 0.6 + 0.4 * Math.abs(Math.sin(t * 37) * Math.sin(t * 11)) : 0; arcMat.opacity = fl; haloMat.opacity = fl * 0.45;
      flow.userData.update(dt);
    },
    info: {},
  };
}
