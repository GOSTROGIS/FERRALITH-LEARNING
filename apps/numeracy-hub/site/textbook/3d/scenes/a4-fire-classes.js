// The five classes of fire on five plinths, each with its fuel, a small fire and its traditional symbol above:
// A ordinary combustibles (a crate and cardboard) under a green triangle, B flammable liquids (a fuel can and a
// spill) under a red square, C energized electrical equipment (a motor on its starter, with arcing) under a blue
// circle, D combustible metals (magnesium turnings) under a yellow star and K cooking oils and fats (a deep fryer)
// under a black hexagon. In front stands a multipurpose dry chemical extinguisher marked ABC. The second view
// shows which plinths that extinguisher covers.

export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const css = hex => new THREE.Color(hex).getStyle();

  const floor = P.box(6, 0.04, 3, new THREE.MeshStandardMaterial({ color: 0x6f7378, roughness: 0.9 }), 0.005); floor.position.y = -0.02; scene.add(floor);
  const back = P.box(6, 2.4, 0.05, new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.95 }), 0.005); back.position.set(0, 1.2, -0.9); scene.add(back);

  // flame: three additive teardrops and a flicker
  const tear = (r, h) => new THREE.LatheGeometry([[0, 0], [r * 0.7, h * 0.05], [r, h * 0.2], [r * 0.85, h * 0.45], [r * 0.45, h * 0.75], [0, h]].map(([x, y]) => new THREE.Vector2(x, y)), 32);
  const flames = [];
  const fire = (pos, s = 1, tint = 0) => {
    const g = new THREE.Group(); g.position.copy(pos); g.scale.setScalar(s); scene.add(g);
    const cols = tint === 'metal' ? [0xffffff, 0xf4f8ff, 0xffffff] : [0xff6a10, 0xffa21a, 0xfff0a0];
    [[0.075, 0.42, cols[0], 0.45], [0.055, 0.31, cols[1], 0.6], [0.035, 0.19, cols[2], 0.85]].forEach(([r, h, c, o], i) => {
      const f = new THREE.Mesh(tear(r, h), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      f.userData.i = i; g.add(f);
    });
    const l = new THREE.PointLight(tint === 'metal' ? 0xeef4ff : 0xff9a3a, 1.2 * s, 1.5, 1.5); l.position.y = 0.25; g.add(l);
    flames.push(g); return g;
  };

  // class symbols: extruded shapes with the letter on the face
  const shapeOf = (kind, s) => {
    const sh = new THREE.Shape();
    if (kind === 'triangle') { sh.moveTo(0, s); sh.lineTo(s * 0.95, -s * 0.7); sh.lineTo(-s * 0.95, -s * 0.7); sh.closePath(); }
    if (kind === 'square') { sh.moveTo(-s * 0.8, -s * 0.8); sh.lineTo(s * 0.8, -s * 0.8); sh.lineTo(s * 0.8, s * 0.8); sh.lineTo(-s * 0.8, s * 0.8); sh.closePath(); }
    if (kind === 'circle') sh.absarc(0, 0, s * 0.9, 0, Math.PI * 2, false);
    if (kind === 'star') { for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? s * 0.42 : s; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } sh.closePath(); }
    if (kind === 'hexagon') { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; i ? sh.lineTo(Math.cos(a) * s * 0.92, Math.sin(a) * s * 0.92) : sh.moveTo(Math.cos(a) * s * 0.92, Math.sin(a) * s * 0.92); } sh.closePath(); }
    return sh;
  };
  const symbol = (kind, col, letter, pos) => {
    const g = new THREE.Group(); g.position.copy(pos); scene.add(g);
    const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shapeOf(kind, 0.16), { depth: 0.025, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 }), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.35, clearcoat: 0.7 }));
    g.add(mesh);
    const txt = P.decal(0.16, 0.16, (c, W, H) => { c.fillStyle = css(kind === 'star' || col === 0xffbc00 ? 0x1a1512 : 0xffffff); c.font = 'bold ' + (H * 0.8 | 0) + 'px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(letter, W / 2, H * (kind === 'triangle' ? 0.62 : 0.54)); }, 1600);
    txt.material.depthWrite = false; txt.position.set(0, kind === 'triangle' ? -0.03 : 0, 0.033); g.add(txt);
    const post = P.cyl(0.012, 1.45, m.steel, 10); post.position.set(0, -0.725, -0.01); g.add(post);
    return g;
  };

  // ---------------------------------------------------------------- five plinths
  const plinthM = new THREE.MeshStandardMaterial({ color: 0x4a4e54, roughness: 0.8 });
  const X = [-2.0, -1.0, 0, 1.0, 2.0], PY = 0.4;
  X.forEach(x => { const p = P.box(0.7, PY, 0.7, plinthM, 0.01); p.position.set(x, PY / 2, 0); scene.add(p); });
  const SYM = [
    symbol('triangle', 0x1d8a3c, 'A', V(X[0], 1.45, -0.15)), symbol('square', 0xd2181f, 'B', V(X[1], 1.45, -0.15)),
    symbol('circle', 0x16338c, 'C', V(X[2], 1.45, -0.15)), symbol('star', 0xffbc00, 'D', V(X[3], 1.45, -0.15)),
    symbol('hexagon', 0x1a1512, 'K', V(X[4], 1.45, -0.15)),
  ];

  // A: a crate and cardboard
  const wood = new THREE.MeshStandardMaterial({ color: 0x9a6a3c, roughness: 0.85 });
  for (let i = 0; i < 4; i++) { const b = P.box(0.34, 0.025, 0.06, wood, 0.003); b.position.set(X[0], PY + 0.02 + i * 0.05, -0.12 + (i % 2) * 0.2); b.rotation.y = i % 2 ? Math.PI / 2 : 0; scene.add(b); }
  const card = P.box(0.22, 0.14, 0.18, new THREE.MeshStandardMaterial({ color: 0xc49a62, roughness: 0.9 }), 0.003); card.position.set(X[0] + 0.12, PY + 0.07, 0.15); card.rotation.y = 0.4; scene.add(card);
  fire(V(X[0] - 0.03, PY + 0.2, 0), 1.0);
  // B: a fuel can and a burning spill
  const can = P.box(0.16, 0.22, 0.09, new THREE.MeshPhysicalMaterial({ color: 0xd2181f, roughness: 0.4, clearcoat: 0.5 }), 0.012); can.position.set(X[1] - 0.15, PY + 0.11, -0.12); can.rotation.y = 0.3; scene.add(can);
  const spout = P.cyl(0.012, 0.1, new THREE.MeshPhysicalMaterial({ color: 0xffbc00 }), 12); spout.position.set(X[1] - 0.1, PY + 0.25, -0.12); spout.rotation.z = -0.6; scene.add(spout);
  const spill = new THREE.Mesh(new THREE.CircleGeometry(0.2, 40), new THREE.MeshPhysicalMaterial({ color: 0x3a3020, roughness: 0.05, clearcoat: 1 })); spill.rotation.x = -Math.PI / 2; spill.scale.set(1.2, 0.8, 1); spill.position.set(X[1] + 0.05, PY + 0.002, 0.08); scene.add(spill);
  [[-0.05, 0.05], [0.1, 0.1], [0.12, -0.02]].forEach(([dx, dz], i) => fire(V(X[1] + dx, PY, 0.08 + dz), 0.75 - i * 0.1));
  // C: a motor on a starter, energized, arcing
  const mtr = P.cyl(0.11, 0.24, new THREE.MeshPhysicalMaterial({ color: 0x2c5ea8, roughness: 0.4 }), 32); mtr.rotation.z = Math.PI / 2; mtr.position.set(X[2] - 0.05, PY + 0.13, -0.05); scene.add(mtr);
  const starter = P.box(0.14, 0.2, 0.1, new THREE.MeshPhysicalMaterial({ color: 0x8d949b, roughness: 0.5 }), 0.008); starter.position.set(X[2] + 0.18, PY + 0.1, 0.12); scene.add(starter);
  scene.add(P.tube([V(X[2] + 0.12, PY + 0.12, 0.08), V(X[2] + 0.07, PY + 0.04, 0.02), V(X[2] + 0.08, PY + 0.1, -0.05)], 0.008, new THREE.MeshStandardMaterial({ color: 0x1b1c1f }), { bend: 0.03 }));
  const arc = new THREE.Group(); scene.add(arc);
  const arcM = new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending });
  fire(V(X[2] + 0.02, PY + 0.2, 0.02), 0.6);
  const arcLight = new THREE.PointLight(0x9fd3ff, 0, 1.5, 1.5); arcLight.position.set(X[2] + 0.1, PY + 0.15, 0.1); scene.add(arcLight);
  // D: magnesium turnings, burning white
  for (let i = 0; i < 40; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.02 + Math.random() * 0.015, 0.003, 6, 16, Math.PI * 1.5), m.alu); t.position.set(X[3] + (Math.random() - 0.5) * 0.3, PY + 0.01 + Math.random() * 0.05, (Math.random() - 0.5) * 0.3); t.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3); scene.add(t); }
  fire(V(X[3], PY + 0.02, 0), 0.7, 'metal');
  // K: a deep fryer with a burning oil surface
  const fry = P.box(0.36, 0.26, 0.3, new THREE.MeshPhysicalMaterial({ color: 0xc9ccd0, metalness: 0.8, roughness: 0.3 }), 0.01); fry.position.set(X[4], PY + 0.13, 0); scene.add(fry);
  const oil = P.box(0.3, 0.01, 0.24, new THREE.MeshPhysicalMaterial({ color: 0x9a6a10, roughness: 0.1, clearcoat: 1 }), 0.002); oil.position.set(X[4], PY + 0.255, 0); scene.add(oil);
  [[-0.07, 0], [0.07, 0.03], [0, -0.05]].forEach(([dx, dz], i) => fire(V(X[4] + dx, PY + 0.26, dz), 0.8 - i * 0.12));

  // ---------------------------------------------------------------- the ABC extinguisher in front
  const ext = new THREE.Group(); ext.position.set(-0.35, 0, 1.0); scene.add(ext);
  const body = P.lathe([[0, 0], [0.075, 0], [0.08, 0.02], [0.08, 0.42], [0.06, 0.48], [0.025, 0.5], [0, 0.5]], new THREE.MeshPhysicalMaterial({ color: 0xd2181f, roughness: 0.35, clearcoat: 0.8 }), 40); ext.add(body);
  const vh = P.box(0.03, 0.06, 0.03, m.chrome, 0.004); vh.position.y = 0.53; ext.add(vh);
  const lever = P.box(0.12, 0.012, 0.03, m.chrome, 0.003); lever.position.set(0.04, 0.57, 0); lever.rotation.z = 0.12; ext.add(lever);
  const gauge = P.cyl(0.015, 0.01, m.chrome, 16); gauge.rotation.x = Math.PI / 2; gauge.position.set(-0.02, 0.53, 0.017); ext.add(gauge);
  ext.add(P.tube([V(-0.015, 0.54, 0), V(-0.09, 0.45, 0.02), V(-0.1, 0.25, 0.04), V(-0.09, 0.18, 0.06)], 0.008, new THREE.MeshStandardMaterial({ color: 0x1b1c1f }), { bend: 0.06 }));
  const lab = new THREE.Mesh(new THREE.CylinderGeometry(0.0815, 0.0815, 0.16, 40, 1, true, -0.9, 1.8), new THREE.MeshStandardMaterial({ roughness: 0.5, map: (() => {
    const c = document.createElement('canvas'); c.width = 600; c.height = 400; const g = c.getContext('2d');
    g.fillStyle = css(0xf4f1ea); g.fillRect(0, 0, 600, 400); g.fillStyle = css(0x1a1512); g.textAlign = 'center';
    g.font = 'bold 130px Arial'; g.fillText('ABC', 300, 160); g.font = 'bold 48px Arial'; g.fillText('DRY CHEMICAL', 300, 250); g.font = '40px Arial'; g.fillText('multipurpose', 300, 320);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })() }));
  lab.position.y = 0.26; ext.add(lab);

  // ---------------------------------------------------------------- labels
  const Lb = (t, p, cls) => ctx.label(t, p, cls ? { cls } : {});
  const NAMES = ['Ordinary combustibles: wood, paper, cloth', 'Flammable liquids and gases', 'Energized electrical equipment', 'Combustible metals: magnesium', 'Cooking oils and fats'];
  const CL = NAMES.map((n, i) => Lb(n, V(X[i] - (i ? 0.33 : 0.1), i % 2 ? -0.02 : 0.1, 0.4), 'lo'));
  const COVER = [
    Lb('ABC covers A', V(X[0] - 0.2, 0.9, 0.3), 'lo'), Lb('ABC covers B', V(X[1] - 0.2, 0.9, 0.3), 'lo'), Lb('ABC covers C', V(X[2] - 0.2, 0.9, 0.3), 'lo'),
    Lb('D needs a special dry powder', V(X[3] - 0.25, 0.9, 0.3), 'hi'), Lb('K needs a Class K unit', V(X[4] - 0.25, 0.9, 0.3), 'hi'),
  ];
  const extL = Lb('Multipurpose dry chemical, marked ABC', V(-0.25, 0.55, 1.05));
  const noWater = Lb('Never water on Class C', V(X[2] - 0.2, 0.62, 0.3), 'hi');

  // ---------------------------------------------------------------- modes
  const VIEWS = { classes: [V(0.2, 1.7, 5.6), V(0, 0.75, 0.1)], abc: [V(-0.3, 1.5, 5.2), V(0, 0.7, 0.3)] };
  let mode = 'classes', want = VIEWS.classes, moveT = 0, tt = 0;
  const show = () => {
    const abc = mode === 'abc';
    CL.forEach(l => { l.visible = !abc; }); COVER.forEach(l => { l.visible = abc; }); noWater.visible = !abc; extL.visible = true;
  };
  const step = dt => {
    flames.forEach((g, k) => g.children.forEach(f => { if (f.isMesh) { const i = f.userData.i; f.rotation.y = tt * (1 + i) + k; f.rotation.z = 0.07 * Math.sin(tt * (7 + 3 * i) + k); f.scale.set(1, 1 + 0.08 * Math.sin(tt * (17 + 5 * i) + k * 1.7), 1); } }));
    // the arc: a few jagged segments that re-form
    arc.children.slice().forEach(c => { arc.remove(c); c.geometry.dispose(); });
    const on = Math.sin(tt * 11) > 0.2;
    if (on) {
      const a = V(X[2] + 0.12, PY + 0.12, 0.08), b = V(X[2] + 0.06, PY + 0.06, 0.04), pts = [a];
      for (let i = 1; i < 5; i++) pts.push(a.clone().lerp(b, i / 5).add(V((Math.random() - 0.5) * 0.02, (Math.random() - 0.5) * 0.02, (Math.random() - 0.5) * 0.02)));
      pts.push(b); arc.add(P.tube(pts, 0.003, arcM, { radial: 6 }));
    }
    arcLight.intensity = on ? 2 : 0;
    if (moveT > 0) { const k = 1 - Math.pow(0.002, dt); camera.position.lerp(want[0], k); controls.target.lerp(want[1], k); moveT -= dt * 0.8; }
  };
  show(); step(0);
  return {
    camera: { pos: VIEWS.classes[0].toArray(), target: VIEWS.classes[1].toArray(), fov: 34 },
    minDistance: 0.5,
    modes: [{ id: 'classes', label: 'Five classes' }, { id: 'abc', label: 'What an ABC unit covers' }],
    setMode(id) { mode = id; want = VIEWS[id]; moveT = 1.2; show(); },
    settle() { camera.position.copy(want[0]); controls.target.copy(want[1]); },
    update(dt) { tt += dt; step(dt); },
    info: {},
  };
}
