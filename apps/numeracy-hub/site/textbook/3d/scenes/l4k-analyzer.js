// Combustion analysis on a furnace, Level 4 K5, worked example 4. The probe sits in the flue after the heat exchanger and
// before any dilution air. Modes show a clean burn and a burner short of air with high CO.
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
  add(P.box(0.5, 0.75, 0.45, std(0xe8eaed, { metalness: 0.2 }), 0.02), -0.3, 0.4, 0); Lb('furnace', V(-0.3, 0.86, 0.25), 'lo');
  const flue = add(P.cyl(0.05, 0.7, std(0xb8bdc2, { metalness: 0.6 }), 20), -0.3, 1.12, 0);
  const probe = add(P.cyl(0.006, 0.35, std(0x2a2c30, { metalness: 0.7 }), 8), -0.12, 0.95, 0); probe.rotation.z = Math.PI / 2;
  Lb('probe: after heat exchanger, before dilution air', V(0.15, 1.1, 0.1), 'lo');
  const an = add(P.box(0.2, 0.32, 0.06, std(0x16338c), 0.02), 0.45, 0.5, 0.2); const as = screen(0.16, 0.2); add(as, 0.45, 0.53, 0.232);
  wire([V(0.05, 0.95, 0), V(0.3, 0.8, 0.1), V(0.45, 0.68, 0.2)], 0x1a1a1a, 0.005); Lb('analyzer', V(0.45, 0.72, 0.25), 'lo');
  const gasOut = P.airStream({ from: V(-0.3, 0.8, 0), to: V(-0.3, 1.5, 0), spread: [0.02, 0.02], n: 30, color: 0xffc9a8, size: 0.011, speed: 0.6 }); scene.add(gasOut);
  const lM = Lb('', V(0, 1.6, -0.2), 'lo');
  let mode = 'good';
  const show = () => { const gd = mode === 'good'; gasOut.userData.color = gd ? 0xffc9a8 : 0x8a7a70;
    as.draw((g, W, H) => { g.fillStyle = '#0b1a10'; g.fillRect(0, 0, W, H); g.fillStyle = gd ? '#7dff9a' : '#ff6b6b';
      const rows = gd ? ['O2  6.0 %', 'CO  40 ppm', 'COaf 56'] : ['O2  1.5 %', 'CO 420 ppm', 'COaf 452'];
      rows.forEach((t, i) => fitText(g, W, t, 0.2, H, true, H * (0.28 + i * 0.3), W / 2, 'center')); });
    lM.setText(gd ? 'clean burn (example): CO 40 ppm at 6% O2 is 56 ppm air free. Compare with the manufacturer values' : 'short of air (example): low O2, CO 420 ppm is 452 ppm air free. Find the cause (air, venting, overfire, dirty burner) before adjusting'); };
  const SC = { camera: { pos: [0.4, 1.3, 2.0], target: [0.0, 0.75, 0.0], fov: 46 }, floorY: 0, minDistance: 0.5,
    modes: [{ id: 'good', label: 'Clean burn' }, { id: 'rich', label: 'Short of air' }],
    setMode(id) { mode = id; show(); }, settle() { for (let i = 0; i < 40; i++) gasOut.userData.update(0.05); }, update(dt) { gasOut.userData.update(dt); }, info: {} };
  show();
  return SC;
}
