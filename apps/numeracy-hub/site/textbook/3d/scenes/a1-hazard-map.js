// A mechanical room with the hazards of both lists from the 2D figure placed where they happen. Short term
// hazards (red pins) hurt you today: an open pit (confined space), a ladder to a mezzanine (elevations), an open
// panel with an arc (electrical), a nitrogen cylinder (compressed gas), a brazing torch near insulation
// (flammable material) and refrigerant vapour pooling at the floor (air quality). Long term hazards (blue pins)
// hurt you over years: grinding dust (respiratory disease), a worker lifting bent over (repetitive strain), a
// running compressor (hearing loss) and a shelf of cleaners and acids (chemical exposure).
import { worker } from '../worker.js';

export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const css = hex => new THREE.Color(hex).getStyle();

  // ---------------------------------------------------------------- the room
  const conc = new THREE.MeshStandardMaterial({ color: 0x9a9d9f, roughness: 0.95 });
  const floor = P.box(7, 0.1, 4.6, conc, 0.005); floor.position.set(0, -0.05, 0.3); scene.add(floor);
  const wallM = new THREE.MeshStandardMaterial({ color: 0xd9d4cc, roughness: 0.95 });
  const wB = P.box(7, 3.2, 0.1, wallM, 0.005); wB.position.set(0, 1.6, -2.0); scene.add(wB);
  const wL = P.box(0.1, 3.2, 4.6, wallM, 0.005); wL.position.set(-3.5, 1.6, 0.3); scene.add(wL);
  // the pit: a dark opening in the floor with its hatch open
  const pit = P.box(0.9, 0.012, 0.9, new THREE.MeshBasicMaterial({ color: 0x0b0c0d }), 0.001); pit.position.set(-2.5, 0.003, 0.9); scene.add(pit);
  const rim = new THREE.Mesh(new THREE.RingGeometry(0.64, 0.7, 4, 1, Math.PI / 4), m.galv); rim.rotation.x = -Math.PI / 2; rim.position.set(-2.5, 0.006, 0.9); scene.add(rim);
  const hatch = P.box(0.9, 0.025, 0.9, new THREE.MeshPhysicalMaterial({ color: 0x5a6068, metalness: 0.6, roughness: 0.5 }), 0.004); hatch.geometry.translate(0, 0, -0.45); hatch.position.set(-2.5, 0.02, 0.45); hatch.rotation.x = -1.35; scene.add(hatch);
  [-0.18, 0.18].forEach(dx => { const r = P.cyl(0.015, 0.5, m.steel, 10); r.position.set(-2.5 + dx, 0.0, 0.5); scene.add(r); });
  // mezzanine and its ladder
  const mez = P.box(2.2, 0.12, 1.4, new THREE.MeshPhysicalMaterial({ color: 0x5a6068, metalness: 0.4, roughness: 0.6 }), 0.01); mez.position.set(2.3, 2.2, -1.3); scene.add(mez);
  [[1.25, -0.65], [3.35, -0.65]].forEach(([x, z]) => { const c = P.box(0.08, 2.2, 0.08, m.charcoal, 0.006); c.position.set(x, 1.1, z); scene.add(c); });
  const rail = P.tube([V(1.25, 2.26, -0.62), V(1.25, 3.2, -0.62), V(3.35, 3.2, -0.62), V(3.35, 2.26, -0.62)], 0.02, new THREE.MeshPhysicalMaterial({ color: 0xffbc00, roughness: 0.4 }), { bend: 0.04 }); scene.add(rail);
  const lad = new THREE.Group(); lad.position.set(1.45, 0, -0.35); lad.rotation.x = -0.25; scene.add(lad);
  [-0.2, 0.2].forEach(dx => { const r = P.box(0.04, 2.35, 0.04, new THREE.MeshPhysicalMaterial({ color: 0xffbc00, roughness: 0.4 }), 0.005); r.position.set(dx, 1.17, 0); lad.add(r); });
  for (let i = 1; i < 8; i++) { const r = P.cyl(0.014, 0.4, m.alu, 10); r.rotation.z = Math.PI / 2; r.position.set(0, i * 0.3, 0); lad.add(r); }

  // ---------------------------------------------------------------- electrical panel, door open, arcing
  const panel = P.box(0.6, 0.9, 0.18, new THREE.MeshPhysicalMaterial({ color: 0x8d949b, metalness: 0.3, roughness: 0.5 }), 0.01); panel.position.set(-0.6, 1.4, -1.86); scene.add(panel);
  const inner = P.box(0.5, 0.8, 0.01, new THREE.MeshStandardMaterial({ color: 0x2a2c30 }), 0.002); inner.position.set(-0.6, 1.4, -1.765); scene.add(inner);
  for (let i = 0; i < 6; i++) { const b = P.box(0.18, 0.05, 0.03, new THREE.MeshStandardMaterial({ color: 0x1b1c1f }), 0.004); b.position.set(-0.6 + (i % 2 ? 0.1 : -0.1), 1.62 - Math.floor(i / 2) * 0.12, -1.75); scene.add(b); }
  const pdoor = P.box(0.6, 0.9, 0.02, panel.material, 0.006); pdoor.geometry.translate(0.3, 0, 0); pdoor.position.set(-0.3, 1.4, -1.76); pdoor.rotation.y = -1.9; scene.add(pdoor);
  const arc = new THREE.Group(); scene.add(arc);
  const arcM = new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending });
  const arcL = new THREE.PointLight(0x9fd3ff, 0, 2, 1.5); arcL.position.set(-0.6, 1.3, -1.6); scene.add(arcL);

  // ---------------------------------------------------------------- nitrogen cylinder chained to the wall
  const n2 = new THREE.Group(); n2.position.set(-2.75, 0, -1.75); scene.add(n2);
  const nb = P.cyl(0.11, 1.3, new THREE.MeshPhysicalMaterial({ color: 0x5a6068, metalness: 0.4, roughness: 0.45, clearcoat: 0.5 }), 40); nb.position.y = 0.65; n2.add(nb);
  const nd = new THREE.Mesh(new THREE.SphereGeometry(0.11, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), nb.material); nd.position.y = 1.3; n2.add(nd);
  const nv = P.cyl(0.03, 0.1, m.brass, 16); nv.position.y = 1.44; n2.add(nv);
  const ch = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.006, 6, 40), m.steel); ch.rotation.x = Math.PI / 2; ch.position.y = 0.95; n2.add(ch);

  // ---------------------------------------------------------------- brazing on a copper line near pipe insulation
  const tear = (r, h) => new THREE.LatheGeometry([[0, 0], [r * 0.7, h * 0.05], [r, h * 0.2], [r * 0.85, h * 0.45], [r * 0.45, h * 0.75], [0, h]].map(([x, y]) => new THREE.Vector2(x, y)), 24);
  const pipe = P.tube([V(0.3, 0.9, -1.9), V(0.3, 0.9, -1.2), V(1.0, 0.9, -1.2)], 0.014, m.copper, { bend: 0.08 }); scene.add(pipe);
  const ins = P.tube([V(0.6, 0.9, -1.2), V(1.0, 0.9, -1.2)], 0.045, new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.9 }), { radial: 20 }); scene.add(ins);
  const torch = new THREE.Group(); torch.position.set(0.32, 0.75, -0.95); scene.add(torch);
  const tb = P.cyl(0.015, 0.3, m.brass, 12); tb.rotation.x = 0.9; torch.add(tb);
  const flame = new THREE.Group(); flame.position.set(0.32, 0.86, -1.12); flame.rotation.x = -0.65; scene.add(flame);
  [[0.022, 0.16, 0x3f7fff, 0.6], [0.014, 0.09, 0xbfe0ff, 0.9]].forEach(([r, h, c, o]) => flame.add(new THREE.Mesh(tear(r, h), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false }))));
  const tl = new THREE.PointLight(0x9fc0ff, 1.5, 1.2, 1.5); tl.position.set(0.32, 0.95, -1.15); scene.add(tl);

  // ---------------------------------------------------------------- refrigerant vapour pooling low by the pit
  const fog = [];
  for (let i = 0; i < 60; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.08 + Math.random() * 0.1, 10, 8), new THREE.MeshStandardMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0.16, depthWrite: false })); f.scale.y = 0.35; f.userData = { x: -2.8 + Math.random() * 1.4, z: 0.2 + Math.random() * 1.6, a: Math.random() * 6 }; scene.add(f); fog.push(f); }
  const leakV = P.cyl(0.05, 0.25, new THREE.MeshPhysicalMaterial({ color: 0xd98aa6, roughness: 0.4 }), 24); leakV.position.set(-3.1, 0.13, 1.7); scene.add(leakV);

  // ---------------------------------------------------------------- the long term side
  // grinder dust
  const dust = [];
  for (let i = 0; i < 80; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.008 + Math.random() * 0.01, 6, 4), new THREE.MeshStandardMaterial({ color: 0xc9c2b4, transparent: true, opacity: 0.6, depthWrite: false })); d.userData = { u: Math.random(), a: Math.random() * 6, s: Math.random() }; scene.add(d); dust.push(d); }
  const bench = P.box(1.0, 0.06, 0.6, new THREE.MeshStandardMaterial({ color: 0x9a7a56, roughness: 0.8 }), 0.004); bench.position.set(-1.8, 0.85, -1.6); scene.add(bench);
  [[-0.45, -0.25], [0.45, -0.25], [-0.45, 0.25], [0.45, 0.25]].forEach(([x, z]) => { const l = P.box(0.05, 0.82, 0.05, m.charcoal, 0.004); l.position.set(-1.8 + x, 0.41, -1.6 + z); scene.add(l); });
  const grinder = P.cyl(0.07, 0.2, new THREE.MeshPhysicalMaterial({ color: 0x2c5ea8, roughness: 0.5 }), 24); grinder.rotation.z = Math.PI / 2; grinder.position.set(-1.95, 0.95, -1.55); scene.add(grinder);
  const disc = P.cyl(0.08, 0.008, m.charcoal, 32); disc.rotation.z = Math.PI / 2; disc.position.set(-1.83, 0.95, -1.55); scene.add(disc);
  const DUST0 = V(-1.8, 0.93, -1.5);
  // a running compressor with sound rings
  const comp = P.scrollCompressor({ h: 0.6, r: 0.18 }); comp.position.set(2.4, 0, 0.6); scene.add(comp);
  const rings = [0, 1, 2].map(i => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.008, 6, 64), new THREE.MeshBasicMaterial({ color: 0x16338c, transparent: true, opacity: 0.5 })); r.rotation.x = Math.PI / 2; r.position.set(2.4, 0.4, 0.6); r.userData.i = i; scene.add(r); return r; });
  // a worker lifting a heavy box bent over
  const lifter = worker(P, { hatColor: 0xffbc00, glasses: false }); scene.add(lifter);
  const boxL = P.box(0.45, 0.3, 0.35, new THREE.MeshStandardMaterial({ color: 0xc49a62, roughness: 0.9 }), 0.004); boxL.position.set(0.9, 0.15, 1.15); scene.add(boxL);
  lifter.userData.pose({ hip: V(0.9, 0.95, 0.55), turn: 0, lean: 0.95, hands: { L: V(0.7, 0.32, 1.0), R: V(1.1, 0.32, 1.0) }, feet: { L: V(0.78, 0, 0.5), R: V(1.02, 0, 0.5) } });
  // a shelf of cleaners, acids and fluxes
  const shelf = P.box(0.9, 0.04, 0.35, m.steel, 0.004); shelf.position.set(3.0, 1.0, -1.75); scene.add(shelf);
  [[0x2c5ea8, 0.08, 0.28], [0xffbc00, 0.06, 0.22], [0xd2181f, 0.07, 0.3], [0xf4f1ea, 0.05, 0.18], [0x1d8a3c, 0.07, 0.25]].forEach(([c, r, h], i) => { const b = P.cyl(r, h, new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.4 }), 24); b.position.set(2.65 + i * 0.17, 1.02 + h / 2, -1.75); scene.add(b); });

  // ---------------------------------------------------------------- pins and labels
  const pinGeo = new THREE.SphereGeometry(0.06, 20, 14);
  const pin = (p, col) => { const s = new THREE.Mesh(pinGeo, new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.3, clearcoat: 1, emissive: col, emissiveIntensity: 0.3 })); s.position.copy(p); scene.add(s); const st = P.cyl(0.008, 0.25, m.charcoal, 8); st.position.copy(p).add(V(0, -0.15, 0)); scene.add(st); return s; };
  const Lb = (t, p, cls) => ctx.label(t, p, cls ? { cls } : {});
  const SHORT = [
    ['Confined space: low oxygen, toxic gas, engulfment', V(-2.5, 0.55, 1.1)],
    ['Elevations: falls from roofs, ladders, lifts', V(1.5, 2.6, -0.4)],
    ['Electrical: shock, arc flash, burns', V(-0.6, 2.0, -1.6)],
    ['Compressed gas: cylinder rupture, frostbite', V(-2.75, 1.75, -1.6)],
    ['Flammable material: fire during hot work', V(0.4, 1.25, -1.0)],
    ['Air quality: refrigerant displaces oxygen', V(-2.0, 0.35, 1.8)],
  ].map(([t, p]) => ({ pin: pin(p, 0xd2181f), lab: Lb(t, p.clone().add(V(0.08, 0.04, 0)), 'hi') }));
  const LONG = [
    ['Respiratory disease: dust, fumes, mould, solvents', V(-1.8, 1.35, -1.4)],
    ['Repetitive strain: awkward lifts, vibration, reaching', V(0.9, 1.45, 0.75)],
    ['Hearing loss: compressors, saws, grinders', V(2.4, 1.0, 0.6)],
    ['Chemical exposure: oils, acids, cleaners, fluxes', V(3.0, 1.6, -1.6)],
  ].map(([t, p]) => ({ pin: pin(p, 0x16338c), lab: Lb(t, p.clone().add(V(0.08, 0.04, 0)), 'lo') }));
  const state = Lb('', V(-2.9, 2.6, -1.5), 'hi');

  // ---------------------------------------------------------------- modes and motion
  const VIEWS = { all: [V(1.0, 4.6, 7.4), V(-0.1, 0.8, -0.2)], short: [V(-0.6, 3.6, 5.6), V(-1.2, 0.9, -0.4)], long: [V(1.9, 3.4, 5.4), V(1.0, 0.9, -0.4)] };
  let mode = 'all', want = VIEWS.all, moveT = 0, tt = 0;
  const show = () => {
    SHORT.forEach(o => { o.lab.visible = mode !== 'long'; o.pin.visible = mode !== 'long'; });
    LONG.forEach(o => { o.lab.visible = mode !== 'short'; o.pin.visible = mode !== 'short'; });
    state.setText(mode === 'short' ? 'Short term: hurts you today' : mode === 'long' ? 'Long term: hurts you over years. The damage builds slowly and often cannot be undone.' : 'Red: short term hazards. Blue: long term hazards.');
  };
  const step = dt => {
    arc.children.slice().forEach(c => { arc.remove(c); c.geometry.dispose(); });
    const on = Math.sin(tt * 9) > 0.3;
    if (on) { const a = V(-0.65, 1.45, -1.72), b = V(-0.5, 1.25, -1.7), pts = [a]; for (let i = 1; i < 6; i++) pts.push(a.clone().lerp(b, i / 6).add(V((Math.random() - 0.5) * 0.04, (Math.random() - 0.5) * 0.04, Math.random() * 0.03))); pts.push(b); arc.add(P.tube(pts, 0.005, arcM, { radial: 6 })); }
    arcL.intensity = on ? 3 : 0;
    flame.scale.set(1, 1 + 0.08 * Math.sin(tt * 31), 1);
    fog.forEach(f => { f.position.set(f.userData.x + Math.sin(tt * 0.3 + f.userData.a) * 0.1, 0.05 + Math.sin(tt * 0.5 + f.userData.a) * 0.02, f.userData.z + Math.cos(tt * 0.25 + f.userData.a) * 0.1); });
    dust.forEach(d => { d.userData.u = (d.userData.u + dt * 0.6) % 1; const u = d.userData.u; d.position.copy(DUST0).add(V(0.4 * u + Math.cos(d.userData.a) * 0.3 * u, 0.5 * u * d.userData.s + 0.05, Math.sin(d.userData.a) * 0.3 * u)); d.material.opacity = 0.6 * (1 - u); });
    rings.forEach(r => { const u = (tt * 0.6 + r.userData.i / 3) % 1; r.scale.setScalar(1 + u * 2.2); r.material.opacity = 0.5 * (1 - u); });
    disc.rotation.x = tt * 40;
    if (moveT > 0) { const k = 1 - Math.pow(0.002, dt); camera.position.lerp(want[0], k); controls.target.lerp(want[1], k); moveT -= dt * 0.8; }
  };
  show(); step(0);
  return {
    camera: { pos: VIEWS.all[0].toArray(), target: VIEWS.all[1].toArray(), fov: 34 },
    minDistance: 0.8,
    modes: [{ id: 'all', label: 'Both kinds' }, { id: 'short', label: 'Short term' }, { id: 'long', label: 'Long term' }],
    setMode(id) { mode = id; want = VIEWS[id]; moveT = 1.2; show(); },
    settle() { camera.position.copy(want[0]); controls.target.copy(want[1]); },
    update(dt) { tt += dt; step(dt); },
    info: {},
  };
}
