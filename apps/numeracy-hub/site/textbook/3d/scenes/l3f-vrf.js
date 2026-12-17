// Variable refrigerant flow, Level 3 F1. One outdoor unit, the refrigerant mains, Y-pipe branch joints and three indoor
// cassettes. In the two pipe mode all three cool. In the three pipe mode branch boxes let the middle unit heat while
// the others cool, and heat recovery moves heat between them.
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
  add(P.box(0.6, 0.8, 0.45, std(0xd8dadc), 0.02), -1.2, 0.44, 0);
  for (const z of [-0.1, 0.1]) { const f = P.propFan({ r: 0.16 }); f.rotation.x = -Math.PI / 2; f.position.set(-1.2, 0.85, 0); scene.add(f); }
  const liq = pipe([V(-0.9, 0.3, 0.05), V(1.3, 0.3, 0.05)], 0x16338c, 0.012), gas = pipe([V(-0.9, 0.38, -0.05), V(1.3, 0.38, -0.05)], 0xd2181f, 0.016);
  const suc = pipe([V(-0.9, 0.46, -0.12), V(1.3, 0.46, -0.12)], 0x247853, 0.016);
  const ys = [], bcs = [], units = [];
  for (let i = 0; i < 3; i++) {
    const x = -0.3 + i * 0.7;
    ys.push(add(new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 12), glow(0xffbc00)), x, 0.38, -0.05));
    bcs.push(add(P.box(0.22, 0.14, 0.2, std(0xffbc00), 0.01), x, 0.65, 0));
    pipe([V(x, 0.4, 0), V(x, 1.0, 0)], 0x4a4e54, 0.01);
    const u = add(P.box(0.4, 0.1, 0.4, std(0xf4f5f6), 0.02), x, 1.08, 0); units.push(u);
  }
  const lab = [0, 1, 2].map(i => Lb('', V(-0.3 + i * 0.7, 1.3, 0))), lM = Lb('', V(0.4, 1.55, -0.2));
  Lb('outdoor unit', V(-1.2, 1.05, 0));
  let mode = 'two';
  const show = () => {
    const three = mode === 'three';
    suc.visible = three; bcs.forEach(b => (b.visible = three)); ys.forEach(y => (y.visible = !three));
    units.forEach((u, i) => { const heat = three && i === 1; u.material = std(heat ? 0xf2babc : 0xdde8ff); lab[i].setText(heat ? 'heating' : 'cooling'); });
    lM.setText(three ? 'three pipe heat recovery: branch boxes, one heats while two cool' : 'two pipe heat pump: Y-pipes, all units in one mode');
  };
  const SC = {
    camera: { pos: [0.1, 1.6, 2.4], target: [0.05, 0.6, 0], fov: 46 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'two', label: 'Two pipe' }, { id: 'three', label: 'Three pipe' }],
    setMode(id) { mode = id; show(); },
    settle() {}, update() {}, info: {},
  };
  show();
  return SC;
}
