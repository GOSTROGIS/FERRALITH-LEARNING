// System configurations, Level 3 F1. A split system with its outdoor unit and furnace with coil, a packaged rooftop
// unit on its curb, a dual fuel pair of heat pump and gas furnace, and a ductless outdoor unit with a wall head.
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
  const ou = (x, z) => { add(P.box(0.4, 0.38, 0.4, std(0xd8dadc), 0.02), x, 0.23, z); const f = P.propFan({ r: 0.14 }); f.rotation.x = -Math.PI / 2; f.position.set(x, 0.43, z); scene.add(f); add(P.fanGuard(0.15), x, 0.43, z).rotation.x = -Math.PI / 2; };
  ou(-1.3, 0.3); add(P.box(0.3, 0.6, 0.3, std(0xf4f5f6), 0.01), -1.3, 0.34, -0.5); add(P.box(0.3, 0.2, 0.3, std(0x8a9096), 0.01), -1.3, 0.74, -0.5);
  pipe([V(-1.25, 0.15, 0.1), V(-1.25, 0.15, -0.3), V(-1.25, 0.7, -0.33)], 0xb87333, 0.012); pipe([V(-1.35, 0.15, 0.1), V(-1.35, 0.15, -0.3), V(-1.35, 0.7, -0.33)], 0xb87333, 0.008);
  Lb('split: outdoor unit and furnace with coil', V(-1.3, 1.0, -0.1));
  add(P.box(0.7, 0.06, 0.5, std(0x6c7075), 0.004), -0.35, 0.07, 0); add(P.box(0.8, 0.4, 0.55, std(0xd8dadc), 0.02), -0.35, 0.3, 0);
  Lb('rooftop unit on its curb', V(-0.35, 0.65, 0));
  ou(0.5, 0.3); add(P.box(0.3, 0.6, 0.3, std(0xf4f5f6), 0.01), 0.5, 0.34, -0.5); add(P.cyl(0.03, 0.4, std(0x4a4e54), 16), 0.6, 0.85, -0.5);
  Lb('dual fuel: heat pump and gas furnace', V(0.5, 1.15, -0.1));
  ou(1.3, 0.3); add(P.box(0.5, 0.15, 0.12, std(0xf4f5f6), 0.03), 1.3, 0.9, -0.6);
  pipe([V(1.3, 0.2, 0.1), V(1.3, 0.2, -0.6), V(1.3, 0.82, -0.6)], 0xb87333, 0.012);
  Lb('ductless: inverter outdoor unit and wall head', V(1.3, 1.1, -0.3));
  const show = () => {};
  const SC = {
    camera: { pos: [0, 1.7, 2.6], target: [0, 0.45, -0.1], fov: 46 },
    floorY: 0, minDistance: 0.5, modes: [],
    setMode() {}, settle() {}, update() {}, info: {},
  };
  show();
  return SC;
}
