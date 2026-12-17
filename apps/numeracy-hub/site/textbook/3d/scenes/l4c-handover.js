// Handing a finished job to the owner, Level 4 C5. A commissioned rooftop unit with its tag and logbook, and the
// handover package on a table: commissioning report, as-built drawings, operator manuals, warranty and maintenance log.
// Modes show the package and the walk-through at the unit's disconnect and controls.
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
  const unit = add(P.box(0.9, 0.55, 0.6, std(0xb8bdc2, { metalness: 0.4 }), 0.02), -0.6, 0.32, -0.2);
  Lb('commissioned unit', V(-0.6, 0.72, -0.2));
  const tag = add(P.box(0.14, 0.09, 0.005, std(0xffbc00), 0.002), -0.35, 0.4, 0.105);
  Lb('start-up tag and logbook', V(-0.3, 0.52, 0.15), 'lo');
  add(P.box(0.18, 0.24, 0.1, std(0x6c7075), 0.01), -1.2, 0.3, 0.1); add(P.box(0.03, 0.1, 0.03, std(0xd2181f), 0.004), -1.09, 0.32, 0.1); Lb('disconnect', V(-1.2, 0.5, 0.1), 'lo');
  add(P.box(0.9, 0.04, 0.6, std(0x8a5a3c), 0.006), 0.6, 0.42, 0.1); [[0.2, -0.15], [1.0, -0.15], [0.2, 0.35], [1.0, 0.35]].forEach(([x, z]) => add(P.box(0.04, 0.4, 0.04, std(0x5a3a28), 0.004), x, 0.22, z));
  [[0.6, 0.42], [0.25, 0.42], [0.95, 0.42], [0.25, -0.22], [0.95, -0.22]].forEach(([x, h]) => {});
  const docs = [['commissioning report', 0.32, -0.05, 0xffffff], ['as-built drawings', 0.62, -0.05, 0xdde8ff], ['operator manuals', 0.92, -0.05, 0x16338c], ['warranty', 0.32, 0.25, 0xfff8e6], ['maintenance log', 0.62, 0.25, 0xd2181f], ['customer checklist', 0.92, 0.25, 0xe8f3ea]];
  const items = docs.map(([n, x, z, c]) => { const d = add(P.box(0.24, 0.03, 0.18, std(c), 0.004), x, 0.455, z + 0.1); Lb(n, V(x, 0.62, z + 0.1), 'lo'); return d; });
  const person = new THREE.Group(); add(person, -0.15, 0, 0.45);
  add(P.cyl(0.05, 0.3, std(0x4a4e54), 12), 0, 0.15, 0, person); add(P.box(0.16, 0.24, 0.09, std(0xffbc00), 0.02), 0, 0.42, 0, person); const hd = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), std(0x8a5a3c)); hd.position.set(0, 0.6, 0); person.add(hd); const hat = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(0xffffff)); hat.position.set(0, 0.615, 0); person.add(hat);
  const lP = Lb('', V(-0.15, 0.8, 0.45), 'lo');
  const lM = Lb('', V(0.0, 0.95, -0.2), 'lo');
  let mode = 'docs', t = 0;
  const show = () => { const w = mode === 'walk'; person.visible = w; lP.setText(w ? 'owner walk-through' : '');
    lM.setText(w ? 'walk-through at the equipment: the disconnect, the controls and setpoints, alarms, and who to call' : 'the handover package: commissioning report, as-built drawings, manuals, warranty, maintenance log and checklist'); };
  const SC = {
    camera: { pos: [0.1, 1.2, 2.0], target: [0.1, 0.35, 0.05], fov: 46 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'docs', label: 'Handover package' }, { id: 'walk', label: 'Walk-through' }],
    setMode(id) { mode = id; show(); },
    settle() {}, update(dt) { t += dt; items.forEach((d, i) => { d.position.y = 0.455 + (mode === 'docs' ? 0.01 * Math.sin(t * 2 + i) + 0.01 : 0); }); }, info: {},
  };
  show();
  return SC;
}
