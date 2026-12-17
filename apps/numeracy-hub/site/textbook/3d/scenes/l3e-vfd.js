// A variable frequency drive with its cover off, Level 3 E3, worked example 6. Input lugs, the six-diode converter, the
// DC bus capacitors, the IGBT inverter on its heat sink, and the output to a fan motor. The keypad shows 45 Hz and
// 345 V, and the bus about 648 V. Modes highlight each stage. Example values.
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
  add(P.box(2.4, 0.04, 1.2, std(0x55585e, { roughness: 0.9 }), 0.006), 0, 0.02, 0);
  add(P.box(0.9, 1.1, 0.06, std(0x8a9096, { metalness: 0.4 }), 0.01), -0.3, 0.6, -0.3);
  const hi = (m, on) => { if (m.userData.base === undefined) m.userData.base = m.color.getHex(); m.color.setHex(on ? 0xffbc00 : m.userData.base); m.emissive.setHex(0xffbc00); m.emissiveIntensity = on ? 0.3 : 0; };
  const lugM = std(0xc9a227, { metalness: 0.8, roughness: 0.3 });
  for (let i = 0; i < 3; i++) { add(P.box(0.06, 0.06, 0.06, lugM, 0.006), -0.6 + i * 0.12, 1.05, -0.24); wire([V(-0.6 + i * 0.12, 1.08, -0.24), V(-0.6 + i * 0.12, 1.3, -0.24)], [0x1a1a1a, 0xd2181f, 0x16338c][i], 0.012); }
  const conv = std(0x2a2c30); for (let i = 0; i < 6; i++) add(P.box(0.07, 0.05, 0.07, conv, 0.006), -0.66 + (i % 3) * 0.1, 0.88 - Math.floor(i / 3) * 0.08, -0.24);
  const capM = std(0x16338c); for (let i = 0; i < 2; i++) add(P.cyl(0.07, 0.24, capM, 28), -0.62 + i * 0.17, 0.5, -0.2).rotation.x = Math.PI / 2;
  const sink = add(P.box(0.32, 0.4, 0.04, std(0x9aa0a6, { metalness: 0.7 }), 0.004), -0.08, 0.62, -0.25);
  const igM = std(0x1d1e20); for (let i = 0; i < 6; i++) add(P.box(0.08, 0.07, 0.04, igM, 0.006), -0.18 + (i % 3) * 0.1, 0.72 - Math.floor(i / 3) * 0.12, -0.21);
  for (let i = 0; i < 3; i++) wire([V(-0.15 + i * 0.07, 0.35, -0.22), V(-0.15 + i * 0.07, 0.2, -0.1), V(0.55, 0.2, 0.0)], [0x1a1a1a, 0xd2181f, 0x16338c][i], 0.01);
  const kp = add(P.box(0.2, 0.26, 0.04, std(0x2a2c30), 0.01), 0.12, 1.0, -0.22);
  const kd = screen(0.16, 0.11); add(kd, 0.12, 1.04, -0.198);
  kd.draw((g, W, H) => { g.fillStyle = hx(0x102364); g.fillRect(0, 0, W, H); g.fillStyle = hx(0xffffff); fitText(g, W, '45.0 Hz', 0.36, H, true, H * 0.42, W / 2, 'center'); g.fillStyle = hx(0x9fd3ff); fitText(g, W, '345 V  bus 648 V', 0.2, H, false, H * 0.82, W / 2, 'center'); });
  const mot = add(P.cyl(0.14, 0.34, std(0x16338c, { metalness: 0.4 }), 32), 0.75, 0.22, 0.05); mot.rotation.z = Math.PI / 2;
  const fan = add(P.box(0.02, 0.26, 0.04, std(0xd8dadc), 0.004), 0.95, 0.22, 0.05);
  const lI = Lb('480 V, 3 phase in', V(-0.48, 1.38, -0.24)), lCv = Lb('converter: 6 diodes', V(-0.92, 0.9, -0.2), 'lo');
  const lB = Lb('DC bus about 648 V', V(-0.92, 0.5, -0.15), 'lo'), lIv = Lb('inverter: 6 IGBTs, PWM', V(0.2, 0.75, -0.15), 'hi');
  const lM = Lb('345 V at 45 Hz, 75% speed', V(0.75, 0.45, 0.05));
  let mode = 'all';
  const show = () => { hi(conv, mode === 'conv'); hi(capM, mode === 'bus'); hi(igM, mode === 'inv'); };
  const SC = {
    camera: { pos: [0.2, 1.15, 1.9], target: [-0.05, 0.6, -0.1], fov: 46 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'all', label: 'Drive' }, { id: 'conv', label: 'Converter' }, { id: 'bus', label: 'DC bus' }, { id: 'inv', label: 'Inverter' }],
    setMode(id) { mode = id; show(); },
    settle() {}, update(dt) { fan.rotation.x += dt * 0.75 * 30; }, info: {},
  };
  show();
  return SC;
}
