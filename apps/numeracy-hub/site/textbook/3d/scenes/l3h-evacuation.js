// Evacuation and the decay test, Level 3 H2. A vacuum pump on large short hoses to the service ports with the
// valve cores out, and a micron gauge at the system. Modes: pumping down, then with the pump isolated a tight dry
// system holds, a wet one rises and levels off, and a leaking one keeps rising. Illustrative readings.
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
  const cu = std(0xb87333, { metalness: 0.75, roughness: 0.35 }), galv = std(0xb8bdc2, { metalness: 0.6, roughness: 0.4 }), redM = std(0xb5141b), blueM = std(0x16338c);
  const pipe = (pts, c, r) => { const t = P.tube(pts, r || 0.02, std(c, { metalness: 0.6, roughness: 0.4 })); scene.add(t); return t; };
  add(P.box(0.5, 0.42, 0.42, std(0xd8dadc), 0.02), 0.9, 0.25, -0.25);
  const f = P.propFan({ r: 0.15 }); f.rotation.x = -Math.PI / 2; f.position.set(0.9, 0.47, -0.25); scene.add(f);
  Lb('outdoor unit service valves', V(0.9, 0.7, -0.25), 'hi');
  pipe([V(0.64, 0.12, -0.15), V(0.5, 0.12, -0.15)], 0xb87333, 0.012); pipe([V(0.64, 0.12, -0.3), V(0.5, 0.12, -0.3)], 0xb87333, 0.008);
  const pump = add(P.box(0.4, 0.22, 0.2, std(0xd2181f), 0.02), -0.6, 0.15, 0.25);
  const mot = add(P.cyl(0.08, 0.2, std(0x2a2c30), 24), -0.85, 0.15, 0.25); mot.rotation.z = Math.PI / 2;
  Lb('vacuum pump', V(-0.6, 0.38, 0.3), 'lo');
  const hose = std(0x16338c, { roughness: 0.7 });
  scene.add(P.tube([V(-0.4, 0.2, 0.25), V(-0.1, 0.25, 0.2), V(0.2, 0.2, 0.05), V(0.5, 0.12, -0.15)], 0.02, hose));
  scene.add(P.tube([V(-0.4, 0.15, 0.2), V(-0.1, 0.18, 0.1), V(0.2, 0.15, -0.1), V(0.5, 0.12, -0.3)], 0.02, hose));
  Lb('large, short hoses, valve cores removed', V(0.05, 0.42, 0.05));
  const vlv = add(P.cyl(0.03, 0.06, std(0xffbc00), 16), -0.25, 0.22, 0.24); vlv.rotation.x = Math.PI / 2;
  Lb('isolation valve', V(-0.25, 0.32, 0.5), 'lo');
  add(P.box(0.22, 0.16, 0.06, std(0x2a2c30), 0.01), 0.35, 0.32, 0.25);
  scene.add(P.tube([V(0.35, 0.24, 0.25), V(0.45, 0.15, 0.0), V(0.5, 0.12, -0.15)], 0.006, std(0x1a1a1a)));
  const d = screen(0.18, 0.12); add(d, 0.35, 0.33, 0.281);
  Lb('micron gauge at the system', V(0.35, 0.5, 0.3), 'hi');
  const lM = Lb('', V(-0.2, 0.95, 0), 'lo');
  let mode = 'pump', t = 0, shown = '';
  const val = () => { if (mode === 'pump') return Math.max(400, Math.round(25000 * Math.exp(-t / 1.2))); if (mode === 'tight') return 480; if (mode === 'wet') return 1450; return 3200; };
  const draw = () => { const v = val() + ' µ'; if (v === shown) return; shown = v; d.draw((g, W, H) => { g.fillStyle = '#0b1a10'; g.fillRect(0, 0, W, H); g.fillStyle = mode === 'leak' ? '#ff6b6b' : '#7dff9a'; fitText(g, W, v, 0.42, H, true, H * 0.58, W / 2, 'center'); g.fillStyle = '#cfd8dc'; fitText(g, W, 'microns', 0.16, H, false, H * 0.88, W / 2, 'center'); }); };
  const show = () => {
    vlv.rotation.z = mode === 'pump' ? 0 : Math.PI / 2;
    lM.setText({ pump: 'pumping down toward 500 microns (67 Pa)', tight: 'pump isolated: tight and dry, holds', wet: 'pump isolated: rises then levels off, moisture, keep evacuating', leak: 'pump isolated: keeps rising, a leak' }[mode]);
    shown = ''; draw();
  };
  const SC = {
    camera: { pos: [0.2, 1.3, 1.9], target: [0.1, 0.25, 0], fov: 46 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'pump', label: 'Pumping' }, { id: 'tight', label: 'Tight' }, { id: 'wet', label: 'Wet' }, { id: 'leak', label: 'Leak' }],
    setMode(id) { mode = id; t = 0; show(); },
    settle() { t = 20; draw(); }, update(dt) { t += dt; if (mode === 'pump') mot.rotation.x += dt * 20; draw(); }, info: {},
  };
  show();
  return SC;
}
