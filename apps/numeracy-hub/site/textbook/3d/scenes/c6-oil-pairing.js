// Matching the oil to the refrigerant, Level 2 C6. Five sealed oil containers on a shelf, one per lubricant in the
// 2D table, each with its usual refrigerants and note on the label (wording from the table):
//   MO   CFC, HCFC R-22, ammonia     not miscible with HFCs
//   AB   R-22, HCFC service blends   better low temp return
//   POE  HFC and HFO blends, CO2     very hygroscopic
//   PVE  HFCs in some systems        hygroscopic, no hydrolysis
//   PAG  vehicle A/C, some CO2       very hygroscopic
// The second mode opens the caps: moisture from the room air is drawn into the hygroscopic oils (POE, PVE, PAG) and
// hardly at all into MO and AB, which is why POE, PVE and PAG must be kept sealed. The droplet counts are illustrative.
export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const phys = o => new THREE.MeshPhysicalMaterial(o);
  const m = P.mats();
  const css = hex => new THREE.Color(hex).getStyle();

  const shelf = P.box(1.9, 0.03, 0.4, phys({ color: 0x8a6a4a, roughness: 0.7 }), 0.006); shelf.position.set(0, -0.015, 0); scene.add(shelf);
  const back = P.box(1.9, 0.75, 0.02, new THREE.MeshStandardMaterial({ color: 0xf7f4f1, roughness: 0.9 }), 0.004); back.position.set(0, 0.35, -0.2); scene.add(back);

  const OILS = [
    { k: 'MO', name: 'Mineral oil (MO)', uses: 'CFC, HCFC R-22, ammonia', note: 'not miscible with HFCs', color: 0xd8a640, hyg: 0, cap: 0x4a4e54 },
    { k: 'AB', name: 'Alkylbenzene (AB)', uses: 'R-22, HCFC service blends', note: 'better low temp return', color: 0xe2b85a, hyg: 0, cap: 0x4a4e54 },
    { k: 'POE', name: 'Polyolester (POE)', uses: 'HFC and HFO blends, CO2', note: 'very hygroscopic', color: 0xf0d27a, hyg: 1, cap: 0x16338c },
    { k: 'PVE', name: 'Polyvinyl ether (PVE)', uses: 'HFCs in some systems', note: 'hygroscopic, no hydrolysis', color: 0xf2dc90, hyg: 0.7, cap: 0x286864 },
    { k: 'PAG', name: 'Polyalkylene glycol (PAG)', uses: 'vehicle A/C, some CO2', note: 'very hygroscopic', color: 0xf4e3a6, hyg: 1, cap: 0xd2181f },
  ];
  const label = o => P.decal(0.15, 0.13, (g, W, H) => {
    g.fillStyle = css(0xffffff); g.fillRect(0, 0, W, H);
    g.fillStyle = css(o.cap); g.fillRect(0, 0, W, H * 0.26);
    g.fillStyle = '#' + 'ffffff'; g.font = `bold ${Math.round(H * 0.17)}px Arial`; g.textAlign = 'center'; g.fillText(o.k, W / 2, H * 0.2);
    g.fillStyle = css(0x1a1a1a); g.font = `${Math.round(H * 0.085)}px Arial`;
    g.fillText(o.uses, W / 2, H * 0.48);
    g.fillStyle = css(o.hyg ? 0xb5141b : 0x4a4e54); g.font = `bold ${Math.round(H * 0.085)}px Arial`; g.fillText(o.note, W / 2, H * 0.72);
  }, 2400);

  const drops = [];
  OILS.forEach((o, i) => {
    const x = -0.76 + i * 0.38;
    const jug = P.box(0.17, 0.26, 0.12, phys({ color: 0xf4f1ea, roughness: 0.35, transparent: true, opacity: 0.45, clearcoat: 0.6, depthWrite: false }), 0.02); jug.position.set(x, 0.13, 0); scene.add(jug);
    const oil = P.box(0.155, 0.2, 0.105, phys({ color: o.color, roughness: 0.15, transparent: true, opacity: 0.85 }), 0.016); oil.position.set(x, 0.105, 0); scene.add(oil);
    const neck = P.cyl(0.025, 0.03, phys({ color: 0xf4f1ea, roughness: 0.35 }), 24); neck.position.set(x + 0.04, 0.275, 0); scene.add(neck);
    const cap = P.cyl(0.03, 0.03, phys({ color: o.cap, roughness: 0.4, clearcoat: 0.4 }), 24); scene.add(cap);
    const lab = label(o); lab.position.set(x, 0.13, 0.064); lab.renderOrder = 10; scene.add(lab);
    ctx.label(o.name, V(x, 0.4, 0.02), { cls: 'hi' });
    ctx.label(o.uses, V(x, -0.04, 0.18));
    ctx.label(o.note, V(x, -0.09, 0.18), o.hyg ? { cls: 'hi' } : {});
    o.cap3 = cap; o.x = x;
    // moisture droplets drawn toward the open neck
    const n = Math.round(30 * o.hyg) + 2;
    const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0055, 10, 8), phys({ color: 0x6fa8dc, roughness: 0.05, transparent: true, opacity: 0.8 }), n);
    mesh.frustumCulled = false; scene.add(mesh);
    drops.push({ mesh, n, x: x + 0.04, t: Array.from({ length: n }, (_, j) => j / n), a: Array.from({ length: n }, () => Math.random() * Math.PI * 2) });
  });
  ctx.label('Always use the oil the compressor maker names. Never top up with a different type.', V(0, 0.55, -0.18));
  const head = ctx.label('', V(0, 0.62, -0.18), { cls: 'hi' });

  let open = false;
  const apply = () => {
    OILS.forEach(o => { o.cap3.position.set(o.x + (open ? 0.12 : 0.04), open ? 0.02 : 0.305, open ? 0.1 : 0); o.cap3.rotation.z = open ? Math.PI / 2 : 0; });
    head.setText(open ? 'Caps off: POE, PVE and PAG pull moisture from the air. MO and AB take up very little' : 'Keep POE, PVE and PAG sealed');
  };
  apply();
  const d = new THREE.Object3D();
  const step = dt => drops.forEach(p => {
    p.mesh.visible = open; if (!open) return;
    for (let i = 0; i < p.n; i++) {
      p.t[i] = (p.t[i] + dt * 0.35) % 1; const u = p.t[i], r = 0.14 * (1 - u);
      d.position.set(p.x + Math.cos(p.a[i] + u * 3) * r, 0.3 + (1 - u) * 0.12, Math.sin(p.a[i] + u * 3) * r * 0.6);
      d.scale.setScalar(1 - u * 0.6); d.updateMatrix(); p.mesh.setMatrixAt(i, d.matrix);
    }
    p.mesh.instanceMatrix.needsUpdate = true;
  });
  const VIEWS = { all: [V(0, 0.34, 2.0), V(0, 0.2, 0)] };
  return {
    camera: { pos: VIEWS.all[0].toArray(), target: VIEWS.all[1].toArray(), fov: 36 },
    minDistance: 0.25,
    modes: [{ id: 'sealed', label: 'Sealed' }, { id: 'open', label: 'Caps off' }],
    setMode(id) { open = id === 'open'; apply(); },
    settle() { camera.position.copy(VIEWS.all[0]); controls.target.copy(VIEWS.all[1]); step(0.5); },
    update(dt) { step(dt); },
    info: {},
  };
}
