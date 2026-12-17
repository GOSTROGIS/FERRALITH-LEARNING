// An ammonia liquid recirculation plant, Level 4 F2. Screw compressor with oil separator, evaporative condenser, receiver,
// pump recirculator vessel with refrigerant pump and oil pot, and an evaporator fed at 3 to 1. Modes show normal running and
// an oil drain at the oil pot under procedure.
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
  add(P.box(3.0, 0.04, 1.6, std(0x55585e, { roughness: 0.9 }), 0.006), 0, 0.02, 0);
  const comp = add(P.box(0.45, 0.25, 0.25, std(0x286864, { metalness: 0.4 }), 0.02), -0.9, 0.17, 0.3); Lb('compressor', V(-0.9, 0.4, 0.3), 'lo');
  const os = add(P.cyl(0.08, 0.35, std(0x8a9096, { metalness: 0.5 }), 20), -0.55, 0.22, 0.3); Lb('oil separator', V(-0.5, 0.48, 0.45), 'lo');
  add(P.box(0.45, 0.35, 0.25, std(0xb8bdc2, { metalness: 0.4 }), 0.02), 0.0, 0.85, -0.45); Lb('condenser', V(0.0, 1.12, -0.45), 'lo');
  const rec = add(P.cyl(0.1, 0.6, std(0x8a9096, { metalness: 0.5 }), 24), 0.8, 0.2, -0.45); rec.rotation.z = Math.PI / 2; Lb('receiver', V(0.8, 0.38, -0.45), 'lo');
  const pr = add(P.cyl(0.15, 0.7, std(0xffbc00, { metalness: 0.4 }), 28), 0.3, 0.5, 0.25); pr.rotation.z = Math.PI / 2; Lb('pump recirculator', V(0.3, 0.75, 0.25));
  add(P.cyl(0.06, 0.12, std(0x2a2c30, { metalness: 0.5 }), 16), 0.3, 0.1, 0.25); Lb('pump', V(0.15, 0.12, 0.4), 'lo');
  const pot = add(P.cyl(0.05, 0.16, std(0xb8bdc2, { metalness: 0.5 }), 16), 0.65, 0.12, 0.3); Lb('oil pot', V(0.8, 0.2, 0.45), 'lo');
  const frost = add(P.cyl(0.056, 0.1, std(0xffffff, { roughness: 1 }), 16), 0.65, 0.16, 0.3);
  const oil = add(P.cyl(0.054, 0.04, std(0x8a5a3c), 16), 0.65, 0.07, 0.3);
  add(P.box(0.5, 0.35, 0.12, std(0x99c8ee, { metalness: 0.3 }), 0.01), -0.9, 0.7, -0.3); Lb('evaporator 3 to 1', V(-0.9, 1.0, -0.3), 'lo');
  wire([V(-0.55, 0.4, 0.3), V(-0.3, 0.8, -0.2), V(-0.2, 0.85, -0.45)], 0xd2181f, 0.012); wire([V(0.2, 0.8, -0.45), V(0.5, 0.4, -0.45), V(0.6, 0.2, -0.45)], 0xd2181f, 0.012);
  wire([V(0.3, 0.1, 0.2), V(-0.4, 0.2, 0.0), V(-0.9, 0.55, -0.3)], 0x16338c, 0.012); wire([V(-0.65, 0.7, -0.3), V(-0.2, 0.6, 0.1), V(0.0, 0.5, 0.25)], 0xffbc00, 0.012);
  const valve = add(P.box(0.04, 0.04, 0.04, std(0xd2181f), 0.004), 0.65, 0.02, 0.4); Lb('self-closing valve', V(0.65, 0.02, 0.6), 'lo');
  const drip = P.airStream({ from: V(0.65, 0.04, 0.3), to: V(0.65, 0.0, 0.55), spread: [0.01, 0.01], n: 20, color: 0x8a5a3c, size: 0.012, speed: 0.2 }); scene.add(drip);
  const flow = P.airStream({ from: V(0.2, 0.12, 0.2), to: V(-0.85, 0.55, -0.3), spread: [0.04, 0.04], n: 40, color: 0x99c8ee, size: 0.012, speed: 0.6 }); scene.add(flow);
  const lM = Lb('', V(0, 1.4, -0.2), 'lo');
  let mode = 'run';
  const show = () => { const r = mode === 'run'; drip.visible = !r; flow.visible = r; frost.visible = r; oil.scale.y = r ? 1 : 2.5;
    lM.setText(r ? 'running: the pump feeds the evaporator 3 to 1, the wet return separates in the recirculator, dry vapour goes to the compressor. Oil settles in the pot' : 'oil drain: oil is heavier than ammonia and not miscible. No frost on the pot shows oil. Drain by written procedure through a shut-off valve in series with a self-closing valve, with PPE'); };
  const SC = { camera: { pos: [0.3, 1.3, 2.3], target: [0.0, 0.4, 0.0], fov: 46 }, floorY: 0, minDistance: 0.5,
    modes: [{ id: 'run', label: 'Running' }, { id: 'drain', label: 'Oil drain' }],
    setMode(id) { mode = id; show(); }, settle() { for (let i = 0; i < 40; i++) { drip.userData.update(0.05); flow.userData.update(0.05); } }, update(dt) { drip.userData.update(dt); flow.userData.update(dt); }, info: {} };
  show();
  return SC;
}
