// Five electronic devices on a bench, Level 3 E1: a diode with its cathode band, an SCR and a triac in TO-220 packages
// on a heat sink, a solid state relay with its input LED lit, and a refrigerant pressure transducer with its cable.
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
  bench(2.6, 1.1);
  const metal = std(0xb8bdc2, { metalness: 0.85, roughness: 0.3 }), black = std(0x1d1e20, { roughness: 0.4 });
  // diode
  const d = add(P.cyl(0.05, 0.2, black, 24), -1.0, 0.14, 0); d.rotation.z = Math.PI / 2;
  add(P.cyl(0.052, 0.035, std(0xd8dadc), 24), -0.93, 0.14, 0).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) add(P.cyl(0.006, 0.2, metal, 8), -1.0 + s * 0.2, 0.14, 0).rotation.z = Math.PI / 2;
  // heat sink with SCR and triac
  const hs = add(P.box(0.62, 0.05, 0.3, std(0x9aa0a6, { metalness: 0.7 }), 0.004), -0.25, 0.09, 0);
  for (let i = 0; i < 9; i++) add(P.box(0.012, 0.12, 0.3, std(0x9aa0a6, { metalness: 0.7 }), 0.002), -0.53 + i * 0.07, 0.17, -0.0).position.z = -0.17;
  const pkg = (x, txt) => {
    add(P.box(0.13, 0.17, 0.035, black, 0.006), x, 0.2, 0.03);
    add(P.box(0.13, 0.08, 0.012, metal, 0.003), x, 0.32, 0.02);
    for (let k = -1; k <= 1; k++) add(P.cyl(0.006, 0.16, metal, 8), x + k * 0.035, 0.07, 0.08).rotation.x = Math.PI / 2.6;
    const t = screen(0.1, 0.05); add(t, x, 0.22, 0.049); t.draw((g, W, H) => { g.fillStyle = hx(0x1d1e20); g.fillRect(0, 0, W, H); g.fillStyle = hx(0xffffff); fitText(g, W, txt, 0.55, H, true, H * 0.7, W / 2, 'center'); });
  };
  pkg(-0.4, 'SCR'); pkg(-0.1, 'TRIAC');
  // SSR
  const ssr = add(P.box(0.3, 0.12, 0.22, std(0xe9eaeb), 0.01), 0.42, 0.12, 0);
  const st = screen(0.26, 0.18); st.rotation.x = -Math.PI / 2; add(st, 0.42, 0.181, 0);
  st.draw((g, W, H) => { g.fillStyle = hx(0xf4f5f6); g.fillRect(0, 0, W, H); g.fillStyle = hx(0x1a1a1a); fitText(g, W, 'SOLID STATE RELAY', 0.14, H, true, H * 0.2, W / 2, 'center'); fitText(g, W * 0.45, 'INPUT  DC', 0.1, H, false, H * 0.55, W * 0.25, 'center'); fitText(g, W * 0.45, 'LOAD  AC', 0.1, H, false, H * 0.55, W * 0.75, 'center'); fitText(g, W, 'zero-cross', 0.1, H, false, H * 0.85, W / 2, 'center'); });
  add(new THREE.Mesh(new THREE.SphereGeometry(0.014, 14, 10), glow(0xffbc00)), 0.34, 0.19, -0.03);
  for (const [x, z] of [[0.31, 0.08], [0.36, 0.08], [0.48, 0.08], [0.53, 0.08]]) add(P.cyl(0.012, 0.02, metal, 12), x, 0.19, z);
  // pressure transducer
  const tb = add(P.cyl(0.045, 0.16, std(0x4a4e54, { metalness: 0.6 }), 28), 1.0, 0.2, 0);
  add(P.hexNut(0.05, 0.04, std(0xc9a227, { metalness: 0.8, roughness: 0.3 })), 1.0, 0.1, 0);
  add(P.cyl(0.012, 0.05, std(0xc9a227, { metalness: 0.8 }), 14), 1.0, 0.065, 0);
  wire([V(1.0, 0.28, 0), V(1.0, 0.36, 0), V(1.1, 0.4, 0.15), V(1.15, 0.08, 0.35)], 0x1a1a1a, 0.012);
  Lb('diode: band = cathode', V(-1.0, 0.38, 0));
  Lb('SCR: gate turns it on', V(-0.4, 0.5, 0), 'hi');
  Lb('triac: switches AC', V(-0.1, 0.62, 0), 'hi');
  Lb('solid state relay: LED isolates', V(0.42, 0.42, 0), 'lo');
  Lb('pressure transducer: 4 to 20 mA', V(1.0, 0.58, 0), 'lo');
  const show = () => {};
  const SC = {
    camera: { pos: [0, 1.35, 2.25], target: [0, 0.22, 0], fov: 44 },
    floorY: 0, minDistance: 0.5, modes: [],
    setMode() {}, settle() {}, update() {}, info: {},
  };
  show();
  return SC;
}
