// Condensate drainage, Level 3 G2, worked example 3. An air handler above a ceiling on a secondary pan, with a trap
// and a drain sloped at least 1 in 100 over a 12 m run (the slope is drawn steeper so it shows). Modes: gravity
// drain to a floor drain, and a condensate pump with its float safety switch lifting to a higher drain.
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
  const cu = std(0xb87333, { metalness: 0.75, roughness: 0.35 }), galv = std(0xb8bdc2, { metalness: 0.6, roughness: 0.4 }), redM = std(0xb5141b), blueM = std(0x16338c);
  const pipe = (pts, c, r) => { const t = P.tube(pts, r || 0.02, std(c, { metalness: 0.6, roughness: 0.4 })); scene.add(t); return t; };
  add(P.box(2.9, 0.03, 0.9, std(0xf4f5f6, { transparent: true, opacity: 0.35 }), 0.002), 0, 0.72, 0);
  Lb('ceiling', V(-1.35, 0.76, 0.4), 'lo');
  add(P.box(0.6, 0.04, 0.5, std(0x8a9096, { metalness: 0.4 }), 0.004), -1.0, 0.95, 0);
  const ahu = add(P.box(0.5, 0.35, 0.4, std(0xd8dadc), 0.02), -1.0, 1.15, 0);
  Lb('air handler on secondary pan', V(-1.0, 1.42, 0), 'hi');
  add(new THREE.Mesh(new THREE.SphereGeometry(0.025, 14, 10), glow(0xffbc00)), -0.72, 0.99, 0.2);
  Lb('overflow float switch', V(-0.72, 0.9, 0.35), 'lo');
  pipe([V(-0.75, 1.05, 0), V(-0.65, 1.05, 0), V(-0.65, 0.95, 0), V(-0.58, 0.95, 0), V(-0.58, 1.04, 0), V(-0.5, 1.04, 0)], 0xf4f5f6, 0.014);
  Lb('trap', V(-0.6, 0.86, 0.1), 'lo');
  const grav = new THREE.Group(), pump = new THREE.Group(); scene.add(grav); scene.add(pump);
  const gp = P.tube([V(-0.5, 1.04, 0), V(1.0, 0.94, 0), V(1.1, 0.94, 0), V(1.1, 0.06, 0)], 0.014, std(0xf4f5f6)); grav.add(gp);
  const fd = add(P.box(0.18, 0.02, 0.18, std(0x6c7075), 0.002), 1.1, 0.05, 0, grav);
  const gw = P.airStream({ from: V(-0.5, 1.04, 0), to: V(1.0, 0.94, 0), spread: [0.01, 0.01], n: 24, color: 0x5aa9ff, size: 0.012, speed: 0.3 }); grav.add(gw);
  const gw2 = P.airStream({ from: V(1.1, 0.92, 0), to: V(1.1, 0.08, 0), spread: [0.01, 0.01], n: 12, color: 0x5aa9ff, size: 0.012, speed: 0.4 }); grav.add(gw2);
  const pp = P.tube([V(-0.5, 1.04, 0), V(-0.4, 1.04, 0), V(-0.4, 0.14, 0)], 0.014, std(0xf4f5f6)); pump.add(pp);
  add(P.box(0.24, 0.16, 0.18, std(0x2a2c30), 0.01), -0.4, 0.12, 0, pump);
  add(new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 8), glow(0xd2181f)), -0.3, 0.2, 0.1, pump);
  const pr = P.tube([V(-0.3, 0.12, 0), V(-0.2, 0.12, 0), V(-0.2, 1.3, 0), V(1.1, 1.3, 0), V(1.1, 1.5, 0)], 0.008, std(0xf4f5f6)); pump.add(pr);
  add(P.box(0.12, 0.3, 0.12, std(0x6c7075), 0.004), 1.1, 1.6, 0, pump);
  const pw = P.airStream({ from: V(-0.2, 0.15, 0), to: V(-0.2, 1.28, 0), spread: [0.006, 0.006], n: 14, color: 0x5aa9ff, size: 0.01, speed: 0.4 }); pump.add(pw);
  const pw2 = P.airStream({ from: V(-0.2, 1.3, 0), to: V(1.1, 1.3, 0), spread: [0.006, 0.006], n: 24, color: 0x5aa9ff, size: 0.01, speed: 0.4 }); pump.add(pw2);
  const lM = Lb('', V(0.3, 1.75, 0), 'lo'), lS = Lb('', V(0.3, 0.82, 0.2));
  let mode = 'gravity';
  const all = [gw, gw2, pw, pw2];
  const show = () => {
    const g = mode === 'gravity';
    grav.visible = g; pump.visible = !g;
    lS.setText(g ? 'slope at least 1 in 100: 120 mm fall over 12 m' : 'condensate pump: at least 4.7 L/h and the lift, float switch stops the cooling');
    lM.setText(g ? 'gravity drain to the floor drain, 4.7 L/h (example values)' : 'no drain low enough: pump lifts to a higher drain');
  };
  const SC = {
    camera: { pos: [0.2, 1.6, 2.6], target: [0, 0.8, 0], fov: 46 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'gravity', label: 'Gravity drain' }, { id: 'pump', label: 'Condensate pump' }],
    setMode(id) { mode = id; show(); },
    settle() { for (let i = 0; i < 40; i++) all.forEach(a => a.userData.update(0.05)); }, update(dt) { all.forEach(a => a.userData.update(dt)); }, info: {},
  };
  show();
  return SC;
}
