// Multi-boiler control, Level 3 J5, worked examples 4 and 5. Three boilers on a header with supply and return
// thermistors, an outdoor sensor and a multi-purpose control sending a 4-20 mA firing signal. Modes: 4, 12 and 20 mA.
export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55 }, o));
  const glow = c => std(c, { emissive: c, emissiveIntensity: 0.9 });
  const add = (o, x, y, z, parent = scene) => { o.position.set(x, y, z); parent.add(o); return o; };
  const Lb = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  const flat = m => { m.material = new THREE.MeshBasicMaterial({ map: m.material.map, toneMapped: false, transparent: true }); return m; };
  const fitText = (g, W, t, f, H, bold, y, x, anc) => { let fs = Math.round(H * f); g.font = (bold ? 'bold ' : '') + fs + 'px Arial'; while (g.measureText(t).width > W * 0.92 && fs > 8) { fs--; g.font = (bold ? 'bold ' : '') + fs + 'px Arial'; } g.textAlign = anc || 'left'; g.fillText(t, x, y); };
  const screen = (w, h, ppm) => { const d = flat(P.decal(w, h, () => {}, ppm || 2400)); d.draw = fn => { const c = d.material.map.image, g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); fn(g, c.width, c.height); d.material.map.needsUpdate = true; }; return d; };
  const wire = (pts, c, r) => { const t = P.tube(pts, r || 0.006, std(c)); scene.add(t); return t; };
  const bench = (w, d) => add(P.box(w, 0.06, d, std(0x55585e, { roughness: 0.9 }), 0.006), 0, 0.03, 0);
  add(P.box(3.2, 0.04, 1.8, std(0x55585e, { roughness: 0.9 }), 0.006), 0, 0.02, 0);
  const galv = std(0xb8bdc2, { metalness: 0.6, roughness: 0.4 });
  const pipe = (pts, c, r) => { const t = P.tube(pts, r || 0.02, std(c, { metalness: 0.6, roughness: 0.4 })); scene.add(t); return t; };
  const mkFlame = (r, h, c) => { const g = new THREE.Group(); const mm = (col, op) => new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide }); const o = new THREE.Mesh(new THREE.ConeGeometry(r, h, 20, 1, true), mm(0x4f8cff, 0.55)); o.position.y = h / 2; g.add(o); const i = new THREE.Mesh(new THREE.ConeGeometry(r * 0.55, h * 0.45, 16, 1, true), mm(0x1530c8, 0.9)); i.position.y = h * 0.225; g.add(i); const t = new THREE.Mesh(new THREE.ConeGeometry(r * 0.7, h * 0.35, 16, 1, true), mm(0xffa000, 0.85)); t.position.y = h * 0.8; g.add(t); g.userData = { o, i, t }; return g; };
  const boilers = [];
  for (let i = 0; i < 3; i++) { const x = -0.6 + i * 0.6; add(P.box(0.4, 0.7, 0.3, std(0xf4f5f6), 0.02), x, 0.39, -0.2); const f = mkFlame(0.05, 0.2, 0x9fc4ff); f.position.set(x, 0.3, -0.04); f.userData.t.visible = false; scene.add(f); boilers.push(f); Lb('B' + (i + 1), V(x, 0.82, -0.2), 'hi'); }
  pipe([V(-0.9, 0.95, -0.2), V(0.9, 0.95, -0.2)], 0xb5141b, 0.03); pipe([V(-0.9, 0.1, 0.1), V(0.9, 0.1, 0.1)], 0x16338c, 0.03);
  add(new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 8), glow(0xffbc00)), 0.8, 0.95, -0.15); Lb('supply thermistor', V(0.95, 1.05, -0.15));
  add(new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 8), glow(0xffbc00)), 0.8, 0.1, 0.15); Lb('return thermistor', V(0.95, 0.05, 0.3), 'lo');
  add(P.box(0.3, 0.22, 0.05, std(0x2a2c30), 0.01), -1.25, 0.6, 0.2);
  const d = screen(0.26, 0.17); add(d, -1.25, 0.6, 0.226);
  Lb('multi-purpose control', V(-1.25, 0.85, 0.2), 'hi');
  const lM = Lb('', V(0, 1.35, 0), 'lo');
  let mode = 'm12', t = 0;
  const show = () => {
    const mA = { m4: 4, m12: 12, m20: 20 }[mode], pc = (mA - 4) / 16;
    boilers.forEach(f => { f.visible = true; f.scale.set(1, 0.4 + pc * 1.2, 1); });
    d.draw((g, W, H) => { g.fillStyle = '#102364'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffbc00'; fitText(g, W, mA + ' mA', 0.36, H, true, H * 0.45, W / 2, 'center'); g.fillStyle = '#9fd3ff'; fitText(g, W, Math.round(pc * 100) + '% firing', 0.24, H, false, H * 0.82, W / 2, 'center'); });
    lM.setText('(' + mA + ' − 4) ÷ 16 × 100 = ' + Math.round(pc * 100) + '% of the firing range, lead boiler rotates');
  };
  const SC = {
    camera: { pos: [0.0, 1.3, 2.4], target: [-0.1, 0.5, 0], fov: 46 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'm4', label: '4 mA' }, { id: 'm12', label: '12 mA' }, { id: 'm20', label: '20 mA' }],
    setMode(id) { mode = id; show(); },
    settle() {}, update(dt) { t += dt; boilers.forEach((f, i) => (f.scale.x = 1 + 0.05 * Math.sin(t * 18 + i))); }, info: {},
  };
  show();
  return SC;
}
