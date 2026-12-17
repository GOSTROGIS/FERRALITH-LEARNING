// Installing the controls, Level 3 H3, worked example 5. A cutaway wall with a thermostat on an inside wall, a room
// sensor, the outdoor air sensor on the north wall out of the sun, and an air handler with its transformer and a
// bonnet sensor in the supply plenum, joined by 30 m of 18/8 cable. Modes: wiring, and the voltage drop.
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
  const wallM = std(0xe9e3da);
  add(P.box(0.08, 1.1, 1.4, wallM, 0.004), -0.5, 0.59, 0);
  add(P.box(0.08, 1.1, 1.4, std(0xcfc8c1, { transparent: true, opacity: 0.35, depthWrite: false }), 0.004), -1.3, 0.59, 0);
  Lb('inside wall', V(-0.5, 1.22, 0.5), 'lo'); Lb('north outside wall', V(-1.3, 1.22, 0.5), 'lo');
  const tst = add(P.box(0.02, 0.12, 0.09, std(0xf4f5f6), 0.01), -0.45, 0.65, 0.2);
  const ts = screen(0.06, 0.05); ts.rotation.y = Math.PI / 2; add(ts, -0.438, 0.67, 0.2);
  ts.draw((g, W, H) => { g.fillStyle = '#102364'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; fitText(g, W, '21.0°', 0.5, H, true, H * 0.65, W / 2, 'center'); });
  Lb('thermostat 1.5 m up, hole sealed', V(-0.3, 0.85, 0.25));
  add(new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), glow(0x16338c)), -0.45, 0.65, -0.35);
  Lb('room sensor', V(-0.35, 0.78, -0.35), 'lo');
  add(P.box(0.06, 0.09, 0.06, std(0xf4f5f6), 0.006), -1.37, 0.75, 0.1);
  Lb('outdoor air sensor: shaded, above the snow line', V(-1.5, 0.95, 0.1));
  const ahu = add(P.box(0.45, 0.6, 0.4, std(0xd8dadc), 0.02), 0.75, 0.34, 0);
  add(P.box(0.45, 0.25, 0.4, std(0xb8bdc2, { metalness: 0.5 }), 0.01), 0.75, 0.77, 0);
  add(new THREE.Mesh(new THREE.SphereGeometry(0.025, 14, 10), glow(0xffbc00)), 0.52, 0.8, 0.12);
  Lb('bonnet sensor in the supply plenum', V(0.75, 1.0, 0.2), 'hi');
  add(P.box(0.1, 0.08, 0.06, std(0xffbc00), 0.006), 0.6, 0.45, 0.21);
  Lb('24 V transformer', V(0.4, 0.42, 0.35), 'lo');
  const cab = std(0xf2f2f2), cables = [];
  cables.push(P.tube([V(-0.45, 0.6, 0.2), V(-0.4, 0.2, 0.25), V(0.2, 0.12, 0.25), V(0.55, 0.45, 0.21)], 0.008, cab));
  cables.push(P.tube([V(-1.37, 0.7, 0.1), V(-1.0, 0.1, 0.4), V(0.2, 0.1, 0.4), V(0.55, 0.5, 0.21)], 0.006, cab));
  cables.forEach(c => scene.add(c));
  const glowC = P.tube([V(-0.45, 0.6, 0.2), V(-0.4, 0.2, 0.25), V(0.2, 0.12, 0.25), V(0.55, 0.45, 0.21)], 0.012, glow(0xd2181f)); scene.add(glowC);
  const lM = Lb('', V(0.1, 1.35, 0), 'lo');
  let mode = 'wire';
  const show = () => {
    glowC.visible = mode === 'drop';
    lM.setText(mode === 'wire' ? '18/8 thermostat cable, 30 m, labelled at both ends' : 'round trip 60 m × 20.9 Ω/km = 1.25 Ω, at 1.0 A: 1.25 V, 5.2% of 24 V');
  };
  const SC = {
    camera: { pos: [0.4, 1.4, 2.3], target: [-0.2, 0.55, 0], fov: 46 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'wire', label: 'Wiring' }, { id: 'drop', label: 'Voltage drop' }],
    setMode(id) { mode = id; show(); },
    settle() {}, update() {}, info: {},
  };
  show();
  return SC;
}
