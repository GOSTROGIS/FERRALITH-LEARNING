// A suction line from an evaporator up to a compressor above it, Level 3 H2, worked example 1. The insulated line
// leaves the coil, drops into a P-trap at the base of the riser, rises through a second trap and slopes down to the
// compressor. Blue particles are vapour and gold slugs are oil. Modes: full load at 5.66 m/s and 50% load at 2.83 m/s.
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
  add(P.box(0.55, 0.4, 0.3, std(0xf4f5f6), 0.01), -1.15, 0.26, 0);
  const coil = P.finCoil({ w: 0.45, h: 0.3, d: 0.08 }); coil.position.set(-1.15, 0.26, 0.16); scene.add(coil);
  Lb('evaporator', V(-1.15, 0.6, 0), 'lo');
  const comp = P.hermeticCompressor ? P.hermeticCompressor() : add(P.cyl(0.13, 0.35, std(0x2a2c30), 28), 0, 0, 0);
  comp.position.set(1.15, 1.25, 0); scene.add(comp);
  add(P.box(0.42, 1.21, 0.36, std(0x8a9096, { metalness: 0.3 }), 0.01), 1.15, 0.645, 0);
  Lb('stand on the roof', V(1.4, 0.5, 0.2));
  Lb('compressor above the evaporator', V(1.15, 1.65, 0), 'hi');
  const path = [V(-0.87, 0.3, 0), V(-0.35, 0.3, 0), V(-0.35, 0.12, 0), V(-0.25, 0.08, 0), V(-0.15, 0.12, 0), V(-0.15, 0.6, 0), V(-0.15, 0.68, 0), V(-0.05, 0.72, 0), V(0.05, 0.68, 0), V(0.05, 0.6, 0), V(0.12, 0.56, 0), V(0.19, 0.6, 0), V(0.19, 1.3, 0), V(0.95, 1.24, 0)];
  const curve = new THREE.CurvePath(); curve.add(new THREE.CatmullRomCurve3(path, false, 'catmullrom', 0.05));
  scene.add(P.tube(curve, 0.03, std(0x1a1a1a, { roughness: 0.8, transparent: true, opacity: 0.35 })));
  scene.add(P.tube(curve, 0.016, cu));
  Lb('P-trap at the base of the riser', V(-0.25, 0.0, 0.2), 'lo');
  Lb('second trap in the riser', V(0.35, 0.62, 0.1));
  Lb('slope down toward the compressor', V(0.6, 1.42, 0));
  for (const p of [V(-0.6, 0.3, 0), V(0.19, 1.0, 0), V(0.6, 1.27, 0)]) add(P.box(0.08, 0.05, 0.08, galv, 0.004), p.x, p.y - 0.05, p.z);
  const N = 60, gas = new THREE.InstancedMesh(new THREE.SphereGeometry(0.013, 8, 6), glow(0x5aa9ff), N); scene.add(gas);
  const M = 8, oil = new THREE.InstancedMesh(new THREE.SphereGeometry(0.02, 10, 8), glow(0xffbc00), M); scene.add(oil);
  const o = new THREE.Object3D();
  const gp = Array.from({ length: N }, (_, i) => i / N), op = Array.from({ length: M }, (_, i) => i / M * 0.2);
  const lV = Lb('', V(-0.4, 1.35, 0.2), 'lo');
  let mode = 'full';
  const place = (inst, arr, sc) => { arr.forEach((u, i) => { o.position.copy(curve.getPointAt(u)); o.scale.setScalar(sc || 1); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); }); inst.instanceMatrix.needsUpdate = true; };
  const step = dt => {
    const v = mode === 'full' ? 0.25 : 0.125;
    for (let i = 0; i < N; i++) gp[i] = (gp[i] + v * dt) % 1;
    for (let i = 0; i < M; i++) {
      const u = op[i], rising = u > 0.32 && u < 0.86;
      const sp = mode === 'full' ? 0.11 : (rising ? 0.0 : 0.05);
      op[i] = u + sp * dt; if (op[i] >= 1) op[i] = 0.02;
      if (mode !== 'full' && u <= 0.32 && op[i] > 0.27) op[i] = 0.27 - i * 0.004;
    }
    place(gas, gp); place(oil, op, 1);
  };
  const show = () => {
    lV.setText(mode === 'full' ? '7/8 in. suction, full load: 5.66 m/s, oil carried up the riser' : '50% load: 2.83 m/s, oil collects in the trap (example values)');
  };
  const SC = {
    camera: { pos: [0.1, 1.2, 2.6], target: [0, 0.65, 0], fov: 46 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'full', label: 'Full load' }, { id: 'half', label: '50% load' }],
    setMode(id) { mode = id; for (let i = 0; i < M; i++) op[i] = i / M * 0.2; show(); },
    settle() { for (let i = 0; i < 120; i++) step(0.05); }, update(dt) { step(dt); }, info: {},
  };
  show();
  return SC;
}
