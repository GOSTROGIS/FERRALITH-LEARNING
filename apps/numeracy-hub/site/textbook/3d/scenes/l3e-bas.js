// A building automation system in a cutaway building, Level 3 E4, worked example 8. Rooftop air handler, boiler in
// the basement, VAV boxes on the floors, each with its own controller, a blue BACnet trunk to the supervisory
// controller, and the front end screen showing 60% RH, a damper at 6 V and a 15 minute trend. Example values.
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
  const glass = std(0xdde8ff, { transparent: true, opacity: 0.25, side: THREE.DoubleSide });
  for (let f = 0; f < 3; f++) add(P.box(1.6, 0.03, 0.8, std(0xcfc8c1), 0.004), -0.3, 0.05 + f * 0.4, 0);
  add(P.box(1.6, 1.2, 0.02, std(0xe9eaeb), 0.004), -0.3, 0.64, -0.4);
  const shell = add(P.box(1.6, 1.2, 0.8, glass, 0.004), -0.3, 0.64, 0); shell.renderOrder = 3;
  const ahu = add(P.box(0.6, 0.22, 0.4, std(0xb8bdc2, { metalness: 0.5 }), 0.01), -0.3, 1.36, 0);
  add(P.box(0.3, 0.3, 0.3, std(0xb5141b), 0.01), -0.85, 0.22, 0.1);
  const ctl = [[-0.3, 1.5, 0.22, 'AHU controller'], [-0.85, 0.42, 0.27, 'boiler controller'], [0.15, 0.95, 0.1, 'VAV controller'], [0.15, 0.55, 0.1, 'VAV controller']];
  ctl.forEach(([x, y, z, n]) => { add(P.box(0.1, 0.08, 0.04, std(0x2a2c30), 0.006), x, y, z); add(new THREE.Mesh(new THREE.SphereGeometry(0.01, 10, 8), glow(0x2fd15c)), x + 0.03, y + 0.02, z + 0.022); });
  for (let f = 1; f < 3; f++) add(P.box(0.25, 0.08, 0.2, std(0x9aa0a6, { metalness: 0.5 }), 0.006), 0.15, 0.13 + f * 0.4 + 0.18, 0);
  const trunk = wire([V(-0.3, 1.5, 0.24), V(0.55, 1.5, 0.3), V(0.55, 0.1, 0.3), V(-0.85, 0.1, 0.3), V(-0.85, 0.42, 0.29)], 0x16338c, 0.012);
  wire([V(0.15, 0.95, 0.12), V(0.55, 0.95, 0.3)], 0x16338c, 0.008); wire([V(0.15, 0.55, 0.12), V(0.55, 0.55, 0.3)], 0x16338c, 0.008);
  // supervisory and front end outside
  add(P.box(0.2, 0.25, 0.1, std(0xffbc00), 0.01), 0.8, 0.18, -0.15); wire([V(0.55, 0.2, 0.3), V(0.6, 0.2, -0.15), V(0.7, 0.2, -0.15)], 0x16338c, 0.012); wire([V(0.9, 0.18, -0.15), V(1.2, 0.18, 0.0)], 0x16338c, 0.012);
  add(P.box(0.06, 0.25, 0.06, std(0x2a2c30), 0.004), 1.15, 0.18, 0.1);
  add(P.box(0.6, 0.38, 0.04, std(0x1d1e20), 0.01), 1.15, 0.5, 0.1);
  const fe = screen(0.54, 0.32); add(fe, 1.15, 0.5, 0.122);
  fe.draw((g, W, H) => {
    g.fillStyle = hx(0xf4f5f6); g.fillRect(0, 0, W, H); g.fillStyle = hx(0x102364); g.fillRect(0, 0, W, H * 0.16);
    g.fillStyle = hx(0xffffff); fitText(g, W, 'AHU-1  operator', 0.1, H, true, H * 0.12, W * 0.04);
    g.fillStyle = hx(0x1a1a1a); fitText(g, W * 0.5, 'Return RH  60 %', 0.11, H, true, H * 0.34, W * 0.04); fitText(g, W * 0.5, 'OA damper  6.0 V  50 %', 0.11, H, true, H * 0.5, W * 0.04);
    g.strokeStyle = hx(0xd2181f); g.lineWidth = 5; g.beginPath();
    for (let i = 0; i <= 96; i++) { const x = W * 0.05 + i / 96 * W * 0.9, y = H * 0.82 - (Math.sin(i / 96 * Math.PI * 2 - 1.2) * 0.08 + 0.05) * H; i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke(); g.fillStyle = hx(0x625d58); fitText(g, W, 'trend: 15 min samples, 35 040 per year', 0.07, H, false, H * 0.97, W * 0.04);
  });
  Lb('AHU controller', V(-0.3, 1.64, 0.22)); Lb('boiler controller', V(-0.85, 0.55, 0.3)); Lb('VAV controllers', V(0.15, 1.08, 0.1));
  Lb('BACnet trunk', V(0.55, 1.2, 0.3), 'lo'); Lb('supervisory controller', V(0.8, 0.4, -0.15), 'hi'); Lb('front end, by access level', V(1.15, 0.78, 0.1));
  const show = () => {};
  const SC = {
    camera: { pos: [0.55, 1.55, 2.75], target: [0.25, 0.78, 0.05], fov: 46 },
    floorY: 0, minDistance: 0.5, modes: [],
    setMode() {}, settle() {}, update() {}, info: {},
  };
  show();
  return SC;
}
