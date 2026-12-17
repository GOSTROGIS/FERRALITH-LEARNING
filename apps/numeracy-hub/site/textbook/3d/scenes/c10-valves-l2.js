// The valves of Level 2 C10, each on a short line on one bench:
//   NC solenoid      closed with the coil off, opens when the coil is energized (liquid line pump down)
//   NO solenoid      open with the coil off, closes when the coil is energized (where a failure must leave flow open)
//   check valve      cut away: flow one way lifts the ball off its seat, flow the other way seats it
//   four-way valve   cut away: the pilot shifts the slide, which joins S to one coil port while D feeds the other,
//                    swapping the roles of the indoor and outdoor coils. Ports D (from the compressor), E, S and C.
// Every valve has a flow arrow or port marking. Which coil state gives heating or cooling depends on the maker, so the
// four-way modes are named by the slide position only.
export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const phys = o => new THREE.MeshPhysicalMaterial(o);
  const m = P.mats();
  const css = hex => new THREE.Color(hex).getStyle();

  const bench = P.box(1.9, 0.04, 0.55, phys({ color: 0x8a6a4a, roughness: 0.7 }), 0.006); bench.position.set(0, -0.06, 0); scene.add(bench);
  const back = P.box(1.9, 0.6, 0.02, new THREE.MeshStandardMaterial({ color: 0xf7f4f1, roughness: 0.9 }), 0.004); back.position.set(0, 0.24, -0.27); scene.add(back);

  // flowing dots along a curve
  const flows = [];
  const flow = (pts, color) => {
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.05);
    const n = Math.max(6, Math.round(curve.getLength() / 0.025));
    const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0065, 10, 8), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.6, roughness: 0.3 }), n);
    mesh.frustumCulled = false; scene.add(mesh);
    const f = { curve, mesh, offs: Array.from({ length: n }, (_, i) => i / n), on: true, dir: 1 };
    flows.push(f); return f;
  };
  const d = new THREE.Object3D();
  const stepFlows = dt => flows.forEach(f => {
    f.mesh.visible = f.on; if (!f.on) return;
    for (let i = 0; i < f.offs.length; i++) { f.offs[i] = (f.offs[i] + dt * 0.25 * f.dir + 1) % 1; f.curve.getPointAt(f.offs[i], d.position); d.updateMatrix(); f.mesh.setMatrixAt(i, d.matrix); }
    f.mesh.instanceMatrix.needsUpdate = true;
  });
  const arrow = (x, y, z, dir = 1, w = 0.08) => {
    const a = P.decal(w, 0.03, (g, W, H) => { g.fillStyle = css(0x1a1a1a); g.beginPath(); const L = dir > 0 ? 0 : W, R = dir > 0 ? W : 0; g.moveTo(L, H * 0.38); g.lineTo(L + (R - L) * 0.68, H * 0.38); g.lineTo(L + (R - L) * 0.68, H * 0.1); g.lineTo(R, H / 2); g.lineTo(L + (R - L) * 0.68, H * 0.9); g.lineTo(L + (R - L) * 0.68, H * 0.62); g.lineTo(L, H * 0.62); g.closePath(); g.fill(); });
    a.position.set(x, y, z); scene.add(a); return a;
  };
  const line = (x0, x1, y, r = 0.0095) => { const t = P.tube([V(x0, y, 0), V(x1, y, 0)], r, m.copper); scene.add(t); };
  const coilLed = (g) => { const lm = new THREE.MeshStandardMaterial({ color: 0x333333, emissive: 0x000000 }); const l = new THREE.Mesh(new THREE.SphereGeometry(0.006, 12, 10), lm); g.add(l); return { l, set: on => lm.emissive.setHex(on ? 0x22cc44 : 0) }; };

  // ---------------------------------------------------------------- NC and NO solenoids
  const sol = (x, nc) => {
    line(x - 0.18, x - 0.1, 0.08, 0.021); line(x + 0.1, x + 0.18, 0.08, 0.021);
    const v = P.solenoidValve(); v.scale.setScalar(2.4); v.position.set(x, 0.08, 0); scene.add(v);
    arrow(x, 0.08, 0.05, 1, 0.09);
    const led = coilLed(v); led.l.position.set(0, 0.07, 0.026);
    const f = flow([V(x - 0.18, 0.08, 0.012), V(x, 0.08, 0.05), V(x + 0.18, 0.08, 0.012)], 0x2f6fd8);
    ctx.label(nc ? 'Solenoid, normally closed' : 'Solenoid, normally open', V(x, 0.38, 0.02), { cls: 'hi' });
    const st = ctx.label('', V(x, -0.0, 0.12));
    return { set: on => { const open = nc ? on : !on; f.on = open; led.set(on); st.setText(`Coil ${on ? 'ON' : 'OFF'}: ${open ? 'open' : 'closed'}`); } };
  };
  const NC = sol(-0.78, true), NO = sol(-0.38, false);
  ctx.label('Liquid line pump down', V(-0.78, -0.05, 0.12));
  ctx.label('Where a failure must leave flow open', V(-0.38, -0.05, 0.12));

  // ---------------------------------------------------------------- check valve, cut away
  const cx = 0.03, cy = 0.08;
  line(cx - 0.2, cx - 0.09, cy); line(cx + 0.09, cx + 0.2, cy);
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.17, 40, 1, true), phys({ color: 0xd3a84f, metalness: 0.6, roughness: 0.25, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }));
  shell.rotation.z = Math.PI / 2; shell.position.set(cx, cy, 0); scene.add(shell);
  [-1, 1].forEach(s => { const cap = P.cyl(0.036, 0.012, m.brass, 40); cap.rotation.z = Math.PI / 2; cap.position.set(cx + s * 0.085, cy, 0); scene.add(cap); });
  const seat = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.006, 12, 32), m.brass); seat.rotation.y = Math.PI / 2; seat.position.set(cx - 0.03, cy, 0); scene.add(seat);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.022, 28, 20), m.chrome); scene.add(ball);
  const spring = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 61 }, (_, i) => V(cx + 0.075 - i * 0.0008, cy + Math.cos(i * 0.6) * 0.014, Math.sin(i * 0.6) * 0.014))), 120, 0.0016, 6), m.steel); scene.add(spring);
  arrow(cx, cy + 0.05, 0.02, 1, 0.1);
  const fChk = flow([V(cx - 0.2, cy, 0.0), V(cx - 0.03, cy, 0), V(cx, cy + 0.026, 0.0), V(cx + 0.03, cy, 0), V(cx + 0.2, cy, 0)], 0x2f6fd8);
  const fBack = flow([V(cx + 0.2, cy, 0.0), V(cx + 0.01, cy, 0)], 0xd2181f); fBack.on = false;
  ctx.label('Check valve', V(cx, 0.38, 0.02), { cls: 'hi' });
  const chkSt = ctx.label('', V(cx, -0.0, 0.12));
  ctx.label('Arrow with the flow. Ball, piston or swing', V(cx, -0.05, 0.12));
  const setCheck = rev => {
    ball.position.set(rev ? cx - 0.012 : cx + 0.02, cy, 0);
    fChk.on = !rev; fBack.on = rev;
    chkSt.setText(rev ? 'Flow reversed: ball seated, no flow' : 'Flow with the arrow: ball lifts, flow passes');
  };

  // ---------------------------------------------------------------- four-way reversing valve, cut away
  const rx = 0.5, ry = 0.12;
  const rv = P.reversingValve(0.16, 0.022); rv.scale.setScalar(1.8); rv.position.set(rx, ry, 0); scene.add(rv);
  scene.updateMatrixWorld(true);
  const A = k => rv.localToWorld(rv.userData.anchors[k].clone());
  const pD = A('discharge'), pE = A('left'), pS = A('suction'), pC = A('right');
  [[pD, 0.1], [pE, -0.1], [pS, -0.1], [pC, -0.1]].forEach(([p, dy]) => { const t = P.tube([p, V(p.x, p.y + dy, p.z)], 0.0095 * 1.2, m.copper); scene.add(t); });
  ctx.label('D (from comp.)', V(pD.x, pD.y + 0.13, 0.02));
  ctx.label('E', V(pE.x - 0.05, pE.y - 0.03, 0.04)); ctx.label('S', V(pS.x + 0.03, pS.y - 0.035, 0.04)); ctx.label('C', V(pC.x + 0.05, pC.y - 0.03, 0.04));
  ctx.label('Four-way reversing valve', V(rx, 0.42, 0.02), { cls: 'hi' });
  const rvSt = ctx.label('', V(rx, -0.1, 0.22));
  const yIn = ry + 0.0;
  const hotA = flow([V(pD.x, pD.y + 0.1, 0.03), V(pD.x, ry + 0.01, 0.03), V(pC.x, ry + 0.0, 0.03), V(pC.x, pC.y - 0.1, 0.03)], 0xd2181f);
  const hotB = flow([V(pD.x, pD.y + 0.1, 0.03), V(pD.x, ry + 0.01, 0.03), V(pE.x, ry + 0.0, 0.03), V(pE.x, pE.y - 0.1, 0.03)], 0xd2181f);
  const sucA = flow([V(pE.x, pE.y - 0.1, 0.045), V(pE.x, yIn - 0.02, 0.045), V(pS.x, yIn - 0.02, 0.045), V(pS.x, pS.y - 0.1, 0.045)], 0x2f6fd8);
  const sucB = flow([V(pC.x, pC.y - 0.1, 0.045), V(pC.x, yIn - 0.02, 0.045), V(pS.x, yIn - 0.02, 0.045), V(pS.x, pS.y - 0.1, 0.045)], 0x2f6fd8);
  const setRv = on => {
    rv.userData.setSlide(on ? 1 : -1, true);
    hotA.on = !on; sucA.on = !on; hotB.on = on; sucB.on = on;
    rvSt.setText(on ? 'Slide shifted: D to E, C to S' : 'Slide at rest: D to C, E to S');
  };

  const head = ctx.label('', V(0, 0.52, -0.25), { cls: 'hi' });
  let coilOn = false, rev = false;
  const apply = () => { NC.set(coilOn); NO.set(coilOn); setRv(coilOn); setCheck(rev); head.setText(coilOn ? 'Coils ON' : 'Coils OFF: every valve in its normal position'); };
  apply();
  const VIEWS = { all: [V(-0.12, 0.32, 1.85), V(-0.12, 0.1, 0)] };
  return {
    camera: { pos: VIEWS.all[0].toArray(), target: VIEWS.all[1].toArray(), fov: 36 },
    minDistance: 0.25,
    modes: [{ id: 'off', label: 'Coils off' }, { id: 'on', label: 'Coils on' }],
    setMode(id) { coilOn = id === 'on'; apply(); },
    toggles: [{ id: 'rev', label: 'Reverse the flow at the check valve', on: false }],
    setToggle(id, v) { rev = v; apply(); },
    settle() { camera.position.copy(VIEWS.all[0]); controls.target.copy(VIEWS.all[1]); stepFlows(0.4); },
    update(dt) { stepFlows(dt); },
    info: {},
  };
}
