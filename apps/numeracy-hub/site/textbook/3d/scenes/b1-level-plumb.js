// Reading a spirit level. Each vial is a curved glass tube of liquid with an air bubble that floats to the high end, so
// the bubble sits centred between the lines only when that vial's axis is horizontal. The vial along the length checks
// level, the vial across the end checks plumb. The bubbles here are worked out from the level's real tilt every frame.
// Level: a condensing unit pad is shimmed until the bubble centres. Plumb: a riser is brought plumb against the
// vertical vial, with a plumb bob hanging beside it as the same check over a long drop. Check: the level is read, turned
// end for end on the same spot and read again, and the two readings match when the level is true.
import * as L from '../lab.js';

export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const ease = x => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
  const DEG = Math.PI / 180;

  // ---------------------------------------------------------------- the level
  const LV = new THREE.Group();
  const LEN = 0.6, H = 0.062, T = 0.028;
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-LEN / 2, -H / 2); bodyShape.lineTo(LEN / 2, -H / 2); bodyShape.lineTo(LEN / 2, H / 2); bodyShape.lineTo(-LEN / 2, H / 2); bodyShape.closePath();
  const rr = (x0, y0, x1, y1, r) => { const p = new THREE.Path(); p.moveTo(x0 + r, y0); p.lineTo(x1 - r, y0); p.quadraticCurveTo(x1, y0, x1, y0 + r); p.lineTo(x1, y1 - r); p.quadraticCurveTo(x1, y1, x1 - r, y1); p.lineTo(x0 + r, y1); p.quadraticCurveTo(x0, y1, x0, y1 - r); p.lineTo(x0, y0 + r); p.quadraticCurveTo(x0, y0, x0 + r, y0); return p; };
  const WIN_C = [-0.05, -0.017, 0.05, 0.017], WIN_E = [-0.262, -0.024, -0.218, 0.024];
  bodyShape.holes.push(rr(...WIN_C, 0.006), rr(...WIN_E, 0.006));
  const paint = new THREE.MeshPhysicalMaterial({ color: 0xffbc00, metalness: 0.35, roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.15 });
  const body = L.extrude(bodyShape, T, paint, { bevel: 0.0015 }); LV.add(body);
  const alu = new THREE.MeshPhysicalMaterial({ color: 0xc9ced3, metalness: 1, roughness: 0.26 });
  const edge = P.box(LEN - 0.004, 0.004, T + 0.004, alu, 0.001); edge.position.y = -H / 2 - 0.002; LV.add(edge);     // milled working face
  [-1, 1].forEach(s => { const cap = P.box(0.018, H + 0.006, T + 0.006, new THREE.MeshPhysicalMaterial({ color: 0x1c1d20, roughness: 0.7 }), 0.004); cap.position.x = s * (LEN / 2 + 0.006); LV.add(cap); });
  const glassM = new THREE.MeshPhysicalMaterial({ color: 0xf2f7f2, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.32, clearcoat: 1, depthWrite: false });
  const liquidM = new THREE.MeshPhysicalMaterial({ color: 0xc7e23c, roughness: 0.15, transparent: true, opacity: 0.62, emissive: 0x3a4a00, emissiveIntensity: 0.25, depthWrite: false });
  const bubbleM = new THREE.MeshPhysicalMaterial({ color: 0xfdfdf5, roughness: 0.05, clearcoat: 1, emissive: 0x4a4a40, emissiveIntensity: 0.4 });
  const lineM = new THREE.MeshBasicMaterial({ color: 0x111111 });
  const VR = 0.0068, K = 0.016 / (1.2 * DEG);   // vial radius and length, bubble travel per radian
  const backM = new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.8 });
  const makeVial = (pos, axis, VL) => {
    const g = new THREE.Group(); g.position.copy(pos); LV.add(g);
    if (axis === 'y') g.rotation.z = Math.PI / 2;                               // vial's own x is its axis
    const back = P.box(VL + 0.004, 0.026, 0.002, backM, 0.001); back.position.z = -0.01; g.add(back);
    const glass = new THREE.Mesh(new THREE.CapsuleGeometry(VR, VL - 2 * VR, 8, 24), glassM); glass.rotation.z = Math.PI / 2; g.add(glass);
    const liquid = new THREE.Mesh(new THREE.CapsuleGeometry(VR * 0.88, VL - 2 * VR, 8, 24), liquidM); liquid.rotation.z = Math.PI / 2; g.add(liquid);
    [-1, 1].forEach(s => { const ln = new THREE.Mesh(new THREE.TorusGeometry(VR + 0.0003, 0.00045, 6, 32), lineM); ln.rotation.y = Math.PI / 2; ln.position.x = s * 0.0085; g.add(ln); });
    const bubble = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), bubbleM); bubble.scale.set(0.0068, 0.0042, 0.0042); g.add(bubble);
    const holder = new THREE.Group(); [-1, 1].forEach(s => { const c = P.cyl(VR + 0.0016, 0.004, alu, 20); c.rotation.z = Math.PI / 2; c.position.x = s * (VL / 2 + 0.001); holder.add(c); }); g.add(holder);
    return { g, bubble, lim: VL / 2 - 0.009, axisLocal: axis === 'y' ? V(0, 1, 0) : V(1, 0, 0) };
  };
  const vials = [makeVial(V(0, 0, 0), 'x', 0.07), makeVial(V(-0.24, 0, 0), 'y', 0.042)];
  const wv = new THREE.Vector3(), q = new THREE.Quaternion();
  const readVials = () => {
    LV.updateWorldMatrix(true, false); LV.getWorldQuaternion(q);
    return vials.map(v => {
      wv.copy(v.axisLocal).applyQuaternion(q);
      const tilt = Math.asin(Math.max(-1, Math.min(1, wv.y)));                   // the vial's high end is where the bubble goes
      const off = Math.max(-v.lim, Math.min(v.lim, K * tilt));
      v.bubble.position.x = off; return off;
    });
  };

  // ---------------------------------------------------------------- shared ground
  const ground = P.box(1.8, 0.02, 1.2, new THREE.MeshStandardMaterial({ color: 0x5f6a55, roughness: 0.95 }), 0.002); ground.position.y = -0.01; scene.add(ground);
  const labels = { level: [], plumb: [], check: [] };
  const Lb = (mode, t, p, cls, parent) => { const l = ctx.label(t, V(...p), cls ? { cls } : {}); if (parent) { parent.add(l); l.position.set(...p); } labels[mode].push(l); return l; };

  // ---------------------------------------------------------------- LEVEL: shimming a condensing unit pad
  const levelG = new THREE.Group(); scene.add(levelG);
  const gravel = P.box(1.3, 0.03, 0.8, new THREE.MeshStandardMaterial({ color: 0x6f6a62, roughness: 1 }), 0.004); gravel.position.y = 0.015; levelG.add(gravel);
  const PW = 0.9, PH = 0.07, PD = 0.55;
  const SH = 0.017;                                                              // the right end already rests on a shim this thick
  const pivot = new THREE.Group(); pivot.position.set(PW / 2, 0.03 + SH, 0); levelG.add(pivot);
  const shimR = P.box(0.12, SH, 0.12, new THREE.MeshStandardMaterial({ color: 0x3a3c40, roughness: 0.6 }), 0.001); shimR.position.set(PW / 2 - 0.07, 0.03 + SH / 2, 0.12); levelG.add(shimR);
  const concrete = new THREE.MeshStandardMaterial({ color: 0xa6a299, roughness: 0.92 });
  const pad = P.box(PW, PH, PD, concrete, 0.006); pad.position.set(-PW / 2, PH / 2, 0); pivot.add(pad);
  const unit = new THREE.Group(); unit.position.set(-PW / 2 + 0.12, PH, -0.12); pivot.add(unit); unit.scale.setScalar(0.8);
  const cab = P.box(0.46, 0.34, 0.34, new THREE.MeshPhysicalMaterial({ color: 0xc9c2ae, metalness: 0.3, roughness: 0.45, clearcoat: 0.4 }), 0.008); cab.position.set(0, 0.19, 0); unit.add(cab);
  const grille = new THREE.Mesh(new THREE.CircleGeometry(0.12, 48), new THREE.MeshStandardMaterial({ color: 0x2e3034, roughness: 0.6 })); grille.rotation.x = -Math.PI / 2; grille.position.set(0, 0.361, 0); unit.add(grille);
  [-1, 1].forEach(s => [-1, 1].forEach(t => { const foot = P.box(0.05, 0.02, 0.05, m.rubber, 0.004); foot.position.set(s * 0.19, 0.01, t * 0.13); unit.add(foot); }));
  const shimShape = new THREE.Shape(); shimShape.moveTo(0, 0); shimShape.lineTo(0.16, 0); shimShape.lineTo(0.16, 0.002); shimShape.lineTo(0, 0.022); shimShape.closePath();
  const shim = L.extrude(shimShape, 0.12, new THREE.MeshStandardMaterial({ color: 0x3a3c40, roughness: 0.6 })); levelG.add(shim);
  const lvOnPad = new THREE.Group(); lvOnPad.position.set(-PW / 2 + 0.06, PH + 0.002 + H / 2, 0.2); pivot.add(lvOnPad);
  const lvState = Lb('level', '', [-0.3, 0.3, 0.2], 'hi');
  Lb('level', 'horizontal vial', [0.0, 0.04, 0.03], null, lvOnPad);
  Lb('level', 'shim under the low side', [-0.53, 0.05, 0.12], 'lo');
  const poseLevel = c => {
    const ins = ease((c - 1.2) / 3.2);
    const th = 1.1 * DEG * (1 - ins);
    pivot.rotation.z = th;                                                       // the left end sits low until shimmed
    shim.position.set(-PW / 2 - 0.2 + 0.16 * ins, 0.03, 0.12);
    shim.rotation.z = 0;
    const [h] = readVials();
    lvState.setText(Math.abs(h) < 0.0015 ? 'Bubble centred between the lines: the pad is level' : 'Bubble runs to the high end: shim the low side');
  };

  // ---------------------------------------------------------------- PLUMB: a riser against the vertical vial
  const plumbG = new THREE.Group(); scene.add(plumbG);
  const wall = P.box(1.2, 1.1, 0.04, new THREE.MeshStandardMaterial({ color: 0xe4e0d8, roughness: 0.9 }), 0.003); wall.position.set(0, 0.55, -0.12); plumbG.add(wall);
  const RTOP = 0.92;
  const riserPiv = new THREE.Group(); riserPiv.position.set(0, RTOP, 0); plumbG.add(riserPiv);
  const riser = P.cyl(0.021, 0.86, m.copper, 40); riser.position.y = -0.43; riserPiv.add(riser);
  const clampM = new THREE.MeshPhysicalMaterial({ color: 0x9aa1a8, metalness: 0.9, roughness: 0.3 });
  const strap = y => { const g = new THREE.Group(); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.004, 10, 40), clampM); ring.rotation.x = Math.PI / 2; g.add(ring); const arm = P.box(0.012, 0.012, 0.1, clampM, 0.002); arm.position.z = -0.065; g.add(arm); g.position.y = y; return g; };
  const topStrap = strap(RTOP - 0.05); plumbG.add(topStrap);
  const botStrap = strap(0.16); plumbG.add(botStrap);
  const lvOnRiser = new THREE.Group(); riserPiv.add(lvOnRiser);
  lvOnRiser.position.set(0.021 + H / 2 + 0.003, -0.45, 0); lvOnRiser.rotation.z = -Math.PI / 2;      // working face against the pipe
  const bobTop = V(0.3, 1.0, -0.02), bobLen = 0.78;
  const bobPiv = new THREE.Group(); bobPiv.position.copy(bobTop); plumbG.add(bobPiv);
  const string = new THREE.Mesh(new THREE.CylinderGeometry(0.0009, 0.0009, bobLen, 6), new THREE.MeshStandardMaterial({ color: 0xd2181f })); string.position.y = -bobLen / 2; bobPiv.add(string);
  const bob = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.012, 0.022], [0.016, 0.034], [0.012, 0.044], [0.004, 0.05], [0.004, 0.056], [0, 0.056]].map(([r, y]) => new THREE.Vector2(r, y)), 36), m.brass);
  bob.position.y = -bobLen - 0.056; bobPiv.add(bob);
  const bracket = P.box(0.05, 0.012, 0.1, clampM, 0.002); bracket.position.set(bobTop.x, bobTop.y + 0.006, bobTop.z - 0.04); plumbG.add(bracket);
  const plState = Lb('plumb', '', [-0.32, 0.98, 0], 'hi');
  Lb('plumb', 'vertical vial', [0.034, 0, 0.02], null, vials[1].g);
  Lb('plumb', 'plumb bob: the same check over a long drop', [0.32, 0.18, 0], 'lo');
  const posePlumb = c => {
    const fix = ease((c - 1.2) / 3);
    const th = 1.3 * DEG * (1 - fix);
    riserPiv.rotation.z = th;
    botStrap.position.x = Math.sin(th) * (RTOP - 0.16);
    bobPiv.rotation.z = 0.02 * Math.sin(c * 2.6) * Math.exp(-c * 0.6);          // the bob settles on the vertical
    const [, v] = readVials();
    plState.setText(Math.abs(v) < 0.0015 ? 'Bubble centred in the vertical vial: the riser is plumb' : 'Move the bottom bracket until the bubble centres');
  };

  // ---------------------------------------------------------------- CHECK: end for end on the same spot
  const checkG = new THREE.Group(); scene.add(checkG);
  const benchTop = P.box(0.9, 0.04, 0.4, new THREE.MeshPhysicalMaterial({ color: 0x9a6b43, roughness: 0.6, clearcoat: 0.3 }), 0.004);
  const benchPiv = new THREE.Group(); benchPiv.position.set(0, 0.12, 0); checkG.add(benchPiv);
  benchTop.position.y = -0.02; benchPiv.add(benchTop);
  [-1, 1].forEach(s => { const leg = P.box(0.05, 0.1, 0.3, m.charcoal, 0.004); leg.position.set(s * 0.36, 0.05, 0); checkG.add(leg); });
  const spot = new THREE.Group(); benchPiv.add(spot);
  const marks = [-1, 1].map(s => { const mk = P.box(0.003, 0.0008, 0.05, new THREE.MeshStandardMaterial({ color: 0x111111 }), 0.0003); mk.position.set(s * (LEN / 2 + 0.004), 0.0004, 0); benchPiv.add(mk); return mk; });
  const lvOnBench = new THREE.Group(); spot.add(lvOnBench); lvOnBench.position.y = H / 2 + 0.004;
  const ckState = Lb('check', '', [-0.2, 0.3, 0], 'hi');
  Lb('check', 'pencil marks at each end', [-LEN / 2 - 0.02, 0.12, 0.04], 'lo');
  const reading1 = Lb('check', 'first reading', [0, 0.27, 0]);
  const poseCheck = c => {
    benchPiv.rotation.z = 0.35 * DEG;                                            // the bench is not quite level, which is fine
    const lift = ease((c - 2.2) / 0.7) * (1 - ease((c - 4.4) / 0.7));
    const turn = ease((c - 2.9) / 1.4);
    spot.position.y = 0.06 * lift; spot.rotation.y = Math.PI * turn;
    reading1.visible = c < 2.4;
    readVials();
    ckState.setText(c < 2.2 ? 'Read the bubble against the lines' : c < 5.1 ? 'Turn it end for end on the same marks' : 'Same reading both ways: the level is true');
  };

  // ---------------------------------------------------------------- modes
  let mode = 'level', tt = 0, t0 = 0, want = null, moveT = 0;
  const OFF = { level: 0.9, plumb: 0.6, check: 0.2 };
  const PER = { level: 7, plumb: 7, check: 7.5 };
  const VIEWS = {
    level: { pos: V(-0.12, 0.52, 1.5), target: V(-0.22, 0.07, 0.14) },
    plumb: { pos: V(0.78, 0.88, 1.75), target: V(0.08, 0.52, 0) },
    check: { pos: V(0.26, 0.46, 1.0), target: V(0, 0.13, 0) },
  };
  const homes = { level: lvOnPad, plumb: lvOnRiser, check: lvOnBench };
  const setMode = id => {
    mode = id; t0 = tt; want = VIEWS[id]; moveT = 1.2;
    levelG.visible = id === 'level'; plumbG.visible = id === 'plumb'; checkG.visible = id === 'check';
    homes[id].add(LV);
    for (const k of Object.keys(labels)) labels[k].forEach(l => (l.visible = k === id));
    pose();
  };
  const pose = () => {
    const c = (tt - t0 + OFF[mode]) % PER[mode];
    if (mode === 'level') poseLevel(c); else if (mode === 'plumb') posePlumb(c); else poseCheck(c);
  };
  const S = {
    camera: { pos: VIEWS.level.pos.toArray(), target: VIEWS.level.target.toArray(), fov: 34 },
    minDistance: 0.15,
    modes: [{ id: 'level', label: 'Level' }, { id: 'plumb', label: 'Plumb' }, { id: 'check', label: 'End for end check' }],
    setMode,
    phase(t) { tt = t; pose(); },
    update(dt) {
      tt += dt; pose();
      if (moveT > 0 && want) { const k = 1 - Math.pow(0.0015, dt); camera.position.lerp(want.pos, k); controls.target.lerp(want.target, k); moveT -= dt * 0.8; }
    },
    settle() { if (want) { camera.position.copy(want.pos); controls.target.copy(want.target); } },
    info: {},
  };
  setMode('level'); want = null;
  return S;
}
