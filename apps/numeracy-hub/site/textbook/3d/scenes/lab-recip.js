// HVAC/R Lab: reciprocating compressor, cut away down the middle. One cylinder, reed valves in the valve plate.
// phase(t, r): t is crank position (0 = top dead centre), r is the 2D model's pressure and valve state.
import * as L from '../lab.js';

export default function (ctx) {
  const { THREE, P, scene, renderer } = ctx;
  renderer.localClippingEnabled = true;
  const m = P.mats(), iron = L.castIron();
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const CY = 0.2, RC = 0.055, LR = 0.16, PH = 0.07, BORE = 0.068, PLATE = 0.468;

  // crankcase: a drum around the crank, cut open
  const caseG = new THREE.CylinderGeometry(0.15, 0.15, 0.26, 64, 1, false); caseG.rotateX(Math.PI / 2); caseG.translate(0, CY, 0);
  scene.add(L.cutaway(caseG, iron));
  const footG = new THREE.BoxGeometry(0.46, 0.04, 0.3); footG.translate(0, 0.02, 0); scene.add(L.cutaway(footG, iron));
  // cylinder block: square outside, round bore inside
  const blk = new THREE.Shape(); blk.moveTo(-0.11, 0); blk.lineTo(0.11, 0); blk.lineTo(0.11, 1); blk.lineTo(-0.11, 1); blk.closePath();
  const blockG = new THREE.LatheGeometry([V(BORE, 0.3), V(0.1, 0.3), V(0.1, PLATE), V(BORE, PLATE), V(BORE, 0.3)].map(v => new THREE.Vector2(v.x, v.y)), 64);
  scene.add(L.cutaway(blockG, iron));
  for (let k = 0; k < 7; k++) {   // cooling fins
    const finG = new THREE.CylinderGeometry(0.125, 0.125, 0.008, 64); finG.translate(0, 0.33 + k * 0.02, 0);
    scene.add(L.cutaway(finG, iron));
  }
  // valve plate and head with suction (left) and discharge (right) chambers
  const plateG = new THREE.CylinderGeometry(0.12, 0.12, 0.014, 64); plateG.translate(0, PLATE + 0.007, 0); scene.add(L.cutaway(plateG, m.steel));
  const headG = new THREE.CylinderGeometry(0.12, 0.12, 0.09, 64, 1, true); headG.translate(0, PLATE + 0.059, 0); scene.add(L.cutaway(headG, iron));
  const capG = new THREE.CylinderGeometry(0.12, 0.12, 0.014, 64); capG.translate(0, PLATE + 0.111, 0); scene.add(L.cutaway(capG, iron));
  const wallG = new THREE.BoxGeometry(0.012, 0.09, 0.24); wallG.translate(0, PLATE + 0.059, 0); scene.add(L.cutaway(wallG, iron));
  const sucGas = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.112, 0.084, 48, 1, false, Math.PI, Math.PI), L.gasMat(0));
  sucGas.position.y = PLATE + 0.059; scene.add(sucGas);
  const disGas = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.112, 0.084, 48, 1, false, 0, Math.PI), L.gasMat(1));
  disGas.position.y = PLATE + 0.059; scene.add(disGas);

  // reeds: thin spring steel strips over the ports
  const reed = (x, below) => {
    const g = new THREE.Group(); g.position.set(x - 0.04, PLATE + (below ? -0.002 : 0.016), 0);
    const strip = P.box(0.07, 0.003, 0.03, new THREE.MeshStandardMaterial({ color: 0xffbc00, metalness: 0.6, roughness: 0.3 }), 0.001); strip.position.x = 0.035; g.add(strip);
    scene.add(g); return g;
  };
  const sReed = reed(-0.03, true), dReed = reed(0.07, false);

  // gas in the cylinder, piston, rod and crank
  const cylGas = new THREE.Mesh(new THREE.CylinderGeometry(BORE - 0.001, BORE - 0.001, 1, 48), L.gasMat(0)); scene.add(cylGas);
  const piston = P.lathe([[0, 0], [BORE - 0.002, 0], [BORE - 0.002, 0.012], [BORE - 0.006, 0.014], [BORE - 0.006, 0.019], [BORE - 0.002, 0.021], [BORE - 0.002, 0.03], [BORE - 0.006, 0.032], [BORE - 0.006, 0.037], [BORE - 0.002, 0.039], [BORE - 0.002, PH], [0, PH]].map(([x, y]) => [x, y - PH]), m.alu, 64);
  scene.add(piston);
  const pin = P.cyl(0.012, 0.11, m.chrome, 20); pin.rotation.x = Math.PI / 2; scene.add(pin);
  const rod = P.box(0.026, LR, 0.02, m.steel, 0.006); scene.add(rod);
  const crank = new THREE.Group(); crank.position.y = CY; scene.add(crank);
  const shaft = P.cyl(0.022, 0.42, m.steel, 32); shaft.rotation.x = Math.PI / 2; shaft.position.z = -0.08; crank.add(shaft);
  [-0.035, 0.035].forEach(z => {
    const web = L.extrude((() => { const s = new THREE.Shape(); s.absarc(0, 0, 0.075, Math.PI * 0.15, Math.PI * 0.85, true); s.lineTo(0, RC + 0.02); s.closePath(); return s; })(), 0.016, m.steel);
    web.position.z = z; crank.add(web);
  });
  const cpin = P.cyl(0.016, 0.086, m.chrome, 20); cpin.rotation.x = Math.PI / 2; cpin.position.y = RC; crank.add(cpin);

  // pipes and flow
  const sPipe = L.pipeRun([V(-0.42, PLATE + 0.06, -0.06), V(-0.12, PLATE + 0.06, -0.06)], false, 0.02); scene.add(sPipe);
  const dPipe = L.pipeRun([V(0.12, PLATE + 0.06, -0.06), V(0.42, PLATE + 0.06, -0.06)], true, 0.02); scene.add(dPipe);
  const sFlow = L.stream([V(-0.42, PLATE + 0.06, -0.06), V(-0.1, PLATE + 0.06, -0.03), V(-0.05, PLATE + 0.03, 0.03), V(-0.03, PLATE - 0.03, 0.03)], { f0: 0, f1: 0, n: 18, speed: 0.4 });
  const dFlow = L.stream([V(0.05, PLATE - 0.01, 0.03), V(0.06, PLATE + 0.04, 0.03), V(0.12, PLATE + 0.06, -0.03), V(0.42, PLATE + 0.06, -0.06)], { f0: 1, f1: 1, n: 18, speed: 0.4 });
  scene.add(sFlow, dFlow);

  ctx.label('Suction (low)', V(-0.36, PLATE + 0.12, 0), { cls: 'lo' });
  ctx.label('Discharge (high)', V(0.3, PLATE + 0.12, 0), { cls: 'hi' });
  ctx.label('Valve plate and reeds', V(0.15, PLATE, 0.05));
  ctx.label('Piston', V(0.12, 0.38, 0.06));
  ctx.label('Connecting rod', V(-0.2, 0.3, 0.04));
  ctx.label('Crankshaft', V(-0.22, CY - 0.05, 0.1));
  const stage = ctx.label('', V(-0.3, 0.68, 0), { cls: 'hi' });
  const sect = [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)];
  [sucGas, disGas, cylGas].forEach(g => { g.material.clippingPlanes = sect; g.material.side = THREE.DoubleSide; });

  let sOpen = false, dOpen = false;
  const phase = (t, r) => {
    const th = t * Math.PI * 2;
    crank.rotation.z = -th;
    const cpx = RC * Math.sin(th), cpy = CY + RC * Math.cos(th);
    const pinY = cpy + Math.sqrt(LR * LR - cpx * cpx);
    const top = pinY + 0.045;
    piston.position.y = top; pin.position.set(0, pinY, 0);
    rod.position.set(cpx / 2, (cpy + pinY) / 2, 0); rod.rotation.z = Math.atan2(cpx, pinY - cpy);
    const h = Math.max(0.002, PLATE - top);
    cylGas.scale.y = h; cylGas.position.y = top + h / 2;
    if (r) {
      cylGas.material.userData.set(L.frac(r.p));
      sOpen = /Suction reed open/.test(r.valves); dOpen = /Discharge reed open/.test(r.valves);
      stage.setText(r.phase);
    }
    sReed.rotation.z = sOpen ? -0.35 : 0; dReed.rotation.z = dOpen ? 0.35 : 0;
  };
  phase(0.3, { p: 1, valves: 'Suction reed open', phase: 'Suction stroke' });
  return {
    camera: { pos: [0.6, 0.72, 0.98], target: [0, 0.36, 0], fov: 38 },
    phase,
    update(dt) { sFlow.userData.update(dt, sOpen); dFlow.userData.update(dt, dOpen); },
    info: {},
  };
}
