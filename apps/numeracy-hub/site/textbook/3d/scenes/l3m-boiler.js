// A hydronic boiler and its ancillary equipment, Level 3 M3, worked examples 3 and 4. Supply and return mains with a
// circulator, zone valve and load, a relief valve and a diaphragm expansion tank. Modes show the loop running with its
// heat output, and the tank precharge check at the air valve with the tank isolated and drained.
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
  const pipe = (pts, c, r) => { const t = P.tube(pts, r || 0.02, std(c, { metalness: 0.6, roughness: 0.4 })); scene.add(t); return t; };
  const flame = (h, r, c) => new THREE.Mesh(new THREE.ConeGeometry(r, h, 20, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.75, blending: THREE.NormalBlending, depthWrite: false, side: THREE.DoubleSide }));
  const boil = add(P.box(0.45, 0.7, 0.4, std(0xd2181f, { metalness: 0.3, roughness: 0.5 }), 0.02), -0.7, 0.39, -0.1);
  const lB = Lb('boiler, 30 kW input', V(-0.7, 0.85, 0));
  add(P.box(0.2, 0.12, 0.01, std(0x1a1a1a), 0.004), -0.7, 0.2, 0.105);
  const fl = screen(0.18, 0.1); add(fl, -0.7, 0.2, 0.112);
  fl.draw((g, W, H) => { g.fillStyle = '#120a06'; g.fillRect(0, 0, W, H); for (let i = 0; i < 5; i++) { const x = W * (0.12 + i * 0.19); g.fillStyle = '#3a6cff'; g.beginPath(); g.moveTo(x - W * 0.06, H); g.quadraticCurveTo(x, H * 0.1, x + W * 0.06, H); g.fill(); g.fillStyle = '#ffbc00'; g.beginPath(); g.moveTo(x - W * 0.025, H); g.quadraticCurveTo(x, H * 0.55, x + W * 0.025, H); g.fill(); } });
  Lb('sight glass', V(-0.88, 0.14, 0.12), 'lo');
  pipe([V(-0.7, 0.74, -0.1), V(-0.7, 1.1, -0.1)], 0x8a9096, 0.05);
  Lb('vent', V(-0.62, 1.12, -0.1), 'lo');
  const sup = pipe([V(-0.47, 0.6, 0), V(0.6, 0.6, 0), V(0.6, 0.45, 0)], 0xd2181f, 0.022);
  const ret = pipe([V(0.6, 0.25, 0), V(0.6, 0.15, 0), V(-0.47, 0.15, 0)], 0x16338c, 0.022);
  const pump = add(P.cyl(0.06, 0.1, std(0x16338c, { metalness: 0.4 }), 20), -0.2, 0.6, 0); pump.rotation.x = Math.PI / 2;
  Lb('circulator 0.6 L/s', V(-0.2, 0.74, 0));
  add(P.box(0.06, 0.08, 0.06, std(0xffbc00), 0.006), 0.15, 0.66, 0); Lb('zone valve', V(0.15, 0.78, 0), 'lo');
  add(P.box(0.08, 0.32, 0.3, std(0xe8eaed, { metalness: 0.3 }), 0.01), 0.6, 0.35, 0); Lb('load', V(0.75, 0.35, 0));
  pipe([V(-0.55, 0.74, 0.12), V(-0.55, 0.82, 0.12)], 0xb87333, 0.012); add(P.cyl(0.025, 0.05, std(0xd2181f), 16), -0.55, 0.85, 0.12);
  Lb('relief valve', V(-0.42, 0.95, 0.15), 'lo');
  pipe([V(0.1, 0.15, 0), V(0.1, 0.15, 0.3), V(0.1, 0.25, 0.3)], 0x8a9096, 0.012);
  const tank = add(P.cyl(0.11, 0.32, std(0xb8bdc2, { metalness: 0.5 }), 28), 0.1, 0.42, 0.3);
  const water = add(P.cyl(0.105, 0.13, std(0x5aa9ff, { transparent: true, opacity: 0.6 }), 28), 0.1, 0.33, 0.3);
  Lb('expansion tank', V(0.28, 0.5, 0.35));
  const gauge = add(P.box(0.16, 0.1, 0.03, std(0x1a1a1a), 0.01), 0.1, 0.66, 0.42);
  const gs = screen(0.14, 0.08); add(gs, 0.1, 0.66, 0.437);
  const hose = wire([V(0.1, 0.61, 0.42), V(0.1, 0.6, 0.35), V(0.1, 0.58, 0.3)], 0x1a1a1a, 0.005);
  const lS = Lb('', V(-0.1, 0.45, 0.1), 'lo'), lR = Lb('', V(-0.1, 0.05, 0.1), 'lo');
  const flow = P.airStream({ from: V(-0.4, 0.6, 0), to: V(0.55, 0.6, 0), spread: [0.005, 0.005], n: 30, color: 0xffd766, size: 0.012, speed: 0.6 }); scene.add(flow);
  const lM = Lb('', V(0.0, 1.15, 0), 'lo');
  let mode = 'run';
  const show = () => {
    const r = mode === 'run'; flow.visible = fl.visible = r; water.visible = r; gs.visible = gauge.visible = hose.visible = !r;
    lS.setText(r ? 'supply 71 °C' : ''); lR.setText(r ? 'return 60 °C' : '');
    gs.draw((g, W, H) => { g.fillStyle = '#0b1a10'; g.fillRect(0, 0, W, H); g.fillStyle = '#7dff9a'; fitText(g, W, '106 kPa', 0.5, H, true, H * 0.65, W / 2, 'center'); });
    lM.setText(r ? 'flow 0.6 L/s × 4.19 × 11 K = 27.7 kW delivered, 92 % of the 30 kW input (worked example 4)' : 'tank isolated, water side drained: air valve reads 8 × 9.81 + 28 = 106 kPa, matches the fill pressure (worked example 3)');
  };
  const SC = {
    camera: { pos: [0.0, 1.0, 2.0], target: [-0.05, 0.45, 0.05], fov: 46 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'run', label: 'Running' }, { id: 'tank', label: 'Tank precharge' }],
    setMode(id) { mode = id; show(); },
    settle() { for (let i = 0; i < 40; i++) flow.userData.update(0.05); }, update(dt) { flow.userData.update(dt); }, info: {},
  };
  show();
  return SC;
}
