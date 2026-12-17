// Gauge and absolute pressure. A sealed vessel with a compound gauge, gas molecules whose number
// follows absolute pressure, and a twin scale: absolute from a perfect vacuum, gauge from the atmosphere.
// P_abs = P_gauge + 101.325 kPa (standard atmosphere).
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const m = P.mats();
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const ATM = 101.325;

  // ---------------------------------------------------------------- vessel
  const R = 0.12, H = 0.34, cy0 = 0.08;
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 64, 1, true),
    new THREE.MeshPhysicalMaterial({ color: 0xdfe8ee, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, clearcoat: 1 }));
  shell.position.set(-0.25, cy0 + H / 2, 0); scene.add(shell);
  [cy0, cy0 + H].forEach((y, i) => {
    const cap = P.cyl(R + 0.012, 0.02, m.steel, 64); cap.position.set(-0.25, y + (i ? 0.01 : -0.01), 0); scene.add(cap);
  });
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * Math.PI * 2;
    const rod = P.cyl(0.004, H + 0.04, m.chrome, 12); rod.position.set(-0.25 + Math.cos(a) * (R + 0.006), cy0 + H / 2, Math.sin(a) * (R + 0.006)); scene.add(rod);
  }
  const riser = P.tube([V(-0.25, cy0 + H + 0.02), V(-0.25, cy0 + H + 0.09)], 0.008, m.copper); scene.add(riser);
  const gauge = P.gauge({ kind: 'low', max: 1000, r: 0.07, refrigerant: 'Compound gauge' });
  gauge.position.set(-0.25, cy0 + H + 0.17, 0.0); scene.add(gauge);
  ctx.label('Sealed vessel', V(-0.25, cy0 - 0.06, 0.13));

  // molecules: the count follows absolute pressure (same temperature throughout)
  const NMAX = 360;
  const mol = new THREE.InstancedMesh(new THREE.SphereGeometry(0.006, 10, 8), new THREE.MeshStandardMaterial({ color: 0x2fb2ff, emissive: 0x0d4f80, roughness: 0.3 }), NMAX);
  scene.add(mol);
  const pos = [], vel = [];
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < NMAX; i++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * (R - 0.01);
    pos.push(V(-0.25 + Math.cos(a) * r, cy0 + 0.01 + rnd() * (H - 0.02), Math.sin(a) * r));
    vel.push(V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar(0.12 + rnd() * 0.1));
  }
  const dummy = new THREE.Object3D();
  const placeMol = () => { for (let i = 0; i < NMAX; i++) { dummy.position.copy(pos[i]); dummy.updateMatrix(); mol.setMatrixAt(i, dummy.matrix); } mol.instanceMatrix.needsUpdate = true; };
  placeMol();

  // ---------------------------------------------------------------- twin scale
  const SX = 0.28, Y0 = 0.05, Y1 = 0.95, PMAX = 1000;
  const yAbs = p => Y0 + (Y1 - Y0) * p / PMAX;
  const col = P.box(0.05, Y1 - Y0 + 0.04, 0.03, m.whitePlastic, 0.004); col.position.set(SX, (Y0 + Y1) / 2, 0); scene.add(col);
  const vac = new THREE.Mesh(new THREE.BoxGeometry(0.052, yAbs(ATM) - Y0, 0.032), new THREE.MeshStandardMaterial({ color: 0x2a5ee8, transparent: true, opacity: 0.35 }));
  vac.position.set(SX, (Y0 + yAbs(ATM)) / 2, 0); scene.add(vac);
  const atm = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.003, 0.05), new THREE.MeshStandardMaterial({ color: 0xffbc00, emissive: 0x6a4d00 }));
  atm.position.set(SX, yAbs(ATM), 0); scene.add(atm);
  const tick = (y, w) => { const t = P.box(w, 0.0025, 0.004, m.charcoal, 0.0005); t.position.set(SX, y, 0.017); scene.add(t); };
  for (let p = 0; p <= PMAX; p += 50) tick(yAbs(p), p % 100 ? 0.02 : 0.05);
  for (let p = 0; p <= PMAX; p += 200) ctx.label(p + ' abs', V(SX - 0.1, yAbs(p), 0.02));
  ctx.label('-101.3 g', V(SX + 0.1, yAbs(0), 0.02));
  for (let g = 0; g <= 800; g += 200) ctx.label(g + ' g', V(SX + 0.1, yAbs(g + ATM), 0.02));
  ctx.label('Perfect vacuum: 0 kPa absolute', V(SX, Y0 - 0.04, 0.02));
  ctx.label('Atmosphere: 101.3 kPa abs = 0 kPa gauge', V(SX + 0.02, yAbs(ATM) + 0.035, 0.03), { cls: 'hi' });
  ctx.label('Absolute scale', V(SX - 0.11, Y1 + 0.05, 0.02)); ctx.label('Gauge scale', V(SX + 0.11, Y1 + 0.05, 0.02));

  const marker = new THREE.Group();
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.04, 24), m.redPaint); arrow.rotation.z = Math.PI / 2; arrow.position.x = 0.065; marker.add(arrow);
  const band = P.box(0.06, 0.006, 0.036, m.redPaint, 0.001); marker.add(band);
  marker.position.set(SX, yAbs(ATM), 0); scene.add(marker);
  const read = ctx.label('', V(SX + 0.3, 0, 0.03), { cls: 'hi' });
  const out = ctx.label('', V(-0.2, 1.06, 0.03));

  let pg = 0, target = 0, shown = 0;
  const show = () => {
    const pa = pg + ATM;
    shown = Math.round(NMAX * Math.min(1, pa / PMAX));
    mol.count = Math.max(1, shown);
    read.setText(pg.toFixed(0) + ' kPa g = ' + pa.toFixed(1) + ' kPa abs');
    const psig = pg / 6.895, psia = pa / 6.895;
    out.setText('Gauge ' + pg.toFixed(0) + ' kPa (' + psig.toFixed(1) + ' psig).  Absolute ' + pa.toFixed(1) + ' kPa (' + psia.toFixed(1) + ' psia).  ' + (pg < 0 ? 'Below atmosphere: the gauge reads a vacuum.' : 'Above atmosphere.'));
  };
  const sliders = [{ id: 'p', label: 'Vessel pressure, gauge', min: -100, max: 890, step: 5, value: 0, unit: ' kPa g' }];
  const presets = { atm: 0, vac: -80, ex4: 690 };
  show();
  return {
    camera: { pos: [0.0, 0.6, 1.62], target: [0.02, 0.52, 0], fov: 40 },
    sliders,
    setSlider(id, v) { target = v; },
    modes: [{ id: 'atm', label: 'Open to atmosphere' }, { id: 'vac', label: 'Pulled into a vacuum' }, { id: 'ex4', label: 'Worked example 4: 690 kPa g' }],
    setMode(id) { target = presets[id]; if (sliders[0].sync) sliders[0].sync(target); },
    legend: [[0xffbc00, 'Atmospheric pressure line'], [0x2a5ee8, 'Vacuum: below atmosphere'], [0x2fb2ff, 'Gas molecules (number follows absolute pressure)']],
    update(dt) {
      pg += (target - pg) * Math.min(1, dt * 6);
      gauge.userData.setValue(pg);
      marker.position.y = yAbs(pg + ATM);
      read.position.y = marker.position.y;
      for (let i = 0; i < shown; i++) {
        const p = pos[i], v = vel[i];
        p.addScaledVector(v, dt);
        const dx = p.x + 0.25, dz = p.z, rr = Math.hypot(dx, dz);
        if (rr > R - 0.008) { const nx = dx / rr, nz = dz / rr, d = v.x * nx + v.z * nz; v.x -= 2 * d * nx; v.z -= 2 * d * nz; p.x = -0.25 + nx * (R - 0.009); p.z = nz * (R - 0.009); }
        if (p.y < cy0 + 0.008 || p.y > cy0 + H - 0.008) { v.y = -v.y; p.y = Math.max(cy0 + 0.008, Math.min(cy0 + H - 0.008, p.y)); }
      }
      placeMol(); show();
    },
    settle() { pg = target; gauge.userData.setValue(pg); marker.position.y = yAbs(pg + ATM); read.position.y = marker.position.y; show(); },
    info: {},
  };
}
