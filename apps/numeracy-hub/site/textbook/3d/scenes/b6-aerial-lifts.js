// Two aerial work platforms at full scale, each in its three sections: base, elevating section, platform.
// The scissor lift rises straight up: each pair of arms is pinned at the middle, the fixed ends pivot and the free ends
// roll in tracks, so the stack climbs as the hydraulic cylinder pushes the arms toward upright. The articulated boom lift
// reaches up and over a wall: the riser lifts on its pivot at the turntable, which is the fulcrum point, then the upper
// boom swings out and the platform is kept level. The red marker is the machine's centre of gravity, worked out from the
// parts each frame, with a plumb line to the ground. It moves outward as the platform reaches out, and it must stay
// inside the base, shown in gold. Masses are rough, for illustration.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const ease = x => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
  const tube = (r, mat) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 14), mat);
  const setTube = (t, a, b) => { const d = b.clone().sub(a); t.position.copy(a).add(b).multiplyScalar(0.5); t.scale.set(1, d.length(), 1); t.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); };

  const slab = P.box(16, 0.1, 9, new THREE.MeshStandardMaterial({ color: 0xa9a59c, roughness: 0.95 }), 0.02); slab.position.set(0, -0.05, 0); scene.add(slab);
  const orange = new THREE.MeshPhysicalMaterial({ color: 0xf08a1c, metalness: 0.25, roughness: 0.4, clearcoat: 0.6 });
  const dark = new THREE.MeshPhysicalMaterial({ color: 0x2c2f34, metalness: 0.4, roughness: 0.5 });
  const steel = new THREE.MeshPhysicalMaterial({ color: 0x9aa1a8, metalness: 0.85, roughness: 0.32 });
  const tyre = new THREE.MeshPhysicalMaterial({ color: 0x1a1b1d, roughness: 0.85 });
  const yellow = new THREE.MeshPhysicalMaterial({ color: 0xffbc00, roughness: 0.45, clearcoat: 0.4 });
  const wheel = (r, w) => { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 32), tyre); t.rotation.x = Math.PI / 2; g.add(t); const hub = P.cyl(r * 0.55, w + 0.01, steel, 24); hub.rotation.x = Math.PI / 2; g.add(hub); return g; };
  const rails = (w, d, h, mat) => {
    const g = new THREE.Group();
    const pts = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
    pts.forEach(([x, z]) => { const p = tube(0.025, mat); setTube(p, V(x, 0, z), V(x, h, z)); g.add(p); });
    [h, h * 0.5].forEach(y => pts.forEach(([x, z], i) => { const [x2, z2] = pts[(i + 1) % 4]; const r = tube(0.022, mat); setTube(r, V(x, y, z), V(x2, y, z2)); g.add(r); }));
    const toe = P.box(w, 0.12, d, new THREE.MeshPhysicalMaterial({ color: 0x2c2f34, roughness: 0.6, transparent: true, opacity: 0.0 }), 0.01); g.add(toe);
    return g;
  };

  // ================================================================ SCISSOR LIFT
  const SC = new THREE.Group(); SC.position.set(-4.6, 0, 0.4); scene.add(SC);
  const CH = 0.55, CL = 2.4, CW = 1.15;
  const chassis = P.box(CL, 0.35, CW, orange, 0.04); chassis.position.y = 0.32; SC.add(chassis);
  [[-0.85, -0.5], [0.85, -0.5], [-0.85, 0.5], [0.85, 0.5]].forEach(([x, z]) => { const w = wheel(0.18, 0.12); w.position.set(x, 0.18, z * 1.02); SC.add(w); });
  const pothole = P.box(1.4, 0.05, CW + 0.04, dark, 0.01); pothole.position.y = 0.12; SC.add(pothole);
  const tray = P.box(0.6, 0.25, 0.04, dark, 0.01); tray.position.set(0.3, 0.32, CW / 2 + 0.01); SC.add(tray);
  const A = 2.05, N = 4, X0 = -0.98;                                 // arm length, stages, pinned end
  const arms = []; for (let k = 0; k < N; k++) for (const z of [-0.47, 0.47]) arms.push([tube(0.05, orange), tube(0.05, orange), z]);
  arms.forEach(([a, b]) => SC.add(a, b));
  const pinsM = []; for (let k = 0; k < N * 3; k++) { const pn = P.cyl(0.045, 1.04, steel, 12); pn.rotation.x = Math.PI / 2; SC.add(pn); pinsM.push(pn); }
  const cylBody = tube(0.07, steel), cylRod = tube(0.035, m.chrome); SC.add(cylBody, cylRod);
  const deck = new THREE.Group(); SC.add(deck);
  const plat = P.box(CL + 0.1, 0.1, CW + 0.05, dark, 0.02); deck.add(plat);
  const scRails = rails(CL + 0.05, CW, 1.1, orange); scRails.position.y = 0.05; deck.add(scRails);
  const ext = P.box(0.9, 0.06, CW - 0.05, steel, 0.01); ext.position.set(CL / 2 + 0.35, 0.02, 0); deck.add(ext);
  const ctrl = P.box(0.3, 0.22, 0.16, yellow, 0.02); ctrl.position.set(-0.7, 1.05, -0.45); deck.add(ctrl);
  const anchorSc = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 8, 16), yellow); anchorSc.position.set(-0.3, 0.12, 0); deck.add(anchorSc);
  const poseScissor = th => {
    const h = A * Math.sin(th), span = A * Math.cos(th);
    let y = CH; let pi = 0;
    for (let k = 0; k < N; k++) {
      [0, 1].forEach(s => {
        const [a1, a2, z] = arms[k * 2 + s];
        setTube(a1, V(X0, y, z), V(X0 + span, y + h, z)); setTube(a2, V(X0, y + h, z), V(X0 + span, y, z));
      });
      pinsM[pi++].position.set(X0 + span / 2, y + h / 2, 0); pinsM[pi++].position.set(X0, y, 0); pinsM[pi++].position.set(X0 + span, y, 0);
      y += h;
    }
    deck.position.set(X0 + span / 2, y + 0.06, 0);
    const c0 = V(X0 + 0.25, CH + 0.02, 0), c1 = V(X0 + span / 2, CH + h / 2, 0);
    const mid = c0.clone().lerp(c1, 0.55); setTube(cylBody, c0, mid); setTube(cylRod, mid, c1);
    return y;
  };

  // ================================================================ ARTICULATED BOOM LIFT
  const BM = new THREE.Group(); BM.position.set(1.0, 0, 0); scene.add(BM);
  const bch = P.box(2.6, 0.45, 2.2, orange, 0.05); bch.position.y = 0.55; BM.add(bch);
  [[-0.95, -1.05], [0.95, -1.05], [-0.95, 1.05], [0.95, 1.05]].forEach(([x, z]) => { const w = wheel(0.42, 0.34); w.position.set(x, 0.42, z); BM.add(w); });
  const turn = new THREE.Group(); turn.position.y = 0.8; BM.add(turn);
  turn.add(P.cyl(0.85, 0.12, dark, 48));
  const housing = P.box(1.6, 0.8, 1.5, orange, 0.06); housing.position.set(-0.3, 0.5, 0); turn.add(housing);
  const cw = P.box(0.45, 0.85, 1.6, dark, 0.04); cw.position.set(-1.15, 0.48, 0); turn.add(cw);
  const vent = P.box(0.5, 0.3, 0.02, dark, 0.01); vent.position.set(-0.4, 0.55, 0.76); turn.add(vent);
  const P0 = V(0.45, 1.05, 0);                                       // riser pivot on the turntable: the fulcrum point
  const R1 = 2.9, R2 = 4.6, JIB = 0.9;
  const riser = P.box(1, 0.32, 0.36, orange, 0.04); turn.add(riser);
  const knuckle = P.box(0.42, 0.55, 0.42, dark, 0.05); turn.add(knuckle);
  const upper = P.box(1, 0.3, 0.3, orange, 0.04); turn.add(upper);
  const upper2 = P.box(1, 0.22, 0.22, steel, 0.03); turn.add(upper2);
  const lift1 = tube(0.06, steel), lift1r = tube(0.03, m.chrome), lift2 = tube(0.055, steel), lift2r = tube(0.028, m.chrome); turn.add(lift1, lift1r, lift2, lift2r);
  const jib = P.box(1, 0.14, 0.14, orange, 0.02); turn.add(jib);
  const basket = new THREE.Group(); turn.add(basket);
  const bFloor = P.box(1.8, 0.08, 0.9, dark, 0.02); basket.add(bFloor);
  const bRails = rails(1.8, 0.9, 1.1, steel); bRails.position.y = 0.04; basket.add(bRails);
  const bCtrl = P.box(0.35, 0.25, 0.15, yellow, 0.02); bCtrl.position.set(-0.6, 1.05, 0.38); basket.add(bCtrl);
  const anchorB = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 8, 16), yellow); anchorB.position.set(0, 0.15, -0.3); basket.add(anchorB);
  const fulcrum = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 16), new THREE.MeshPhysicalMaterial({ color: 0xffbc00, emissive: 0x5a3a00, roughness: 0.3 })); fulcrum.position.copy(P0); turn.add(fulcrum);
  const setBox = (b, a, c) => { const d = c.clone().sub(a); b.position.copy(a).add(c).multiplyScalar(0.5); b.scale.x = d.length(); b.rotation.set(0, 0, Math.atan2(d.y, d.x)); };
  // the wall it reaches over
  const wall = P.box(0.4, 3.2, 4.0, new THREE.MeshStandardMaterial({ color: 0xc6b9a3, roughness: 0.9 }), 0.02); wall.position.set(5.0, 1.6, 0); scene.add(wall);

  // centre of gravity and the base footprint
  const cg = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 16), new THREE.MeshBasicMaterial({ color: 0xd2181f, depthTest: false, transparent: true })); cg.renderOrder = 10; scene.add(cg);   // drawn through the housing
  const plumb = tube(0.015, new THREE.MeshBasicMaterial({ color: 0xd2181f, depthTest: false, transparent: true })); plumb.renderOrder = 10; scene.add(plumb);
  const foot = new THREE.Group(); scene.add(foot);
  [[-1.3, -1.25, 1.3, -1.25], [1.3, -1.25, 1.3, 1.25], [1.3, 1.25, -1.3, 1.25], [-1.3, 1.25, -1.3, -1.25]].forEach(([x1, z1, x2, z2]) => { const e = tube(0.03, new THREE.MeshBasicMaterial({ color: 0xffbc00 })); setTube(e, V(1.0 + x1, 0.02, z1), V(1.0 + x2, 0.02, z2)); foot.add(e); });

  const poseBoom = (a1, a2) => {
    const K = P0.clone().add(V(R1 * Math.cos(a1), R1 * Math.sin(a1), 0));
    const T = K.clone().add(V(R2 * Math.cos(a2), R2 * Math.sin(a2), 0));
    const tel = K.clone().lerp(T, 0.55);
    setBox(riser, P0, K); setBox(upper, K, tel); setBox(upper2, tel, T);
    knuckle.position.copy(K); knuckle.rotation.z = a1;
    const J = T.clone().add(V(JIB * 0.8, -0.35, 0)); setBox(jib, T, J);
    basket.position.copy(J).add(V(0.9, -0.45, 0));                  // the basket stays level
    // lift cylinders
    const c0 = P0.clone().add(V(-0.45, -0.2, 0)), c1 = P0.clone().lerp(K, 0.55).add(V(0, -0.2, 0));
    const m1 = c0.clone().lerp(c1, 0.55); setTube(lift1, c0, m1); setTube(lift1r, m1, c1);
    const d0 = P0.clone().lerp(K, 0.75).add(V(0, 0.2, 0)), d1 = K.clone().lerp(T, 0.3).add(V(0, 0.18, 0));
    const m2 = d0.clone().lerp(d1, 0.5); setTube(lift2, d0, m2); setTube(lift2r, m2, d1);
    // centre of gravity from the parts (kg, local x and y)
    const parts = [[5200, -0.25, 0.7], [1500, -1.15, 1.25], [550, (P0.x + K.x) / 2, (P0.y + K.y) / 2], [650, (K.x + T.x) / 2, (K.y + T.y) / 2], [450, basket.position.x, basket.position.y + 0.5]];
    let mt = 0, mx = 0, my = 0; parts.forEach(([w, x, y]) => { mt += w; mx += w * x; my += w * y; });
    const gx = BM.position.x + turn.position.x * 0 + mx / mt, gy = turn.position.y + my / mt;
    cg.position.set(gx, gy, 0); setTube(plumb, V(gx, gy, 0), V(gx, 0.02, 0));
    return { reach: basket.position.x, top: basket.position.y + turn.position.y, gx: mx / mt };
  };

  const Lb = (t, p, cls) => ctx.label(t, V(...p), cls ? { cls } : {});
  Lb('Scissor lift: straight up', [-4.6, 0.2, 1.4], 'hi');
  Lb('Articulated boom: up and over', [1.0, 0.2, 1.8], 'hi');
  Lb('base section', [-4.6 + 1.3, 0.45, 0.4 + 0.6]);
  const scElev = Lb('elevating section', [0, 0, 0]);
  const scPlat = Lb('platform', [0, 0, 0]);
  Lb('base section', [1.0 + 1.4, 0.7, 1.1]);
  const bmElev = Lb('elevating section', [0, 0, 0]);
  const bmPlat = Lb('platform', [0, 0, 0]);
  Lb('fulcrum point', [1.0 + P0.x, 0.8 + P0.y + 0.35, 0.3], 'lo');
  const cgLab = Lb('', [0, 0, 0], 'hi');

  let tt = 0;
  const pose = t => {
    const c = (t + 4.2) % 12;                                       // a still lands near full height and reach
    const up = ease(c / 3.2) * (1 - ease((c - 8.5) / 3));
    const top = poseScissor(0.09 + 0.62 * up);
    scElev.position.set(-4.6 + 0.0, (CH + top) / 2, 0.4 + 0.65); scPlat.position.set(-4.6 + 0.2, top + 1.3, 0.4);
    const out = ease((c - 1.5) / 3.5) * (1 - ease((c - 8.5) / 3));
    const r = poseBoom(0.12 + 1.05 * up, -0.15 + 0.4 * out);
    bmElev.position.set(1.0 + P0.x + 1.0, 0.8 + P0.y + 2.0, 0.3); bmPlat.position.set(1.0 + r.reach, 0.8 + r.top - 0.8 + 1.4, 0.0);
    cgLab.position.copy(cg.position).add(V(0.25, 0.25, 0));
    cgLab.setText(`centre of gravity: ${r.gx.toFixed(2)} m from the turntable centre, inside the base`);
  };
  return {
    camera: { pos: [-0.2, 7.6, 21], target: [1.4, 3.4, 0], fov: 36 },
    minDistance: 1,
    phase(t) { tt = t; pose(t); },
    update(dt) { tt += dt; pose(tt); },
    info: {},
  };
}
