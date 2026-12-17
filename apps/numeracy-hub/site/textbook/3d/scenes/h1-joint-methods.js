// Twelve jointing methods as cut-away specimens on a display board, at full size. Each part is a half lathe (only the
// back half is built) with a flat cap on the cut plane, so every joint shows its true cross-section: the filler drawn
// into a brazed cup, the 45 degree flare clamped between nut and cone, the O-ring in a press fitting bead, the ferrule
// in a compression fitting, the grab ring teeth in a push fit, tapered NPT threads, a raised face flange with its
// gasket and bolts, the keys of a grooved coupling in the roll grooves, and PEX on a barbed insert under a crimp ring
// or expanded over a fitting under its own ring. Specimens come apart and go back together. Plaques follow the colour
// groups of the 2D figure: heat joints, mechanical refrigerant joints, flameless joints, steel pipe and PEX.
export default function (ctx) {
  const { THREE, P, scene, renderer } = ctx;
  renderer.localClippingEnabled = true;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const S = 0.001;                                                     // profiles are in millimetres
  const ease = x => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
  const css = hex => new THREE.Color(hex).getStyle();
  const cut = [new THREE.Plane(V(0, 0, -1), 0)];

  // ---------------------------------------------------------------- materials
  const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, metalness: 0.8, ...o });
  const MAT = {
    cu: m.copper, brass: m.brass, steel: phys(0x7d8389, { roughness: 0.45 }), black: phys(0x3a3c40, { roughness: 0.55, metalness: 0.5 }),
    braze: phys(0xe4dcc4, { roughness: 0.25 }), solder: phys(0xa9aba6, { roughness: 0.3 }), rubber: phys(0x1b1c1f, { metalness: 0, roughness: 0.8 }),
    ss: m.chrome, plastic: phys(0x2e6fd8, { metalness: 0, roughness: 0.5 }), pexR: phys(0xc0272d, { metalness: 0, roughness: 0.55 }),
    pexW: phys(0xf2f1ec, { metalness: 0, roughness: 0.6 }), gasket: phys(0x3d3f44, { metalness: 0, roughness: 0.9 }), dope: phys(0xf0eee6, { metalness: 0, roughness: 0.9 }),
    housing: phys(0xd2181f, { metalness: 0.2, roughness: 0.5, clearcoat: 0.6 }),
  };
  const capCache = new Map();
  const capMat = mat => { if (!capCache.has(mat)) { const c = mat.clone(); c.side = THREE.DoubleSide; c.metalness = Math.min(0.4, c.metalness); c.roughness = 0.75; c.emissive = new THREE.Color(mat.color).multiplyScalar(0.18); capCache.set(mat, c); } return capCache.get(mat); };
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x1a1512, transparent: true, opacity: 0.55 });

  // a part: closed [x, r] polygon in mm, revolved about the x axis over the back half, with section caps on z = 0
  const part = (prof, mat) => {
    const g = new THREE.Group();
    const pts = prof.map(([x, r]) => new THREE.Vector2(r * S, x * S)); pts.push(pts[0].clone());
    const lm = mat.clone(); lm.side = THREE.DoubleSide;
    const lathe = new THREE.Mesh(new THREE.LatheGeometry(pts, 56, Math.PI / 2, Math.PI), lm); lathe.rotation.z = -Math.PI / 2; g.add(lathe);
    [1, -1].forEach(s => {
      const sh = new THREE.Shape(prof.map(([x, r]) => new THREE.Vector2(x * S, s * r * S)));
      const cap = new THREE.Mesh(new THREE.ShapeGeometry(sh), capMat(mat)); cap.position.z = 0.0001; g.add(cap);
      const line = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(prof.map(([x, r]) => V(x * S, s * r * S, 0.0002))), edgeMat); g.add(line);
    });
    return g;
  };
  // an O-ring or other round section ring: torus about the x axis, cut by the plane, with circle caps
  const ring = (x, rc, cord, mat) => {
    const g = new THREE.Group(); const cm = mat.clone(); cm.clippingPlanes = cut; cm.side = THREE.DoubleSide;
    const t = new THREE.Mesh(new THREE.TorusGeometry(rc * S, cord * S, 16, 64), cm); t.rotation.y = Math.PI / 2; t.position.x = x * S; g.add(t);
    [1, -1].forEach(s => { const c = new THREE.Mesh(new THREE.CircleGeometry(cord * S, 24), capMat(mat)); c.position.set(x * S, s * rc * S, 0.0001); g.add(c); });
    return g;
  };
  // sawtooth thread between rRoot and rCrest from x0 to x1, with an optional taper on radius
  const thread = (x0, x1, rRoot, rCrest, pitch, taper = 0, phase = 0) => {
    const out = []; const n = Math.max(1, Math.round(Math.abs(x1 - x0) / pitch)); const dir = Math.sign(x1 - x0);
    for (let i = 0; i <= n * 2; i++) { const x = x0 + dir * (i * pitch / 2 + phase); if (dir * (x - x1) > 0) break; const tp = taper * (x - x0) * dir; out.push([x, (i % 2 ? rCrest : rRoot) + tp]); }
    return out;
  };
  // a bolt or nut off the axis: a cylinder along x at height yc, cut by the plane, with a rectangle cap
  const bolt = (x0, x1, yc, r, mat) => {
    const g = new THREE.Group(); const cm = mat.clone(); cm.clippingPlanes = cut; cm.side = THREE.DoubleSide;
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r * S, r * S, (x1 - x0) * S, 32), cm); c.rotation.z = Math.PI / 2; c.position.set((x0 + x1) / 2 * S, yc * S, 0); g.add(c);
    const cap = new THREE.Mesh(new THREE.PlaneGeometry((x1 - x0) * S, 2 * r * S), capMat(mat)); cap.position.set((x0 + x1) / 2 * S, yc * S, 0.0001); g.add(cap);
    return g;
  };
  const mirror = prof => prof.map(([x, r]) => [-x, r]).reverse();

  // ---------------------------------------------------------------- the twelve specimens
  // each returns a list of { prof | ring, mat, dx } for a given state (0 assembled, 1 apart)
  const TO = 7.94, TI = 7.14;                                         // 5/8 in copper OD and ID
  const tubeL = (x0, x1, ro = TO, ri = TI) => [[x0, ri], [x1, ri], [x1, ro], [x0, ro]];
  const cupFit = [[-22, 8.3], [-1.5, 8.3], [-1.5, 7.3], [1.5, 7.3], [1.5, 8.3], [22, 8.3], [22, 9.5], [-22, 9.5]];
  const fillet = (x, sgn, rIn, rOut) => [[x, rIn], [x + sgn * 3.5, rIn], [x, rOut]];
  const SPEC = [
    { name: 'Brazed', use: 'refrigerant copper, high pressure', grp: 'heat', parts: s => [
      { prof: tubeL(-75, -1.5), mat: MAT.cu, dx: -30 }, { prof: tubeL(1.5, 75), mat: MAT.cu, dx: 30 }, { prof: cupFit, mat: MAT.cu, dx: 0 },
      ...(s < 0.5 ? [{ prof: [[-22, TO], [-1.5, TO], [-1.5, 8.3], [-22, 8.3]], mat: MAT.braze }, { prof: [[1.5, TO], [22, TO], [22, 8.3], [1.5, 8.3]], mat: MAT.braze },
        { prof: [[-22, TO], [-27, TO], [-22, 9.5]], mat: MAT.braze }, { prof: [[22, TO], [27, TO], [22, 9.5]], mat: MAT.braze }] : [])] },
    { name: 'Soldered', use: 'drains, water, low pressure', grp: 'heat', parts: s => [
      { prof: tubeL(-75, -1.5), mat: MAT.cu, dx: -30 }, { prof: tubeL(1.5, 75), mat: MAT.cu, dx: 30 }, { prof: cupFit, mat: MAT.cu, dx: 0 },
      ...(s < 0.5 ? [{ prof: [[-22, TO], [-1.5, TO], [-1.5, 8.3], [-22, 8.3]], mat: MAT.solder }, { prof: [[1.5, TO], [22, TO], [22, 8.3], [1.5, 8.3]], mat: MAT.solder },
        { prof: [[-22, TO], [-24.5, TO], [-22, 9.5]], mat: MAT.solder }, { prof: [[22, TO], [24.5, TO], [22, 9.5]], mat: MAT.solder }] : [])] },
    { name: 'Flared', use: 'service connections, mini splits', grp: 'mech', parts: s => [
      { prof: [[-75, TI], [-3.2, TI], [0.2, 10.5], [-0.9, 11.3], [-4.4, TO], [-75, TO]], mat: MAT.cu, dx: -36 },
      { prof: [[-3.4, 5.0], [-3.4, 6.9], [0.0, 10.3], ...thread(0.2, 13, 10.3, 11.0, 1.27), [13, 11.0], [13, 13.5], [26, 13.5], [26, 8.0], [60, 8.0], [60, 5.0]], mat: MAT.brass, dx: 18 },
      { prof: [[-14, 8.1], [-4.6, 8.1], [-1.0, 11.45], ...thread(-0.4, 12.6, 11.15, 10.45, 1.27, 0, 0.0), [12.6, 11.15], [12.6, 15.5], [-14, 15.5]], mat: MAT.brass, dx: -16 }] },
    { name: 'Swaged', use: 'copper to copper without a fitting', grp: 'mech', parts: s => [
      { prof: tubeL(-75, -2), mat: MAT.cu, dx: -34 },
      { prof: [[-20, 8.0], [0, 8.0], [4, TI], [75, TI], [75, TO], [4.6, TO], [0.6, 8.8], [-20, 8.8]], mat: MAT.cu, dx: 10 },
      ...(s < 0.5 ? [{ prof: [[-20, TO], [-2, TO], [-2, 8.0], [-20, 8.0]], mat: MAT.braze }, { prof: [[-20, TO], [-23.5, TO], [-20, 8.8]], mat: MAT.braze }] : [])] },
    { name: 'Press fit', use: 'flameless copper and steel, rated fittings', grp: 'flame', parts: s => {
      const b = s < 0.5 ? 0.45 : 0;                                    // pressed: the bead is crimped down
      const half = [[-24, 8.05], [-17.5, 8.05], [-16.5, 9.6 - b], [-11.5, 9.6 - b], [-10.5, 8.05], [-1.5, 8.05], [-1.5, 7.3]];
      const out = [[-24, 9.05], [-17.5, 9.05], [-16.5, 10.6 - b], [-11.5, 10.6 - b], [-10.5, 9.05]];
      const prof = [...half, ...mirror(half), ...mirror(out).map(([x, r]) => [x, r]), ...out.slice().reverse()];
      const fit = [...half, [1.5, 7.3], [1.5, 8.05], [10.5, 8.05], [11.5, 9.6 - b], [16.5, 9.6 - b], [17.5, 8.05], [24, 8.05], [24, 9.05], [17.5, 9.05], [16.5, 10.6 - b], [11.5, 10.6 - b], [10.5, 9.05], [-10.5, 9.05], [-11.5, 10.6 - b], [-16.5, 10.6 - b], [-17.5, 9.05], [-24, 9.05]];
      return [{ prof: tubeL(-75, -1.5), mat: MAT.cu, dx: -32 }, { prof: tubeL(1.5, 75), mat: MAT.cu, dx: 32 }, { prof: fit, mat: MAT.cu, dx: 0 },
        { ring: [-14, 8.75 - b * 0.4, 0.78 - b * 0.15], mat: MAT.rubber, dx: 0 }, { ring: [14, 8.75 - b * 0.4, 0.78 - b * 0.15], mat: MAT.rubber, dx: 0 }]; } },
    { name: 'Compression', use: 'small tubing, instrument lines', grp: 'flame', parts: s => [
      { prof: [[-60, 2.29], [0, 2.29], [0, 3.175], [-60, 3.175]], mat: MAT.cu, dx: -24 },
      { prof: [[0, 2.4], [40, 2.4], [40, 4.5], [22, 4.5], [22, 8.5], [9, 8.5], [9, 7.0], ...thread(9, -8, 7.0, 6.6, 1.0), [-8, 6.6], [-8, 5.0], [-4, 3.25], [0, 3.25]], mat: MAT.brass, dx: 14 },
      { prof: [[-11, 3.2], [-4.4, 3.2], [-7.4, 4.9], [-9, 4.9], [-11, 4.0]], mat: MAT.brass, dx: -8 },
      { prof: [[-17, 3.3], [-11.3, 3.3], [-11.3, 4.0], [-9.2, 5.1], [-8, 5.1], [-8, 6.65], ...thread(-8, 8.6, 6.65, 7.05, 1.0, 0, 0.5), [8.6, 7.05], [8.6, 9.5], [-17, 9.5]], mat: MAT.brass, dx: -16 }] },
    { name: 'Push fit', use: 'water, drains, quick repairs', grp: 'flame', parts: s => [
      { prof: tubeL(-75, -2), mat: MAT.cu, dx: -34 },
      { prof: [[-22, 10.4], [-18, 10.4], [-18, 8.1], [-13.3, 8.1], [-13.3, 9.6], [-10.7, 9.6], [-10.7, 8.05], [-2, 8.05], [-2, 7.0], [40, 7.0], [40, 8.0], [6, 8.0], [6, 11.4], [-22, 11.4]], mat: MAT.brass, dx: 8 },
      { prof: [[-21.2, 10.35], [-20.3, 10.35], [-17.3, s < 0.5 ? 7.75 : 8.2], [-18.1, s < 0.5 ? 7.7 : 8.15]], mat: MAT.ss, dx: 8 },
      { ring: [-12, 8.82, 0.75], mat: MAT.rubber, dx: 8 },
      { prof: [[-27, 8.1], [-21.5, 8.1], [-21.5, 10.3], [-23, 11.4], [-27, 11.4]], mat: MAT.plastic, dx: 8 }] },
    { name: 'Threaded', use: 'steel pipe, gas lines', grp: 'steel', parts: s => {
      const male = thread(-16, 0, 9.27, 10.67, 1.81, -1 / 32);
      const pipe = [[-70, 7.9], [0, 7.9], ...male.slice().reverse(), [-16, 10.67], [-70, 10.67]];
      const fem = thread(-16, 16, 10.75, 9.35, 1.81, 0, 0.905).map(([x, r]) => [x, r - Math.abs(x) / 32 + 0.5]);
      const coup = [...fem, [16, 13.8], [-16, 13.8]];
      return [{ prof: pipe, mat: MAT.black, dx: -30 }, { prof: coup, mat: MAT.black, dx: 4 },
        ...(s < 0.5 ? [{ prof: male.slice(2, 14).map(([x, r]) => [x, r + 0.12]).concat(male.slice(2, 14).reverse().map(([x, r]) => [x, r + 0.32])), mat: MAT.dope }] : [])]; } },
    { name: 'Flanged', use: 'large pipe, valves, equipment', grp: 'steel', parts: s => {
      const fl = sgn => [[sgn * 2, 16.9], [sgn * 2, 25.4], [sgn * 3.6, 25.4], [sgn * 3.6, 54], [sgn * 18, 54], [sgn * 18, 22], [sgn * 32, 19.5], [sgn * 32, 16.9]];
      const bolt = (sgn) => [[-28, 0], [28, 0]];
      return [{ prof: [[-90, 13.5], [-3, 13.5], [-3, 16.7], [-90, 16.7]], mat: MAT.black, dx: -26 },
        { prof: fl(-1).reverse(), mat: MAT.black, dx: -14 }, { prof: fl(1), mat: MAT.black, dx: 14 },
        { prof: [[90, 13.5], [3, 13.5], [3, 16.7], [90, 16.7]].reverse(), mat: MAT.black, dx: 26 },
        { prof: [[-1.6, 17.2], [1.6, 17.2], [1.6, 25.6], [-1.6, 25.6]], mat: MAT.gasket, dx: 0 },
        ...[1, -1].map(sy => ({ bolt: [-27, 27, sy * 39.7, 6.35], mat: MAT.steel, dx: 0, apartDy: sy * 22 })),
        ...[1, -1].map(sy => ({ bolt: [-27, -19, sy * 39.7, 11], mat: MAT.steel, dx: -14 })),
        ...[1, -1].map(sy => ({ bolt: [19, 27, sy * 39.7, 11], mat: MAT.steel, dx: 14 }))]; } },
    { name: 'Grooved', use: 'steel chilled and condenser water', grp: 'steel', parts: s => {
      const pipeL = [[-80, 26.25], [-2, 26.25], [-2, 30.15], [-12.9, 30.15], [-12.9, 28.55], [-19, 28.55], [-19, 30.15], [-80, 30.15]];
      return [{ prof: pipeL, mat: MAT.black, dx: -22 }, { prof: mirror(pipeL), mat: MAT.black, dx: 22 },
        { prof: [[-12.6, 30.25], [-9.5, 30.25], [-8.5, 32.2], [8.5, 32.2], [9.5, 30.25], [12.6, 30.25], [12.6, 36.3], [-12.6, 36.3]], mat: MAT.rubber, dx: 0 },
        { prof: [[-18.8, 28.75], [-13.1, 28.75], [-13.1, 36.5], [13.1, 36.5], [13.1, 28.75], [18.8, 28.75], [18.8, 40], [10, 44.5], [-10, 44.5], [-18.8, 40]], mat: MAT.housing, dx: 0, apartDy: 14 }]; } },
    { name: 'Crimped', use: 'PEX rings and sleeves', grp: 'pex', parts: s => {
      const barbs = thread(-26, -6, 6.0, 6.7, 5.0);
      const insert = [[-26, 4.4], [34, 4.4], [34, 7.94], [6, 7.94], [6, 10.5], [-4, 10.5], [-4, 6.4], ...barbs.slice().reverse(), [-26, 5.6]];
      const on = s < 0.5;
      const pex = on ? [[-60, 6.16], [-26, 6.16], ...barbs.map(([x, r]) => [x, Math.max(6.16, r) - (x > -21 && x < -10 ? 0.25 : 0)]), [-5, 6.7], [-5, 8.3], [-10, 8.05], [-21, 8.05], [-26, 7.94], [-60, 7.94]]
        : [[-60, 6.16], [-5, 6.16], [-5, 7.94], [-60, 7.94]];
      return [{ prof: insert, mat: MAT.brass, dx: 26 }, { prof: pex, mat: MAT.pexR, dx: -20 },
        { prof: on ? [[-21, 8.05], [-10, 8.05], [-10, 9.1], [-21, 9.1]] : [[-21, 8.0], [-10, 8.0], [-10, 9.3], [-21, 9.3]], mat: MAT.cu, dx: -20 }]; } },
    { name: 'Expanded', use: 'PEX expansion fittings', grp: 'pex', parts: s => {
      const on = s < 0.5;
      const ribs = [[-20, 6.6], [-17, 7.2], [-15, 6.7], [-11, 6.7], [-9, 7.2], [-6, 6.7]];
      const insert = [[-20, 4.6], [34, 4.6], [34, 7.94], [6, 7.94], [6, 10.6], [-4, 10.6], [-4, 6.7], ...ribs.slice().reverse()];
      const pex = on ? [[-60, 6.16], [-26, 6.16], [-21, 6.6], ...ribs, [-4.5, 6.7], [-4.5, 8.5], [-21, 8.6], [-26, 7.94], [-60, 7.94]]
        : [[-60, 6.16], [-5, 6.16], [-5, 7.94], [-60, 7.94]];
      return [{ prof: insert, mat: MAT.brass, dx: 26 }, { prof: pex, mat: MAT.pexW, dx: -20 },
        { prof: on ? [[-20, 8.6], [-4.6, 8.55], [-4.6, 10.3], [-20, 10.3]] : [[-20, 7.95], [-5.5, 7.95], [-5.5, 9.7], [-20, 9.7]], mat: MAT.pexW, dx: -20 }]; } },
  ];

  // ---------------------------------------------------------------- display board and plaques
  const GROUP = { heat: [0xd2181f, 'heat joint'], mech: [0x16338c, 'mechanical refrigerant'], flame: [0x1d5e2c, 'flameless'], steel: [0x1a1512, 'steel pipe'], pex: [0x625d58, 'PEX'] };
  const COLS = 4, CW = 0.215, RH = 0.175, BW = COLS * CW + 0.04, BH = 3 * RH + 0.05;
  const cell = i => [((i % COLS) - (COLS - 1) / 2) * CW, (1 - Math.floor(i / COLS)) * RH + 0.02];
  const frameB = P.box(BW + 0.04, BH + 0.04, 0.015, new THREE.MeshPhysicalMaterial({ color: 0x4a4e54, roughness: 0.5, clearcoat: 0.4 }), 0.006); frameB.position.set(0, 0, -0.078); scene.add(frameB);
  // one canvas for the whole board face, plaques included
  const face = P.decal(BW, BH, (g, W, H) => {
    g.fillStyle = css(0xeae5dd); g.fillRect(0, 0, W, H);
    const k = W / BW;
    SPEC.forEach((sp, i) => {
      const [cx, cy] = cell(i); const [gc, gname] = GROUP[sp.grp];
      const px = (cx + BW / 2 - 0.095) * k, py = (BH / 2 - (cy - 0.058)) * k, pw = 0.19 * k, ph = 0.032 * k;
      g.fillStyle = css(0xffffff); g.fillRect(px, py, pw, ph); g.fillStyle = css(gc); g.fillRect(px, py, pw * 0.025, ph);
      g.fillStyle = css(0x1a1512); g.font = 'bold ' + Math.round(ph * 0.4) + 'px Arial'; g.fillText(sp.name, px + pw * 0.05, py + ph * 0.45);
      g.fillStyle = css(0x625d58); g.font = Math.round(ph * 0.26) + 'px Arial'; g.fillText(sp.use, px + pw * 0.05, py + ph * 0.84);
      g.fillStyle = css(gc); g.font = 'bold ' + Math.round(ph * 0.2) + 'px Arial'; const t = gname.toUpperCase(); g.fillText(t, px + pw * 0.97 - g.measureText(t).width, py + ph * 0.42);
    });
  }, 4800);
  face.position.set(0, 0, -0.07); scene.add(face);
  const specs = SPEC.map((sp, i) => {
    const [cx, cy] = cell(i);
    const G = new THREE.Group(); G.position.set(cx, cy, 0); scene.add(G);
    return { sp, G, variant: -1, kids: [] };
  });
  const build = (o, s) => {
    const v = s < 0.5 ? 0 : 1;
    if (o.variant !== v) {
      o.kids.forEach(k => o.G.remove(k)); o.kids = [];
      o.sp.parts(s).forEach(p => { const mesh = p.ring ? ring(...p.ring, p.mat) : p.bolt ? bolt(...p.bolt, p.mat) : part(p.prof, p.mat); mesh.userData.dx = p.dx || 0; mesh.userData.dy = p.apartDy || 0; o.G.add(mesh); o.kids.push(mesh); });
      o.variant = v;
    }
    o.kids.forEach(k => { k.position.x = k.userData.dx * S * s; k.position.y = k.userData.dy * S * s; });
  };

  // ---------------------------------------------------------------- pose
  const Lb = (t, p, cls) => ctx.label(t, V(...p), cls ? { cls } : {});
  const state = Lb('', [-0.42, 0.33, 0], 'hi');
  const { camera, controls } = ctx;
  const VIEWS = { assembled: [V(0.22, 0.12, 1.12), V(0, 0.02, 0)], apart: [V(0.22, 0.12, 1.12), V(0, 0.02, 0)],
    copper: [V(-0.02, 0.24, 0.6), V(-0.1, 0.2, 0)], flameless: [V(0.08, 0.06, 0.6), V(0, 0.025, 0)], steel: [V(-0.1, -0.08, 0.62), V(-0.18, -0.14, 0)] };
  let want = null, moveT = 0;
  let mode = 'assembled', tt = 0, t0 = 0;
  const C = 9;
  const pose = () => {
    let s;
    if (moveT > 0 && want) { const k = 0.12; camera.position.lerp(want[0], k); controls.target.lerp(want[1], k); moveT -= 0.02; }
    if (mode === 'apart') s = 1;
    else { const c = (tt - t0 + 4) % C; s = c < 2.5 ? 1 : c < 4.5 ? 1 - ease((c - 2.5) / 2) : c < 8 ? 0 : ease(c - 8); }
    specs.forEach((o, i) => build(o, Math.min(1, Math.max(0, s * 1.0))));
    state.setText(s > 0.5 ? 'The parts of each joint, laid out before assembly' : 'Each joint cut in half to show how it seals and holds');
  };
  const S_ = {
    camera: { pos: [0.22, 0.12, 1.12], target: [0, 0.02, 0], fov: 34 },
    minDistance: 0.12,
    modes: [{ id: 'assembled', label: 'All twelve' }, { id: 'apart', label: 'Apart' }, { id: 'copper', label: 'Copper joints' }, { id: 'flameless', label: 'Flameless' }, { id: 'steel', label: 'Steel and PEX' }],
    setMode(id) { mode = id; t0 = tt; want = VIEWS[id]; moveT = 1; pose(); },
    settle() { if (want) { camera.position.copy(want[0]); controls.target.copy(want[1]); } },
    phase(t) { tt = t; pose(); },
    update(dt) { tt += dt; pose(); },
    info: {},
  };
  pose();
  return S_;
}
