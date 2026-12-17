// Component balance, Level 2 F2. A cooler box (front wall off) with its unit cooler, and a condensing unit outside,
// joined by the suction line. Beside them, a live chart plots compressor capacity and evaporator capacity against
// suction (evaporating) temperature. They cross at the balance point, where the system runs.
// Example values only, to show the shapes: box at 2 C, compressor capacity 4.0 x (1 + 0.035 (Te + 10)) kW, which rises
// with suction temperature, and evaporator capacity UA x (2 - Te), which falls as suction rises. The slider sets the
// evaporator size (UA). A smaller evaporator moves the balance point to a lower suction temperature and a larger TD.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const m = P.mats();
  const TB = 2, Q0 = 4.0, A = 0.035;
  const Qc = te => Q0 * (1 + A * (te + 10));
  const Qe = (ua, te) => ua * (TB - te);
  const bal = ua => { const te = (ua * TB - Q0 - Q0 * A * 10) / (Q0 * A + ua); return { te, q: Qc(te), td: TB - te }; };
  let ua = 0.6;

  // ---------------------------------------------------------------- cooler box and condensing unit
  const wallM = new THREE.MeshStandardMaterial({ color: 0xeef0f2, roughness: 0.6 });
  const bx = (w, h, d, mat, x, y, z) => { const b = P.box(w, h, d, mat, 0.006); b.position.set(x, y, z); scene.add(b); return b; };
  const BX = -1.55, BW = 1.6, BH = 1.3, BD = 1.2;
  bx(BW, 0.06, BD, wallM, BX, 0.03, 0); bx(BW, BH, 0.08, wallM, BX, BH / 2, -BD / 2); bx(0.08, BH, BD, wallM, BX - BW / 2, BH / 2, 0); bx(0.08, BH, BD, wallM, BX + BW / 2, BH / 2, 0);
  bx(BW, 0.08, BD * 0.6, wallM, BX, BH, -BD * 0.2);
  const prodM = new THREE.MeshStandardMaterial({ color: 0xc9a04a, roughness: 0.8 });
  [[-0.45, 0.2], [-0.1, 0.2], [0.25, 0.2], [-0.3, 0.52], [0.1, 0.52]].forEach(([x, y]) => bx(0.3, 0.3, 0.4, prodM, BX + x, y, 0.05));
  const ucM = new THREE.MeshPhysicalMaterial({ color: 0xe8e6e1, roughness: 0.45, clearcoat: 0.5 });
  bx(0.9, 0.32, 0.36, ucM, BX + 0.1, BH - 0.24, -BD / 2 + 0.24);
  const coil = P.finCoil({ w: 0.8, h: 0.26, d: 0.06, rows: 2, passes: 6 }); coil.position.set(BX + 0.1, BH - 0.24, -BD / 2 + 0.43); scene.add(coil);
  const frostM = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.9, transparent: true, opacity: 0.0 });
  const frost = bx(0.82, 0.28, 0.02, frostM, BX + 0.1, BH - 0.24, -BD / 2 + 0.47);
  const fans = [-0.15, 0.35].map(dx => { const f = P.propFan({ r: 0.1 }); f.position.set(BX + dx, BH - 0.24, -BD / 2 + 0.47); scene.add(f); return f; });
  const CUX = 0.05;
  bx(0.75, 0.55, 0.55, new THREE.MeshPhysicalMaterial({ color: 0x8a9096, roughness: 0.45, metalness: 0.3, clearcoat: 0.4, transparent: true, opacity: 0.35, depthWrite: false }), CUX, 0.3, -0.25);
  const comp = P.hermeticCompressor({ h: 0.36, r: 0.12 }); comp.position.set(CUX, 0.04, -0.25); scene.add(comp);
  const suctM = new THREE.MeshStandardMaterial({ color: 0x16338c, roughness: 0.4, metalness: 0.3 });
  scene.add(P.tube([V(BX + 0.5, BH - 0.24, -BD / 2 + 0.24), V(BX + BW / 2 + 0.1, BH - 0.24, -BD / 2 + 0.24), V(CUX - 0.2, BH - 0.24, -0.25), V(CUX - 0.2, 0.45, -0.25), V(CUX - 0.08, 0.3, -0.25)], 0.02, suctM, { bend: 0.1 }));
  const disp = P.decal(0.85, 0.36, () => {}, 900);
  disp.material = new THREE.MeshBasicMaterial({ map: disp.material.map, toneMapped: false }); disp.position.set(CUX + 0.05, 1.42, -0.25); scene.add(disp);

  // ---------------------------------------------------------------- chart
  const CW = 1.9, CH = 1.35, CX = 1.65, CY = 0.75;
  const chart = P.decal(CW, CH, () => {}, 700);
  chart.material = new THREE.MeshBasicMaterial({ map: chart.material.map, toneMapped: false }); chart.position.set(CX, CY, 0); scene.add(chart);
  bx(CW + 0.06, CH + 0.06, 0.03, new THREE.MeshStandardMaterial({ color: 0x4a4e54, roughness: 0.6 }), CX, CY, -0.02);
  const TMIN = -20, TMAX = 2, QMAX = 9;
  const draw = () => {
    const g = chart.material.map.image.getContext('2d'), W = g.canvas.width, H = g.canvas.height;
    const L = W * 0.12, R = W * 0.95, T = H * 0.13, B = H * 0.82;
    const xx = te => L + (R - L) * (te - TMIN) / (TMAX - TMIN), yy = q => B - (B - T) * q / QMAX;
    g.fillStyle = hx(0xfbfaf6); g.fillRect(0, 0, W, H);
    g.strokeStyle = hx(0xe5e0da); g.lineWidth = 1.5;
    for (let te = TMIN; te <= TMAX; te += 2) { g.beginPath(); g.moveTo(xx(te), T); g.lineTo(xx(te), B); g.stroke(); }
    for (let q = 0; q <= QMAX; q += 1) { g.beginPath(); g.moveTo(L, yy(q)); g.lineTo(R, yy(q)); g.stroke(); }
    g.strokeStyle = hx(0x1a1a1a); g.lineWidth = 3; g.beginPath(); g.moveTo(L, T); g.lineTo(L, B); g.lineTo(R, B); g.stroke();
    g.fillStyle = hx(0x1a1a1a); g.font = Math.round(H * 0.04) + 'px Arial'; g.textAlign = 'center';
    for (let te = TMIN; te <= TMAX; te += 4) g.fillText(String(te), xx(te), B + H * 0.05);
    g.textAlign = 'right'; for (let q = 0; q <= QMAX; q += 2) g.fillText(String(q), L - W * 0.01, yy(q) + H * 0.012);
    g.textAlign = 'center'; g.fillText('suction (evaporating) temperature, C', (L + R) / 2, B + H * 0.11);
    g.save(); g.translate(W * 0.035, (T + B) / 2); g.rotate(-Math.PI / 2); g.fillText('capacity, kW (example)', 0, 0); g.restore();
    g.font = 'bold ' + Math.round(H * 0.05) + 'px Arial'; g.textAlign = 'left'; g.fillText('Where compressor meets evaporator', L, H * 0.08);
    const line = (f, col, lw, dash) => { g.save(); g.beginPath(); g.rect(L, T, R - L, B - T); g.clip(); g.strokeStyle = col; g.lineWidth = lw; g.setLineDash(dash || []); g.beginPath(); g.moveTo(xx(TMIN), yy(f(TMIN))); g.lineTo(xx(TMAX), yy(f(TMAX))); g.stroke(); g.setLineDash([]); g.restore(); };
    line(Qc, hx(0xd2181f), 5);
    if (Math.abs(ua - 0.6) > 0.01) line(te => Qe(0.6, te), hx(0x625d58), 2.5, [12, 8]);
    line(te => Qe(ua, te), hx(0x16338c), 5);
    const b = bal(ua);
    g.strokeStyle = hx(0x4a4e54); g.lineWidth = 2; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(xx(b.te), yy(b.q)); g.lineTo(xx(b.te), B); g.stroke(); g.setLineDash([]);
    g.fillStyle = hx(0xffbc00); g.beginPath(); g.arc(xx(b.te), yy(b.q), H * 0.022, 0, Math.PI * 2); g.fill(); g.strokeStyle = hx(0x1a1a1a); g.lineWidth = 3; g.stroke();
    g.font = Math.round(H * 0.042) + 'px Arial';
    g.fillStyle = hx(0xd2181f); g.textAlign = 'left'; g.fillText('compressor', xx(-19.5), yy(Qc(-19.5)) + H * 0.06);
    g.fillStyle = hx(0x16338c); const ex = ua > 0.45 ? -10 : -19.5; g.fillText(Math.abs(ua - 0.6) > 0.01 ? 'evaporator (this size)' : 'evaporator', xx(ex) + W * 0.015, yy(Qe(ua, ex)) - H * 0.005);
    if (Math.abs(ua - 0.6) > 0.01) { g.fillStyle = hx(0x625d58); g.textAlign = 'left'; g.fillText('matched evaporator', xx(-3) + W * 0.015, yy(Qe(0.6, -3)) + H * 0.01); }
    g.fillStyle = hx(0x1a1a1a); g.textAlign = 'left'; g.fillText('balance point', xx(b.te) + W * 0.02, yy(b.q) - H * 0.03);
    chart.material.map.needsUpdate = true;
  };

  const Lb = (tx, p, cls) => { const l = ctx.label(tx, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  Lb('cooler box at 2 C', V(BX, BH + 0.2, 0), 'lo');
  Lb('evaporator (unit cooler)', V(BX + 0.1, BH - 0.48, -BD / 2 + 0.45));
  Lb('condensing unit', V(CUX, 0.66, 0.05));
  const state = Lb('', V(0, 1.75, 0), 'hi');
  const show = () => {
    const b = bal(ua);
    frostM.opacity = Math.min(0.85, Math.max(0, (b.td - 7) / 7));
    const g = disp.material.map.image.getContext('2d'), W = g.canvas.width, H = g.canvas.height;
    g.fillStyle = hx(0x1a1a1a); g.fillRect(0, 0, W, H); g.fillStyle = hx(0xffebb2); g.textAlign = 'left'; g.font = 'bold ' + Math.round(H * 0.2) + 'px Arial';
    ['Suction  ' + b.te.toFixed(1) + ' C', 'TD  ' + b.td.toFixed(1) + ' K', 'Capacity  ' + b.q.toFixed(2) + ' kW'].forEach((r, i) => g.fillText(r, W * 0.06, H * (0.3 + i * 0.29)));
    disp.material.map.needsUpdate = true;
    state.setText(ua < 0.5 ? 'Undersized evaporator: the balance point drops to a lower suction temperature and a larger TD, so the box runs dry and the compressor runs inefficiently'
      : 'Matched components: the capacities meet at a sensible suction temperature and TD');
    draw();
  };
  const S = {
    camera: { pos: [-0.1, 1.15, 4.9], target: [-0.1, 0.75, 0], fov: 42 },
    floorY: -0.02,
    minDistance: 0.6,
    modes: [{ id: 'matched', label: 'Matched' }, { id: 'small', label: 'Undersized evaporator' }],
    sliders: [{ id: 'ua', label: 'Evaporator size (UA)', min: 0.25, max: 1.0, step: 0.01, value: 0.6, unit: ' kW/K' }],
    setMode(id) { ua = id === 'small' ? 0.3 : 0.6; show(); S.sliders[0].sync && S.sliders[0].sync(ua); },
    setSlider(id, v) { ua = v; show(); },
    settle() { show(); },
    update(dt) { fans.forEach(f => f.userData.spin(dt, 900)); },
    info: {},
  };
  show();
  return S;
}
