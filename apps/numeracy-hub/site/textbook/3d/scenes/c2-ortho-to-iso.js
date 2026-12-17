// One piping run, A to B east, B to C north, then a riser up from C to D, inside a glass projection box. Its plan is
// cast on the floor, its front elevation on the back wall and its side elevation on the right wall. The camera has a very
// narrow lens and stands far back, so the views come out close to true projections: plan straight down, front elevation
// looking north, side elevation looking west, and the isometric along the cube diagonal, where the three axes show 120°
// apart and the two horizontal ones lie at 30° to the horizontal.
export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const A = V(-0.3, 0.12, 0.14), B = V(0.2, 0.12, 0.14), C = V(0.2, 0.12, -0.14), D = V(0.2, 0.42, -0.14);
  const run = P.tube([A, B, C, D].map(p => [p.x, p.y, p.z]), 0.013, m.copper, { bend: 0.035 }); run.traverse(o => { o.castShadow = false; }); scene.add(run);   // no shadow on the plan pane
  [A, D].forEach(p => { const cap = new THREE.Mesh(new THREE.SphereGeometry(0.016, 20, 14), m.copperWarm); cap.position.copy(p); scene.add(cap); });

  // the glass box: floor (plan), back wall (front elevation), right wall (side elevation)
  const BX = 0.45, BZ = -0.3, FLOOR = 0.0;
  const paneMat = new THREE.MeshPhysicalMaterial({ color: 0xdde8ff, roughness: 0.1, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false });
  const floorP = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), paneMat); floorP.rotation.x = -Math.PI / 2; floorP.position.set(0, FLOOR + 0.002, 0); scene.add(floorP);
  const backP = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.55), paneMat); backP.position.set(0, 0.275, BZ); scene.add(backP);
  const sideP = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.55), paneMat); sideP.rotation.y = -Math.PI / 2; sideP.position.set(BX, 0.275, 0); scene.add(sideP);
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x9aa3ab, metalness: 0.6, roughness: 0.4 });
  const edge = (a, b, mat = frameMat, r = 0.0025) => { const d = b.clone().sub(a), e = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), mat); e.position.copy(a).add(b).multiplyScalar(0.5); e.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); scene.add(e); return e; };
  [[-0.45, 0, -0.3, 0.45, 0, -0.3], [-0.45, 0, 0.3, 0.45, 0, 0.3], [-0.45, 0, -0.3, -0.45, 0, 0.3], [0.45, 0, -0.3, 0.45, 0, 0.3], [-0.45, 0.55, -0.3, 0.45, 0.55, -0.3], [0.45, 0.55, -0.3, 0.45, 0.55, 0.3], [-0.45, 0, -0.3, -0.45, 0.55, -0.3], [0.45, 0, -0.3, 0.45, 0.55, -0.3], [0.45, 0, 0.3, 0.45, 0.55, 0.3]].forEach(e => edge(V(e[0], e[1], e[2]), V(e[3], e[4], e[5])));

  // the projections, drawn as dark object lines on each pane, and the projectors that carry each point there
  const ink = new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.6 });
  const proj = { plan: p => V(p.x, FLOOR + 0.004, p.z), front: p => V(p.x, p.y, BZ + 0.004), side: p => V(BX - 0.004, p.y, p.z) };
  const projLines = {};
  Object.entries(proj).forEach(([k, f]) => {
    projLines[k] = [[A, B], [B, C], [C, D]].map(([a, b]) => { const pa = f(a), pb = f(b); return pa.distanceTo(pb) > 0.001 ? edge(pa, pb, ink, 0.004) : null; }).filter(Boolean);
    [C, D].forEach(p => { const dot = new THREE.Mesh(new THREE.SphereGeometry(0.008, 12, 8), ink); dot.position.copy(f(p)); scene.add(dot); });   // a riser seen end-on is a dot in a circle
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.003, 8, 32), ink); ring.rotation.x = Math.PI / 2; ring.position.copy(proj.plan(C)); scene.add(ring);
  const projMat = new THREE.MeshStandardMaterial({ color: 0x9e1217, transparent: true, opacity: 0.7 });
  const projectors = [];
  [A, B, C, D].forEach(p => Object.values(proj).forEach(f => { const q = f(p); if (p.distanceTo(q) > 0.01) projectors.push(edge(p, q, projMat, 0.0018)); }));

  // labels
  const Lb = (t, p, cls) => ctx.label(t, p, cls ? { cls } : {});
  [['A', A], ['B', B], ['C', C], ['D', D]].forEach(([t, p]) => Lb(t, p.clone().add(V(-0.03, 0.035, 0.02)), 'hi'));
  const paneLabs = [Lb('Plan, looking down', V(-0.32, 0.01, 0.27)), Lb('Front elevation, looking north', V(-0.25, 0.5, BZ + 0.01)), Lb('Side elevation, looking west', V(BX, 0.5, 0.2))];

  // views: far back with a narrow lens, so the picture is close to a true projection
  const T0 = V(0, 0.24, 0), DIST = 7.2;
  const views = {
    iso: V(1, 1, 1).normalize(), plan: V(0, 1, 0.0008).normalize(), front: V(0, 0, 1), side: V(1, 0, 0), box: V(0.9, 0.62, 1.25).normalize(),
  };
  let want = null, moveT = 0, tt = 0;
  const setMode = id => {
    want = { pos: T0.clone().addScaledVector(views[id], id === 'box' ? 7.4 : DIST), target: T0.clone() }; moveT = 1.2;
    projectors.forEach(p => { p.visible = id === 'box'; });
    paneLabs.forEach(l => { l.visible = id === 'box' || id === 'plan' || id === 'front' || id === 'side'; });
  };
  const S = {
    camera: { pos: T0.clone().addScaledVector(views.box, 7.4).toArray(), target: T0.toArray(), fov: 9 },
    minDistance: 1.5,
    modes: [{ id: 'box', label: 'Projection box' }, { id: 'plan', label: 'Plan' }, { id: 'front', label: 'Front elevation' }, { id: 'side', label: 'Side elevation' }, { id: 'iso', label: 'Isometric' }],
    setMode,
    phase(t) { tt = t; },
    update(dt) {
      tt += dt;
      if (moveT > 0 && want) { const k = 1 - Math.pow(0.0015, dt); camera.position.lerp(want.pos, k); controls.target.lerp(want.target, k); camera.up.set(0, 1, 0); moveT -= dt * 0.8; }
    },
    settle() { if (want) { camera.position.copy(want.pos); controls.target.copy(want.target); } },
    info: {},
  };
  setMode('box');
  return S;
}
