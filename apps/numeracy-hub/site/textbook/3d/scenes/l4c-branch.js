// A motor branch circuit, Level 4 C3, worked examples 1 and 2, rules from CSA C22.1:24 Section 28. A fused disconnect,
// conductors in a raceway, a starter with its overload relay, and the load. Modes switch the load between a pump motor
// sized from Table 45 and a hermetic compressor whose overload is set from its marked rated load current.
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
  add(P.box(2.4, 1.0, 0.04, std(0xe8eaed), 0.01), 0, 0.55, -0.4);
  const disc = add(P.box(0.32, 0.42, 0.16, std(0x8a9096, { metalness: 0.5 }), 0.015), -0.85, 0.6, -0.3);
  const handle = add(P.box(0.04, 0.16, 0.04, std(0xd2181f), 0.006), -0.66, 0.62, -0.3);
  [-0.92, -0.85, -0.78].forEach(x => add(P.cyl(0.02, 0.1, std(0xb87333, { metalness: 0.7 }), 12), x, 0.6, -0.2));
  Lb('fused disconnect: overcurrent, Table 29', V(-0.85, 0.92, -0.3));
  wire([V(-0.69, 0.6, -0.33), V(-0.2, 0.6, -0.33)], 0x6c7075, 0.025);
  const lC = Lb('', V(-0.45, 0.72, -0.3), 'lo');
  const st = add(P.box(0.3, 0.4, 0.14, std(0x2a2c30), 0.015), 0.0, 0.6, -0.31);
  add(P.box(0.22, 0.12, 0.03, std(0xb8bdc2), 0.004), 0.0, 0.68, -0.22);
  const ol = add(P.box(0.22, 0.08, 0.03, std(0xd2181f), 0.004), 0.0, 0.52, -0.22);
  const ols = screen(0.18, 0.06); add(ols, 0.0, 0.52, -0.204);
  Lb('starter: contactor and overload relay', V(0.0, 0.9, -0.3));
  wire([V(0.15, 0.6, -0.33), V(0.45, 0.6, -0.33), V(0.45, 0.3, -0.33)], 0x6c7075, 0.025);
  const mot = new THREE.Group(); add(mot, 0.75, 0, 0.1);
  const m1 = add(P.cyl(0.18, 0.42, std(0x286864, { metalness: 0.4 }), 28), 0, 0.22, 0, mot); m1.rotation.z = Math.PI / 2;
  add(P.cyl(0.025, 0.2, std(0xb8bdc2, { metalness: 0.8 }), 12), 0.3, 0.22, 0, mot).rotation.z = Math.PI / 2;
  const comp = P.hermeticCompressor({ h: 0.42, r: 0.15 }); comp.position.set(0.75, 0.04, 0.1); scene.add(comp);
  const plate = screen(0.24, 0.1); add(plate, 0.75, 0.5, 0.3);
  const lL = Lb('', V(0.75, 0.62, 0.15));
  const lM = Lb('', V(0.0, 1.25, -0.3), 'lo');
  let mode = 'motor';
  const show = () => {
    const m = mode === 'motor'; mot.visible = m; comp.visible = !m;
    lL.setText(m ? 'pump motor 5 hp 230 V, SF 1.15' : 'hermetic compressor, RLA 18.6 A');
    lC.setText(m ? 'conductors: 1.25 × 28 = 35 A' : 'conductors: sized by the motor-compressor rules');
    plate.draw((g, W, H) => { g.fillStyle = '#e8eaed'; g.fillRect(0, 0, W, H); g.fillStyle = '#1A1512'; fitText(g, W, m ? 'FLA 26 A  SF 1.15' : 'RLA 18.6 A', 0.42, H, true, H * 0.62, W / 2, 'center'); });
    ols.draw((g, W, H) => { g.fillStyle = '#C25A2C'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffffff'; fitText(g, W, m ? 'OL max 32.5 A' : 'OL relay max 26.0 A', 0.6, H, true, H * 0.72, W / 2, 'center'); });
    lM.setText(m ? 'pump motor: conductors from Table 45 (28 A × 1.25), overload 125% of nameplate 26 A = 32.5 A (Rule 28-306)' : 'compressor: overload relay not more than 140% of RLA 18.6 A = 26.0 A, a fuse as overload not more than 125% (Rule 28-710)');
  };
  const SC = {
    camera: { pos: [0.0, 1.1, 2.1], target: [0.0, 0.5, -0.1], fov: 46 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'motor', label: 'Pump motor' }, { id: 'compressor', label: 'Hermetic compressor' }],
    setMode(id) { mode = id; show(); },
    settle() {}, update() {}, info: {},
  };
  show();
  return SC;
}
