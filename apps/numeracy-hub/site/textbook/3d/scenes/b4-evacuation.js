// Evacuation done right, then the standing vacuum (decay) test. A two stage vacuum pump pulls on both service ports
// through short, large diameter hoses and core removal tools with the cores out, and the micron gauge sits at the system,
// not at the pump. In the pump mode the reading falls below 500 microns. In the decay modes the valve at the core tool
// is closed, the pump stops, and the reading follows one of the three curves from the 2D chart, traced live: tight and
// dry levels off low, moisture rises then levels off higher, a leak keeps rising. Fifteen minutes run in ten seconds.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const base = P.box(1.6, 0.04, 0.6, m.charcoal, 0.008); base.position.y = 0.02; scene.add(base);

  // ---------- the decay curves, read from the 2D chart: minutes, microns
  const CURVES = {
    tight: [[0, 409], [2, 439], [5, 459], [10, 469], [15, 474]],
    moisture: [[0, 409], [1, 709], [3, 1009], [6, 1159], [10, 1209], [15, 1219]],
    leak: [[0, 409], [3, 809], [6, 1209], [9, 1609], [12, 2009], [15, 2409]],
  };
  const interp = (pts, x) => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], f = (x - x0) / (x1 - x0); return y0 + (y1 - y0) * f; } return pts[pts.length - 1][1]; };

  // ---------- vacuum pump
  const pump = new THREE.Group(); pump.position.set(-0.55, 0.04, 0.02); scene.add(pump);
  const shell = P.box(0.26, 0.14, 0.13, new THREE.MeshPhysicalMaterial({ color: 0x2a5aa8, metalness: 0.3, roughness: 0.4, clearcoat: 0.6 }), 0.02); shell.position.set(0.02, 0.09, 0); pump.add(shell);
  const motor = P.cyl(0.055, 0.12, m.compPaint, 40); motor.rotation.z = Math.PI / 2; motor.position.set(-0.13, 0.085, 0); pump.add(motor);
  for (let i = 0; i < 8; i++) { const fin = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.002, 6, 40), m.steel); fin.rotation.y = Math.PI / 2; fin.position.set(-0.17 + i * 0.012, 0.085, 0); pump.add(fin); }
  const handle = P.tube([[-0.07, 0.16, 0], [-0.07, 0.21, 0], [0.11, 0.21, 0], [0.11, 0.16, 0]], 0.007, m.charcoal, { bend: 0.02 }); pump.add(handle);
  const intake = P.cyl(0.011, 0.03, m.brass, 20); intake.position.set(0.12, 0.175, 0.03); pump.add(intake);
  const ballast = P.cyl(0.012, 0.016, m.redPaint, 20); ballast.position.set(0.06, 0.168, -0.035); pump.add(ballast);
  const sight = new THREE.Mesh(new THREE.CircleGeometry(0.016, 32), new THREE.MeshStandardMaterial({ color: 0xd8b04a, emissive: 0x5a4210, roughness: 0.2 })); sight.position.set(0.06, 0.06, 0.066); pump.add(sight);
  const switchLed = new THREE.Mesh(new THREE.SphereGeometry(0.006, 12, 8), new THREE.MeshStandardMaterial({ color: 0x1d5e2c, emissive: 0x1d5e2c, emissiveIntensity: 1 })); switchLed.position.set(-0.03, 0.13, 0.066); pump.add(switchLed);

  // ---------- the system: a condensing unit with two service valves
  const sys = new THREE.Group(); sys.position.set(0.42, 0.04, -0.05); scene.add(sys);
  const cab = P.box(0.42, 0.34, 0.32, new THREE.MeshPhysicalMaterial({ color: 0xaeb4ba, metalness: 0.3, roughness: 0.45, clearcoat: 0.5 }), 0.012); cab.position.set(0, 0.17, 0); sys.add(cab);   // its own material, so it can turn see-through
  for (let i = 0; i < 9; i++) { const louver = P.box(0.3, 0.004, 0.006, m.charcoal, 0.001); louver.position.set(0.02, 0.07 + i * 0.026, 0.162); sys.add(louver); }
  const svc = [[-0.17, 0.05, 0.19, 0.012], [-0.17, 0.11, 0.19, 0.008]];        // suction (larger) and liquid line valves
  svc.forEach(([x, y, z, r]) => { const v = P.box(0.04, 0.035, 0.035, m.brass, 0.004); v.position.set(x - 0.03, y, z - 0.02); sys.add(v); const line = P.cyl(r, 0.12, m.copper, 20); line.rotation.x = Math.PI / 2; line.position.set(x - 0.03, y, z - 0.1); sys.add(line); });

  // ---------- core removal tools on each service port, with a ball valve to isolate
  const coreTools = svc.map(([x, y, z]) => {
    const g = new THREE.Group(); g.position.set(x - 0.03 - 0.045, y, z - 0.02); sys.add(g);
    const body = P.cyl(0.012, 0.1, m.brass, 24); body.rotation.z = Math.PI / 2; g.add(body);
    const rod = P.cyl(0.004, 0.08, m.chrome, 12); rod.rotation.z = Math.PI / 2; rod.position.x = -0.08; g.add(rod);
    const knob = P.cyl(0.01, 0.014, m.charcoal, 16); knob.rotation.z = Math.PI / 2; knob.position.x = -0.125; g.add(knob);
    const side = P.cyl(0.009, 0.03, m.brass, 16); side.rotation.x = Math.PI / 2; side.position.set(-0.01, 0, 0.022); g.add(side);
    const lever = new THREE.Group(); lever.position.set(0.02, 0.013, 0); g.add(lever);
    const bar = P.box(0.004, 0.004, 0.05, m.redPaint, 0.001); bar.position.z = 0.025; lever.add(bar);
    return { g, lever };
  });
  // micron gauge on the second tool's port: at the system, not the pump
  const gauge = new THREE.Group(); gauge.position.set(svc[1][0] - 0.12, svc[1][1] + 0.07, svc[1][2] + 0.0); sys.add(gauge);
  const gBody = P.box(0.06, 0.09, 0.025, m.yellowPaint, 0.008); gauge.add(gBody);
  const screen = P.box(0.046, 0.026, 0.002, new THREE.MeshStandardMaterial({ color: 0x1a1512, emissive: 0x0a2a10 }), 0.002); screen.position.set(0, 0.018, 0.013); gauge.add(screen);
  const gStem = P.cyl(0.004, 0.05, m.brass, 12); gStem.position.set(0, -0.06, 0); gauge.add(gStem);

  // ---------- hoses: short, large diameter
  const hoseMat = new THREE.MeshPhysicalMaterial({ color: 0x1b1c1e, roughness: 0.6, clearcoat: 0.3 });
  scene.updateMatrixWorld(true);
  const ports = coreTools.map(t => { const p = new THREE.Vector3(); t.g.localToWorld(p.set(-0.01, 0, 0.037)); return p; });
  const inlet = new THREE.Vector3(); pump.localToWorld(inlet.set(0.12, 0.19, 0.03));
  const tee = V(-0.2, 0.2, 0.2);
  const hosePts = [[inlet, V(inlet.x + 0.04, inlet.y + 0.08, inlet.z + 0.05), V(tee.x - 0.06, tee.y + 0.02, tee.z), tee], ...ports.map(p => [tee, V((tee.x + p.x) / 2, Math.max(tee.y, p.y) + 0.05, (tee.z + p.z) / 2 + 0.04), V(p.x, p.y, p.z + 0.04), p])];
  const curves = hosePts.map(pts => new THREE.CatmullRomCurve3(pts));
  curves.forEach(c => scene.add(new THREE.Mesh(new THREE.TubeGeometry(c, 80, 0.0095, 14, false), hoseMat)));
  const teeBody = P.cyl(0.016, 0.04, m.brass, 20); teeBody.rotation.z = Math.PI / 2; teeBody.position.copy(tee); scene.add(teeBody);

  // ---------- molecules in the hoses while pumping, and air entering at a leak
  const mol = new THREE.InstancedMesh(new THREE.SphereGeometry(0.005, 10, 8), new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.4 }), 54);
  const mseed = Array.from({ length: 54 }, (_, i) => [i % 3, Math.random()]); scene.add(mol);
  const leakPt = V(0.21, 0.13, 0.1);
  const leakMol = new THREE.InstancedMesh(new THREE.SphereGeometry(0.005, 10, 8), new THREE.MeshStandardMaterial({ color: 0xd2181f, emissive: 0x5a0a0c }), 12); scene.add(leakMol);
  const vap = new THREE.InstancedMesh(new THREE.SphereGeometry(0.008, 10, 8), new THREE.MeshBasicMaterial({ color: 0x7fb7e6, transparent: true, opacity: 0.6, depthWrite: false }), 16); scene.add(vap);

  // ---------- the graph
  const GX = -0.25, GY = 0.44, GW = 0.62, GH = 0.36, gx = t => GX + t / 15 * GW, gy = mu => GY + mu / 2500 * GH;
  const board = P.box(GW + 0.12, GH + 0.1, 0.012, new THREE.MeshStandardMaterial({ color: 0xfbfbf8, roughness: 0.9 }), 0.004); board.position.set(GX + GW / 2 - 0.01, GY + GH / 2 + 0.01, -0.28); scene.add(board);
  const faint = new THREE.MeshStandardMaterial({ color: 0xd8d2c8 }), ink = new THREE.MeshStandardMaterial({ color: 0x1a1512 });
  [500, 1000, 1500, 2000, 2500].forEach(mu => { const l = P.box(GW, 0.0012, 0.001, mu === 500 ? new THREE.MeshStandardMaterial({ color: 0x1d5e2c }) : faint, 0); l.position.set(GX + GW / 2, gy(mu), -0.272); scene.add(l); ctx.label(String(mu), V(GX - 0.035, gy(mu), -0.27)); });
  [0, 5, 10, 15].forEach(t => ctx.label(t + ' min', V(gx(t), GY - 0.025, -0.27)));
  const axisX = P.box(GW, 0.0025, 0.001, ink, 0); axisX.position.set(GX + GW / 2, GY, -0.271); scene.add(axisX);
  const axisY = P.box(0.0025, GH, 0.001, ink, 0); axisY.position.set(GX, GY + GH / 2, -0.271); scene.add(axisY);
  const COL = { tight: 0x1d5e2c, moisture: 0xbf8d00, leak: 0xd2181f };
  const traces = {};
  Object.entries(CURVES).forEach(([k, pts]) => {
    const path = new THREE.CurvePath(); for (let i = 1; i < pts.length; i++) path.add(new THREE.LineCurve3(V(gx(pts[i - 1][0]), gy(pts[i - 1][1]), -0.268), V(gx(pts[i][0]), gy(pts[i][1]), -0.268)));
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(path, 200, 0.0018, 6, false), new THREE.MeshStandardMaterial({ color: COL[k], transparent: true, opacity: 0.75 })));
    const geo = new THREE.TubeGeometry(path, 300, 0.0034, 8, false), mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: COL[k], emissive: COL[k], emissiveIntensity: 0.3 })); mesh.visible = false; scene.add(mesh);
    traces[k] = { geo, mesh };
  });
  ctx.label('tight and dry: levels off', V(gx(13), gy(474) + 0.02, -0.26));
  ctx.label('moisture: rises, then levels', V(gx(12.5), gy(1219) + 0.02, -0.26));
  ctx.label('leak: keeps rising', V(gx(10.5), gy(1800) + 0.02, -0.26), { cls: 'hi' });

  // ---------- labels
  const reading = ctx.label('', V(0.42 + svc[1][0] - 0.12, 0.04 + svc[1][1] + 0.14, -0.05 + svc[1][2]), { cls: 'hi' });
  const state = ctx.label('', V(-0.55, 0.36, 0.05));
  ctx.label('Cores out, valve at each core tool', V(0.15, 0.06, 0.28));
  ctx.label('Short, large diameter hoses', V(-0.22, 0.3, 0.24));
  ctx.label('Micron gauge at the system, not the pump', V(0.08, 0.27, 0.22), { cls: 'lo' });
  ctx.label('Ballast', V(-0.49, 0.25, -0.06));

  let mode = 'pump', t0 = 0, tt = 0;
  const dummy = new THREE.Object3D();
  const pose = t => {
    const c = t - t0, run = mode === 'pump';
    // pump down from 5000 to 380 microns, or the decay curve over 15 "minutes" in 10 seconds
    let mu, min = 0;
    if (run) mu = 380 + (5000 - 380) * Math.exp(-c * 0.55);
    else { min = Math.min(15, c * 1.5); mu = interp(CURVES[mode], min); }
    reading.setText(Math.round(mu) + ' microns' + (run ? '' : ' · ' + min.toFixed(1) + ' min'));
    state.setText(run ? 'Pump running, valves open' : 'Valves closed, pump isolated and off');
    coreTools.forEach(k => { k.lever.rotation.x = run ? 0 : Math.PI / 2; });
    switchLed.material.emissiveIntensity = run ? 1 : 0.05;
    pump.position.y = 0.04 + (run ? 0.0012 * Math.sin(t * 90) : 0);
    Object.entries(traces).forEach(([k, tr]) => { tr.mesh.visible = k === mode; if (k === mode) tr.geo.setDrawRange(0, Math.floor(min / 15 * 300) * 8 * 6); });
    // molecules drawn out through the hoses while pumping
    for (let i = 0; i < 54; i++) {
      const [h, p] = mseed[i]; let pos;
      if (!run) { dummy.scale.setScalar(0.0001); dummy.position.set(0, -1, 0); }
      else { const u = (p + c * 0.5) % 1, seg = h === 0 ? 0 : h; if (seg === 0) pos = curves[0].getPointAt(1 - u); else pos = u < 0.5 ? curves[seg].getPointAt(1 - u * 2) : curves[0].getPointAt(1 - (u - 0.5) * 2); dummy.position.copy(pos); dummy.scale.setScalar(Math.max(0.3, mu / 5000 + 0.3)); }
      dummy.updateMatrix(); mol.setMatrixAt(i, dummy.matrix);
    }
    mol.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 12; i++) { const u = ((i / 12) + c * 0.6) % 1; dummy.position.copy(leakPt).add(V(-u * 0.12, 0.01 * Math.sin(u * 20 + i), -u * 0.05)); dummy.scale.setScalar(mode === 'leak' ? 1 : 0.0001); dummy.updateMatrix(); leakMol.setMatrixAt(i, dummy.matrix); }
    leakMol.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 16; i++) { const u = ((i / 16) + c * 0.35) % 1, a = i * 2.4; dummy.position.set(0.42 + 0.08 * Math.cos(a), 0.06 + u * 0.25, -0.05 + 0.08 * Math.sin(a)); dummy.scale.setScalar(mode === 'moisture' && min < 8 ? 1 - u : 0.0001); dummy.updateMatrix(); vap.setMatrixAt(i, dummy.matrix); }
    vap.instanceMatrix.needsUpdate = true;
  };
  const leakDot = new THREE.Mesh(new THREE.SphereGeometry(0.009, 12, 8), new THREE.MeshStandardMaterial({ color: 0xd2181f, emissive: 0xd2181f, emissiveIntensity: 0.6 })); leakDot.position.copy(leakPt); scene.add(leakDot);
  const setMode = id => { mode = id; t0 = tt; leakDot.visible = id === 'leak'; cab.material.transparent = id === 'moisture'; cab.material.opacity = id === 'moisture' ? 0.55 : 1; pose(tt); };
  setMode('pump');
  return {
    camera: { pos: [0.0, 0.6, 1.58], target: [0, 0.38, 0], fov: 36 },
    minDistance: 0.3,
    modes: [{ id: 'pump', label: 'Pump down' }, { id: 'tight', label: 'Decay: tight and dry' }, { id: 'moisture', label: 'Decay: moisture' }, { id: 'leak', label: 'Decay: leak' }],
    setMode,
    phase(t) { tt = t; pose(t); },
    update(dt) { tt += dt; pose(tt); },
    info: {},
  };
}
