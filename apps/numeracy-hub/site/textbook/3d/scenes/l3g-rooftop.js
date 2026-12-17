// Placing a rooftop unit, Level 3 G2, worked example 2. A roof deck on joists, a curb shimmed level, the unit with
// its condenser fan, red seismic restraints to the structure, service clearance zones, a disconnect within sight,
// a gas connection, a condensate trap and a ladder. Modes: placement, and the load the curb carries.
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
  const cu = std(0xb87333, { metalness: 0.75, roughness: 0.35 }), galv = std(0xb8bdc2, { metalness: 0.6, roughness: 0.4 }), redM = std(0xb5141b), blueM = std(0x16338c);
  const pipe = (pts, c, r) => { const t = P.tube(pts, r || 0.02, std(c, { metalness: 0.6, roughness: 0.4 })); scene.add(t); return t; };
  add(P.box(3.0, 0.06, 1.6, std(0xcfc8c1, { roughness: 0.9 }), 0.004), 0, 0.5, 0);
  for (const x of [-1.2, -0.4, 0.4, 1.2]) add(P.box(0.08, 0.44, 1.6, std(0xb08a5a), 0.004), x, 0.25, 0);
  Lb('roof deck on joists', V(-1.25, 0.6, 0.75), 'lo');
  add(P.box(1.2, 0.18, 0.7, std(0xfff2c0), 0.004), 0, 0.62, 0);
  Lb('curb 1.6 × 0.9 m (drawn smaller), shimmed level', V(0, 0.6, 0.55), 'lo');
  const rtu = add(P.box(1.3, 0.6, 0.8, std(0xd8dadc), 0.02), 0, 1.01, 0);
  const fan = P.propFan({ r: 0.2 }); fan.rotation.x = -Math.PI / 2; fan.position.set(0.3, 1.32, 0); scene.add(fan);
  add(P.fanGuard(0.21), 0.3, 1.32, 0).rotation.x = -Math.PI / 2;
  Lb('rooftop unit, 450 kg operating', V(-0.3, 1.45, 0), 'hi');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) scene.add(P.tube([V(sx * 0.62, 0.76, sz * 0.38), V(sx * 0.8, 0.53, sz * 0.52)], 0.012, redM));
  Lb('seismic restraint to structure, as designed', V(0.85, 0.75, 0.6));
  const clr = [];
  for (const x of [-0.95, 0.95]) { const c = add(P.box(0.6, 0.6, 0.8, std(0x5aa9ff, { transparent: true, opacity: 0.14, depthWrite: false }), 0.002), x, 1.01, 0); clr.push(c); }
  const lC = Lb('', V(-0.95, 1.4, 0));
  add(P.box(0.06, 0.4, 0.06, galv, 0.004), 1.1, 0.73, 0.45); add(P.box(0.16, 0.2, 0.1, std(0x6c7075), 0.01), 1.1, 0.95, 0.45);
  Lb('disconnect within sight', V(1.15, 1.12, 0.5));
  pipe([V(-1.4, 0.56, 0.3), V(-0.75, 0.56, 0.3), V(-0.75, 0.9, 0.3), V(-0.65, 0.9, 0.3)], 0xffbc00, 0.014);
  Lb('gas connection by gas fitter', V(-1.25, 0.72, 0.3));
  pipe([V(0.65, 0.78, -0.3), V(0.78, 0.78, -0.3), V(0.78, 0.64, -0.3), V(0.86, 0.64, -0.3), V(0.86, 0.76, -0.3), V(1.0, 0.72, -0.3), V(1.3, 0.56, -0.3)], 0x16338c, 0.012);
  Lb('condensate trap', V(0.86, 0.88, -0.35), 'lo');
  for (const z of [-0.65, -0.45]) add(P.box(0.03, 1.1, 0.03, galv, 0.002), -1.45, 1.0, z);
  for (let y = 0.6; y < 1.5; y += 0.12) add(P.box(0.03, 0.02, 0.2, galv, 0.002), -1.45, y, -0.55);
  Lb('safe access', V(-1.45, 1.6, -0.55));
  const arrows = [];
  for (const x of [-0.5, 0, 0.5]) for (const z of [-0.3, 0.3]) { const a = add(new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.12, 16), glow(0xd2181f)), x, 0.78, z); a.rotation.x = Math.PI; arrows.push(a); }
  const lL = Lb('', V(0, 1.75, 0.2), 'lo');
  let mode = 'place', tt = 0;
  const show = () => {
    const p = mode === 'place';
    clr.forEach(c => (c.visible = p)); arrows.forEach(a => (a.visible = !p)); rtu.material.opacity = 1;
    lC.setText(p ? 'service clearance zones' : '');
    lL.setText(p ? 'curb in before roofing, level within the manufacturer limit' : '450 kg × 9.81 = 4415 N, 3.1 kPa on 1.44 m², 883 N per metre of curb');
  };
  const SC = {
    camera: { pos: [1.3, 1.9, 2.4], target: [0, 0.85, 0], fov: 46 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'place', label: 'Placement' }, { id: 'load', label: 'Load on curb' }],
    setMode(id) { mode = id; show(); },
    settle() {}, update(dt) { fan.rotation.y += dt * 8; tt += dt; arrows.forEach((a, i) => (a.position.y = 0.8 + 0.03 * Math.sin(tt * 4 + i))); }, info: {},
  };
  show();
  return SC;
}
