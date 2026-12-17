// Fan curve, system curve and operating point, Level 2 F1. A blower pushes air down a cutaway duct through a
// filter. Beside it, a chart is redrawn live. The fan curve is an illustrative shape, P = r^2 (1 - (Q/r)^2) in
// normalized units, so changing the speed ratio r moves it by the fan laws (airflow with r, pressure with r^2). The
// system curve is P = K Q^2. They cross where Q = r sqrt(1 / (K + 1)), the operating point. Loading the filter raises
// K, so the system curve gets steeper and the operating point moves to less air. The higher speed mode uses the 25%
// increase from the worked example. Shapes only, no units, as in the 2D figure.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const m = P.mats();
  const K0 = 1.2, KMAX = 2.8;
  let load = 0, r = 1, t = 0;
  const Kof = l => K0 + (KMAX - K0) * l;
  const Qop = (K, rr) => rr * Math.sqrt(1 / (K + 1));

  // ---------------------------------------------------------------- blower and duct
  const DY = 0.55, DW = 0.42;
  const bl = P.blower({ r: 0.12, w: 0.2 }); bl.scale.setScalar(2.2); bl.rotation.y = Math.PI / 2; bl.position.set(-2.05, DY, 0); scene.add(bl);
  const ghost = new THREE.MeshStandardMaterial({ color: 0xb8bdc2, metalness: 0.4, roughness: 0.4, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide });
  const cab = P.box(0.86, 0.95, 0.6, ghost, 0.01); cab.position.set(-2.05, DY, 0); scene.add(cab);
  const sheet = new THREE.MeshStandardMaterial({ color: 0xb8bdc2, metalness: 0.55, roughness: 0.35, side: THREE.DoubleSide });
  const bx = (w, h, d, mat, x, y, z) => { const b = P.box(w, h, d, mat, 0.003); b.position.set(x, y, z); scene.add(b); return b; };
  const X0 = -1.62, X1 = 0.05, LEN = X1 - X0, XM = (X0 + X1) / 2;
  bx(LEN, 0.01, DW, sheet, XM, DY - DW / 2, 0);
  bx(LEN, DW, 0.01, sheet, XM, DY, -DW / 2);
  bx(LEN, 0.01, DW, new THREE.MeshStandardMaterial({ color: 0xb8bdc2, metalness: 0.55, roughness: 0.35, transparent: true, opacity: 0.25, depthWrite: false }), XM, DY + DW / 2, 0);
  const filtM = new THREE.MeshStandardMaterial({ color: 0xf4f5f6, roughness: 0.95 });
  const pleats = new THREE.Group(); scene.add(pleats);
  for (let i = 0; i < 14; i++) { const p = P.box(0.06, DW - 0.02, 0.004, filtM, 0.001); p.rotation.y = (i % 2 ? 1 : -1) * 0.9; p.position.set(-1.0, DY, -DW / 2 + 0.015 + i * (DW - 0.03) / 13); pleats.add(p); }
  bx(0.08, DW, 0.02, new THREE.MeshStandardMaterial({ color: 0xc9a04a, roughness: 0.7 }), -1.0, DY, -DW / 2 + 0.01);
  const air = P.airStream({ from: V(X0 + 0.05, DY, 0), to: V(X1 - 0.05, DY, 0), spread: [DW * 0.7, DW * 0.7], n: 160, color: 0x9fd3ff, size: 0.009, speed: 0.4 }); scene.add(air);

  // ---------------------------------------------------------------- chart, redrawn live
  const CW = 2.1, CH = 1.45, CX = 1.25, CY = 0.78;
  const chart = P.decal(CW, CH, () => {}, 700);
  chart.material = new THREE.MeshBasicMaterial({ map: chart.material.map, toneMapped: false });
  chart.position.set(CX, CY, 0); scene.add(chart);
  bx(CW + 0.06, CH + 0.06, 0.03, new THREE.MeshStandardMaterial({ color: 0x4a4e54, roughness: 0.6 }), CX, CY, -0.02);
  const draw = () => {
    const g = chart.material.map.image.getContext('2d'), W = g.canvas.width, H = g.canvas.height;
    const L = W * 0.1, R = W * 0.95, T = H * 0.12, B = H * 0.86;
    const qx = q => L + (R - L) * q / 1.4, py = p => B - (B - T) * p / 1.7;
    g.fillStyle = hx(0xfbfaf6); g.fillRect(0, 0, W, H);
    g.strokeStyle = hx(0x1a1a1a); g.lineWidth = 3; g.beginPath(); g.moveTo(L, T); g.lineTo(L, B); g.lineTo(R, B); g.stroke();
    g.fillStyle = hx(0x1a1a1a); g.font = Math.round(H * 0.045) + 'px Arial'; g.textAlign = 'center';
    g.fillText('airflow', (L + R) / 2, H * 0.95);
    g.save(); g.translate(W * 0.05, (T + B) / 2); g.rotate(-Math.PI / 2); g.fillText('static pressure', 0, 0); g.restore();
    g.font = 'bold ' + Math.round(H * 0.05) + 'px Arial'; g.textAlign = 'left'; g.fillText('Fan curve, system curve and operating point', L, H * 0.07);
    const curve = (f, q0, q1, col, lw, dash) => { g.strokeStyle = col; g.lineWidth = lw; g.setLineDash(dash || []); g.beginPath(); for (let i = 0; i <= 80; i++) { const q = q0 + (q1 - q0) * i / 80, p = f(q); if (p < 0 || p > 1.7) continue; const X = qx(q), Y = py(p); (i ? g.lineTo(X, Y) : g.moveTo(X, Y)); } g.stroke(); g.setLineDash([]); };
    const fan = rr => q => rr * rr * (1 - (q / rr) * (q / rr));
    if (r !== 1) curve(fan(1), 0, 1, hx(0x16338c), 2.5, [12, 8]);
    curve(fan(r), 0, r, hx(0x16338c), 5);
    const K = Kof(load);
    if (load > 0.01) curve(q => K0 * q * q, 0, 1.4, hx(0x625d58), 2.5, [12, 8]);
    curve(q => K * q * q, 0, 1.4, hx(0xd2181f), 5);
    // operating point
    const q = Qop(K, r), p = K * q * q;
    g.strokeStyle = hx(0x4a4e54); g.lineWidth = 2; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(qx(q), py(p)); g.lineTo(qx(q), B); g.stroke(); g.setLineDash([]);
    g.fillStyle = hx(0xffbc00); g.beginPath(); g.arc(qx(q), py(p), H * 0.022, 0, Math.PI * 2); g.fill(); g.strokeStyle = hx(0x1a1a1a); g.lineWidth = 3; g.stroke();
    if (r !== 1 || load > 0.01) { const q1 = Qop(K0, 1); g.fillStyle = hx(0xffffff); g.beginPath(); g.arc(qx(q1), py(K0 * q1 * q1), H * 0.016, 0, Math.PI * 2); g.fill(); g.strokeStyle = hx(0x625d58); g.stroke(); }
    g.font = Math.round(H * 0.04) + 'px Arial'; g.textAlign = 'left';
    g.fillStyle = hx(0x16338c); g.fillText(r === 1 ? 'fan curve' : 'fan at higher speed', qx(0.05), py(fan(r)(0.05)) - H * 0.03);
    if (r !== 1) g.fillText('fan at speed 1', qx(0.05), py(1) + H * 0.06);
    g.fillStyle = hx(0xd2181f); const qs = Math.sqrt(1.55 / K); g.textAlign = 'right'; g.fillText(load > 0.01 ? 'system curve, dirty filter' : 'system curve', qx(qs) - W * 0.01, py(1.55));
    if (load > 0.01) { g.fillStyle = hx(0x625d58); g.textAlign = 'left'; g.fillText('clean filter', qx(1.12) + W * 0.01, py(K0 * 1.12 * 1.12)); }
    g.fillStyle = hx(0x1a1a1a); g.textAlign = 'right'; g.fillText('operating point', qx(q) - W * 0.025, py(p) - H * 0.025);
    g.textAlign = 'left'; g.fillStyle = hx(0x625d58); g.font = 'italic ' + Math.round(H * 0.034) + 'px Arial';
    g.fillText('Shapes only. Read real fan curves from the manufacturer.', L, H * 0.995 - H * 0.005);
    chart.material.map.needsUpdate = true;
  };

  const Lb = (tx, p, cls) => { const l = ctx.label(tx, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  Lb('blower', V(-2.05, DY + 0.5, 0));
  Lb('filter', V(-1.0, DY + DW / 2 + 0.08, 0));
  const state = Lb('', V(-0.4, 1.75, 0), 'hi');
  const flowL = Lb('', V(-0.8, DY - DW / 2 - 0.12, 0.2), 'lo');

  const show = () => {
    const K = Kof(load), q = Qop(K, r), q0 = Qop(K0, 1);
    filtM.color.setRGB(0.96 - 0.55 * load, 0.96 - 0.6 * load, 0.96 - 0.62 * load);
    flowL.setText('airflow ' + Math.round(100 * q / q0) + '% of the clean-filter flow at speed 1');
    state.setText(r !== 1 ? 'Faster fan: the fan curve moves up and out, and the operating point slides up the same system curve'
      : load > 0.01 ? 'Dirty filter: the system curve is steeper, so the operating point moves to less air' : 'Clean filter: the fan runs where its curve crosses the system curve');
    draw();
  };
  const PRE = { clean: [0, 1], dirty: [0.75, 1], faster: [0, 1.25] };
  const S = {
    camera: { pos: [-0.15, 1.0, 4.9], target: [-0.15, 0.7, 0], fov: 42 },
    floorY: -0.05,
    minDistance: 0.6,
    modes: [{ id: 'clean', label: 'Clean filter' }, { id: 'dirty', label: 'Dirty filter' }, { id: 'faster', label: 'Speed up 25%' }],
    sliders: [{ id: 'load', label: 'Filter loading', min: 0, max: 1, step: 0.01, value: 0, unit: '' }],
    setMode(id) { [load, r] = PRE[id]; show(); S.sliders[0].sync && S.sliders[0].sync(load); },
    setSlider(id, v) { load = v; show(); },
    settle() { show(); },
    update(dt) {
      t += dt;
      const q = Qop(Kof(load), r) / Qop(K0, 1);
      bl.userData.spin(dt, 300 * r);
      air.userData.update && air.userData.update(dt * q);
    },
    info: {},
  };
  show();
  return S;
}
