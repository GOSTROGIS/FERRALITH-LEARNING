// A packaged rooftop unit before start-up, Level 3 K1. The cabinet is cut away to show the compressor on its
// isolators with shipping bolts, a shipping block under the blower, the control transformer taps, the filter and the
// condensate trap. Mode shipped shows the unit as it arrives, mode ready shows it after the pre-start-up checks.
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
  const glass = std(0xf4f5f6, { transparent: true, opacity: 0.22, depthWrite: false });
  add(P.box(1.6, 0.8, 0.9, glass, 0.01), 0, 0.46, 0);
  add(P.box(1.6, 0.04, 0.9, std(0x8a9096, { metalness: 0.4 }), 0.004), 0, 0.08, 0);
  const comp = P.hermeticCompressor({ h: 0.34, r: 0.1 }); comp.position.set(-0.45, 0.13, 0.1); scene.add(comp);
  const bolts = []; [[-0.55, 0.0], [-0.35, 0.0], [-0.55, 0.2], [-0.35, 0.2]].forEach(([x, z]) => {
    add(P.cyl(0.025, 0.03, std(0x1a1a1a, { roughness: 0.9 }), 16), x, 0.115, z);
    const b = add(P.cyl(0.016, 0.02, std(0xffbc00, { metalness: 0.7 }), 6), x, 0.14, z); bolts.push(b); });
  Lb('compressor on rubber isolators', V(-0.45, 0.62, 0.1));
  const lB = Lb('', V(-0.55, 0.02, 0.5), 'lo');
  const wheel = add(P.cyl(0.13, 0.2, std(0x8a9096, { metalness: 0.5 }), 24), 0.35, 0.36, -0.1); wheel.rotation.x = Math.PI / 2;
  Lb('blower', V(0.35, 0.62, -0.1));
  const block = add(P.box(0.22, 0.12, 0.25, std(0xc8a06a, { roughness: 0.95 }), 0.004), 0.35, 0.16, -0.1);
  const lK = Lb('', V(0.62, 0.12, 0.3), 'lo');
  const filt = add(P.box(0.03, 0.4, 0.6, std(0xfff2c0, { roughness: 0.9 }), 0.003), 0.7, 0.4, 0);
  Lb('filter, arrow into unit', V(0.78, 0.7, 0.2));
  const xf = add(P.box(0.16, 0.12, 0.1, std(0x6c7075, { metalness: 0.4 }), 0.006), -0.55, 0.62, -0.3);
  const tap = screen(0.2, 0.08); add(tap, -0.55, 0.62, -0.249);
  const lT = Lb('', V(-0.55, 0.82, -0.3), 'hi');
  const trap = P.tube([V(0.1, 0.3, 0.47), V(0.1, 0.14, 0.47), V(0.18, 0.08, 0.47), V(0.26, 0.14, 0.47), V(0.26, 0.2, 0.47), V(0.75, 0.15, 0.47)], 0.022, std(0xdde1e5, { transparent: true, opacity: 0.5, depthWrite: false }));
  scene.add(trap);
  const water = add(P.box(0.13, 0.05, 0.03, std(0x5aa9ff, { transparent: true, opacity: 0.85 }), 0.01), 0.18, 0.1, 0.47);
  const lW = Lb('', V(0.35, 0.02, 0.55), 'lo');
  Lb('condensate trap and sloped drain', V(0.55, 0.32, 0.5));
  let mode = 'shipped';
  const show = () => {
    const r = mode === 'ready';
    bolts.forEach(b => (b.position.y = r ? 0.17 : 0.14)); block.visible = !r; water.visible = r;
    lB.setText(r ? 'shipping bolts relaxed as the manual instructs, compressor floats' : 'shipping bolts tight: compressor rigid, vibration goes into the frame');
    lK.setText(r ? '' : 'shipping block still under the blower');
    lW.setText(r ? 'trap primed: water seal holds against blower suction' : 'trap dry: blower pulls air up the drain, pan overflows');
    tap.draw((g, W, H) => { g.fillStyle = '#1a1a1a'; g.fillRect(0, 0, W, H); g.fillStyle = r ? '#7dff9a' : '#ff6b6b'; fitText(g, W, r ? '208 V tap: 24 V' : '240 V tap: 20.8 V', 0.5, H, true, H * 0.66, W / 2, 'center'); });
    lT.setText(r ? 'transformer on the 208 V tap to match the supply' : 'control transformer on the 240 V tap, 208 V supply');
  };
  const SC = {
    camera: { pos: [0.9, 1.2, 1.8], target: [0, 0.3, 0], fov: 48 },
    floorY: -0.2, minDistance: 0.6,
    modes: [{ id: 'shipped', label: 'As shipped' }, { id: 'ready', label: 'Ready to start' }],
    setMode(id) { mode = id; show(); },
    settle() {}, update() {}, info: {},
  };
  show();
  return SC;
}
