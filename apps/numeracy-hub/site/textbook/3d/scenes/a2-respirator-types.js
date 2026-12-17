// The two families of respirator on two heads, with the air shown moving. On the left, a half face cartridge
// respirator (negative pressure): the breath pulls air in through the two cartridges, and a gap at the seal by
// the cheek pulls dirty air straight in past them. On the right, a full face piece fed by a hose from a cylinder
// on the back (positive pressure, as with SCBA): clean air is pushed in, so the same gap blows outward. Blue dots
// are clean air, brown dots are contaminated air. The masks are see through so the inside can be watched.

export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  const floor = P.box(3, 0.04, 2, new THREE.MeshStandardMaterial({ color: 0x8e9196, roughness: 0.9 }), 0.005); floor.position.y = -0.02; scene.add(floor);
  const back = P.box(3, 1.4, 0.05, new THREE.MeshStandardMaterial({ color: 0xd9d4cc, roughness: 0.95 }), 0.005); back.position.set(0, 0.7, -0.6); scene.add(back);
  // dirty air: a faint haze box on the left side only, standing in for the work area
  const skin = new THREE.MeshPhysicalMaterial({ color: 0x8a5a3c, roughness: 0.6 });
  const shell = new THREE.MeshPhysicalMaterial({ color: 0xe6eef6, roughness: 0.1, transmission: 0.6, thickness: 0.004, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false });
  const rubber = new THREE.MeshPhysicalMaterial({ color: 0x2a2c30, roughness: 0.6 });
  const maskM = new THREE.MeshPhysicalMaterial({ color: 0x9aa0a8, roughness: 0.55, side: THREE.DoubleSide });

  // ---------------------------------------------------------------- a head on a stand, facing +z
  const head = (x) => {
    const g = new THREE.Group(); g.position.set(x, 0, 0); scene.add(g);
    const stand = P.cyl(0.03, 0.55, m.charcoal, 20); stand.position.y = 0.275; g.add(stand);
    const base = P.cyl(0.12, 0.03, m.charcoal, 32); base.position.y = 0.015; g.add(base);
    const neck = P.cyl(0.055, 0.12, skin, 24); neck.position.y = 0.6; g.add(neck);
    const sk = new THREE.Mesh(new THREE.SphereGeometry(0.1, 40, 28), skin); sk.scale.set(0.9, 1.15, 1.02); sk.position.y = 0.76; g.add(sk);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.05, 16), skin); nose.rotation.x = Math.PI / 2; nose.position.set(0, 0.765, 0.112); g.add(nose);
    [-1, 1].forEach(s => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 8), new THREE.MeshPhysicalMaterial({ color: 0x1b1c1f })); e.position.set(s * 0.035, 0.79, 0.092); g.add(e); });
    const mouth = V(x, 0.725, 0.1);
    return { g, mouth };
  };

  // ---------------------------------------------------------------- left: half face cartridge respirator
  const L = head(-0.42);
  const half = new THREE.Mesh(new THREE.SphereGeometry(0.075, 40, 20, Math.PI * 0.5 - Math.PI * 0.42, Math.PI * 0.84, Math.PI * 0.2, Math.PI * 0.6), maskM);
  half.scale.set(1.0, 0.85, 0.9); half.position.set(0, 0.71, 0.06); L.g.add(half);
  const valveF = P.cyl(0.022, 0.02, rubber, 24); valveF.rotation.x = Math.PI / 2; valveF.position.set(0, 0.715, 0.135); L.g.add(valveF);
  const cartM = new THREE.MeshPhysicalMaterial({ color: 0xd8a51a, roughness: 0.5 });
  const carts = [-1, 1].map(s => {
    const c = P.cyl(0.032, 0.03, cartM, 32); c.rotation.z = Math.PI / 2; c.rotation.y = s * 0.7; c.position.set(s * 0.07, 0.71, 0.11); L.g.add(c);
    const grill = new THREE.Mesh(new THREE.CircleGeometry(0.026, 24), new THREE.MeshStandardMaterial({ color: 0x5a4a1a, roughness: 0.9 })); grill.position.copy(c.position).add(V(s * 0.017, 0, 0.013)); grill.rotation.y = s * (Math.PI / 2 - 0.7); L.g.add(grill);
    return V(-0.42 + s * 0.1, 0.71, 0.12);
  });
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.004, 6, 48), rubber); strap.rotation.x = Math.PI / 2 - 0.25; strap.position.set(0, 0.745, -0.005); L.g.add(strap);
  const gapL = V(-0.42 - 0.06, 0.77, 0.08);   // the leak at the cheek

  // ---------------------------------------------------------------- right: full face piece, hose and a cylinder on a harness behind
  const R = head(0.42);
  const full = new THREE.Mesh(new THREE.SphereGeometry(0.098, 40, 24, Math.PI * 0.5 - Math.PI * 0.4, Math.PI * 0.8, Math.PI * 0.15, Math.PI * 0.62), shell);
  full.scale.set(1.0, 1.3, 0.75); full.position.set(0, 0.765, 0.065); R.g.add(full);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.01, 10, 48), rubber); rim.position.set(0, 0.765, 0.09); rim.scale.set(0.95, 1.3, 1); R.g.add(rim);
  const reg = P.cyl(0.028, 0.04, rubber, 24); reg.rotation.x = Math.PI / 2; reg.position.set(0, 0.7, 0.14); R.g.add(reg);
  const tank = new THREE.Group(); tank.position.set(0.42 + 0.2, 1.02, -0.18); tank.rotation.x = Math.PI; scene.add(tank);
  const tb = P.cyl(0.075, 0.5, new THREE.MeshPhysicalMaterial({ color: 0xffbc00, roughness: 0.4, clearcoat: 0.6 }), 32); tb.position.y = 0.25; tank.add(tb);
  const td = new THREE.Mesh(new THREE.SphereGeometry(0.075, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), tb.material); td.position.y = 0.5; tank.add(td);
  const tv = P.cyl(0.02, 0.05, m.chrome, 16); tv.position.y = 0.58; tank.add(tv);
  const hosePts = [V(0.62, 0.44, -0.18), V(0.62, 0.42, -0.02), V(0.52, 0.56, 0.14), V(0.44, 0.66, 0.17), V(0.42, 0.7, 0.16)];
  const hose = P.tube(hosePts, 0.012, rubber, { bend: 0.06, radial: 12 }); scene.add(hose);
  const gapR = V(0.42 - 0.078, 0.82, 0.09);

  // ---------------------------------------------------------------- air: dots running along paths
  const clean = new THREE.MeshBasicMaterial({ color: 0x3fa7e6 }), dirty = new THREE.MeshBasicMaterial({ color: 0x8a5a2a });
  const dot = new THREE.SphereGeometry(0.0045, 8, 6);
  const streams = [];
  const stream = (pts, mat, n, speed, side) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const ds = []; for (let i = 0; i < n; i++) { const d = new THREE.Mesh(dot, mat); d.renderOrder = 5; d.material.depthTest = false; scene.add(d); ds.push({ d, u: i / n }); }
    streams.push({ curve, ds, speed, side }); return curve;
  };
  // negative pressure: through each cartridge to the mouth, and dirty air in at the gap
  carts.forEach((c, i) => { const s = i ? 1 : -1; stream([c.clone().add(V(s * 0.12, 0.02, 0.06)), c.clone().add(V(s * 0.02, 0, 0)), V(-0.42 + s * 0.03, 0.72, 0.1), L.mouth], i ? clean : clean, 14, 0.5, 'neg'); });
  carts.forEach((c, i) => { const s = i ? 1 : -1; stream([c.clone().add(V(s * 0.2, 0.06, 0.12)), c.clone().add(V(s * 0.12, 0.02, 0.06))], dirty, 6, 0.5, 'neg'); });
  stream([gapL.clone().add(V(-0.14, 0.05, 0.1)), gapL.clone().add(V(-0.02, 0, 0.01)), gapL, V(-0.43, 0.74, 0.1), L.mouth], dirty, 12, 0.45, 'neg');
  // positive pressure: from the hose into the face piece, to the mouth, and out at the gap
  stream([V(0.42, 0.7, 0.16), V(0.42, 0.72, 0.12), R.mouth], clean, 10, 0.6, 'pos');
  stream([V(0.42, 0.72, 0.12), V(0.38, 0.79, 0.1), gapR, gapR.clone().add(V(-0.03, 0.01, 0.02)), gapR.clone().add(V(-0.15, 0.06, 0.1))], clean, 12, 0.45, 'pos');
  stream([...hosePts].reverse().reverse(), clean, 22, 0.35, 'pos');

  // ---------------------------------------------------------------- labels
  const Lb = (t, p, cls) => ctx.label(t, p, cls ? { cls } : {});
  const NEG = [
    Lb('Negative pressure: the breath pulls air through the cartridges', V(-0.7, 1.0, 0), 'lo'),
    Lb('Cartridge filters dust and some vapours', carts[1].clone().add(V(0.03, -0.02, 0))),
    Lb('Gap at the seal: dirty air is pulled straight in', gapL.clone().add(V(-0.12, 0.05, 0.1)), 'hi'),
    Lb('Never for low oxygen: it cannot add air', V(-0.7, 0.5, 0.1)),
  ];
  const POS = [
    Lb('Positive pressure: clean air is pushed in', V(0.12, 0.98, 0), 'lo'),
    Lb('Air supply on the back (SCBA)', V(0.72, 0.75, -0.18)),
    Lb('Same gap: air blows outward', gapR.clone().add(V(-0.15, 0.06, 0.1)), 'hi'),
    Lb('Choice for low oxygen or unknown atmospheres', V(0.12, 0.5, 0.1)),
  ];

  // ---------------------------------------------------------------- modes
  const VIEWS = { both: [V(0, 0.86, 1.95), V(0, 0.74, 0)], negative: [V(-0.15, 0.85, 0.9), V(-0.42, 0.74, 0.05)], positive: [V(0.7, 0.88, 0.95), V(0.42, 0.75, 0.05)] };
  let mode = 'both', want = VIEWS.both, moveT = 0;
  const show = () => {
    NEG.forEach(l => { l.visible = mode !== 'positive'; }); POS.forEach(l => { l.visible = mode !== 'negative'; });
  };
  const step = dt => {
    streams.forEach(s => s.ds.forEach(o => { o.u = (o.u + dt * s.speed) % 1; o.d.position.copy(s.curve.getPointAt(o.u)); }));
    if (moveT > 0) { const k = 1 - Math.pow(0.002, dt); camera.position.lerp(want[0], k); controls.target.lerp(want[1], k); moveT -= dt * 0.8; }
  };
  show(); step(0);
  return {
    camera: { pos: VIEWS.both[0].toArray(), target: VIEWS.both[1].toArray(), fov: 34 },
    minDistance: 0.25,
    modes: [{ id: 'both', label: 'Both families' }, { id: 'negative', label: 'Negative pressure' }, { id: 'positive', label: 'Positive pressure' }],
    setMode(id) { mode = id; want = VIEWS[id]; moveT = 1.2; show(); },
    settle() { camera.position.copy(want[0]); controls.target.copy(want[1]); },
    update(dt) { step(dt); },
    info: {},
  };
}
