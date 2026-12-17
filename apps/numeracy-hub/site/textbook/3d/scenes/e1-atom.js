// Bohr model of copper: 29 protons, 35 neutrons (copper-63), electrons in shells of 2, 8, 18 and 1.
// The single valence electron is loosely held. With a voltage applied, valence electrons drift from atom
// to atom toward the positive end of the conductor. That drift is electric current.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const phys = o => new THREE.MeshPhysicalMaterial(o);
  const protonM = phys({ color: 0xd2342a, roughness: 0.35, clearcoat: 0.6 });
  const neutronM = phys({ color: 0x9aa3ad, roughness: 0.4, clearcoat: 0.5 });
  const elecM = new THREE.MeshStandardMaterial({ color: 0x1b5fd0, emissive: 0x0d3aa0, emissiveIntensity: 0.5, roughness: 0.3 });
  const valM = new THREE.MeshStandardMaterial({ color: 0xf0a000, emissive: 0xb86a00, emissiveIntensity: 0.7, roughness: 0.3 });
  const ringM = new THREE.MeshBasicMaterial({ color: 0x5b7fb8, transparent: true, opacity: 0.55 });

  const shells = [2, 8, 18, 1], radii = [0.07, 0.12, 0.18, 0.25];
  const atoms = [];
  const makeAtom = (x, dim) => {
    const g = new THREE.Group(); g.position.x = x; scene.add(g);
    // nucleus: 64 packed spheres, golden spiral packing
    const nuc = new THREE.Group(); g.add(nuc);
    const sg = new THREE.SphereGeometry(0.0085, 18, 14);
    for (let i = 0; i < 64; i++) {
      const k = i + 0.5, phi = Math.acos(1 - 2 * k / 64), th = Math.PI * (1 + Math.sqrt(5)) * k;
      const r = 0.032 * Math.cbrt(k / 64);
      const s = new THREE.Mesh(sg, (i * 37) % 64 < 29 ? protonM : neutronM);
      s.position.set(Math.cos(th) * Math.sin(phi) * r, Math.sin(th) * Math.sin(phi) * r, Math.cos(phi) * r); s.castShadow = true; nuc.add(s);
    }
    const tilt = [V(0.3, 0, 0), V(-0.5, 0.4, 0), V(0.2, -0.6, 0.3), V(1.1, 0.3, 0)];
    const orbits = shells.map((n, si) => {
      const o = new THREE.Group(); o.rotation.set(tilt[si].x, tilt[si].y, tilt[si].z); g.add(o);
      o.add(new THREE.Mesh(new THREE.TorusGeometry(radii[si], 0.0012, 6, 120), ringM));
      const es = [];
      for (let i = 0; i < n; i++) { const e = new THREE.Mesh(new THREE.SphereGeometry(si === 3 ? 0.011 : 0.008, 16, 12), si === 3 ? valM : elecM); o.add(e); es.push(e); }
      return { o, es, r: radii[si], sp: [2.2, 1.6, 1.15, 0.8][si], ph: 0 };
    });
    if (dim) g.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = 0.28; } });
    atoms.push({ g, orbits });
    return { g, orbits };
  };
  const center = makeAtom(0, false);
  makeAtom(-0.62, true); makeAtom(0.62, true);

  // supply ends: negative on the left, positive on the right
  const plate = (x, col, txt) => {
    const b = P.box(0.04, 0.5, 0.3, phys({ color: col, roughness: 0.4, clearcoat: 0.5, transparent: true, opacity: 0.8 }), 0.01); b.position.set(x, 0, 0); scene.add(b);
    ctx.label(txt, V(x, 0.3, 0), { cls: col === 0xc21a1a ? 'hi' : 'lo' });
    return b;
  };
  const pPos = plate(1.0, 0xc21a1a, 'Positive (+)'), pNeg = plate(-1.0, 0x1f4fb4, 'Negative (-)');
  pPos.visible = pNeg.visible = false;

  // free electrons that drift left to right when a voltage is applied
  const NFREE = 9;
  const free = Array.from({ length: NFREE }, (_, i) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.011, 16, 12), valM); e.visible = false; scene.add(e); return { e, u: i / NFREE, y: (Math.random() - 0.5) * 0.2, z: (Math.random() - 0.5) * 0.2 }; });

  ctx.label('Nucleus: 29 protons, 35 neutrons', V(0, -0.08, 0.05));
  ctx.label('Shells: 2, 8, 18, 1', V(0, 0.3, 0));
  const valL = ctx.label('One valence electron, loosely held', V(0.25, -0.22, 0.05), { cls: 'hi' });

  let voltage = false;
  return {
    camera: { pos: [0.25, 0.32, 1.25], target: [0, 0, 0], fov: 40 },
    noFloor: true,
    toggles: [{ id: 'v', label: 'Apply a voltage', on: false }],
    setToggle(id, on) {
      voltage = on; pPos.visible = pNeg.visible = on;
      atoms.forEach(a => { a.orbits[3].es[0].visible = !on; });
      free.forEach(f => { f.e.visible = on; });
      valL.setText(on ? 'Valence electrons drift toward + : that drift is current' : 'One valence electron, loosely held');
    },
    update(dt, t) {
      atoms.forEach(a => a.orbits.forEach(O => {
        O.ph += dt * O.sp;
        O.es.forEach((e, i) => { const ang = O.ph + i / O.es.length * Math.PI * 2; e.position.set(Math.cos(ang) * O.r, Math.sin(ang) * O.r, 0); });
      }));
      center.g.rotation.y = Math.sin(t * 0.2) * 0.25;
      if (voltage) free.forEach(f => { f.u = (f.u + dt * 0.08) % 1; f.e.position.set(-0.9 + f.u * 1.8, f.y + Math.sin(t * 3 + f.u * 20) * 0.02, f.z); });
    },
    info: {},
  };
}
