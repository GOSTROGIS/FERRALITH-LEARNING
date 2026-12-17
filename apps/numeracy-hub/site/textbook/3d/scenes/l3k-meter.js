// Start-up electrical readings on a three-phase compressor, Level 3 K1, worked examples 2 and 3. A meter on the
// contactor shows the three line voltages or the three leg currents, with the average and the imbalance. The third
// mode shows the scroll running backwards: no pressure difference on the gauges.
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
  const comp = P.hermeticCompressor({ h: 0.42, r: 0.13 }); comp.position.set(0.3, 0.04, 0); scene.add(comp);
  Lb('three-phase scroll compressor', V(0.3, 0.62, 0));
  add(P.box(0.28, 0.36, 0.1, std(0x6c7075, { metalness: 0.3 }), 0.01), -0.45, 0.4, -0.2);
  Lb('contactor', V(-0.45, 0.66, -0.2));
  const cols = [0x1a1a1a, 0xd2181f, 0x16338c];
  [0, 1, 2].forEach(i => { const z = -0.2 + 0.03 * (i - 1); wire([V(-0.38 + 0.0, 0.25, z), V(-0.2, 0.2, z + 0.1), V(0.15, 0.35, 0.05 * (i - 1))], cols[i], 0.008); });
  const clamp = add(P.box(0.06, 0.12, 0.04, std(0xffbc00), 0.01), -0.05, 0.24, 0.0);
  const scr = screen(0.5, 0.3); scr.rotation.y = 0.3; add(scr, -0.75, 0.35, 0.35);
  add(P.box(0.54, 0.34, 0.03, std(0x2a2c30), 0.01), -0.755, 0.35, 0.335).rotation.y = 0.3;
  const gS = screen(0.16, 0.16); add(gS, 0.75, 0.4, 0.2); const gD = screen(0.16, 0.16); add(gD, 0.95, 0.4, 0.2);
  const lM = Lb('', V(0.0, 0.95, 0), 'lo');
  const orb = add(P.cyl(0.08, 0.01, std(0xffbc00, { metalness: 0.6 }), 24), 0.3, 0.5, 0.0);
  Lb('scroll orbit', V(0.5, 0.5, 0.0), 'lo');
  let mode = 'volts', t = 0;
  const bars = (g, W, H, vals, unit, lo, sc, avg, res) => {
    g.fillStyle = '#0b1a10'; g.fillRect(0, 0, W, H);
    vals.forEach((v, i) => { const h = (v - lo) * sc * H; g.fillStyle = Math.abs(v - avg) === Math.max(...vals.map(x => Math.abs(x - avg))) ? '#ff6b6b' : '#5aa9ff'; g.fillRect(W * (0.1 + i * 0.3), H * 0.8 - h, W * 0.18, h); g.fillStyle = '#7dff9a'; fitText(g, W * 0.28, v + ' ' + unit, 0.08, H, true, H * 0.8 - h - H * 0.03, W * (0.19 + i * 0.3), 'center'); });
    g.strokeStyle = '#ffbc00'; g.setLineDash([10, 8]); g.lineWidth = 4; const y = H * 0.8 - (avg - lo) * sc * H; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#ffffff'; fitText(g, W, res, 0.09, H, true, H * 0.94, W / 2, 'center');
  };
  const gauge = (d, txt, c) => d.draw((g, W, H) => { g.fillStyle = '#f4f5f6'; g.beginPath(); g.arc(W / 2, H / 2, W * 0.48, 0, 7); g.fill(); g.fillStyle = c; fitText(g, W, txt, 0.2, H, true, H * 0.58, W / 2, 'center'); });
  const show = () => {
    clamp.visible = mode === 'amps';
    if (mode === 'volts') scr.draw((g, W, H) => bars(g, W, H, [211, 204, 207], 'V', 195, 0.035, 207.33, 'avg 207.3 V, max dev 3.67 V, 1.77 %'));
    if (mode === 'amps') scr.draw((g, W, H) => bars(g, W, H, [14.2, 13.1, 13.6], 'A', 12, 0.25, 13.63, 'avg 13.63 A, max dev 0.57 A, 4.2 %'));
    if (mode === 'reverse') scr.draw((g, W, H) => { g.fillStyle = '#0b1a10'; g.fillRect(0, 0, W, H); g.fillStyle = '#ff6b6b'; fitText(g, W, 'LOW AMPS, NOISY', 0.14, H, true, H * 0.4, W / 2, 'center'); fitText(g, W, 'swap two leads at disconnect', 0.1, H, true, H * 0.7, W / 2, 'center'); });
    const rev = mode === 'reverse';
    gauge(gS, rev ? '1050' : '820', '#16338c'); gauge(gD, rev ? '1100' : '2700', '#C25A2C');
    lM.setText({ volts: 'voltage imbalance 1.77 %: above NEMA 1 %, below the common 2 % compressor limit', amps: 'current imbalance 4.2 %: about 2.4 times the voltage imbalance, motor and connections fine', reverse: 'scroll running backwards: suction does not drop, discharge does not rise (kPa gauge)' }[mode]);
  };
  const SC = {
    camera: { pos: [0.1, 1.0, 1.9], target: [0, 0.4, 0.1], fov: 48 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'volts', label: 'Voltages' }, { id: 'amps', label: 'Currents' }, { id: 'reverse', label: 'Reverse rotation' }],
    setMode(id) { mode = id; show(); },
    settle() {}, update(dt) { t += dt; orb.position.x = 0.3 + 0.02 * Math.cos(t * (mode === 'reverse' ? -8 : 8)); orb.position.z = 0.02 * Math.sin(t * (mode === 'reverse' ? -8 : 8)); }, info: {},
  };
  show();
  return SC;
}
