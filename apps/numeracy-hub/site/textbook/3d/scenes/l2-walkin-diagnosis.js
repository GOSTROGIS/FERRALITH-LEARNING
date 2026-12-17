// The walk-in cooler from G2, set up for a service call. Gauges sit on the suction and discharge service valves and
// probes read the suction line at the TXV bulb, the liquid line at the receiver outlet, the drier outlet, the air into
// the condenser and the box. The readings panel turns them into superheat, subcooling, evaporator TD and condenser
// split. Four modes give the Line L patterns, with R-404A saturation values computed with CoolProp:
//   normal       376 / 1958 kPa(g), -7 / 45 C, SH 6 K, SC 6 K, box 2 C
//   undercharge  260 / 1642 kPa(g), -15 / 38 C, SH 18 K, SC 1 K, bubbles in the sight glass, frost only near the TXV
//   restricted   300 / 1728 kPa(g), -12 / 40 C, SH 16 K, SC 7 K, 5 K drop across the drier, sweat at its outlet
//   dirty        409 / 2484 kPa(g), -5 / 55 C, SH 6 K, SC 6 K, condenser split 25 K, high amps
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

  // ---------------------------------------------------------------- refrigerant and air
  const flow = (segs) => { const f = P.flow(segs.map(([t, s, r]) => ({ curve: t.userData.curve, state: s, r: r || RL })), { speed: 0.4, size: 0.0055 }); scene.add(f); return f; };
  const fHot = flow([[discharge, 'hg']]), fLiqA = flow([[condOut, 'hl'], [liq1, 'hl']]), fLiqB = flow([[liq2, 'hl'], [liq3, 'hl'], [liq4, 'hl']]), fSuc = flow([[suct, 'lv', RS]]);
  const air = P.airStream({ from: ucW(V(0, 0, 0.25)), to: ucW(V(0, -1.2, 1.4)), spread: [0.5, 0.25], n: 90, color: 0x9fd3ff, size: 0.012, speed: 0.6 }); scene.add(air);
  const cAir = P.airStream({ from: W(CU, V(0.15, 0.47, -0.3)), to: W(CU, V(0.15, 0.6, -1.6)), spread: [0.5, 0.3], n: 70, color: 0xffb08a, size: 0.012, speed: 0.7 }); scene.add(cAir);

  // ---------------------------------------------------------------- symptoms
  // dirt on the condenser face
  const dirt = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.7), new THREE.MeshStandardMaterial({ color: 0x6b5a43, roughness: 1, transparent: true, opacity: 0, depthWrite: false }));
  dirt.position.copy(W(cCoil, V(0, 0.35, 0.04))); scene.add(dirt);
  // frost on the evaporator: a strip that grows from the TXV end
  frost.geometry.translate(0.45, 0, 0); frost.position.x -= 0.45;
  // bubbles in the sight glass
  const bub = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0028, 10, 8), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.6, transparent: true, opacity: 0.9 }), 14); scene.add(bub);
  const bd = new THREE.Object3D();
  // sweat and frost at the drier outlet
  const fdOut = V(fdC.x + 0.22, kOut.y, kOut.z);
  const sweat = new THREE.Mesh(new THREE.CylinderGeometry(RL + 0.004, RL + 0.004, 0.12, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xeef6ff, roughness: 0.9, emissive: 0xdde8ff, emissiveIntensity: 0.2, transparent: true, opacity: 0 }));
  sweat.rotation.z = Math.PI / 2; sweat.position.copy(fdOut).add(V(0.06, 0, 0)); scene.add(sweat);

  // ---------------------------------------------------------------- gauges on the service valves, probes on the lines
  const hoseMat = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.45, clearcoat: 0.4 });
  const gLow = P.gauge({ kind: 'low', max: 1000, r: 0.1, refrigerant: 'R-404A' }); gLow.position.set(1.0, 1.45, 0.7); scene.add(gLow);
  const gHigh = P.gauge({ kind: 'high', max: 3500, r: 0.1, refrigerant: 'R-404A' }); gHigh.position.set(1.6, 1.45, 0.7); scene.add(gHigh);
  const hose = (a, b, c) => { const curve = new THREE.CatmullRomCurve3([a, a.clone().add(V(0, -0.25, 0.05)), b.clone().add(V(0, 0.3, 0.15)), b]); scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 60, 0.0075, 12, false), hoseMat(c))); };
  hose(V(1.0, 1.34, 0.7), ssv.clone().add(V(0.03, 0.03, 0)), 0x16338c);
  hose(V(1.6, 1.34, 0.7), dsv.clone().add(V(0, 0.02, 0.02)), 0xb3171d);
  const probe = (p) => { const c = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.006, 10, 24), new THREE.MeshStandardMaterial({ color: 0xffbc00, roughness: 0.4, metalness: 0.2 })); c.position.copy(p); c.rotation.y = Math.PI / 2; scene.add(c); return c; };
  const pSuc = blb.position.clone().add(V(0.09, -RS - 0.009, 0)); probe(pSuc);
  const pLiq = V(fdA.x - 0.02, kOut.y, kOut.z); probe(pLiq);
  probe(fdOut.clone().add(V(0.02, 0, 0)));

  // ---------------------------------------------------------------- labels
  const Lb = (t, p, cls) => ctx.label(t, p.isVector3 ? p : V(...p), cls ? { cls } : {});
  Lb('WALK-IN COOLER', [-1.0, 2.0, 0.4], 'lo'); Lb('CONDENSING UNIT', [1.15, 1.15, -0.45], 'lo');
  Lb('condenser', [1.15, 0.95, -0.35]); Lb('receiver', [0.7, 0.12, 0.45]);
  Lb('sight glass', sgP.clone().add(V(0.05, 0.08, 0.05)));
  Lb('TXV and bulb', txvIn.clone().add(V(-0.05, 0.36, 0.3)));
  const rd = {
    low: Lb('', V(0.5, 1.62, 0.7), 'lo'), high: Lb('', V(1.5, 1.62, 0.7), 'hi'),
    suc: Lb('', pSuc.clone().add(V(0.05, 0.12, 0.1))), liq: Lb('', pLiq.clone().add(V(-0.75, 0.2, 0.1))),
    fd: Lb('', fdOut.clone().add(V(-0.25, -0.3, 0.2))), amb: Lb('', [1.95, 0.75, -0.7]), box: Lb('', ucW(V(-0.1, -0.45, 0.45))),
    amps: Lb('', [2.05, 0.35, 0.3]),
  };
  const card = Lb('', [0.35, 0.3, 1.3], 'hi');

  // ---------------------------------------------------------------- the four patterns
  const R = {
    normal: { ps: 376, pd: 1958, te: -7, tc: 45, sh: 6, sc: 6, box: 2, amb: 30, drop: 0, amps: 'normal', fr: 1.0, rate: 1, verdict: 'Normal: superheat 6 K, subcooling 6 K, evaporator TD 9 K, condenser split 15 K' },
    under: { ps: 260, pd: 1642, te: -15, tc: 38, sh: 18, sc: 1, box: 6, amb: 30, drop: 0, amps: 'low', fr: 0.4, rate: 0.55, verdict: 'Undercharge: low pressures, high superheat, low subcooling, bubbles, no drop across the drier. Find the leak' },
    restrict: { ps: 300, pd: 1728, te: -12, tc: 40, sh: 16, sc: 7, box: 5, amb: 30, drop: 5, amps: 'low', fr: 0.5, rate: 0.6, verdict: 'Restricted drier: low pressures and high superheat, but subcooling holds and the drier outlet is 5 K colder' },
    dirty: { ps: 409, pd: 2484, te: -5, tc: 55, sh: 6, sc: 6, box: 3, amb: 30, drop: 0, amps: 'high', fr: 1.0, rate: 0.9, verdict: 'Dirty condenser: condenser split 25 K against 15 K, compression ratio 5.3, high amps. Clean the coil' },
  };
  let mode = 'normal', tt = 0, cur = { ...R.normal }, frostA = 0.5;
  const pose = (dt) => {
    const t = R[mode], k = dt ? Math.min(1, dt * 2.5) : 1;
    for (const key of ['ps', 'pd', 'fr', 'rate']) cur[key] += (t[key] - cur[key]) * k;
    gLow.userData.setValue(cur.ps); gHigh.userData.setValue(cur.pd);
    rd.low.setText(`LOW ${t.ps} kPa(g) = ${t.te}°C`); rd.high.setText(`HIGH ${t.pd} kPa(g) = ${t.tc}°C`);
    rd.suc.setText(`suction line ${t.te + t.sh}°C: SH ${t.sh} K`); rd.liq.setText(`liquid ${t.tc - t.sc}°C: SC ${t.sc} K`);
    rd.fd.setText(t.drop ? `drier out ${t.tc - t.sc - t.drop}°C: ${t.drop} K drop` : `drier out ${t.tc - t.sc}°C: no drop`);
    rd.amb.setText(`air in ${t.amb}°C: split ${t.tc - t.amb} K`); rd.box.setText(`box ${t.box}°C: TD ${t.box - t.te} K`); rd.amps.setText(`amps ${t.amps}`);
    card.setText(t.verdict);
    [fHot, fLiqA, fSuc].forEach(f => f.userData.update(dt * cur.rate)); fLiqB.userData.update(dt * cur.rate * (mode === 'restrict' ? 0.6 : 1));
    ucFans.forEach(f => f.userData.spin(dt, 1100)); cFan.userData.spin(dt, 900);
    air.userData.update(dt); cAir.userData.update(dt * (mode === 'dirty' ? 0.45 : 1));
    dirt.material.opacity += ((mode === 'dirty' ? 0.72 : 0) - dirt.material.opacity) * k;
    sweat.material.opacity += ((mode === 'restrict' ? 0.85 : 0) - sweat.material.opacity) * k;
    frost.scale.x = Math.max(0.05, cur.fr); frost.material.opacity = frostA;
    const bubbles = mode === 'under' || mode === 'restrict';
    for (let i = 0; i < 14; i++) { const f = (tt * 1.6 + i / 14) % 1; bd.position.copy(sgP).add(V((f - 0.5) * 0.03, 0.004 + 0.002 * Math.sin(i * 7 + tt * 9), 0.006 * Math.cos(i * 3))); bd.scale.setScalar(bubbles ? 0.6 + 0.5 * ((i * 37) % 10) / 10 : 0.001); bd.updateMatrix(); bub.setMatrixAt(i, bd.matrix); }
    bub.instanceMatrix.needsUpdate = true;
  };
  const S = {
    camera: { pos: [1.0, 1.6, 3.6], target: [0.45, 0.95, 0.0], fov: 40 },
    minDistance: 0.4,
    modes: [{ id: 'normal', label: 'Normal' }, { id: 'under', label: 'Undercharge' }, { id: 'restrict', label: 'Restricted drier' }, { id: 'dirty', label: 'Dirty condenser' }],
    setMode(id) { mode = id; cur = { ...R[id] }; pose(0); },
    phase(t) { const d = Math.max(0, Math.min(0.1, t - tt)); tt = t; pose(d); },
    update(dt) { tt += dt; pose(dt); },
    info: {},
  };
  for (let i = 0; i < 20; i++) pose(0.05);
  return S;
}
