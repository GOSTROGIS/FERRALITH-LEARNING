// Split system suction line from an evaporator down to a condensing unit.
// Falling mode: the line falls continuously, so oil (gold dots) drains with the vapour to the unit.
// Sag mode: a low spot in a poorly supported line collects oil, which sits there instead of returning.
// Slopes are drawn much steeper than the real 1/4 in per foot so they can be seen.

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const phys = o => new THREE.MeshPhysicalMaterial(o);

  const evap = P.box(0.28, 0.14, 0.12, phys({ color: 0xdedbd2, roughness: 0.5 }), 0.01); evap.position.set(-0.62, 0.58, 0); scene.add(evap);
  ctx.label('Evaporator', V(-0.62, 0.69, 0.06));
  const cu = P.box(0.26, 0.24, 0.2, phys({ color: 0x8a8f96, metalness: 0.4, roughness: 0.4 }), 0.012); cu.position.set(0.62, 0.12, 0); scene.add(cu);
  ctx.label('Condensing unit', V(0.62, 0.28, 0.1));

  const paths = {
    fall: [V(-0.48, 0.56), V(-0.4, 0.56), V(-0.4, 0.46), V(0.4, 0.2), V(0.49, 0.16)],
    sag: [V(-0.48, 0.56), V(-0.4, 0.56), V(-0.4, 0.46), V(-0.05, 0.36), V(0.08, 0.26), V(0.2, 0.36), V(0.4, 0.2), V(0.49, 0.16)],
  };
  const lineGroup = new THREE.Group(); scene.add(lineGroup);
  const dotMat = new THREE.MeshStandardMaterial({ color: 0xffbc00, emissive: 0xffbc00, emissiveIntensity: 0.9 });
  const dots = []; for (let i = 0; i < 14; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.009, 12, 8), dotMat); scene.add(d); dots.push(d); }
  const pool = new THREE.Mesh(new THREE.SphereGeometry(0.022, 20, 12), dotMat); pool.scale.set(2.2, 0.6, 1); scene.add(pool);
  const note = ctx.label('', V(0.0, 0.62, 0.05), { cls: 'lo' });
  const poolL = ctx.label('Oil pools in the sag', V(0.08, 0.18, 0.05), { cls: 'hi' });

  let mode = 'fall', curve, t = 0;
  const build = () => {
    lineGroup.clear();
    const pts = paths[mode];
    lineGroup.add(P.tube(pts, 0.011, m.copperWarm, { bend: 0.02 }));
    curve = new THREE.CurvePath();
    for (let i = 0; i < pts.length - 1; i++) curve.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
    pool.visible = mode === 'sag'; poolL.visible = mode === 'sag';
    pool.position.set(0.08, 0.27, 0);
    note.setText(mode === 'fall' ? 'Continuous fall: oil drains to the unit' : 'Sag: oil stays in the low spot');
  };
  const place = () => {
    dots.forEach((d, i) => {
      let u = (t * 0.12 + i / dots.length) % 1;
      // in a sag, dots that reach the low spot stop there
      if (mode === 'sag' && u > 0.55) u = 0.55 - (i % 3) * 0.008;
      d.position.copy(curve.getPointAt(u));
    });
  };
  build(); place();

  return {
    camera: { pos: [0, 0.38, 1.5], target: [0, 0.36, 0], fov: 40 },
    noFloor: true,
    modes: [{ id: 'fall', label: 'Continuous fall' }, { id: 'sag', label: 'Sag in the line' }],
    setMode(id) { mode = id; build(); place(); },
    update(dt) { t += dt; place(); },
    settle() { t = 2.3; place(); },
    info: {},
  };
}
