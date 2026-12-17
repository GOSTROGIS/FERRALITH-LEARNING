// A four-zone high-temperature hydronic heating system, Level 3 E2, worked example 4. Boiler, circulator, supply
// header and four zone valves with their baseboard loops, and the 40 VA transformer. Idle shows everything off. In the
// call, zone 2 thermostat calls, its valve opens and its end switch starts the circulator and the boiler.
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
  const boiler = add(P.box(0.45, 0.8, 0.45, std(0xb5141b), 0.02), -1.1, 0.44, 0);
  const burn = add(P.box(0.3, 0.04, 0.02, std(0x3b6cff, { emissive: 0x3b6cff, emissiveIntensity: 0 }), 0.004), -1.1, 0.2, 0.232);
  const red = std(0xb87333, { metalness: 0.7, roughness: 0.35 });
  wire([V(-1.1, 0.84, 0), V(-1.1, 1.05, 0), V(-0.8, 1.05, 0)], 0xb87333, 0.03);
  const circ = add(P.cyl(0.08, 0.14, std(0x16338c), 24), -0.7, 1.05, 0); circ.rotation.z = Math.PI / 2;
  const imp = add(P.box(0.02, 0.12, 0.02, std(0xffbc00), 0.002), -0.7, 1.05, 0.085);
  wire([V(-0.62, 1.05, 0), V(1.2, 1.05, 0)], 0xb87333, 0.03);
  const zl = [], heads = [], lights = [];
  for (let z = 0; z < 4; z++) {
    const x = -0.3 + z * 0.45;
    add(P.box(0.08, 0.08, 0.08, std(0xc9a227, { metalness: 0.7 }), 0.006), x, 1.05, 0);
    const h = add(P.box(0.12, 0.12, 0.1, std(0xe9eaeb), 0.01), x, 1.17, 0); heads.push(h);
    const l = add(new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 8), std(0x333333, { emissive: 0x2fd15c, emissiveIntensity: 0 })), x, 1.2, 0.055); lights.push(l);
    const m = std(0xb87333, { metalness: 0.7, roughness: 0.35, emissive: 0xd2181f, emissiveIntensity: 0 });
    const loop = P.tube([V(x, 1.0, 0), V(x, 0.35, 0.1), V(x, 0.35, 0.55), V(x + 0.2, 0.35, 0.55), V(x + 0.2, 0.2, 0.1), V(-1.1, 0.2, 0.1)], 0.014, m); scene.add(loop); zl.push(m);
    add(P.box(0.06, 0.12, 0.4, std(0xf4f5f6), 0.006), x + 0.1, 0.38, 0.55);
    Lb('ZV' + (z + 1), V(x, 1.32, 0));
  }
  add(P.box(0.16, 0.12, 0.1, std(0x4a4e54), 0.01), -1.1, 1.0, 0.3);
  Lb('TR1 40 VA', V(-1.1, 1.16, 0.3));
  const pts = [];
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.018, 10, 8), glow(0xd2181f), 30); scene.add(dots);
  const path = new THREE.CatmullRomCurve3([V(-1.1, 0.84, 0), V(-1.1, 1.05, 0), V(0.15, 1.05, 0), V(0.15, 0.35, 0.1), V(0.15, 0.35, 0.55), V(0.35, 0.35, 0.55), V(0.35, 0.2, 0.1), V(-1.1, 0.2, 0.1)]);
  const o = new THREE.Object3D();
  let mode = 'idle', t = 0;
  const lT = Lb('', V(0.15, 1.5, 0)), lP = Lb('', V(-0.7, 1.3, 0), 'lo'), lB = Lb('', V(-1.1, 0.95, 0.3), 'hi');
  const place = () => { for (let i = 0; i < 30; i++) { o.position.copy(path.getPointAt(((i / 30) + t * 0.08) % 1)); o.updateMatrix(); dots.setMatrixAt(i, o.matrix); } dots.instanceMatrix.needsUpdate = true; };
  const show = () => {
    const call = mode === 'call';
    lights.forEach((l, i) => (l.material.emissiveIntensity = call && i === 1 ? 1.4 : 0));
    zl.forEach((m, i) => (m.emissiveIntensity = call && i === 1 ? 0.35 : 0));
    burn.material.emissiveIntensity = call ? 1.4 : 0; dots.visible = call;
    lT.setText(call ? 'T2 calls: ZV2 opens, end switch ES2 closes R1' : 'no call: all zone valves closed');
    lP.setText(call ? 'R1-1 runs circulator P1' : 'circulator off');
    lB.setText(call ? 'R1-2: LWCO, HL and aquastat allow the burner' : '');
    place();
  };
  const SC = {
    camera: { pos: [0.1, 1.7, 2.6], target: [-0.1, 0.65, 0.1], fov: 46 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'idle', label: 'Idle' }, { id: 'call', label: 'Zone 2 calls' }],
    setMode(id) { mode = id; show(); },
    settle() {}, update(dt) { if (mode === 'call') { t += dt; imp.rotation.z += dt * 12; place(); } }, info: {},
  };
  show();
  return SC;
}
