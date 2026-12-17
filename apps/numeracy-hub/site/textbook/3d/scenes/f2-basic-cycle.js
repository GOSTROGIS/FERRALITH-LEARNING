// The basic vapour compression cycle on a refrigeration trainer:
// hermetic compressor, air cooled condenser with fan, receiver, filter drier, sight glass,
// liquid line solenoid, TXV with remote bulb, forced air evaporator, insulated suction line,
// and gauges on the suction and discharge service ports. R-134a at -10°C / 40°C.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const B = 0.05;                     // top of the base plate
  const pipes = [];                   // copper runs that turn to glass in refrigerant view
  const segs = [];                    // flow segments
  const spinners = [];

  // ---------------- base: powder coated steel plate on rubber feet
  const base = P.box(2.35, 0.035, 0.95, m.charcoal, 0.01); base.position.set(0, B - 0.0175, 0); scene.add(base);
  for (const [x, z] of [[1.1, 0.4], [-1.1, 0.4], [1.1, -0.4], [-1.1, -0.4]]) { const f = P.cyl(0.035, 0.03, m.rubber); f.position.set(x, 0.0, z); scene.add(f); }

  // ---------------- compressor (turned so the suction stub faces the evaporator side)
  const comp = P.hermeticCompressor({ h: 0.38, r: 0.15 });
  comp.position.set(-0.78, B, 0.24);
  comp.rotation.y = Math.PI;
  scene.add(comp); comp.updateMatrixWorld(true);
  ctx.pickable(comp, 'comp');
  const cS = comp.localToWorld(comp.userData.anchors.suction.clone());
  const cD = comp.localToWorld(comp.userData.anchors.discharge.clone());

  // ---------------- condenser: coil on a galvanized frame, fan and guard behind
  const cond = P.finCoil({ w: 0.66, h: 0.46, d: 0.06, rows: 2, passes: 10, fpi: 14 });
  cond.position.set(-0.6, B + 0.08, -0.3);
  scene.add(cond); cond.updateMatrixWorld(true);
  ctx.pickable(cond, 'cond');
  for (const s of [-1, 1]) { const leg = P.box(0.03, 0.09, 0.09, m.galv, 0.003); leg.position.set(-0.6 + s * 0.3, B + 0.045, -0.3); scene.add(leg); }
  const shroud = P.lathe([[0.25, -0.05], [0.255, -0.05], [0.255, 0.05], [0.29, 0.07], [0.29, 0.075], [0.25, 0.075]], m.galv, 64);
  shroud.rotation.x = Math.PI / 2; shroud.position.set(-0.6, B + 0.31, -0.4); scene.add(shroud);
  const cfan = P.propFan({ r: 0.22, blades: 4 }); cfan.position.set(-0.6, B + 0.31, -0.42); scene.add(cfan); spinners.push([cfan, 1100]);
  const cmot = P.fanMotor(0.06, 0.1); cmot.position.set(-0.6, B + 0.31, -0.52); cmot.rotation.y = Math.PI; scene.add(cmot);
  const cg = P.fanGuard(0.27); cg.position.set(-0.6, B + 0.31, -0.475); scene.add(cg);
  for (const s of [-1, 1]) { const st = P.box(0.02, 0.36, 0.02, m.galv, 0.002); st.position.set(-0.6 + s * 0.29, B + 0.18, -0.47); scene.add(st); }

  // ---------------- receiver under the condenser outlet side
  const rec = P.receiver(0.34, 0.058);
  rec.position.set(-0.05, B + 0.08, -0.22);
  scene.add(rec); rec.updateMatrixWorld(true);
  ctx.pickable(rec, 'rec');
  const rIn = rec.localToWorld(rec.userData.anchors.inlet.clone());
  const rOut = rec.localToWorld(rec.userData.anchors.outlet.clone());

  // ---------------- evaporator: unit cooler style coil in a galvanized housing, open front
  const evap = P.finCoil({ w: 0.5, h: 0.36, d: 0.06, rows: 2, passes: 10, fpi: 8 });
  evap.position.set(0.78, B + 0.14, -0.22);
  evap.rotation.y = Math.PI;                    // headers on the left, toward the liquid line
  scene.add(evap); evap.updateMatrixWorld(true);
  ctx.pickable(evap, 'evap');
  const hz = -0.22;
  const top = P.box(0.68, 0.012, 0.3, m.galv, 0.003); top.position.set(0.8, B + 0.53, hz - 0.03); scene.add(top);
  const backp = P.box(0.68, 0.48, 0.012, m.galv, 0.003); backp.position.set(0.8, B + 0.29, hz - 0.18); scene.add(backp);
  const sidep = P.box(0.012, 0.48, 0.3, m.galv, 0.003); sidep.position.set(1.14, B + 0.29, hz - 0.03); scene.add(sidep);
  const pan = P.box(0.66, 0.03, 0.28, m.galv, 0.004); pan.position.set(0.8, B + 0.1, hz - 0.03); scene.add(pan);
  const drain = P.cyl(0.012, 0.08, m.whitePlastic); drain.position.set(1.05, B + 0.05, hz + 0.05); scene.add(drain);
  const ef = P.propFan({ r: 0.13, blades: 5, pitch: 0.5 });
  ef.position.set(0.8, B + 0.32, hz - 0.1); scene.add(ef); spinners.push([ef, 1550]);
  const eg = P.fanGuard(0.155); eg.position.set(0.8, B + 0.32, hz - 0.075); scene.add(eg);
  const efm = P.fanMotor(0.045, 0.07); efm.position.set(0.8, B + 0.32, hz - 0.15); efm.rotation.y = Math.PI; scene.add(efm);

  // ---------------- pipe helper: a copper run that also feeds the flow system
  const run = (pts, r, state, opts = {}) => {
    const t = P.tube(pts, r, m.copper, opts);
    scene.add(t); pipes.push(t);
    if (state) segs.push({ curve: t.userData.curve, state, r: r * 0.7 });
    if (opts.ins) { const f = P.insulate(t.userData.curve, r, opts.insFrom || 0); f.userData.foam = true; scene.add(f); pipes.push(f); }
    if (opts.pick) ctx.pickable(t, opts.pick);
    return t;
  };
  const coilSegs = (coil, states) => {         // flow through a coil's serpentine, split by pass
    const pts = coil.userData.circuit.map(p => coil.localToWorld(p.clone()));
    const passes = pts.length / 2;
    let i0 = 0;
    states.forEach(([state, n]) => {
      const sl = pts.slice(i0 * 2, Math.min(passes, i0 + n) * 2 + (i0 + n < passes ? 1 : 0));
      segs.push({ curve: P.polyCurve(sl), state, r: 0.003 });
      i0 += n;
    });
    return pts;
  };

  // ---------------- discharge line: compressor top to the condenser inlet header
  const cIn = cond.localToWorld(cond.userData.inlet.clone());
  const cOut = cond.localToWorld(cond.userData.outlet.clone());
  run([cD, [cD.x, B + 0.62, cD.z], [cD.x, B + 0.62, -0.08], [cIn.x + 0.06, B + 0.62, -0.08], [cIn.x + 0.06, cIn.y, cIn.z], [cIn.x, cIn.y, cIn.z]], 0.0079, 'hg', { pick: 'dline' });
  coilSegs(cond, [['hg', 4], ['hc', 12], ['hl', 4]]);

  // ---------------- condensate line: condenser outlet down into the receiver
  run([[cOut.x, cOut.y, cOut.z], [cOut.x + 0.1, cOut.y, cOut.z], [cOut.x + 0.1, B + 0.26, cOut.z], [rIn.x, B + 0.26, rIn.z], [rIn.x, rIn.y, rIn.z]], 0.0079, 'hl');

  // ---------------- liquid line: receiver king valve, drier, sight glass, solenoid, TXV
  const txv = P.txv();
  const evIn = evap.localToWorld(evap.userData.inlet.clone());
  const evOut = evap.localToWorld(evap.userData.outlet.clone());
  const txvPos = V(evIn.x - 0.12, evIn.y + 0.075, evIn.z);
  txv.position.copy(txvPos);
  scene.add(txv); txv.updateMatrixWorld(true);
  ctx.pickable(txv, 'txv');
  const LY = B + 0.16, LZ = 0.08;
  const drier = P.filterDrier(0.17, 0.03); drier.rotation.z = Math.PI / 2; drier.position.set(0.12, LY, LZ); scene.add(drier); ctx.pickable(drier, 'drier');
  const sg = P.sightGlass(); sg.position.set(0.33, LY, LZ); scene.add(sg); ctx.pickable(sg, 'sg');
  const sol = P.solenoidValve(); sol.position.set(0.46, LY, LZ); scene.add(sol); ctx.pickable(sol, 'sol');
  run([[rOut.x, rOut.y, rOut.z], [rOut.x + 0.05, rOut.y, rOut.z], [rOut.x + 0.05, LY, rOut.z], [rOut.x + 0.05, LY, LZ], [0.12 - 0.115, LY, LZ]], 0.0063, 'hl', { pick: 'lline' });
  run([[0.12 + 0.115, LY, LZ], [0.33 - 0.053, LY, LZ]], 0.0063, 'hl');
  run([[0.33 + 0.053, LY, LZ], [0.46 - 0.06, LY, LZ]], 0.0063, 'hl');
  const tIn = txv.localToWorld(txv.userData.anchors.inlet.clone());
  run([[0.46 + 0.06, LY, LZ], [0.56, LY, LZ], [0.56, LY, txvPos.z], [0.56, tIn.y, tIn.z], [tIn.x, tIn.y, tIn.z]], 0.0063, 'hl');
  const tOut = txv.localToWorld(txv.userData.anchors.outlet.clone());
  run([[tOut.x, tOut.y, tOut.z], [tOut.x, evIn.y, evIn.z], [evIn.x, evIn.y, evIn.z]], 0.0063, 'mix', { bend: 0.03 });
  coilSegs(evap, [['mix', 16], ['lv', 4]]);

  // ---------------- suction line: evaporator outlet, bulb, insulated run back to the compressor
  const sY = B + 0.06;
  run([[evOut.x, evOut.y, evOut.z], [evOut.x - 0.16, evOut.y, evOut.z], [evOut.x - 0.16, sY + 0.02, evOut.z], [evOut.x - 0.16, sY + 0.02, 0.38], [cS.x + 0.26, sY + 0.02, 0.38], [cS.x + 0.26, cS.y, 0.38], [cS.x + 0.26, cS.y, cS.z], [cS.x, cS.y, cS.z]], 0.0111, 'lv', { ins: true, insFrom: 0.1, pick: 'sline', bend: 0.07 });
  const bulb = P.bulb(); bulb.position.set(evOut.x - 0.08, evOut.y, evOut.z); scene.add(bulb); ctx.pickable(bulb, 'bulb');
  const capStart = txv.localToWorld(txv.userData.anchors.capStart.clone());
  scene.add(P.tube([capStart, [capStart.x, capStart.y + 0.05, capStart.z], [capStart.x + 0.03, capStart.y + 0.09, capStart.z + 0.03], [evOut.x - 0.08, capStart.y + 0.09, evOut.z + 0.03], [evOut.x - 0.08, evOut.y + 0.02, evOut.z + 0.02]], 0.0018, m.copperWarm, { bend: 0.02 }));
  const eqS = txv.localToWorld(txv.userData.anchors.equalizer.clone());
  scene.add(P.tube([eqS, [eqS.x, eqS.y, eqS.z - 0.03], [evOut.x - 0.13, eqS.y, eqS.z - 0.03], [evOut.x - 0.13, evOut.y, evOut.z - 0.012]], 0.0025, m.copperWarm, { bend: 0.015 }));

  // ---------------- gauges on stand tubes from the service ports
  const gauges = {};
  const addGauge = (kind, at, value) => {
    const port = P.servicePort(kind === 'low' ? m.bluePaint : m.redPaint);
    port.position.copy(at); scene.add(port);
    scene.add(P.tube([[at.x, at.y + 0.035, at.z], [at.x, at.y + 0.1, at.z], [at.x, at.y + 0.1, at.z + 0.05]], 0.003, m.steel, { bend: 0.02 }));
    const g = P.gauge({ kind, r: 0.055 });
    g.position.set(at.x, at.y + 0.1, at.z + 0.07); g.rotation.y = 0.45;
    scene.add(g); g.userData.setValue(value); gauges[kind] = { g, value };
    ctx.pickable(g, kind === 'low' ? 'glow' : 'ghigh');
  };
  addGauge('low', V(cS.x + 0.26, sY + 0.05, 0.38), 99);
  addGauge('high', V(cD.x, B + 0.62 + 0.008, -0.03), 915);

  // ---------------- labels
  const L = (t, p, cls) => ctx.label(t, V(...p), { cls });
  L('Compressor', [comp.position.x - 0.05, B + 0.3, comp.position.z + 0.16]);
  L('Condenser', [-0.92, B + 0.5, -0.27]);
  L('Condenser fan', [-0.6, B + 0.58, -0.44]);
  L('Receiver', [-0.05, B + 0.18, -0.18]);
  L('Filter drier', [0.1, LY - 0.06, LZ + 0.05]);
  L('Sight glass', [0.33, LY + 0.06, LZ]);
  L('Solenoid valve', [0.46, LY + 0.13, LZ]);
  L('TXV', [txvPos.x, txvPos.y + 0.09, txvPos.z]);
  L('TXV bulb', [evOut.x - 0.08, evOut.y - 0.03, evOut.z + 0.02]);
  L('Evaporator', [1.0, B + 0.45, -0.07]);
  L('Discharge line', [cD.x, B + 0.65, -0.3], 'hi');
  L('Liquid line', [0.6, LY - 0.03, LZ + 0.06], 'hi');
  L('Suction line', [0.2, sY + 0.05, 0.4], 'lo');
  L('Low side 99 kPa', [cS.x + 0.33, sY + 0.2, 0.45], 'lo');
  L('High side 915 kPa', [cD.x + 0.08, B + 0.8, 0.04], 'hi');

  // ---------------- refrigerant particles (shown in refrigerant view)
  const fl = P.flow(segs, { speed: 0.32, size: 0.0045 });
  scene.add(fl);
  const fadedFin = m.fin.clone(); fadedFin.transparent = true; fadedFin.opacity = 0.12; fadedFin.depthWrite = false;

  const setMode = id => {
    const glass = id === 'flow';
    fl.visible = glass;
    pipes.forEach(p => {
      if (p.userData.foam) p.visible = !glass;
      else p.material = glass ? m.pipeGlass : m.copper;
    });
    [cond, evap].forEach(c => c.traverse(o => {
      if (o.isInstancedMesh) o.material = glass ? fadedFin : m.fin;
      else if (o.isMesh && (o.material === m.copper || o.material === m.copperWarm || o.material === m.pipeGlass)) o.material = glass ? m.pipeGlass : m.copper;
    }));
    if (S.legendEl) S.legendEl.style.display = glass ? '' : 'none';
  };

  const S = {
    camera: { pos: [1.3, 1.15, 1.95], target: [0.1, 0.24, -0.06], fov: 38 },
    modes: [{ id: 'flow', label: 'See the refrigerant' }, { id: 'real', label: 'As built' }],
    setMode,
    legend: [['hg', 'Hot gas'], ['hc', 'Condensing'], ['hl', 'Liquid'], ['mix', 'Liquid and flash gas'], ['lv', 'Suction vapour']],
    update(dt, t) {
      spinners.forEach(([f, rpm]) => f.userData.spin(dt, rpm));
      fl.userData.update(dt);
      gauges.low.g.userData.setValue(gauges.low.value + Math.sin(t * 2.1) * 2);
      gauges.high.g.userData.setValue(gauges.high.value + Math.sin(t * 1.7 + 1) * 6);
    },
    info: {
      comp: ['Compressor', 'Draws low pressure vapour from the suction line at about 200 kPa absolute and pushes it into the discharge line at about 1017 kPa absolute. Compression adds heat, so the gas leaves hot, about 46°C in this cycle.'],
      cond: ['Condenser', 'The fan pulls room air through the fins. The hot gas first gives up its superheat, then condenses at 40°C, then the last passes subcool the liquid. All the heat absorbed in the evaporator, plus the heat of compression, leaves here.'],
      rec: ['Receiver', 'Stores liquid refrigerant so the system has enough charge in every condition and during pump down. The king valve at its outlet isolates it for service.'],
      drier: ['Filter drier', 'Desiccant beads remove moisture and acid, and a filter traps dirt, before the liquid reaches the metering device. A temperature drop across it means it is restricted.'],
      sg: ['Sight glass', 'A full, clear column of liquid shows the liquid line is solid. Bubbles can mean low charge or a restriction upstream. The green dot shows a dry system; yellow means moisture.'],
      sol: ['Liquid line solenoid valve', 'Opens when the thermostat calls for cooling and closes when it is satisfied, so the compressor can pump the low side down before it stops.'],
      txv: ['Thermostatic expansion valve', 'Drops the liquid from high to low pressure and meters just enough refrigerant to keep the evaporator full while holding a set superheat at the outlet. Part of the liquid flashes to vapour as it passes through, cooling the rest to -10°C.'],
      bulb: ['TXV sensing bulb', 'Clamped to the suction line at the evaporator outlet. Its pressure pushes the valve open as the suction line warms (more superheat) and lets it close as the line cools.'],
      evap: ['Evaporator', 'Low pressure liquid boils at -10°C and absorbs heat from the air blown across the coil. By the outlet all of it has boiled and the vapour is slightly superheated.'],
      dline: ['Discharge line', 'Carries hot, high pressure vapour from the compressor to the condenser. It is the hottest line in the system.'],
      lline: ['Liquid line', 'Carries warm, high pressure liquid from the receiver to the TXV. It should be full of liquid, slightly subcooled, with no flash gas.'],
      sline: ['Suction line', 'Carries cool, low pressure vapour back to the compressor. It is insulated so it does not sweat or pick up heat that does no useful cooling.'],
      glow: ['Low side gauge', '99 kPa gauge, or 200.6 kPa absolute. For R-134a that is a saturation temperature of -10°C, the temperature at which the refrigerant boils in the evaporator.'],
      ghigh: ['High side gauge', '915 kPa gauge, or 1016.6 kPa absolute. For R-134a that is a saturation temperature of 40°C, the condensing temperature.'],
    },
  };
  setMode('flow');
  return S;
}
