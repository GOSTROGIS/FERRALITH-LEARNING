// A low pressure steam system, Level 3 F4, worked example 8. Boiler with its gauge glass and low water cutoff, steam header
// and main, a radiator and a unit heater each with a trap, condensate return to the feed tank, and the feed pump back to
// the boiler. White particles are steam, blue is condensate. 30 kW at 13.8 kPa(g) condenses 48 kg/h. Example values.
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
  add(P.box(0.5, 0.8, 0.5, redM, 0.02), -1.2, 0.44, 0);
  add(P.box(0.03, 0.25, 0.03, std(0xdde8ff, { transparent: true, opacity: 0.7 }), 0.004), -0.93, 0.55, 0.2);
  add(P.box(0.12, 0.14, 0.12, std(0xffbc00), 0.01), -0.88, 0.3, 0.2); Lb('low water cutoff', V(-1.0, 0.45, 0.4), 'hi');
  pipe([V(-1.2, 0.84, 0), V(-1.2, 1.1, 0), V(1.3, 1.1, 0)], 0xd8dadc, 0.03); Lb('steam header and main', V(-0.6, 1.25, 0));
  for (const [x, n] of [[0.0, 'radiator'], [0.8, 'unit heater 30 kW']]) {
    pipe([V(x, 1.1, 0), V(x, 0.75, 0)], 0xd8dadc, 0.02);
    add(P.box(0.45, 0.3, 0.12, std(0xe9eaeb), 0.01), x, 0.6, 0);
    pipe([V(x + 0.2, 0.45, 0), V(x + 0.2, 0.32, 0)], 0x16338c, 0.015);
    add(P.box(0.1, 0.08, 0.08, std(0xffbc00), 0.008), x + 0.2, 0.28, 0); Lb('trap', V(x + 0.32, 0.28, 0.1));
    pipe([V(x + 0.2, 0.24, 0), V(x + 0.2, 0.08, 0.3)], 0x16338c, 0.015);
    Lb(n, V(x, 0.85, 0.1));
  }
  pipe([V(1.0, 0.08, 0.3), V(-0.5, 0.08, 0.3)], 0x16338c, 0.018);
  add(P.box(0.3, 0.22, 0.25, std(0x8a9096, { metalness: 0.4 }), 0.01), -0.6, 0.15, 0.35); Lb('feed tank and pump', V(-0.6, 0.38, 0.45), 'lo');
  pipe([V(-0.75, 0.1, 0.35), V(-0.95, 0.1, 0.25)], 0x16338c, 0.015);
  const st = P.airStream({ from: V(-1.2, 1.1, 0), to: V(1.3, 1.1, 0), spread: [0.03, 0.03], n: 50, color: 0xffffff, size: 0.014, speed: 0.6 }); scene.add(st);
  const cd = P.airStream({ from: V(1.0, 0.08, 0.3), to: V(-0.5, 0.08, 0.3), spread: [0.02, 0.02], n: 30, color: 0x5aa9ff, size: 0.012, speed: 0.3 }); scene.add(cd);
  Lb('103.6°C at 13.8 kPa(g), 2247 kJ/kg, 48 kg/h for 30 kW', V(0.4, 1.45, 0), 'lo');
  const show = () => {};
  const SC = {
    camera: { pos: [0.1, 1.5, 2.4], target: [0, 0.55, 0.1], fov: 46 },
    floorY: 0, minDistance: 0.5, modes: [],
    setMode() {}, settle() { for (let i = 0; i < 40; i++) { st.userData.update(0.05); cd.userData.update(0.05); } }, update(dt) { st.userData.update(dt); cd.userData.update(dt); }, info: {},
  };
  show();
  return SC;
}
