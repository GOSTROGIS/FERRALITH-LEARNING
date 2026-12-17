// Pitot tube in a duct, Level 2 B5. A duct 24 by 12 in (2.0 sq ft), cut open, carries air left to right. Velocity is
// highest in the centre and falls toward the walls. The profile is drawn with a 1/7 power law as an illustration, and the
// centre velocity is an example. The pitot tube enters through the top, its tip faces upstream and reads total pressure,
// and its side holes read static pressure. Tip to the HIGH port and side holes to the LOW port, the digital manometer
// shows velocity pressure, and V = 4005 x sqrt(VP) gives fpm for standard air (VP in in. w.c.). The traverse view steps the
// tube through five equal-area points across the height, averages the velocities (not the pressures) and shows why one
// centre reading reads high. Flow (cfm) = area (sq ft) x average velocity (fpm).
export default function (ctx) {
  const { THREE, P, scene, renderer } = ctx;
  renderer.localClippingEnabled = true;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const IN = 0.0254, HH = 12 * IN, WW = 24 * IN, AREA = 2.0, K = 4005;
  const DY = 0.85, LEN = 1.5;
  const SP = 0.5, VC = 4005 * 0.5;                                 // example static 0.50 in. w.c., centre VP 0.250 so V = 2002.5 fpm
  const prof = y => VC * Math.pow(Math.max(0, 1 - Math.abs(2 * y / HH)), 1 / 7);   // y measured from the duct centre line
  const vp = v => (v / K) * (v / K);
  const POINTS = [-0.4, -0.2, 0, 0.2, 0.4].map(f => f * HH);

  // ---------------------------------------------------------------- duct, cut open
  const cut = [new THREE.Plane(V(0, 0, -1), 0)];
  const ductM = new THREE.MeshStandardMaterial({ color: 0xbfc5cb, metalness: 0.75, roughness: 0.35, side: THREE.DoubleSide, clippingPlanes: cut });
  const duct = new THREE.Mesh(new THREE.BoxGeometry(LEN, HH, WW), ductM); duct.position.set(0, DY, 0); scene.add(duct);
  const flangeM = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.7, roughness: 0.35, clippingPlanes: cut });
  [-LEN / 2, LEN / 2].forEach(x => { const f = new THREE.Mesh(new THREE.BoxGeometry(0.02, HH + 0.04, WW + 0.04), flangeM); f.position.set(x, DY, 0); scene.add(f); });

  // velocity profile arrows on the cut face
  const arrowM = new THREE.MeshStandardMaterial({ color: 0x2f7fd0, emissive: 0x123a66, emissiveIntensity: 0.5 });
  const AX = -0.62;
  for (let i = 0; i <= 12; i++) {
    const y = -HH / 2 + HH * (i + 0.5) / 13, L = 0.28 * prof(y) / VC;
    const sh = P.cyl(0.003, L, arrowM, 8); sh.rotation.z = -Math.PI / 2; sh.position.set(AX + L / 2, DY + y, 0.01); scene.add(sh);
    const hd = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.022, 10), arrowM); hd.rotation.z = -Math.PI / 2; hd.position.set(AX + L + 0.008, DY + y, 0.01); scene.add(hd);
  }
  const envPts = Array.from({ length: 60 }, (_, i) => { const y = -HH / 2 + HH * i / 59; return V(AX + 0.28 * prof(y) / VC + 0.02, DY + y, 0.01); });
  const env = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(envPts), 80, 0.0025, 6), new THREE.MeshStandardMaterial({ color: 0xd2181f })); scene.add(env);

  // air particles at a speed set by the profile
  const NA = 160, airM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.005, 8, 6), new THREE.MeshStandardMaterial({ color: 0x8fc8ff, emissive: 0x3a7ad0, emissiveIntensity: 0.5 }), NA); scene.add(airM);
  const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  const ap = Array.from({ length: NA }, (_, i) => ({ x: rnd(i, 1), y: (rnd(i, 2) - 0.5) * HH * 0.96, z: -rnd(i, 3) * WW * 0.48 }));
  const dummy = new THREE.Object3D();

  // ---------------------------------------------------------------- pitot tube
  const XP = 0.18, steel = new THREE.MeshStandardMaterial({ color: 0xc9ced3, metalness: 0.85, roughness: 0.25 });
  const pitot = new THREE.Group(); scene.add(pitot);
  const stemTop = DY + HH / 2 + 0.22;
  const stem = P.cyl(0.007, 1, steel, 16); pitot.add(stem);
  const tipT = P.tube([V(0, 0, 0), V(-0.12, 0, 0)], 0.007, steel, { bend: 0.012 }); pitot.add(tipT);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.007, 12, 8), steel); nose.position.set(-0.12, 0, 0); pitot.add(nose);
  for (let i = 0; i < 6; i++) { const h = new THREE.Mesh(new THREE.CircleGeometry(0.0016, 8), new THREE.MeshBasicMaterial({ color: 0x1a1512 })); const a = i / 6 * Math.PI * 2; h.position.set(-0.07, Math.cos(a) * 0.0072, Math.sin(a) * 0.0072); h.lookAt(V(-0.07, Math.cos(a), Math.sin(a))); pitot.add(h); }
  const tipHole = new THREE.Mesh(new THREE.CircleGeometry(0.002, 10), new THREE.MeshBasicMaterial({ color: 0x1a1512 })); tipHole.position.set(-0.1272, 0, 0); tipHole.rotation.y = -Math.PI / 2; pitot.add(tipHole);
  const head = P.box(0.03, 0.03, 0.03, steel, 0.004); scene.add(head);
  const barbT = P.cyl(0.004, 0.03, steel, 10), barbS = P.cyl(0.004, 0.03, steel, 10); scene.add(barbT); scene.add(barbS);
  barbT.rotation.z = Math.PI / 2; barbS.rotation.x = Math.PI / 2;

  // ---------------------------------------------------------------- digital manometer
  const MX = 0.95, MY = 1.42;
  const meter = P.box(0.22, 0.32, 0.05, new THREE.MeshPhysicalMaterial({ color: 0xffbc00, roughness: 0.45, clearcoat: 0.5 }), 0.012); meter.position.set(MX, MY, 0.06); scene.add(meter);
  const disp = P.decal(0.18, 0.15, (g, W, H) => { g.fillStyle = '#cfd8c4'; g.fillRect(0, 0, W, H); }, 2400);
  disp.material = new THREE.MeshBasicMaterial({ map: disp.material.map, toneMapped: false }); disp.position.set(MX, MY + 0.05, 0.088); scene.add(disp);
  const cvs = disp.material.map.image;
  const draw = (vpv, v, tag) => {
    const g = cvs.getContext('2d'), W = cvs.width, H = cvs.height;
    g.fillStyle = '#cfd8c4'; g.fillRect(0, 0, W, H); g.fillStyle = '#1a1f16'; g.textAlign = 'right';
    g.font = Math.round(H * 0.12) + 'px Arial'; g.textAlign = 'left'; g.fillText(tag, W * 0.05, H * 0.15);
    g.textAlign = 'right'; g.font = 'bold ' + Math.round(H * 0.28) + 'px monospace'; g.fillText(vpv.toFixed(3), W * 0.78, H * 0.48);
    g.font = Math.round(H * 0.1) + 'px Arial'; g.fillText('in. w.c.', W * 0.96, H * 0.48);
    g.font = 'bold ' + Math.round(H * 0.2) + 'px monospace'; g.fillText(Math.round(v) + '', W * 0.78, H * 0.75);
    g.font = Math.round(H * 0.1) + 'px Arial'; g.fillText('fpm', W * 0.96, H * 0.75);
    g.font = Math.round(H * 0.12) + 'px monospace'; g.fillText((v / 196.85).toFixed(1) + ' m/s', W * 0.96, H * 0.94);
    disp.material.map.needsUpdate = true;
  };
  const portHi = V(MX - 0.05, MY + 0.16, 0.06), portLo = V(MX + 0.05, MY + 0.16, 0.06);
  [portHi, portLo].forEach((p, i) => { const b = P.cyl(0.007, 0.03, new THREE.MeshStandardMaterial({ color: i ? 0x1f5fd0 : 0xd2181f }), 12); b.position.copy(p); scene.add(b); });
  const hoseM = [0xd2181f, 0x1f5fd0].map(c => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.4, transmission: 0.2, transparent: true, opacity: 0.85 }));
  let hoses = [];
  const placePitot = y => {
    const py = DY + y;
    stem.scale.y = stemTop - py; stem.position.set(XP, (stemTop + py) / 2, 0);
    pitot.position.set(XP, py, 0); pitot.children.forEach(c => { if (c !== stem) c.visible = true; });
    stem.parent = scene; stem.position.set(XP, (stemTop + py) / 2, 0);
    head.position.set(XP, stemTop + 0.015, 0);
    barbT.position.set(XP - 0.025, stemTop + 0.02, 0); barbS.position.set(XP, stemTop + 0.02, 0.025);
    hoses.forEach(h => { scene.remove(h); h.geometry.dispose(); });
    const a = V(XP - 0.04, stemTop + 0.02, 0), b = V(XP, stemTop + 0.02, 0.04);
    hoses = [P.tube([a, V(a.x - 0.04, a.y + 0.08, 0.02), V(portHi.x - 0.2, portHi.y + 0.18, 0.06), V(portHi.x, portHi.y + 0.1, 0.06), V(portHi.x, portHi.y + 0.015, 0.06)], 0.006, hoseM[0], { bend: 0.05 }),
      P.tube([b, V(b.x, b.y + 0.1, 0.08), V(portLo.x - 0.1, portLo.y + 0.24, 0.07), V(portLo.x, portLo.y + 0.12, 0.06), V(portLo.x, portLo.y + 0.015, 0.06)], 0.006, hoseM[1], { bend: 0.05 })];
    hoses.forEach(h => scene.add(h));
  };
  scene.remove(stem); scene.add(stem);
  const hole = P.cyl(0.012, 0.004, new THREE.MeshStandardMaterial({ color: 0x1a1512 }), 16); hole.position.set(XP, DY + HH / 2 + 0.002, 0); scene.add(hole);

  // ---------------------------------------------------------------- labels
  const Lb = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  const lab = {
    air: Lb('airflow', V(-0.62, DY + HH / 2 + 0.06, 0.05), 'lo'),
    prof: Lb('fastest in the centre, slower near the walls', V(-0.38, DY - HH / 2 - 0.06, 0.05)),
    tip: Lb('tip faces upstream: TOTAL', V(XP - 0.22, DY + 0.06, 0.1)),
    side: Lb('side holes: STATIC', V(XP + 0.05, DY - 0.05, 0.1)),
    hi: Lb('tip to HIGH, side holes to LOW: the meter shows VELOCITY PRESSURE', V(MX - 0.1, MY - 0.24, 0.1)),
    math: Lb('', V(MX - 0.1, MY - 0.32, 0.1)),
    trav: Lb('', V(0.35, DY - HH / 2 - 0.2, 0.1)),
  };
  const pts = POINTS.map((y, i) => Lb('', V(0.55, DY + y, 0.1)));
  const state = Lb('', V(0, 1.82, 0), 'hi');

  let mode = 'centre', t = 0, step = 0;
  const show = () => {
    const trav = mode === 'traverse';
    const yp = trav ? POINTS[Math.min(step, 4)] : 0;
    placePitot(yp);
    const v = prof(yp);
    draw(vp(v), v, trav ? 'POINT ' + (Math.min(step, 4) + 1) + ' OF 5' : 'VEL. PRESSURE');
    lab.tip.setText(trav ? '' : 'tip faces upstream: TOTAL');
    lab.side.setText(trav ? '' : 'side holes: STATIC');
    lab.math.setText(trav ? '' : 'VP ' + vp(v).toFixed(3) + ' in. w.c.:  V = 4005 x sqrt(' + vp(v).toFixed(3) + ') = ' + Math.round(v) + ' fpm');
    const vs = POINTS.map(prof), avg = vs.reduce((a, b) => a + b, 0) / 5;
    pts.forEach((l, i) => l.setText(trav && i <= step ? (i + 1) + ': VP ' + vp(vs[i]).toFixed(3) + '  V ' + Math.round(vs[i]) + ' fpm' : ''));
    lab.trav.setText(trav && step >= 4 ? 'average velocity ' + Math.round(avg) + ' fpm x 2.0 sq ft = ' + Math.round(avg * AREA) + ' cfm. The centre alone would read ' + Math.round(VC * AREA) + ' cfm, ' + Math.round((VC / avg - 1) * 100) + '% high' : '');
    state.setText(trav ? 'Traverse: read each equal-area point, then average the velocities (example profile)' : 'Pitot tube at the centre of the duct: example static 0.50 in. w.c., total ' + (SP + vp(v)).toFixed(2) + ' in. w.c.');
  };
  const S = {
    camera: { pos: [0.18, 1.22, 2.6], target: [0.18, 1.12, 0], fov: 38 },
    floorY: 0,
    minDistance: 0.25,
    modes: [{ id: 'centre', label: 'Centre reading' }, { id: 'traverse', label: 'Traverse' }],
    setMode(id) { mode = id; step = 0; t = 0; show(); },
    settle() { step = 4; t = 1.6 * 4 + 0.1; show(); },
    update(dt) {
      ap.forEach((a, i) => { a.x = (a.x + dt * 0.45 * prof(a.y) / VC) % 1; dummy.position.set(-LEN / 2 + a.x * LEN, DY + a.y, a.z); dummy.updateMatrix(); airM.setMatrixAt(i, dummy.matrix); }); airM.instanceMatrix.needsUpdate = true;
      if (mode === 'traverse') { t += dt; const s = Math.min(4, Math.floor(t / 1.6)); if (s !== step) { step = s; show(); } if (t > 1.6 * 7) t = 0; }
    },
    info: {},
  };
  S.update(0); show();
  return S;
}
