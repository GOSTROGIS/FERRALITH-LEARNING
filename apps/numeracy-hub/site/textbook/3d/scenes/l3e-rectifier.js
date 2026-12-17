// A 24 VAC bridge supply on a circuit board, Level 3 E1, worked example 2. Transformer, four diodes, a 1000 uF filter
// capacitor and a load, with a scope screen showing the output. Modes step half-wave, full-wave and filtered. The
// diodes that conduct glow gold. Example values: peak 33.9 V, 32.5 V after the bridge, ripple 0.83 V.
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
  bench(2.2, 1.2);
  add(P.box(1.4, 0.03, 0.8, std(0x1d5e2c), 0.004), -0.2, 0.075, 0);
  const tr = add(P.box(0.3, 0.26, 0.24, std(0x4a4e54, { metalness: 0.4 }), 0.01), -0.7, 0.22, 0);
  add(P.box(0.2, 0.18, 0.26, std(0xb5141b), 0.01), -0.7, 0.22, 0);
  const di = [];
  const dpos = [[-0.3, -0.15], [-0.3, 0.15], [0.0, -0.15], [0.0, 0.15]];
  for (const [x, z] of dpos) { const m = std(0x1d1e20, { emissive: 0xffbc00, emissiveIntensity: 0 }); const c = add(P.cyl(0.03, 0.12, m, 18), x, 0.12, z); c.rotation.z = Math.PI / 2; add(P.cyl(0.031, 0.02, std(0xd8dadc), 18), x + 0.04, 0.12, z).rotation.z = Math.PI / 2; di.push(m); }
  const cap = add(P.cyl(0.07, 0.22, std(0x16338c), 30), 0.25, 0.2, 0);
  const ring = add(P.cyl(0.071, 0.012, std(0xb8bdc2, { metalness: 0.8 }), 30), 0.25, 0.315, 0);
  add(P.box(0.14, 0.05, 0.1, std(0xe9eaeb), 0.005), 0.45, 0.11, 0);
  const tr2 = (pts) => wire(pts, 0xc9a227, 0.005);
  tr2([V(-0.55, 0.1, -0.08), V(-0.3, 0.1, -0.15)]); tr2([V(-0.55, 0.1, 0.08), V(-0.3, 0.1, 0.15)]);
  tr2([V(-0.3, 0.1, -0.15), V(0.0, 0.1, -0.15)]); tr2([V(-0.3, 0.1, 0.15), V(0.0, 0.1, 0.15)]);
  tr2([V(0.0, 0.1, -0.15), V(0.25, 0.1, -0.1), V(0.45, 0.1, -0.03)]); tr2([V(0.0, 0.1, 0.15), V(0.25, 0.1, 0.1), V(0.45, 0.1, 0.03)]);
  // scope
  add(P.box(0.6, 0.42, 0.3, std(0x2a2c30), 0.02), 0.75, 0.27, -0.25);
  const sc = screen(0.48, 0.3); add(sc, 0.73, 0.29, -0.098);
  const lT = Lb('transformer 24 VAC, peak 33.9 V', V(-0.7, 0.46, 0));
  const lD = Lb('', V(-0.15, 0.3, 0.25), 'hi'), lC = Lb('', V(0.25, 0.42, 0), 'lo'), lO = Lb('', V(0.75, 0.6, -0.25));
  let mode = 'half';
  const VP = 24 * Math.SQRT2;
  const show = () => {
    const on = mode === 'half' ? [0] : [0, 1, 2, 3];
    di.forEach((m, i) => { m.emissiveIntensity = on.includes(i) ? 0.8 : 0; m.color.setHex(on.includes(i) ? 0x6b5200 : 0x1d1e20); });
    cap.visible = ring.visible = mode === 'filtered';
    lD.setText(mode === 'half' ? 'one diode conducts, half the wave' : 'bridge: two diodes on each half cycle');
    lC.setText(mode === 'filtered' ? '1000 µF filter, ripple 0.83 V' : '');
    lO.setText(mode === 'half' ? 'half-wave, 60 pulses/s, peak 33.2 V' : mode === 'full' ? 'full-wave, 120 pulses/s, peak 32.5 V' : 'filtered DC about 32.5 V, 0.1 A load');
    sc.draw((g, W, H) => {
      g.fillStyle = hx(0x0b1a12); g.fillRect(0, 0, W, H);
      g.strokeStyle = hx(0x1f4a33); g.lineWidth = 2;
      for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(W * i / 8, 0); g.lineTo(W * i / 8, H); g.stroke(); }
      for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, H * i / 6); g.lineTo(W, H * i / 6); g.stroke(); }
      const y0 = H * 0.85, k = H * 0.7 / VP;
      g.strokeStyle = hx(0x6cff9a); g.lineWidth = 6; g.beginPath();
      for (let i = 0; i <= 400; i++) {
        const tt = i / 400 * 3 / 60, s = Math.sin(2 * Math.PI * 60 * tt);
        let v = mode === 'half' ? Math.max(0, VP * s - 0.7) : Math.max(0, Math.abs(VP * s) - 1.4);
        if (mode === 'filtered') { const ph = (tt * 120 - 0.5 + 10) % 1; v = ph < 0.85 ? (VP - 1.4) - 0.83 * 6 * ph : (VP - 1.4) - 0.83 * 6 * (0.85 - (ph - 0.85) / 0.15 * 0.85); }
        const x = i / 400 * W, y = y0 - v * k;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
      g.fillStyle = hx(0x6cff9a); fitText(g, W, mode === 'filtered' ? 'ripple shown 6x scale' : '10 V/div', 0.08, H, false, H * 0.1, W * 0.03);
    });
  };
  const SC = {
    camera: { pos: [0.05, 1.2, 1.75], target: [0.05, 0.2, 0], fov: 44 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'half', label: 'Half-wave' }, { id: 'full', label: 'Full-wave' }, { id: 'filtered', label: 'Filtered' }],
    setMode(id) { mode = id; show(); },
    settle() {}, update() {}, info: {},
  };
  show();
  return SC;
}
