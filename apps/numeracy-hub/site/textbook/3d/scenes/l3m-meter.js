// A residential gas meter set, Level 3 M1, worked example 1. The coated steel service line rises out of the soil
// through an insulating union to the meter, with a magnesium anode wired to the buried pipe. Modes show the test dial
// turning with every appliance off (a leak), and a pipe-to-soil potential reading against a copper sulfate electrode.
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
  const soil = add(P.box(1.6, 0.3, 1.0, std(0x8a6a48, { roughness: 1, transparent: true, opacity: 0.45, depthWrite: false }), 0.004), -0.1, 0.19, 0);
  Lb('soil', V(-0.8, 0.2, 0.5), 'lo');
  pipe([V(-0.85, 0.12, 0), V(-0.1, 0.12, 0), V(-0.1, 0.55, 0)], 0xffbc00, 0.028);
  Lb('coated steel service line', V(-0.55, 0.05, 0.1), 'lo');
  const anode = add(P.box(0.08, 0.08, 0.3, std(0x6c7075, { metalness: 0.4 }), 0.01), -0.55, 0.12, -0.32);
  wire([V(-0.55, 0.12, -0.17), V(-0.4, 0.12, -0.08), V(-0.3, 0.12, -0.02)], 0x16338c, 0.005);
  Lb('magnesium anode', V(-0.6, 0.26, -0.4));
  add(P.cyl(0.04, 0.05, std(0xd2181f), 20), -0.1, 0.6, 0);
  Lb('insulating union', V(0.08, 0.6, 0.1));
  pipe([V(-0.1, 0.62, 0), V(-0.1, 0.72, 0)], 0x8a9096, 0.024);
  const meter = add(P.box(0.34, 0.32, 0.22, std(0xb8bdc2, { metalness: 0.5, roughness: 0.35 }), 0.02), -0.1, 0.88, 0);
  const face = screen(0.26, 0.18); add(face, -0.1, 0.9, 0.112);
  pipe([V(0.07, 1.0, 0), V(0.5, 1.0, 0), V(0.5, 0.75, 0)], 0x8a9096, 0.02);
  Lb('building piping', V(0.5, 1.08, 0));
  const ref = add(P.cyl(0.025, 0.12, std(0x16338c), 16), 0.4, 0.4, 0.35);
  const vm = add(P.box(0.16, 0.24, 0.05, std(0xffbc00), 0.015), 0.65, 0.5, 0.4);
  const vs = screen(0.13, 0.08); add(vs, 0.65, 0.55, 0.426);
  const lead1 = wire([V(0.6, 0.4, 0.42), V(0.5, 0.42, 0.4), V(0.4, 0.46, 0.35)], 0x1a1a1a, 0.005);
  const lead2 = wire([V(0.7, 0.4, 0.42), V(0.4, 0.6, 0.2), V(-0.08, 0.56, 0.02)], 0xd2181f, 0.005);
  const lE = Lb('', V(0.4, 0.3, 0.45), 'lo');
  const lM = Lb('', V(0.0, 1.35, 0), 'lo');
  let mode = 'clock', a = 0;
  const dial = () => face.draw((g, W, H) => { g.fillStyle = '#F3EEE9'; g.fillRect(0, 0, W, H); g.fillStyle = '#1A1512'; fitText(g, W, '0.02 m³ per rev', 0.12, H, true, H * 0.16, W / 2, 'center');
    const cx = W / 2, cy = H * 0.58, r = H * 0.33; g.strokeStyle = '#1A1512'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 10; i++) { const q = i / 10 * Math.PI * 2; g.beginPath(); g.moveTo(cx + Math.sin(q) * r * 0.85, cy - Math.cos(q) * r * 0.85); g.lineTo(cx + Math.sin(q) * r, cy - Math.cos(q) * r); g.stroke(); }
    g.strokeStyle = '#C25A2C'; g.lineWidth = 5; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(a) * r * 0.8, cy - Math.cos(a) * r * 0.8); g.stroke(); });
  const show = () => {
    const c = mode === 'clock'; ref.visible = vm.visible = vs.visible = lead1.visible = lead2.visible = !c; lE.setText(c ? '' : 'copper-copper sulfate electrode');
    vs.draw((g, W, H) => { g.fillStyle = '#0b1a10'; g.fillRect(0, 0, W, H); g.fillStyle = '#7dff9a'; fitText(g, W, '-0.912 V', 0.42, H, true, H * 0.55, W / 2, 'center'); fitText(g, W, 'DC, example', 0.2, H, false, H * 0.88, W / 2, 'center'); });
    lM.setText(c ? 'all appliances and pilots off, test dial turns once in 12 min: 0.1 m³/h, about 1 kW leaking' : 'pipe to soil -912 mV (example) is more negative than -850 mV: protected');
    dial();
  };
  const SC = {
    camera: { pos: [0.4, 1.1, 1.9], target: [0.0, 0.6, 0.05], fov: 46 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'clock', label: 'Clock the meter' }, { id: 'cp', label: 'Pipe to soil' }],
    setMode(id) { mode = id; show(); },
    settle() { a = 1.2; dial(); }, update(dt) { if (mode === 'clock') { a += dt * Math.PI * 2 / 6; dial(); } }, info: {},
  };
  show();
  return SC;
}
