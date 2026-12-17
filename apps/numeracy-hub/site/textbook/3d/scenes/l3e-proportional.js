// Electronic proportional control, Level 3 E1, worked example 3. A room sensor on a wall, a controller with a display,
// and a modulating hot water valve whose stem and pointer move with the 4 to 20 mA signal. Reverse acting, set point
// 20 C, proportional band 4 K centred on set point. Modes: 18, 19, 20 and 22 C. Example values.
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
  bench(2.4, 1.2);
  const wall = add(P.box(2.4, 1.1, 0.04, std(0xf4f0ea), 0.004), 0, 0.6, -0.55);
  const sens = add(P.box(0.14, 0.2, 0.04, std(0xffffff), 0.01), -0.8, 0.75, -0.51);
  const sd = screen(0.1, 0.06); add(sd, -0.8, 0.78, -0.489);
  add(P.box(0.4, 0.32, 0.12, std(0xd8dadc), 0.01), -0.15, 0.7, -0.47);
  const cd = screen(0.32, 0.2); add(cd, -0.15, 0.72, -0.409);
  // pipe and valve
  const cu = std(0xb87333, { metalness: 0.8, roughness: 0.35 });
  add(P.cyl(0.035, 1.0, cu, 24), 0.75, 0.25, 0).rotation.z = Math.PI / 2;
  add(P.box(0.14, 0.12, 0.12, std(0xc9a227, { metalness: 0.7, roughness: 0.35 }), 0.01), 0.75, 0.25, 0);
  add(P.box(0.18, 0.22, 0.16, std(0x4a4e54), 0.012), 0.75, 0.48, 0);
  const stem = add(P.cyl(0.01, 0.12, std(0xb8bdc2, { metalness: 0.9 }), 12), 0.75, 0.35, 0);
  const ptr = add(P.box(0.012, 0.012, 0.06, std(0xd2181f), 0.002), 0.85, 0.45, 0.06);
  const sc = screen(0.04, 0.16); add(sc, 0.85, 0.48, 0.081);
  sc.draw((g, W, H) => { g.fillStyle = hx(0xffffff); g.fillRect(0, 0, W, H); g.fillStyle = hx(0x1a1a1a); fitText(g, W, '100', 0.12, H, true, H * 0.12, W / 2, 'center'); fitText(g, W, '0', 0.12, H, true, H * 0.97, W / 2, 'center'); });
  wire([V(-0.8, 0.65, -0.5), V(-0.8, 0.55, -0.5), V(-0.3, 0.55, -0.45)], 0x16338c);
  wire([V(0.05, 0.6, -0.45), V(0.6, 0.6, -0.45), V(0.75, 0.6, -0.05), V(0.75, 0.59, 0)], 0xd2181f);
  const flowL = Lb('', V(0.75, 0.1, 0.2), 'hi'), lC = Lb('', V(-0.15, 0.95, -0.4)), lS = Lb('room sensor', V(-0.8, 0.95, -0.5));
  const T = { t18: 18, t19: 19, t20: 20, t22: 22 };
  let mode = 't19';
  const show = () => {
    const t = T[mode], pct = Math.max(0, Math.min(100, 50 + (20 - t) / 4 * 100)), mA = 4 + pct / 100 * 16;
    stem.position.y = 0.33 + 0.06 * pct / 100;
    ptr.position.y = 0.41 + 0.14 * pct / 100;
    sd.draw((g, W, H) => { g.fillStyle = hx(0x1a1a1a); g.fillRect(0, 0, W, H); g.fillStyle = hx(0x9fd3ff); fitText(g, W, t.toFixed(1) + '°C', 0.6, H, true, H * 0.72, W / 2, 'center'); });
    cd.draw((g, W, H) => { g.fillStyle = hx(0x102364); g.fillRect(0, 0, W, H); g.fillStyle = hx(0xffffff); fitText(g, W, 'SP 20.0  PB 4 K', 0.18, H, false, H * 0.25, W / 2, 'center'); g.fillStyle = hx(0xffbc00); fitText(g, W, pct.toFixed(0) + '%', 0.34, H, true, H * 0.62, W / 2, 'center'); g.fillStyle = hx(0x9fd3ff); fitText(g, W, mA.toFixed(1) + ' mA', 0.22, H, true, H * 0.9, W / 2, 'center'); });
    lC.setText('reverse acting: ' + t + '°C gives ' + pct.toFixed(0) + '%, ' + mA.toFixed(1) + ' mA');
    flowL.setText(pct > 0 ? 'hot water valve ' + pct.toFixed(0) + '% open' : 'valve closed');
  };
  const SC = {
    camera: { pos: [0.0, 1.05, 1.9], target: [0.0, 0.5, -0.2], fov: 44 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 't18', label: '18°C' }, { id: 't19', label: '19°C' }, { id: 't20', label: '20°C' }, { id: 't22', label: '22°C' }],
    setMode(id) { mode = id; show(); },
    settle() {}, update() {}, info: {},
  };
  show();
  return SC;
}
