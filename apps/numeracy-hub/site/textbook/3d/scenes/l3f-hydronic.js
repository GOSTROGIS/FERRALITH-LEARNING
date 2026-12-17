// A residential hydronic system, Level 3 F4. Boiler, air separator with its vent, diaphragm expansion tank, fill valve
// with backflow preventer, circulator, two zone valves to baseboard, and a mixing valve to a radiant floor manifold.
// Gold dots show supply water flowing.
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
  add(P.box(0.5, 0.9, 0.45, redM, 0.02), -1.2, 0.5, 0);
  pipe([V(-1.2, 0.95, 0), V(-1.2, 1.15, 0), V(1.3, 1.15, 0)], 0xb87333); pipe([V(-1.2, 0.05, 0.3), V(1.3, 0.05, 0.3)], 0x16338c);
  pipe([V(-1.0, 0.12, 0.3), V(-1.0, 0.12, 0.0), V(-0.95, 0.12, 0)], 0x16338c);
  add(P.cyl(0.05, 0.2, galv, 20), -0.85, 1.15, 0); add(P.cyl(0.015, 0.06, galv, 10), -0.85, 1.28, 0); Lb('air separator and vent', V(-0.85, 1.4, 0));
  add(P.cyl(0.11, 0.3, std(0x16338c), 24), -0.85, 0.8, 0); pipe([V(-0.85, 0.95, 0), V(-0.85, 1.1, 0)], 0xb87333, 0.012); Lb('expansion tank', V(-0.85, 0.6, 0.2), 'lo');
  add(P.box(0.08, 0.08, 0.08, std(0xc9a227, { metalness: 0.8 }), 0.004), -0.6, 1.0, 0); Lb('fill valve, backflow preventer', V(-0.6, 0.85, 0.2));
  const circ = add(P.cyl(0.07, 0.14, std(0x16338c), 24), -0.35, 1.15, 0); circ.rotation.z = Math.PI / 2; Lb('circulator', V(-0.35, 1.38, 0), 'lo');
  for (let i = 0; i < 2; i++) { const x = 0.05 + i * 0.45; add(P.box(0.1, 0.1, 0.1, std(0xf4f5f6), 0.01), x, 1.25, 0); pipe([V(x, 1.15, 0), V(x, 0.45, 0.15)], 0xb87333, 0.014); add(P.box(0.35, 0.12, 0.08, std(0xf4f5f6), 0.004), x, 0.4, 0.2); pipe([V(x + 0.15, 0.34, 0.2), V(x + 0.15, 0.05, 0.3)], 0x16338c, 0.014); Lb('ZV' + (i + 1) + ' to baseboard', V(x, 1.4, 0)); }
  add(P.box(0.12, 0.12, 0.12, std(0xffbc00), 0.01), 1.0, 1.15, 0); pipe([V(1.0, 1.1, 0), V(1.0, 0.35, 0)], 0xffbc00, 0.014);
  add(P.box(0.35, 0.08, 0.12, galv, 0.004), 1.0, 0.3, 0); for (let k = 0; k < 4; k++) pipe([V(0.88 + k * 0.08, 0.26, 0), V(0.88 + k * 0.08, 0.06, 0.6)], 0xd2181f, 0.007);
  Lb('mixing valve to radiant floor', V(1.0, 1.35, 0));
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.02, 10, 8), glow(0xffbc00), 24); scene.add(dots);
  const o = new THREE.Object3D(); let t = 0;
  const place = () => { for (let i = 0; i < 24; i++) { const u = (i / 24 + t * 0.1) % 1; o.position.set(-1.2 + u * 2.5, 1.15, 0.03); o.updateMatrix(); dots.setMatrixAt(i, o.matrix); } dots.instanceMatrix.needsUpdate = true; };
  const show = () => place();
  const SC = {
    camera: { pos: [0.1, 1.5, 2.5], target: [0, 0.7, 0.1], fov: 46 },
    floorY: 0, minDistance: 0.5, modes: [],
    setMode() {}, settle() {}, update(dt) { t += dt; place(); }, info: {},
  };
  show();
  return SC;
}
