// Three phase generation and the wye and delta connections.
// A magnet rotor turns inside three stator coils spaced 120° apart. Each coil's voltage is a sine wave,
// and the three peak one after another. The trace panel scrolls the three waves live.
// Wye: one end of each coil joined at the neutral. Line voltage = 1.732 x phase voltage (120 / 208 V).
// Delta: coils joined end to end. Line voltage = phase voltage (240 V).
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const phys = o => new THREE.MeshPhysicalMaterial(o);
  const m = P.mats();
  const COL = [0xd2342a, 0x1c1c1e, 0x1f4fb4];          // phase colours A, B, C
  const NAMES = ['A', 'B', 'C'];

  // ---------------------------------------------------------------- generator
  const gen = new THREE.Group(); gen.position.set(-0.45, 0.32, 0); scene.add(gen);
  const statorM = phys({ color: 0x6b7077, metalness: 0.75, roughness: 0.42 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 24, 96), statorM); gen.add(ring);
  const coils = [0, 1, 2].map(i => {
    const a = Math.PI / 2 - i * Math.PI * 2 / 3;
    const g = new THREE.Group(); g.position.set(Math.cos(a) * 0.16, Math.sin(a) * 0.16, 0); g.rotation.z = a - Math.PI / 2; gen.add(g);
    const pole = P.box(0.05, 0.06, 0.06, statorM, 0.004); g.add(pole);
    const pts = []; for (let k = 0; k <= 12 * 40; k++) { const t = k / 40 * Math.PI * 2; pts.push(V(Math.cos(t) * 0.038, -0.025 + k / (12 * 40) * 0.05, Math.sin(t) * 0.038)); }
    const cm = phys({ color: 0xb4622c, metalness: 0.85, roughness: 0.3, emissive: COL[i], emissiveIntensity: 0 });
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 900, 0.0035, 6), cm));
    ctx.label('Coil ' + NAMES[i], V(Math.cos(a) * 0.29 - 0.45, Math.sin(a) * 0.29 + 0.32, 0.05));
    return cm;
  });
  const rotor = new THREE.Group(); gen.add(rotor);
  const nMag = P.box(0.06, 0.11, 0.07, phys({ color: 0xc21a1a, roughness: 0.4, clearcoat: 0.6 }), 0.008); nMag.position.y = 0.055; rotor.add(nMag);
  const sMag = P.box(0.06, 0.11, 0.07, phys({ color: 0x1f4fb4, roughness: 0.4, clearcoat: 0.6 }), 0.008); sMag.position.y = -0.055; rotor.add(sMag);
  const shaft = P.cyl(0.012, 0.16, m.steel, 20); shaft.rotation.x = Math.PI / 2; rotor.add(shaft);
  ctx.label('N', V(-0.45, 0.32 + 0.09, 0.06), { cls: 'hi' });

  // ---------------------------------------------------------------- trace panel
  const panel = P.box(0.8, 0.42, 0.02, phys({ color: 0x16181c, roughness: 0.6 }), 0.01); panel.position.set(0.42, 0.42, -0.02); scene.add(panel);
  const grid = new THREE.Group(); scene.add(grid);
  const gm = new THREE.LineBasicMaterial({ color: 0x2f3640 });
  for (let i = 0; i <= 8; i++) grid.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(0.05 + i * 0.09, 0.24), V(0.05 + i * 0.09, 0.6)]), gm));
  for (let j = 0; j <= 4; j++) grid.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(0.05, 0.24 + j * 0.09), V(0.77, 0.24 + j * 0.09)]), gm));
  const NPTS = 180;
  const traces = COL.map((c, i) => {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NPTS * 3), 3));
    const col = i === 1 ? 0xf2f2f2 : c;                  // B drawn light so it shows on the dark panel
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: col })); line.position.z = 0.002; scene.add(line);
    return geo;
  });
  ctx.label('Phase voltages, 120° apart', V(0.42, 0.66, 0));

  // ---------------------------------------------------------------- connection diagram (glowing lines) under the panel
  const conn = new THREE.Group(); conn.position.set(0.42, 0.02, 0.02); scene.add(conn);
  const glow = c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.4, roughness: 0.4 });
  const bar = (a, b, c, r = 0.006) => P.tube([a, b], r, glow(c), { bend: 0.001 });
  const wye = new THREE.Group(), delta = new THREE.Group(); conn.add(wye, delta);
  const tip = i => { const a = Math.PI / 2 - i * Math.PI * 2 / 3; return V(Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0); };
  [0, 1, 2].forEach(i => { wye.add(bar(V(0, 0, 0), tip(i), COL[i])); });
  const nDot = new THREE.Mesh(new THREE.SphereGeometry(0.014, 16, 12), glow(0xeeeeea)); wye.add(nDot);
  [0, 1, 2].forEach(i => { delta.add(bar(tip(i), tip((i + 1) % 3), COL[i])); });
  [0, 1, 2].forEach(i => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.012, 16, 12), m.brass); d.position.copy(tip(i)); conn.add(d); });
  const lConn = ctx.label('', V(0.42, -0.16, 0.05), { cls: 'hi' });
  const lN = ctx.label('Neutral', V(0.42 + 0.05, 0.0, 0.06));
  const lLines = [0, 1, 2].map(i => ctx.label('L' + (i + 1), tip(i).add(V(0.42 + (i === 0 ? 0 : i === 1 ? 0.04 : -0.04), 0.06, 0.05))));

  let mode = 'wye', ang = 0;
  const apply = () => {
    wye.visible = mode === 'wye'; delta.visible = mode === 'delta'; lN.visible = mode === 'wye';
    lConn.setText(mode === 'wye' ? 'Wye (star): 120 V line to neutral, 120 × 1.732 = 208 V line to line' : 'Delta: line voltage equals phase voltage, 240 V. No neutral.');
  };
  apply();

  return {
    camera: { pos: [0.05, 0.38, 1.6], target: [0.0, 0.3, 0], fov: 40 },
    noFloor: true,
    modes: [{ id: 'wye', label: 'Wye 120/208 V' }, { id: 'delta', label: 'Delta 240 V' }],
    setMode(id) { mode = id; apply(); },
    legend: [[COL[0], 'Phase A'], [0x6a6a6a, 'Phase B'], [COL[2], 'Phase C']],
    update(dt) {
      ang += dt * 1.6;
      rotor.rotation.z = -ang;
      coils.forEach((cm, i) => { cm.emissiveIntensity = Math.max(0, Math.cos(ang - i * Math.PI * 2 / 3)) * 0.9; });
      traces.forEach((geo, i) => {
        const a = geo.attributes.position.array;
        for (let k = 0; k < NPTS; k++) {
          const x = 0.05 + k / (NPTS - 1) * 0.72;
          const ph = ang - (NPTS - 1 - k) / (NPTS - 1) * Math.PI * 4 - i * Math.PI * 2 / 3;
          a[k * 3] = x; a[k * 3 + 1] = 0.42 + Math.cos(ph) * 0.15; a[k * 3 + 2] = 0;
        }
        geo.attributes.position.needsUpdate = true;
      });
    },
    info: {},
  };
}
