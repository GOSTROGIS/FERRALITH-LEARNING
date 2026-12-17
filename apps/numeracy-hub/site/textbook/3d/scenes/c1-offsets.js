// Pipe offsets laid out on a wall, drawn to scale (1 mm = 1 mm). One copper line steps up 300 mm through two fittings,
// with the offset triangle drawn on its centreline: offset (opposite), run (adjacent) and travel (hypotenuse), and the
// angle θ between run and travel. Pick a fitting angle (an 11¼° run of 1.5 m is too long for the wall) and the line is rebuilt with that angle's multipliers. In the
// parallel mode two lines 150 mm apart turn the same 45° offset, and the outer one starts its turn 150 × tan 22½° = 62 mm
// later so the spacing stays the same through the offset.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const board = P.box(1.5, 0.82, 0.02, new THREE.MeshStandardMaterial({ color: 0xece8e1, roughness: 0.9 }), 0.004); board.position.set(0, 0.45, -0.04); scene.add(board);
  for (let i = 0; i <= 15; i++) { const g = P.box(0.0012, 0.8, 0.001, new THREE.MeshStandardMaterial({ color: 0xd6d0c6 }), 0); g.position.set(-0.75 + i * 0.1, 0.45, -0.029); scene.add(g); }
  for (let j = 0; j <= 8; j++) { const g = P.box(1.5, 0.0012, 0.001, new THREE.MeshStandardMaterial({ color: 0xd6d0c6 }), 0); g.position.set(0, 0.05 + j * 0.1, -0.029); scene.add(g); }

  const OFFSET = 0.3, Y0 = 0.12, PR = 0.011;
  const ANG = { a22: 22.5, a30: 30, a45: 45, a60: 60 };
  const mult = { a22: [2.613, 2.414], a30: [2.0, 1.732], a45: [1.414, 1.0], a60: [1.155, 0.577] };
  const fitMat = m.copperWarm;
  let rig = null;
  const lineMat = c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.25, roughness: 0.4 });
  const seg = (a, b, mat, r = 0.0032) => { const d = b.clone().sub(a), mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 12), mat); mesh.position.copy(a).add(b).multiplyScalar(0.5); mesh.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return mesh; };
  const fitting = (p, dir1, dir2, g) => {      // a socket ring on each side of the bend
    [dir1.clone().negate(), dir2].forEach(d => { const s = P.cyl(PR + 0.0028, 0.026, fitMat, 32); s.position.copy(p).addScaledVector(d, 0.022); s.quaternion.setFromUnitVectors(V(0, 1, 0), d); g.add(s); });
    const k = new THREE.Mesh(new THREE.SphereGeometry(PR + 0.0028, 24, 16), fitMat); k.position.copy(p); g.add(k);
  };
  const pipeLine = (x0, y0, theta, g) => {     // run in, offset, run out. Returns the corner points on the centreline.
    const run = OFFSET / Math.tan(theta), A = V(x0, y0, 0), C = V(x0 + run, y0 + OFFSET, 0);
    const pts = [[-0.72, y0, 0], [A.x, A.y, 0], [C.x, C.y, 0], [0.72, C.y, 0]];
    g.add(P.tube(pts, PR, m.copper, { bend: 0.0001 }));
    const d0 = V(1, 0, 0), d1 = C.clone().sub(A).normalize();
    fitting(A, d0, d1, g); fitting(C, d1, d0, g);
    [-0.72, 0.72].forEach(x => { const strap = P.box(0.012, 0.035, 0.026, m.galv, 0.002); strap.position.set(x * 0.92, x < 0 ? y0 : C.y, -0.012); g.add(strap); });
    return { A, C, run };
  };

  const labels = {};
  const Lb = (k, cls) => { labels[k] = ctx.label('', V(0, 0, 0), cls ? { cls } : {}); labels[k].visible = false; return labels[k]; };
  ['off', 'run', 'trav', 'ang', 'calc', 'gap', 'late'].forEach(k => Lb(k, k === 'off' ? 'hi' : k === 'run' ? 'lo' : k === 'calc' || k === 'late' ? 'hi' : null));
  const put = (k, text, p) => { labels[k].setText(text); labels[k].position.copy(p); labels[k].visible = true; };
  const sides = [];

  const build = id => {
    if (rig) { scene.remove(rig); rig.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    rig = new THREE.Group(); scene.add(rig); sides.length = 0;
    Object.values(labels).forEach(l => { l.visible = false; });
    if (id === 'parallel') {
      const th = Math.PI / 4, gap = 0.15, d = gap * Math.tan(th / 2);
      const up = pipeLine(-0.35, Y0 + gap, th, rig), lo = pipeLine(-0.35 + d, Y0, th, rig);
      const red = lineMat(0xd2181f), blue = lineMat(0x16338c);
      rig.add(seg(V(up.A.x, Y0, 0.02), V(lo.A.x, Y0, 0.02), red, 0.003));
      [up.A.x, lo.A.x].forEach(x => rig.add(seg(V(x, Y0 - 0.03, 0.02), V(x, Y0 + gap + 0.03, 0.02), red, 0.0016)));
      const mid = up.A.clone().add(lo.C).multiplyScalar(0.5), n = V(-1, 1, 0).normalize();
      const foot = mid.clone().addScaledVector(n, -gap / 2), head = mid.clone().addScaledVector(n, gap / 2);
      rig.add(seg(foot.setZ(0.02), head.setZ(0.02), blue, 0.0022));
      rig.add(seg(V(-0.6, Y0, 0.02), V(-0.6, Y0 + gap, 0.02), blue, 0.0022));
      put('gap', 'Spacing 150 mm', V(-0.6, Y0 + gap / 2, 0.04));
      put('late', 'Outer line starts 62 mm later', V((up.A.x + lo.A.x) / 2, Y0 - 0.06, 0.04));
      put('calc', '150 × tan 22½° = 150 × 0.4142 = 62 mm', V(0.15, 0.08, 0.04));
      put('ang', 'Spacing holds through the offset', head.clone().add(V(0.05, 0.02, 0.02)));
      return;
    }
    const th = ANG[id] * Math.PI / 180, { A, C, run } = pipeLine(-0.42, Y0, th, rig), B = V(C.x, A.y, 0);
    const z = 0.022, red = lineMat(0xd2181f), blue = lineMat(0x16338c), gold = lineMat(0xbf8d00);
    const sOff = seg(B.clone().setZ(z), C.clone().setZ(z), red), sRun = seg(A.clone().setZ(z), B.clone().setZ(z), blue), sTr = seg(A.clone().setZ(z + 0.003), C.clone().setZ(z + 0.003), gold, 0.0026);
    rig.add(sOff, sRun, sTr); sides.push(sOff, sRun, sTr);
    const sq = 0.025; rig.add(seg(V(B.x - sq, B.y, z), V(B.x - sq, B.y + sq, z), lineMat(0x625d58), 0.0012), seg(V(B.x - sq, B.y + sq, z), V(B.x, B.y + sq, z), lineMat(0x625d58), 0.0012));
    const arcR = Math.min(0.09, run * 0.45), arc = new THREE.Mesh(new THREE.TorusGeometry(arcR, 0.0018, 8, 48, th), lineMat(0x1a1512)); arc.position.copy(A).setZ(z); rig.add(arc);
    const [kt, kr] = mult[id], tr = Math.round(300 / Math.sin(th)), rn = Math.round(300 / Math.tan(th)), deg = ANG[id] === 22.5 ? '22½' : String(ANG[id]);
    put('off', 'Offset 300 mm', V(B.x + 0.07, (B.y + C.y) / 2, z));
    put('run', 'Run ' + rn + ' mm', V((A.x + B.x) / 2, A.y - 0.045, z));
    put('trav', 'Travel ' + tr + ' mm', A.clone().add(C).multiplyScalar(0.5).add(V(-0.06, 0.04, z)));
    put('ang', 'θ = ' + deg + '°', A.clone().add(V(arcR + 0.035, 0.012, z)));
    put('calc', 'travel = 300 × ' + kt.toFixed(3) + ' = ' + tr + ' mm · run = 300 × ' + kr.toFixed(3) + ' = ' + rn + ' mm', V(0.1, 0.78, 0.02));
  };
  let tt = 0;
  const pose = t => { sides.forEach((s, i) => { s.material.emissiveIntensity = 0.2 + 0.6 * Math.max(0, Math.sin(t * 1.6 - i * 2.1)); }); };
  build('a45');
  return {
    camera: { pos: [0, 0.48, 1.55], target: [0, 0.42, 0], fov: 36 },
    minDistance: 0.3,
    modes: [{ id: 'a45', label: '45°' }, { id: 'a60', label: '60°' }, { id: 'a30', label: '30°' }, { id: 'a22', label: '22½°' }, { id: 'parallel', label: 'Parallel offset' }],
    setMode(id) { build(id); },
    phase(t) { tt = t; pose(t); },
    update(dt) { tt += dt; pose(tt); },
    info: {},
  };
}
