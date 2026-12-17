// The fire triangle around a propane burner on a steel stand. Three bars stand round the flame: fuel, heat and
// oxygen. Each view takes one side away and the flame goes out: closing the gas valve removes the fuel, a water
// spray removes the heat, and a carbon dioxide cloud pushes the oxygen away. Then the side comes back and the
// burner relights. In the first view the flame burns with all three sides in place.

export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const ease = x => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));

  const floor = P.box(4, 0.04, 3, new THREE.MeshStandardMaterial({ color: 0x6f7378, roughness: 0.9 }), 0.005); floor.position.y = -0.02; scene.add(floor);
  const back = P.box(4, 2, 0.05, new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.95 }), 0.005); back.position.set(0, 1, -1.0); scene.add(back);

  // ---------------------------------------------------------------- burner, stand, hose and valve
  const stand = new THREE.Group(); scene.add(stand);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { const l = P.box(0.025, 0.4, 0.025, m.charcoal, 0.004); l.position.set(sx * 0.16, 0.2, sz * 0.16); stand.add(l); });
  const tray = P.box(0.38, 0.02, 0.38, m.steel, 0.004); tray.position.y = 0.41; stand.add(tray);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.012, 12, 48), m.brass); ring.rotation.x = Math.PI / 2; ring.position.y = 0.435; stand.add(ring);
  const bowl = P.cyl(0.05, 0.03, m.charcoal, 32); bowl.position.y = 0.43; stand.add(bowl);
  const tank = new THREE.Group(); tank.position.set(0.55, 0, 0.2); scene.add(tank);
  const tb = P.lathe([[0, 0], [0.15, 0], [0.155, 0.04], [0.155, 0.36], [0.1, 0.44], [0.03, 0.46], [0, 0.46]], new THREE.MeshPhysicalMaterial({ color: 0xeeeeea, roughness: 0.4, clearcoat: 0.6 }), 48); tank.add(tb);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.01, 10, 40), tb.material); collar.rotation.x = Math.PI / 2; collar.position.y = 0.55; tank.add(collar);
  const valve = P.cyl(0.018, 0.06, m.brass, 16); valve.position.y = 0.5; tank.add(valve);
  const wheel = new THREE.Group(); wheel.position.y = 0.54; tank.add(wheel);
  const wr = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.006, 8, 32), new THREE.MeshPhysicalMaterial({ color: 0x2c5ea8, roughness: 0.4 })); wr.rotation.x = Math.PI / 2; wheel.add(wr);
  [0, 1, 2].forEach(i => { const sp = P.box(0.064, 0.006, 0.006, wr.material, 0.002); sp.rotation.y = i * Math.PI / 3; wheel.add(sp); });
  scene.add(P.tube([V(0.55 - 0.03, 0.49, 0.2), V(0.4, 0.42, 0.25), V(0.2, 0.3, 0.2), V(0.1, 0.38, 0.05), V(0.03, 0.42, 0)], 0.008, new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.6 }), { bend: 0.08 }));

  // ---------------------------------------------------------------- the flame: layered cones, additive, flickering
  const flame = new THREE.Group(); flame.position.y = 0.44; scene.add(flame);
  const tear = (r, h) => new THREE.LatheGeometry([[0, 0], [r * 0.7, h * 0.05], [r, h * 0.2], [r * 0.85, h * 0.45], [r * 0.45, h * 0.75], [0, h]].map(([x, y]) => new THREE.Vector2(x, y)), 40);
  const fl = [[0.075, 0.46, 0xff6a10, 0.45], [0.055, 0.34, 0xffa21a, 0.6], [0.035, 0.2, 0xfff0a0, 0.85]].map(([r, h, c, o]) => {
    const mesh = new THREE.Mesh(tear(r, h), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    mesh.userData.h = h; flame.add(mesh); return mesh;
  });
  const blue = new THREE.Mesh(tear(0.06, 0.07), new THREE.MeshBasicMaterial({ color: 0x3f7fff, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false })); blue.position.y = -0.005; flame.add(blue);
  const glow = new THREE.PointLight(0xff9a3a, 3, 3, 1.5); glow.position.set(0, 0.65, 0); scene.add(glow);

  // ---------------------------------------------------------------- the triangle of three bars round the flame
  const C = V(0, 0.75, 0), TR = 0.62;
  const corner = a => C.clone().add(V(Math.cos(a) * TR, Math.sin(a) * TR, 0.3));
  const cs = [Math.PI / 2, Math.PI / 2 + 2 * Math.PI / 3, Math.PI / 2 + 4 * Math.PI / 3].map(corner);
  const SIDES = [
    { id: 'heat', name: 'HEAT', a: cs[0], b: cs[1], col: 0xd2181f },
    { id: 'fuel', name: 'FUEL', a: cs[1], b: cs[2], col: 0xffbc00 },
    { id: 'oxygen', name: 'OXYGEN', a: cs[2], b: cs[0], col: 0x3fa7e6 },
  ];
  SIDES.forEach(s => {
    const mat = new THREE.MeshPhysicalMaterial({ color: s.col, roughness: 0.3, emissive: s.col, emissiveIntensity: 0.35, transparent: true });
    s.bar = P.tube([s.a, s.b], 0.022, mat, { radial: 16 }); scene.add(s.bar); s.mat = mat;
    s.mid = s.a.clone().add(s.b).multiplyScalar(0.5);
  });
  cs.forEach(p => { const k = new THREE.Mesh(new THREE.SphereGeometry(0.035, 20, 14), m.charcoal); k.position.copy(p); scene.add(k); });

  // ---------------------------------------------------------------- agents: water droplets, CO2 cloud, oxygen drifting in
  const drops = [], cloud = [], oxy = [];
  for (let i = 0; i < 60; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), new THREE.MeshPhysicalMaterial({ color: 0x7fc8f0, roughness: 0.05, transparent: true, opacity: 0.85 })); d.userData = { x: (Math.random() - 0.5) * 0.22, z: (Math.random() - 0.5) * 0.22, u: Math.random() }; scene.add(d); drops.push(d); }
  for (let i = 0; i < 70; i++) { const c = new THREE.Mesh(new THREE.SphereGeometry(0.03 + Math.random() * 0.03, 12, 8), new THREE.MeshStandardMaterial({ color: 0xf4f5f6, transparent: true, opacity: 0.35, depthWrite: false })); c.userData = { a: Math.random() * Math.PI * 2, r: 0.05 + Math.random() * 0.22, y: Math.random() * 0.45, u: Math.random() }; scene.add(c); cloud.push(c); }
  for (let i = 0; i < 40; i++) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), new THREE.MeshBasicMaterial({ color: 0x9fd3ff, transparent: true, opacity: 0.8 })); o.userData = { a: Math.random() * Math.PI * 2, u: Math.random(), y: Math.random() * 0.3 }; scene.add(o); oxy.push(o); }
  const nozzle = new THREE.Group(); nozzle.position.set(-0.1, 1.15, 0.1); scene.add(nozzle);
  const noz = P.cyl(0.02, 0.12, m.chrome, 16); noz.rotation.z = 0.3; nozzle.add(noz);
  const horn = new THREE.Group(); horn.position.set(-0.55, 0.6, 0.25); scene.add(horn);
  const hornC = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 24, 1, true), new THREE.MeshPhysicalMaterial({ color: 0x1b1c1f, roughness: 0.4, side: THREE.DoubleSide })); hornC.rotation.z = Math.PI / 2 + 0.3; horn.add(hornC);

  // ---------------------------------------------------------------- labels
  const Lb = (t, p, cls) => ctx.label(t, p, cls ? { cls } : {});
  SIDES.forEach(s => { s.lab = Lb(s.name, s.mid.clone().add(s.mid.clone().sub(C).setZ(0).normalize().multiplyScalar(0.08))); });
  const state = Lb('', V(-0.75, 1.5, 0.3), 'hi');
  const how = Lb('', V(-0.75, 0.12, 0.4), 'lo');

  // ---------------------------------------------------------------- the cycle for each view: burn, remove, out, restore, relight
  let mode = 'triangle', tt = 0, size = 1;
  const MSG = {
    triangle: ['Fuel, heat and oxygen at once: the fire burns', 'Remove any one side and the fire goes out'],
    fuel: ['Remove the fuel', 'Shut the gas valve'],
    heat: ['Remove the heat', 'Water takes the heat away'],
    oxygen: ['Remove the oxygen', 'Carbon dioxide pushes the air away'],
  };
  const setMsg = () => { state.setText(MSG[mode][0]); how.setText(MSG[mode][1]); };
  const step = dt => {
    const T = tt % 9;   // 0-2 burning, 2-4 side removed, 4-6.5 out, 6.5-9 restored and relit
    const rem = mode === 'triangle' ? 0 : ease((T - 2) / 1) * (1 - ease((T - 6.5) / 1));
    const want = mode === 'triangle' ? 1 : 1 - ease((T - 2.6) / 1.2) + ease((T - 7) / 1);
    size += (Math.min(1, Math.max(0, want)) - size) * Math.min(1, dt * 6);
    SIDES.forEach(s => { const gone = s.id === mode ? rem : 0; s.mat.opacity = 1 - gone * 0.88; s.lab.visible = gone < 0.5; });
    // flame
    const fk = 1 + 0.08 * Math.sin(tt * 23) + 0.05 * Math.sin(tt * 37);
    flame.scale.set(size * (0.95 + 0.05 * Math.sin(tt * 19)), Math.max(0.001, size * fk), size); flame.visible = size > 0.02;
    fl.forEach((f, i) => { f.rotation.y = tt * (1 + i); f.rotation.z = 0.06 * Math.sin(tt * (7 + 3 * i)); f.scale.set(1, 1 + 0.06 * Math.sin(tt * (17 + 5 * i)), 1); });
    glow.intensity = 3 * size;
    // valve: closed while fuel is removed
    wheel.rotation.y = (mode === 'fuel' ? rem : 0) * Math.PI * 2;
    // water
    const water = mode === 'heat' ? rem : 0;
    drops.forEach(d => { d.visible = water > 0.05; d.userData.u = (d.userData.u + dt * 1.4) % 1; const u = d.userData.u; d.position.set(-0.08 + d.userData.x + u * 0.06, 1.1 - u * 0.65, 0.1 + d.userData.z - u * 0.08); });
    nozzle.visible = water > 0.05;
    // CO2
    const co2 = mode === 'oxygen' ? rem : 0;
    cloud.forEach(c => { c.visible = co2 > 0.05; c.userData.u = (c.userData.u + dt * 0.25) % 1; const r = c.userData.r * (0.4 + co2 * 0.8); c.position.set(Math.cos(c.userData.a + tt * 0.3) * r, 0.42 + c.userData.y * co2, Math.sin(c.userData.a + tt * 0.3) * r); c.material.opacity = 0.35 * co2; });
    horn.visible = co2 > 0.05;
    // oxygen drifting in toward the flame while it burns
    oxy.forEach(o => { o.visible = size > 0.3 && co2 < 0.3; o.userData.u = (o.userData.u + dt * 0.35) % 1; const r = 0.5 * (1 - o.userData.u) + 0.06; o.position.set(Math.cos(o.userData.a) * r, 0.45 + o.userData.y + o.userData.u * 0.1, Math.sin(o.userData.a) * r); });
  };

  // ---------------------------------------------------------------- modes
  const VIEW = [V(0.3, 1.15, 3.5), V(0, 0.75, 0.1)];
  setMsg(); step(0);
  return {
    camera: { pos: VIEW[0].toArray(), target: VIEW[1].toArray(), fov: 34 },
    minDistance: 0.5,
    modes: [{ id: 'triangle', label: 'All three sides' }, { id: 'fuel', label: 'Remove fuel' }, { id: 'heat', label: 'Remove heat' }, { id: 'oxygen', label: 'Remove oxygen' }],
    setMode(id) { mode = id; tt = id === 'triangle' ? 0 : 3.6; setMsg(); },
    update(dt) { tt += dt; step(dt); },
    info: {},
  };
}
