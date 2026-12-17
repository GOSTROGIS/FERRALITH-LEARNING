// The contract documents on a site office table, Level 3 C5. The agreement, the general conditions, a roll of
// drawings opened to the mechanical plan, and the specification binder with its MasterFormat tabs: 01 General
// requirements, 22 Plumbing, 23 HVAC (the mechanic's first tab, gold), 25 Integrated automation and 26 Electrical.
// Beside them, an RFI form (a question) and a change order form (a signed change). The second view moves in on the
// binder. Form layouts are examples.
export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55 }, o));
  const add = (o, x, y, z, parent = scene) => { o.position.set(x, y, z); parent.add(o); return o; };
  const Lb = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  const flat = m => { m.material = new THREE.MeshBasicMaterial({ map: m.material.map, toneMapped: false, transparent: true }); return m; };
  const fitText = (g, W, t, f, H, bold, y, x, anc) => { let fs = Math.round(H * f); g.font = (bold ? 'bold ' : '') + fs + 'px Arial'; while (g.measureText(t).width > W * 0.9 && fs > 8) { fs--; g.font = (bold ? 'bold ' : '') + fs + 'px Arial'; } g.textAlign = anc || 'left'; g.fillText(t, x, y); };
  add(P.box(2.6, 0.05, 1.4, std(0x8a6a4a, { roughness: 0.7 }), 0.01), 0, 0.75, 0);
  [[-1.2, -0.6], [1.2, -0.6], [-1.2, 0.6], [1.2, 0.6]].forEach(([x, z]) => add(P.box(0.06, 0.75, 0.06, std(0x4a4e54), 0.005), x, 0.375, z));
  const doc = (x, z, w, d, n, col, title, sub, rot = 0) => {
    const g = new THREE.Group(); g.position.set(x, 0.775, z); g.rotation.y = rot; scene.add(g);
    add(P.box(w, 0.012 * n, d, std(col), 0.003), 0, 0.006 * n, 0, g);
    const top = P.decal(w * 0.96, d * 0.96, (c, W, H) => { c.fillStyle = hx(0xffffff); c.fillRect(0, 0, W, H); c.fillStyle = hx(0x1a1512); fitText(c, W, title, 0.13, H, true, H * 0.25, W * 0.06); fitText(c, W, sub, 0.08, H, false, H * 0.42, W * 0.06); for (let i = 0; i < 6; i++) { c.fillStyle = hx(0xcfc8c1); c.fillRect(W * 0.06, H * (0.55 + i * 0.07), W * (0.6 + (i % 3) * 0.1), H * 0.015); } }, 1400);
    top.rotation.x = -Math.PI / 2; add(flat(top), 0, 0.012 * n + 0.001, 0, g);
    return g;
  };
  doc(-0.95, -0.25, 0.32, 0.42, 3, 0xf4f5f6, 'AGREEMENT', 'parties, work, price, time', 0.1);
  doc(-0.55, -0.25, 0.32, 0.42, 6, 0xf4f5f6, 'GENERAL CONDITIONS', 'terms, changes, disputes', -0.05);
  // drawings
  const dw = P.decal(0.9, 0.6, (c, W, H) => { c.fillStyle = hx(0xeef5f3); c.fillRect(0, 0, W, H); c.strokeStyle = hx(0x16338c); c.lineWidth = W * 0.004; c.strokeRect(W * 0.03, H * 0.04, W * 0.94, H * 0.92); for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(W * 0.03 + i * W * 0.18, H * 0.04); c.lineTo(W * 0.03 + i * W * 0.18, H * 0.7); c.stroke(); } c.lineWidth = W * 0.012; c.strokeStyle = hx(0xd2181f); c.beginPath(); c.moveTo(W * 0.1, H * 0.35); c.lineTo(W * 0.85, H * 0.35); c.lineTo(W * 0.85, H * 0.6); c.stroke(); c.fillStyle = hx(0x16338c); fitText(c, W, 'M-201 MECHANICAL PLAN (example)', 0.06, H, true, H * 0.86, W * 0.05); }, 1400);
  dw.rotation.x = -Math.PI / 2; add(flat(dw), 0.15, 0.781, 0.25);
  const roll = P.cyl(0.04, 0.6, std(0xeef5f3), 20); roll.rotation.x = Math.PI / 2; add(roll, 0.62, 0.82, 0.25);
  // spec binder with tabs
  const binder = new THREE.Group(); binder.position.set(0.55, 0.775, -0.3); binder.rotation.y = -0.15; scene.add(binder);
  add(P.box(0.34, 0.09, 0.44, std(0x16338c), 0.008), 0, 0.045, 0, binder);
  const cov = P.decal(0.3, 0.38, (c, W, H) => { c.fillStyle = hx(0x16338c); c.fillRect(0, 0, W, H); c.fillStyle = hx(0xffffff); fitText(c, W, 'SPECIFICATIONS', 0.09, H, true, H * 0.2, W * 0.08); fitText(c, W, 'MasterFormat divisions', 0.07, H, false, H * 0.32, W * 0.08); }, 1600);
  cov.rotation.x = -Math.PI / 2; add(flat(cov), 0, 0.092, 0, binder);
  const TABS = [['01', 0xf4f5f6], ['22', 0xf4f5f6], ['23', 0xffbc00], ['25', 0xf4f5f6], ['26', 0xf4f5f6]];
  TABS.forEach(([n, col], i) => {
    const t = add(P.box(0.06, 0.012, 0.05, std(col), 0.003), 0.2, 0.015 + i * 0.016, -0.17 + i * 0.085, binder);
    const tl = P.decal(0.05, 0.04, (c, W, H) => { c.fillStyle = col === 0xffbc00 ? hx(0xffbc00) : hx(0xffffff); c.fillRect(0, 0, W, H); c.fillStyle = hx(0x1a1512); fitText(c, W, n, 0.7, H, true, H * 0.75, W / 2, 'center'); }, 2400);
    tl.rotation.x = -Math.PI / 2; add(flat(tl), 0.205, 0.022 + i * 0.016, -0.17 + i * 0.085, binder);
  });
  // RFI and change order
  const form = (x, z, rot, head, col, lines) => {
    const f = P.decal(0.26, 0.34, (c, W, H) => { c.fillStyle = hx(0xffffff); c.fillRect(0, 0, W, H); c.fillStyle = hx(col); c.fillRect(0, 0, W, H * 0.16); c.fillStyle = hx(0xffffff); fitText(c, W, head, 0.09, H, true, H * 0.11, W * 0.06); c.fillStyle = hx(0x1a1512); lines.forEach((l, i) => fitText(c, W, l, 0.06, H, false, H * (0.28 + i * 0.1), W * 0.06)); }, 1800);
    f.rotation.x = -Math.PI / 2; f.rotation.z = rot; add(flat(f), x, 0.782, z);
  };
  form(-0.85, 0.35, 0.08, 'RFI', 0x16338c, ['question to designer', 'drawing M-201', 'duct conflicts beam', 'answer needed by', 'example form']);
  form(-0.45, 0.4, -0.06, 'CHANGE ORDER', 0xd2181f, ['change to work', 'price and time', 'signed: owner', 'signed: contractor', 'example form']);
  Lb('agreement', V(-0.95, 0.86, -0.25)); Lb('general conditions', V(-0.55, 0.93, -0.3));
  Lb('drawings', V(0.15, 0.82, 0.48)); Lb('specifications: Division 23 HVAC first', V(0.55, 0.97, -0.3), 'hi');
  Lb('RFI asks', V(-0.85, 0.82, 0.55), 'lo'); Lb('change order changes', V(-0.45, 0.82, 0.6), 'hi');
  let mode = 'all';
  const VIEWS = { all: { pos: [0.1, 2.2, 2.0], target: [0, 0.75, 0], fov: 42 }, spec: { pos: [0.85, 1.25, 0.35], target: [0.58, 0.8, -0.28], fov: 42 } };
  const show = () => { const v = VIEWS[mode]; camera.position.set(...v.pos); controls.target.set(...v.target); controls.update && controls.update(); };
  const SC = {
    camera: VIEWS.all, floorY: 0, minDistance: 0.3,
    modes: [{ id: 'all', label: 'All documents' }, { id: 'spec', label: 'Specification tabs' }],
    setMode(id) { mode = id; show(); },
    settle() {}, update() {}, info: {},
  };
  show();
  return SC;
}
