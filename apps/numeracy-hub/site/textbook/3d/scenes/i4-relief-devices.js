// The five mechanical safety devices from Level 2 I4, each cut away on its own small vessel.
//   pressure relief  spring-loaded disc lifts gradually at its set pressure, water out of the discharge, recloses
//   T&P relief       the same, but also opens on high water temperature: its probe reaches into the hottest water
//   pop safety (PSV) pops fully open at its set pressure to release steam fast, closes after the blowdown
//   vacuum relief    lets air in when the inside falls below atmospheric, so the vessel is not crushed or siphoned
//   fusible plug     alloy melts at a set temperature (here, a fire) and opens a hole. It cannot reclose.
// Two modes: normal (all closed) and limit reached (each acts). None of them needs power or controls.
export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const phys = o => new THREE.MeshPhysicalMaterial(o);
  const m = P.mats();

  const bench = P.box(2.0, 0.04, 0.6, phys({ color: 0x8a6a4a, roughness: 0.7 }), 0.006); bench.position.set(0, -0.02, 0); scene.add(bench);
  const back = P.box(2.0, 0.8, 0.02, new THREE.MeshStandardMaterial({ color: 0xf7f4f1, roughness: 0.9 }), 0.004); back.position.set(0, 0.38, -0.3); scene.add(back);
  const glassBrass = () => phys({ color: 0xd3a84f, metalness: 0.6, roughness: 0.25, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false });

  // particles leaving or entering an opening
  const puffs = [];
  const puff = (from, dir, color, size, n = 40, inward = false) => {
    const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(size, 10, 8), new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.75, roughness: 0.4 }), n);
    mesh.frustumCulled = false; scene.add(mesh);
    const p = { from, dir: dir.clone().normalize(), mesh, n, t: Array.from({ length: n }, (_, i) => i / n), rate: 0, inward, spread: Array.from({ length: n }, () => V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)) };
    puffs.push(p); return p;
  };
  const d = new THREE.Object3D();
  const stepPuffs = dt => puffs.forEach(p => {
    p.mesh.visible = p.rate > 0.01; if (!p.mesh.visible) return;
    for (let i = 0; i < p.n; i++) {
      p.t[i] = (p.t[i] + dt * 0.7 * p.rate) % 1;
      const u = p.inward ? 1 - p.t[i] : p.t[i];
      d.position.copy(p.from).addScaledVector(p.dir, u * 0.22).addScaledVector(p.spread[i], u * 0.08);
      d.scale.setScalar(0.6 + u * (p.inward ? 0.4 : 1.4)); d.updateMatrix(); p.mesh.setMatrixAt(i, d.matrix);
    }
    p.mesh.instanceMatrix.needsUpdate = true;
  });

  const vessel = (x, color, h = 0.22) => { const v = P.cyl(0.11, h, phys({ color, roughness: 0.45, clearcoat: 0.4 }), 40); v.position.set(x, h / 2, 0); scene.add(v); return h; };
  // a spring-loaded valve cut away on top of a vessel: returns setLift(0..1)
  const springValve = (x, y, outlet = 1) => {
    const g = new THREE.Group(); g.position.set(x, y, 0); scene.add(g);
    const inlet = P.cyl(0.018, 0.03, m.brass, 24); inlet.position.y = 0.015; g.add(inlet);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 40, 1, true), glassBrass()); body.position.y = 0.09; g.add(body);
    const seat = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.004, 10, 28), m.brass); seat.rotation.x = Math.PI / 2; seat.position.y = 0.04; g.add(seat);
    const disc = P.cyl(0.02, 0.008, m.chrome, 28); g.add(disc);
    const spring = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 81 }, (_, i) => V(Math.cos(i * 0.62) * 0.016, i / 80, Math.sin(i * 0.62) * 0.016))), 160, 0.0018, 6), m.steel); g.add(spring);
    const cap = P.cyl(0.037, 0.014, m.brass, 40); cap.position.y = 0.155; g.add(cap);
    const out = P.cyl(0.014, 0.07, m.brass, 20); out.rotation.z = Math.PI / 2; out.position.set(outlet * 0.065, 0.075, 0); g.add(out);
    const setLift = k => { const y = 0.048 + k * 0.035; disc.position.y = y; spring.scale.y = 0.148 - y - 0.004; spring.position.y = y + 0.004; };
    setLift(0);
    return { g, setLift, outlet: V(x + outlet * 0.1, y + 0.075, 0) };
  };

  const cols = [-0.76, -0.38, 0, 0.38, 0.76];
  // 1 pressure relief on a boiler vessel
  const h1 = vessel(cols[0], 0xb5141b);
  const prv = springValve(cols[0], h1);
  const prvOut = puff(prv.outlet, V(1, -0.6, 0), 0x6fa8dc, 0.006);
  // 2 T&P on a water heater, with its probe down into the top water
  const h2 = vessel(cols[1], 0xe8e4da, 0.26);
  const tp = springValve(cols[1], h2);
  const probe = P.cyl(0.005, 0.12, m.chrome, 12); probe.position.set(cols[1], h2 - 0.06, 0.0); scene.add(probe);
  const hotTop = P.cyl(0.108, 0.06, new THREE.MeshBasicMaterial({ color: 0xff6a3a, transparent: true, opacity: 0, depthWrite: false }), 40); hotTop.position.set(cols[1], h2 - 0.04, 0); scene.add(hotTop);
  const tpOut = puff(tp.outlet, V(1, -0.6, 0), 0x6fa8dc, 0.006);
  // 3 pop safety valve on a steam boiler
  const h3 = vessel(cols[2], 0x4a4e54);
  const psv = springValve(cols[2], h3);
  const psvOut = puff(psv.outlet, V(0.6, 1, 0), 0xffffff, 0.012, 50);
  // 4 vacuum relief: a disc that lifts inward, air drawn in through the top
  const h4 = vessel(cols[3], 0x16338c);
  const vr = new THREE.Group(); vr.position.set(cols[3], h4, 0); scene.add(vr);
  const vrBody = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 40, 1, true), glassBrass()); vrBody.position.y = 0.03; vr.add(vrBody);
  const vrCap = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.005, 10, 30), m.brass); vrCap.rotation.x = Math.PI / 2; vrCap.position.y = 0.06; vr.add(vrCap);
  const vrDisc = P.cyl(0.024, 0.006, m.chrome, 28); vr.add(vrDisc);
  const vrIn = puff(V(cols[3], h4 + 0.07, 0), V(0, 1, 0), 0xb0c4de, 0.006, 30, true);
  // 5 fusible plug in the side of a gas cylinder, with a fire under it
  const h5 = vessel(cols[4], 0x286864, 0.26);
  const plugM = phys({ color: 0xa8acb0, metalness: 0.7, roughness: 0.35 });
  const plug = P.cyl(0.014, 0.02, plugM, 24); plug.rotation.x = Math.PI / 2; plug.position.set(cols[4], h5 * 0.7, 0.11); scene.add(plug);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.012, 24), new THREE.MeshBasicMaterial({ color: 0x111111 })); hole.position.set(cols[4], h5 * 0.7, 0.1105); scene.add(hole);
  const fpOut = puff(V(cols[4], h5 * 0.7, 0.12), V(0, 0.4, 1), 0xd0d0c8, 0.01, 45);
  const fireM = new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0, depthWrite: false });
  const fires = []; for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.09, 16), fireM); f.position.set(cols[4] - 0.08 + i * 0.032, 0.045, 0.13); scene.add(f); fires.push(f); }

  const names = ['Pressure relief', 'T&P relief', 'Pop safety valve (PSV)', 'Vacuum relief', 'Fusible plug'];
  const uses = ['Hot water boilers, vessels, tanks', 'Storage water heaters', 'Steam boilers', 'Tanks and water heaters', 'Some refrigerant vessels and gas cylinders'];
  const st = cols.map((x, i) => { ctx.label(names[i], V(x, 0.5, -0.1), { cls: 'hi' }); ctx.label(uses[i], V(x, -0.02, 0.2)); return ctx.label('', V(x, 0.44, -0.1)); });
  const TXT = {
    normal: ['Closed', 'Below 150 psi and 210°F: closed', 'Closed', 'Closed', 'Solid'],
    limit: ['Lifts gradually, water out', 'Hot water OR high pressure: opens', 'Pops fully open, steam out', 'Below atmospheric: air in', 'Melted in the fire. Cannot reclose'],
  };
  const head = ctx.label('', V(0, 0.68, -0.28), { cls: 'hi' });
  let mode = 'normal', t = 0;
  const apply = () => {
    const L = mode === 'limit';
    prv.setLift(L ? 0.45 : 0); tp.setLift(L ? 0.45 : 0); psv.setLift(L ? 1 : 0);
    vrDisc.position.y = L ? 0.012 : 0.054;
    plug.visible = !L; hole.visible = L;
    hotTop.material.opacity = L ? 0.45 : 0;
    fireM.opacity = L ? 0.85 : 0;
    prvOut.rate = L ? 0.7 : 0; tpOut.rate = L ? 0.7 : 0; psvOut.rate = L ? 1.6 : 0; vrIn.rate = L ? 0.7 : 0; fpOut.rate = L ? 1.2 : 0;
    st.forEach((l, i) => l.setText(TXT[mode][i]));
    head.setText(L ? 'Limit reached: each device acts on its own, no power or controls' : 'Normal: every device closed. Never plug or cap a discharge');
  };
  apply();
  const VIEWS = { all: [V(0, 0.42, 2.15), V(0, 0.2, 0)] };
  return {
    camera: { pos: VIEWS.all[0].toArray(), target: VIEWS.all[1].toArray(), fov: 36 },
    minDistance: 0.25,
    modes: [{ id: 'normal', label: 'Normal' }, { id: 'limit', label: 'Limit reached' }],
    setMode(id) { mode = id; apply(); },
    settle() { camera.position.copy(VIEWS.all[0]); controls.target.copy(VIEWS.all[1]); stepPuffs(0.5); },
    update(dt) { t += dt; stepPuffs(dt); fires.forEach((f, i) => { f.scale.y = 1 + 0.25 * Math.sin(t * 13 + i * 1.7); }); },
    info: {},
  };
}
