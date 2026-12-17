// A 2 psig gas system, Level 4 J3 and J4, worked example 1. Meter at 2 psig, a small steel run to a line regulator with a
// vent limiter threaded straight into its vent, and a low pressure manifold to four appliances. Modes show normal running
// and a diaphragm failure where the vent limiter holds the escape to the standard limit.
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
  add(P.box(0.22, 0.3, 0.18, std(0x8a9096, { metalness: 0.5 }), 0.02), -1.2, 0.3, 0.2); Lb('meter 2 psig', V(-1.2, 0.55, 0.2), 'lo');
  wire([V(-1.08, 0.35, 0.2), V(-0.6, 0.35, 0.2), V(-0.35, 0.35, 0.2)], 0xd2181f, 0.008); Lb('1/2 in, 50 ft, 2 psig', V(-0.7, 0.45, 0.25), 'lo');
  const reg = add(P.cyl(0.1, 0.06, std(0xffbc00, { metalness: 0.4 }), 24), -0.25, 0.42, 0.2);
  add(P.box(0.14, 0.08, 0.08, std(0xffbc00, { metalness: 0.4 }), 0.01), -0.25, 0.35, 0.2); Lb('line regulator 8 in. w.c.', V(-0.25, 0.62, 0.2));
  const vl = add(P.cyl(0.015, 0.03, std(0xb8bdc2, { metalness: 0.8 }), 12), -0.25, 0.47, 0.2); Lb('vent limiter (horizontal, upright)', V(-0.05, 0.52, 0.45), 'lo');
  wire([V(-0.15, 0.35, 0.2), V(0.1, 0.35, 0.2), V(0.15, 0.35, 0.2)], 0x16338c, 0.016);
  add(P.box(0.03, 0.03, 1.1, std(0x16338c, { metalness: 0.4 }), 0.004), 0.15, 0.35, -0.1);
  const names = [['furnace 100', 0.45], ['boiler 150', 0.15], ['range 65', -0.15], ['water heater 40', -0.45]];
  names.forEach(([n, z], i) => { wire([V(0.15, 0.35, z), V(0.5, 0.35, z), V(0.65, 0.35, z)], 0x16338c, 0.008);
    add(P.box(0.3, 0.5 - i * 0.05, 0.22, std(0xe8eaed), 0.02), 0.85, 0.27, z); Lb(n + ' ft3/h', V(0.85, 0.62, z), 'lo'); });
  const flow = P.airStream({ from: V(-1.05, 0.35, 0.2), to: V(-0.35, 0.35, 0.2), spread: [0.01, 0.01], n: 30, color: 0xff8a6b, size: 0.01, speed: 0.8 }); scene.add(flow);
  const leak = P.airStream({ from: V(-0.25, 0.49, 0.2), to: V(-0.25, 0.62, 0.2), spread: [0.01, 0.01], n: 8, color: 0x9a7bd8, size: 0.012, speed: 0.1 }); scene.add(leak);
  const sc = screen(0.42, 0.18); add(sc, -0.7, 0.85, -0.2);
  const lM = Lb('', V(0, 1.15, -0.2), 'lo');
  let mode = 'run';
  const show = () => { const r = mode === 'run'; leak.visible = !r;
    sc.draw((g, W, H) => { g.fillStyle = r ? '#0b1a10' : '#3a0b0b'; g.fillRect(0, 0, W, H); g.fillStyle = r ? '#7dff9a' : '#ffbc00';
      fitText(g, W, r ? 'in 2 psig  out 8 in. w.c.' : 'diaphragm failed', 0.36, H, true, H * 0.42, W / 2, 'center'); fitText(g, W, r ? 'load 355 ft3/h' : 'escape limited to 2.5 ft3/h NG', 0.26, H, false, H * 0.8, W / 2, 'center'); });
    lM.setText(r ? 'running: 2 psig carries 355 ft3/h in 1/2 in pipe. The line regulator drops it to 8 in. w.c. for the appliance regulators' : 'diaphragm failure: the vent limiter ball check limits the escape (Maxitrol: 2.5 ft3/h natural gas, 1.0 propane). Replace the regulator'); };
  const SC = { camera: { pos: [0.0, 1.3, 2.3], target: [-0.1, 0.4, 0.0], fov: 46 }, floorY: 0, minDistance: 0.5,
    modes: [{ id: 'run', label: 'Running' }, { id: 'fail', label: 'Diaphragm failure' }],
    setMode(id) { mode = id; show(); }, settle() { for (let i = 0; i < 40; i++) { flow.userData.update(0.05); leak.userData.update(0.05); } }, update(dt) { flow.userData.update(dt); leak.userData.update(dt); }, info: {} };
  show();
  return SC;
}
