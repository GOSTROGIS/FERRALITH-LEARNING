// A hydronic boiler loop, Level 4 L2, worked examples 1 and 2. Boiler, pump with suction and discharge gauges, expansion
// tank, relief valve, fill valve and air eliminator. Modes show normal operation and a waterlogged expansion tank where the
// pressure climbs as the water heats and the relief valve lifts.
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
  add(P.box(0.45, 0.7, 0.4, std(0xd2181f, { metalness: 0.3 }), 0.02), -1.0, 0.38, 0); Lb('boiler 200 MBH', V(-1.0, 0.82, 0.2), 'lo');
  const pS = std(0xd2181f, { metalness: 0.5 }), pR = std(0x16338c, { metalness: 0.5 });
  const sup = add(P.cyl(0.025, 1.7, pS, 16), 0.05, 0.7, 0); sup.rotation.z = Math.PI / 2;
  const ret = add(P.cyl(0.025, 1.7, pR, 16), 0.05, 0.2, 0.25); ret.rotation.z = Math.PI / 2;
  add(P.box(0.25, 0.6, 0.3, std(0xe8eaed), 0.02), 0.95, 0.4, 0.1); Lb('load', V(0.95, 0.8, 0.1), 'lo');
  const pump = add(P.cyl(0.08, 0.14, std(0xffbc00, { metalness: 0.4 }), 24), -0.3, 0.7, 0); pump.rotation.z = Math.PI / 2;
  const g1 = screen(0.1, 0.06), g2 = screen(0.1, 0.06); add(g1, -0.45, 0.86, 0.02); add(g2, -0.15, 0.86, 0.02);
  Lb('suction / discharge gauges', V(-0.3, 1.0, 0.05), 'lo');
  const tank = add(P.cyl(0.11, 0.3, std(0xb8bdc2, { metalness: 0.4 }), 24), -0.55, 0.08 + 0.15, 0.45); Lb('expansion tank', V(-0.55, 0.48, 0.55), 'lo');
  wire([V(-0.55, 0.38, 0.45), V(-0.55, 0.2, 0.3), V(-0.55, 0.2, 0.25)], 0x16338c, 0.008);
  const rv = add(P.box(0.05, 0.08, 0.05, std(0xd2181f), 0.005), -0.8, 0.82, 0); Lb('relief valve', V(-0.8, 1.0, 0.0), 'lo');
  add(P.box(0.08, 0.06, 0.06, std(0x16338c), 0.006), 0.3, 0.12, 0.4); Lb('fill valve + backflow', V(0.35, 0.28, 0.5), 'lo');
  add(P.box(0.05, 0.08, 0.05, std(0xffffff), 0.005), 0.3, 0.78, 0); Lb('air eliminator', V(0.3, 0.92, 0), 'lo');
  const spray = P.airStream({ from: V(-0.8, 0.86, 0), to: V(-0.8, 1.15, 0.15), spread: [0.02, 0.02], n: 25, color: 0x99c8ee, size: 0.012, speed: 0.6 }); scene.add(spray);
  const flow = P.airStream({ from: V(-0.75, 0.7, 0), to: V(0.8, 0.7, 0), spread: [0.01, 0.01], n: 40, color: 0xff8a6b, size: 0.01, speed: 0.6 }); scene.add(flow);
  const sc = screen(0.45, 0.2); add(sc, 0.3, 1.1, -0.3); const lM = Lb('', V(0, 1.4, -0.3), 'lo');
  let mode = 'normal';
  const gauge = (s, t) => s.draw((g, W, H) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.fillStyle = '#1a1a1a'; fitText(g, W, t, 0.55, H, true, H * 0.72, W / 2, 'center'); });
  const show = () => { const n = mode === 'normal'; spray.visible = !n;
    gauge(g1, n ? '12 psi' : '27 psi'); gauge(g2, n ? '20 psi' : '35 psi');
    panel(sc, n ? 'Δt 20 F, 20 gpm' : 'pressure climbing hot', n ? 'head 8 x 2.31 = 18.5 ft' : 'relief valve lifting', !n);
    lM.setText(n ? 'normal (example): 20 gpm at a 20 F Δt carries 200 000 Btu/h. 8 psi across the pump is 18.5 ft of head on the curve' : 'waterlogged tank (example): no air cushion, so the pressure climbs as the water heats and the relief valve lifts. Check the pre-charge with the tank isolated and drained'); };
  const SC = { camera: { pos: [0.1, 1.3, 2.3], target: [-0.05, 0.55, 0.1], fov: 46 }, floorY: 0, minDistance: 0.5,
    modes: [{ id: 'normal', label: 'Normal' }, { id: 'logged', label: 'Waterlogged tank' }],
    setMode(id) { mode = id; show(); }, settle() { for (let i = 0; i < 40; i++) { spray.userData.update(0.05); flow.userData.update(0.05); } }, update(dt) { spray.userData.update(dt); flow.userData.update(dt); }, info: {} };
  show();
  return SC;
}
