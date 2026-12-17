// An oil burner system, Level 3 I3, worked example 4. A tank with water and sludge at the bottom, a filter, a
// one-pipe line to a gun burner with its pump and blower on one motor, a pressure gauge, the nozzle and its spray.
// Modes: 100 psi and 140 psi pump pressure on a 0.75 USgph nozzle. Example values.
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
  const tank = add(P.cyl(0.25, 0.9, std(0x6c7075), 32), -1.0, 0.3, 0); tank.rotation.z = Math.PI / 2;
  add(P.box(0.9, 0.06, 0.3, std(0x3a2a1a), 0.002), -1.0, 0.08, 0.0).visible = true;
  Lb('oil tank, water and sludge at the bottom', V(-1.0, 0.65, 0), 'lo');
  add(P.cyl(0.05, 0.14, std(0xffbc00), 16), -0.35, 0.18, 0); Lb('filter', V(-0.35, 0.35, 0.1));
  pipe([V(-0.55, 0.3, 0.1), V(-0.4, 0.12, 0.1), V(-0.35, 0.12, 0.0)], 0xb87333, 0.008);
  pipe([V(-0.3, 0.12, 0), V(0.05, 0.12, 0), V(0.1, 0.25, 0)], 0xb87333, 0.008);
  add(P.box(0.25, 0.3, 0.28, std(0xd2181f), 0.02), 0.25, 0.35, 0);
  const mot = add(P.cyl(0.09, 0.18, std(0x2a2c30), 24), 0.25, 0.35, -0.23); mot.rotation.x = Math.PI / 2;
  Lb('pump and blower on one motor', V(0.25, 0.6, -0.2), 'hi');
  const gd = screen(0.14, 0.08); add(gd, 0.25, 0.45, 0.141);
  const tube = add(P.cyl(0.07, 0.45, std(0x8a9096, { metalness: 0.5 }), 24), 0.6, 0.35, 0); tube.rotation.z = Math.PI / 2;
  add(P.box(0.5, 0.5, 0.5, std(0x2a2c30, { transparent: true, opacity: 0.25, depthWrite: false }), 0.01), 1.1, 0.35, 0);
  Lb('combustion chamber', V(1.1, 0.7, 0));
  const spray = P.airStream({ from: V(0.85, 0.35, 0), to: V(1.25, 0.35, 0), spread: [0.18, 0.18], n: 90, color: 0xffa040, size: 0.01, speed: 0.6 }); scene.add(spray);
  Lb('nozzle spray', V(0.9, 0.5, 0.2), 'lo');
  const lM = Lb('', V(0.1, 1.05, 0), 'lo');
  let mode = 'p100';
  const show = () => {
    const hi = mode === 'p140';
    gd.draw((g, W, H) => { g.fillStyle = '#0b1a10'; g.fillRect(0, 0, W, H); g.fillStyle = '#7dff9a'; fitText(g, W, (hi ? 140 : 100) + ' psi', 0.6, H, true, H * 0.72, W / 2, 'center'); });
    spray.scale.set(1, hi ? 1.12 : 1, hi ? 1.12 : 1);
    lM.setText(hi ? '0.75 × √1.4 = 0.887 USgph = 3.36 L/h × 38.2 MJ/L = 35.6 kW' : '0.75 USgph at 100 psi = 2.84 L/h = 30.1 kW');
  };
  const SC = {
    camera: { pos: [0.2, 1.3, 2.3], target: [0.1, 0.35, 0], fov: 46 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'p100', label: '100 psi' }, { id: 'p140', label: '140 psi' }],
    setMode(id) { mode = id; show(); },
    settle() { for (let i = 0; i < 40; i++) spray.userData.update(0.05); }, update(dt) { mot.rotation.y += dt * 30; spray.userData.update(dt * (mode === 'p140' ? 1.18 : 1)); }, info: {},
  };
  show();
  return SC;
}
