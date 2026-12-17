// Outdoor reset, Level 3 H3, worked example 6. A boiler with its reset control, the outdoor sensor, and supply
// piping to the building. The control display shows the outdoor and supply temperatures. Modes: design day at
// minus 7 C, a mild day at 5 C and a warm day at 18 C. Example values.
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
  const cu = std(0xb87333, { metalness: 0.75, roughness: 0.35 }), galv = std(0xb8bdc2, { metalness: 0.6, roughness: 0.4 }), redM = std(0xb5141b), blueM = std(0x16338c);
  const pipe = (pts, c, r) => { const t = P.tube(pts, r || 0.02, std(c, { metalness: 0.6, roughness: 0.4 })); scene.add(t); return t; };
  const blr = add(P.box(0.5, 0.75, 0.4, std(0xf4f5f6), 0.02), -0.3, 0.42, 0);
  Lb('boiler', V(-0.3, 0.9, 0), 'hi');
  add(P.box(0.22, 0.16, 0.05, std(0x2a2c30), 0.01), -0.3, 0.55, 0.22);
  const d = screen(0.2, 0.14); add(d, -0.3, 0.55, 0.246);
  const sup = pipe([V(-0.15, 0.8, 0), V(-0.15, 0.95, 0), V(1.0, 0.95, 0), V(1.0, 0.3, 0)], 0xb5141b, 0.025);
  pipe([V(-0.45, 0.2, 0), V(-0.45, 0.12, 0.25), V(1.0, 0.12, 0.25), V(1.0, 0.3, 0.25)], 0x16338c, 0.025);
  add(P.box(0.15, 0.4, 0.4, std(0xe9e3da), 0.01), 1.0, 0.35, 0.12); Lb('radiation', V(1.05, 0.65, 0.15));
  add(P.box(0.06, 0.09, 0.06, std(0xf4f5f6), 0.006), -1.2, 0.8, -0.3); add(P.box(0.04, 1.0, 0.6, std(0xcfc8c1), 0.004), -1.25, 0.54, -0.3);
  Lb('outdoor sensor', V(-1.2, 1.0, -0.2));
  scene.add(P.tube([V(-1.17, 0.75, -0.3), V(-0.8, 0.2, 0.1), V(-0.3, 0.47, 0.22)], 0.005, std(0xf2f2f2)));
  const flow = P.airStream({ from: V(-0.15, 0.95, 0), to: V(1.0, 0.95, 0), spread: [0.01, 0.01], n: 30, color: 0xffbc00, size: 0.012, speed: 0.4 }); scene.add(flow);
  const lM = Lb('', V(0.3, 1.25, 0), 'lo');
  let mode = 'mild';
  const vals = { cold: [-7, 70], mild: [5, 50.8], warm: [18, 30] };
  const show = () => {
    const [o, s] = vals[mode];
    d.draw((g, W, H) => { g.fillStyle = '#102364'; g.fillRect(0, 0, W, H); g.fillStyle = '#9fd3ff'; fitText(g, W, 'OUT ' + o + '°C', 0.3, H, true, H * 0.38, W / 2, 'center'); g.fillStyle = '#ffbc00'; fitText(g, W, 'SUP ' + s.toFixed(1) + '°C', 0.3, H, true, H * 0.82, W / 2, 'center'); });
    const k = (s - 30) / 40; sup.material.color.setHSL(0.0 + 0.6 * (1 - k) * 0.25, 0.8, 0.35 + 0.15 * k);
    lM.setText(mode === 'mild' ? '30 + 1.6 × (18 − 5) = 50.8°C supply at 5°C outdoors' : (mode === 'cold' ? 'design day: 70°C supply at −7°C' : 'warm day: 30°C supply at 18°C'));
  };
  const SC = {
    camera: { pos: [0.2, 1.3, 2.2], target: [0, 0.5, 0], fov: 46 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'cold', label: '−7°C' }, { id: 'mild', label: '5°C' }, { id: 'warm', label: '18°C' }],
    setMode(id) { mode = id; show(); },
    settle() { for (let i = 0; i < 40; i++) flow.userData.update(0.05); }, update(dt) { flow.userData.update(dt); }, info: {},
  };
  show();
  return SC;
}
