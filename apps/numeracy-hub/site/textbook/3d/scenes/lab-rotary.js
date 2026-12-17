// HVAC/R Lab: rolling piston rotary compressor. Hermetic can cut open, pump at the bottom, motor above.
// The top bearing plate is left off so the roller, blade and both pockets show from above.
// phase(t, r): t is shaft position, r is the 2D model's pressure and valve state.
import * as L from '../lab.js';

export default function (ctx) {
  const { THREE, P, scene, renderer } = ctx;
  renderer.localClippingEnabled = true;
  const m = P.mats(), iron = L.castIron();
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const R = 0.15, E = 0.03, RR = R - E, H = 0.07, PY = 0.16;

  // pump group: local x,y is the plane of the cylinder, local z is up
  const pump = new THREE.Group(); pump.rotation.x = -Math.PI / 2; pump.position.y = PY; scene.add(pump);
  const ringS = L.disc(R + 0.055, R); const ring = L.extrude(ringS, H, iron); pump.add(ring);
  const lower = L.extrude(L.disc(R + 0.055, 0.03), 0.02, m.steel); lower.position.z = -H / 2 - 0.01; pump.add(lower);
  // blade slot cut into the ring at the back, spring behind it
  const vane = P.box(0.016, 0.06, H * 0.96, new THREE.MeshStandardMaterial({ color: 0xffbc00, metalness: 0.6, roughness: 0.3 }), 0.002); pump.add(vane);
  const spring = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 60 }, (_, i) => V(0.012 * Math.cos(i * 0.9), R + 0.03 + i * 0.0006, 0.012 * Math.sin(i * 0.9)))), 120, 0.0025, 6), m.chrome);
  pump.add(spring);
  const roller = L.extrude(L.disc(RR, RR - 0.03), H * 0.96, m.steel); pump.add(roller);
  const ecc = L.extrude(L.disc(RR - 0.03, 0.024), H * 0.9, m.brass); pump.add(ecc);
  const shaft = P.cyl(0.024, 0.7, m.chrome, 24); shaft.position.y = PY + 0.32; scene.add(shaft);

  // pockets rebuilt every frame: suction (behind the contact line) and compression (ahead of it)
  const gS = L.gasMat(0), gC = L.gasMat(0);
  const sMesh = new THREE.Mesh(new THREE.BufferGeometry(), gS), cMesh = new THREE.Mesh(new THREE.BufferGeometry(), gC);
  pump.add(sMesh, cMesh);
  const reach = (a, cx, cy) => { const ux = Math.cos(a), uy = Math.sin(a), k = ux * cx + uy * cy; return k + Math.sqrt(Math.max(0, k * k - (cx * cx + cy * cy) + RR * RR)); };
  const pocket = (mesh, a0, a1, cx, cy) => {
    const s = new THREE.Shape(), n = 40;
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; const x = R * Math.cos(a), y = R * Math.sin(a); i ? s.lineTo(x, y) : s.moveTo(x, y); }
    for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n, d = reach(a, cx, cy); s.lineTo(d * Math.cos(a), d * Math.sin(a)); }
    mesh.geometry.dispose();
    const g = new THREE.ExtrudeGeometry(s, { depth: H * 0.9, bevelEnabled: false, curveSegments: 4 }); g.translate(0, 0, -H * 0.45);
    mesh.geometry = g;
  };

  // hermetic can, cut open at the front, with the motor above the pump
  const canG = new THREE.CylinderGeometry(0.24, 0.24, 0.66, 64, 1, true); canG.translate(0, 0.38, 0); scene.add(L.cutaway(canG, m.compPaint));
  const domeG = new THREE.SphereGeometry(0.24, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2); domeG.scale(1, 0.4, 1); domeG.translate(0, 0.71, 0); scene.add(L.cutaway(domeG, m.compPaint));
  const baseG = new THREE.CylinderGeometry(0.24, 0.24, 0.03, 64); baseG.translate(0, 0.05, 0); scene.add(L.cutaway(baseG, m.compPaint));
  const statorG = new THREE.CylinderGeometry(0.2, 0.2, 0.2, 64, 1, true); statorG.translate(0, 0.5, 0); scene.add(L.cutaway(statorG, m.steel));
  for (let k = 0; k < 2; k++) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.03, 16, 64), m.copper); w.rotation.x = Math.PI / 2; w.position.y = 0.38 + k * 0.24; w.material = m.copper.clone(); w.material.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)]; scene.add(w); }
  const rotorG = new THREE.CylinderGeometry(0.11, 0.11, 0.19, 48); rotorG.translate(0, 0.5, 0); scene.add(L.cutaway(rotorG, m.charcoal));
  const acc = P.cyl(0.07, 0.36, m.compPaint, 40); acc.position.set(-0.36, 0.36, -0.05); scene.add(acc);
  const accTop = P.cyl(0.04, 0.03, m.compPaint, 24); accTop.position.set(-0.36, 0.555, -0.05); scene.add(accTop);
  scene.add(L.pipeRun([V(-0.36, 0.95, -0.05), V(-0.36, 0.57, -0.05)], false, 0.018));
  scene.add(L.pipeRun([V(-0.36, 0.18, -0.05), V(-0.36, 0.13, -0.05), V(-0.2, PY, -0.05)], false, 0.016));
  scene.add(L.pipeRun([V(0, 0.79, 0), V(0, 0.9, 0), V(0.3, 0.9, 0)], true, 0.016));

  // flow: suction from the accumulator into the suction port, discharge up through the motor and out the top
  const SA = Math.PI / 2 - 0.35, DA = Math.PI / 2 + 0.35;       // port angles either side of the blade
  const toW = (a, r, z = 0) => V(r * Math.cos(a), PY + z, -r * Math.sin(a));
  const sFlow = L.stream([V(-0.36, 0.95, -0.05), V(-0.36, 0.2, -0.05), V(-0.24, PY, -0.05), toW(SA, R + 0.02), toW(SA, R - 0.02)], { n: 30, speed: 0.45 });
  const dFlow = L.stream([toW(DA, R - 0.02), toW(DA, R + 0.03, 0.05), V(0.1, 0.3, -0.12), V(0.08, 0.62, -0.1), V(0, 0.82, 0), V(0, 0.9, 0), V(0.3, 0.9, 0)], { f0: 1, f1: 1, n: 30, speed: 0.45 });
  scene.add(sFlow, dFlow);

  ctx.label('Suction (low)', V(-0.42, 0.9, 0), { cls: 'lo' });
  ctx.label('Discharge (high)', V(0.26, 0.98, 0), { cls: 'hi' });
  ctx.label('Roller', V(0.1, PY + 0.06, 0.08));
  ctx.label('Blade and spring', V(0.05, PY + 0.07, -0.18));
  ctx.label('Accumulator', V(-0.44, 0.45, 0.05));
  ctx.label('Motor', V(0.18, 0.55, 0.02));
  const stage = ctx.label('', V(0.3, 0.2, 0.25), { cls: 'hi' });

  let dOpen = false;
  const phase = (t, r) => {
    const phi = Math.PI / 2 - 0.06 - t * Math.PI * 2 * 0.985;      // contact line, moving clockwise from the blade
    const cx = E * Math.cos(phi), cy = E * Math.sin(phi);
    roller.position.set(cx, cy, 0); ecc.position.set(cx, cy, 0);
    ecc.rotation.z = phi; shaft.rotation.y = -phi;
    const tip = cy + Math.sqrt(RR * RR - cx * cx);                 // where the blade rides on the roller
    vane.position.set(0, tip + 0.03, 0);
    spring.scale.y = 1; spring.position.y = tip - R + 0.0;
    pocket(sMesh, phi, Math.PI / 2 - 0.012, cx, cy);
    pocket(cMesh, Math.PI / 2 + 0.012 - Math.PI * 2, phi, cx, cy);
    if (r) { gC.userData.set(L.frac(r.p)); dOpen = /Discharge valve open/.test(r.valves); stage.setText(r.phase); }
  };
  phase(0.55, { p: 2.2, valves: '', phase: 'Compression and suction together' });
  return {
    camera: { pos: [0.8, 1.55, 1.15], target: [0, 0.3, 0], fov: 36 },
    phase,
    update(dt) { sFlow.userData.update(dt, true); dFlow.userData.update(dt, dOpen); },
    info: {},
  };
}
