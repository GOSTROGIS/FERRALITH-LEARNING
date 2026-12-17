// Refrigerant numbers decoded on real molecules. Ball and stick, to scale (1 Å = 0.1 in the scene), with tetrahedral
// carbons and the usual bond lengths: C–C 1.54, C–H 1.09, C–F 1.35, C–Cl 1.77, N–H 1.01 and C=O 1.16 Å. For the methane
// and ethane series the digits are carbons − 1, hydrogens + 1 and fluorines, and any place left on a carbon is chlorine.
// The 700 series is 700 plus the molecular mass.
export default function (ctx) {
  const { THREE, scene } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const A = 0.1;                                                     // one ångström
  const EL = {
    C: { r: 0.42 * A, c: 0x3a3d42, name: 'carbon' }, H: { r: 0.3 * A, c: 0xf4f4f0, name: 'hydrogen' }, F: { r: 0.4 * A, c: 0x8fd16a, name: 'fluorine' },
    Cl: { r: 0.52 * A, c: 0x2f9e44, name: 'chlorine' }, N: { r: 0.42 * A, c: 0x2f5fd0, name: 'nitrogen' }, O: { r: 0.42 * A, c: 0xd2181f, name: 'oxygen' },
  };
  const BOND = { CC: 1.54, CH: 1.09, CF: 1.35, CCl: 1.77, NH: 1.01, CO: 1.16 };
  const mat = {}; Object.entries(EL).forEach(([k, e]) => { mat[k] = new THREE.MeshPhysicalMaterial({ color: e.c, roughness: 0.28, clearcoat: 0.7, clearcoatRoughness: 0.2 }); });
  const stickMat = new THREE.MeshPhysicalMaterial({ color: 0xc9ced3, metalness: 0.6, roughness: 0.3 });
  const t3 = Math.sqrt(8) / 3;
  const around = (axis, phase) => {                    // three directions at 109.47° from axis, spread 120° apart
    const a = axis.clone().normalize(), u = Math.abs(a.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0), p = u.clone().cross(a).normalize(), q = a.clone().cross(p);
    return [0, 1, 2].map(i => { const f = phase + i * 2 * Math.PI / 3; return a.clone().multiplyScalar(-1 / 3).addScaledVector(p, t3 * Math.cos(f)).addScaledVector(q, t3 * Math.sin(f)); });
  };
  const TET = [V(1, 1, 1), V(1, -1, -1), V(-1, 1, -1), V(-1, -1, 1)].map(v => v.normalize());

  // each molecule: list of atoms [element, position] and bonds [i, j, order]
  const build = id => {
    const atoms = [], bonds = [];
    const add = (el, p) => { atoms.push([el, p]); return atoms.length - 1; };
    const sub = (c, dir, el, key) => { const i = add(el, atoms[c][1].clone().addScaledVector(dir, BOND[key] * A)); bonds.push([c, i, 1]); };
    if (id === 'r134a') {                               // CH2F–CF3
      const c1 = add('C', V(-BOND.CC * A / 2, 0, 0)), c2 = add('C', V(BOND.CC * A / 2, 0, 0)); bonds.push([c1, c2, 1]);
      const d1 = around(V(-1, 0, 0), 0.3), d2 = around(V(1, 0, 0), 0.3 + Math.PI / 3);
      sub(c1, d1[0], 'H', 'CH'); sub(c1, d1[1], 'H', 'CH'); sub(c1, d1[2], 'F', 'CF');
      d2.forEach(d => sub(c2, d, 'F', 'CF'));
    } else if (id === 'r22') {                          // CHClF2
      const c = add('C', V(0, 0, 0));
      sub(c, TET[0], 'H', 'CH'); sub(c, TET[1], 'Cl', 'CCl'); sub(c, TET[2], 'F', 'CF'); sub(c, TET[3], 'F', 'CF');
    } else if (id === 'r32') {                          // CH2F2
      const c = add('C', V(0, 0, 0));
      sub(c, TET[0], 'H', 'CH'); sub(c, TET[1], 'H', 'CH'); sub(c, TET[2], 'F', 'CF'); sub(c, TET[3], 'F', 'CF');
    } else if (id === 'r717') {                         // NH3, a pyramid with the lone pair on top
      const n = add('N', V(0, 0.03, 0));
      around(V(0, 1, 0), 0).forEach(d => sub(n, d.multiplyScalar(1), 'H', 'NH'));
    } else if (id === 'r744') {                         // O=C=O, straight
      const c = add('C', V(0, 0, 0)); [-1, 1].forEach(s => { const o = add('O', V(s * BOND.CO * A, 0, 0)); bonds.push([c, o, 2]); });
    }
    return { atoms, bonds };
  };

  const INFO = {
    r134a: { name: 'R-134a', rows: ['1 → carbons − 1, so 2 carbons', '3 → hydrogens + 1, so 2 hydrogens', '4 → 4 fluorines', 'a → an isomer letter'], formula: 'CH₂FCF₃' },
    r22: { name: 'R-22', rows: ['Read as 022: the leading 0 is dropped', '0 → 1 carbon', '2 → 1 hydrogen', '2 → 2 fluorines, and chlorine fills the last place'], formula: 'CHClF₂' },
    r32: { name: 'R-32', rows: ['Read as 032', '0 → 1 carbon', '3 → 2 hydrogens', '2 → 2 fluorines'], formula: 'CH₂F₂' },
    r717: { name: 'R-717', rows: ['700 series: inorganic', 'Ammonia, NH₃', 'Molecular mass 14 + 3 × 1 = 17', '700 + 17 = 717'], formula: 'NH₃' },
    r744: { name: 'R-744', rows: ['700 series: inorganic', 'Carbon dioxide, CO₂', 'Molecular mass 12 + 2 × 16 = 44', '700 + 44 = 744'], formula: 'CO₂' },
  };
  const holder = new THREE.Group(); holder.position.set(-0.12, 0.32, 0); scene.add(holder);
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.06, 64), new THREE.MeshPhysicalMaterial({ color: 0x24262a, roughness: 0.4, clearcoat: 0.6 })); pedestal.position.set(-0.12, 0.03, 0); scene.add(pedestal);
  const title = ctx.label('', V(0.24, 0.52, 0), { cls: 'hi' });
  const rows = [0, 1, 2, 3].map(i => ctx.label('', V(0.24, 0.45 - i * 0.055, 0)));
  const formula = ctx.label('', V(0.24, 0.2, 0), { cls: 'lo' });
  const counts = ctx.label('', V(-0.12, 0.12, 0.06));
  let mol = null;
  const show = id => {
    if (mol) { holder.remove(mol); mol.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    mol = new THREE.Group(); holder.add(mol);
    const { atoms, bonds } = build(id);
    atoms.forEach(([el, p]) => { const s = new THREE.Mesh(new THREE.SphereGeometry(EL[el].r, 40, 28), mat[el]); s.position.copy(p); s.castShadow = true; mol.add(s); });
    bonds.forEach(([i, j, n]) => {
      const a = atoms[i][1], b = atoms[j][1], d = b.clone().sub(a), len = d.length(), side = (Math.abs(d.y) < 0.9 * len ? V(0, 1, 0) : V(1, 0, 0)).cross(d).normalize();
      for (let k = 0; k < n; k++) {
        const off = n === 1 ? 0 : (k - 0.5) * 0.024;
        const st = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, len, 16), stickMat);
        st.position.copy(a).add(b).multiplyScalar(0.5).addScaledVector(side, off); st.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); st.castShadow = true; mol.add(st);
      }
    });
    const tally = {}; atoms.forEach(([el]) => { tally[el] = (tally[el] || 0) + 1; });
    counts.setText(Object.entries(tally).map(([el, n]) => n + ' ' + EL[el].name + (n > 1 ? 's' : '')).join(' · '));
    const inf = INFO[id]; title.setText(inf.name); inf.rows.forEach((r, i) => rows[i].setText(r)); formula.setText('Formula ' + inf.formula);
  };
  show('r134a');
  let tt = 0;
  return {
    camera: { pos: [0.08, 0.42, 1.15], target: [0.06, 0.3, 0], fov: 34 },
    minDistance: 0.3,
    modes: [{ id: 'r134a', label: 'R-134a' }, { id: 'r22', label: 'R-22' }, { id: 'r32', label: 'R-32' }, { id: 'r717', label: 'R-717 ammonia' }, { id: 'r744', label: 'R-744 CO₂' }],
    setMode(id) { show(id); },
    phase(t) { tt = t; holder.rotation.y = 0.6 + t * 0.35; },
    update(dt) { tt += dt; holder.rotation.y = 0.6 + tt * 0.35; holder.rotation.x = 0.25 * Math.sin(tt * 0.3); },
    info: {},
  };
}
