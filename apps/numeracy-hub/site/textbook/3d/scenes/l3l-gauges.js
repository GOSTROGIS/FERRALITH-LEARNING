// Diagnosing a split system from its readings, Level 3 L2, worked example 1. A condensing unit with a digital
// analyzer on the suction and liquid lines and clamp probes on both lines. Modes show a normal charge, the undercharge
// of worked example 1, and a liquid line restriction at the filter drier.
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
  add(P.box(0.7, 0.6, 0.7, std(0xb8bdc2, { metalness: 0.4, roughness: 0.5 }), 0.01), 0.45, 0.33, -0.1);
  const comp = P.hermeticCompressor({ h: 0.3, r: 0.09 }); comp.position.set(0.3, 0.04, 0.3); scene.add(comp);
  pipe([V(0.1, 0.12, 0.25), V(-0.2, 0.12, 0.25), V(-0.6, 0.12, 0.25)], 0x16338c, 0.022);
  pipe([V(0.1, 0.08, 0.32), V(-0.2, 0.08, 0.32), V(-0.6, 0.08, 0.32)], 0xd2181f, 0.012);
  Lb('suction line', V(-0.55, 0.2, 0.2), 'lo'); Lb('liquid line', V(-0.55, 0.0, 0.4), 'lo');
  const drier = add(P.cyl(0.03, 0.14, std(0x1a1a1a, { metalness: 0.3 }), 16), -0.15, 0.08, 0.32); drier.rotation.z = Math.PI / 2;
  Lb('filter drier', V(-0.15, 0.02, 0.45), 'lo');
  const frost = add(P.cyl(0.018, 0.2, std(0xffffff, { roughness: 1, transparent: true, opacity: 0.8 }), 16), -0.33, 0.08, 0.32); frost.rotation.z = Math.PI / 2;
  [[-0.05, 0.12, 0.25], [-0.05, 0.08, 0.32]].forEach(p => add(P.box(0.04, 0.05, 0.04, std(0xffbc00), 0.006), p[0], p[1], p[2]));
  add(P.box(0.42, 0.3, 0.05, std(0x2a2c30), 0.012), -0.55, 0.5, 0.35).rotation.x = -0.25;
  const scr = screen(0.38, 0.25); scr.rotation.x = -0.25; add(scr, -0.55, 0.5, 0.38);
  Lb('digital analyzer', V(-0.55, 0.72, 0.35));
  const lM = Lb('', V(0.0, 1.0, 0), 'lo');
  let mode = 'under';
  const DATA = { normal: ['NORMAL', '820', '4.6', '12.0', '7.4', '2700', '46.0', '38.0', '8.0', '#7dff9a', 'normal charge: superheat and subcooling at the targets'],
              under: ['UNDERCHARGE', '650', '-1.9', '18.0', '19.9', '2450', '42.1', '40.9', '1.2', '#ff6b6b', 'undercharge: high superheat, low subcooling. Find the leak before adding refrigerant'],
              restrict: ['RESTRICTION', '640', '-2.3', '17.0', '19.3', '2700', '46.0', '33.0', '13.0', '#ffbc00', 'restriction: high superheat with high subcooling, cold drier outlet'] };
  const show = () => {
    const d = DATA[mode]; frost.visible = mode === 'restrict';
    scr.draw((g, W, H) => { g.fillStyle = '#0b1a10'; g.fillRect(0, 0, W, H); g.fillStyle = d[9]; fitText(g, W, d[0], 0.13, H, true, H * 0.15, W / 2, 'center');
      g.fillStyle = '#5aa9ff'; fitText(g, W * 0.48, 'SUCTION ' + d[1] + ' kPa', 0.08, H, true, H * 0.33, W * 0.25, 'center');
      fitText(g, W * 0.48, 'dew ' + d[2] + ' line ' + d[3], 0.07, H, false, H * 0.48, W * 0.25, 'center');
      fitText(g, W * 0.48, 'SH ' + d[4] + ' K', 0.13, H, true, H * 0.72, W * 0.25, 'center');
      g.fillStyle = '#ff8a8a'; fitText(g, W * 0.48, 'LIQUID ' + d[5] + ' kPa', 0.08, H, true, H * 0.33, W * 0.75, 'center');
      fitText(g, W * 0.48, 'bub ' + d[6] + ' line ' + d[7], 0.07, H, false, H * 0.48, W * 0.75, 'center');
      fitText(g, W * 0.48, 'SC ' + d[8] + ' K', 0.13, H, true, H * 0.72, W * 0.75, 'center');
      g.fillStyle = '#cccccc'; fitText(g, W, 'R-410A, kPa(g), °C', 0.06, H, false, H * 0.93, W / 2, 'center'); });
    lM.setText(d[10]);
  };
  const SC = {
    camera: { pos: [-0.2, 1.0, 1.8], target: [-0.1, 0.35, 0.1], fov: 48 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'normal', label: 'Normal' }, { id: 'under', label: 'Undercharge' }, { id: 'restrict', label: 'Restriction' }],
    setMode(id) { mode = id; show(); },
    settle() {}, update() {}, info: {},
  };
  show();
  return SC;
}
