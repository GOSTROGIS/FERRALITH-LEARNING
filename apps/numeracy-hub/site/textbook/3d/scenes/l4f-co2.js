// A CO2 booster rack, Level 4 F2, worked example 4. Gas cooler on the roof side, high pressure valve, flash tank with the
// flash gas bypass valve, medium temperature compressors and case. Modes show subcritical operation on a cold day and
// transcritical operation on a hot day at 9000 kPa absolute.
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
  const gc = add(P.box(0.6, 0.08, 0.4, std(0xb8bdc2, { metalness: 0.5, emissive: 0x000000 }), 0.01), 0.0, 1.1, -0.4); Lb('gas cooler / condenser', V(0.0, 1.25, -0.4), 'lo');
  const fans = [-0.15, 0.15].map(x => { const f = add(P.cyl(0.12, 0.02, std(0x2a2c30), 6), x, 1.16, -0.4); return f; });
  const hpv = add(P.box(0.08, 0.08, 0.08, std(0xd2181f), 0.008), 0.6, 0.75, -0.2); Lb('high pressure valve', V(0.75, 0.88, -0.2), 'lo');
  const ft = add(P.cyl(0.12, 0.5, std(0x8a9096, { metalness: 0.5 }), 24), 0.6, 0.35, 0.1); Lb('flash tank', V(0.8, 0.62, 0.1), 'lo');
  add(P.box(0.06, 0.06, 0.06, std(0xffbc00), 0.006), 0.35, 0.62, 0.1); Lb('flash gas bypass', V(0.3, 0.74, 0.1), 'lo');
  for (let i = 0; i < 3; i++) add(P.cyl(0.09, 0.25, std(0x16338c, { metalness: 0.4 }), 20), -0.6 + i * 0.22, 0.16, 0.25);
  Lb('MT compressors', V(-0.4, 0.36, 0.35), 'lo');
  add(P.box(0.5, 0.35, 0.3, std(0xe8eaed), 0.02), -0.8, 0.25, -0.45); Lb('case -5 C', V(-0.8, 0.5, -0.45), 'lo');
  wire([V(-0.4, 0.3, 0.25), V(-0.2, 0.9, -0.2), V(-0.25, 1.06, -0.4)], 0xd2181f, 0.012); wire([V(0.25, 1.06, -0.4), V(0.55, 0.9, -0.2), V(0.6, 0.79, -0.2)], 0xd2181f, 0.012);
  wire([V(0.6, 0.71, -0.2), V(0.6, 0.6, 0.0), V(0.6, 0.6, 0.1)], 0xffbc00, 0.01); wire([V(0.5, 0.15, 0.1), V(-0.2, 0.1, -0.3), V(-0.55, 0.2, -0.45)], 0x16338c, 0.01);
  const sc = screen(0.55, 0.22); add(sc, -0.85, 0.85, -0.25);
  const heat = P.airStream({ from: V(0, 1.15, -0.4), to: V(0, 1.6, -0.4), spread: [0.25, 0.15], n: 50, color: 0xff8a6b, size: 0.014, speed: 0.5 }); scene.add(heat);
  const lM = Lb('', V(-0.3, 1.45, 0.1), 'lo');
  let mode = 'trans';
  const show = () => { const tr = mode === 'trans'; gc.material.emissive.setHex(tr ? 0x401008 : 0x000000); heat.userData.speed = tr ? 0.8 : 0.3;
    sc.draw((g, W, H) => { g.fillStyle = tr ? '#3a0b0b' : '#0b1a10'; g.fillRect(0, 0, W, H); g.fillStyle = tr ? '#ffbc00' : '#7dff9a';
      fitText(g, W, tr ? 'HP 9000 kPa abs' : 'condensing 5000 kPa abs', 0.36, H, true, H * 0.42, W / 2, 'center'); fitText(g, W, tr ? 'above critical 7377 kPa: transcritical' : 'below critical: subcritical', 0.24, H, false, H * 0.8, W / 2, 'center'); });
    lM.setText(tr ? 'hot day: the gas cooler cools supercritical CO2 without condensing it, the high pressure valve throttles it into the flash tank. Ratio 9000 / 3045.9 = 2.95' : 'cold day: the same coil condenses the CO2 below its critical point, like any refrigerant. Every high side part is still rated for the high pressure'); };
  const SC = { camera: { pos: [0.3, 1.4, 2.4], target: [0.0, 0.55, -0.1], fov: 46 }, floorY: 0, minDistance: 0.5,
    modes: [{ id: 'sub', label: 'Subcritical (cold day)' }, { id: 'trans', label: 'Transcritical (hot day)' }],
    setMode(id) { mode = id; show(); }, settle() { for (let i = 0; i < 40; i++) heat.userData.update(0.05); }, update(dt) { fans.forEach(f => f.rotation.y += dt * (mode === 'trans' ? 14 : 5)); heat.userData.update(dt); }, info: {} };
  show();
  return SC;
}
