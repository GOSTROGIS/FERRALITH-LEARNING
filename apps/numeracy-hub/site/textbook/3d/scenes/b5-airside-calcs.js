// From readings to answers, Level 2 B5. One air handler test rig carries every air tool the calculations need: a U-tube
// across the filter, a probe thermometer in the return and in the supply, a pitot tube and digital manometer in a 12 by 8 in
// supply duct, and a laser tachometer on the belt drive (4 in motor pulley, 8 in fan pulley). Each view lights up the
// instruments it uses and works the matching example from the text: velocity 4005 x sqrt(0.36) = 2403 fpm, flow
// 0.6667 sq ft x 2403 = 1602 cfm, filter drop 2.5 in. w.c. = 623 Pa, temperature rise 1.08 x 1200 x 50 = 64 800 Btu/h and
// fan speed 1725 x 4 / 8 = 862.5 rpm. The examples come from different jobs, so each view states its own values.
// The cabinet front is left off to show the blower and drive.
export default function (ctx) {
  const { THREE, P, scene, renderer } = ctx;
  renderer.localClippingEnabled = true;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const IN = 0.0254;
  const m = P.mats();
  const sheet = new THREE.MeshStandardMaterial({ color: 0xbfc5cb, metalness: 0.7, roughness: 0.38, side: THREE.DoubleSide });
  const cutZ = [new THREE.Plane(V(0, 0, -1), 0.02)];
  const sheetCut = sheet.clone(); sheetCut.clippingPlanes = cutZ;
  const glow = (obj, on) => obj.traverse(o => { if (o.material && o.material.emissive && !o.userData.keep) { if (!o.userData.own) { o.material = o.material.clone(); o.userData.own = true; } o.material.emissive.setHex(on ? 0xffa000 : 0x000000); o.material.emissiveIntensity = on ? 0.55 : 1; } });

  // ---------------------------------------------------------------- cabinet with blower and belt drive
  const CX = -0.45, CY = 0.55, CW = 0.9, CH = 0.9, CD = 0.6;
  const cab = new THREE.Mesh(new THREE.BoxGeometry(CW, CH, CD), sheetCut); cab.position.set(CX, CY, 0); scene.add(cab);
  const feet = P.box(CW + 0.04, 0.06, CD + 0.04, m.galv, 0.006); feet.position.set(CX, 0.07, 0); scene.add(feet);
  // blower wheel
  const FX = CX + 0.1, FY = CY + 0.12;
  const wheel = new THREE.Group(); wheel.position.set(FX, FY, -0.08); scene.add(wheel);
  const bladeM = new THREE.MeshStandardMaterial({ color: 0x5a5f66, metalness: 0.6, roughness: 0.4 });
  for (let i = 0; i < 28; i++) { const b = P.box(0.012, 0.05, 0.3, bladeM, 0.002); const a = i / 28 * Math.PI * 2; b.position.set(Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0); b.rotation.z = a + 0.5; wheel.add(b); }
  [-0.15, 0.15].forEach(z => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.006, 8, 48), bladeM); r.position.z = z; wheel.add(r); });
  const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.34, 48, 1, true, 0.3, Math.PI * 1.7), new THREE.MeshStandardMaterial({ color: 0x8a9096, metalness: 0.6, roughness: 0.45, side: THREE.DoubleSide })); scroll.rotation.x = Math.PI / 2; scroll.position.set(FX, FY, -0.08); scene.add(scroll);
  // pulleys and belt in the plane z = PZ
  const PZ = 0.14, RF = 4 * IN, RM = 2 * IN;
  const MX = CX + 0.1, MY = CY - 0.28;
  const pulley = (r) => { const g = new THREE.Group(); const d = P.cyl(r, 0.025, new THREE.MeshStandardMaterial({ color: 0x3a3d42, metalness: 0.7, roughness: 0.35 }), 48); d.rotation.x = Math.PI / 2; g.add(d);
    for (let i = 0; i < 3; i++) { const s = P.box(r * 1.6, 0.012, 0.03, new THREE.MeshStandardMaterial({ color: 0x8a9096, metalness: 0.7 }), 0.002); s.rotation.z = i * Math.PI / 3; s.position.z = 0.002; g.add(s); }
    const tape = P.box(0.012, r * 0.5, 0.002, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x888888 }), 0.001); tape.position.set(0, r * 0.65, 0.014); g.add(tape); return g; };
  const pF = pulley(RF); pF.position.set(FX, FY, PZ); scene.add(pF);
  const pM = pulley(RM); pM.position.set(MX, MY, PZ); scene.add(pM);
  const shaftF = P.cyl(0.012, PZ + 0.1, m.steel, 16); shaftF.rotation.x = Math.PI / 2; shaftF.position.set(FX, FY, PZ / 2 - 0.05); scene.add(shaftF);
  const motor = P.fanMotor(0.07, 0.16); motor.rotation.x = Math.PI / 2; motor.position.set(MX, MY, -0.02); scene.add(motor);
  // belt: convex hull of points around both pulleys
  const hullPts = [];
  for (let i = 0; i < 90; i++) { const a = i / 90 * Math.PI * 2; hullPts.push([FX + Math.cos(a) * (RF + 0.006), FY + Math.sin(a) * (RF + 0.006)], [MX + Math.cos(a) * (RM + 0.006), MY + Math.sin(a) * (RM + 0.006)]); }
  hullPts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], hi = [];
  hullPts.forEach(p => { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); });
  [...hullPts].reverse().forEach(p => { while (hi.length >= 2 && cross(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); });
  const hull = lo.slice(0, -1).concat(hi.slice(0, -1)).map(([x, y]) => V(x, y, PZ));
  const belt = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hull, true), 240, 0.006, 8, true), new THREE.MeshStandardMaterial({ color: 0x1c1c1e, roughness: 0.7 })); scene.add(belt);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.6, 0.004), new THREE.MeshStandardMaterial({ color: 0xffbc00, transparent: true, opacity: 0.18, depthWrite: false })); guard.position.set(FX, (FY + MY) / 2, PZ + 0.06); scene.add(guard);

  // filter rack on the return side, with a U-tube across it
  const RX = CX - CW / 2;
  const filt = P.box(0.03, 0.62, 0.5, new THREE.MeshStandardMaterial({ color: 0xe8e0c8, roughness: 0.9 }), 0.004); filt.position.set(RX + 0.06, CY, -0.02); scene.add(filt);
  const ret = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.62, 0.5), sheetCut); ret.position.set(RX - 0.225, CY, -0.02); scene.add(ret);
  const glassM = new THREE.MeshPhysicalMaterial({ color: 0xcfe8ff, transmission: 0.6, transparent: true, opacity: 0.5, roughness: 0.05, depthWrite: false });
  const water = new THREE.MeshStandardMaterial({ color: 0x1f9e57, emissive: 0x0c4a28, emissiveIntensity: 0.4 });
  const UX = RX - 0.05, UY = CY + 0.52, UG = 0.035;
  const U = new THREE.Group(); scene.add(U);
  [-1, 1].forEach(s => { const g = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 16, 1, true), glassM); g.position.set(UX + s * UG, UY, 0.3); U.add(g); });
  const ub = new THREE.Mesh(new THREE.TorusGeometry(UG, 0.007, 10, 24, Math.PI), water); ub.rotation.z = Math.PI; ub.position.set(UX, UY - 0.15, 0.3); U.add(ub);
  const dU = 2.5 * IN;
  [[-1, -dU / 2], [1, dU / 2]].forEach(([s, d]) => { const L = 0.15 + d; const c = P.cyl(0.0065, L, water, 16); c.position.set(UX + s * UG, UY - 0.15 + L / 2, 0.3); U.add(c); });
  const hoseM = new THREE.MeshPhysicalMaterial({ color: 0xe9eef2, transparent: true, opacity: 0.8, roughness: 0.3 });
  U.add(P.tube([V(UX - UG, UY + 0.15, 0.3), V(UX - UG, UY + 0.22, 0.3), V(RX - 0.12, UY + 0.2, 0.25), V(RX - 0.12, CY + 0.31, 0.2)], 0.005, hoseM, { bend: 0.04 }));
  U.add(P.tube([V(UX + UG, UY + 0.15, 0.3), V(UX + UG, UY + 0.24, 0.3), V(RX + 0.16, UY + 0.2, 0.25), V(RX + 0.16, CY + 0.45, 0.2)], 0.005, hoseM, { bend: 0.04 }));

  // ---------------------------------------------------------------- supply duct with pitot and manometer
  const DW = 12 * IN, DH = 8 * IN, DY = CY + CH / 2 + 0.25, DX0 = CX + 0.15, DX1 = 1.35;
  const riserD = new THREE.Mesh(new THREE.BoxGeometry(DW, 0.25, DH * 1.5), sheet); riserD.position.set(DX0, CY + CH / 2 + 0.125, 0); scene.add(riserD);
  const duct = new THREE.Mesh(new THREE.BoxGeometry(DX1 - DX0 + DW / 2, DH, DW), sheetCut); duct.position.set((DX0 - DW / 2 + DX1) / 2, DY + DH / 2 - 0.01, 0); scene.add(duct);
  const NA = 120, airM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.005, 8, 6), new THREE.MeshStandardMaterial({ color: 0xff9a6a, emissive: 0xa03a10, emissiveIntensity: 0.5 }), NA); scene.add(airM);
  const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  const ap = Array.from({ length: NA }, (_, i) => ({ x: rnd(i, 1), y: (rnd(i, 2) - 0.5) * DH * 0.9, z: -rnd(i, 3) * DW * 0.45 }));
  const dummy = new THREE.Object3D();
  const PX = 0.75, steel = new THREE.MeshStandardMaterial({ color: 0xc9ced3, metalness: 0.85, roughness: 0.25, emissive: 0 });
  const pit = new THREE.Group(); scene.add(pit);
  const ductMid = DY + DH / 2 - 0.01;
  pit.add(Object.assign(P.cyl(0.006, 0.28, steel, 12), {}));
  pit.children[0].position.set(PX, ductMid + 0.14, 0);
  pit.add(P.tube([V(PX, ductMid, 0), V(PX - 0.09, ductMid, 0)], 0.006, steel, { bend: 0.01 }));
  const meter = new THREE.Group(); meter.position.set(1.12, ductMid + 0.42, 0.08); scene.add(meter);
  meter.add(P.box(0.18, 0.26, 0.04, new THREE.MeshPhysicalMaterial({ color: 0xffbc00, roughness: 0.45, clearcoat: 0.5, emissive: 0 }), 0.01));
  const disp = P.decal(0.15, 0.1, (g, W, H) => { g.fillStyle = '#cfd8c4'; g.fillRect(0, 0, W, H); g.fillStyle = '#1a1f16'; g.textAlign = 'right'; g.font = 'bold ' + Math.round(H * 0.42) + 'px monospace'; g.fillText('0.360', W * 0.95, H * 0.55); g.font = Math.round(H * 0.16) + 'px Arial'; g.fillText('in. w.c.  VP', W * 0.95, H * 0.85); }, 2400);
  disp.material = new THREE.MeshBasicMaterial({ map: disp.material.map, toneMapped: false }); disp.position.set(0, 0.05, 0.021); disp.userData.keep = true; meter.add(disp);
  pit.add(P.tube([V(PX - 0.02, ductMid + 0.28, 0), V(PX + 0.05, ductMid + 0.38, 0.04), V(1.07, ductMid + 0.62, 0.08), V(1.08, ductMid + 0.56, 0.08)], 0.005, new THREE.MeshStandardMaterial({ color: 0xd2181f }), { bend: 0.05 }));
  pit.add(P.tube([V(PX + 0.02, ductMid + 0.28, 0), V(PX + 0.1, ductMid + 0.36, 0.04), V(1.16, ductMid + 0.62, 0.08), V(1.16, ductMid + 0.56, 0.08)], 0.005, new THREE.MeshStandardMaterial({ color: 0x1f5fd0 }), { bend: 0.05 }));

  // ---------------------------------------------------------------- thermometers in the return and the supply
  const probe = (x, y, z, col) => { const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
    g.add(Object.assign(P.box(0.06, 0.1, 0.03, new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.4, clearcoat: 0.5, emissive: 0 }), 0.008), {}));
    const st = P.cyl(0.003, 0.16, steel, 8); st.position.set(0, -0.12, 0); g.add(st); return g; };
  const tRet = probe(RX - 0.22, CY + 0.42, 0.1, 0x2f7fd0), tSup = probe(0.35, ductMid + 0.2, 0.0, 0xd2181f);

  // ---------------------------------------------------------------- laser tachometer
  const tach = new THREE.Group(); tach.position.set(FX + 0.55, FY - 0.05, 0.55); scene.add(tach);
  tach.add(P.box(0.06, 0.16, 0.05, new THREE.MeshPhysicalMaterial({ color: 0x2a2c30, roughness: 0.4, emissive: 0 }), 0.01));
  const beamEnd = V(FX, FY + RF * 0.65, PZ + 0.014);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 1, 6), new THREE.MeshBasicMaterial({ color: 0xff2020 })); scene.add(beam);
  const bs = tach.position.clone().add(V(-0.03, 0.05, -0.02)), bd = beamEnd.clone().sub(bs);
  beam.scale.y = bd.length(); beam.position.copy(bs).addScaledVector(bd, 0.5); beam.quaternion.setFromUnitVectors(V(0, 1, 0), bd.clone().normalize());

  // ---------------------------------------------------------------- labels
  const Lb = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  const lab = {
    u: Lb('U-tube across the filter', V(UX, UY + 0.3, 0.3)),
    tr: Lb('return air probe', V(RX - 0.22, CY + 0.56, 0.1)),
    ts: Lb('supply air probe', V(0.35, ductMid + 0.34, 0)),
    pit: Lb('pitot tube, 12 x 8 in duct', V(PX - 0.05, ductMid - DH / 2 - 0.1, 0.15)),
    tach: Lb('laser tachometer on reflective tape', V(FX + 0.62, FY + 0.12, 0.55)),
    pul: Lb('4 in motor pulley, 8 in fan pulley', V(MX + 0.05, MY - 0.16, 0.2)),
    calc: Lb('', V(0.95, 0.32, 0.3)),
  };
  const state = Lb('', V(0.1, 1.86, 0), 'hi');

  let mode = 'velocity', t = 0;
  const CALC = {
    velocity: ['Worked example 1: velocity', 'V = 4005 x sqrt(0.36) = 4005 x 0.6 = 2403 fpm', [pit, meter]],
    volume: ['Worked example 1: volume', 'A = 12 x 8 / 144 = 0.6667 sq ft.  Q = 0.6667 x 2403 = 1602 cfm', [pit, meter]],
    pressure: ['Worked example 3: filter pressure drop', 'U-tube 2.5 in higher on one side: 2.5 x 249 = 623 Pa, 2.5 x 0.0361 = 0.090 psi', [U]],
    heat: ['Worked example 4: temperature rise', '1200 cfm, return 70 F, supply 120 F:  q = 1.08 x 1200 x 50 = 64 800 Btu/h', [tRet, tSup]],
    fan: ['Worked example 5: fan speed', 'fan rpm = 1725 x 4 / 8 = 862.5 rpm.  Well below this points to a slipping belt', [tach, pF, pM]],
  };
  const all = [pit, meter, U, tRet, tSup, tach, pF, pM];
  const pose = () => {
    const [title, math, on] = CALC[mode];
    all.forEach(o => glow(o, on.includes(o)));
    lab.calc.setText(math); state.setText(title);
  };
  const S = {
    camera: { pos: [0.2, 1.05, 3.1], target: [0.2, 0.95, 0], fov: 38 },
    floorY: 0,
    minDistance: 0.3,
    modes: [{ id: 'velocity', label: 'Velocity' }, { id: 'volume', label: 'Volume' }, { id: 'pressure', label: 'Pressure' }, { id: 'heat', label: 'Temperature rise' }, { id: 'fan', label: 'Fan speed' }],
    setMode(id) { mode = id; pose(); },
    settle() { pose(); },
    update(dt) {
      t += dt;
      const wm = 1725 / 60 * Math.PI * 2 * 0.05, wf = wm * RM / RF;
      pM.rotation.z -= wm * dt; pF.rotation.z -= wf * dt; wheel.rotation.z -= wf * dt;
      ap.forEach((a, i) => { a.x = (a.x + dt * 0.4) % 1; dummy.position.set(DX0 + a.x * (DX1 - DX0), ductMid + a.y, a.z); dummy.updateMatrix(); airM.setMatrixAt(i, dummy.matrix); }); airM.instanceMatrix.needsUpdate = true;
    },
    info: {},
  };
  S.update(0); pose();
  return S;
}
