// The ASHRAE 34 safety groups that B52 uses, built as a shelving unit. Columns are toxicity (A lower, B higher), shelves
// are flammability (1 at the bottom with no flame spread, then 2L, 2 and 3 at the top). Example refrigerants stand on
// their shelf as cylinders. Flames grow shelf by shelf, slow and low for 2L, taller for 2, tallest for 3, and a haze
// hangs in the B column for higher toxicity. The Older groups mode marks Group 1 (A1) and Group 3 (highly flammable).
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const ROWS = ['1', '2L', '2', '3'], COLS = ['A', 'B'], BW = 0.36, SH = 0.16, Y0 = 0.06, D = 0.18;
  const cx = c => (c === 0 ? -1 : 1) * BW / 2, ry = r => Y0 + r * SH;
  const tint = (c, r) => new THREE.Color().setHSL(0.33 - 0.33 * Math.min(1, (r / 3) * 0.8 + c * 0.35), 0.45, 0.82);
  // frame, shelves and coloured back panels
  const frame = new THREE.MeshStandardMaterial({ color: 0x3b3f45, metalness: 0.4, roughness: 0.5 });
  [-BW, 0, BW].forEach(x => { const post = P.box(0.016, 4 * SH + 0.04, D, frame, 0.003); post.position.set(x, Y0 + 2 * SH, 0); scene.add(post); });
  for (let r = 0; r <= 4; r++) { const s = P.box(2 * BW + 0.016, 0.012, D, frame, 0.002); s.position.set(0, ry(r), 0); scene.add(s); }
  COLS.forEach((_, c) => ROWS.forEach((__, r) => { const b = P.box(BW - 0.016, SH - 0.012, 0.006, new THREE.MeshStandardMaterial({ color: tint(c, r), roughness: 0.8 }), 0.002); b.position.set(cx(c), ry(r) + SH / 2, -D / 2 + 0.004); scene.add(b); }));
  const plinth = P.box(2 * BW + 0.1, 0.05, D + 0.08, m.charcoal, 0.006); plinth.position.y = 0.025; scene.add(plinth);

  // cylinders
  const cylinder = () => {
    const g = new THREE.Group();
    const body = P.cyl(0.021, 0.075, m.cabinet, 32); body.position.y = 0.0375; g.add(body);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.021, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), m.cabinet); dome.position.y = 0.075; g.add(dome);
    const neck = P.cyl(0.006, 0.014, m.brass, 16); neck.position.y = 0.1; g.add(neck);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0025, 8, 20), m.brass); wheel.rotation.x = Math.PI / 2; wheel.position.y = 0.108; g.add(wheel);
    return g;
  };
  const EX = { A1: ['R-134a', 'R-410A', 'R-744'], B1: ['R-123'], A2L: ['R-32', 'R-1234yf'], B2L: ['R-717 ammonia'], A2: ['R-152a'], B2: [], A3: ['R-290', 'R-600a'], B3: [] };
  const flames = [];
  COLS.forEach((col, c) => ROWS.forEach((row, r) => {
    const key = col + row, list = EX[key];
    list.forEach((name, i) => {
      const x = cx(c) + (i - (list.length - 1) / 2) * 0.09, cy = cylinder(); cy.position.set(x, ry(r) + 0.006, 0.01); scene.add(cy);
      ctx.label(name, V(x, ry(r) + 0.13, 0.05));
    });
    if (!list.length) ctx.label('no common examples', V(cx(c), ry(r) + 0.06, 0.05));
    ctx.label(key, V(cx(c) + BW / 2 - 0.035, ry(r) + SH - 0.025, -0.05), { cls: 'hi' });
    // flames at the front edge of the shelf, bigger with each step of flammability
    if (r > 0) for (let k = 0; k < 3; k++) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.008 + 0.003 * r, 0.02 + 0.016 * r * r / 2, 16), new THREE.MeshStandardMaterial({ color: 0xff7a1a, emissive: 0xff7a1a, emissiveIntensity: 1.2, transparent: true, opacity: 0.9 }));
      f.position.set(cx(c) - 0.1 + k * 0.1, ry(r) + 0.012 + f.geometry.parameters.height / 2, D / 2 - 0.02); scene.add(f); flames.push([f, r, k + c * 3]);
    }
  }));
  // a haze in the higher toxicity column
  const haze = new THREE.InstancedMesh(new THREE.SphereGeometry(0.018, 12, 8), new THREE.MeshBasicMaterial({ color: 0xa8c23a, transparent: true, opacity: 0.18, depthWrite: false }), 60);
  const hseed = Array.from({ length: 60 }, () => [Math.random(), Math.random(), Math.random() * 7]); scene.add(haze);

  // axis labels
  ctx.label('A: lower toxicity', V(cx(0), Y0 + 4 * SH + 0.05, 0.05)); ctx.label('B: higher toxicity', V(cx(1), Y0 + 4 * SH + 0.05, 0.05), { cls: 'hi' });
  const names = ['No flame spread', 'Lower flammability, burns slowly', 'Flammable', 'Higher flammability'];
  ROWS.forEach((row, r) => ctx.label(row + ': ' + names[r], V(-BW - 0.2, ry(r) + SH / 2, 0.05), r === 3 ? { cls: 'hi' } : {}));
  // older groups, shown on request
  const oldMat = new THREE.MeshStandardMaterial({ color: 0x16338c, emissive: 0x16338c, emissiveIntensity: 0.4 });
  const outline = (x0, y0, x1, y1) => { const g = new THREE.Group(); [[x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1], [x0, y1, x0, y0]].forEach(([a, b, c2, d]) => { const s = new THREE.Vector3(a, b, D / 2 + 0.01), e = new THREE.Vector3(c2, d, D / 2 + 0.01), dir = e.clone().sub(s), bar = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, dir.length(), 8), oldMat); bar.position.copy(s).add(e).multiplyScalar(0.5); bar.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize()); g.add(bar); }); scene.add(g); return g; };
  const old = [outline(-BW + 0.01, ry(0) + 0.008, -0.01, ry(1) - 0.004), outline(-BW + 0.01, ry(3) + 0.008, BW - 0.01, ry(4) - 0.004)];
  const oldLabs = [ctx.label('Group 1', V(-BW - 0.04, ry(0) + 0.03, D / 2 + 0.02), { cls: 'lo' }), ctx.label('Group 3', V(BW + 0.06, ry(3) + 0.03, D / 2 + 0.02), { cls: 'lo' }), ctx.label('Group 2 example: ammonia', V(BW + 0.12, ry(1) + 0.08, D / 2 + 0.02), { cls: 'lo' })];
  const setOld = on => { old.forEach(o => { o.visible = on; }); oldLabs.forEach(l => { l.visible = on; }); };
  setOld(false);

  const dummy = new THREE.Object3D();
  const pose = t => {
    flames.forEach(([f, r, k]) => { const speed = r === 1 ? 4 : r === 2 ? 9 : 14; f.scale.set(1, 0.8 + 0.3 * Math.sin(t * speed + k * 1.3) * (r === 1 ? 0.5 : 1), 1); f.material.opacity = r === 1 ? 0.55 : 0.9; });
    for (let i = 0; i < 60; i++) { const [a, b, p] = hseed[i]; dummy.position.set(cx(1) + (a - 0.5) * (BW - 0.04), Y0 + ((b + t * 0.03) % 1) * 4 * SH, (Math.sin(t * 0.5 + p) * 0.5) * (D - 0.04)); dummy.scale.setScalar(0.7 + 0.6 * Math.sin(t + p) ** 2); dummy.updateMatrix(); haze.setMatrixAt(i, dummy.matrix); }
    haze.instanceMatrix.needsUpdate = true;
  };
  let tt = 0;
  return {
    camera: { pos: [0.12, 0.52, 1.75], target: [0.02, 0.38, 0], fov: 34 },
    minDistance: 0.3,
    modes: [{ id: 'groups', label: 'Safety groups' }, { id: 'old', label: 'Older groups' }],
    setMode(id) { setOld(id === 'old'); },
    phase(t) { tt = t; pose(t); },
    update(dt) { tt += dt; pose(tt); },
    info: {},
  };
}
