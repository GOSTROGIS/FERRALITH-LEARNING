// Burner orifices, Level 3 J1, worked example 1. Two spuds side by side, cut away: a #50 drill for natural gas at
// 3.5 in. w.c. and a much smaller hole for propane at 10 in. w.c., each giving the same 3.63 kW. Modes swap which
// orifice is firing.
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
  const mkFlame = (r, h, c) => { const g = new THREE.Group(); const mm = (col, op) => new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide }); const o = new THREE.Mesh(new THREE.ConeGeometry(r, h, 20, 1, true), mm(0x4f8cff, 0.55)); o.position.y = h / 2; g.add(o); const i = new THREE.Mesh(new THREE.ConeGeometry(r * 0.55, h * 0.45, 16, 1, true), mm(0x1530c8, 0.9)); i.position.y = h * 0.225; g.add(i); const t = new THREE.Mesh(new THREE.ConeGeometry(r * 0.7, h * 0.35, 16, 1, true), mm(0xffa000, 0.85)); t.position.y = h * 0.8; g.add(t); g.userData = { o, i, t }; return g; };
  const spud = (x, hole, c) => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.22, 6), std(0xb87333, { metalness: 0.8, roughness: 0.3 })); b.rotation.z = Math.PI / 2; g.add(b); const h = new THREE.Mesh(new THREE.CylinderGeometry(hole, hole, 0.24, 24), new THREE.MeshBasicMaterial({ color: 0x111111 })); h.rotation.z = Math.PI / 2; g.add(h); g.position.set(x, 0.4, 0); scene.add(g); return g; };
  const ng = spud(-0.2, 0.0178, 0xffbc00); ng.position.z = -0.35; const pr = spud(-0.2, 0.0109, 0x16338c); pr.position.z = 0.35;
  pipe([V(-0.8, 0.4, -0.35), V(-0.31, 0.4, -0.35)], 0xffbc00, 0.03); pipe([V(-0.8, 0.4, 0.35), V(-0.31, 0.4, 0.35)], 0x16338c, 0.03);
  const fN = mkFlame(0.05, 0.4, 0x9fc4ff); fN.rotation.z = -Math.PI / 2; fN.position.set(-0.05, 0.4, -0.35); scene.add(fN);
  const fP = mkFlame(0.05, 0.4, 0x9fc4ff); fP.rotation.z = -Math.PI / 2; fP.position.set(-0.05, 0.4, 0.35); scene.add(fP);
  [fN, fP].forEach(f => (f.userData.t.visible = false));
  Lb('#50 drill, 1.778 mm, natural gas at 3.5 in. w.c.', V(-0.5, 0.6, -0.35), 'hi');
  Lb('about 1.09 mm (near #57), propane at 10 in. w.c.', V(-0.5, 0.6, 0.35));
  const lM = Lb('', V(0.2, 1.0, 0), 'lo');
  let mode = 'ng', t = 0;
  const show = () => { fN.visible = mode === 'ng'; fP.visible = mode === 'propane'; lM.setText(mode === 'ng' ? 'natural gas: 0.348 m³/h × 37.5 MJ/m³ = 3.63 kW' : 'propane: 0.139 m³/h × 93.86 MJ/m³ = 3.63 kW from a much smaller hole'); };
  const SC = {
    camera: { pos: [0.4, 1.0, 1.6], target: [-0.2, 0.4, 0], fov: 46 },
    floorY: 0, minDistance: 0.4,
    modes: [{ id: 'ng', label: 'Natural gas' }, { id: 'propane', label: 'Propane' }],
    setMode(id) { mode = id; show(); },
    settle() {}, update(dt) { t += dt; [fN, fP].forEach(f => (f.scale.x = 1 + 0.05 * Math.sin(t * 20))); }, info: {},
  };
  show();
  return SC;
}
