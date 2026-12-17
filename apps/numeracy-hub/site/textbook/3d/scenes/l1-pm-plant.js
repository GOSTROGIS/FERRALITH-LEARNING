// A small refrigeration plant on a pad, Level 1 L1 preventive maintenance. Task lists paraphrased from
// Power Engineering 4th Class, Part B, Book 4, chapter 127 (Preventive Maintenance). The layout is a
// generic illustration: compressor with oil sight glass and oil gauge, air-cooled condenser coil with a
// filter rack, belt-driven fan, motor and pump on a coupling, and a starter panel.
// Modes: weekly, monthly, semi (semi-annual), annual. Each mode lights the parts its checks cover.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const m = P.mats();
  const at = (o, x, y, z) => { o.position.set(x, y, z); scene.add(o); return o; };

  at(P.box(1.9, 0.06, 1.1, m.cabinet, 0.01), 0, -0.03, 0);

  // compressor, sight glass, oil gauge on a bracket
  const comp = P.hermeticCompressor({ h: 0.38, r: 0.14 }); at(comp, -0.55, 0, -0.05);
  const glass = P.cyl(0.026, 0.014, m.chrome); glass.rotation.x = Math.PI / 2; at(glass, -0.55, 0.14, 0.095);
  const lens = P.cyl(0.018, 0.016, new THREE.MeshStandardMaterial({ color: 0xd9a030, roughness: 0.2, metalness: 0.1 })); lens.rotation.x = Math.PI / 2; at(lens, -0.55, 0.14, 0.098);
  at(P.box(0.02, 0.3, 0.02, m.steel), -0.3, 0.15, 0.1);
  const g = P.gauge({ kind: 'low', r: 0.045 }); at(g, -0.3, 0.34, 0.12);

  // condenser coil and filter rack
  const coil = P.finCoil({ w: 0.62, h: 0.42, d: 0.07, rows: 2, passes: 8 }); at(coil, 0.3, 0.06, -0.38);
  at(P.box(0.66, 0.46, 0.03, m.galv), 0.3, 0.27, -0.29).material = m.galv;
  const filt = P.box(0.6, 0.4, 0.02, m.whitePlastic, 0.002); at(filt, 0.3, 0.27, -0.27);

  // belt drive: motor pulley low, fan pulley high, belt loop in the y-z plane
  const motor = P.cyl(0.07, 0.18, m.bluePaint); motor.rotation.z = Math.PI / 2; at(motor, 0.72, 0.1, 0.18);
  const p1 = P.cyl(0.035, 0.025, m.steel); p1.rotation.z = Math.PI / 2; at(p1, 0.84, 0.1, 0.18);
  const p2 = P.cyl(0.08, 0.025, m.steel); p2.rotation.z = Math.PI / 2; at(p2, 0.84, 0.42, 0.18);
  [0.36, 0.48].forEach(y => at(P.box(0.06, 0.05, 0.08, m.charcoal), 0.76, y, 0.18));
  at(P.box(0.03, 0.5, 0.03, m.steel), 0.7, 0.25, 0.18);
  const pts = [];
  for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 + Math.PI * i / 16; pts.push(V(0.84, 0.42 + Math.sin(a) * 0.082, 0.18 + Math.cos(a) * 0.082)); }
  for (let i = 0; i <= 16; i++) { const a = Math.PI / 2 + Math.PI * i / 16; pts.push(V(0.84, 0.1 + Math.sin(a) * 0.037, 0.18 + Math.cos(a) * 0.037)); }
  pts.push(pts[0].clone());
  scene.add(P.tube(pts, 0.007, m.rubber, { bend: 0.002 }));

  // pump set: motor, coupling, pump with gland
  const pm = P.cyl(0.065, 0.2, m.greenPaint); pm.rotation.z = Math.PI / 2; at(pm, -0.12, 0.08, 0.32);
  const cp = P.cyl(0.035, 0.05, m.charcoal); cp.rotation.z = Math.PI / 2; at(cp, 0.005, 0.08, 0.32);
  const pb = P.cyl(0.075, 0.12, m.redPaint); pb.rotation.z = Math.PI / 2; at(pb, 0.12, 0.08, 0.32);
  const gl = P.cyl(0.03, 0.025, m.brass); gl.rotation.z = Math.PI / 2; at(gl, 0.045, 0.08, 0.32);

  // starter panel
  at(P.box(0.22, 0.3, 0.08, m.cabinet, 0.006), -0.78, 0.36, -0.38);
  const plate = P.decal(0.16, 0.05, (c2, w, h) => { c2.fillStyle = hx(0x1a1512); c2.font = 'bold ' + Math.round(h * 0.55) + 'px Arial'; c2.textAlign = 'center'; c2.fillText('STARTER', w / 2, h * 0.7); });
  at(plate, -0.78, 0.46, -0.335);
  at(P.box(0.02, 0.36, 0.02, m.steel), -0.78, 0.18, -0.38);

  // highlight boxes
  const hl = (x, y, z, w, h, d, col) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.22, depthWrite: false }));
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), new THREE.LineBasicMaterial({ color: col }));
    mesh.add(edge); at(mesh, x, y, z); mesh.visible = false; return mesh;
  };
  const COL = { weekly: 0x16338c, monthly: 0x286864, semi: 0xbf8d00, annual: 0xd2181f };
  const T = {
    weekly: [[[-0.55, 0.14, 0.1, 0.1, 0.08, 0.06], 'oil level at sight glass', [-0.55, 0.06, 0.2]],
             [[-0.3, 0.34, 0.12, 0.13, 0.13, 0.06], 'oil pressure, net vs suction', [-0.3, 0.46, 0.14]],
             [[0.3, 0.27, -0.27, 0.66, 0.46, 0.06], 'air filters, screens', [0.3, 0.55, -0.27]]],
    monthly: [[[0.78, 0.42, 0.18, 0.16, 0.2, 0.2], 'fan bearings, do not over grease', [0.78, 0.6, 0.2]],
              [[0.84, 0.26, 0.18, 0.06, 0.48, 0.2], 'V-belt tension and alignment', [0.95, 0.26, 0.3]],
              [[0.045, 0.08, 0.32, 0.06, 0.1, 0.1], 'pump packing gland', [0.06, 0.2, 0.4]]],
    semi: [[[0.005, 0.08, 0.32, 0.08, 0.11, 0.11], 'pump coupling', [0.0, 0.2, 0.42]],
           [[-0.3, 0.34, 0.12, 0.13, 0.13, 0.06], 'test low oil pressure cutout', [-0.3, 0.46, 0.14]],
           [[-0.78, 0.36, -0.38, 0.26, 0.34, 0.12], 'test high pressure cutout', [-0.78, 0.56, -0.34]]],
    annual: [[[-0.78, 0.36, -0.38, 0.26, 0.34, 0.12], 'starters and contactors', [-0.78, 0.56, -0.34]],
             [[0.72, 0.1, 0.18, 0.22, 0.16, 0.16], 'service motors', [0.66, 0.24, 0.32]],
             [[0.3, 0.27, -0.32, 0.68, 0.48, 0.17], 'clean condenser surfaces', [0.3, 0.55, -0.4]],
             [[0.84, 0.26, 0.18, 0.06, 0.48, 0.2], 'replace worn belts', [0.95, 0.26, 0.3]]],
  };
  const items = [];
  Object.entries(T).forEach(([md, list]) => list.forEach(([b, text, lp]) => {
    const box = hl(...b, COL[md]);
    const l = ctx.label(text, V(...lp), { cls: md === 'annual' ? 'hi' : 'lo' });
    items.push({ md, box, l });
  }));
  const TITLE = { weekly: 'Weekly checks', monthly: 'Monthly checks', semi: 'Semi-annual checks', annual: 'Annual checks' };
  const lT = ctx.label('', V(0, 0.75, -0.2));
  let mode = 'weekly';
  const pose = () => { items.forEach(it => { const on = it.md === mode; it.box.visible = on; it.l.visible = on; }); lT.setText(TITLE[mode]); };
  pose();

  return {
    camera: { pos: [0.25, 1.15, 1.75], target: [0.05, 0.2, -0.02], fov: 40 },
    modes: [{ id: 'weekly', label: 'Weekly' }, { id: 'monthly', label: 'Monthly' }, { id: 'semi', label: 'Semi-annual' }, { id: 'annual', label: 'Annual' }],
    setMode(id) { mode = id; pose(); },
    update() {},
    settle() { pose(); },
    info: {},
  };
}
