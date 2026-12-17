// HVAC/R Lab: external gear oil pump. Housing cut open, the drive gear and idler mesh at the middle.
// Oil rides round the outside of each gear in the tooth spaces, from the inlet (bottom) to the outlet (top).
// Geometry follows the 2D lab drawing (360 x 310 units), mapped into metres.
import * as L from '../lab.js';

export default function (ctx) {
  const { THREE, P, scene, renderer } = ctx;
  renderer.localClippingEnabled = true;
  const m = P.mats(), iron = L.castIron();
  const S = 0.0016, OY = 0.42;
  const W = (x, y, z = 0) => new THREE.Vector3((x - 180) * S, OY - (y - 160) * S, z);
  const DEP = 0.07;

  const gearMat = new THREE.MeshPhysicalMaterial({ color: 0xc8ccd2, metalness: 0.95, roughness: 0.25, clearcoat: 0.3 });
  const gear = () => { const g = new THREE.Group(); g.add(L.extrude(L.gearShape(12, 46 * S, 58 * S, 7 * S), DEP, gearMat, { seg: 4 })); const hub = P.cyl(7 * S, DEP + 0.1, m.chrome, 20); hub.rotation.x = Math.PI / 2; hub.position.z = -0.05; g.add(hub); return g; };
  const gl = gear(), gr = gear(); gl.position.copy(W(128, 160)); gr.position.copy(W(232, 160)); scene.add(gl, gr);
  gr.children[0].material = new THREE.MeshPhysicalMaterial({ color: 0xd9a400, metalness: 0.75, roughness: 0.3, clearcoat: 0.3 });

  // housing: a rounded block with a figure 8 cavity, back plate, front cover cut away
  const outer = new THREE.Shape(); { const x0 = (70 - 180) * S, x1 = (290 - 180) * S, y0 = -(250 - 160) * S, y1 = -(70 - 160) * S, r = 0.08; outer.moveTo(x0 + r, y0); outer.lineTo(x1 - r, y0); outer.quadraticCurveTo(x1, y0, x1, y0 + r); outer.lineTo(x1, y1 - r); outer.quadraticCurveTo(x1, y1, x1 - r, y1); outer.lineTo(x0 + r, y1); outer.quadraticCurveTo(x0, y1, x0, y1 - r); outer.lineTo(x0, y0 + r); outer.quadraticCurveTo(x0, y0, x0 + r, y0); }
  const cav = new THREE.Path(); { const R = 60 * S, c = 52 * S; cav.absarc(-c, 0, R, 0.52, Math.PI * 2 - 0.52, false); cav.absarc(c, 0, R, Math.PI + 0.52, Math.PI * 3 - 0.52, false); cav.closePath(); }
  outer.holes.push(cav);
  const hg = new THREE.ExtrudeGeometry(outer, { depth: DEP + 0.01, bevelEnabled: false, curveSegments: 32 }); hg.translate(0, OY, -(DEP + 0.01) / 2);
  scene.add(L.cutaway(hg, iron, 0.0));
  const back = L.extrude((() => { const s = outer.clone(); s.holes = []; return s; })(), 0.02, iron); back.position.set(0, OY, -DEP / 2 - 0.02); scene.add(back);
  const cover = L.extrude((() => { const s = outer.clone(); s.holes = []; return s; })(), 0.012, L.glass(0.12)); cover.position.set(0, OY, DEP / 2 + 0.02); scene.add(cover);
  const wall = P.box(0.6, OY + 0.2, 0.03, iron, 0.01); wall.position.set(0, (OY + 0.2) / 2, -DEP / 2 - 0.045); scene.add(wall);   // compressor end cover the pump bolts to
  ctx.label('Compressor end cover', new THREE.Vector3(-0.26, 0.12, -0.03));

  scene.add(L.pipeRun([W(180, 300, -0.0), W(180, 250, 0)], false, 0.016));
  scene.add(L.pipeRun([W(180, 70, 0), W(180, 10, 0), W(300, 10, 0)], true, 0.016));
  const sFlow = L.stream([W(180, 300, 0), W(180, 230, 0.0)], { n: 10, speed: 0.15 });
  const dFlow = L.stream([W(180, 90, 0), W(180, 10, 0), W(300, 10, 0)], { f0: 1, f1: 1, n: 14, speed: 0.15 });
  scene.add(sFlow, dFlow);

  // oil slugs carried in the tooth spaces
  const N = 12, oil = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0085, 14, 10), new THREE.MeshPhysicalMaterial({ roughness: 0.15, clearcoat: 1, emissive: 0x111111 }), N * 3);
  scene.add(oil);
  const dummy = new THREE.Object3D(), c = new THREE.Color();

  ctx.label('Inlet from crankcase (low)', W(190, 296, 0), { cls: 'lo' });
  ctx.label('Outlet to bearings (high)', W(230, 14, 0), { cls: 'hi' });
  ctx.label('Drive gear', W(96, 120, 0.05));
  ctx.label('Idler gear', W(270, 120, 0.05));

  const phase = t => {
    gl.rotation.z = -t * Math.PI * 2;
    gr.rotation.z = t * Math.PI * 2 - Math.PI / 12;
    let n = 0;
    for (let i = 0; i < N; i++) for (let d = 0; d < 3; d++) {
      const left = i % 2 === 0, u = ((Math.floor(i / 2) / 6) + t) % 1;
      const ang = Math.PI / 2 + u * Math.PI;
      const x = left ? 128 + 53 * Math.cos(ang) : 232 - 53 * Math.cos(ang);
      dummy.position.copy(W(x, 160 + 53 * Math.sin(ang), (d - 1) * 0.022)); dummy.updateMatrix();
      oil.setMatrixAt(n, dummy.matrix); oil.setColorAt(n, L.pcol(u, c)); n++;
    }
    oil.instanceMatrix.needsUpdate = true; oil.instanceColor.needsUpdate = true;
  };
  phase(0.1);
  return {
    camera: { pos: [0.42, 0.68, 0.95], target: [0, 0.42, 0], fov: 38 },
    phase,
    update(dt) { sFlow.userData.update(dt, true); dFlow.userData.update(dt, true); },
    info: {},
  };
}
