// A wet rotor circulator cut open, Level 3 F4, worked example 6. Water enters the eye of the impeller, is flung outward by
// the curved vanes, and the volute turns its speed into pressure. The display shows the duty: 0.65 L/s at 30 kPa,
// about 20 W hydraulic and 56 W at the shaft. Example values.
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
  const body = std(0x9aa0a6, { metalness: 0.6, roughness: 0.35, side: THREE.DoubleSide });
  const vol = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.16, 48, 1, true, 0, Math.PI * 1.5), body); vol.rotation.x = Math.PI / 2; add(vol, 0, 0.5, 0);
  add(new THREE.Mesh(new THREE.CircleGeometry(0.32, 48), body), 0, 0.5, -0.08);
  const imp = new THREE.Group(); add(imp, 0, 0.5, 0);
  for (let i = 0; i < 7; i++) { const v = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.012, 0.12), std(0xb87333, { metalness: 0.6 })); const a = i / 7 * Math.PI * 2; v.position.set(Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0); v.rotation.z = a + 0.6; imp.add(v); }
  imp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.14, 20), std(0x4a4e54)).rotateX(Math.PI / 2));
  const inlet = add(P.cyl(0.06, 0.12, std(0xb87333, { metalness: 0.7, transparent: true, opacity: 0.45 }), 24), 0, 0.5, 0.14); inlet.rotation.x = Math.PI / 2;
  const outlet = add(P.cyl(0.06, 0.5, std(0xb87333, { metalness: 0.7 }), 24), 0.45, 0.82, 0); outlet.rotation.z = Math.PI / 2;
  add(P.cyl(0.14, 0.3, std(0x16338c), 30), 0, 0.5, -0.25).rotation.x = Math.PI / 2;
  const d = screen(0.3, 0.18); add(P.box(0.34, 0.22, 0.04, std(0x2a2c30), 0.01), -0.7, 0.65, -0.2); add(d, -0.7, 0.65, -0.178);
  d.draw((g, W, H) => { g.fillStyle = hx(0x102364); g.fillRect(0, 0, W, H); g.fillStyle = hx(0xffffff); fitText(g, W, '0.65 L/s  30 kPa', 0.26, H, true, H * 0.38, W / 2, 'center'); g.fillStyle = hx(0x9fd3ff); fitText(g, W, '19.5 W hydraulic, 55.8 W shaft', 0.16, H, false, H * 0.78, W / 2, 'center'); });
  const wIn = P.airStream({ from: V(0, 0.5, 0.45), to: V(0, 0.5, 0.05), spread: [0.06, 0.06], n: 30, color: 0x5aa9ff, size: 0.012, speed: 0.3 }); scene.add(wIn);
  const wOut = P.airStream({ from: V(0.25, 0.8, 0), to: V(0.7, 0.82, 0), spread: [0.06, 0.06], n: 30, color: 0x16338c, size: 0.012, speed: 0.6 }); scene.add(wOut);
  Lb('eye: water enters', V(0, 0.5, 0.48), 'lo'); Lb('impeller vanes fling water out', V(-0.15, 0.85, 0.1)); Lb('volute turns speed into pressure', V(0.3, 0.25, 0.1), 'hi'); Lb('ECM wet rotor motor', V(0, 0.75, -0.3));
  const show = () => {};
  const SC = {
    camera: { pos: [0.75, 1.0, 1.35], target: [0.05, 0.55, -0.05], fov: 44 },
    floorY: 0, minDistance: 0.4, modes: [],
    setMode() {}, settle() { for (let i = 0; i < 40; i++) { wIn.userData.update(0.05); wOut.userData.update(0.05); } }, update(dt) { imp.rotation.z -= dt * 6; wIn.userData.update(dt); wOut.userData.update(dt); }, info: {},
  };
  show();
  return SC;
}
