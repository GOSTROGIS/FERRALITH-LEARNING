// Condenser types with their fluids moving. Refrigerant at high pressure is red. Warm air leaving is pale orange,
// water is teal. Fan forced air cooled: a condensing unit with coil on three sides and a fan drawing air up through it.
// Static: the wire and tube coil on the back of a domestic refrigerator, warming the air that rises past it.
// Water cooled shell and coil: water in the coil, refrigerant condensing in the shell, which also holds the liquid.
// Evaporative: water sprayed over the coil while a fan pulls air up through it, with a sump and pump.
import * as L from '../lab.js';

export default function (ctx) {
  const { THREE, P, scene, camera, controls, renderer } = ctx;
  renderer.localClippingEnabled = true;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const WATER = 0x1aa3a3, WARM = 0xf2b28a;
  const XS = { fan: -0.93, stat: -0.31, water: 0.31, evap: 0.93 };
  const units = {};
  const unit = k => {
    const g = new THREE.Group(); g.position.set(XS[k], 0, 0); scene.add(g);
    const pl = P.box(0.54, 0.04, 0.5, m.charcoal, 0.008); pl.position.y = 0.02; g.add(pl);
    const u = { g, streams: [], spin: [] }; units[k] = u;
    return { g, u, add: s => { g.add(s); u.streams.push(s); return s; } };
  };
  const serp = (rows, w, y0, dy, z = 0) => { const pts = []; for (let i = 0; i < rows; i++) { const y = y0 + i * dy, a = i % 2 ? w / 2 : -w / 2; pts.push([a, y, z], [-a, y, z]); } return pts; };
  const fanBlades = (r, n = 4) => {
    const f = new THREE.Group();
    for (let i = 0; i < n; i++) { const b = P.box(r, 0.004, r * 0.36, m.charcoal, 0.002); b.position.x = r / 2; b.rotation.x = 0.35; const h = new THREE.Group(); h.rotation.y = i * Math.PI * 2 / n; h.add(b); f.add(h); }
    const hub = P.cyl(r * 0.18, 0.03, m.steel, 24); f.add(hub);
    return f;
  };

  // ================= FAN FORCED (outdoor condensing unit)
  {
    const { g, u, add } = unit('fan');
    const H = 0.36, W = 0.36, base = P.box(W + 0.02, 0.03, W + 0.02, m.charcoal, 0.006); base.position.y = 0.055; g.add(base);
    // coil on the back and both sides: tube passes with fins, so the front stays open to see in
    const side = (rot, off) => {
      const s = new THREE.Group(); s.rotation.y = rot; s.position.set(...off); g.add(s);
      const fins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0015, H - 0.04, 0.03), m.fin, 40), d = new THREE.Object3D();
      for (let i = 0; i < 40; i++) { d.position.set(-W / 2 + 0.01 + i * (W - 0.02) / 39, 0.07 + H / 2, 0); d.updateMatrix(); fins.setMatrixAt(i, d.matrix); }
      s.add(fins);
      s.add(P.tube(serp(6, W - 0.03, 0.1, 0.055), 0.006, m.copper, { bend: 0.02 }));
    };
    side(0, [0, 0, -W / 2]); side(Math.PI / 2, [-W / 2, 0, 0]); side(-Math.PI / 2, [W / 2, 0, 0]);
    const top = P.box(W + 0.02, 0.02, W + 0.02, m.charcoal, 0.006); top.position.y = 0.07 + H + 0.01; g.add(top);
    const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 48, 1, true), m.charcoal); shroud.position.y = 0.07 + H + 0.035; g.add(shroud);
    const fan = fanBlades(0.12); fan.position.y = 0.07 + H + 0.03; g.add(fan); u.spin.push([fan, 14]);
    const grille = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.003, 6, 48), m.steel); grille.rotation.x = Math.PI / 2; grille.position.y = 0.07 + H + 0.05; g.add(grille);
    const comp = P.hermeticCompressor ? P.hermeticCompressor({ h: 0.17, r: 0.055 }) : P.cyl(0.055, 0.17, m.compPaint); comp.position.set(0.05, 0.075, 0.04); g.add(comp);
    // refrigerant: in at the top, out subcooled at the bottom
    add(L.stream(serp(6, W - 0.03, 0.1, 0.055).reverse().map(([x, y]) => V(x, y, -W / 2 + 0.005)), { f0: 1, f1: 1, n: 40, size: 0.007, speed: 0.3 }));
    // air drawn in through the coil, out of the top warm
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(L.stream([V(Math.cos(a) * 0.32, 0.18 + (i % 3) * 0.08, Math.sin(a) * 0.32 - 0.02), V(Math.cos(a) * 0.1, 0.25, Math.sin(a) * 0.1), V(Math.cos(a) * 0.06, 0.5, Math.sin(a) * 0.06), V(Math.cos(a) * 0.1, 0.72, Math.sin(a) * 0.1)], { color: WARM, n: 8, size: 0.007, speed: 0.3 })); }
  }

  // ================= STATIC (wire and tube on the back of a refrigerator)
  {
    const { g, add } = unit('stat');
    const back = P.box(0.42, 0.46, 0.03, m.cabinet, 0.01); back.position.set(0, 0.27, -0.1); g.add(back);
    const pts = serp(8, 0.3, 0.09, 0.045, -0.06);
    g.add(P.tube(pts, 0.005, m.charcoal, { bend: 0.02 }));
    const wire = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.34, 6), m.charcoal, 26), d = new THREE.Object3D();
    for (let i = 0; i < 26; i++) { d.position.set(-0.15 + i * 0.012, 0.25, -0.05); d.updateMatrix(); wire.setMatrixAt(i, d.matrix); }
    for (let i = 0; i < 26; i++) { d.position.set(-0.15 + i * 0.012, 0.25, -0.07); d.updateMatrix(); }
    g.add(wire);
    add(L.stream(pts.slice().reverse().map(p => V(...p)), { f0: 1, f1: 1, n: 50, size: 0.006, speed: 0.25 }));
    for (let i = 0; i < 4; i++) { const x = -0.12 + i * 0.08; add(L.stream([V(x, 0.07, 0.0), V(x + 0.01, 0.3, -0.02), V(x - 0.01, 0.6, 0.0)], { color: WARM, n: 7, size: 0.006, speed: 0.12 })); }
  }

  // ================= WATER COOLED, shell and coil
  {
    const { g, add } = unit('water');
    const shell = L.cutaway(new THREE.CylinderGeometry(0.12, 0.12, 0.36, 64, 1, true), m.steel, 0); shell.position.y = 0.26; g.add(shell);
    [-1, 1].forEach(s => { const c = P.cyl(0.125, 0.02, m.charcoal, 64); c.position.y = 0.26 + s * 0.19; g.add(c); });
    const helix = []; for (let i = 0; i <= 100; i++) { const a = i / 100 * Math.PI * 2 * 4.5; helix.push(V(Math.cos(a) * 0.085, 0.12 + i / 100 * 0.27, Math.sin(a) * 0.085)); }
    const coilMat = new THREE.MeshPhysicalMaterial({ color: 0xc9804f, metalness: 0.7, roughness: 0.28, transparent: true, opacity: 0.55, depthWrite: false });   // see-through so the water shows
    const coil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helix), 400, 0.009, 14, false), coilMat); g.add(coil);
    // condensed liquid held at the bottom of the shell: the shell is also the receiver
    const liq = L.cutaway(new THREE.CylinderGeometry(0.117, 0.117, 0.06, 64), new THREE.MeshPhysicalMaterial({ color: 0xd2181f, roughness: 0.15, transparent: true, opacity: 0.55, clearcoat: 1 }), 0); liq.position.y = 0.1; g.add(liq);
    add(L.stream(helix, { color: WATER, n: 70, size: 0.0075, speed: 0.35 }));
    // hot gas in at the top, liquid out at the bottom
    const inl = P.cyl(0.014, 0.08, m.copper, 16); inl.rotation.z = Math.PI / 2; inl.position.set(0.16, 0.4, 0); g.add(inl);
    const out = P.cyl(0.011, 0.08, m.copper, 16); out.rotation.z = Math.PI / 2; out.position.set(-0.16, 0.1, 0); g.add(out);
    add(L.stream([V(0.2, 0.4, 0), V(0.06, 0.38, -0.02), V(0, 0.3, -0.04), V(-0.04, 0.2, -0.03), V(-0.05, 0.11, 0), V(-0.2, 0.1, 0)], { f0: 1, f1: 1, n: 26, size: 0.008, speed: 0.15 }));
    [-1, 1].forEach(s => { const lg = P.box(0.03, 0.08, 0.03, m.charcoal, 0.004); lg.position.set(s * 0.08, 0.07, 0); g.add(lg); });
  }

  // ================= EVAPORATIVE: spray, fan, sump and pump
  {
    const { g, u, add } = unit('evap');
    const casing = L.cutaway(new THREE.BoxGeometry(0.4, 0.46, 0.34), new THREE.MeshPhysicalMaterial({ color: 0x9aa3ab, metalness: 0.5, roughness: 0.4 }), 0); casing.position.y = 0.3; g.add(casing);
    const sump = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.05, 0.33), new THREE.MeshPhysicalMaterial({ color: WATER, roughness: 0.1, transparent: true, opacity: 0.6, clearcoat: 1 })); sump.position.y = 0.1; g.add(sump);
    const pts = serp(5, 0.3, 0.17, 0.035, -0.03);
    g.add(P.tube(pts, 0.008, m.galv, { bend: 0.016 }));
    add(L.stream(pts.slice().reverse().map(p => V(...p)), { f0: 1, f1: 1, n: 40, size: 0.006, speed: 0.25 }));
    // spray header with nozzles and the falling water
    const header = P.cyl(0.008, 0.34, m.steel, 12); header.rotation.z = Math.PI / 2; header.position.set(0, 0.38, -0.03); g.add(header);
    for (let i = 0; i < 5; i++) { const x = -0.14 + i * 0.07; const nz = P.cyl(0.006, 0.014, m.brass, 10); nz.position.set(x, 0.37, -0.03); g.add(nz); add(L.stream([V(x, 0.36, -0.03), V(x + 0.01, 0.24, -0.02), V(x, 0.12, -0.03)], { color: WATER, n: 9, size: 0.005, speed: 0.4 })); }
    // pump from the sump up to the header
    const pump = P.cyl(0.03, 0.05, m.bluePaint, 20); pump.rotation.z = Math.PI / 2; pump.position.set(0.26, 0.08, 0.06); g.add(pump);
    g.add(P.tube([[0.24, 0.08, 0.06], [0.24, 0.08, 0.12], [0.24, 0.38, 0.12], [0.17, 0.38, 0.12], [0.17, 0.38, -0.03]], 0.007, m.galv, { bend: 0.03 }));
    add(L.stream([V(0.24, 0.08, 0.12), V(0.24, 0.38, 0.12), V(0.17, 0.38, 0.12)], { color: WATER, n: 10, size: 0.005, speed: 0.3 }));
    const fan = fanBlades(0.1); fan.position.y = 0.55; g.add(fan); u.spin.push([fan, 12]);
    const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.04, 48, 1, true), m.charcoal); shroud.position.y = 0.55; g.add(shroud);
    for (let i = 0; i < 4; i++) { const x = -0.12 + i * 0.08; add(L.stream([V(x, 0.2, 0.16), V(x, 0.2, 0.05), V(x * 0.6, 0.45, 0), V(x * 0.3, 0.72, 0)], { color: WARM, n: 7, size: 0.006, speed: 0.25 })); }
  }

  // ================= labels, modes, info
  const Lb = (t, p, cls) => ctx.label(t, V(...p), cls ? { cls } : {});
  const names = { fan: 'Air cooled, fan forced', stat: 'Air cooled, static', water: 'Water cooled, shell and coil', evap: 'Evaporative' };
  Object.entries(names).forEach(([k, t]) => Lb(t, [XS[k], 0.82, 0]));
  const detail = {
    fan: [Lb('Hot gas in at the top', [XS.fan - 0.1, 0.42, -0.18], 'hi'), Lb('Subcooled liquid out', [XS.fan + 0.1, 0.1, -0.2]), Lb('Fan pulls air through the coil', [XS.fan, 0.62, 0.1])],
    stat: [Lb('Air rises past the coil by itself', [XS.stat + 0.05, 0.6, 0.02]), Lb('Wire and tube', [XS.stat - 0.12, 0.2, 0.0], 'hi')],
    water: [Lb('Water in the coil', [XS.water + 0.13, 0.3, 0.1]), Lb('Refrigerant condenses on the coil', [XS.water - 0.14, 0.34, 0.04], 'hi'), Lb('Liquid held below: the shell is the receiver', [XS.water, 0.06, 0.15])],
    evap: [Lb('Spray header', [XS.evap - 0.1, 0.42, 0.12]), Lb('Sump and pump', [XS.evap + 0.18, 0.04, 0.16]), Lb('Fan', [XS.evap + 0.12, 0.6, 0.0]), Lb('Coil', [XS.evap - 0.18, 0.2, 0.1], 'hi')],
  };
  const showDetail = k => Object.entries(detail).forEach(([kk, arr]) => arr.forEach(o => { o.visible = kk === k; }));
  const views = { all: { pos: V(0.2, 1.25, 2.6), target: V(0, 0.3, 0) } };
  Object.keys(XS).forEach(k => { views[k] = { pos: V(XS[k] + 0.25, 0.62, 0.95), target: V(XS[k], 0.32, 0) }; });
  let want = null, moveT = 0;
  const setMode = id => { want = views[id]; moveT = 1; showDetail(id); };
  const S = {
    camera: { pos: [0.2, 1.25, 2.6], target: [0, 0.3, 0], fov: 34 },
    modes: [{ id: 'all', label: 'All four' }, { id: 'fan', label: 'Fan forced' }, { id: 'stat', label: 'Static' }, { id: 'water', label: 'Water cooled' }, { id: 'evap', label: 'Evaporative' }],
    setMode,
    update(dt) {
      Object.values(units).forEach(u => { u.streams.forEach(s => s.userData.update(dt, true)); u.spin.forEach(([o, w]) => { o.rotation.y += dt * w; }); });
      if (moveT > 0 && want) { const k = 1 - Math.pow(0.0015, dt); camera.position.lerp(want.pos, k); controls.target.lerp(want.target, k); moveT -= dt * 0.8; }
    },
    settle() { if (want) { camera.position.copy(want.pos); controls.target.copy(want.target); } },
    info: {
      fan: ['Fan forced air cooled condenser', 'Fans push air through a finned coil. This is the standard outdoor condensing unit. Hot gas enters at the top, gives up its superheat, condenses through most of the coil, and leaves subcooled at the bottom. Its head pressure follows the outdoor temperature.'],
      stat: ['Static air cooled condenser', 'No fan: air warmed by the coil rises past it by natural convection, like the wire and tube coil on the back of an older domestic refrigerator. Keep it clear of dust and leave space behind the cabinet.'],
      water: ['Water cooled shell and coil condenser', 'Water flows in the coil and the refrigerant condenses on the outside of it, inside the shell. The liquid collects at the bottom, so the shell also acts as a receiver. Water comes from a cooling tower loop, or once through to drain where that is still allowed.'],
      evap: ['Evaporative condenser', 'Water is sprayed over the coil while a fan pulls air up through it. Evaporation carries the heat away, so condensing temperatures are lower than with an air cooled condenser. A pump returns water from the sump to the spray header. Water treatment is needed.'],
    },
  };
  Object.entries(units).forEach(([k, u]) => ctx.pickable(u.g, k));
  setMode('all');
  return S;
}
