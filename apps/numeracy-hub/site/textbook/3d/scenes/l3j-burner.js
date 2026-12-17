// An atmospheric inspirating burner, Level 3 J1. Gas from the manifold leaves the orifice spud as a jet into the
// venturi mixing tube, drawing primary air through the air shutter, and burns at the ports with secondary air.
// Modes: neutral, carbonizing (too little primary air, yellow tips) and oxidizing (too much air, short sharp flames).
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
  pipe([V(-1.4, 0.3, 0), V(-0.95, 0.3, 0)], 0xffbc00, 0.025);
  Lb('manifold at 3.5 in. w.c.', V(-1.25, 0.45, 0), 'lo');
  add(P.cyl(0.02, 0.05, std(0xb87333, { metalness: 0.8 }), 16), -0.93, 0.3, 0).rotation.z = Math.PI / 2;
  Lb('orifice spud', V(-0.93, 0.2, 0.15), 'lo');
  const tubeMat = std(0x8a9096, { metalness: 0.5, transparent: true, opacity: 0.45, depthWrite: false });
  const pts = []; for (let i = 0; i <= 20; i++) { const x = i / 20; const r = x < 0.2 ? 0.06 - x * 0.15 : 0.03 + (x - 0.2) * 0.04; pts.push(new THREE.Vector2(r, x * 0.9)); }
  const vent = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), tubeMat); vent.rotation.z = -Math.PI / 2; vent.position.set(-0.85, 0.3, 0); scene.add(vent);
  const shutter = add(P.cyl(0.07, 0.02, std(0x6c7075, { metalness: 0.5 }), 24), -0.84, 0.3, 0); shutter.rotation.z = Math.PI / 2;
  Lb('air shutter', V(-0.84, 0.48, 0.1)); Lb('venturi throat: fast, low pressure', V(-0.55, 0.15, 0.2), 'lo');
  add(P.box(1.0, 0.06, 0.12, std(0x8a9096, { metalness: 0.5 }), 0.01), 0.55, 0.3, 0);
  Lb('burner head and ports', V(0.55, 0.2, 0.15), 'lo');
  const flames = []; for (let i = 0; i < 9; i++) { const fl = mkFlame(0.03, 0.2, 0x9fc4ff); fl.position.set(0.12 + i * 0.105, 0.33, 0); scene.add(fl); flames.push(fl); }
  const gas = P.airStream({ from: V(-0.92, 0.3, 0), to: V(0.05, 0.3, 0), spread: [0.02, 0.02], n: 30, color: 0xffbc00, size: 0.01, speed: 0.6 }); scene.add(gas);
  const air = P.airStream({ from: V(-0.95, 0.42, 0.1), to: V(-0.8, 0.31, 0), spread: [0.03, 0.03], n: 20, color: 0x5aa9ff, size: 0.01, speed: 0.4 }); scene.add(air);
  const lM = Lb('', V(0.2, 0.95, 0), 'lo');
  let mode = 'neutral', t = 0;
  const show = () => {
    const s = { neutral: [1, 0.5, false, 'neutral: sharp blue inner cone, right amount of primary air'], carbonizing: [1.6, 0.25, true, 'carbonizing: too little primary air, long lazy flames with yellow tips, CO and soot'], oxidizing: [0.6, 0.8, false, 'oxidizing: too much primary air, short sharp noisy flames that may lift'] }[mode];
    flames.forEach(f => { f.scale.set(1, s[0], 1); f.userData.t.visible = s[2]; });
    shutter.position.x = -0.84 - (s[1] - 0.5) * 0.06; air.visible = s[1] > 0.3;
    lM.setText(s[3]);
  };
  const SC = {
    camera: { pos: [0.0, 1.0, 1.9], target: [-0.1, 0.35, 0], fov: 46 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'neutral', label: 'Neutral' }, { id: 'carbonizing', label: 'Carbonizing' }, { id: 'oxidizing', label: 'Oxidizing' }],
    setMode(id) { mode = id; show(); },
    settle() { for (let i = 0; i < 40; i++) { gas.userData.update(0.05); air.userData.update(0.05); } }, update(dt) { t += dt; gas.userData.update(dt); air.userData.update(dt); flames.forEach((f, i) => (f.scale.x = 1 + 0.06 * Math.sin(t * 18 + i))); }, info: {},
  };
  show();
  return SC;
}
