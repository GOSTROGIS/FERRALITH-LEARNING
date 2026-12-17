// Split air to air heat pump: outdoor unit (scroll compressor, accumulator, four way reversing
// valve, outdoor coil, top discharge fan, piston metering device, service valves), insulated
// line set, and indoor air handler (blower, slant coil, piston, electric heat strips).
// Modes: cooling, heating and defrost. Flow direction, refrigerant state, air temperature,
// fan operation, frost and the reversing valve slide all follow the mode.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const B = 0.07;
  const pipes = [], foams = [];
  const C = {};                                         // named refrigerant runs
  const run = (name, pts, r, opts = {}) => {
    const t = P.tube(pts, r, m.copper, opts);
    scene.add(t); pipes.push(t);
    if (opts.ins) { const f = P.insulate(t.userData.curve, r, opts.insFrom || 0); scene.add(f); foams.push(f); }
    if (opts.pick) ctx.pickable(t, opts.pick);
    if (name) C[name] = t.userData.curve;
    return t;
  };

  // ================= OUTDOOR UNIT
  const OX = -0.78;
  const concrete = new THREE.MeshStandardMaterial({ color: 0xb9b4ab, roughness: 0.95 });
  const pad = P.box(1.0, 0.07, 0.66, concrete, 0.01); pad.position.set(OX, 0.035, 0.02); scene.add(pad);
  const pan = P.box(0.84, 0.03, 0.46, m.galv, 0.006); pan.position.set(OX, B + 0.015, 0); scene.add(pan);
  // corner posts, right service panel, top with fan orifice
  for (const [x, z] of [[-0.41, -0.22], [0.41, -0.22], [-0.41, 0.22], [0.41, 0.22]]) { const p = P.box(0.03, 0.74, 0.03, m.cabinet, 0.004); p.position.set(OX + x, B + 0.37, z); scene.add(p); }
  const side = P.box(0.012, 0.74, 0.44, m.cabinet, 0.004); side.position.set(OX + 0.415, B + 0.37, 0); scene.add(side);
  const topPanel = P.lathe([[0.27, 0], [0.4, 0], [0.4, 0.015], [0.27, 0.015], [0.265, 0.06], [0.27, 0.06]], m.cabinet, 64); topPanel.position.set(OX, B + 0.74, 0); scene.add(topPanel);
  const ofan = P.propFan({ r: 0.24, blades: 3, pitch: 0.5, mat: m.charcoal }); ofan.rotation.x = -Math.PI / 2; ofan.position.set(OX, B + 0.77, 0); scene.add(ofan);
  const og = P.fanGuard(0.28); og.rotation.x = -Math.PI / 2; og.position.set(OX, B + 0.82, 0); scene.add(og);
  const om = P.fanMotor(0.055, 0.09); om.rotation.x = Math.PI / 2; om.position.set(OX, B + 0.8, 0); scene.add(om);
  ctx.pickable(ofan, 'ofan');
  // outdoor coil along the back
  const oc = P.finCoil({ w: 0.72, h: 0.58, d: 0.05, rows: 2, passes: 10, fpi: 18 });
  oc.position.set(OX, B + 0.07, -0.18); scene.add(oc); oc.updateMatrixWorld(true); ctx.pickable(oc, 'ocoil');
  const frost = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.6, 0.006), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xdfeaff, emissiveIntensity: 0.35, roughness: 1, metalness: 0, transparent: true, opacity: 0, depthWrite: false }));
  frost.position.set(OX, B + 0.07 + 0.29, -0.21); scene.add(frost);

  // compressor, accumulator, reversing valve
  const comp = P.scrollCompressor({ h: 0.44, r: 0.115 });
  comp.position.set(OX + 0.04, B + 0.03, 0.09); comp.rotation.y = Math.PI; scene.add(comp); comp.updateMatrixWorld(true); ctx.pickable(comp, 'comp');
  const cS = comp.localToWorld(comp.userData.anchors.suction.clone());
  const cD = comp.localToWorld(comp.userData.anchors.discharge.clone());
  const acc = P.accumulator(0.27, 0.05);
  acc.position.set(OX + 0.3, B + 0.03, 0.1); scene.add(acc); acc.updateMatrixWorld(true); ctx.pickable(acc, 'acc');
  const aIn = acc.localToWorld(acc.userData.anchors.inlet.clone());
  const aOut = acc.localToWorld(acc.userData.anchors.outlet.clone());
  const rv = P.reversingValve(0.16, 0.022);
  rv.position.set(OX + 0.16, B + 0.55, 0.0); scene.add(rv); rv.updateMatrixWorld(true); ctx.pickable(rv, 'rv');
  const rvA = k => rv.localToWorld(rv.userData.anchors[k].clone());
  // service valves on the right side panel
  const sv = P.serviceValve(0.011); sv.position.set(OX + 0.45, B + 0.22, 0.06); scene.add(sv); sv.updateMatrixWorld(true); ctx.pickable(sv, 'svalves');
  const lv = P.serviceValve(0.0065); lv.position.set(OX + 0.45, B + 0.12, 0.14); scene.add(lv); lv.updateMatrixWorld(true); ctx.pickable(lv, 'svalves');
  const svB = sv.localToWorld(sv.userData.anchors.back.clone()), svO = sv.localToWorld(sv.userData.anchors.out.clone());
  const lvB = lv.localToWorld(lv.userData.anchors.back.clone()), lvO = lv.localToWorld(lv.userData.anchors.out.clone());
  // outdoor piston on the coil's liquid header
  const op = P.pistonMeter(); op.position.set(OX + 0.28, B + 0.12, -0.08); scene.add(op); ctx.pickable(op, 'opiston');

  // outdoor piping
  const ocIn = oc.localToWorld(oc.userData.inlet.clone()), ocOut = oc.localToWorld(oc.userData.outlet.clone());
  const rd = rvA('discharge'), rl = rvA('left'), rsu = rvA('suction'), rr = rvA('right');
  run('cd', [cD, [cD.x, B + 0.68, cD.z], [rd.x, B + 0.68, cD.z], [rd.x, B + 0.68, rd.z], rd], 0.0063, { pick: 'dline' });
  run('rvL', [rl, [rl.x, B + 0.44, rl.z], [rl.x, B + 0.44, -0.1], [ocIn.x + 0.07, B + 0.44, -0.1], [ocIn.x + 0.07, ocIn.y, -0.1], [ocIn.x + 0.07, ocIn.y, ocIn.z], ocIn], 0.0079);
  run('rvS', [rsu, [rsu.x, B + 0.4, rsu.z], [aIn.x, B + 0.4, rsu.z], [aIn.x, B + 0.4, aIn.z], aIn], 0.0079);
  run('as', [aOut, [aOut.x, aOut.y + 0.04, aOut.z], [aOut.x, aOut.y + 0.04, cS.z + 0.0], [cS.x + 0.05, aOut.y + 0.04, cS.z], [cS.x + 0.05, cS.y, cS.z], cS], 0.0079);
  run('rvR', [svB, [svB.x - 0.05, svB.y, svB.z], [rr.x, svB.y, svB.z], [rr.x, svB.y, rr.z], rr], 0.0079);
  run('ocOut', [ocOut, [ocOut.x + 0.05, ocOut.y, ocOut.z], [ocOut.x + 0.05, ocOut.y, -0.08], [ocOut.x + 0.05, B + 0.12, -0.08], [OX + 0.28 + 0.05, B + 0.12, -0.08]], 0.0048);
  run('opPipe', [[OX + 0.28 - 0.05, B + 0.12, -0.08], [OX + 0.18, B + 0.12, -0.08], [OX + 0.18, B + 0.07, -0.08], [OX + 0.18, B + 0.07, lvB.z], [lvB.x - 0.04, B + 0.07, lvB.z], [lvB.x - 0.04, lvB.y, lvB.z], lvB], 0.0048);

  // ================= INDOOR AIR HANDLER
  const IX = 0.78, IW = 0.56, ID = 0.5;
  const plat = P.box(0.7, 0.05, 0.62, concrete, 0.006); plat.position.set(IX, 0.025, 0.02); scene.add(plat);
  const cab = new THREE.Group(); scene.add(cab);
  const back = P.box(IW, 1.08, 0.012, m.cabinet, 0.004); back.position.set(IX, 0.05 + 0.54, -ID / 2); cab.add(back);
  const rs = P.box(0.012, 1.08, ID, m.cabinet, 0.004); rs.position.set(IX + IW / 2, 0.05 + 0.54, 0); cab.add(rs);
  const ls = P.box(0.012, 1.08, ID, m.cabinet, 0.004); ls.position.set(IX - IW / 2, 0.05 + 0.54, 0); cab.add(ls);
  const ttop = P.box(IW, 0.012, ID, m.cabinet, 0.004); ttop.position.set(IX, 1.13, 0); ttop.visible = false; cab.add(ttop);
  const collar = P.box(0.4, 0.06, 0.34, m.galv, 0.003); collar.position.set(IX, 1.16, 0); scene.add(collar);
  const bl = P.blower({ r: 0.11, w: 0.22 }); bl.position.set(IX, 0.26, 0.0); scene.add(bl); ctx.pickable(bl, 'blower');
  const divider = P.box(IW - 0.02, 0.01, ID - 0.02, m.galv, 0.002); divider.position.set(IX, 0.46, 0); scene.add(divider);
  // slant coil over a drain pan
  const ic = P.finCoil({ w: 0.42, h: 0.34, d: 0.05, rows: 2, passes: 8, fpi: 14 });
  ic.position.set(IX, 0.52, 0.12); ic.rotation.y = Math.PI; ic.rotation.x = -0.55; scene.add(ic); ic.updateMatrixWorld(true); ctx.pickable(ic, 'icoil');
  const dpan = P.box(IW - 0.04, 0.035, ID - 0.04, m.plastic, 0.004); dpan.position.set(IX, 0.5, 0); scene.add(dpan);
  // electric heat strips above the coil
  const heatMat = new THREE.MeshStandardMaterial({ color: 0x8a8f95, metalness: 0.8, roughness: 0.35, emissive: 0xff5a1a, emissiveIntensity: 0 });
  const heaters = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const pts = []; for (let k = 0; k <= 240; k++) { const a = k / 240 * Math.PI * 2 * 18; pts.push(V(-0.2 + 0.4 * k / 240, Math.cos(a) * 0.012, Math.sin(a) * 0.012)); }
    const coil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 900, 0.0018, 6), heatMat);
    coil.position.set(IX, 0.98, -0.12 + i * 0.12); heaters.add(coil);
  }
  const hbar = P.box(0.46, 0.04, 0.38, m.galv, 0.003); hbar.position.set(IX, 1.03, 0); heaters.add(hbar);
  scene.add(heaters); ctx.pickable(heaters, 'heat');
  const ip = P.pistonMeter(); ip.position.set(IX - IW / 2 + 0.07, 0.6, 0.18); scene.add(ip); ctx.pickable(ip, 'ipiston');

  // indoor piping: coil headers to the line set entry on the left side
  const icIn = ic.localToWorld(ic.userData.inlet.clone()), icOut = ic.localToWorld(ic.userData.outlet.clone());
  const EX = IX - IW / 2 - 0.03;
  run('icIn', [[IX - IW / 2 + 0.12, 0.6, 0.18], [icIn.x - 0.03, 0.6, 0.18], [icIn.x - 0.03, icIn.y, icIn.z], icIn], 0.0048, { bend: 0.025 });
  run('icOut', [icOut, [icOut.x - 0.05, icOut.y, icOut.z], [icOut.x - 0.05, 0.68, icOut.z], [icOut.x - 0.05, 0.68, 0.04], [EX, 0.68, 0.04]], 0.0095, { bend: 0.04 });

  // ================= LINE SET between the units
  run('vl', [[EX, 0.68, 0.04], [EX - 0.1, 0.68, 0.04], [EX - 0.1, 0.12, 0.04], [svO.x + 0.12, 0.12, 0.04], [svO.x + 0.12, svO.y, svO.z], svO], 0.0095, { ins: true, pick: 'lineset', bend: 0.09 });
  run('ll', [lvO, [lvO.x + 0.1, lvO.y, lvO.z], [lvO.x + 0.1, 0.09, lvO.z], [EX - 0.16, 0.09, lvO.z], [EX - 0.16, 0.6, lvO.z], [EX - 0.16, 0.6, 0.18], [IX - IW / 2 + 0.02, 0.6, 0.18]], 0.0048, { pick: 'lineset', bend: 0.06 });

  // ================= coil serpentines as point lists, for both directions
  const circuit = coil => coil.userData.circuit.map(p => coil.localToWorld(p.clone()));
  const OC = circuit(oc), IC = circuit(ic);
  const coilSegs = (pts, states, reverse) => {
    const p = reverse ? [...pts].reverse() : pts;
    const passes = p.length / 2;
    const out = []; let i0 = 0;
    states.forEach(([state, n]) => {
      const sl = p.slice(i0 * 2, Math.min(passes, i0 + n) * 2 + (i0 + n < passes ? 1 : 0));
      out.push({ curve: P.polyCurve(sl), state, r: 0.003 }); i0 += n;
    });
    return out;
  };
  const F = (name, state, rev) => ({ curve: rev ? new P.Reversed(C[name]) : C[name], state, r: 0.005 });
  const FLOW = {
    cool: () => [F('cd', 'hg'), F('rvL', 'hg'), ...coilSegs(OC, [['hg', 4], ['hc', 12], ['hl', 4]]), F('ocOut', 'hl'), F('opPipe', 'hl'), F('ll', 'hl'),
      F('icIn', 'mix'), ...coilSegs(IC, [['mix', 13], ['lv', 3]]), F('icOut', 'lv'), F('vl', 'lv', true), F('rvR', 'lv'), F('rvS', 'lv'), F('as', 'lv')],
    heat: () => [F('cd', 'hg'), F('rvR', 'hg', true), F('vl', 'hg'), F('icOut', 'hg', true), ...coilSegs(IC, [['hg', 3], ['hc', 10], ['hl', 3]], true), F('icIn', 'hl', true),
      F('ll', 'hl', true), F('opPipe', 'hl', true), F('ocOut', 'mix', true), ...coilSegs(OC, [['mix', 16], ['lv', 4]], true), F('rvL', 'lv', true), F('rvS', 'lv'), F('as', 'lv')],
  };
  FLOW.defrost = FLOW.cool;

  // ================= air
  const air = {
    oIn: P.airStream({ from: V(OX, B + 0.36, -0.55), to: V(OX, B + 0.36, -0.08), spread: [0.6, 0.4], n: 50, speed: 0.35, size: 0.0045 }),
    oOut: P.airStream({ from: V(OX, B + 0.86, 0), to: V(OX, B + 1.35, 0), spread: [0.36, 0.36], n: 50, speed: 0.5, size: 0.005 }),
    iIn: P.airStream({ from: V(IX, 0.12, 0.55), to: V(IX, 0.2, 0.05), spread: [0.36, 0.1], n: 35, speed: 0.3, size: 0.0045 }),
    iOut: P.airStream({ from: V(IX, 1.2, 0), to: V(IX, 1.55, 0), spread: [0.3, 0.26], n: 50, speed: 0.4, size: 0.005 }),
  };
  Object.values(air).forEach(a => scene.add(a));
  const WARM = 0xff8a3d, COOL = 0x5cb8ff, ROOM = 0xd9d3c8;

  // ================= labels
  const L = (t, p, cls) => ctx.label(t, V(...p), { cls });
  const lab = {
    ou: L('Outdoor unit', [OX - 0.42, B + 0.95, 0.2]),
    oc: L('Outdoor coil', [OX - 0.38, B + 0.48, -0.17]),
    comp: L('Scroll compressor', [OX - 0.1, B + 0.22, 0.24]),
    acc: L('Accumulator', [OX + 0.3, B + 0.18, 0.16]),
    rv: L('Reversing valve', [OX + 0.2, B + 0.66, 0.06]),
    op: L('Outdoor piston', [OX + 0.4, B + 0.02, -0.08]),
    sv: L('Service valves', [OX + 0.53, B + 0.27, 0.1]),
    ls: L('Line set', [0.0, 0.16, 0.08]),
    iu: L('Air handler', [IX + 0.3, 1.25, 0.2]),
    ic: L('Indoor coil', [IX + 0.2, 0.68, 0.2]),
    bl: L('Blower', [IX + 0.18, 0.28, 0.16]),
    ht: L('Electric heat', [IX + 0.22, 0.98, 0.2]),
    ip: L('Indoor piston', [IX - IW / 2 + 0.07, 0.55, 0.22]),
  };

  // ================= state
  let fl = null, mode = 'cool', xray = true, frostLevel = 0, t0 = 0;
  const fadedFin = m.fin.clone(); fadedFin.transparent = true; fadedFin.opacity = 0.14; fadedFin.depthWrite = false;
  const applyLook = () => {
    pipes.forEach(p => { p.material = xray ? m.pipeGlass : m.copper; });
    foams.forEach(f => { f.visible = !xray; });
    [oc, ic].forEach(c => c.traverse(o => {
      if (o.isInstancedMesh) o.material = xray ? fadedFin : m.fin;
      else if (o.isMesh && (o.material === m.copper || o.material === m.copperWarm || o.material === m.pipeGlass)) o.material = xray ? m.pipeGlass : m.copper;
    }));
    if (fl) fl.visible = xray;
    rv.userData.setSlide(mode === 'heat' ? -1 : 1, xray);
    if (S.legendEl) S.legendEl.style.display = xray ? '' : 'none';
  };
  const setMode = id => {
    mode = id;
    if (fl) { scene.remove(fl); fl.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    fl = P.flow(FLOW[id](), { speed: 0.3, size: 0.0042 });
    scene.add(fl);
    const heat = id === 'heat';
    lab.oc.setText(heat ? 'Outdoor coil: evaporator' : id === 'defrost' ? 'Outdoor coil: condenser, melting frost' : 'Outdoor coil: condenser');
    lab.ic.setText(heat ? 'Indoor coil: condenser' : 'Indoor coil: evaporator');
    lab.op.setText(heat ? 'Outdoor piston: metering' : 'Outdoor piston: bypass');
    lab.ip.setText(heat ? 'Indoor piston: bypass' : 'Indoor piston: metering');
    lab.rv.setText('Reversing valve: ' + (heat ? 'heating' : 'cooling') + ' position');
    lab.ht.setText(id === 'defrost' ? 'Electric heat: on for defrost' : heat ? 'Electric heat: off above balance point' : 'Electric heat: off');
    air.oIn.visible = air.oOut.visible = id !== 'defrost';
    air.oOut.userData.setColor(heat ? COOL : WARM);
    air.oIn.userData.setColor(ROOM);
    air.iIn.userData.setColor(ROOM);
    air.iOut.userData.setColor(id === 'cool' ? COOL : WARM);
    heatMat.emissiveIntensity = id === 'defrost' ? 2.2 : 0;
    if (id === 'defrost') frostLevel = Math.max(frostLevel, 0.8);
    if (id === 'heat') frostLevel = Math.max(frostLevel, 0.2);
    if (id === 'cool') frostLevel = 0;
    applyLook();
  };

  const S = {
    camera: { pos: [0.55, 1.35, 2.55], target: [0.0, 0.52, -0.02], fov: 38 },
    modes: [{ id: 'cool', label: 'Cooling' }, { id: 'heat', label: 'Heating' }, { id: 'defrost', label: 'Defrost' }],
    toggles: [{ id: 'xray', label: 'See the refrigerant', on: true }],
    setMode,
    setToggle(id, on) { if (id === 'xray') { xray = on; applyLook(); } },
    legend: [['hg', 'Hot gas'], ['hc', 'Condensing'], ['hl', 'Liquid'], ['mix', 'Liquid and flash gas'], ['lv', 'Suction vapour']],
    settle() { frostLevel = mode === 'heat' ? 0.55 : mode === 'defrost' ? 0.5 : 0; },
    update(dt, t) {
      t0 = t;
      if (mode !== 'defrost') ofan.userData.spin(dt, 820);
      bl.userData.spin(dt, 900);
      if (fl) fl.userData.update(dt);
      Object.values(air).forEach(a => { if (a.visible) a.userData.update(dt); });
      if (mode === 'heat') frostLevel = Math.min(0.75, frostLevel + dt * 0.04);
      if (mode === 'defrost') frostLevel = Math.max(0, frostLevel - dt * 0.12);
      frost.material.opacity = frostLevel * 0.95;
      frost.visible = frostLevel > 0.01;
      heatMat.emissiveIntensity = mode === 'defrost' ? 1.8 + Math.sin(t * 3) * 0.2 : 0;
    },
    info: {
      comp: ['Scroll compressor', 'Always pumps the same way: suction in the side, hot gas out the top. The reversing valve, not the compressor, decides which coil gets the hot gas.'],
      acc: ['Suction accumulator', 'Catches liquid refrigerant before it can reach the compressor, especially right after the valve reverses for defrost, and returns oil through a small hole in its pickup tube.'],
      rv: ['Four way reversing valve', 'Hot gas enters the top port. A slide inside connects the suction port (centre bottom) to one coil and sends the hot gas to the other. The pilot solenoid and its capillaries use the pressure difference to push the slide, so it only shifts while the compressor runs.'],
      ocoil: ['Outdoor coil', 'The condenser in cooling and defrost, the evaporator in heating. In heating it runs below freezing and frost builds on the fins, which is why the unit defrosts.'],
      ofan: ['Outdoor fan', 'Pulls outdoor air through the coil and blows it up and out the top. It stops during defrost so the hot gas melts the frost instead of heating the air.'],
      opiston: ['Outdoor piston', 'A fixed orifice in a housing. Flow into the outdoor coil (heating) seats the piston and forces refrigerant through its orifice. Flow the other way (cooling) lifts it so liquid passes freely, the job a check valve does in other designs.'],
      ipiston: ['Indoor piston', 'Meters refrigerant into the indoor coil in cooling and defrost, and lets liquid pass freely out of the coil in heating.'],
      svalves: ['Service valves', 'The large valve serves the vapour line and the small one the liquid line. They isolate the outdoor unit and carry the Schrader ports for gauges.'],
      lineset: ['Line set', 'The insulated vapour line carries hot gas to the indoor coil in heating and suction vapour back in cooling. The small liquid line carries liquid in both modes, in opposite directions.'],
      icoil: ['Indoor coil', 'The evaporator in cooling, the condenser in heating. In heating, the heat it releases is the heat absorbed outdoors plus the heat of compression.'],
      blower: ['Blower', 'A squirrel cage wheel that moves house air through the coil and the heat strips and into the supply ducts.'],
      heat: ['Electric heat strips', 'Supplementary heat for very cold weather below the balance point, and for tempering the air during defrost so the house does not get a blast of cold air.'],
      dline: ['Discharge line', 'Hot gas from the compressor to the reversing valve. In every mode this line is hot.'],
    },
  };
  setMode('cool');
  return S;
}
