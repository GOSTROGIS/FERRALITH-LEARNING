// Ignition and flame sensing on a gas burner, Level 3 M2, worked example 2. A row of inshot burners with a hot surface
// igniter, a spark electrode and a flame rod. Modes show the igniter glowing with its current reading, the spark across
// its gap, and the flame rod proving the flame with a microammeter in series.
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
  const man = add(P.cyl(0.025, 1.0, std(0x8a9096, { metalness: 0.6 }), 16), 0, 0.2, -0.2); man.rotation.z = Math.PI / 2;
  Lb('gas manifold', V(-0.5, 0.28, -0.25), 'lo');
  const flames = [];
  for (let i = 0; i < 4; i++) { const x = -0.3 + i * 0.2;
    const b = add(P.cyl(0.035, 0.22, std(0x6c7075, { metalness: 0.5 }), 20), x, 0.2, -0.05); b.rotation.x = Math.PI / 2;
    const f = flame(0.26, 0.05, 0x3a6cff); f.rotation.x = Math.PI / 2; add(f, x, 0.2, 0.2); flames.push(f);
    const f2 = flame(0.14, 0.03, 0xffbc00); f2.rotation.x = Math.PI / 2; add(f2, x, 0.2, 0.16); flames.push(f2); }
  const hsi = add(P.box(0.05, 0.12, 0.015, std(0x5a5a5a, { emissive: 0x000000 }), 0.002), -0.3, 0.28, 0.2);
  add(P.box(0.04, 0.04, 0.04, std(0xe8eaed), 0.004), -0.3, 0.37, 0.15);
  Lb('hot surface igniter', V(-0.45, 0.5, 0.2));
  add(P.box(0.03, 0.03, 0.08, std(0xe8eaed), 0.004), 0.1, 0.32, 0.12);
  wire([V(0.1, 0.32, 0.16), V(0.1, 0.27, 0.18)], 0x9a9a9a, 0.004);
  const spark = wire([V(0.1, 0.27, 0.18), V(0.105, 0.255, 0.18), V(0.095, 0.245, 0.18), V(0.1, 0.235, 0.18)], 0x99c8ee, 0.003);
  spark.material = new THREE.MeshBasicMaterial({ color: 0xbfe3ff });
  Lb('spark electrode, 1/8 in gap', V(0.1, 0.5, 0.2));
  add(P.box(0.03, 0.03, 0.08, std(0xe8eaed), 0.004), 0.3, 0.32, 0.12);
  wire([V(0.3, 0.32, 0.16), V(0.3, 0.24, 0.2), V(0.3, 0.22, 0.24)], 0x9a9a9a, 0.004);
  Lb('flame rod', V(0.42, 0.42, 0.24));
  add(P.box(0.22, 0.3, 0.05, std(0xffbc00), 0.02), 0.65, 0.35, 0.3);
  const ms = screen(0.18, 0.11); add(ms, 0.65, 0.41, 0.327);
  const mw = wire([V(0.6, 0.22, 0.33), V(0.45, 0.33, 0.2), V(0.3, 0.32, 0.12)], 0xd2181f, 0.005);
  const lM = Lb('', V(0.0, 0.85, 0), 'lo');
  let mode = 'hsi', t = 0;
  const show = () => {
    const lit = mode === 'flame'; flames.forEach(f => f.visible = lit); spark.visible = mode === 'spark';
    hsi.material.emissive.setHex(mode === 'hsi' ? 0xff7a10 : 0x000000); hsi.material.emissiveIntensity = mode === 'hsi' ? 2.5 : 1; hsi.material.color.setHex(mode === 'hsi' ? 0xffb060 : 0x5a5a5a);
    ms.draw((g, W, H) => { g.fillStyle = '#0b1a10'; g.fillRect(0, 0, W, H); g.fillStyle = mode === 'hsi' ? '#ff6b6b' : '#7dff9a';
      const v = mode === 'hsi' ? ['2.9 A AC', '116 V, spec 3.3 to 3.7'] : mode === 'spark' ? ['---', 'meter not used'] : ['4.5 µA DC', 'in series, example'];
      fitText(g, W, v[0], 0.4, H, true, H * 0.5, W / 2, 'center'); g.fillStyle = '#cccccc'; fitText(g, W, v[1], 0.18, H, false, H * 0.86, W / 2, 'center'); });
    lM.setText(mode === 'hsi' ? 'igniter glowing, 2.9 A at 116 V: 40 Ω hot, below the 3.3 A minimum, replace (worked example 2)' : mode === 'spark' ? 'spark jumps the gap to ground: check the gap, the ceramic and the lead' : 'flame rod in the flame, rectified signal well above the control minimum (example reading)');
  };
  const SC = {
    camera: { pos: [0.2, 0.75, 1.5], target: [0.1, 0.25, 0.05], fov: 46 },
    floorY: 0, minDistance: 0.4,
    modes: [{ id: 'hsi', label: 'Hot surface igniter' }, { id: 'spark', label: 'Spark' }, { id: 'flame', label: 'Flame rod' }],
    setMode(id) { mode = id; show(); },
    settle() {}, update(dt) { t += dt; if (mode === 'spark') spark.visible = Math.sin(t * 30) > -0.2; if (mode === 'flame') flames.forEach((f, i) => f.scale.set(1, 1 + 0.08 * Math.sin(t * 9 + i), 1)); }, info: {},
  };
  show();
  return SC;
}
