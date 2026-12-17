// Acetylene draw limit, Level 1 B3. After the Millwright Level 2 Oxyacetylene module.
// Acetylene cylinders feed a heating torch through a flashback arrestor. Gas is shown as moving beads.
// Modes: single (one 300 ft3 cylinder asked for 60 ft3/h, above its 42.9 ft3/h limit, so acetone
// is drawn) and manifold (two cylinders on a manifold, 30 ft3/h each, inside the limit).
// Cylinder and tip sizes are illustrative.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const grp = new THREE.Group(); scene.add(grp);
  const cylAt = (x) => {
    const g = new THREE.Group();
    const body = P.cyl(0.22, 1.3, m.redPaint, 32); body.position.set(0, 0.65, 0); g.add(body);
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), m.redPaint);
    top.position.set(0, 1.3, 0); g.add(top);
    const valve = P.cyl(0.05, 0.16, m.steel); valve.position.set(0, 1.58, 0); g.add(valve);
    g.position.set(x, 0, 0); grp.add(g); return g;
  };
  const c1 = cylAt(-1.4), c2 = cylAt(-0.8);
  const man = P.tube([V(-1.4, 1.66), V(-0.2, 1.66)], 0.03, m.steel); grp.add(man);
  const hoseA = P.tube([V(-0.2, 1.66), V(0.0, 1.66), V(0.6, 1.2), V(1.6, 1.2)], 0.035, m.redPaint, { bend: 0.2 }); grp.add(hoseA);
  const hoseSingle = P.tube([V(-1.4, 1.66), V(-1.4, 1.9), V(-0.2, 1.9), V(-0.2, 1.66)], 0.035, m.redPaint, { bend: 0.15 }); grp.add(hoseSingle);
  const arr = P.cyl(0.06, 0.2, m.yellowPaint); arr.rotation.z = Math.PI / 2; arr.position.set(0.2, 1.42, 0); grp.add(arr);
  const torch = P.cyl(0.05, 0.7, m.steel); torch.rotation.z = Math.PI / 2; torch.position.set(1.95, 1.2, 0); grp.add(torch);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.4, 16), m.bluePaint);
  flame.rotation.z = -Math.PI / 2; flame.position.set(2.5, 1.2, 0); grp.add(flame);
  const path = new THREE.CatmullRomCurve3([V(-0.2, 1.66), V(0.0, 1.66), V(0.6, 1.2), V(1.6, 1.2)]);
  const beads = [];
  for (let i = 0; i < 8; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), m.yellowPaint); grp.add(b); beads.push(b); }
  const msg = ctx.label('', V(0, 2.4), { cls: 'hi' });
  const c1l = ctx.label('', V(-1.4, -0.25), { cls: 'lo' });
  const c2l = ctx.label('', V(-0.8, -0.55), { cls: 'lo' });
  ctx.label('flashback arrestor', V(0.2, 1.75), { cls: 'lo' });
  ctx.label('heating tip 60 ft³/h', V(2.3, 0.85), { cls: 'lo' });
  let mode = 'single', t = 0;
  const set = (id) => {
    mode = id;
    const single = id === 'single';
    c2.visible = !single; man.visible = !single; hoseSingle.visible = single;
    c1l.setText(single ? 'cylinder 1: 60 ft³/h, limit 42.9' : 'cylinder 1: 30 ft³/h');
    c2l.visible = !single; c2l.setText('cylinder 2: 30 ft³/h');
    msg.setText(single ? 'over the draw limit: acetone is drawn, pale flame with orange flecks' : 'manifold: each cylinder inside its 1/7 per hour limit');
  };
  set('single');
  return {
    camera: { pos: [0.4, 1.6, 5.2], target: [0.4, 1.0, 0], fov: 40 },
    modes: [{ id: 'single', label: 'One cylinder' }, { id: 'manifold', label: 'Manifold' }],
    setMode(id) { set(id); },
    update(dt) {
      t += dt || 0.016;
      beads.forEach((b, i) => b.position.copy(path.getPointAt(((t * 0.35) + i / beads.length) % 1)));
      flame.scale.set(1, 1 + 0.08 * Math.sin(t * 20), 1);
    },
    settle() { t = 0; beads.forEach((b, i) => b.position.copy(path.getPointAt(i / beads.length))); },
    info: {},
  };
}
