// A gas valve train for an appliance of 120 kW or less, Level 3 J4. A-cock, drip leg, regulator, two safety
// shutoff valves, B-cock test firing valve and the burner. Modes: standby with gas held at the safety valves, and
// firing with gas flowing to the burner.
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
  const line = pipe([V(-1.4, 0.45, 0), V(1.1, 0.45, 0)], 0xffbc00, 0.03);
  pipe([V(-0.9, 0.45, 0), V(-0.9, 0.2, 0)], 0xffbc00, 0.03); add(P.cyl(0.035, 0.05, galv, 16), -0.9, 0.18, 0);
  const comps = [[-1.15, 'A-cock', 0x1a1a1a], [-0.9, 'drip leg', 0xffbc00], [-0.55, 'regulator', 0x6c7075], [-0.15, 'safety 1', 0xd2181f], [0.2, 'safety 2', 0xd2181f], [0.55, 'B-cock', 0x1a1a1a]];
  const vals = [];
  comps.forEach(([x, n, c], i) => { if (n !== 'drip leg') { const v = add(P.box(0.14, 0.14, 0.12, std(c, { metalness: 0.4 }), 0.01), x, 0.45, 0); vals.push(v); } Lb(n, V(x, 0.66 + (i % 2) * 0.08, 0)); });
  const reg = add(P.cyl(0.09, 0.04, std(0x6c7075), 24), -0.55, 0.57, 0);
  add(P.box(0.4, 0.3, 0.3, std(0x2a2c30, { transparent: true, opacity: 0.3, depthWrite: false }), 0.01), 1.1, 0.45, 0);
  const fl = mkFlame(0.06, 0.3, 0x9fc4ff); fl.rotation.z = -Math.PI / 2; fl.position.set(0.95, 0.45, 0); fl.userData.t.visible = false; scene.add(fl);
  const flowA = P.airStream({ from: V(-1.4, 0.45, 0), to: V(-0.25, 0.45, 0), spread: [0.01, 0.01], n: 30, color: 0xffbc00, size: 0.012, speed: 0.4 }); scene.add(flowA);
  const flowB = P.airStream({ from: V(-0.25, 0.45, 0), to: V(0.95, 0.45, 0), spread: [0.01, 0.01], n: 30, color: 0xffbc00, size: 0.012, speed: 0.4 }); scene.add(flowB);
  const lM = Lb('', V(0, 1.1, 0), 'lo');
  let mode = 'fire', t = 0;
  const show = () => { const f = mode === 'fire'; flowB.visible = f; fl.visible = f; vals[2].material.emissive.setHex(f ? 0x330000 : 0); vals[3].material.emissive.setHex(f ? 0x330000 : 0); lM.setText(f ? 'firing: safety valves open, regulator holds manifold pressure, gas to the burner' : 'standby: gas held at the first safety valve'); };
  const SC = {
    camera: { pos: [0.0, 1.2, 2.2], target: [-0.1, 0.45, 0], fov: 46 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'standby', label: 'Standby' }, { id: 'fire', label: 'Firing' }],
    setMode(id) { mode = id; show(); },
    settle() { for (let i = 0; i < 40; i++) { flowA.userData.update(0.05); flowB.userData.update(0.05); } }, update(dt) { t += dt; flowA.userData.update(mode === 'fire' ? dt : 0); flowB.userData.update(dt); fl.scale.x = 1 + 0.05 * Math.sin(t * 20); }, info: {},
  };
  show();
  return SC;
}
