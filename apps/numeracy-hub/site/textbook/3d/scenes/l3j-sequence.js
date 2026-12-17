// A furnace flame safeguard sequence, Level 3 J2. An induced draft furnace cut away: inducer, hot surface igniter,
// burners, flame rod and the ignition control with its status light. Modes step through prepurge, trial for ignition,
// run and lockout.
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
  const galv = std(0xb8bdc2, { metalness: 0.6, roughness: 0.4 });
  const pipe = (pts, c, r) => { const t = P.tube(pts, r || 0.02, std(c, { metalness: 0.6, roughness: 0.4 })); scene.add(t); return t; };
  const mkFlame = (r, h, c) => { const g = new THREE.Group(); const mm = (col, op) => new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide }); const o = new THREE.Mesh(new THREE.ConeGeometry(r, h, 20, 1, true), mm(0x4f8cff, 0.55)); o.position.y = h / 2; g.add(o); const i = new THREE.Mesh(new THREE.ConeGeometry(r * 0.55, h * 0.45, 16, 1, true), mm(0x1530c8, 0.9)); i.position.y = h * 0.225; g.add(i); const t = new THREE.Mesh(new THREE.ConeGeometry(r * 0.7, h * 0.35, 16, 1, true), mm(0xffa000, 0.85)); t.position.y = h * 0.8; g.add(t); g.userData = { o, i, t }; return g; };
  add(P.box(0.7, 0.9, 0.5, std(0xf4f5f6, { transparent: true, opacity: 0.3, depthWrite: false }), 0.01), 0, 0.5, 0);
  const ind = add(P.cyl(0.12, 0.1, std(0x2a2c30), 24), 0.15, 0.85, 0.05); ind.rotation.x = Math.PI / 2;
  const wheel = add(P.cyl(0.09, 0.02, std(0x8a9096, { metalness: 0.6 }), 12), 0.15, 0.85, 0.11); wheel.rotation.x = Math.PI / 2;
  Lb('inducer and air proving switch', V(0.15, 1.05, 0.1), 'hi');
  const ig = add(P.box(0.08, 0.02, 0.03, std(0x555555, { emissive: 0x000000 }), 0.002), -0.32, 0.35, 0.1);
  Lb('hot surface igniter', V(-0.4, 0.25, 0.25), 'lo');
  add(P.cyl(0.004, 0.12, std(0xb8bdc2, { metalness: 0.8 }), 8), 0.3, 0.38, 0.1).rotation.z = Math.PI / 2; Lb('flame rod', V(0.38, 0.28, 0.25), 'lo');
  const flames = []; for (let i = 0; i < 4; i++) { add(P.cyl(0.03, 0.2, std(0x8a9096, { metalness: 0.5 }), 16), -0.24 + i * 0.16, 0.25, 0).rotation.x = Math.PI / 2; const f = mkFlame(0.03, 0.18, 0x9fc4ff); f.position.set(-0.24 + i * 0.16, 0.28, 0.1); f.userData.t.visible = false; scene.add(f); flames.push(f); }
  add(P.box(0.18, 0.12, 0.04, std(0x1d5e2c), 0.004), -0.15, 0.7, 0.25);
  const led = add(new THREE.Mesh(new THREE.SphereGeometry(0.015, 12, 8), new THREE.MeshBasicMaterial({ color: 0x00ff66 })), -0.08, 0.72, 0.27);
  Lb('ignition control', V(-0.35, 0.8, 0.3));
  const lM = Lb('', V(0, 1.35, 0), 'lo');
  let mode = 'run', t = 0;
  const show = () => {
    const m = mode;
    flames.forEach(f => (f.visible = m === 'run' || m === 'trial'));
    ig.material.emissive.setHex(m === 'trial' ? 0xff6a00 : 0x000000); ig.material.emissiveIntensity = 3; ig.material.color.setHex(m === 'trial' ? 0xff8a30 : 0x555555);
    led.material.color.setHex(m === 'lockout' ? 0xff2020 : 0x00ff66);
    lM.setText({ prepurge: 'prepurge: inducer runs, air proven, no gas', trial: 'trial for ignition: igniter glowing, gas valve opens', run: 'run: flame proven by the flame rod, supervised', lockout: 'lockout: no flame in the trial, gas closed until reset' }[m]);
  };
  const SC = {
    camera: { pos: [0.3, 1.1, 1.7], target: [0, 0.5, 0], fov: 46 },
    floorY: 0, minDistance: 0.4,
    modes: [{ id: 'prepurge', label: 'Prepurge' }, { id: 'trial', label: 'Trial' }, { id: 'run', label: 'Run' }, { id: 'lockout', label: 'Lockout' }],
    setMode(id) { mode = id; show(); },
    settle() {}, update(dt) { t += dt; if (mode !== 'lockout') wheel.rotation.y += dt * 25; if (mode === 'lockout') led.visible = Math.sin(t * 8) > 0; else led.visible = true; flames.forEach((f, i) => (f.scale.x = 1 + 0.06 * Math.sin(t * 18 + i))); }, info: {},
  };
  show();
  return SC;
}
