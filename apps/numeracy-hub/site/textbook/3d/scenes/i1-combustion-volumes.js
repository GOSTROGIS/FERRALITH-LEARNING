// Combustion volumes, Level 2 I1. Every cube is one volume of gas at the same temperature and pressure. On the left,
// what goes into the burner: one volume of fuel and the air it needs at stoichiometric conditions, split into its
// oxygen and nitrogen. On the right, what comes out. A small model of each molecule floats over its group. Air is
// taken as 21% oxygen and 79% nitrogen, so methane needs 2 / 0.21 = 9.5 volumes of air and propane 5 / 0.21 = 23.8.
// The nitrogen passes through unchanged. Partial cubes show the fractions.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const GAS = {
    methane: { name: 'Methane, CH4', fuel: 'CH4', o2: 2, co2: 1, h2o: 2 },
    propane: { name: 'Propane, C3H8', fuel: 'C3H8', o2: 5, co2: 3, h2o: 4 },
  };
  const COL = { fuel: 0xffbc00, o2: 0xd2181f, n2: 0x99c8ee, co2: 0x4a4e54, h2o: 0x16338c };
  const S0 = 0.42, GAP = 0.06, PER = 6;
  const cubeGeo = new THREE.BoxGeometry(S0, S0, S0);
  const groups = [];
  const clear = () => { groups.forEach(g => scene.remove(g)); groups.length = 0; };
  // a block of n volumes, laid out in rows of PER, with the last cube cut to the fraction
  const block = (n, color, x0, z0, label) => {
    const g = new THREE.Group(); scene.add(g); groups.push(g);
    const mat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, transparent: true, opacity: 0.72, clearcoat: 0.6 });
    const edge = new THREE.LineBasicMaterial({ color: 0x1a1a1a, transparent: true, opacity: 0.35 });
    const full = Math.floor(n + 1e-6), frac = n - full;
    const count = full + (frac > 0.01 ? 1 : 0);
    for (let i = 0; i < count; i++) {
      const col = i % PER, row = Math.floor(i / PER), f = i < full ? 1 : frac;
      const mesh = new THREE.Mesh(cubeGeo, mat); mesh.scale.y = f;
      mesh.position.set(x0 + col * (S0 + GAP), S0 * f / 2, z0 - row * (S0 + GAP));
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(cubeGeo), edge); mesh.add(e);
      g.add(mesh);
    }
    const rows = Math.ceil(count / PER);
    g.userData.top = V(x0 + Math.min(count, PER) * (S0 + GAP) / 2 - S0 / 2, S0 + 0.1, z0 - (rows - 1) * (S0 + GAP) / 2);
    return g;
  };
  // ball and stick molecules
  const ball = (r, c) => new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.3, clearcoat: 0.8 }));
  const stickM = new THREE.MeshStandardMaterial({ color: 0xcfc8c1, roughness: 0.5 });
  const AT = { C: [0.07, 0x1a1a1a], H: [0.045, 0xffffff], O: [0.075, 0xd2181f], N: [0.075, 0x16338c] };
  const mol = (atoms, bonds) => {
    const g = new THREE.Group();
    atoms.forEach(([e, p]) => { const b = ball(AT[e][0], AT[e][1]); b.position.copy(p); g.add(b); });
    bonds.forEach(([i, j]) => { const a = atoms[i][1], b = atoms[j][1], d = b.clone().sub(a); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, d.length(), 10), stickM); s.position.copy(a).add(b).multiplyScalar(0.5); s.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); g.add(s); });
    return g;
  };
  const tet = [V(1, 1, 1), V(-1, -1, 1), V(-1, 1, -1), V(1, -1, -1)].map(v => v.normalize().multiplyScalar(0.14));
  const MOL = {
    CH4: () => mol([['C', V(0, 0, 0)], ...tet.map(v => ['H', v])], [[0, 1], [0, 2], [0, 3], [0, 4]]),
    C3H8: () => {
      const c = [V(-0.18, 0, 0), V(0, 0.1, 0), V(0.18, 0, 0)];
      const h = [V(-0.3, 0.05, 0.08), V(-0.2, -0.1, -0.1), V(-0.24, -0.08, 0.1), V(0, 0.2, 0.1), V(0, 0.18, -0.12), V(0.3, 0.05, 0.08), V(0.2, -0.1, -0.1), V(0.24, -0.08, 0.1)];
      const atoms = [...c.map(p => ['C', p]), ...h.map(p => ['H', p])];
      return mol(atoms, [[0, 1], [1, 2], [0, 3], [0, 4], [0, 5], [1, 6], [1, 7], [2, 8], [2, 9], [2, 10]]);
    },
    O2: () => mol([['O', V(-0.06, 0, 0)], ['O', V(0.06, 0, 0)]], [[0, 1]]),
    N2: () => mol([['N', V(-0.06, 0, 0)], ['N', V(0.06, 0, 0)]], [[0, 1]]),
    CO2: () => mol([['O', V(-0.13, 0, 0)], ['C', V(0, 0, 0)], ['O', V(0.13, 0, 0)]], [[0, 1], [1, 2]]),
    H2O: () => mol([['O', V(0, 0, 0)], ['H', V(-0.09, -0.07, 0)], ['H', V(0.09, -0.07, 0)]], [[0, 1], [0, 2]]),
  };
  const spinners = [];
  const molAt = (key, p) => { const m = MOL[key](); m.scale.setScalar(1.6); m.position.copy(p); scene.add(m); groups.push(m); spinners.push(m); return m; };

  // burner in the middle
  const burnerM = new THREE.MeshPhysicalMaterial({ color: 0x8a9096, metalness: 0.6, roughness: 0.35 });
  const burner = P.cyl(0.12, 0.5, burnerM, 32); burner.position.set(0, 0.25, -0.6); scene.add(burner);
  const flameM = new THREE.MeshBasicMaterial({ color: 0x3f7bff, transparent: true, opacity: 0.55, depthWrite: false });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.55, 32, 1, true), flameM); flame.position.set(0, 0.78, -0.6); scene.add(flame);
  const inner = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.25, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0x99c8ee, transparent: true, opacity: 0.85, depthWrite: false })); inner.position.set(0, 0.63, -0.6); scene.add(inner);
  const inflow = P.airStream({ from: V(-1.2, 0.3, -0.6), to: V(-0.15, 0.4, -0.6), spread: [0.2, 0.3], n: 50, color: 0xffbc00, size: 0.018, speed: 0.4 });
  const outflow = P.airStream({ from: V(0.15, 1.0, -0.6), to: V(1.2, 0.5, -0.6), spread: [0.2, 0.3], n: 50, color: 0x4a4e54, size: 0.018, speed: 0.4 });
  scene.add(inflow); scene.add(outflow);

  const panel = P.decal(6.6, 0.8, () => {}, 500);
  panel.material = new THREE.MeshBasicMaterial({ map: panel.material.map, toneMapped: false }); panel.rotation.x = -1.0; panel.position.set(-0.3, 0.25, 2.0); scene.add(panel);
  const Lb = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  const labs = [];
  const state = Lb('', V(-0.3, 2.6, -2.2), 'hi');
  Lb('IN: fuel and air', V(-3.6, 0.2, 1.3)); Lb('OUT: products of combustion', V(2.9, 0.2, 1.3));
  let gas = 'methane';
  const build = () => {
    clear(); labs.forEach(l => { l.visible = false; }); labs.length = 0; spinners.length = 0;
    const G = GAS[gas], air = G.o2 / 0.21, n2 = air * 0.79;
    const L = -5.4, R = 1.5;
    const put = (n, k, x, z, text, molKey, cls) => { const b = block(n, COL[k], x, z); const top = b.userData.top; molAt(molKey, top.clone().add(V(0, 0.45, 0))); labs.push(Lb(text, top.clone().add(V(0, 0.9, 0)), cls)); return b; };
    put(1, 'fuel', L, 0.6, '1 ' + G.fuel, G.fuel, 'hi');
    put(G.o2, 'o2', L + 1.1, 0.6, G.o2 + ' O2', 'O2');
    put(n2, 'n2', L, -0.6, n2.toFixed(1) + ' N2 (with the O2, ' + air.toFixed(1) + ' volumes of air)', 'N2', 'lo');
    put(G.co2, 'co2', R, 0.6, G.co2 + ' CO2', 'CO2');
    put(G.h2o, 'h2o', R + (G.co2 + 0.4) * (S0 + GAP), 0.6, G.h2o + ' H2O (vapour)', 'H2O');
    put(n2, 'n2', R, -0.6, n2.toFixed(1) + ' N2, unchanged', 'N2', 'lo');
    const g = panel.material.map.image.getContext('2d'), W = g.canvas.width, H = g.canvas.height;
    g.fillStyle = hx(0x1a1a1a); g.fillRect(0, 0, W, H); g.fillStyle = hx(0xffebb2); g.textAlign = 'center';
    g.font = 'bold ' + Math.round(H * 0.32) + 'px Arial';
    g.fillText(gas === 'methane' ? 'CH4 + 2 O2  gives  CO2 + 2 H2O + heat' : 'C3H8 + 5 O2  gives  3 CO2 + 4 H2O + heat', W / 2, H * 0.42);
    g.font = Math.round(H * 0.19) + 'px Arial'; g.fillStyle = hx(0xffffff);
    g.fillText('Air needed: ' + G.o2 + ' / 0.21 = ' + air.toFixed(1) + ' volumes per volume of gas.  Ultimate CO2, dry, 21/79 air: ' + (100 * G.co2 / (G.co2 + n2)).toFixed(1) + '%', W / 2, H * 0.8);
    panel.material.map.needsUpdate = true;
    flameM.color.set(gas === 'methane' ? 0x3f7bff : 0x2f6bff);
    state.setText(gas === 'methane' ? 'One volume of natural gas needs about 9.5 volumes of air' : 'One volume of propane needs about 23.8 volumes of air, two and a half times as much')
  };
  const S = {
    camera: { pos: [-0.3, 8.0, 9.6], target: [-0.3, 0.2, -0.4], fov: 44 },
    floorY: 0,
    minDistance: 1.0,
    modes: [{ id: 'methane', label: 'Natural gas (methane)' }, { id: 'propane', label: 'Propane' }],
    setMode(id) { gas = id; build(); },
    settle() { build(); },
    update(dt) { spinners.forEach(m => m.rotation.y += dt * 0.6); inflow.userData.update(dt); outflow.userData.update(dt); },
    info: {},
  };
  build();
  return S;
}
