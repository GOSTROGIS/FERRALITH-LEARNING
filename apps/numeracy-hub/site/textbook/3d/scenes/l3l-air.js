// A pneumatic control air station, Level 3 L3, worked example 5. Compressor on a 300 L receiver with relief valve and
// auto drain, refrigerated dryer, filter and pressure reducing valve feeding main air to a damper actuator. Modes show
// normal running and a night leak test with the compressor off and the receiver pressure falling.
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
  const pipe = (pts, c, r) => { const t = P.tube(pts, r || 0.02, std(c, { metalness: 0.6, roughness: 0.4 })); scene.add(t); return t; };
  const rec = add(P.cyl(0.2, 0.9, std(0x8a9096, { metalness: 0.5, roughness: 0.4 }), 32), -0.6, 0.26, 0); rec.rotation.z = Math.PI / 2;
  Lb('receiver 300 L, CRN on nameplate', V(-0.6, 0.06, 0.3), 'lo');
  add(P.box(0.35, 0.18, 0.25, std(0x16338c, { metalness: 0.3 }), 0.01), -0.65, 0.55, 0);
  Lb('compressor', V(-0.65, 0.75, 0));
  const relief = add(P.cyl(0.02, 0.08, std(0xd2181f, { metalness: 0.5 }), 12), -0.3, 0.5, 0.05);
  Lb('relief valve', V(-0.25, 0.62, 0.1), 'hi');
  add(P.box(0.06, 0.05, 0.06, std(0x2a7de1), 0.004), -0.6, 0.04, 0.0); Lb('auto drain', V(-0.85, 0.05, 0.2), 'lo');
  const g1 = screen(0.12, 0.12); add(g1, -0.2, 0.42, 0.13);
  pipe([V(-0.15, 0.26, 0), V(0.0, 0.26, 0)], 0x8a9096, 0.015);
  add(P.box(0.2, 0.3, 0.2, std(0xdde1e5, { metalness: 0.2 }), 0.01), 0.12, 0.2, 0); Lb('refrigerated dryer', V(0.12, 0.45, 0));
  pipe([V(0.22, 0.26, 0), V(0.4, 0.26, 0)], 0x8a9096, 0.015);
  add(P.cyl(0.04, 0.14, std(0xb8bdc2, { metalness: 0.5 }), 16), 0.45, 0.24, 0); Lb('filter', V(0.45, 0.4, 0.05));
  add(P.box(0.08, 0.08, 0.08, std(0xb87333, { metalness: 0.7 }), 0.006), 0.6, 0.26, 0); Lb('PRV', V(0.6, 0.4, 0.05));
  const main = pipe([V(0.64, 0.26, 0), V(1.0, 0.26, 0), V(1.0, 0.26, 0.4)], 0x16338c, 0.008);
  const act = add(P.cyl(0.06, 0.05, std(0xf4f5f6), 24), 1.0, 0.3, 0.45); act.rotation.x = Math.PI / 2;
  const blade = add(P.box(0.3, 0.01, 0.12, std(0x6c7075, { metalness: 0.4 }), 0.002), 1.0, 0.15, 0.55);
  Lb('actuator and damper', V(1.0, 0.45, 0.45));
  const leak = P.airStream({ from: V(0.85, 0.26, 0), to: V(0.85, 0.5, 0.05), spread: [0.02, 0.02], n: 20, color: 0x5aa9ff, size: 0.008, speed: 0.5 }); scene.add(leak);
  const lM = Lb('', V(0.1, 1.0, 0), 'lo');
  let mode = 'run', t = 0;
  const show = () => {
    const r = mode === 'run'; leak.visible = !r;
    g1.draw((g, W, H) => { g.fillStyle = '#F3EEE9'; g.beginPath(); g.arc(W / 2, H / 2, W * 0.48, 0, 7); g.fill(); g.fillStyle = r ? '#1A1512' : '#C25A2C'; fitText(g, W, r ? '690' : '620', 0.3, H, true, H * 0.55, W / 2, 'center'); fitText(g, W, 'kPa(g)', 0.14, H, false, H * 0.78, W / 2, 'center'); });
    lM.setText(r ? 'running: compressor cycles on its pressure switch, PRV holds line pressure, duty 9 of 30 min = 30 %' : 'night test, compressor locked off: 690 to 620 kPa(g) in 10 min = 0.207 m³ free air, about 0.35 L/s lost');
  };
  const SC = {
    camera: { pos: [0.2, 1.1, 2.0], target: [0.15, 0.3, 0.1], fov: 48 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'run', label: 'Running' }, { id: 'leak', label: 'Night leak test' }],
    setMode(id) { mode = id; show(); },
    settle() { for (let i = 0; i < 40; i++) leak.userData.update(0.05); }, update(dt) { t += dt; leak.userData.update(dt); blade.rotation.x = 0.3 + 0.2 * Math.sin(t * 0.6); }, info: {},
  };
  show();
  return SC;
}
