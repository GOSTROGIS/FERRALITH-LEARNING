// HVAC/R Lab: scroll compressor. Hermetic can cut open, scroll set at the top with the fixed scroll's
// cover plate shown as glass, so the two wraps and the crescent pockets read from above. Motor below.
// phase(t): t is one orbit. Pockets form at the rim, move inward and shrink, and leave at the centre port.
import * as L from '../lab.js';

export default function (ctx) {
  const { THREE, P, scene, renderer } = ctx;
  renderer.localClippingEnabled = true;
  const m = P.mats();
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const A = 0.008, T0 = 1.6, T1 = 22.4, WT = 0.0062, HW = 0.055, SY = 0.66;
  const ECC = (A * Math.PI - WT) / 2;

  // a wrap: an Archimedes spiral r = A theta, given a thickness
  const wrapShape = rot => {
    const s = new THREE.Shape(), out = [], back = [];
    for (let th = T0; th <= T1; th += 0.06) {
      const r = A * th, nx = Math.cos(th + rot), ny = Math.sin(th + rot);
      out.push([(r + WT / 2) * nx, (r + WT / 2) * ny]); back.push([(r - WT / 2) * nx, (r - WT / 2) * ny]);
    }
    s.moveTo(...out[0]); out.slice(1).forEach(p => s.lineTo(...p)); back.reverse().forEach(p => s.lineTo(...p)); s.closePath();
    return s;
  };
  const set = new THREE.Group(); set.rotation.x = -Math.PI / 2; set.position.y = SY; scene.add(set);
  const fixed = L.extrude(wrapShape(0), HW, m.steel); set.add(fixed);
  const orbit = new THREE.Group(); set.add(orbit);
  const oWrap = L.extrude(wrapShape(Math.PI), HW, new THREE.MeshPhysicalMaterial({ color: 0xd9a400, metalness: 0.7, roughness: 0.3, clearcoat: 0.4 })); orbit.add(oWrap);
  const oPlate = L.extrude(L.disc(A * T1 + 0.02), 0.012, m.steel); oPlate.position.z = -HW / 2 - 0.006; orbit.add(oPlate);
  const rim = L.extrude(L.disc(A * T1 + 0.045, A * T1 + 0.012), HW + 0.01, L.castIron()); set.add(rim);
  const lid = L.extrude(L.disc(A * T1 + 0.045, 0.014), 0.01, L.glass(0.14)); lid.position.z = HW / 2 + 0.006; set.add(lid);
  const port = P.cyl(0.014, 0.02, m.redPaint, 24); port.position.y = SY + HW / 2 + 0.015; scene.add(port);

  // crescent pockets along the channel between the wraps, two families half a turn apart
  const NP = 7, pockets = [];
  for (let k = 0; k < NP * 2; k++) { const g = L.gasMat(0); const mesh = new THREE.Mesh(new THREE.BufferGeometry(), g); mesh.renderOrder = 2; set.add(mesh); pockets.push(mesh); }
  const crescent = (mesh, ph0, side) => {
    const s = new THREE.Shape(), a = [], b = [], W = A * Math.PI - WT - 0.002;
    for (let i = 0; i <= 30; i++) {
      const u = i / 30, ph = ph0 + u * Math.PI * 2, rc = A * (ph + side * Math.PI / 2), w = W * 0.5 * Math.sin(Math.PI * u);
      a.push([(rc + w) * Math.cos(ph), (rc + w) * Math.sin(ph)]); b.push([(rc - w) * Math.cos(ph), (rc - w) * Math.sin(ph)]);
    }
    s.moveTo(...a[0]); a.slice(1).forEach(p => s.lineTo(...p)); b.reverse().forEach(p => s.lineTo(...p)); s.closePath();
    mesh.geometry.dispose();
    const g = new THREE.ExtrudeGeometry(s, { depth: HW * 0.92, bevelEnabled: false, curveSegments: 4 }); g.translate(0, 0, -HW * 0.46);
    mesh.geometry = g;
  };

  // can, motor, pipes
  const canG = new THREE.CylinderGeometry(0.26, 0.26, 0.78, 64, 1, true); canG.translate(0, 0.39, 0); scene.add(L.cutaway(canG, m.compPaint));
  const baseG = new THREE.CylinderGeometry(0.26, 0.26, 0.03, 64); baseG.translate(0, 0.015, 0); scene.add(L.cutaway(baseG, m.compPaint));
  const statorG = new THREE.CylinderGeometry(0.21, 0.21, 0.24, 64, 1, true); statorG.translate(0, 0.32, 0); scene.add(L.cutaway(statorG, m.steel));
  const rotorG = new THREE.CylinderGeometry(0.12, 0.12, 0.22, 48); rotorG.translate(0, 0.32, 0); scene.add(L.cutaway(rotorG, m.charcoal));
  const cut = [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)];
  for (let k = 0; k < 2; k++) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.03, 16, 64), m.copper.clone()); w.material.clippingPlanes = cut; w.rotation.x = Math.PI / 2; w.position.y = 0.19 + k * 0.26; scene.add(w); }
  const shaft = P.cyl(0.022, 0.46, m.chrome, 24); shaft.position.y = 0.4; scene.add(shaft);
  const crankPin = P.cyl(0.016, 0.05, m.brass, 20); scene.add(crankPin);
  scene.add(L.pipeRun([V(-0.62, 0.5, 0), V(-0.26, 0.5, 0)], false, 0.02));
  scene.add(L.pipeRun([V(0, SY + HW / 2 + 0.02, 0), V(0, 0.84, 0), V(0, 0.84, -0.42)], true, 0.018));
  const sFlow = L.stream([V(-0.62, 0.5, 0.0), V(-0.25, 0.5, -0.02), V(-0.21, 0.58, -0.06), V(-0.19, SY, -0.08)], { n: 18, speed: 0.4 });
  const dFlow = L.stream([V(0, SY, 0), V(0, 0.8, 0), V(0, 0.83, -0.03), V(0, 0.84, -0.1), V(0, 0.84, -0.42)], { f0: 1, f1: 1, n: 18, speed: 0.4 });
  scene.add(sFlow, dFlow);

  ctx.label('Suction (low)', V(-0.55, 0.44, 0), { cls: 'lo' });
  ctx.label('Discharge port (high)', V(0.04, 0.92, -0.3), { cls: 'hi' });
  ctx.label('Fixed scroll', V(-0.12, SY + 0.05, 0.16));
  ctx.label('Orbiting scroll', V(0.16, SY - 0.02, 0.1));
  ctx.label('Motor', V(0.2, 0.32, 0.02));

  const phase = t => {
    const w = t * Math.PI * 2;
    orbit.position.set(ECC * Math.cos(-w), ECC * Math.sin(-w), 0);
    crankPin.position.set(ECC * Math.cos(-w), SY - HW / 2 - 0.03, -ECC * Math.sin(-w));
    for (let k = 0; k < NP; k++) {
      [0, 1].forEach(side => {
        const mesh = pockets[k * 2 + side];
        const ph0 = T1 - Math.PI * 2 * (k + 1 + t) + side * Math.PI;
        const u = Math.max(0, Math.min(1, 1 - (ph0 - T0) / (T1 - Math.PI * 2 - T0)));   // 0 at the rim, 1 at the centre
        mesh.visible = ph0 > T0 + 0.2;
        if (mesh.visible) { crescent(mesh, ph0, side ? -1 : 1); mesh.material.userData.set(u); }
      });
    }
  };
  phase(0.2);
  return {
    camera: { pos: [0.7, 1.55, 1.05], target: [0, 0.5, 0], fov: 36 },
    phase,
    update(dt) { sFlow.userData.update(dt, true); dFlow.userData.update(dt, true); },
    info: {},
  };
}
