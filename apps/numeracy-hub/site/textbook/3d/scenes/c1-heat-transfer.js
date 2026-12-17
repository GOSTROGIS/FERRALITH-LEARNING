// The three ways heat moves, each one happening. Conduction: a copper bar heated at one end, its atoms shaking hard
// at the hot end and less and less toward the cold end, passing the energy along. Natural convection: water over a hot
// plate rises warm in the middle, cools at the top and sides and sinks. Forced convection: a fan pushes warm room air
// through an evaporator coil and it leaves cool. Radiation: infrared waves cross open space from the sun to a roof with
// nothing touching, and the roof warms.
import * as L from '../lab.js';
import * as M from '../mech.js';

export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const XS = { cond: -0.96, nat: -0.33, forced: 0.3, rad: 0.95 };
  const hot = new THREE.Color(0xd2181f), cold = new THREE.Color(0x16338c), tmp = new THREE.Color();
  const glowMat = (c, k = 0.9) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k, roughness: 0.5 });
  const plate = x => { const p = P.box(0.56, 0.04, 0.44, m.charcoal, 0.008); p.position.set(x, 0.02, 0); scene.add(p); };
  Object.values(XS).forEach(plate);
  const groups = {};
  const station = k => { const g = new THREE.Group(); g.position.x = XS[k]; scene.add(g); groups[k] = g; return g; };
  const streams = [];

  // ================= CONDUCTION
  const cond = station('cond');
  const NX = 10, NY = 4, NZ = 3, SP = 0.036, BY = 0.2;
  const atoms = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0105, 16, 10), new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.2 }), NX * NY * NZ);
  const home = [], phase = [];
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) { home.push(V((i - (NX - 1) / 2) * SP, BY + (j - (NY - 1) / 2) * SP, (k - (NZ - 1) / 2) * SP)); phase.push([Math.random() * 7, Math.random() * 7, Math.random() * 7, i / (NX - 1)]); }
  cond.add(atoms);
  const skin = new THREE.Mesh(new THREE.BoxGeometry(NX * SP, NY * SP, NZ * SP), new THREE.MeshPhysicalMaterial({ color: 0xc9804f, metalness: 0.4, roughness: 0.25, transparent: true, opacity: 0.16, depthWrite: false }));
  skin.position.y = BY; cond.add(skin);
  const hotBlock = P.box(0.05, NY * SP + 0.02, NZ * SP + 0.03, glowMat(0xd2181f, 0.5), 0.004); hotBlock.position.set(-NX * SP / 2 - 0.028, BY, 0); cond.add(hotBlock);
  const flames = [];
  for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.05, 16), glowMat(0xff8a1a, 1.4)); f.position.set(-NX * SP / 2 - 0.04 + i * 0.012, 0.075, (i - 1) * 0.014); cond.add(f); flames.push(f); }
  const burner = P.cyl(0.03, 0.03, m.steel, 24); burner.position.set(-NX * SP / 2 - 0.028, 0.055, 0); cond.add(burner);
  const iceMat = new THREE.MeshPhysicalMaterial({ color: 0xcfe6ff, roughness: 0.08, transmission: 0.6, thickness: 0.02, transparent: true, opacity: 0.85 });
  const ice = P.box(0.05, NY * SP + 0.02, NZ * SP + 0.03, iceMat, 0.006); ice.position.set(NX * SP / 2 + 0.028, BY, 0); cond.add(ice);
  const condArrow = M.arrow(0xd2181f, 0.006); condArrow.rotation.z = -Math.PI / 2; condArrow.position.set(-0.15, BY + 0.11, 0); condArrow.userData.set(0.3); cond.add(condArrow);

  // ================= NATURAL CONVECTION (water over a hot plate)
  const nat = station('nat');
  const TW = 0.4, TH = 0.3, TD = 0.14, TB = 0.09;
  const glass = new THREE.Mesh(new THREE.BoxGeometry(TW, TH, TD), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, transmission: 0.9, thickness: 0.004, transparent: true, opacity: 0.35, depthWrite: false }));
  glass.position.y = TB + TH / 2; nat.add(glass);
  const water = new THREE.Mesh(new THREE.BoxGeometry(TW - 0.008, TH - 0.03, TD - 0.008), new THREE.MeshPhysicalMaterial({ color: 0x9fd0e6, roughness: 0.1, transparent: true, opacity: 0.18, depthWrite: false }));
  water.position.y = TB + (TH - 0.03) / 2 + 0.002; nat.add(water);
  const hp = P.box(0.16, 0.05, 0.16, m.charcoal, 0.006); hp.position.y = 0.065; nat.add(hp);
  const coilTop = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.006, 8, 40), glowMat(0xd2181f, 0.9)); coilTop.rotation.x = Math.PI / 2; coilTop.position.y = 0.088; nat.add(coilTop);
  [-1, 1].forEach(s => [0, 0.03].forEach(dz => {
    const y0 = TB + 0.02, y1 = TB + TH - 0.05, x1 = s * (TW / 2 - 0.03);
    const pts = [[0, y0, dz], [s * 0.01, (y0 + y1) / 2, dz], [s * 0.03, y1, dz], [x1 * 0.6, y1 + 0.005, dz], [x1, y1 - 0.02, dz], [x1, (y0 + y1) / 2, dz], [x1, y0 + 0.01, dz], [x1 * 0.5, y0, dz]];
    const st = L.stream(pts, { fs: [1, 1, 0.85, 0.55, 0.3, 0.12, 0.05, 0.5], n: 18, size: 0.0075, speed: 0.07, closed: true });
    nat.add(st); streams.push([st, 'nat']);
  }));

  // ================= FORCED CONVECTION (fan through an evaporator coil)
  const forced = station('forced');
  const coil = P.finCoil({ w: 0.26, h: 0.22, d: 0.05, rows: 2, passes: 6, fpi: 10 }); coil.rotation.y = Math.PI / 2; coil.position.set(0.04, 0.23, 0); forced.add(coil);
  const fan = P.propFan({ r: 0.09, blades: 4 }); fan.rotation.z = -Math.PI / 2; fan.position.set(-0.16, 0.23, 0); forced.add(fan);
  const guard = P.fanGuard(0.1); guard.rotation.y = Math.PI / 2; guard.position.set(-0.19, 0.23, 0); forced.add(guard);
  const motor = P.fanMotor(0.035, 0.06); motor.rotation.z = Math.PI / 2; motor.position.set(-0.22, 0.23, 0); forced.add(motor);
  const stand = P.box(0.02, 0.2, 0.02, m.charcoal, 0.003); stand.position.set(-0.2, 0.12, 0); forced.add(stand);
  const cs = P.box(0.08, 0.02, 0.24, m.charcoal, 0.003); cs.position.set(0.04, 0.1, 0); forced.add(cs);
  for (let j = 0; j < 4; j++) for (let k = 0; k < 2; k++) {
    const y = 0.16 + j * 0.045, z = (k - 0.5) * 0.09;
    const warm = L.stream([[-0.27, y, z], [-0.17, y, z * 0.6], [0.0, y, z]], { color: 0xf2b28a, n: 6, size: 0.0065, speed: 0.4 });
    const cool = L.stream([[0.08, y, z], [0.27, y, z * 1.2]], { color: 0x7fb1ec, n: 5, size: 0.0065, speed: 0.4 });
    forced.add(warm, cool); streams.push([warm, 'forced'], [cool, 'forced']);
  }

  // ================= RADIATION (sun to roof, nothing touching)
  const rad = station('rad');
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.05, 32, 20), glowMat(0xffbc00, 1.6)); sun.position.set(-0.17, 0.52, -0.05); rad.add(sun);
  const corona = new THREE.Mesh(new THREE.SphereGeometry(0.068, 32, 20), new THREE.MeshBasicMaterial({ color: 0xffd766, transparent: true, opacity: 0.25, depthWrite: false })); corona.position.copy(sun.position); rad.add(corona);
  const walls = P.box(0.22, 0.12, 0.2, m.cabinet, 0.004); walls.position.set(0.08, 0.1, 0); rad.add(walls);
  const roofMat = new THREE.MeshPhysicalMaterial({ color: 0x4a4e54, roughness: 0.6, emissive: 0xd2181f, emissiveIntensity: 0 });
  const roofs = [-1, 1].map(s => { const r = P.box(0.135, 0.012, 0.23, roofMat, 0.002); r.rotation.z = s * 0.62; r.position.set(0.08 - s * 0.055, 0.2, 0); rad.add(r); return r; });
  const waves = [];
  [[-0.02, 0.26, -0.02], [0.04, 0.24, 0.02], [0.1, 0.23, -0.01]].forEach(([tx, ty, tz], i) => {
    const a = sun.position.clone(), b = V(tx + 0.02, ty, tz), d = b.clone().sub(a), len = d.length(), side = V(-d.y, d.x, 0).normalize();
    const pts = []; for (let s = 0; s <= 60; s++) { const u = s / 60; pts.push(a.clone().addScaledVector(d, u).addScaledVector(side, 0.012 * Math.sin(u * len * 90))); }
    const w = L.stream(pts, { color: 0xff6a3d, n: 34, size: 0.0045, speed: 0.22 }); rad.add(w); streams.push([w, 'rad']); waves.push(w);
  });

  // ================= labels, modes, info
  const Lb = (t, p, cls) => ctx.label(t, V(...p), cls ? { cls } : {});
  const names = { cond: 'Conduction', nat: 'Natural convection', forced: 'Forced convection', rad: 'Radiation' };
  Object.entries(names).forEach(([k, t]) => Lb(t, [XS[k], 0.6, 0]));
  const detail = {
    cond: [Lb('Heat flows hot to cold, atom to atom', [XS.cond, BY + 0.15, 0], 'hi'), Lb('Hot end', [XS.cond - 0.2, 0.33, 0.06]), Lb('Cold end', [XS.cond + 0.21, 0.33, 0.06], 'lo')],
    nat: [Lb('Warm water rises', [XS.nat + 0.02, TB + 0.16, 0.08], 'hi'), Lb('Cools and sinks', [XS.nat + 0.17, TB + 0.08, 0.08], 'lo')],
    forced: [Lb('Fan pushes warm air', [XS.forced - 0.2, 0.36, 0.06], 'hi'), Lb('Air leaves the coil cool', [XS.forced + 0.2, 0.36, 0.06], 'lo')],
    rad: [Lb('Infrared waves, no contact', [XS.rad - 0.1, 0.42, 0.04], 'hi'), Lb('Roof warms', [XS.rad + 0.12, 0.27, 0.08])],
  };
  const showDetail = k => Object.entries(detail).forEach(([kk, arr]) => arr.forEach(o => { o.visible = k === 'all' || kk === k; }));
  const views = { all: { pos: V(0, 0.8, 2.95), target: V(0, 0.27, 0) } };
  Object.keys(XS).forEach(k => { views[k] = { pos: V(XS[k] + (k === 'forced' ? 0.42 : 0.12), 0.42, k === 'forced' ? 0.86 : 0.82), target: V(XS[k], 0.25, 0) }; });
  let want = null, moveT = 0, tt = 0;
  const setMode = id => { want = views[id]; moveT = 1; showDetail(id); };
  const dummy = new THREE.Object3D();
  const pose = (t, dt) => {
    for (let n = 0; n < home.length; n++) {
      const [a, b, c, u] = phase[n], amp = 0.0012 + 0.0075 * (1 - u) * (1 - u);
      dummy.position.set(home[n].x + amp * Math.sin(t * 23 + a), home[n].y + amp * Math.sin(t * 19 + b), home[n].z + amp * Math.sin(t * 21 + c));
      dummy.updateMatrix(); atoms.setMatrixAt(n, dummy.matrix); atoms.setColorAt(n, tmp.copy(hot).lerp(cold, u));
    }
    atoms.instanceMatrix.needsUpdate = true; if (atoms.instanceColor) atoms.instanceColor.needsUpdate = true;
    flames.forEach((f, i) => { f.scale.y = 0.85 + 0.25 * Math.sin(t * 17 + i * 2); });
    fan.rotation.x += dt * 18;
    const warmK = 0.5 + 0.5 * Math.sin(t * 0.8); roofMat.emissiveIntensity = 0.08 + 0.22 * warmK;
    corona.scale.setScalar(1 + 0.06 * Math.sin(t * 3));
    streams.forEach(([s]) => s.userData.update(dt, true));
  };
  const S = {
    camera: { pos: [0, 0.8, 2.95], target: [0, 0.27, 0], fov: 34 },
    minDistance: 0.25,
    modes: [{ id: 'all', label: 'All three' }, ...Object.entries(names).map(([id, label]) => ({ id, label }))],
    setMode,
    phase(t) { tt = t; pose(t, 0); },
    update(dt) {
      tt += dt; pose(tt, dt);
      if (moveT > 0 && want) { const k = 1 - Math.pow(0.0015, dt); camera.position.lerp(want.pos, k); controls.target.lerp(want.target, k); moveT -= dt * 0.8; }
    },
    settle() { if (want) { camera.position.copy(want.pos); controls.target.copy(want.target); } },
    info: {
      cond: ['Conduction', 'Heat passes through a material from molecule to molecule. The atoms at the hot end vibrate hardest and pass the motion to their neighbours, so heat moves toward the cold end, as through the copper wall of a coil tube.'],
      nat: ['Natural convection', 'Heat is carried by a moving fluid. Water warmed by the plate becomes lighter and rises, spreads across the top, cools, and sinks at the sides to be warmed again. No pump or fan is needed.'],
      forced: ['Forced convection', 'A fan or pump moves the fluid. Here a fan pushes warm room air across an evaporator coil. The refrigerant inside absorbs the heat and the air leaves cooler.'],
      rad: ['Radiation', 'Heat travels as infrared waves with no contact and no medium needed, as from the sun onto a roof or from a warm wall to a cold display case.'],
    },
  };
  Object.entries(groups).forEach(([k, g]) => ctx.pickable(g, k));
  setMode('all');
  return S;
}
