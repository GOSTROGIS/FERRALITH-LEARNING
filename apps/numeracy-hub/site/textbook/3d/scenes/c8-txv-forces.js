// Thermostatic expansion valve in half section, with its three forces.
// P1: bulb pressure on top of the diaphragm, pushing the valve open.
// P2: evaporator pressure under the diaphragm, pushing it closed.
// P3: superheat spring, pushing it closed.
// The superheat slider sets the bulb temperature (evaporator at -10°C, R-134a liquid charged
// bulb). The valve opening and the refrigerant flow follow P1 - (P2 + P3).
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const SAT = [200.6, 208.6, 216.9, 225.5, 234.3, 243.3, 252.7, 262.3, 272.2, 282.3, 292.8, 303.6, 314.6, 326.0, 337.7, 349.7]; // R-134a kPa abs, -10 to +5 °C
  const psat = t => { const i = Math.max(0, Math.min(14.999, t + 10)); const k = Math.floor(i); return SAT[k] + (SAT[k + 1] - SAT[k]) * (i - k); };
  const P2 = 200.6, P3 = psat(-4) - P2;                 // spring set for 6 K static superheat
  const half = (prof, mat) => {
    const mesh = new THREE.Mesh(new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 48, Math.PI / 2, Math.PI), mat);
    mesh.castShadow = true; mesh.receiveShadow = true;
    return mesh;
  };
  const brass = m.brass.clone(); brass.side = THREE.DoubleSide;
  const steel = m.steel.clone(); steel.side = THREE.DoubleSide;
  const cut = new THREE.MeshStandardMaterial({ color: 0xb98a3a, roughness: 0.55, metalness: 0.4, side: THREE.DoubleSide });
  const g = new THREE.Group(); g.position.set(0, 0.06, 0); scene.add(g);
  const base = P.box(1.5, 0.04, 0.7, m.charcoal, 0.01); base.position.set(0.25, 0.02, 0); scene.add(base);

  // body: a brass block in section with the seat in the middle
  g.add(half([[0.0, -0.02], [0.11, -0.02], [0.11, 0.24], [0.08, 0.26], [0.0, 0.26]], brass));
    // passages cut into the section face: inlet chamber above the seat, outlet below
  const chamberMat = new THREE.MeshStandardMaterial({ color: P.STATE.hl.color, emissive: P.STATE.hl.color, emissiveIntensity: 0.3, roughness: 0.4, transparent: true, opacity: 0.45, depthWrite: false });
  const outMat = new THREE.MeshStandardMaterial({ color: P.STATE.mix.color, emissive: P.STATE.mix.color, emissiveIntensity: 0.3, roughness: 0.4, transparent: true, opacity: 0.45, depthWrite: false });
  const inlet = P.box(0.2, 0.04, 0.04, chamberMat, 0.002); inlet.position.set(-0.08, 0.17, -0.03); g.add(inlet);
  const upper = P.box(0.05, 0.05, 0.04, chamberMat, 0.002); upper.position.set(0, 0.15, -0.03); g.add(upper);
  const outlet = P.box(0.2, 0.04, 0.04, outMat, 0.002); outlet.position.set(0.08, 0.05, -0.03); g.add(outlet);
  const lower = P.box(0.05, 0.05, 0.04, outMat, 0.002); lower.position.set(0, 0.07, -0.03); g.add(lower);
  const seat = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.006, 10, 32), steel); seat.rotation.x = Math.PI / 2; seat.position.y = 0.11; g.add(seat);
  // inlet and outlet fittings
  const fin = P.cyl(0.03, 0.1, m.brass); fin.rotation.z = Math.PI / 2; fin.position.set(-0.16, 0.17, -0.03); g.add(fin);
  const nin = P.hexNut(0.042, 0.04, m.brass); nin.rotation.z = Math.PI / 2; nin.position.set(-0.2, 0.17, -0.03); g.add(nin);
  const fout = P.cyl(0.03, 0.1, m.brass); fout.rotation.z = Math.PI / 2; fout.position.set(0.16, 0.05, -0.03); g.add(fout);
  const nout = P.hexNut(0.042, 0.04, m.brass); nout.rotation.z = Math.PI / 2; nout.position.set(0.2, 0.05, -0.03); g.add(nout);
  // liquid line in, evaporator out
  g.add(P.tube([[-0.6, 0.23, -0.03], [-0.35, 0.23, -0.03], [-0.3, 0.17, -0.03], [-0.22, 0.17, -0.03]], 0.018, m.copper));
  g.add(P.tube([[0.22, 0.05, -0.03], [0.55, 0.05, -0.03]], 0.022, m.copper));

  // needle, pin carrier and spring below the seat, with push pins up to the diaphragm
  const mech = new THREE.Group(); g.add(mech);
  const needle = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.05, 32, 1, false, Math.PI / 2, Math.PI), steel); needle.position.y = 0.095; needle.castShadow = true; mech.add(needle);
  mech.add(half([[0, 0.055], [0.03, 0.055], [0.03, 0.07], [0, 0.07]], steel));
  for (const x of [-0.012, 0.012]) { const p = P.cyl(0.004, 0.17, m.chrome, 12); p.position.set(x, 0.205, 0.008); mech.add(p); }
  const springPts = []; for (let i = 0; i <= 260; i++) { const a = i / 260 * Math.PI * 2 * 8; springPts.push(V(Math.cos(a) * 0.026, -i / 260, Math.sin(a) * 0.026)); }
  const spring = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(springPts), 600, 0.0035, 8), new THREE.MeshPhysicalMaterial({ color: 0x3fae5a, metalness: 0.6, roughness: 0.35 }));
  g.add(spring);
  g.add(half([[0, -0.07], [0.045, -0.07], [0.045, -0.02], [0, -0.02]], brass));
  const cap = P.hexNut(0.05, 0.04, m.brass); cap.position.set(0, -0.09, -0.02); g.add(cap);

  // power head: lower chamber (P2), diaphragm, upper chamber (P1)
  const head = new THREE.Group(); head.position.y = 0.26; g.add(head);
  head.add(half([[0.0, 0.0], [0.17, 0.0], [0.18, 0.01], [0.18, 0.03], [0.17, 0.04], [0.0, 0.04]], steel));
  head.add(half([[0, 0.002], [0.165, 0.002], [0.165, 0.034], [0, 0.034]], new THREE.MeshStandardMaterial({ color: P.STATE.mix.color, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })));
  const dia = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0, 0.0), new THREE.Vector2(0.06, -0.001), new THREE.Vector2(0.12, 0.002), new THREE.Vector2(0.16, 0.004), new THREE.Vector2(0.17, 0.0)], 48, Math.PI / 2, Math.PI), new THREE.MeshPhysicalMaterial({ color: 0xc8ced4, metalness: 1, roughness: 0.2, side: THREE.DoubleSide }));
  dia.position.y = 0.04; head.add(dia);
  head.add(half([[0.0, 0.135], [0.06, 0.13], [0.13, 0.105], [0.17, 0.07], [0.18, 0.05], [0.18, 0.04], [0.0, 0.04]], steel));
  head.add(half([[0.0, 0.128], [0.06, 0.124], [0.125, 0.1], [0.163, 0.068], [0.168, 0.046], [0.0, 0.046]], new THREE.MeshStandardMaterial({ color: P.STATE.hg.color, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false })));
  scene.add(P.tube([[0.0, 0.135 + 0.26 + 0.06, -0.02], [0.0, 0.5, -0.02], [0.05, 0.56, -0.02], [0.55, 0.56, -0.02], [0.62, 0.5, -0.02], [0.62, 0.19, -0.02]], 0.004, m.copperWarm, { bend: 0.05 }));
  // external equalizer from the lower chamber to the suction line
  scene.add(P.tube([[0.17, 0.26 + 0.06 + 0.02, -0.04], [0.34, 0.33, -0.04], [0.82, 0.33, -0.04], [0.82, 0.2, -0.04]], 0.005, m.copperWarm, { bend: 0.04 }));

  // suction line with the bulb strapped to it
  scene.add(P.tube([[0.4, 0.165, -0.03], [1.0, 0.165, -0.03]], 0.024, m.copper));
  const bulb = P.bulb(); bulb.scale.setScalar(2.4); bulb.position.set(0.62, 0.165 + 0.042, -0.03); scene.add(bulb);
  const bulbGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.19, 24), new THREE.MeshStandardMaterial({ color: P.STATE.hg.color, transparent: true, opacity: 0.0, depthWrite: false }));
  bulbGlow.rotation.z = Math.PI / 2; bulbGlow.position.copy(bulb.position); scene.add(bulbGlow);

  // force arrows
  const arrow = (color) => {
    const a = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.35, roughness: 0.4 });
    const shaft = P.cyl(0.009, 1, mat, 16); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.05, 24), mat);
    a.add(shaft, tip);
    a.userData.set = (len, dir) => { shaft.scale.y = len; shaft.position.y = dir * len / 2; tip.position.y = dir * (len + 0.025); tip.rotation.z = dir > 0 ? 0 : Math.PI; };
    scene.add(a); return a;
  };
  const a1 = arrow(P.STATE.hg.color), a2 = arrow(P.STATE.mix.color), a3 = arrow(0x2f8f48);
  a1.position.set(-0.07, 0.06 + 0.26 + 0.22, 0.12);
  a2.position.set(0.09, 0.06 + 0.26 - 0.1, 0.12);
  a3.position.set(-0.09, 0.06 - 0.06, 0.12);

  const L = (t, p, cls) => ctx.label(t, V(...p), { cls });
  const l1 = L('', [-0.05, 0.62, 0.12], 'hi');
  const l2 = L('', [0.12, 0.22, 0.12], 'lo');
  const l3 = L('', [-0.07, 0.03, 0.12]);
  const lo = L('', [0.0, -0.08, 0.14]);
  L('Diaphragm', [0.2, 0.37, 0.05]);
  L('Remote bulb', [0.7, 0.26, 0.0]);
  L('Suction line', [0.9, 0.12, 0.0], 'lo');
  L('Liquid in', [-0.55, 0.27, 0.0], 'hi');
  L('To evaporator', [0.45, 0.01, 0.0], 'lo');
  L('Seat and needle', [0.05, 0.16, 0.1]);
  L('Superheat spring', [0.07, -0.0, 0.1]);
  L('External equalizer', [0.5, 0.37, -0.04], 'lo');

  // refrigerant flow through the port: speed follows the opening
  const fIn = P.bentPath([[-0.6, 0.23, -0.03], [-0.35, 0.23, -0.03], [-0.3, 0.17, -0.03], [-0.05, 0.17, -0.03], [0, 0.15, -0.03], [0, 0.07, -0.03], [0.05, 0.05, -0.03], [0.55, 0.05, -0.03]], 0.03);
  const N = 90;
  const pm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.006, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x222222, roughness: 0.4 }), N);
  pm.frustumCulled = false; pm.position.y = 0.06; scene.add(pm);
  const off = Array.from({ length: N }, (_, i) => i / N);
  const colHi = new THREE.Color(P.STATE.hl.color), colLo = new THREE.Color(P.STATE.mix.color);
  const d = new THREE.Object3D();

  let sh = 8, open = 0, openShown = 0;
  const recompute = () => {
    const P1 = psat(-10 + sh);
    open = Math.max(0, Math.min(1, (P1 - P2 - P3) / (psat(0) - psat(-4))));
    l1.setText('P1 bulb ' + P1.toFixed(0) + ' kPa: opens');
    l2.setText('P2 evaporator ' + P2.toFixed(0) + ' kPa: closes');
    l3.setText('P3 spring ' + P3.toFixed(0) + ' kPa: closes');
    lo.setText(open <= 0 ? 'Superheat ' + sh + ' K. Valve closed: P1 is not more than P2 + P3' : 'Superheat ' + sh + ' K. Valve ' + Math.round(open * 100) + '% open: P1 > P2 + P3');
    const k = 0.0012;
    a1.userData.set(P1 * k * 0.55, -1);
    a2.userData.set(P2 * k * 0.55, 1);
    a3.userData.set(P3 * k * 1.6, 1);
    bulbGlow.material.opacity = 0.15 + sh / 12 * 0.5;
  };
  recompute();

  return {
    camera: { pos: [0.3, 0.7, 1.45], target: [0.15, 0.27, 0], fov: 36 },
    sliders: [{ id: 'sh', label: 'Superheat', min: 0, max: 12, step: 0.5, value: 8, unit: ' K' }],
    setSlider(id, v) { sh = v; recompute(); },
    update(dt) {
      openShown += (open - openShown) * Math.min(1, dt * 6);
      const travel = openShown * 0.022;
      mech.position.y = -travel;
      spring.scale.set(1, 0.105 - travel, 1); spring.position.y = 0.055 - travel;
      dia.position.y = 0.04 - travel * 0.6;
      const len = fIn.getLength();
      const speed = 0.05 + openShown * 0.35;
      for (let i = 0; i < N; i++) {
        off[i] = (off[i] + dt * speed / len) % 1;
        const u = off[i];
        const flowing = openShown > 0.02 || u < 0.38;
        fIn.getPointAt(flowing ? u : 0.36 - (i % 9) * 0.03, d.position);
        d.scale.setScalar(u > 0.45 ? 1.25 : 0.85);
        d.updateMatrix(); pm.setMatrixAt(i, d.matrix);
        pm.setColorAt(i, u > 0.45 ? colLo : colHi);
      }
      pm.instanceMatrix.needsUpdate = true; if (pm.instanceColor) pm.instanceColor.needsUpdate = true;
    },
    info: {},
  };
}
