// Voltage testing a 24 V control circuit, matching worked example 2 in E2.
// R -> thermostat Y contact -> high pressure switch (HPS) -> contactor coil -> C.
// The meter leads move to the device you choose. Readings come from node potentials:
// a node joined to R through closed contacts sits at 24 V, a node joined to C through closed contacts
// or through the coil sits at 0 V, and a node joined to neither is floating.
import * as E from '../eparts.js';

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0.012) => new THREE.Vector3(x, y, z);
  const phys = o => new THREE.MeshPhysicalMaterial(o);
  const m = P.mats();

  const brd = E.board(1.5, 0.95, ['VOLTAGE TESTING', 'Measure across each device in a 24 V control circuit']);
  brd.position.y = 0.48; scene.add(brd);
  const root = new THREE.Group(); scene.add(root);
  const segs = [];
  const run = (pts, color) => { const w = E.wire(pts.map(p => V(p[0], p[1], p[2] ?? 0.012)), color, 0.0034); root.add(w); const s = { curve: w.userData.curve, amps: 0 }; segs.push(s); return s; };
  const bridge = pts => { const s = { curve: P.polyCurve(pts.map(p => V(...p))), amps: 0 }; segs.push(s); return s; };
  const put = (o, x, y, z = 0) => { o.position.set(x, y, z); root.add(o); return o; };
  const L = (t, q, cls) => ctx.label(t, V(...q), { cls });

  // ---------------------------------------------------------------- 24 V transformer
  const xf = put(P.box(0.12, 0.14, 0.07, phys({ color: 0x5a5f66, metalness: 0.7, roughness: 0.45 }), 0.006), -0.56, 0.58, 0.035);
  const np = P.nameplate(['24 V', 'Transformer'], 0.09, 0.04); np.position.set(-0.56, 0.6, 0.071); root.add(np);
  const TR = [-0.53, 0.68], TC = [-0.53, 0.48];
  put(E.terminal(), TR[0], TR[1], 0.07); put(E.terminal(), TC[0], TC[1], 0.07);
  L('R', [-0.49, 0.69, 0.08]); L('C', [-0.49, 0.47, 0.08]);

  // ---------------------------------------------------------------- devices on the rung
  const yR = 0.72;
  const ty = put(E.contact(false), -0.25, yR); L('Thermostat Y contact', [-0.25, yR + 0.06, 0.04]);
  const hps = put(E.contact(true), 0.02, yR);
  const hb = put(P.box(0.06, 0.07, 0.04, m.charcoal, 0.006), 0.02, yR + 0.075, 0.02);
  root.add(P.tube([V(0.02, yR + 0.11, 0.03), V(0.02, yR + 0.15, 0.03), V(0.12, yR + 0.15, 0.03)], 0.0025, m.copperWarm, { bend: 0.02 }));
  L('High pressure switch (HPS)', [0.02, yR + 0.18, 0.05]);
  const K = put(E.contactor('24 V coil'), 0.36, 0.6); K.scale.setScalar(0.9);
  const kt = K.userData.terminals;
  const A1 = [0.36 + kt.A1[0] * 0.9, 0.6 + kt.A1[1] * 0.9], A2 = [0.36 + kt.A2[0] * 0.9, 0.6 + kt.A2[1] * 0.9];
  L('Contactor coil', [0.36, 0.47, 0.1]);

  const w = {};
  w.a = run([[TR[0], TR[1], 0.07], [TR[0] + 0.04, TR[1], 0.03], [-0.4, yR], [-0.278, yR]], E.WIRE.red);
  w.y = bridge([[-0.278, yR, 0.03], [-0.25, yR, 0.035], [-0.222, yR, 0.03]]);
  w.b = run([[-0.222, yR], [-0.008, yR]], E.WIRE.yellow);
  w.h = bridge([[-0.008, yR, 0.03], [0.02, yR, 0.035], [0.048, yR, 0.03]]);
  w.c = run([[0.048, yR], [0.2, yR], [0.2, 0.75], [A1[0], 0.75], [A1[0], A1[1], 0.07]], E.WIRE.yellow);
  w.k = bridge([[A1[0], A1[1], 0.08], [0.36, 0.66, 0.09], [A2[0], A2[1], 0.08]]);
  w.d = run([[A2[0], A2[1], 0.07], [A2[0], 0.4], [TC[0] + 0.04, 0.4], [TC[0] + 0.04, TC[1], 0.03], [TC[0], TC[1], 0.07]], E.WIRE.blue);
  const flowG = E.current(segs, { k: 0.3, size: 0.0036 }); root.add(flowG);

  // ---------------------------------------------------------------- the meter and its leads
  const meter = new THREE.Group(); put(meter, -0.15, 0.25, 0.03);
  meter.add(P.box(0.11, 0.18, 0.035, phys({ color: 0xf0b400, roughness: 0.45, clearcoat: 0.4 }), 0.012));
  const face = P.box(0.085, 0.15, 0.006, m.charcoal, 0.006); face.position.z = 0.018; meter.add(face);
  const lcd = P.box(0.07, 0.04, 0.004, new THREE.MeshStandardMaterial({ color: 0xa9bba4, roughness: 0.35 }), 0.002); lcd.position.set(0, 0.045, 0.022); meter.add(lcd);
  const dial = P.cyl(0.024, 0.01, m.plastic, 40); dial.rotation.x = Math.PI / 2; dial.position.set(0, -0.015, 0.024); meter.add(dial);
  const jackR = V(0.025, -0.06, 0.03).add(meter.position), jackB = V(-0.025, -0.06, 0.03).add(meter.position);
  const reading = L('', [-0.15, 0.36, 0.08], 'hi');
  const probe = (col) => {
    const g = new THREE.Group(); root.add(g);
    const body = P.cyl(0.006, 0.07, phys({ color: col, roughness: 0.4, clearcoat: 0.4 }), 16); body.position.y = 0.045; g.add(body);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.003, 0.014, 12), m.chrome); tip.rotation.x = Math.PI; tip.position.y = 0.004; g.add(tip);
    g.rotation.x = 1.94;             // the probe points into the board from in front and below
    return g;
  };
  const pR = probe(0xc21a1a), pB = probe(0x1c1c1e);
  let leadR = null, leadB = null;
  const leadMatR = E.wireMat(0xc21a1a), leadMatB = E.wireMat(0x1c1c1e);
  const relead = () => {
    [leadR, leadB].forEach(l => { if (l) { root.remove(l); l.geometry.dispose(); } });
    const mk = (jack, pr, mat) => {
      pr.updateMatrixWorld(); const top = pr.localToWorld(V(0, 0.082, 0));
      const mid = jack.clone().lerp(top, 0.5).add(V(0, -0.06, 0.16));
      const back = pr.localToWorld(V(0, 0.13, 0));
      const curve = new THREE.CatmullRomCurve3([jack, jack.clone().add(V(0, -0.04, 0.03)), mid, back, top]);
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, 0.0032, 8), mat); mesh.castShadow = true; root.add(mesh); return mesh;
    };
    leadR = mk(jackR, pR, leadMatR); leadB = mk(jackB, pB, leadMatB);
  };

  // probe points for each test
  const at = {
    rc: [[TR[0], TR[1], 0.08], [TC[0], TC[1], 0.08]],
    y: [[-0.278, yR, 0.035], [-0.222, yR, 0.035]],
    hps: [[-0.008, yR, 0.035], [0.048, yR, 0.035]],
    coil: [[A1[0], A1[1], 0.085], [A2[0], A2[1], 0.085]],
  };
  // node of each probe point: 0 = R, 1 = between Y and HPS, 2 = A1, 3 = C
  const nodes = { rc: [0, 3], y: [0, 1], hps: [1, 2], coil: [2, 3] };
  const names = { rc: 'R to C at the transformer', y: 'across the thermostat Y contact', hps: 'across the HPS', coil: 'across the contactor coil' };

  let call = true, trip = true, test = 'hps';
  const solve = () => {
    const closed = [call, !trip];                    // contacts between nodes 0-1 and 1-2
    const toR = new Set([0]); if (closed[0]) { toR.add(1); if (closed[1]) toR.add(2); }
    const toC = new Set([3, 2]); if (closed[1]) { toC.add(1); if (closed[0]) toC.add(0); }
    const complete = toR.has(2);
    const pot = n => (complete ? (n <= 2 ? 24 : 0) : toR.has(n) ? 24 : toC.has(n) ? 0 : null);
    const [a, b] = nodes[test].map(pot);
    const amps = complete ? 1 : 0;
    Object.values(w).forEach(s => { s.amps = amps; });
    ty.userData.set(call); hps.userData.set(!trip); K.userData.set(complete);
    const v = a === null || b === null ? null : Math.abs(a - b);
    reading.setText('Meter ' + names[test] + ': ' + (v === null ? 'about 0 V (one side is floating)' : v.toFixed(0) + ' V'));
    const [p1, p2] = at[test];
    pR.position.set(p1[0], p1[1], p1[2]); pB.position.set(p2[0], p2[1], p2[2]);
    relead();
  };
  solve();

  return {
    camera: { pos: [0.2, 0.62, 1.42], target: [-0.02, 0.5, 0], fov: 38 },
    modes: [{ id: 'rc', label: 'R to C' }, { id: 'y', label: 'Thermostat' }, { id: 'hps', label: 'HPS' }, { id: 'coil', label: 'Coil' }],
    setMode(id) { test = id; solve(); },
    toggles: [{ id: 'call', label: 'Calling for cooling', on: true }, { id: 'trip', label: 'HPS tripped', on: true }],
    setToggle(id, on) { if (id === 'call') call = on; if (id === 'trip') trip = on; solve(); },
    legend: [[E.AMP, 'Current flows only when every contact is closed']],
    update(dt) { flowG.userData.update(dt); },
    info: {},
  };
}
