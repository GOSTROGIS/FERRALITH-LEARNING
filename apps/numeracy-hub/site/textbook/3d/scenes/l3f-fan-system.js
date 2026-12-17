// A VAV air handling system with an economizer, Level 3 F1, worked example 2. Outdoor, return and relief dampers,
// filter, coils, supply fan on a VFD, a duct static pressure sensor two thirds down the main duct, three VAV boxes,
// and a return fan. The drive display shows 1150 L/s at 331 Pa, power 1.52 times. Example values.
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
  const sheet = std(0xb8bdc2, { metalness: 0.5 });
  add(P.box(1.4, 0.5, 0.5, sheet, 0.01), -0.6, 0.3, -0.3);
  const bl = P.blower({ r: 0.14, w: 0.25 }); bl.position.set(-0.15, 0.3, -0.3); scene.add(bl);
  add(P.box(1.6, 0.25, 0.25, sheet, 0.006), 0.75, 0.42, -0.3);
  for (let i = 0; i < 3; i++) { const x = 0.25 + i * 0.5; add(P.box(0.25, 0.18, 0.2, std(0xffbc00), 0.008), x, 0.42, 0.05); add(P.box(0.15, 0.1, 0.2, sheet, 0.004), x, 0.42, -0.1); Lb('VAV ' + (i + 1), V(x, 0.62, 0.05)); }
  add(new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), glow(0xffbc00)), 1.05, 0.58, -0.3);
  Lb('duct static sensor', V(1.05, 0.8, -0.3), 'hi');
  add(P.box(0.6, 0.2, 0.2, sheet, 0.006), -0.6, 0.65, 0.25);
  const rf = add(P.cyl(0.1, 0.15, std(0x16338c), 24), -0.1, 0.65, 0.25); rf.rotation.z = Math.PI / 2;
  Lb('return fan', V(-0.1, 0.85, 0.25), 'lo');
  for (const [x, z, n] of [[-1.25, -0.3, 'outdoor air damper'], [-1.0, 0.25, 'relief damper']]) { add(P.box(0.04, 0.3, 0.3, std(0x6c7075), 0.004), x, 0.4, z); Lb(n, V(x, 0.7, z)); }
  add(P.box(0.25, 0.3, 0.12, std(0x2a2c30), 0.01), -0.15, 0.75, -0.55);
  const d = screen(0.2, 0.16); add(d, -0.15, 0.78, -0.489);
  d.draw((g, W, H) => { g.fillStyle = hx(0x102364); g.fillRect(0, 0, W, H); g.fillStyle = hx(0xffffff); fitText(g, W, '1150 L/s', 0.28, H, true, H * 0.33, W / 2, 'center'); g.fillStyle = hx(0x9fd3ff); fitText(g, W, '331 Pa', 0.24, H, true, H * 0.64, W / 2, 'center'); g.fillStyle = hx(0xffbc00); fitText(g, W, 'power × 1.52', 0.18, H, false, H * 0.9, W / 2, 'center'); });
  Lb('supply fan on VFD', V(-0.15, 0.55, -0.3), 'lo');
  const air = P.airStream({ from: V(-0.05, 0.42, -0.3), to: V(1.5, 0.42, -0.3), spread: [0.18, 0.18], n: 80, color: 0x5aa9ff, size: 0.01, speed: 0.5 }); scene.add(air);
  const show = () => {};
  const SC = {
    camera: { pos: [0.3, 1.6, 2.4], target: [0.1, 0.4, -0.1], fov: 46 },
    floorY: 0, minDistance: 0.5, modes: [],
    setMode() {}, settle() { for (let i = 0; i < 40; i++) air.userData.update(0.05); }, update(dt) { bl.userData.spin(dt, 300); rf.rotation.y += dt * 10; air.userData.update(dt); }, info: {},
  };
  show();
  return SC;
}
