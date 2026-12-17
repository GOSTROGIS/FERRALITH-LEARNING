// An oxy-acetylene outfit on its cart, gas moving from each cylinder through its regulator, flashback arrestor and hose
// to the torch. Each regulator has a cylinder pressure gauge and a working pressure gauge. The acetylene working gauge
// is red lined at 103 kPa (15 psig), and the needle stays below it. The oxygen hose is green with right hand threads, the
// fuel hose red with left hand threads and a groove cut in the nut. The acetylene cylinder stands upright.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const hex = n => '#' + n.toString(16).padStart(6, '0');
  const floor = P.box(1.6, 0.03, 0.8, m.charcoal, 0.006); floor.position.y = 0.015; scene.add(floor);

  // ---------- cart and cylinders
  const cart = new THREE.Group(); cart.position.set(-0.32, 0.03, -0.05); scene.add(cart);
  const deck = P.box(0.42, 0.02, 0.24, m.charcoal, 0.004); deck.position.y = 0.06; cart.add(deck);
  [-1, 1].forEach(s => { const w = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.014, 12, 32), m.rubber); w.position.set(s * 0.2, 0.045, -0.1); w.rotation.y = Math.PI / 2; cart.add(w); });
  cart.add(P.tube([[-0.2, 0.07, -0.12], [-0.2, 0.95, -0.12], [0.2, 0.95, -0.12], [0.2, 0.07, -0.12]], 0.008, m.charcoal, { bend: 0.05 }));
  const cylPaint = new THREE.MeshPhysicalMaterial({ color: 0x5a6068, metalness: 0.4, roughness: 0.45, clearcoat: 0.5 });
  const cylinder = (x, r, h, label) => {
    const g = new THREE.Group(); g.position.set(x, 0.07, 0); cart.add(g);
    const body = P.cyl(r, h, cylPaint, 48); body.position.y = h / 2; g.add(body);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2), cylPaint); dome.position.y = h; g.add(dome);
    const neck = P.cyl(r * 0.35, 0.03, m.brass, 24); neck.position.y = h + r * 0.95; g.add(neck);
    const tag = P.decal(r * 1.3, r * 0.5, (c, W, H) => { c.fillStyle = hex(0xf4f4f0); c.fillRect(0, 0, W, H); c.fillStyle = hex(0x1a1512); c.font = 'bold ' + (H * 0.55 | 0) + 'px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, W / 2, H / 2); }, 2400);
    const ta = label === 'OXYGEN' ? -0.55 : 0.7; tag.position.set(Math.sin(ta) * (r + 0.001), h * 0.55, Math.cos(ta) * (r + 0.001)); tag.rotation.y = ta; g.add(tag);   // turned to clear the hoses
    const chain = new THREE.Mesh(new THREE.TorusGeometry(r + 0.004, 0.003, 6, 48), m.steel); chain.rotation.x = Math.PI / 2; chain.position.y = h * 0.75; g.add(chain);
    return { g, top: h + r * 0.95 + 0.015 };
  };
  const ox = cylinder(-0.09, 0.07, 0.72, 'OXYGEN'), ac = cylinder(0.1, 0.095, 0.58, 'ACETYLENE');

  // ---------- regulators, each with two gauges and a flashback arrestor on the outlet
  const gaugeFace = (title, max, red) => P.decal(0.07, 0.07, (c, W, H) => {
    const cx = W / 2, cy = H / 2, R = W * 0.44;
    c.fillStyle = hex(0xfbfbf8); c.beginPath(); c.arc(cx, cy, W / 2, 0, 7); c.fill();
    const a0 = -Math.PI * 0.75, a1 = Math.PI * 0.75, at = v => a0 + (a1 - a0) * v / max - Math.PI / 2;
    if (red) { c.strokeStyle = hex(0xd2181f); c.lineWidth = W * 0.05; c.beginPath(); c.arc(cx, cy, R * 0.92, at(red), at(max)); c.stroke(); }
    c.strokeStyle = hex(0x1a1512); for (let i = 0; i <= 10; i++) { const a = at(max * i / 10); c.lineWidth = i % 5 ? 3 : 6; c.beginPath(); c.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); c.lineTo(cx + Math.cos(a) * R * 0.84, cy + Math.sin(a) * R * 0.84); c.stroke(); }
    c.fillStyle = hex(0x1a1512); c.font = 'bold ' + (W * 0.085 | 0) + 'px Arial'; c.textAlign = 'center';
    [0, max / 2, max].forEach(v => { const a = at(v); c.fillText(String(v), cx + Math.cos(a) * R * 0.64, cy + Math.sin(a) * R * 0.64 + W * 0.03); });
    c.font = 'bold ' + (W * 0.075 | 0) + 'px Arial'; c.fillText(title, cx, cy + R * 0.5); c.fillText('kPa', cx, cy + R * 0.68);
  }, 2600);
  const smallGauge = (title, max, value, red) => {
    const g = new THREE.Group();
    const case_ = P.lathe([[0, -0.012], [0.038, -0.012], [0.039, 0.006], [0, 0.006]], m.chrome, 40); case_.rotation.x = Math.PI / 2; g.add(case_);
    const face = gaugeFace(title, max, red); face.position.z = 0.0065; g.add(face);
    const needle = P.box(0.0018, 0.03, 0.001, m.redPaint, 0.0004); needle.geometry.translate(0, 0.012, 0); needle.position.z = 0.008; g.add(needle);
    needle.rotation.z = -(-Math.PI * 0.75 + 1.5 * Math.PI * value / max);
    return g;
  };
  const regulator = (cyl, xw, gauges, side) => {
    const g = new THREE.Group(); g.position.set(cyl.g.position.x, 0.07 + cyl.top, 0); cart.add(g);
    const body = P.cyl(0.03, 0.05, m.brass, 32); body.rotation.x = Math.PI / 2; body.position.set(0, 0.03, 0.025); g.add(body);
    const screw = P.cyl(0.006, 0.05, m.chrome, 12); screw.rotation.x = Math.PI / 2; screw.position.set(0, 0.03, 0.07); g.add(screw);
    const tee = P.cyl(0.004, 0.05, m.chrome, 10); tee.rotation.z = Math.PI / 2; tee.position.set(0, 0.03, 0.095); g.add(tee);
    gauges.forEach(([title, max, v, red], i) => { const gg = smallGauge(title, max, v, red); gg.position.set(side * (0.045 + i * 0.002), 0.065 + i * 0.075, 0.03); gg.rotation.y = side * 0.25; g.add(gg); const stem = P.cyl(0.004, 0.05, m.brass, 10); stem.position.set(side * 0.03, 0.04 + i * 0.05, 0.03); stem.rotation.z = -side * 0.9; g.add(stem); });
    const arr = P.cyl(0.011, 0.05, m.steel, 20); arr.position.set(-side * 0.035, 0.0, 0.03); arr.rotation.z = Math.PI / 2; g.add(arr);
    const out = new THREE.Vector3(); scene.updateMatrixWorld(true); g.localToWorld(out.set(-side * 0.062, 0.0, 0.03));
    return { g, out, arr };
  };
  scene.updateMatrixWorld(true);
  const rOx = regulator(ox, -0.09, [['CYLINDER', 25000, 15000], ['WORKING', 1000, 300]], -1);
  const rAc = regulator(ac, 0.1, [['CYLINDER', 4000, 1700], ['WORKING', 200, 55, 103]], 1);

  // ---------- twin hose to the torch
  const torch = new THREE.Group(); torch.position.set(0.42, 0.32, 0.2); torch.rotation.y = -0.3; scene.add(torch);
  const handle = P.cyl(0.015, 0.2, m.brass, 24); handle.rotation.z = Math.PI / 2; torch.add(handle);
  [[-0.11, m.greenPaint, 0.012], [-0.11, m.redPaint, -0.012]].forEach(([x, mat, z]) => { const v = P.cyl(0.01, 0.014, mat, 16); v.rotation.x = Math.PI / 2; v.position.set(x, 0, z + Math.sign(z) * 0.012); torch.add(v); });
  torch.add(P.tube([[0.1, 0, 0], [0.2, 0, 0], [0.26, -0.04, 0]], 0.0045, m.copper, { bend: 0.03 }));
  const tipW = new THREE.Vector3(); const inlets = [new THREE.Vector3(), new THREE.Vector3()];
  scene.updateMatrixWorld(true); torch.localToWorld(inlets[0].set(-0.11, 0, 0.008)); torch.localToWorld(inlets[1].set(-0.11, 0, -0.008)); torch.localToWorld(tipW.set(0.265, -0.045, 0));
  const glow = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false });
  const flame = new THREE.Group(); flame.position.copy(tipW); flame.rotation.set(0, -0.3, -0.6); scene.add(flame);
  const shell = (len, r, mat) => { const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push(new THREE.Vector2(Math.max(0.0003, r * (u < 0.35 ? Math.pow(u / 0.35, 0.35) : Math.pow(1 - (u - 0.35) / 0.65, 0.8))), u * len)); } const g = new THREE.LatheGeometry(pts, 32); g.rotateZ(-Math.PI / 2); return new THREE.Mesh(g, mat); };
  flame.add(shell(0.016, 0.003, glow(0xffffff, 0.9)), shell(0.08, 0.01, glow(0x6a8cff, 0.45)));
  const hoseCurve = (a, b, lift) => new THREE.CatmullRomCurve3([a, V(a.x + 0.06, a.y - 0.05, a.z + 0.08), V((a.x + b.x) / 2, lift, (a.z + b.z) / 2 + 0.12), V(b.x - 0.08, b.y - 0.04, b.z + 0.02), b]);
  const cOx = hoseCurve(rOx.out, inlets[0], 0.08), cAc = hoseCurve(rAc.out, inlets[1], 0.1);
  [[cOx, 0x2f6b3a], [cAc, 0xb3171d]].forEach(([c, col]) => scene.add(new THREE.Mesh(new THREE.TubeGeometry(c, 120, 0.0065, 12, false), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.5, clearcoat: 0.3 }))));
  // the fuel nut has a groove cut in it, the oxygen nut does not
  [[rOx.out, false], [rAc.out, true]].forEach(([p, groove]) => { const n = P.hexNut(0.011, 0.016, m.brass); n.position.copy(p); n.rotation.z = Math.PI / 2; scene.add(n); if (groove) { const gr = new THREE.Mesh(new THREE.TorusGeometry(0.0105, 0.0016, 8, 24), m.charcoal); gr.rotation.y = Math.PI / 2; gr.position.copy(p); scene.add(gr); } });
  const flowO = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0042, 8, 6), new THREE.MeshStandardMaterial({ color: 0x8fd19a, emissive: 0x1d5e2c, emissiveIntensity: 0.4 }), 30); scene.add(flowO);
  const flowA = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0042, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffb36b, emissive: 0x9e1217, emissiveIntensity: 0.4 }), 30); scene.add(flowA);

  // ---------- labels
  const Lb = (t, p, cls) => ctx.label(t, V(...p), cls ? { cls } : {});
  Lb('Regulators, each with two gauges: cylinder pressure and working pressure', [-0.32, 1.08, 0.05]);
  Lb('Acetylene working pressure: never above 103 kPa (15 psig)', [0.05, 0.98, 0.12], 'hi');
  Lb('Flashback arrestors', [-0.52, 0.9, 0.1]);
  Lb('Oxygen hose green, right hand thread', [0.05, 0.14, 0.32], 'lo');
  Lb('Fuel hose red, left hand thread with a notched nut', [0.32, 0.2, 0.36], 'hi');
  Lb('Torch handle with both gas valves', [0.4, 0.4, 0.22]); Lb('tip', [0.55, 0.32, 0.18]);
  Lb('Acetylene cylinder: always upright', [-0.1, 0.42, 0.2]);

  const dummy = new THREE.Object3D();
  let tt = 0;
  const pose = t => {
    [[flowO, cOx], [flowA, cAc]].forEach(([mesh, c], j) => { for (let i = 0; i < 30; i++) { dummy.position.copy(c.getPointAt(((i / 30) + t * 0.12 + j * 0.017) % 1)); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); } mesh.instanceMatrix.needsUpdate = true; });
    flame.scale.set(1 + 0.04 * Math.sin(t * 31), 1 + 0.03 * Math.sin(t * 23), 1 + 0.03 * Math.cos(t * 19));
  };
  return {
    camera: { pos: [0.16, 0.86, 2.3], target: [0.04, 0.55, 0], fov: 36 },
    minDistance: 0.3,
    phase(t) { tt = t; pose(t); },
    update(dt) { tt += dt; pose(tt); },
    info: {},
  };
}
