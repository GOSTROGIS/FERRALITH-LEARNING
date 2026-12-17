// A job site at a rooftop unit, Level 4 D1 and D2, from the 2024 Red Seal Occupational Standard task A-3.
// The people a mechanic communicates with stand around the unit: client, electrician, supplier and inspector. The
// mentoring modes move the mentor from demonstrating, to beside the apprentice (guided), to nearby (limited
// independence), to checking the result (full independence).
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
  add(P.box(3.0, 0.04, 2.0, std(0x55585e, { roughness: 0.9 }), 0.006), 0, 0.02, 0);
  add(P.box(0.9, 0.55, 0.6, std(0xb8bdc2, { metalness: 0.4 }), 0.02), 0, 0.32, -0.2);
  add(P.box(0.3, 0.2, 0.02, std(0x2a2c30), 0.004), 0.15, 0.32, 0.105);
  Lb('rooftop unit', V(0, 0.72, -0.2), 'lo');
  const person = (c, hat) => { const g = new THREE.Group(); scene.add(g);
    add(P.cyl(0.045, 0.3, std(0x4a4e54), 12), 0, 0.15, 0, g); add(P.box(0.15, 0.22, 0.09, std(c), 0.02), 0, 0.41, 0, g);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), std(0x8a5a3c)); hd.position.y = 0.58; g.add(hd);
    if (hat) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.057, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(hat)); h.position.y = 0.595; g.add(h); }
    return g; };
  const others = [[person(0x16338c, null), -0.95, 0.35, 'client'], [person(0xffbc00, 0x1a1a1a), 0.95, 0.35, 'electrician'], [person(0x286864, null), -1.1, -0.5, 'supplier'], [person(0x4a4e54, 0xffffff), 1.1, -0.5, 'inspector (AHJ)']];
  const oLb = others.map(([g, x, z, n]) => { g.position.set(x, 0.04, z); return Lb(n, V(x, 0.78, z), 'lo'); });
  const mentor = person(0xd2181f, 0xffffff), appr = person(0x247853, 0xffbc00);
  const lMe = Lb('mentor', V(0, 0.8, 0)), lAp = Lb('apprentice', V(0, 0.8, 0));
  const torch = add(P.cyl(0.012, 0.18, std(0xffbc00, { metalness: 0.6 }), 12), 0, 0.4, 0.2); torch.rotation.z = 1.2;
  const lM = Lb('', V(0, 1.05, -0.2), 'lo');
  const POS = { people: [[-0.35, 0.45], [0.35, 0.45]], demonstrate: [[0.12, 0.25], [-0.25, 0.5]], guided: [[-0.12, 0.42], [0.1, 0.25]], limited: [[-0.6, 0.6], [0.1, 0.25]], full: [[-1.0, 0.85], [0.1, 0.25]] };
  const TXT = { people: 'the people on a job: client, other trades, supplier, inspector. Each needs something different from you',
    demonstrate: 'demonstrate: state the objective, then explain, show, encourage and follow up',
    guided: 'guided practice: the apprentice does the task with the mentor beside them',
    limited: 'limited independence: the apprentice works, the mentor is nearby to help',
    full: 'full independence: the apprentice works alone, the mentor checks the result and gives feedback' };
  let mode = 'people';
  const show = () => {
    const pp = mode === 'people'; others.forEach(([g]) => g.visible = pp); oLb.forEach(l => l.visible = pp);
    const [m, a] = POS[mode]; mentor.position.set(m[0], 0.04, m[1]); appr.position.set(a[0], 0.04, a[1]);
    lMe.position.set(m[0], 0.8, m[1]); lAp.position.set(a[0], 0.8, a[1]);
    const hands = mode === 'demonstrate' ? m : a; torch.position.set(hands[0] + 0.1, 0.42, hands[1] - 0.05); torch.visible = !pp;
    lM.setText(TXT[mode]);
  };
  const SC = {
    camera: { pos: [0.0, 1.3, 2.3], target: [0.0, 0.35, 0.0], fov: 46 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'people', label: 'People on the job' }, { id: 'demonstrate', label: 'Demonstrate' }, { id: 'guided', label: 'Guided' }, { id: 'limited', label: 'Limited independence' }, { id: 'full', label: 'Full independence' }],
    setMode(id) { mode = id; show(); },
    settle() {}, update() {}, info: {},
  };
  show();
  return SC;
}
