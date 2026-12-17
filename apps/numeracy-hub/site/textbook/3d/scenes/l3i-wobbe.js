// Interchangeability, Level 3 I3, worked examples 2 and 3. One burner with one orifice at one pressure. Methane and
// a 62% propane-air mix share a Wobbe index of about 50.6 MJ/m3 and give the same flame. Raw biogas at 60% methane
// has a Wobbe index of about 23 and gives a much smaller flame on the same orifice. Computed values.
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
  const flameMat = new THREE.MeshBasicMaterial({ color: 0x4f8cff, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.35, 24, 1, true), flameMat);
  add(P.box(0.6, 0.06, 0.6, std(0x2a2c30), 0.01), 0.3, 0.3, 0);
  for (const [x, z] of [[0.05, 0.25], [0.55, 0.25], [0.05, -0.25], [0.55, -0.25]]) add(P.box(0.04, 0.28, 0.04, galv, 0.002), x, 0.16, z);
  const head = add(P.cyl(0.08, 0.08, std(0x8a9096, { metalness: 0.6 }), 24), 0.3, 0.37, 0);
  pipe([V(-1.2, 0.37, 0), V(0.22, 0.37, 0)], 0xffbc00, 0.02);
  add(P.box(0.1, 0.1, 0.1, std(0x6c7075), 0.01), -0.5, 0.37, 0); Lb('same regulator pressure', V(-0.5, 0.55, 0));
  add(P.cyl(0.02, 0.05, std(0xb87333, { metalness: 0.8 }), 16), 0.14, 0.37, 0).rotation.z = Math.PI / 2; Lb('same orifice', V(0.14, 0.2, 0.2), 'lo');
  flame.position.set(0.3, 0.6, 0); scene.add(flame);
  const lG = Lb('', V(-0.9, 0.75, 0), 'hi'), lW = Lb('', V(0.3, 1.1, 0), 'lo');
  let mode = 'methane', t = 0;
  const S0 = { methane: [1, 0x4f8cff, 'methane', 'W = 37.67 ÷ √0.554 = 50.6 MJ/m³'], mix: [1, 0x4f8cff, '62% propane, 38% air', 'W = 58.2 ÷ √1.324 = 50.6 MJ/m³, same flame'], biogas: [0.46, 0x7fb0ff, 'biogas: 60% methane, 40% CO₂', 'W = 22.6 ÷ √0.940 = 23.3 MJ/m³, much smaller flame'] };
  const show = () => { const [s, c, g, w] = S0[mode]; flame.scale.set(s, s, s); flame.position.y = 0.42 + 0.175 * s; flameMat.color.setHex(c); lG.setText(g); lW.setText(w); };
  const SC = {
    camera: { pos: [0.3, 1.2, 2.0], target: [-0.1, 0.45, 0], fov: 46 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'methane', label: 'Methane' }, { id: 'mix', label: 'Propane-air' }, { id: 'biogas', label: 'Biogas' }],
    setMode(id) { mode = id; show(); },
    settle() {}, update(dt) { t += dt; flame.rotation.y += dt * 3; flameMat.opacity = 0.65 + 0.1 * Math.sin(t * 20); }, info: {},
  };
  show();
  return SC;
}
