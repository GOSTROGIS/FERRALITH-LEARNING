// Compressor drives, Level 1 C8. Three compressors side by side on one base, about full scale, each opened up the
// way the chapter describes it. Open: the motor sits outside the compressor body and drives it by a belt, and the
// crankshaft leaves the body through a shaft seal, the place an open machine can leak refrigerant. Semi-hermetic: motor
// and compressor share one housing bolted together at flanges, and suction gas (blue) passes over the motor windings
// to cool them before it reaches the cylinders. It can be opened in the field. Hermetic: motor and compressor sealed
// in a welded steel shell, replaced as a unit. The second view moves in on the open machine's shaft seal.
export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.5 }, o));
  const iron = std(0x4a5560, { metalness: 0.5, roughness: 0.45 });
  const motorM = std(0x3d5a80, { metalness: 0.3 });
  const steel = std(0xb8bdc2, { metalness: 0.8, roughness: 0.25 });
  const copperW = std(0xc27a45, { metalness: 0.7, roughness: 0.35 });
  const RED = 0xd2181f;
  const add = (o, x, y, z) => { o.position.set(x, y, z); scene.add(o); return o; };

  const base = add(P.box(3.6, 0.06, 0.9, std(0x55585e, { roughness: 0.9 }), 0.006), 0, 0.03, 0);

  // ---------------------------------------------------------------- open: belt drive and shaft seal
  const OX = -1.25;
  const block = add(P.box(0.36, 0.34, 0.34, iron, 0.03), OX + 0.12, 0.25, 0);
  const head = add(P.box(0.38, 0.06, 0.36, iron, 0.02), OX + 0.12, 0.45, 0);
  const shaft = P.cyl(0.018, 0.22, steel, 20); shaft.rotation.z = Math.PI / 2; add(shaft, OX - 0.15, 0.25, 0);
  const seal = P.cyl(0.04, 0.05, std(0x1a1a1a, { roughness: 0.8 }), 24); seal.rotation.z = Math.PI / 2; add(seal, OX - 0.085, 0.25, 0);
  const sealRing = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.006, 10, 30), std(RED, { emissive: RED, emissiveIntensity: 0.4 })); sealRing.rotation.y = Math.PI / 2; add(sealRing, OX - 0.06, 0.25, 0);
  const flyW = P.cyl(0.16, 0.035, std(0x2a2c30, { metalness: 0.4 }), 40); flyW.rotation.z = Math.PI / 2; add(flyW, OX - 0.25, 0.25, 0);
  const mot = P.cyl(0.1, 0.3, motorM, 32); mot.rotation.z = Math.PI / 2; add(mot, OX - 0.06, 0.13, -0.34);
  const pul = P.cyl(0.05, 0.035, std(0x2a2c30, { metalness: 0.4 }), 28); pul.rotation.z = Math.PI / 2; add(pul, OX - 0.25, 0.13, -0.34);
  const beltM = std(0x1a1a1a, { roughness: 0.9 });
  [[V(OX - 0.25, 0.41, 0), V(OX - 0.25, 0.18, -0.34)], [V(OX - 0.25, 0.09, 0), V(OX - 0.25, 0.08, -0.34)]].forEach(([p1, p2]) => {
    const d = p2.clone().sub(p1), m = P.box(0.03, d.length(), 0.012, beltM, 0.004);
    m.position.copy(p1).add(p2).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); scene.add(m);
  });

  // ---------------------------------------------------------------- semi-hermetic: bolted housing, gas over the motor
  const SX = 0.0;
  const mHouse = P.cyl(0.16, 0.42, iron, 40); mHouse.rotation.z = Math.PI / 2; add(mHouse, SX - 0.2, 0.25, 0);
  const cHouse = add(P.box(0.32, 0.34, 0.32, iron, 0.03), SX + 0.17, 0.25, 0);
  add(P.box(0.32, 0.06, 0.34, iron, 0.02), SX + 0.17, 0.45, 0);
  [SX - 0.41, SX + 0.005].forEach(x => {
    const fl = P.cyl(0.19, 0.03, iron, 40); fl.rotation.z = Math.PI / 2; add(fl, x, 0.25, 0);
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, b = P.cyl(0.012, 0.045, steel, 10); b.rotation.z = Math.PI / 2; add(b, x, 0.25 + 0.17 * Math.cos(a), 0.17 * Math.sin(a)); }
  });
  // cutaway window on the motor housing showing the windings
  const win = P.cyl(0.1, 0.3, copperW, 32); win.rotation.z = Math.PI / 2; add(win, SX - 0.2, 0.25, 0.08); win.scale.set(1, 1, 0.75);
  const gas = P.airStream({ from: V(SX - 0.55, 0.25, 0.12), to: V(SX + 0.05, 0.25, 0.12), spread: [0.08, 0.06], n: 90, color: 0x16338c, size: 0.01, speed: 0.35 });
  scene.add(gas);
  const suct = P.tube([V(SX - 0.7, 0.25, 0), V(SX - 0.44, 0.25, 0)], 0.025, std(0xc27a45, { metalness: 0.7 }));
  scene.add(suct);

  // ---------------------------------------------------------------- hermetic: welded shell
  const HX = 1.25;
  const herm = P.hermeticCompressor({ h: 0.5, r: 0.17 }); herm.position.set(HX, 0.06, 0); scene.add(herm);
  const weld = new THREE.Mesh(new THREE.TorusGeometry(0.172, 0.008, 10, 60), std(0x8a8f94, { metalness: 0.7, roughness: 0.6 })); weld.rotation.x = Math.PI / 2; add(weld, HX, 0.33, 0);

  // ---------------------------------------------------------------- labels and views
  const Lb = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  Lb('OPEN: motor outside, belt or coupling', V(OX, 0.72, 0), 'lo');
  Lb('SEMI-HERMETIC: one bolted housing', V(SX, 0.72, 0), 'lo');
  Lb('HERMETIC: welded shell, replace as a unit', V(HX, 0.82, 0), 'lo');
  const lSeal = Lb('shaft seal: where an open compressor can leak', V(OX - 0.07, 0.36, 0.05), 'hi');
  Lb('separate motor and belt', V(OX + 0.05, 0.05, -0.34));
  Lb('bolted flanges: can be opened in the field', V(SX - 0.41, 0.48, 0.1));
  Lb('suction gas cools the motor', V(SX - 0.2, 0.05, 0.25));
  Lb('weld seam', V(HX + 0.18, 0.33, 0.1));
  let mode = 'all';
  const VIEWS = { all: { pos: [-0.1, 1.45, 3.1], target: [-0.05, 0.25, -0.1] }, seal: { pos: [OX - 0.55, 0.55, 0.85], target: [OX - 0.1, 0.25, -0.05] } };
  const show = () => { const v = VIEWS[mode]; camera.position.set(...v.pos); controls.target.set(...v.target); controls.update && controls.update(); };
  const S = {
    camera: { pos: VIEWS.all.pos, target: VIEWS.all.target, fov: 40 },
    floorY: 0,
    minDistance: 0.3,
    modes: [{ id: 'all', label: 'All three' }, { id: 'seal', label: 'Shaft seal' }],
    setMode(id) { mode = id; show(); },
    settle() { for (let i = 0; i < 40; i++) gas.userData.update(0.05); },
    update(dt) { gas.userData.update(dt); [flyW, pul].forEach(w => { w.rotation.x += dt * 6; }); },
    info: {},
  };
  show();
  return S;
}
