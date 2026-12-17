// Rolling scaffold height to base limits, Level 1 B6 worked example 3. Limits from the BC OHS Regulation
// Part 13 (Division 4, Scaffolds). The 1.2 m by 2.1 m base and the platform heights are illustrative.
// Modes: ex (platform 2.2 m, 1.83 B: person on the floor moves it), h15 (1.8 m, 1.5 B: the worker on it may
// move it), h2 (2.4 m, 2 B: limit for moving with a worker on it), h3 (3.6 m, 3 B: nobody on it while moving,
// any higher must be guyed or secured).
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const at = (o, x, y, z, parent) => { o.position.set(x, y, z); parent.add(o); return o; };
  const B = 1.2, L = 2.1, CAST = 0.16;

  at(P.box(5.0, 0.04, 4.0, m.cabinet, 0.01), 0.6, -0.02, 0, scene);
  const rig = new THREE.Group(); scene.add(rig);
  const cloth = new THREE.MeshStandardMaterial({ color: 0x2b3f63, roughness: 0.8 });
  const vest = new THREE.MeshStandardMaterial({ color: 0xf2b400, roughness: 0.6 });
  const skin = new THREE.MeshStandardMaterial({ color: 0x8a5a3c, roughness: 0.7 });
  const wood = new THREE.MeshStandardMaterial({ color: 0xb98a55, roughness: 0.75 });
  const person = (lean = 0) => {
    const g = new THREE.Group();
    [-1, 1].forEach(s => { at(P.cyl(0.055, 0.82, cloth), s * 0.09, 0.41, 0, g); at(P.box(0.11, 0.07, 0.24, m.rubber, 0.01), s * 0.09, 0.035, 0.03, g); });
    const torso = new THREE.Group(); torso.position.set(0, 0.82, 0); torso.rotation.x = lean; g.add(torso);
    at(P.box(0.36, 0.56, 0.22, vest, 0.04), 0, 0.28, 0, torso);
    at(new THREE.Mesh(new THREE.SphereGeometry(0.1, 32, 20), skin), 0, 0.68, 0, torso);
    at(new THREE.Mesh(new THREE.SphereGeometry(0.115, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), m.whitePlastic), 0, 0.71, 0, torso);
    [-1, 1].forEach(s => { const a = P.cyl(0.04, 0.55, cloth); a.rotation.x = -1.45; at(a, s * 0.21, 0.4, -0.22, torso); });
    return g;
  };
  const tubeBetween = (a, b, r, mat) => {
    const d = b.clone().sub(a), len = d.length();
    const c = P.cyl(r, len, mat, 12); c.position.copy(a).add(b).multiplyScalar(0.5);
    c.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); rig.add(c);
  };

  const build = H => {
    while (rig.children.length) rig.remove(rig.children[0]);
    const xs = [-B / 2, B / 2], zs = [-L / 2, L / 2];
    xs.forEach(x => zs.forEach(z => {
      at(P.cyl(0.07, 0.05, m.rubber), x, 0.07, z, rig);
      at(P.box(0.06, 0.08, 0.06, m.steel, 0.005), x, 0.14, z, rig);
      tubeBetween(V(x, CAST, z), V(x, H + 1.07, z), 0.024, m.galv);
    }));
    // end frame horizontals every 0.5 m, and at the platform
    zs.forEach(z => { for (let y = CAST + 0.1; y < H; y += 0.5) tubeBetween(V(-B / 2, y, z), V(B / 2, y, z), 0.018, m.galv); });
    // cross braces on the long sides, one X per lift
    xs.forEach(x => { for (let y = CAST + 0.1; y + 0.9 < H + 0.05; y += 1.0) { tubeBetween(V(x + Math.sign(x) * 0.03, y, -L / 2), V(x + Math.sign(x) * 0.03, y + 1.0, L / 2), 0.012, m.steel); tubeBetween(V(x + Math.sign(x) * 0.03, y + 1.0, -L / 2), V(x + Math.sign(x) * 0.03, y, L / 2), 0.012, m.steel); } });
    // horizontal plan brace at the base
    tubeBetween(V(-B / 2, CAST + 0.1, -L / 2), V(B / 2, CAST + 0.1, L / 2), 0.012, m.steel);
    // platform planks, guardrail, midrail, toe boards
    for (let i = 0; i < 4; i++) at(P.box(B / 4 - 0.01, 0.05, L + 0.08, wood, 0.004), -B / 2 + B / 8 + i * B / 4, H + 0.025, 0, rig);
    [1.07, 0.53].forEach(h => { xs.forEach(x => tubeBetween(V(x, H + h, -L / 2), V(x, H + h, L / 2), 0.02, m.yellowPaint)); zs.forEach(z => tubeBetween(V(-B / 2, H + h, z), V(B / 2, H + h, z), 0.02, m.yellowPaint)); });
    xs.forEach(x => at(P.box(0.02, 0.14, L, wood, 0.003), x, H + 0.12, 0, rig));
    zs.forEach(z => at(P.box(B, 0.14, 0.02, wood, 0.003), 0, H + 0.12, z, rig));
    // built-in ladder on the end frame
    for (let y = CAST + 0.3; y < H; y += 0.3) tubeBetween(V(-0.2, y, -L / 2 - 0.03), V(0.2, y, -L / 2 - 0.03), 0.01, m.steel);
  };

  const MODES = {
    ex: { H: 2.2, title: 'Platform 2.2 m = 1.83 B: only a person on the floor may move it', onTop: true, floor: true },
    h15: { H: 1.8, title: 'Platform 1.8 m = 1.5 B: the worker on it may move it', onTop: true, floor: false },
    h2: { H: 2.4, title: 'Platform 2.4 m = 2 B: the limit for moving it with a worker on it', onTop: true, floor: true },
    h3: { H: 3.6, title: 'Platform 3.6 m = 3 B: nobody on it while moving, and any higher it must be secured', onTop: false, floor: true },
  };
  const top = person(0), pusher = person(-0.3);
  scene.add(top); scene.add(pusher);
  const lT = ctx.label('', V(0, 4.9, 0));
  const lH = ctx.label('', V(B / 2 + 0.15, 1.1, L / 2), { cls: 'lo' });
  const lB = ctx.label('least base dimension B = 1.2 m', V(0, 0.05, L / 2 + 0.35), { cls: 'lo' });
  let mode = 'ex';
  const pose = () => {
    const c = MODES[mode];
    build(c.H);
    top.visible = c.onTop; top.position.set(0, c.H + 0.05, 0.3);
    pusher.visible = c.floor; pusher.position.set(B / 2 + 0.55, 0, 0.2); pusher.rotation.y = Math.PI / 2;
    lT.position.set(0, c.H + 1.55, 0); lT.setText(c.title);
    lH.position.set(B / 2 + 0.15, c.H, L / 2); lH.setText('platform ' + c.H + ' m');
  };
  pose();

  return {
    camera: { pos: [5.6, 4.3, 7.4], target: [0.3, 2.05, 0], fov: 44 },
    modes: [{ id: 'ex', label: 'Example 2.2 m' }, { id: 'h15', label: '1.5 B' }, { id: 'h2', label: '2 B' }, { id: 'h3', label: '3 B' }],
    setMode(id) { mode = id; pose(); },
    update() {},
    settle() { pose(); },
    info: {},
  };
}
