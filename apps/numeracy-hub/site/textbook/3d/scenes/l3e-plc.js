// A PLC control panel, Level 3 E4, worked example 7. Power supply, CPU, input and output modules and a communication
// module on a DIN rail, with terminal blocks and wire duct. The I/O count is the worked example with 20% spare: 15
// discrete inputs, 10 discrete outputs, 8 analog inputs and 5 analog outputs. The status lights chase like a scan.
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
  add(P.box(2.0, 0.04, 1.0, std(0x55585e, { roughness: 0.9 }), 0.006), 0, 0.02, 0);
  add(P.box(1.5, 1.1, 0.04, std(0xd8dadc), 0.01), 0, 0.6, -0.3);
  add(P.box(1.3, 0.03, 0.03, std(0xb8bdc2, { metalness: 0.8 }), 0.002), 0, 0.75, -0.27);
  for (const y of [1.0, 0.45]) add(P.box(1.3, 0.08, 0.06, std(0x6c7075), 0.004), 0, y, -0.25);
  const mods = [['PS', 0xe9eaeb], ['CPU', 0xffbc00], ['DI', 0xf4f5f6], ['DO', 0xf4f5f6], ['AI', 0xf4f5f6], ['AO', 0xf4f5f6], ['COM', 0xe9eaeb]];
  const leds = [];
  mods.forEach(([n, c], i) => {
    const x = -0.54 + i * 0.18;
    add(P.box(0.16, 0.32, 0.12, std(c), 0.008), x, 0.75, -0.2);
    const d = screen(0.14, 0.05); add(d, x, 0.88, -0.139);
    d.draw((g, W, H) => { g.fillStyle = hx(c); g.fillRect(0, 0, W, H); g.fillStyle = hx(0x1a1a1a); fitText(g, W, n, 0.7, H, true, H * 0.78, W / 2, 'center'); });
    for (let k = 0; k < 4; k++) { const l = add(new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 8), std(0x333333, { emissive: 0x2fd15c, emissiveIntensity: 0 })), x - 0.04 + (k % 2) * 0.08, 0.8 - Math.floor(k / 2) * 0.05, -0.138); leds.push(l); }
  });
  for (let i = 0; i < 20; i++) add(P.box(0.05, 0.08, 0.06, std(i % 5 === 4 ? 0x1d5e2c : 0x8a9096), 0.004), -0.55 + i * 0.058, 0.3, -0.24);
  Lb('PS 24 VDC', V(-0.54, 1.12, -0.2)); Lb('CPU', V(-0.36, 1.2, -0.2), 'hi');
  Lb('15 DI', V(-0.18, 1.12, -0.2), 'lo'); Lb('10 DO', V(0.0, 1.2, -0.2), 'lo'); Lb('8 AI', V(0.18, 1.12, -0.2), 'lo'); Lb('5 AO', V(0.36, 1.2, -0.2), 'lo');
  Lb('COM: BACnet to the BAS', V(0.54, 1.12, -0.2)); Lb('terminal blocks to field wiring', V(0, 0.16, -0.2));
  let t = 0;
  const show = () => {};
  const SC = {
    camera: { pos: [0.0, 0.9, 1.75], target: [0.0, 0.7, -0.25], fov: 44 },
    floorY: 0, minDistance: 0.5, modes: [],
    setMode() {}, settle() { leds.forEach((l, i) => (l.material.emissiveIntensity = i % 3 ? 1.2 : 0)); },
    update(dt) { t += dt; const k = Math.floor(t * 8) % leds.length; leds.forEach((l, i) => (l.material.emissiveIntensity = (i + k) % 3 ? 1.2 : 0)); }, info: {},
  };
  show();
  return SC;
}
