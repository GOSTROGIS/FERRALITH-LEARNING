// Flooded condenser head pressure control on an air cooled condensing unit, at full scale in metres. Hot gas from the
// compressor enters the top of a single circuit condenser and condenses on its way down. A holdback valve at the
// condenser outlet feeds the receiver, and a bypass valve can send hot gas from the discharge line straight to the
// receiver. On a warm day the holdback valve stays open, the condenser drains, and only the bottom pass holds liquid.
// On a cold day the holdback valve closes down as head pressure falls, liquid backs up and floods the lower passes so
// fewer tubes are left for condensing, and the bypass valve opens to keep receiver pressure up. Colours follow the
// book: orange red hot gas, red condensing, deep red high pressure liquid.
export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const ease = x => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
  const ST = P.STATE;

  // ---------------------------------------------------------------- pad and frame
  const pad = P.box(3.2, 0.1, 2.0, new THREE.MeshStandardMaterial({ color: 0xa9a59d, roughness: 0.95 }), 0.02); pad.position.set(0.4, -0.05, 0.2); scene.add(pad);
  const frameM = new THREE.MeshPhysicalMaterial({ color: 0xd9d6cf, roughness: 0.5, clearcoat: 0.5 });
  const base = P.box(2.1, 0.06, 0.9, m.galv, 0.006); base.position.set(0.4, 0.03, 0.05); scene.add(base);

  // ---------------------------------------------------------------- condenser coil, fan behind, frame posts
  const COND = new THREE.Group(); COND.position.set(0, 0.85, 0); scene.add(COND);
  const PASSES = 12;
  const coil = P.finCoil({ w: 1.0, h: 0.6, d: 0.05, rows: 1, passes: PASSES, fpi: 10, tubeR: 0.0048 }); COND.add(coil);
  [-0.56, 0.56].forEach(x => { const p = P.box(0.04, 0.95, 0.04, frameM, 0.005); p.position.set(x, -0.33, -0.05); COND.add(p); });
  const shroud = P.box(1.14, 0.7, 0.02, frameM, 0.006); shroud.position.set(0, 0.3, -0.2); COND.add(shroud);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.02, 12, 64), m.charcoal); ring.position.set(0, 0.3, -0.19); COND.add(ring);
  const fan = P.propFan({ r: 0.24, blades: 4 }); fan.position.set(0, 0.3, -0.15); COND.add(fan);
  const guard = P.fanGuard(0.26); guard.position.set(0, 0.3, -0.22); COND.add(guard);
  const top = P.box(1.14, 0.02, 0.26, frameM, 0.005); top.position.set(0, 0.66, -0.09); COND.add(top);
  scene.updateMatrixWorld(true);
  const circ = coil.userData.circuit.map(p => coil.localToWorld(p.clone()));

  // per pass overlay showing what the refrigerant inside each pass is doing
  const passMat = st => new THREE.MeshStandardMaterial({ color: ST[st].color, emissive: ST[st].color, emissiveIntensity: st === 'hl' ? 0.45 : 0.8, roughness: 0.35, transparent: true, opacity: st === 'hl' ? 0.95 : 0.7, depthTest: false });
  const mats = { hg: passMat('hg'), hc: passMat('hc'), hl: passMat('hl') };
  const passes = [];
  for (let i = 0; i < PASSES; i++) {
    const a = circ[2 * i], b = circ[2 * i + 1];
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.0062, 0.0062, a.distanceTo(b) - 0.04, 14), mats.hc);
    t.position.copy(a).add(b).multiplyScalar(0.5).add(V(0, 0, 0.001)); t.rotation.z = Math.PI / 2; t.renderOrder = 9; scene.add(t); passes.push(t);
  }
  const level = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.003, 0.08), new THREE.MeshBasicMaterial({ color: 0xffbc00, transparent: true, opacity: 0.85, depthTest: false })); level.renderOrder = 10; scene.add(level);

  // ---------------------------------------------------------------- compressor and receiver
  const COMP = P.hermeticCompressor(); COMP.position.set(1.25, 0.06, 0.15); scene.add(COMP);
  const REC = P.receiver(0.55, 0.075); REC.position.set(0.25, 0.17, 0.32); scene.add(REC);
  scene.updateMatrixWorld(true);
  const disch = COMP.localToWorld(COMP.userData.anchors.discharge.clone());
  const recIn = REC.localToWorld(REC.userData.anchors.inlet.clone()), recOut = REC.localToWorld(REC.userData.anchors.outlet.clone());

  // ---------------------------------------------------------------- valves
  const brass = m.brass;
  const holdback = () => {                                             // angle style pressure regulator with a bonnet and adjusting cap
    const g = new THREE.Group();
    const body = P.box(0.06, 0.055, 0.05, brass, 0.008); g.add(body);
    const bonnet = P.cyl(0.024, 0.06, brass, 32); bonnet.position.y = 0.055; g.add(bonnet);
    const cap = P.hexNut(0.02, 0.025, brass); cap.position.y = 0.1; g.add(cap);
    const tag = P.nameplate(['HOLDBACK', 'opens on rise of', 'inlet pressure'], 0.06, 0.035); tag.position.set(0, 0.0, 0.0255); g.add(tag);
    return g;
  };
  const bypass = () => {                                               // bypass valve with a charged dome
    const g = new THREE.Group();
    const body = P.box(0.055, 0.05, 0.05, brass, 0.008); g.add(body);
    const neck = P.cyl(0.012, 0.03, brass, 20); neck.position.y = 0.04; g.add(neck);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.032, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2), m.chrome); dome.position.y = 0.055; g.add(dome);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.003, 8, 40), m.chrome); rim.rotation.x = Math.PI / 2; rim.position.y = 0.055; g.add(rim);
    const tag = P.nameplate(['BYPASS', 'dome charged'], 0.05, 0.03); tag.position.set(0, 0, 0.0255); g.add(tag);
    return g;
  };
  const HB = holdback(); HB.position.set(0.72, 0.62, 0.1); scene.add(HB);
  const BP = bypass(); BP.position.set(0.98, 0.95, 0.32); scene.add(BP);

  // ---------------------------------------------------------------- piping
  const R = 0.0095, RL = 0.0079;
  const tube = (pts, r, bend = 0.05) => { const t = P.tube(pts, r, m.copper, { bend, radial: 18 }); scene.add(t); return t; };
  const inlet = circ[0].clone().add(V(0.03, 0, 0)), outlet = circ[circ.length - 1].clone().add(V(0.03, 0, 0));
  const tee = V(1.25, 1.3, 0.15);
  const dLine = tube([disch, V(disch.x, 1.62, disch.z), V(inlet.x + 0.12, 1.62, disch.z), V(inlet.x + 0.12, inlet.y, inlet.z), inlet], R, 0.06);
  const dTee = P.cyl(R + 0.003, 0.05, m.copperWarm, 18); dTee.position.copy(tee); dTee.rotation.x = 0; scene.add(dTee);
  const hbIn = HB.position.clone().add(V(0, 0.0, 0)), hbOut = HB.position.clone().add(V(0, -0.028, 0));
  const cLine = tube([outlet, V(outlet.x + 0.07, outlet.y, outlet.z), V(0.86, outlet.y, 0.1), V(0.86, 0.62, 0.1), V(0.752, 0.62, 0.1)], RL, 0.04);
  const hLine = tube([hbOut, V(0.72, 0.42, 0.1), V(recIn.x + 0.25, 0.42, recIn.z), V(recIn.x, 0.42, recIn.z), recIn], RL, 0.05);
  const bpIn = BP.position.clone().add(V(0.028, 0, 0)), bpOut = BP.position.clone().add(V(0, -0.025, 0));
  const bLine1 = tube([tee, V(tee.x, tee.y, 0.32), V(tee.x, bpIn.y, 0.32), bpIn], RL, 0.05);
  const bLine2 = tube([bpOut, V(BP.position.x, 0.5, 0.32), V(recIn.x + 0.06, 0.5, recIn.z), V(recIn.x + 0.06, 0.42, recIn.z)], RL, 0.05);
  const lLine = tube([recOut, V(recOut.x, recOut.y + 0.08, recOut.z), V(-0.35, recOut.y + 0.08, recOut.z), V(-0.75, recOut.y + 0.08, recOut.z)], RL, 0.05);
  const sg = P.sightGlass(RL + 0.002); sg.position.set(-0.45, recOut.y + 0.08, recOut.z); scene.add(sg);

  // ---------------------------------------------------------------- refrigerant flow
  const fl = segs => { const f = P.flow(segs.map(([t, s]) => ({ curve: t.userData.curve, state: s, r: R })), { speed: 0.4, size: 0.0055 }); scene.add(f); return f; };
  const always = fl([[dLine, 'hg'], [cLine, 'hl'], [hLine, 'hl'], [lLine, 'hl']]);
  const byp = fl([[bLine1, 'hg'], [bLine2, 'hg']]);

  // ---------------------------------------------------------------- weather
  const snowN = 220, snow = new THREE.InstancedMesh(new THREE.SphereGeometry(0.008, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.4 }), snowN); scene.add(snow);
  const sp = Array.from({ length: snowN }, (_, i) => [((i * 97) % 300) / 100 - 1.1, ((i * 61) % 230) / 100, ((i * 43) % 160) / 100 - 0.4]);
  const sd = new THREE.Object3D();
  const sun = new THREE.PointLight(0xffd27a, 0, 8); sun.position.set(-1.5, 3, 2); scene.add(sun);

  // ---------------------------------------------------------------- labels
  const Lb = (t, p, cls) => ctx.label(t, V(...p), cls ? { cls } : {});
  const lab = {
    cond: Lb('condenser', [-0.3, 1.58, 0.05]),
    liquid: Lb('backed up liquid', [-0.72, 0.95, 0.05], 'hi'),
    rec: Lb('receiver', [0.05, 0.05, 0.42]),
    hb: Lb('', [0.6, 0.72, 0.15]),
    bp: Lb('', [1.15, 1.06, 0.35]),
    hot: Lb('hot gas from compressor', [1.45, 1.7, 0.15]),
    txv: Lb('liquid to the TXV', [-0.7, 0.36, 0.32], 'lo'),
  };
  const state = Lb('', [-0.75, 1.95, 0], 'hi');

  // ---------------------------------------------------------------- modes and pose
  const MODES = { warm: 0, cold: 1 };
  let mode = 'cold', tt = 0, t0 = 0, cur = 1;
  const OFF = { warm: 0, cold: 0 };
  const pose = dt => {
    const target = MODES[mode];
    cur += (target - cur) * Math.min(1, dt * 1.5);
    const flooded = Math.round(1 + cur * 6);                              // passes from the bottom holding liquid
    const lvl = 1 + cur * 6;
    passes.forEach((p, i) => { const fromBottom = PASSES - i; p.material = fromBottom <= flooded ? mats.hl : i < 3 ? mats.hg : mats.hc; });
    const yTopLiquid = circ[2 * (PASSES - Math.ceil(lvl))].y + 0.025;
    level.position.set(0, yTopLiquid, 0.03); level.visible = cur > 0.3;
    lab.liquid.position.set(-0.72, (yTopLiquid + circ[circ.length - 1].y) / 2, 0.05); lab.liquid.visible = cur > 0.3;
    always.userData.update(dt); byp.userData.update(dt); byp.visible = cur > 0.5; bLine2.material = m.copper;
    fan.userData.spin(dt, 900);
    snow.visible = cur > 0.5;
    if (snow.visible) { for (let i = 0; i < snowN; i++) { sp[i][1] -= dt * 0.25; sp[i][0] += Math.sin(tt * 0.7 + i) * dt * 0.03; if (sp[i][1] < 0) sp[i][1] += 2.3; sd.position.set(...sp[i]); sd.updateMatrix(); snow.setMatrixAt(i, sd.matrix); } snow.instanceMatrix.needsUpdate = true; }
    sun.intensity = (1 - cur) * 6;
    lab.hb.setText(cur > 0.5 ? 'holdback valve throttling: liquid backs up' : 'holdback valve open: condenser drains');
    lab.bp.setText(cur > 0.5 ? 'bypass open: hot gas to the receiver' : 'bypass closed');
    state.setText(cur > 0.5 ? 'Cold day: liquid floods the lower passes, so fewer tubes condense and head pressure rises'
      : 'Warm day: the whole coil condenses, only the bottom pass holds liquid');
  };
  const S = {
    camera: { pos: [0.95, 1.45, 3.5], target: [0.35, 0.85, 0.1], fov: 34 },
    minDistance: 0.3,
    modes: [{ id: 'cold', label: 'Cold day' }, { id: 'warm', label: 'Warm day' }],
    setMode(id) { mode = id; t0 = tt; cur = MODES[id]; pose(0); },
    phase(t) { const d = Math.max(0, Math.min(0.1, t - tt)); tt = t; pose(d); },
    update(dt) { tt += dt; pose(dt); },
    info: {},
  };
  for (let i = 0; i < 20; i++) pose(0.05);
  return S;
}
