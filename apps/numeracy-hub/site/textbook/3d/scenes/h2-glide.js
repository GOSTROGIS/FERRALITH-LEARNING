// Temperature glide, Level 2 H2. Two evaporator tubes, drawn enlarged and cut open, boil refrigerant side by side.
// Top: the azeotrope R-507A at 300 kPa abs boils at one temperature, -21.3 C. Bottom: the zeotrope R-448A at 200 kPa abs
// glides from its bubble point, -31.1 C, to its dew point, -24.7 C. Both temperatures, and the R-448A temperatures along
// the boil, were calculated with CoolProp. The refrigerant enters part vapour after the metering device (an example
// quality of 0.25, which puts R-448A at -29.9 C) and leaves with an example 6 K of superheat. A colour band over each
// tube shows the temperature along it. In the zeotrope the vapour boiled off first carries more of the low boiling
// components, so the liquid left behind (tinted purple) boils at a rising temperature. The cylinder view shows why a
// zeotrope is charged as liquid: the vapour space holds a different mixture from the liquid (drawn as an illustration,
// not to scale), so the charge is drawn through the dip tube to the liquid valve.
export default function (ctx) {
  const { THREE, P, scene, renderer } = ctx;
  renderer.localClippingEnabled = true;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const R = 0.07, LEN = 2.4, XB = 0.72;                   // boiling ends at XB of the length, superheat after
  const cut = [new THREE.Plane(V(0, 0, -1), 0)];
  const ZEO = [[0.25, -29.94], [0.4, -29.09], [0.6, -27.77], [0.8, -26.28], [1.0, -24.72]];
  const interp = (tab, q) => { for (let i = 1; i < tab.length; i++) if (q <= tab[i][0]) { const [a, ta] = tab[i - 1], [b, tb] = tab[i]; return ta + (tb - ta) * (q - a) / (b - a); } return tab[tab.length - 1][1]; };
  const SH = 6;
  const TUBES = {
    azeo: { y: 1.25, name: 'AZEOTROPE  R-507A at 300 kPa abs', T: q => -21.26, Tdew: -21.26 },
    zeo: { y: 0.45, name: 'ZEOTROPE  R-448A at 200 kPa abs', T: q => interp(ZEO, q), Tdew: -24.72 },
  };
  // position along the tube (0 to 1) to temperature
  const qAt = u => 0.25 + 0.75 * Math.min(1, u / XB);
  const tempAt = (k, u) => u <= XB ? TUBES[k].T(qAt(u)) : TUBES[k].Tdew + SH * (u - XB) / (1 - XB);
  const TMIN = -32, TMAX = -14;
  const tcol = T => { const f = Math.min(1, Math.max(0, (T - TMIN) / (TMAX - TMIN))); return new THREE.Color().setHSL(0.62 - 0.55 * f, 0.85, 0.5 - 0.08 * Math.sin(f * Math.PI)); };

  const tubeG = new THREE.Group(), cylG = new THREE.Group(); scene.add(tubeG); scene.add(cylG);
  const copper = new THREE.MeshPhysicalMaterial({ color: 0xc8754a, metalness: 0.85, roughness: 0.28, clearcoat: 0.4, side: THREE.DoubleSide, clippingPlanes: cut });
  const innerM = new THREE.MeshStandardMaterial({ color: 0x8a4a2a, roughness: 0.5, side: THREE.BackSide, clippingPlanes: cut });
  const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  const dummy = new THREE.Object3D();
  const sims = [];

  Object.entries(TUBES).forEach(([k, tb]) => {
    const g = new THREE.Group(); g.position.set(0, tb.y, 0); tubeG.add(g);
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.006, R + 0.006, LEN, 64, 1, true), copper); sh.rotation.z = Math.PI / 2; g.add(sh);
    const inn = new THREE.Mesh(new THREE.CylinderGeometry(R, R, LEN, 64, 1, true), innerM); inn.rotation.z = Math.PI / 2; g.add(inn);
    // liquid: slices whose depth falls to zero where the boiling ends
    const N = 72;
    for (let i = 0; i < N; i++) {
      const u0 = i / N, u = (i + 0.5) / N;
      if (u0 >= XB) break;
      const lf = 0.75 * (1 - qAt(u)) / 0.75;               // liquid fraction falls from 0.75 at the inlet to 0
      const h = Math.max(0.004, 2 * R * 0.55 * lf);
      const c = 2 * Math.sqrt(Math.max(0, R * R - (R - h) * (R - h)));
      const tint = k === 'zeo' ? new THREE.Color(0x3f86e0).lerp(new THREE.Color(0x8a3fe0), Math.min(1, 1.3 * u / XB)) : new THREE.Color(0x3f86e0);
      const sl = new THREE.Mesh(new THREE.BoxGeometry(LEN / N + 0.001, h, c / 2), new THREE.MeshStandardMaterial({ color: tint, transparent: true, opacity: 0.92, emissive: tint, emissiveIntensity: 0.4 }));
      sl.position.set(-LEN / 2 + u * LEN, -R + h / 2, -c / 4); g.add(sl);
    }
    // bubbles in the liquid and vapour streaming above it
    const NBb = 60, NVp = 110;
    const bub = new THREE.InstancedMesh(new THREE.SphereGeometry(0.008, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xdde8ff, emissiveIntensity: 0.4 }), NBb); g.add(bub);
    const vap = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0065, 8, 6), new THREE.MeshStandardMaterial({ color: 0x2fb2ff, emissive: 0x2fb2ff, emissiveIntensity: 0.6 }), NVp); g.add(vap);
    const bp = Array.from({ length: NBb }, (_, i) => ({ u: rnd(i, 1) * XB, ph: rnd(i, 2), z: -rnd(i, 3) * R * 0.6 }));
    const vp = Array.from({ length: NVp }, (_, i) => ({ u: rnd(i, 4), y: rnd(i, 5), z: -rnd(i, 6) * R * 0.8 }));
    sims.push(dt => {
      bp.forEach((p, i) => { p.ph = (p.ph + dt * 0.9) % 1; p.u += dt * 0.08; if (p.u > XB) p.u -= XB;
        const lf = 1 - (qAt(p.u) - 0.25) / 0.75, h = Math.max(0.004, 2 * R * 0.55 * lf);
        dummy.position.set(-LEN / 2 + p.u * LEN, -R + h * p.ph, p.z * Math.min(1, h / R)); dummy.scale.setScalar(0.6 + 0.6 * p.ph); dummy.updateMatrix(); bub.setMatrixAt(i, dummy.matrix); });
      bub.instanceMatrix.needsUpdate = true;
      vp.forEach((p, i) => { p.u += dt * (0.12 + 0.25 * p.u); if (p.u > 1) p.u -= 1;
        const lf = p.u < XB ? 1 - (qAt(p.u) - 0.25) / 0.75 : 0, h = 2 * R * 0.55 * lf;
        const y = -R + h + (2 * R - h) * (0.1 + 0.8 * p.y);
        dummy.position.set(-LEN / 2 + p.u * LEN, Math.min(R * 0.9, y), p.z); dummy.scale.setScalar(1); dummy.updateMatrix(); vap.setMatrixAt(i, dummy.matrix); });
      vap.instanceMatrix.needsUpdate = true;
    });
    // temperature band above the tube
    const NB = 120, bandG = new THREE.PlaneGeometry(LEN, 0.05, NB, 1), cols = [];
    const pos = bandG.attributes.position;
    for (let i = 0; i < pos.count; i++) { const u = (pos.getX(i) + LEN / 2) / LEN; const c = tcol(tempAt(k, u)); cols.push(c.r, c.g, c.b); }
    bandG.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const band = new THREE.Mesh(bandG, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); band.position.set(0, R + 0.09, 0); g.add(band);
    // tick marks at the inlet, the end of boiling and the outlet
    [0, XB, 1].forEach(u => { const t = P.box(0.006, 0.08, 0.006, new THREE.MeshStandardMaterial({ color: 0x1a1512 }), 0.001); t.position.set(-LEN / 2 + u * LEN, R + 0.09, 0.005); g.add(t); });
    tb.g = g;
  });

  // ---------------------------------------------------------------- the charging cylinder
  const CY = 0.0;
  const cylM = new THREE.MeshPhysicalMaterial({ color: 0x2c7a8c, metalness: 0.4, roughness: 0.35, clearcoat: 0.6, side: THREE.DoubleSide, clippingPlanes: cut });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.9, 64, 1, true), cylM); body.position.set(0, CY + 0.55, 0); cylG.add(body);
  [0.1, 1.0].forEach((y, i) => { const cap = new THREE.Mesh(new THREE.SphereGeometry(0.2, 48, 24, 0, Math.PI * 2, i ? 0 : Math.PI / 2, Math.PI / 2), cylM); cap.position.set(0, CY + y, 0); cylG.add(cap); });
  const liqH = 0.55;
  const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, liqH, 48, 1, false, Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: 0x3f86e0, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })); liq.position.set(0, CY + 0.1 + liqH / 2, 0); cylG.add(liq);
  const liqDome = new THREE.Mesh(new THREE.SphereGeometry(0.195, 48, 24, Math.PI / 2, Math.PI, Math.PI / 2, Math.PI / 2), liq.material); liqDome.position.set(0, CY + 0.1, 0); cylG.add(liqDome);
  const dip = P.tube([V(-0.07, CY + 1.22, 0), V(-0.07, CY + 0.16, -0.04)], 0.008, new THREE.MeshStandardMaterial({ color: 0xb9bec4, metalness: 0.7, roughness: 0.3 }), { bend: 0.01 }); cylG.add(dip);
  const valve = (x, col, txt) => {
    const v = new THREE.Group(); v.position.set(x, CY + 1.24, 0); cylG.add(v);
    v.add(P.cyl(0.025, 0.08, new THREE.MeshStandardMaterial({ color: 0xc9a04a, metalness: 0.8, roughness: 0.3 }), 16));
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 10, 32), new THREE.MeshStandardMaterial({ color: col, roughness: 0.4 })); w.rotation.x = Math.PI / 2; w.position.y = 0.06; v.add(w);
    return v;
  };
  valve(-0.07, 0x1f5fd0); valve(0.07, 0xd2181f);
  const hose = P.tube([V(-0.07, CY + 1.3, 0.02), V(-0.07, CY + 1.42, 0.06), V(-0.55, CY + 1.5, 0.1), V(-0.95, CY + 1.2, 0.1)], 0.012, new THREE.MeshStandardMaterial({ color: 0x1f5fd0, roughness: 0.5 }), { bend: 0.1 }); cylG.add(hose);
  // components: orange stands for the lower boiling components, purple for the higher boiling ones
  const NC = 160;
  const comp = new THREE.InstancedMesh(new THREE.SphereGeometry(0.012, 10, 8), new THREE.MeshStandardMaterial({ roughness: 0.4 }), NC); cylG.add(comp);
  const cp = Array.from({ length: NC }, (_, i) => {
    const inLiq = i < 110;
    const light = inLiq ? rnd(i, 7) < 0.5 : rnd(i, 7) < 0.78;
    comp.setColorAt(i, new THREE.Color(light ? 0xf08a1c : 0x7a4fd0));
    return { inLiq, a: -Math.PI * rnd(i, 8), r: Math.sqrt(rnd(i, 9)) * 0.17, y: rnd(i, 10), ph: rnd(i, 11) * 6 };
  });
  comp.instanceColor.needsUpdate = true;
  let tt = 0;
  const cylSim = dt => {
    tt += dt;
    cp.forEach((p, i) => {
      const y0 = p.inLiq ? CY + 0.13 + p.y * (liqH - 0.06) : CY + 0.12 + liqH + 0.04 + p.y * 0.42;
      const j = p.inLiq ? 0.004 : 0.02;
      dummy.position.set(Math.cos(p.a + Math.sin(tt + p.ph) * 0.1) * p.r, y0 + Math.sin(tt * 1.3 + p.ph) * j, Math.sin(p.a) * p.r);
      dummy.scale.setScalar(p.inLiq ? 1 : 0.85); dummy.updateMatrix(); comp.setMatrixAt(i, dummy.matrix);
    });
    comp.instanceMatrix.needsUpdate = true;
  };
  cylG.position.set(0.4, 0, 0);

  // ---------------------------------------------------------------- labels
  const L = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  const f1 = T => (T > 0 ? '+' : '') + T.toFixed(1) + '°C';
  const tl = {};
  Object.entries(TUBES).forEach(([k, tb]) => {
    const y = tb.y + R + 0.2;
    tl[k] = {
      name: L(tb.name, V(-0.75, tb.y + R + 0.38, 0), 'lo'),
      in: L('', V(-LEN / 2 + 0.12, y, 0)),
      end: L('', V(-LEN / 2 + XB * LEN, y, 0)),
      out: L('', V(LEN / 2 - 0.1, y, 0)),
      note: L('', V(0.0, tb.y - R - 0.12, 0)),
    };
  });
  const cyl = {
    vap: L('vapour space: richer in the low boiling components', V(1.15, CY + 1.0, 0)),
    liq: L('liquid: the blend at its proper composition', V(1.1, CY + 0.35, 0)),
    lv: L('blue liquid valve with dip tube: charge from here', V(-0.6, CY + 1.62, 0)),
    vv: L('red vapour valve: wrong mixture for a zeotrope', V(0.85, CY + 1.42, 0)),
    key: L('orange = lower boiling components, purple = higher boiling (illustration, not to scale)', V(0.4, CY - 0.12, 0)),
  };
  const state = L('', V(-0.4, 1.95, 0), 'hi');

  let mode = 'boil';
  const pose = () => {
    const boil = mode === 'boil';
    tubeG.visible = boil; cylG.visible = !boil;
    Object.entries(TUBES).forEach(([k, tb]) => {
      const t = tl[k];
      t.name.setText(boil ? tb.name : '');
      t.in.setText(boil ? 'in ' + f1(tempAt(k, 0)) + (k === 'zeo' ? ' (example quality 0.25)' : '') : '');
      t.end.setText(boil ? (k === 'zeo' ? 'dew point ' : 'boiling ends ') + f1(tb.Tdew) : '');
      t.out.setText(boil ? 'out ' + f1(tb.Tdew + SH) : '');
      t.note.setText(!boil ? '' : k === 'zeo' ? 'glides up 5.2 K as it boils (bubble point -31.1°C). Superheat: measure from the DEW point, 6 K here (example)' : 'one boiling temperature from inlet to the end of the boil. Superheat 6 K here (example)');
    });
    Object.values(cyl).forEach(l => { l.visible = !boil; });
    state.setText(boil ? 'Same job, two kinds of refrigerant: watch the colour band over each tube' : 'Why a zeotrope is charged as liquid');
  };
  const S = {
    camera: { pos: [0, 1.0, 3.6], target: [0, 0.88, 0], fov: 38 },
    floorY: -0.5,
    minDistance: 0.3,
    modes: [{ id: 'boil', label: 'Boiling' }, { id: 'cylinder', label: 'Charging cylinder' }],
    setMode(id) { mode = id; pose(); },
    settle() { for (let i = 0; i < 60; i++) { sims.forEach(f => f(1 / 30)); cylSim(1 / 30); } pose(); },
    update(dt) { if (mode === 'boil') sims.forEach(f => f(dt)); else cylSim(dt); },
    info: {},
  };
  sims.forEach(f => f(0)); cylSim(0); pose();
  return S;
}
