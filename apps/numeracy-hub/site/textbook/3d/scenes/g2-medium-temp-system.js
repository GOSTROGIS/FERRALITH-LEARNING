// An air cooled walk-in cooler system and its accessories, at full scale in metres, with the front wall of the box left
// off. The condensing unit outside holds the condenser, compressor with suction and discharge service valves, receiver
// with king valve, filter drier, sight glass and the dual LPC / HPC pressure control. The liquid line runs through the
// wall to a solenoid valve and the TXV on the unit cooler, and the suction line returns. The scene runs the pump down
// cycle the text describes: cooling with the solenoid open, pump down after the thermostat is satisfied until the low
// pressure control stops the compressor, then the off cycle with the evaporator fans still running and the frost
// melting off the coil. Lamps show the thermostat call, the solenoid coil and the LPC contacts.
export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const ease = x => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
  const css = hex => new THREE.Color(hex).getStyle();

  // ---------------------------------------------------------------- ground, walk-in box with the front wall off
  const ground = P.box(7, 0.1, 4.2, new THREE.MeshStandardMaterial({ color: 0xa9a59d, roughness: 0.95 }), 0.02); ground.position.set(-0.4, -0.05, 0.3); scene.add(ground);
  const panelM = new THREE.MeshPhysicalMaterial({ color: 0xf2f1ec, roughness: 0.55, clearcoat: 0.3 });
  const X0 = -2.7, X1 = -0.4, Z0 = -1.0, Z1 = 1.0, H = 2.25, T = 0.1;
  const wall = (w, h, d, x, y, z) => { const b = P.box(w, h, d, panelM, 0.01); b.position.set(x, y, z); scene.add(b); return b; };
  wall(X1 - X0, H, T, (X0 + X1) / 2, H / 2, Z0 - T / 2);
  wall(T, H, Z1 - Z0 + T, X0 - T / 2, H / 2, (Z0 + Z1) / 2);
  wall(T, H, Z1 - Z0 + T, X1 + T / 2, H / 2, (Z0 + Z1) / 2);
  const fl = P.box(X1 - X0 + 0.2, 0.08, Z1 - Z0 + 0.1, new THREE.MeshStandardMaterial({ color: 0xc9ccd0, roughness: 0.7 }), 0.01); fl.position.set((X0 + X1) / 2, 0.04, 0); scene.add(fl);
  const roofStrip = P.box(X1 - X0 + 0.2, T, 0.5, panelM, 0.01); roofStrip.position.set((X0 + X1) / 2, H + T / 2, Z0 + 0.2); scene.add(roofStrip);
  [X0 - T / 2, X1 + T / 2].forEach(x => { const c = P.box(T + 0.02, H + 0.02, 0.02, new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.6, roughness: 0.4 }), 0.004); c.position.set(x, H / 2, Z1 + 0.06); scene.add(c); });
  // shelving and product
  const shelf = new THREE.Group(); shelf.position.set(-2.2, 0.08, -0.25); scene.add(shelf);
  [0.3, 0.75, 1.2].forEach(y => { const s = P.box(0.8, 0.02, 0.45, m.chrome, 0.004); s.position.y = y; shelf.add(s);
    for (let i = 0; i < 3; i++) { const crate = P.box(0.22, 0.24, 0.32, new THREE.MeshPhysicalMaterial({ color: [0x2e6fd8, 0xffbc00, 0x6aa84f][(i + Math.round(y * 4)) % 3], roughness: 0.6 }), 0.01); crate.position.set(-0.26 + i * 0.26, y + 0.13, 0); shelf.add(crate); } });
  [-0.38, 0.38].forEach(x => [-0.2, 0.2].forEach(z => { const p = P.cyl(0.012, 1.5, m.chrome, 12); p.position.set(x, 0.75, z); shelf.add(p); }));

  // ---------------------------------------------------------------- unit cooler on the back wall
  const UC = new THREE.Group(); UC.position.set(-1.35, 1.82, -0.78); scene.add(UC);
  const ucCase = new THREE.MeshPhysicalMaterial({ color: 0xe8e6e1, roughness: 0.45, clearcoat: 0.5 });
  const ucBody = P.box(1.05, 0.34, 0.38, ucCase, 0.01); UC.add(ucBody);
  const ucCoil = P.finCoil({ w: 0.9, h: 0.28, d: 0.06, rows: 2, passes: 6, fpi: 6 }); ucCoil.position.set(0, -0.14, -0.08); UC.add(ucCoil);
  const frost = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.28), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, transparent: true, opacity: 0.0, emissive: 0xdde8ff, emissiveIntensity: 0.15 })); frost.position.set(0, 0, -0.045); UC.add(frost);
  const ucFans = [];
  [-0.25, 0.25].forEach(x => { const hole = new THREE.Mesh(new THREE.CircleGeometry(0.13, 40), new THREE.MeshStandardMaterial({ color: 0x1c1d20 })); hole.position.set(x, 0, 0.1905); UC.add(hole);
    const f = P.propFan({ r: 0.12, blades: 4 }); f.position.set(x, 0, 0.16); UC.add(f); ucFans.push(f);
    const g = P.fanGuard(0.13); g.position.set(x, 0, 0.2); UC.add(g); });
  const pan = P.box(1.07, 0.03, 0.42, ucCase, 0.006); pan.position.set(0, -0.185, 0.0); UC.add(pan);
  const drain = P.tube([[0.45, -0.2, -0.1], [0.45, -0.3, -0.1], [0.55, -0.4, -0.17]], 0.012, new THREE.MeshStandardMaterial({ color: 0xe6e6e6, roughness: 0.5 }), { bend: 0.04 }); UC.add(drain);
  const ucTag = P.nameplate(['UNIT COOLER', 'medium temperature', 'off cycle defrost'], 0.12, 0.05); ucTag.position.set(-0.4, 0.11, 0.1905); UC.add(ucTag);

  // ---------------------------------------------------------------- thermostat in the box
  const TS = new THREE.Group(); TS.position.set(X0 + 0.005, 1.45, 0.3); TS.rotation.y = Math.PI / 2; scene.add(TS);
  const tsBody = P.box(0.09, 0.13, 0.04, new THREE.MeshPhysicalMaterial({ color: 0xf5f5f2, roughness: 0.4, clearcoat: 0.6 }), 0.01); tsBody.position.z = 0.02; TS.add(tsBody);
  const tsFace = P.decal(0.07, 0.05, (g, W, Hh) => { g.fillStyle = css(0x1b1c1f); g.fillRect(0, 0, W, Hh); g.fillStyle = css(0x99c8ee); g.font = 'bold ' + Math.round(Hh * 0.42) + 'px Arial'; g.fillText('T-STAT', W * 0.1, Hh * 0.62); }); tsFace.position.set(0, 0.02, 0.0405); TS.add(tsFace);
  const lamp = (parent, x, y, z) => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.008, 14, 10), new THREE.MeshStandardMaterial({ color: 0x34d058, emissive: 0x34d058, emissiveIntensity: 0.9 })); l.position.set(x, y, z); parent.add(l); return l; };
  const tsLamp = lamp(TS, 0, -0.035, 0.041);

  // ---------------------------------------------------------------- condensing unit outside
  const CU = new THREE.Group(); CU.position.set(1.0, 0, -0.1); scene.add(CU);
  const cuBase = P.box(1.7, 0.08, 0.95, m.galv, 0.008); cuBase.position.y = 0.04; CU.add(cuBase);
  const frameM = new THREE.MeshPhysicalMaterial({ color: 0x8a9096, roughness: 0.5, metalness: 0.3, clearcoat: 0.4 });
  const cCoil = P.finCoil({ w: 1.2, h: 0.7, d: 0.05, rows: 1, passes: 10, fpi: 10 }); cCoil.position.set(0.15, 0.12, -0.4); CU.add(cCoil);
  const shroud = P.box(1.34, 0.82, 0.02, frameM, 0.006); shroud.position.set(0.15, 0.5, -0.47); CU.add(shroud);
  const cFan = P.propFan({ r: 0.28, blades: 4 }); cFan.position.set(0.15, 0.47, -0.52); CU.add(cFan);
  const cGuard = P.fanGuard(0.3); cGuard.position.set(0.15, 0.47, -0.56); CU.add(cGuard);
  [-0.55, 0.85].forEach(x => { const p = P.box(0.04, 0.84, 0.04, frameM, 0.004); p.position.set(x, 0.5, -0.4); CU.add(p); });
  const cuTop = P.box(1.4, 0.02, 0.2, frameM, 0.004); cuTop.position.set(0.15, 0.93, -0.45); CU.add(cuTop);
  const COMP = P.hermeticCompressor(); COMP.position.set(0.55, 0.08, 0.12); CU.add(COMP);
  const REC = P.receiver(0.45, 0.07); REC.position.set(-0.2, 0.17, 0.25); CU.add(REC);
  const king = P.serviceValve(0.0079); king.position.copy(REC.userData.anchors.outlet).add(V(-0.2, 0.17, 0.25)).add(V(0.02, 0.02, 0)); CU.add(king);
  const kTag = P.nameplate(['KING VALVE'], 0.04, 0.012); kTag.position.copy(king.position).add(V(0, -0.035, 0.021)); CU.add(kTag);
  // suction and discharge service valves on the compressor
  const sSV = P.serviceValve(0.011); sSV.position.copy(COMP.userData.anchors.suction).add(COMP.position).add(V(-0.05, 0, 0)); sSV.rotation.y = Math.PI; CU.add(sSV);
  const dSV = P.serviceValve(0.0079); dSV.position.copy(COMP.userData.anchors.discharge).add(COMP.position).add(V(0, 0.03, 0)); dSV.rotation.z = Math.PI / 2; CU.add(dSV);
  // dual pressure control
  const PC = new THREE.Group(); PC.position.set(-0.55, 0.62, -0.32); CU.add(PC);
  const pcBody = P.box(0.12, 0.14, 0.07, new THREE.MeshPhysicalMaterial({ color: 0x5a5f66, roughness: 0.45, clearcoat: 0.5 }), 0.008); PC.add(pcBody);
  const pcFace = P.decal(0.1, 0.06, (g, W, Hh) => { g.fillStyle = css(0xffbc00); g.fillRect(0, 0, W, Hh); g.fillStyle = css(0x1a1a1a); g.font = 'bold ' + Math.round(Hh * 0.3) + 'px Arial'; g.fillText('LPC', W * 0.12, Hh * 0.45); g.fillText('HPC', W * 0.58, Hh * 0.45); g.font = Math.round(Hh * 0.18) + 'px Arial'; g.fillText('low', W * 0.14, Hh * 0.8); g.fillText('high', W * 0.6, Hh * 0.8); }, 2600);
  pcFace.position.set(0, 0.025, 0.0355); PC.add(pcFace);
  const lpcLamp = lamp(PC, -0.025, -0.035, 0.036), hpcLamp = lamp(PC, 0.025, -0.035, 0.036);
  scene.updateMatrixWorld(true);
  const W = (o, p) => o.localToWorld(p.clone());

  // ---------------------------------------------------------------- piping
  const RS = 0.0111, RL = 0.0079;
  const tube = (pts, r, bend = 0.05) => { const t = P.tube(pts, r, m.copper, { bend, radial: 16 }); scene.add(t); return t; };
  const cIn = W(cCoil, cCoil.userData.inlet).add(V(0.03, 0, 0)), cOut = W(cCoil, cCoil.userData.outlet).add(V(0.03, 0, 0));
  const dsv = W(CU, dSV.position.clone().add(V(0, 0.07, 0))), ssv = W(CU, sSV.position.clone().add(V(-0.07, 0, 0)));
  const recIn = W(REC, REC.userData.anchors.inlet), kOut = W(king, king.userData.anchors.out);
  const discharge = tube([dsv, V(dsv.x, 1.05, dsv.z), V(cIn.x + 0.14, 1.05, dsv.z), V(cIn.x + 0.14, cIn.y, cIn.z), cIn], RL, 0.06);
  const condOut = tube([cOut, V(cOut.x + 0.1, cOut.y, cOut.z), V(cOut.x + 0.1, 0.42, cOut.z), V(recIn.x, 0.42, recIn.z), recIn], RL, 0.05);
  // liquid line: king valve, filter drier, sight glass, through the wall, solenoid, TXV
  const fdA = V(kOut.x + 0.05, kOut.y, kOut.z), fdC = V(kOut.x + 0.2, kOut.y, kOut.z);
  const fd = P.filterDrier(0.17, 0.028); fd.rotation.z = Math.PI / 2; fd.position.copy(fdC).add(V(0.12, 0, 0)); scene.add(fd);
  const sgP = V(fdC.x + 0.36, kOut.y, kOut.z);
  const sg = P.sightGlass(RL + 0.002); sg.position.copy(sgP); scene.add(sg);
  const ucW = p => W(UC, p);
  const txvBody = P.txv(); txvBody.position.copy(ucW(V(0.62, 0.02, -0.08))); scene.add(txvBody);
  const txvIn = W(txvBody, txvBody.userData.anchors.inlet);
  const solP = V(-0.85, txvIn.y + 0.1, txvIn.z + 0.25);
  const sol = P.solenoidValve(); sol.position.copy(solP); scene.add(sol);
  const liq1 = tube([kOut, fdA, V(fdC.x + 0.02, kOut.y, kOut.z)], RL, 0.03);
  const liq2 = tube([V(fdC.x + 0.22, kOut.y, kOut.z), V(sgP.x - 0.03, kOut.y, kOut.z)], RL, 0.03);
  const wallY = 1.98, wallZL = solP.z;
  const liq3 = tube([V(sgP.x + 0.03, kOut.y, kOut.z), V(sgP.x + 0.12, kOut.y, kOut.z), V(sgP.x + 0.12, kOut.y, 0.55), V(-0.2, kOut.y, 0.55), V(-0.2, wallY, 0.55), V(-0.2, wallY, wallZL), V(X1 + 0.15, wallY, wallZL), V(solP.x + 0.06, wallY, wallZL), V(solP.x + 0.045, solP.y, solP.z)], RL, 0.06);
  const liq4 = tube([V(solP.x - 0.045, solP.y, solP.z), V(txvIn.x - 0.25, solP.y, solP.z), V(txvIn.x - 0.12, txvIn.y, txvIn.z + 0.1), V(txvIn.x - 0.06, txvIn.y, txvIn.z), txvIn], RL, 0.05);
  const evOut = ucW(V(0.53, -0.06, -0.15));
  const suct = tube([evOut, V(evOut.x + 0.2, evOut.y, evOut.z), V(X1 + 0.1, evOut.y, evOut.z), V(-0.1, evOut.y, evOut.z), V(-0.1, 0.42, evOut.z), V(-0.1, 0.42, ssv.z + 0.25), V(ssv.x - 0.15, 0.42, ssv.z + 0.25), V(ssv.x - 0.15, ssv.y, ssv.z), ssv], RS, 0.07);
  const blb = P.bulb(); blb.position.copy(V(evOut.x + 0.12, evOut.y + RS + 0.009, evOut.z)); scene.add(blb);
  const capT = P.tube([W(txvBody, txvBody.userData.anchors.capStart), W(txvBody, txvBody.userData.anchors.capStart).add(V(0.05, 0.05, 0.02)), blb.position.clone().add(V(-0.04, 0.03, 0.02))], 0.0018, m.copper, { bend: 0.03, radial: 8 }); scene.add(capT);
  // pressure control capillaries to the suction and discharge lines
  const pcW = W(CU, PC.position);
  scene.add(P.tube([pcW.clone().add(V(-0.03, -0.07, 0)), V(pcW.x - 0.03, 0.42, pcW.z), V(-0.1, 0.42, pcW.z), V(-0.1, 0.42, -0.2)], 0.0018, m.copper, { bend: 0.04, radial: 8 }));
  scene.add(P.tube([pcW.clone().add(V(0.03, 0.07, 0)), V(pcW.x + 0.03, 1.05, pcW.z), V(dsv.x - 0.1, 1.05, pcW.z), V(dsv.x - 0.1, 1.05, dsv.z)], 0.0018, m.copper, { bend: 0.04, radial: 8 }));
  // wall sleeves
  [[V(X1 + T / 2, wallY, wallZL), 0.025], [V(X1 + T / 2, evOut.y, evOut.z), 0.03]].forEach(([p, r]) => { const s = P.cyl(r, T + 0.04, new THREE.MeshStandardMaterial({ color: 0x4a4e54, roughness: 0.6 }), 24); s.rotation.z = Math.PI / 2; s.position.copy(p); scene.add(s); });

  // ---------------------------------------------------------------- refrigerant, air and water
  const flow = (segs) => { const f = P.flow(segs.map(([t, s, r]) => ({ curve: t.userData.curve, state: s, r: r || RL })), { speed: 0.4, size: 0.0055 }); scene.add(f); return f; };
  const fHot = flow([[discharge, 'hg']]), fLiqA = flow([[condOut, 'hl'], [liq1, 'hl'], [liq2, 'hl'], [liq3, 'hl']]), fLiqB = flow([[liq4, 'hl']]), fSuc = flow([[suct, 'lv', RS]]);
  const air = P.airStream({ from: ucW(V(0, 0, 0.25)), to: ucW(V(0, -1.2, 1.4)), spread: [0.5, 0.25], n: 90, color: 0x9fd3ff, size: 0.012, speed: 0.6 }); scene.add(air);
  const drips = new THREE.InstancedMesh(new THREE.SphereGeometry(0.006, 8, 6), new THREE.MeshStandardMaterial({ color: 0x9fd3ff, emissive: 0x6fb4ff, emissiveIntensity: 0.4, transparent: true, opacity: 0.85 }), 12); scene.add(drips);
  const dripStart = W(UC, V(0.55, -0.42, -0.17)), dd = new THREE.Object3D();

  // ---------------------------------------------------------------- labels
  const Lb = (t, p, cls) => ctx.label(t, p.isVector3 ? p : V(...p), cls ? { cls } : {});
  const lab = {
    box: Lb('WALK-IN COOLER', [-1.55, 2.45, -0.8], 'lo'),
    cu: Lb('CONDENSING UNIT', [1.15, 1.15, -0.45], 'lo'),
    evap: Lb('evaporator (unit cooler)', ucW(V(-0.55, 0.3, 0.2))),
    cond: Lb('condenser', [1.15, 0.95, -0.35]),
    comp: Lb('compressor', [1.6, 0.6, 0.15]),
    svc: Lb('service valves', [1.9, 0.25, 0.1]),
    rec: Lb('receiver', [0.7, 0.12, 0.45]),
    king: Lb('king valve', W(king, V(0, 0.05, 0)).add(V(-0.05, 0.08, 0.05))),
    fd: Lb('filter drier', fd.position.clone().add(V(0, -0.08, 0.05))),
    sg: Lb('sight glass', sgP.clone().add(V(0.05, 0.08, 0.05))),
    sol: Lb('', solP.clone().add(V(-0.25, -0.28, 0.3))),
    txv: Lb('TXV with its bulb on the suction line', txvIn.clone().add(V(-0.05, 0.36, 0.3))),
    pc: Lb('', pcW.clone().add(V(-0.2, 0.15, 0.05))),
    ts: Lb('', [X0 + 0.25, 1.62, 0.3]),
    suct: Lb('suction line', [-0.1, 1.2, -0.55], 'lo'),
  };
  const state = Lb('', [-1.9, 2.95, 0.4], 'hi');

  // ---------------------------------------------------------------- the pump down cycle
  const C = 16, PH = { cooling: 0.5, pumpdown: 7.6, offcycle: 12.5 };
  let mode = 'cooling', tt = 0, t0 = 0, frostA = 0.45;
  const pose = (dt) => {
    const c = (tt - t0 + PH[mode]) % C;
    const call = c < 6, solOn = call, compOn = c < 9.5;
    const pump = !call && compOn;
    lab.sol.setText(solOn ? 'solenoid open (coil energized)' : 'solenoid closed');
    sol.userData.coil.material = solOn ? m.plastic : m.plastic;
    tsLamp.material.color.set(call ? 0x34d058 : 0xd2181f); tsLamp.material.emissive.set(call ? 0x34d058 : 0xd2181f);
    lpcLamp.material.color.set(compOn ? 0x34d058 : 0xd2181f); lpcLamp.material.emissive.set(compOn ? 0x34d058 : 0xd2181f);
    lab.ts.setText(call ? 'T-stat calling for cooling' : 'T-stat satisfied');
    lab.pc.setText(compOn ? (pump ? 'LPC / HPC: suction pressure falling' : 'LPC / HPC: contacts closed') : 'LPC opened: compressor off');
    fHot.visible = compOn; fSuc.visible = compOn; fLiqA.visible = compOn; fLiqB.visible = solOn;
    if (compOn) { fHot.userData.update(dt); fLiqA.userData.update(dt * (pump ? 0.3 : 1)); fSuc.userData.update(dt * (pump ? 0.6 : 1)); }
    if (solOn) fLiqB.userData.update(dt);
    ucFans.forEach(f => f.userData.spin(dt, 1100)); if (compOn) cFan.userData.spin(dt, 900);
    air.userData.update(dt);
    // frost builds while cooling and melts in the off cycle
    if (call) frostA = Math.min(0.75, frostA + dt * 0.03); else if (!compOn) frostA = Math.max(0.05, frostA - dt * 0.12);
    frost.material.opacity = frostA;
    drips.visible = !compOn;
    for (let i = 0; i < 12; i++) { const f = ((tt * 0.9 + i / 12) % 1); dd.position.copy(dripStart).add(V(0.02 * Math.sin(i * 3), -f * 1.2, 0.02 * Math.cos(i * 5))); dd.scale.setScalar(!compOn ? 1 : 0.001); dd.updateMatrix(); drips.setMatrixAt(i, dd.matrix); } drips.instanceMatrix.needsUpdate = true;
    state.setText(call ? 'Cooling: the T-stat holds the solenoid open, the compressor runs, frost builds on the coil'
      : pump ? 'Pump down: the T-stat is satisfied and the solenoid closes. The compressor pulls the evaporator and suction line down'
        : 'Off cycle: the LPC has stopped the compressor. The evaporator fans keep running and box air above freezing melts the frost');
  };
  const S = {
    camera: { pos: [-0.2, 2.3, 6.8], target: [-0.55, 1.05, 0.0], fov: 34 },
    minDistance: 0.4,
    modes: [{ id: 'cooling', label: 'Cooling' }, { id: 'pumpdown', label: 'Pump down' }, { id: 'offcycle', label: 'Off cycle' }],
    setMode(id) { mode = id; t0 = tt; frostA = id === 'offcycle' ? 0.35 : 0.55; pose(0); },
    phase(t) { const d = Math.max(0, Math.min(0.1, t - tt)); tt = t; pose(d); },
    update(dt) { tt += dt; pose(dt); },
    info: {},
  };
  for (let i = 0; i < 20; i++) pose(0.05);
  return S;
}
