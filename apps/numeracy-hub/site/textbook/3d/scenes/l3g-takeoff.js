// The material take-off of worked example 4, Level 3 G2, laid out on the shop floor before loading the van. The heat
// pump and air handler, a 20 m line set, the refrigerant to add, condensate pipe and trap, thermostat wire and a
// disconnect, a pad with line hangers, and brazing rod with a nitrogen cylinder. Example list.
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
  const ou = (x, z, s) => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.42 * s, 0.4 * s, 0.42 * s), std(0xd8dadc)); b.position.y = 0.2 * s; g.add(b); const f = P.propFan({ r: 0.15 * s }); f.rotation.x = -Math.PI / 2; f.position.y = 0.41 * s; g.add(f); const gd = P.fanGuard(0.16 * s); gd.rotation.x = -Math.PI / 2; gd.position.y = 0.41 * s; g.add(gd); g.position.set(x, 0.04, z); scene.add(g); g.userData.fan = f; return g; };
  const u = ou(-1.1, -0.35, 1.0);
  Lb('heat pump outdoor unit, 1 ea', V(-1.1, 0.62, -0.35), 'hi');
  add(P.box(0.32, 0.62, 0.3, std(0xf4f5f6), 0.01), -0.45, 0.35, -0.45);
  Lb('air handler, 1 ea', V(-0.45, 0.8, -0.45), 'hi');
  const ins = std(0x1a1a1a, { roughness: 0.8 });
  for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.022, 12, 48), ins); t.rotation.x = Math.PI / 2; t.position.set(0.25, 0.07 + i * 0.03, -0.35); scene.add(t); const c = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.014, 12, 48), cu); c.rotation.x = Math.PI / 2; c.position.set(0.25, 0.07 + i * 0.03, -0.35); scene.add(c); }
  Lb('line set 18 m + 10% = 19.8 m, order 20 m', V(0.25, 0.38, -0.35));
  add(P.cyl(0.08, 0.32, std(0x8a9096, { metalness: 0.5 }), 28), 0.8, 0.2, -0.4);
  add(P.cyl(0.03, 0.05, std(0x2a2c30), 16), 0.8, 0.39, -0.4);
  Lb('refrigerant to add: (18 − 7.5) × 30 = 315 g', V(0.8, 0.55, -0.4), 'hi');
  add(P.cyl(0.07, 0.7, std(0x2b4f8c, { metalness: 0.4 }), 28), 1.25, 0.39, -0.5);
  for (let i = 0; i < 6; i++) add(P.box(0.5, 0.008, 0.008, std(0xd9c27a, { metalness: 0.7 }), 0.001), 1.05, 0.05, -0.1 + i * 0.02);
  Lb('nitrogen, brazing rod, sealant', V(1.2, 0.85, -0.45));
  for (let i = 0; i < 3; i++) { const p = add(P.cyl(0.016, 0.9, std(0xf4f5f6), 16), -0.9, 0.06 + i * 0.035, 0.35); p.rotation.z = Math.PI / 2; }
  Lb('condensate pipe and trap, 1 lot', V(-0.9, 0.25, 0.45));
  const sp = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.04, 12, 32), std(0xd2181f)); sp.position.set(-0.05, 0.13, 0.35); scene.add(sp);
  add(P.box(0.16, 0.2, 0.08, std(0x6c7075), 0.01), 0.25, 0.14, 0.35);
  Lb('thermostat wire, disconnect, 1 lot', V(0.1, 0.4, 0.4));
  add(P.box(0.6, 0.05, 0.4, std(0xb8bdc2), 0.004), 0.95, 0.07, 0.35);
  for (let i = 0; i < 4; i++) add(P.box(0.06, 0.06, 0.04, galv, 0.004), 0.75 + i * 0.13, 0.13, 0.35);
  Lb('pad and line hangers, 1 lot', V(0.95, 0.3, 0.45));
  const show = () => {};
  const SC = {
    camera: { pos: [0.1, 1.7, 2.3], target: [0, 0.25, 0], fov: 46 },
    floorY: 0, minDistance: 0.5, modes: [],
    setMode() {}, settle() {}, update(dt) { u.userData.fan.rotation.y += dt * 6; }, info: {},
  };
  show();
  return SC;
}
