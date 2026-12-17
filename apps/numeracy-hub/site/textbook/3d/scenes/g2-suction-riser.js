// Piping a suction riser, at full scale in metres. The evaporator sits on the floor below and the compressor on the roof
// above. The suction line leaves the bottom of the evaporator header, runs level past the TXV bulb, drops into a short
// P-trap and climbs a riser one size smaller than the horizontal line, then runs along the roof pitched down toward the
// compressor. The trap and the foot of the riser are cut open. Vapour (blue) speeds up in the smaller riser. Oil (amber)
// drains into the trap until it seals it, then the vapour pushes it up the riser as a slug. The double riser view adds
// a small riser ahead of the trap: at low load the oil seal in the trap sends all the vapour up the small riser, and at
// full load the seal blows out and both risers carry it. The pitch of the roof run is drawn steeper than the real
// 1 in 240 so it can be seen.
import * as L from '../lab.js';

export default function (ctx) {
  const { THREE, P, scene, camera, controls, renderer } = ctx;
  renderer.localClippingEnabled = true;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const ease = x => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
  const cut = [new THREE.Plane(V(0, 0, -1), 0)];
  const cutCopper = m.copper.clone(); cutCopper.clippingPlanes = cut; cutCopper.side = THREE.DoubleSide;
  const R8 = 0.0143, R7 = 0.0111, R5 = 0.0079;                       // 1-1/8, 7/8 and 5/8 in OD

  // ---------------------------------------------------------------- floor, roof slab and sleeve
  const floor = P.box(4.4, 0.1, 2.4, new THREE.MeshStandardMaterial({ color: 0xa9a59d, roughness: 0.95 }), 0.02); floor.position.set(0, -0.05, 0); scene.add(floor);
  const slabMat = new THREE.MeshStandardMaterial({ color: 0xbdb8ae, roughness: 0.9 });
  const slab = new THREE.Shape(); slab.moveTo(-1.9, -0.25); slab.lineTo(2.3, -0.25); slab.lineTo(2.3, 0.7); slab.lineTo(-1.9, 0.7); slab.closePath();
  const sh = new THREE.Path(); sh.absarc(-0.35, 0, 0.05, 0, Math.PI * 2, true); slab.holes.push(sh);
  const sh2 = new THREE.Path(); sh2.absarc(-0.55, 0, 0.04, 0, Math.PI * 2, true); slab.holes.push(sh2);
  const roof = L.extrude(slab, 0.15, slabMat); roof.rotation.x = -Math.PI / 2; roof.position.y = 1.975; scene.add(roof);
  const roofCap = P.box(5, 0.01, 2.4, new THREE.MeshStandardMaterial({ color: 0x3c3f44, roughness: 0.85 }), 0.003); roofCap.position.y = 2.055; scene.add(roofCap);
  roofCap.geometry = new THREE.ShapeGeometry(slab); roofCap.rotation.x = -Math.PI / 2; roofCap.position.y = 2.051;
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 32, 1, true), new THREE.MeshStandardMaterial({ color: 0x8a8f95, side: THREE.DoubleSide, roughness: 0.5 })); sleeve.position.set(-0.35, 1.98, 0); scene.add(sleeve);
  const pitch = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.06, 32), new THREE.MeshStandardMaterial({ color: 0x5a5d62, roughness: 0.6 })); pitch.position.set(-0.35, 2.085, 0); scene.add(pitch);

  // ---------------------------------------------------------------- evaporator on its stand, header on the right end
  const EV = new THREE.Group(); EV.position.set(-1.45, 0, 0); scene.add(EV);
  const coil = P.finCoil({ w: 0.8, h: 0.5, d: 0.08, rows: 2, passes: 10 }); coil.position.set(0, 0.3, 0); EV.add(coil);
  const casing = new THREE.MeshPhysicalMaterial({ color: 0xe8e6e1, roughness: 0.5, clearcoat: 0.4 });
  const topP = P.box(0.92, 0.02, 0.36, casing, 0.006); topP.position.set(0, 0.83, -0.12); EV.add(topP);
  const backP = P.box(0.92, 0.55, 0.02, casing, 0.006); backP.position.set(0, 0.56, -0.29); EV.add(backP);
  for (const x of [-0.42, 0.42]) { const leg = P.box(0.04, 0.3, 0.3, m.galv, 0.004); leg.position.set(x, 0.15, -0.1); EV.add(leg); }
  [-0.2, 0.2].forEach(x => { const f = P.propFan({ r: 0.15, blades: 4 }); f.position.set(x, 0.56, -0.17); EV.add(f); const g = P.fanGuard(0.16); g.position.set(x, 0.56, -0.22); EV.add(g); EV.userData.fans = (EV.userData.fans || []).concat([f]); });
  const hdr = P.cyl(0.016, 0.48, m.copper, 24); hdr.position.set(0.47, 0.56, 0.0); EV.add(hdr);
  for (let i = 0; i < 5; i++) { const st = P.cyl(0.006, 0.05, m.copper, 12); st.rotation.z = Math.PI / 2; st.position.set(0.44, 0.38 + i * 0.09, 0); EV.add(st); }
  const capTop = P.cyl(0.017, 0.01, m.copperWarm, 20); capTop.position.set(0.47, 0.805, 0); EV.add(capTop);
  const EV_OUT = V(-1.45 + 0.47, 0.34, 0);                            // suction leaves the bottom of the header

  // ---------------------------------------------------------------- suction line, trap and riser
  const tube = (pts, r, mat, bend = 0.05) => { const t = P.tube(pts, r, mat, { bend, radial: 24 }); scene.add(t); return t; };
  const outDrop = tube([EV_OUT.clone().add(V(0, 0.08, 0)), EV_OUT, V(-0.6, 0.34, 0)], R8, m.copper, 0.04);
  const trapRun = tube([V(-0.6, 0.34, 0), V(-0.45, 0.34, 0), V(-0.45, 0.11, 0), V(-0.35, 0.11, 0), V(-0.35, 0.27, 0)], R8, cutCopper, 0.045);
  const reducer = (y, rBig, rSmall, up = true, mat = cutCopper) => {
    const prof = up ? [[rBig, 0], [rBig + 0.0012, 0.004], [rBig + 0.0012, 0.012], [rSmall + 0.0012, 0.026], [rSmall + 0.0012, 0.034], [rSmall, 0.036]]
      : [[rSmall, 0], [rSmall + 0.0012, 0.002], [rSmall + 0.0012, 0.01], [rBig + 0.0012, 0.024], [rBig + 0.0012, 0.032], [rBig, 0.036]];
    const g = new THREE.Mesh(new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), 40), mat.clone()); g.material.side = THREE.DoubleSide; g.position.set(-0.35, y, 0); scene.add(g); return g;
  };
  reducer(0.265, R8, R7);
  const riserLow = tube([V(-0.35, 0.3, 0), V(-0.35, 0.8, 0)], R7, cutCopper);
  const riserHigh = tube([V(-0.35, 0.8, 0), V(-0.35, 2.17, 0)], R7, m.copper);
  reducer(2.165, R8, R7, false, m.copper).material.clippingPlanes = [];
  const yMain = x => 2.34 - (x + 0.35) * 0.0844;                      // the pitched roof run
  const run = tube([V(-0.35, 2.2, 0), V(-0.35, 2.34, 0), V(1.25, yMain(1.25), 0), V(1.41, 2.2, 0)], R8, m.copper, 0.06);
  [V(-0.35, 0.27, 0), V(-0.35, 0.8, 0), V(-0.35, 2.2, 0)].forEach(p => { const b = new THREE.Mesh(new THREE.TorusGeometry(R8 + 0.0008, 0.0016, 8, 32), new THREE.MeshPhysicalMaterial({ color: 0xd8c8a0, metalness: 0.9, roughness: 0.35 })); b.rotation.x = Math.PI / 2; b.position.copy(p); scene.add(b); });
  // TXV bulb strapped to the level line near the outlet, before the trap
  const bulb = P.bulb(); bulb.position.set(-0.8, 0.34 + R8 + 0.009, 0); scene.add(bulb);
  const cap = P.tube([V(-0.84, 0.36, 0), V(-0.9, 0.45, 0.02), V(-1.05, 0.6, 0.06), V(-1.0, 0.82, 0.04)], 0.0018, m.copper, { bend: 0.04, radial: 8 }); scene.add(cap);
  // hangers on the roof run
  [0.25, 0.85].forEach(x => { const strap = new THREE.Mesh(new THREE.TorusGeometry(R8 + 0.004, 0.003, 6, 24, Math.PI), m.galv); strap.rotation.z = Math.PI; strap.position.set(x, yMain(x), 0); scene.add(strap);
    const post = P.box(0.03, yMain(x) - R8 - 2.055, 0.03, m.galv, 0.003); post.position.set(x, (yMain(x) - R8 + 2.055) / 2, 0); scene.add(post);
    const foot = P.box(0.12, 0.03, 0.12, new THREE.MeshStandardMaterial({ color: 0x2b2d31, roughness: 0.9 }), 0.006); foot.position.set(x, 2.07, 0); scene.add(foot); });

  // ---------------------------------------------------------------- compressor on the roof
  const COMP = P.hermeticCompressor(); COMP.position.set(1.6, 2.055, 0); scene.add(COMP);
  const rail = P.box(0.5, 0.05, 0.45, m.galv, 0.006); rail.position.set(1.6, 2.03, 0); scene.add(rail);

  // ---------------------------------------------------------------- the double riser: a small riser ahead of the trap
  const DOUBLE = new THREE.Group(); scene.add(DOUBLE);
  { const tee = P.cyl(R8 + 0.002, 0.05, cutCopper, 24); tee.rotation.z = Math.PI / 2; tee.position.set(-0.55, 0.34, 0); DOUBLE.add(tee);
    const boss = P.cyl(R5 + 0.002, 0.03, cutCopper, 20); boss.position.set(-0.55, 0.36, 0); DOUBLE.add(boss);
    const aLow = P.tube([V(-0.55, 0.36, 0), V(-0.55, 0.8, 0)], R5, cutCopper, { radial: 20 }); DOUBLE.add(aLow);
    const aHigh = P.tube([V(-0.55, 0.8, 0), V(-0.55, 2.5, 0), V(-0.15, 2.5, 0), V(-0.15, yMain(-0.15) + R8, 0)], R5, m.copper, { bend: 0.05, radial: 20 }); DOUBLE.add(aHigh);
    const tTop = P.cyl(R5 + 0.002, 0.03, m.copper, 20); tTop.position.set(-0.15, yMain(-0.15) + R8 + 0.005, 0); DOUBLE.add(tTop); }
  DOUBLE.visible = false;

  // ---------------------------------------------------------------- vapour and oil
  const routeA = P.bentPath([EV_OUT, V(-0.45, 0.34, 0), V(-0.45, 0.11, 0), V(-0.35, 0.11, 0), V(-0.35, 2.34, 0), V(1.25, yMain(1.25), 0), V(1.41, 2.2, 0)], 0.045);
  const routeB = P.bentPath([EV_OUT, V(-0.55, 0.34, 0), V(-0.55, 2.5, 0), V(-0.15, 2.5, 0), V(-0.15, yMain(-0.15), 0), V(1.25, yMain(1.25), 0), V(1.41, 2.2, 0)], 0.05);
  const vap = (route, n, size, inRiser) => {
    const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(size, 10, 8), new THREE.MeshStandardMaterial({ color: 0x9fd3ff, emissive: 0x6fb4ff, emissiveIntensity: 0.6 }), n);
    scene.add(mesh); const u = Array.from({ length: n }, (_, i) => i / n), d = new THREE.Object3D(), L0 = route.getLength();
    return { mesh, update(dt, rate) {
      for (let i = 0; i < n; i++) { const p = route.getPointAt(u[i]); const k = inRiser(p) ? 1.7 : 1; u[i] = (u[i] + dt * 0.55 * k * rate / L0) % 1;
        d.position.copy(route.getPointAt(u[i])); d.position.z += 0.004; d.scale.setScalar(rate > 0.05 ? 1 : 0.001); d.updateMatrix(); mesh.setMatrixAt(i, d.matrix); }
      mesh.instanceMatrix.needsUpdate = true; } };
  };
  const vapA = vap(routeA, 70, 0.0045, p => Math.abs(p.x + 0.35) < 0.01 && p.y > 0.28 && p.y < 2.18);
  const vapB = vap(routeB, 40, 0.0038, p => Math.abs(p.x + 0.55) < 0.01 && p.y > 0.36);
  const oilMat = new THREE.MeshPhysicalMaterial({ color: 0xc98a1a, roughness: 0.15, clearcoat: 1, transmission: 0.2, emissive: 0x6b3a00, emissiveIntensity: 0.25 });
  const trapC = P.bentPath([V(-0.45, 0.24, 0), V(-0.45, 0.11, 0), V(-0.35, 0.11, 0), V(-0.35, 0.24, 0)], 0.045);
  const oil = new THREE.Mesh(new THREE.BufferGeometry(), oilMat); scene.add(oil);
  const setOil = f => {
    oil.visible = f > 0.02; if (!oil.visible) return;
    const w = 0.12 + 0.38 * f, pts = []; for (let i = 0; i <= 30; i++) pts.push(trapC.getPointAt(0.5 - w + 2 * w * i / 30));
    oil.geometry.dispose(); oil.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, R8 - 0.0022, 16, false);
  };
  const slug = new THREE.Mesh(new THREE.CylinderGeometry(R7 - 0.0018, R7 - 0.0018, 0.07, 24), oilMat); scene.add(slug);
  // oil film drops creeping along the bottom of the level line toward the trap, and along the roof run to the compressor
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0055, 10, 8), oilMat, 14); scene.add(drops);
  const dropU = Array.from({ length: 14 }, (_, i) => i / 14), dd = new THREE.Object3D();
  const dropPath = (u) => u < 0.5 ? V(-0.95 + (u / 0.5) * 0.48, 0.34 - R8 + 0.004, 0.003) : V(-0.3 + ((u - 0.5) / 0.5) * 1.5, yMain(-0.3 + ((u - 0.5) / 0.5) * 1.5) - R8 + 0.004, 0.003);

  // ---------------------------------------------------------------- labels
  const Lb = (t, p, cls) => ctx.label(t, V(...p), cls ? { cls } : {});
  const lab = {
    evap: Lb('evaporator', [-1.45, 0.98, 0]),
    bulb: Lb('TXV bulb here, on the level line before the trap', [-0.8, 0.52, 0.1]),
    trap: Lb('P-trap: oil collects and is pushed up as a slug', [-0.1, 0.1, 0.1], 'hi'),
    riser: Lb('vertical riser sized for oil carrying velocity', [-0.05, 1.3, 0.05]),
    reduce: Lb('reducer: riser one size smaller', [-0.3, 0.3, 0.05], 'lo'),
    run: Lb('horizontal run pitched toward the compressor (pitch drawn steeper than real)', [0.5, 2.55, 0]),
    comp: Lb('compressor', [1.6, 2.6, 0]),
    small: Lb('small riser carries the vapour at low load', [-0.9, 0.95, 0.05], 'hi'),
    large: Lb('large riser adds capacity at full load', [-0.05, 0.78, 0.05]),
    loop: Lb('small riser enters the top of the main', [-0.25, 2.72, 0]),
  };
  const state = Lb('', [-1.6, 2.9, 0], 'hi');

  // ---------------------------------------------------------------- modes and pose
  const VIEWS = {
    overview: { pos: V(1.3, 2.9, 5.4), target: V(0.1, 1.2, 0) },
    trap: { pos: V(-0.18, 0.42, 0.85), target: V(-0.4, 0.24, 0) },
    double: { pos: V(0.35, 1.0, 2.0), target: V(-0.45, 0.55, 0) },
  };
  const OFF = { overview: 1.0, trap: 4.65, double: 1.4 };
  const C = 8;
  let mode = 'overview', tt = 0, t0 = 0, want = null, moveT = 0;
  const pose = (dt) => {
    const c = (tt - t0 + OFF[mode]) % C;
    const dbl = mode === 'double';
    DOUBLE.visible = dbl;
    let fill, slugY, rateA, rateB, msg;
    if (!dbl) {
      fill = c < 5.5 ? c / 5.5 : Math.max(0, 1 - (c - 5.5) / 0.35);
      slugY = c >= 5.5 ? 0.24 + (c - 5.5) * 1.05 : -1;
      rateA = 1; rateB = 0;
      msg = c < 5.5 ? 'Oil drains down the level line and collects in the trap' : 'The trap seals, and the vapour pushes the oil up the riser as a slug';
    } else {
      const full = c >= 4;
      fill = full ? Math.max(0, 1 - (c - 4) / 0.4) : 1;
      slugY = full ? 0.24 + (c - 4) * 1.05 : -1;
      rateA = full ? 1 : 0.0; rateB = full ? 0.8 : 1.2;
      msg = full ? 'Full load: the oil seal blows out and both risers carry vapour and oil' : 'Low load: oil seals the trap, so all the vapour goes up the small riser fast enough to carry oil';
    }
    setOil(fill);
    slug.visible = slugY > 0 && slugY < 2.2; slug.position.set(-0.35, slugY, 0);
    vapA.update(dt, rateA); vapB.mesh.visible = dbl; if (dbl) vapB.update(dt, rateB);
    for (let i = 0; i < 14; i++) { dropU[i] = (dropU[i] + dt * 0.05) % 1; dd.position.copy(dropPath(dropU[i])); dd.updateMatrix(); drops.setMatrixAt(i, dd.matrix); } drops.instanceMatrix.needsUpdate = true;
    (EV.userData.fans || []).forEach(f => f.userData.spin(dt, 600));
    state.setText(msg);
    const vis = { overview: ['evap', 'bulb', 'trap', 'riser', 'run', 'comp'], trap: ['trap', 'reduce', 'bulb'], double: ['small', 'large', 'trap'] }[mode];
    Object.entries(lab).forEach(([k, l]) => { l.visible = vis.includes(k); });
    state.position.copy({ overview: V(-1.7, 2.55, 0), trap: V(-0.58, 0.47, 0.05), double: V(-1.2, 1.04, 0.1) }[mode]);
    if (mode === 'trap') { lab.trap.position.set(-0.4, 0.04, 0.05); lab.bulb.position.set(-0.75, 0.42, 0.05); } else { lab.trap.position.set(-0.1, 0.1, 0.1); lab.bulb.position.set(-0.8, 0.52, 0.1); }
    if (moveT > 0 && want) { const k = 1 - Math.pow(0.0015, dt); camera.position.lerp(want.pos, k); controls.target.lerp(want.target, k); moveT -= dt * 0.8; }
  };
  const S = {
    camera: { pos: [1.3, 2.9, 5.4], target: [0.1, 1.2, 0], fov: 34 },
    minDistance: 0.3,
    modes: [{ id: 'overview', label: 'Riser with a P-trap' }, { id: 'trap', label: 'Inside the trap' }, { id: 'double', label: 'Double riser' }],
    setMode(id) { mode = id; t0 = tt; want = VIEWS[id]; moveT = 1.2; pose(0); },
    phase(t) { const d = Math.max(0, Math.min(0.1, t - tt)); tt = t; pose(d); },
    update(dt) { tt += dt; pose(dt); },
    settle() { if (want) { camera.position.copy(want.pos); controls.target.copy(want.target); } },
    info: {},
  };
  for (let i = 0; i < 20; i++) pose(0.05);
  return S;
}
