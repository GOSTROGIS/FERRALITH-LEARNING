// Testing a single-phase compressor, Level 3 L2, worked example 2. The terminal cover is off, the leads are removed,
// and a meter reads the three winding pairs. The second mode checks the run capacitor by its current and voltage.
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
  const comp = P.hermeticCompressor({ h: 0.5, r: 0.16 }); comp.position.set(0.1, 0.04, -0.1); scene.add(comp);
  add(P.box(0.18, 0.14, 0.04, std(0x2a2c30), 0.01), 0.1, 0.36, 0.08);
  const term = [[0.1, 0.4, 'C'], [0.06, 0.33, 'R'], [0.14, 0.33, 'S']];
  term.forEach(([x, y, n]) => { add(P.cyl(0.01, 0.03, std(0xb87333, { metalness: 0.8 }), 12), x, y, 0.11).rotation.x = Math.PI / 2; Lb(n, V(x + (n === 'R' ? -0.05 : n === 'S' ? 0.05 : 0), y + (n === 'C' ? 0.05 : -0.05), 0.12)); });
  add(P.box(0.26, 0.4, 0.06, std(0xffbc00), 0.02), -0.55, 0.3, 0.3).rotation.y = 0.35;
  const scr = screen(0.2, 0.12); scr.rotation.y = 0.35; add(scr, -0.545, 0.4, 0.335);
  const lead1 = wire([V(-0.5, 0.15, 0.32), V(-0.2, 0.25, 0.25), V(0.06, 0.33, 0.12)], 0xd2181f, 0.006);
  const lead2 = wire([V(-0.6, 0.15, 0.32), V(-0.25, 0.3, 0.3), V(0.14, 0.33, 0.12)], 0x1a1a1a, 0.006);
  const cap = add(P.cyl(0.05, 0.14, std(0xb8bdc2, { metalness: 0.6 }), 24), 0.55, 0.11, 0.25);
  const cl = screen(0.09, 0.06); add(cl, 0.55, 0.11, 0.301);
  cl.draw((g, W, H) => { g.fillStyle = '#e8eaed'; g.fillRect(0, 0, W, H); g.fillStyle = '#1a1a1a'; fitText(g, W, '30 µF ±6%', 0.4, H, true, H * 0.45, W / 2, 'center'); fitText(g, W, '440 VAC', 0.3, H, false, H * 0.85, W / 2, 'center'); });
  Lb('run capacitor', V(0.55, 0.3, 0.25));
  const clamp = add(P.box(0.06, 0.12, 0.04, std(0xffbc00), 0.01), 0.42, 0.18, 0.28);
  const lM = Lb('', V(0.0, 1.0, 0), 'lo');
  let mode = 'ohms';
  const show = () => {
    const o = mode === 'ohms'; lead1.visible = lead2.visible = o; clamp.visible = !o;
    scr.draw((g, W, H) => { g.fillStyle = '#0b1a10'; g.fillRect(0, 0, W, H); g.fillStyle = '#7dff9a';
      if (o) { fitText(g, W, 'C-R 0.9 Ω', 0.2, H, true, H * 0.28, W / 2, 'center'); fitText(g, W, 'C-S 2.6 Ω', 0.2, H, true, H * 0.56, W / 2, 'center'); g.fillStyle = '#ffbc00'; fitText(g, W, 'R-S 3.5 Ω', 0.2, H, true, H * 0.86, W / 2, 'center'); }
      else { fitText(g, W, '4.0 A  380 V', 0.2, H, true, H * 0.33, W / 2, 'center'); g.fillStyle = '#ff6b6b'; fitText(g, W, '27.9 µF', 0.32, H, true, H * 0.78, W / 2, 'center'); } });
    lM.setText(o ? 'power locked out, leads off: R-S reads highest, and 0.9 + 2.6 = 3.5 Ω, windings good' : 'running: 2653 × 4.0 ÷ 380 = 27.9 µF, below 28.2 µF, replace the capacitor');
  };
  const SC = {
    camera: { pos: [0.0, 0.8, 1.5], target: [0.0, 0.3, 0.1], fov: 46 },
    floorY: 0, minDistance: 0.4,
    modes: [{ id: 'ohms', label: 'Winding resistance' }, { id: 'cap', label: 'Run capacitor' }],
    setMode(id) { mode = id; show(); },
    settle() {}, update() {}, info: {},
  };
  show();
  return SC;
}
