// A refrigeration machinery room, Level 4 E4, with the CSA B52 detection requirements as summarized by ABSA. A chiller,
// a refrigerant detector placed low, an exhaust fan to outdoors, alarms inside and at the entrance, and fan switches
// inside and outside. Modes show normal operation and a leak, when the detector alarms and starts the ventilation.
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
  add(P.box(2.0, 0.04, 1.2, std(0xdde1e5), 0.004), 0, 0.045, 0);
  add(P.box(2.0, 0.9, 0.04, std(0xf4f5f6), 0.004), 0, 0.5, -0.6); add(P.box(0.04, 0.9, 1.2, std(0xf4f5f6), 0.004), -1.0, 0.5, 0);
  add(P.box(0.7, 0.45, 0.4, std(0x286864, { metalness: 0.4 }), 0.02), -0.4, 0.29, -0.25); Lb('chiller', V(-0.4, 0.62, -0.25));
  const det = add(P.box(0.1, 0.12, 0.05, std(0xffbc00), 0.01), 0.2, 0.15, -0.57); Lb('detector, low', V(0.2, 0.3, -0.55), 'lo');
  const fan = new THREE.Group(); add(fan, 0.6, 0.75, -0.56); for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.01), std(0x8a9096)); b.rotation.z = i * Math.PI / 2; b.position.set(Math.cos(i * Math.PI / 2) * 0.1, Math.sin(i * Math.PI / 2) * 0.1, 0); b.rotation.z = i * Math.PI / 2; fan.add(b); }
  Lb('exhaust fan to outdoors', V(0.6, 0.95, -0.56), 'lo');
  const a1 = add(P.cyl(0.04, 0.03, std(0x661111, { emissive: 0x000000 }), 16), -0.98, 0.8, 0.1); a1.rotation.z = Math.PI / 2; Lb('alarm inside', V(-0.9, 0.92, 0.1), 'lo');
  add(P.box(0.04, 0.6, 0.3, std(0x8a5a3c), 0.004), 1.0, 0.34, 0.3); Lb('door', V(1.0, 0.7, 0.3), 'lo');
  const a2 = add(P.cyl(0.04, 0.03, std(0x661111, { emissive: 0x000000 }), 16), 1.04, 0.75, 0.0); a2.rotation.z = Math.PI / 2; Lb('alarm at entrance', V(1.15, 0.88, 0.0), 'lo');
  const gas = P.airStream({ from: V(-0.4, 0.1, -0.05), to: V(0.6, 0.75, -0.5), spread: [0.25, 0.05], n: 60, color: 0x9a7bd8, size: 0.014, speed: 0.3 }); scene.add(gas);
  const ds = screen(0.08, 0.05); add(ds, 0.2, 0.16, -0.544);
  const lM = Lb('', V(0, 1.15, -0.3), 'lo');
  let mode = 'normal', t = 0;
  const show = () => { const l = mode === 'leak'; gas.visible = l;
    [a1, a2].forEach(a => { a.material.emissive.setHex(l ? 0xff2020 : 0x000000); a.material.color.setHex(l ? 0xff2020 : 0x661111); });
    ds.draw((g, W, H) => { g.fillStyle = l ? '#3a0b0b' : '#0b1a10'; g.fillRect(0, 0, W, H); g.fillStyle = l ? '#ff6b6b' : '#7dff9a'; fitText(g, W, l ? 'ALARM' : 'OK', 0.6, H, true, H * 0.72, W / 2, 'center'); });
    lM.setText(l ? 'leak: refrigerant collects low, the detector actuates at not more than the OEL, sounds the alarms and starts the exhaust fan' : 'normal: the detector watches the air low in the room, the fan runs at its normal ventilation rate'); };
  const SC = { camera: { pos: [0.3, 1.3, 2.1], target: [0.0, 0.35, -0.1], fov: 46 }, floorY: 0, minDistance: 0.5,
    modes: [{ id: 'normal', label: 'Normal' }, { id: 'leak', label: 'Leak' }],
    setMode(id) { mode = id; show(); }, settle() { for (let i = 0; i < 40; i++) gas.userData.update(0.05); }, update(dt) { t += dt; fan.rotation.z += dt * (mode === 'leak' ? 14 : 3); gas.userData.update(dt); }, info: {} };
  show();
  return SC;
}
