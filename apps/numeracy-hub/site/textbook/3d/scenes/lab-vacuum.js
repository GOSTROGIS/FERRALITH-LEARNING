// HVAC/R Lab: two-vane rotary vacuum pump. Stator cut open, off-centre rotor with two sliding vanes.
// Pocket colour follows the same rule as the 2D lab: open to the intake = low, sealed and shrinking = rising.
// Geometry follows the 2D lab drawing (360 x 310 units), mapped into metres.
import * as L from '../lab.js';

export default function (ctx) {
  const { THREE, P, scene, renderer } = ctx;
  renderer.localClippingEnabled = true;
  const m = P.mats(), iron = L.castIron();
  const S = 0.0017, OY = 0.42, DEP = 0.09;
  const W = (x, y, z = 0) => new THREE.Vector3((x - 180) * S, OY - (y - 160) * S, z);
  const Ox = 180, Oy = 128, Cx = 180, Cy = 160, R = 88;

  // stator ring and body
  const body = new THREE.Shape(); body.absarc(0, 0, 112 * S, 0, Math.PI * 2, false);
  const bore = new THREE.Path(); bore.absarc(0, 0, R * S, 0, Math.PI * 2, true); body.holes.push(bore);
  const bg = new THREE.ExtrudeGeometry(body, { depth: DEP, bevelEnabled: false, curveSegments: 96 }); bg.translate(0, OY, -DEP / 2);
  scene.add(L.cutaway(bg, iron));
  const back = L.extrude(L.disc(112 * S), 0.02, iron); back.position.set(0, OY, -DEP / 2 - 0.0115); scene.add(back);
  const cover = L.extrude(L.disc(112 * S), 0.012, L.glass(0.12)); cover.position.set(0, OY, DEP / 2 + 0.012); scene.add(cover);
  const rotor = new THREE.Group(); rotor.position.copy(W(Ox, Oy)); scene.add(rotor);
  const rotS = L.disc(56 * S, 0.012); const slot = new THREE.Path(); rotS.holes = [];
  rotor.add(L.extrude(rotS, DEP * 0.96, new THREE.MeshPhysicalMaterial({ color: 0xc8ccd2, metalness: 0.95, roughness: 0.25 })));
  const shaft = P.cyl(0.012, 0.3, m.chrome, 20); shaft.rotation.x = Math.PI / 2; shaft.position.z = -0.12; rotor.add(shaft);
  const vaneMat = new THREE.MeshStandardMaterial({ color: 0xffbc00, metalness: 0.4, roughness: 0.35 });
  const v1 = P.box(1, 0.008, DEP * 0.94, vaneMat, 0.002), v2 = P.box(1, 0.008, DEP * 0.94, vaneMat, 0.002); scene.add(v1, v2);
  const gA = L.gasMat(0), gB = L.gasMat(0);
  const pA = new THREE.Mesh(new THREE.BufferGeometry(), gA), pB = new THREE.Mesh(new THREE.BufferGeometry(), gB); scene.add(pA, pB);

  // motor behind, oil case round the exhaust, gauges of the trade
  const drv = L.motor(0.3, 0.12, ['VACUUM PUMP', '115 V  1/2 HP']); drv.rotation.y = Math.PI / 2; drv.position.set(0, OY + 32 * S, -0.3); scene.add(drv);
  const tank = P.box(0.12, 0.2, 0.16, L.glass(0.25), 0.01); tank.position.set(0.3, OY - 0.02, -0.02); scene.add(tank);
  const oilLvl = P.box(0.112, 0.1, 0.15, new THREE.MeshPhysicalMaterial({ color: 0xc89a2a, transparent: true, opacity: 0.6, roughness: 0.1 }), 0.006); oilLvl.position.set(0.3, OY - 0.07, -0.02); scene.add(oilLvl);
  const base = P.box(0.6, 0.04, 0.5, m.charcoal, 0.01); base.position.set(0.05, OY - 0.21, -0.15); scene.add(base);
  scene.add(L.pipeRun([W(10, 150), W(94, 150)], false, 0.016));
  scene.add(L.pipeRun([W(266, 150), W(300, 150)], true, 0.014));
  const flap = P.box(0.006, 0.03, 0.05, vaneMat, 0.001); scene.add(flap);
  const sFlow = L.stream([W(10, 150), W(94, 150)], { n: 10, speed: 0.12 });
  const dFlow = L.stream([W(266, 150), W(300, 150), W(330, 120)], { f0: 1, f1: 1, n: 10, speed: 0.12 });
  scene.add(sFlow, dFlow);

  ctx.label('From the system (deep vacuum)', W(10, 128), { cls: 'lo' });
  ctx.label('Exhaust through oil', W(300, 110), { cls: 'hi' });
  ctx.label('Off-centre rotor', W(150, 128, 0.06));
  ctx.label('Sliding vanes', W(210, 70, 0.06));
  ctx.label('Oil case', W(320, 200, 0.05));
  const stage = ctx.label('Intake and compression', W(30, 290), { cls: 'hi' });

  const reach = a => { const ux = Math.cos(a), uy = Math.sin(a), dx = Cx - Ox, dy = Cy - Oy, k = ux * dx + uy * dy; return k + Math.sqrt(k * k - (dx * dx + dy * dy) + R * R); };
  const shade = a0 => { const lead = ((a0 + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2); return lead > Math.PI ? 0 : 1 - lead / Math.PI; };
  const pocket = (mesh, a0) => {
    const s = new THREE.Shape();
    for (let k = 0; k <= 30; k++) {
      const a = a0 + k * Math.PI / 30, rIn = 56, rOut = reach(a) - 1;
      const p = W(Ox + rOut * Math.cos(a), Oy + rOut * Math.sin(a)); p.y -= OY; k ? s.lineTo(p.x, p.y) : s.moveTo(p.x, p.y);
    }
    for (let k = 30; k >= 0; k--) { const a = a0 + k * Math.PI / 30; const p = W(Ox + 57 * Math.cos(a), Oy + 57 * Math.sin(a)); p.y -= OY; s.lineTo(p.x, p.y); }
    mesh.geometry.dispose();
    const g = new THREE.ExtrudeGeometry(s, { depth: DEP * 0.9, bevelEnabled: false, curveSegments: 4 }); g.translate(0, OY, -DEP * 0.45);
    mesh.geometry = g;
  };
  let ex = false;
  const phase = (t, r) => {
    const b = t * Math.PI * 2 + Math.PI;
    rotor.rotation.z = -b;
    [[v1, b], [v2, b + Math.PI]].forEach(([v, a]) => {
      const d = reach(a), mid = (d + 20) / 2;
      v.scale.x = (d - 20) * S; v.position.copy(W(Ox + mid * Math.cos(a), Oy + mid * Math.sin(a))); v.rotation.z = -a;
    });
    pocket(pA, b); pocket(pB, b + Math.PI);
    const fa = shade(b), fb = shade(b + Math.PI);
    gA.userData.set(fa); gB.userData.set(fb);
    ex = Math.max(fa, fb) > 0.85;
    flap.position.copy(W(ex ? 276 : 270, 150)); flap.rotation.z = ex ? 0.5 : 0;
    if (r) stage.setText(r.phase);
  };
  phase(0.3);
  return {
    camera: { pos: [0.46, 0.74, 1.0], target: [0.02, 0.4, -0.05], fov: 38 },
    phase,
    update(dt) { sFlow.userData.update(dt, true); dFlow.userData.update(dt, ex); },
    info: {},
  };
}
