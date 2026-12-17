// Gas piping pressure tests, Level 4 K3. A small piping system with capped outlets, a test gauge on its own shut-off and an
// air pump for the stage 1 test, and the same system with appliances connected and gas trapped at the meter for stage 2.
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
  const panel = (sc, t1, t2, bad) => sc.draw((g, W, H) => { g.fillStyle = bad ? '#3a0b0b' : '#0b1a10'; g.fillRect(0, 0, W, H); g.fillStyle = bad ? '#ff6b6b' : '#7dff9a'; fitText(g, W, t1, 0.36, H, true, H * 0.42, W / 2, 'center'); fitText(g, W, t2, 0.25, H, false, H * 0.8, W / 2, 'center'); });
  const pm = std(0x2a2c30, { metalness: 0.6 });
  const main = add(P.box(1.6, 0.03, 0.03, pm, 0.004), 0, 0.35, 0);
  add(P.box(0.03, 0.3, 0.03, pm, 0.004), 0.2, 0.2, 0); add(P.box(0.03, 0.3, 0.03, pm, 0.004), 0.75, 0.2, 0);
  const caps = [[0.81, 0.35], [0.2, 0.05], [0.75, 0.05]].map(([x, y]) => add(P.box(0.05, 0.05, 0.05, std(0xd2181f), 0.005), x, y, 0));
  const g1 = add(P.cyl(0.08, 0.03, std(0xffffff), 32), -0.55, 0.55, 0.0); g1.rotation.x = Math.PI / 2; const gs = screen(0.12, 0.07); add(gs, -0.55, 0.55, 0.017);
  add(P.box(0.02, 0.12, 0.02, pm, 0.003), -0.55, 0.42, 0); Lb('test gauge on its own shut-off', V(-0.55, 0.72, 0), 'lo');
  const pump = add(P.box(0.18, 0.12, 0.12, std(0x16338c), 0.01), -0.95, 0.1, 0.25); const lP = Lb('', V(-0.95, 0.25, 0.35), 'lo');
  const hose = wire([V(-0.88, 0.15, 0.2), V(-0.8, 0.3, 0.05), V(-0.78, 0.35, 0.0)], 0x1a1a1a, 0.006);
  const meter = add(P.box(0.2, 0.28, 0.16, std(0x8a9096, { metalness: 0.5 }), 0.02), -0.95, 0.3, -0.2); const lMe = Lb('', V(-0.95, 0.55, -0.25), 'lo');
  const apps = [[0.2, 0x286864], [0.75, 0xd2181f]].map(([x, c]) => add(P.box(0.3, 0.35, 0.25, std(c, { metalness: 0.3 }), 0.02), x, 0.2, -0.35));
  const lM = Lb('', V(0, 1.05, -0.2), 'lo'); const sc = screen(0.42, 0.18); add(sc, 0.45, 0.75, -0.5);
  let mode = 'stage1';
  const show = () => { const a = mode === 'stage1'; caps.forEach(c => c.visible = a); pump.visible = a; lP.setText(a ? 'air pump' : ''); lMe.setText(a ? '' : 'meter, valve closed after filling'); hose.visible = a; meter.visible = !a; apps.forEach(p => p.visible = !a);
    gs.draw((g, W, H) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.fillStyle = '#1a1a1a'; fitText(g, W, a ? '15 psi' : '7 in.w.c.', 0.5, H, true, H * 0.7, W / 2, 'center'); });
    panel(sc, a ? 'stage 1: 15 psi held' : 'stage 2: gas trapped', a ? 'time from the B149.1 table' : 'hold at least 10 min, then bubble test', false);
    lM.setText(a ? 'stage 1: ends capped, line regulator removed, pressurized with air or nitrogen, never oxygen. Example 2 psi system 50 m long: 15 psi for 15 min' : 'stage 2: appliances connected, meter valve opened slowly while watching the test dial, then closed to trap gas for at least 10 minutes'); };
  const SC = { camera: { pos: [0.1, 1.2, 2.1], target: [0.0, 0.35, -0.1], fov: 46 }, floorY: 0, minDistance: 0.5,
    modes: [{ id: 'stage1', label: 'Stage 1 test' }, { id: 'stage2', label: 'Stage 2 test' }],
    setMode(id) { mode = id; show(); }, settle() {}, update() {}, info: {} };
  show();
  return SC;
}
