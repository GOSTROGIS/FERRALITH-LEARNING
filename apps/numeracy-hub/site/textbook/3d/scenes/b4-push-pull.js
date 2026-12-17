// Push pull liquid recovery. The recovery unit pulls vapour off the top of the recovery cylinder, which keeps the cylinder
// at a lower pressure, and pushes it as hot vapour onto the system's liquid. That higher pressure on top pushes the
// system's liquid out through the liquid hose and into the cylinder's liquid valve. The system and the cylinder are cut
// open so the levels can be seen. When the system runs out of liquid the sight glass shows vapour: stop, and finish the
// job in vapour mode. The cylinder is not filled past 80 percent.
import * as L from '../lab.js';

export default function (ctx) {
  const { THREE, P, scene, renderer } = ctx;
  renderer.localClippingEnabled = true;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const base = P.box(1.5, 0.04, 0.5, m.charcoal, 0.008); base.position.y = 0.02; scene.add(base);
  const liqMat = () => new THREE.MeshPhysicalMaterial({ color: 0xd2181f, roughness: 0.1, transparent: true, opacity: 0.6, clearcoat: 1, depthWrite: false });

  // ---------- the system: a horizontal receiver on legs, cut open
  const SX = -0.5, SY = 0.2, SR = 0.085, SL = 0.34;
  const shell = L.cutaway(new THREE.CylinderGeometry(SR, SR, SL, 64, 1, true), m.steel, 0); shell.rotation.z = Math.PI / 2; shell.position.set(SX, SY, 0); scene.add(shell);
  [-1, 1].forEach(s => { const cap = L.cutaway(new THREE.SphereGeometry(SR, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), m.steel, 0); cap.rotation.z = -s * Math.PI / 2; cap.position.set(SX + s * SL / 2, SY, 0); scene.add(cap); const leg = P.box(0.03, SY - 0.04, 0.12, m.charcoal, 0.004); leg.position.set(SX + s * 0.11, (SY + 0.04) / 2, 0); scene.add(leg); });
  const sysLiq = new THREE.Mesh(new THREE.BoxGeometry(SL + 0.08, 1, 0.001), liqMat()); scene.add(sysLiq);   // a slice on the cut face shows the level
  const sysVap = new THREE.Mesh(new THREE.BoxGeometry(SL + 0.08, 1, 0.001), new THREE.MeshPhysicalMaterial({ color: 0xff9a7a, transparent: true, opacity: 0.25, depthWrite: false })); scene.add(sysVap);
  const sLiqPort = V(SX + 0.1, SY - SR - 0.03, 0.03), sVapPort = V(SX - 0.1, SY + SR + 0.03, 0.03);
  [sLiqPort, sVapPort].forEach(p => { const v = P.box(0.03, 0.03, 0.03, m.brass, 0.003); v.position.copy(p); scene.add(v); });
  const name = (t, p, cls) => ctx.label(t, p, cls ? { cls } : {});
  name('SYSTEM', V(SX, SY + SR + 0.08, 0));

  // ---------- recovery cylinder, two valves on top, dip tube to the bottom from the liquid valve
  const CX = 0.5, CR = 0.1, CH = 0.36, CB = 0.06;
  const greyBody = new THREE.MeshPhysicalMaterial({ color: 0x8f959b, metalness: 0.3, roughness: 0.45, clearcoat: 0.5 });   // recovery cylinders: grey body, yellow top
  const cyl = L.cutaway(new THREE.CylinderGeometry(CR, CR, CH, 64, 1, true), greyBody, 0); cyl.position.set(CX, CB + CH / 2, 0); scene.add(cyl);
  const top = L.cutaway(new THREE.SphereGeometry(CR, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), m.yellowPaint, 0); top.position.set(CX, CB + CH, 0); scene.add(top);
  const bot = L.cutaway(new THREE.CylinderGeometry(CR, CR * 0.9, 0.02, 64, 1, true), greyBody, 0); bot.position.set(CX, CB - 0.01, 0); scene.add(bot);
  const collar = P.cyl(0.05, 0.05, m.charcoal, 32); collar.position.set(CX, CB + CH + 0.11, -0.03); scene.add(collar);
  const cLiqV = V(CX - 0.025, CB + CH + 0.09, 0.02), cVapV = V(CX + 0.025, CB + CH + 0.09, 0.02);
  [[cLiqV, m.redPaint], [cVapV, m.bluePaint]].forEach(([p, mat]) => { const v = P.cyl(0.012, 0.03, m.brass, 16); v.position.copy(p); scene.add(v); const h = P.cyl(0.016, 0.008, mat, 20); h.position.copy(p).add(V(0, 0.022, 0)); scene.add(h); });
  const dip = P.cyl(0.004, CH - 0.02, m.copper, 12); dip.position.set(CX - 0.025, CB + CH / 2 + 0.01, -0.01); scene.add(dip);
  const cylLiq = new THREE.Mesh(new THREE.CylinderGeometry(CR - 0.004, CR - 0.004, 1, 48), liqMat()); scene.add(cylLiq);
  const mark = new THREE.Mesh(new THREE.TorusGeometry(CR + 0.002, 0.0025, 8, 64), new THREE.MeshStandardMaterial({ color: 0x1a1512 })); mark.rotation.x = Math.PI / 2; mark.position.set(CX, CB + 0.8 * CH, 0); scene.add(mark);
  name('RECOVERY CYLINDER', V(CX, CB + CH + 0.19, 0)); name('80 percent', V(CX + CR + 0.05, CB + 0.8 * CH, 0.03), 'hi');
  name('liquid valve', V(CX - 0.09, CB + CH + 0.14, 0.04), 'hi'); name('vapour valve', V(CX + 0.09, CB + CH + 0.14, 0.04), 'lo');

  // ---------- recovery unit
  const UX = 0.0, UY = 0.04;
  const unit = P.box(0.26, 0.17, 0.2, new THREE.MeshPhysicalMaterial({ color: 0xd9d6cf, metalness: 0.2, roughness: 0.45, clearcoat: 0.5 }), 0.014); unit.position.set(UX, UY + 0.085, -0.1); scene.add(unit);
  const grille = P.fanGuard(0.055); grille.position.set(UX - 0.05, UY + 0.09, 0.002); scene.add(grille);
  const fan = P.propFan({ r: 0.048, blades: 4 }); fan.rotation.x = Math.PI / 2; fan.position.set(UX - 0.05, UY + 0.09, -0.004); scene.add(fan);
  const uIn = V(UX + 0.07, UY + 0.13, 0.005), uOut = V(UX + 0.07, UY + 0.06, 0.005);
  [uIn, uOut].forEach(p => { const f = P.cyl(0.008, 0.02, m.brass, 12); f.rotation.x = Math.PI / 2; f.position.copy(p); scene.add(f); });
  name('recovery unit', V(UX, UY + 0.21, -0.05));

  // ---------- hoses and the sight glass in the liquid hose
  const hoseMat = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.45, clearcoat: 0.4 });
  const hose = (pts, c) => { const cu = new THREE.CatmullRomCurve3(pts); scene.add(new THREE.Mesh(new THREE.TubeGeometry(cu, 100, 0.0075, 12, false), hoseMat(c))); return pts; };
  const SG = V(0.0, 0.05, 0.16);
  const liqPts = hose([sLiqPort, V(sLiqPort.x, 0.06, 0.08), V(-0.2, 0.05, 0.16), SG, V(0.25, 0.06, 0.16), V(CX - 0.12, 0.35, 0.12), V(cLiqV.x - 0.04, cLiqV.y + 0.08, 0.05), cLiqV.clone().add(V(0, 0.03, 0))], 0xb3171d);
  const vapPullPts = hose([cVapV.clone().add(V(0, 0.03, 0)), V(cVapV.x + 0.02, cVapV.y + 0.06, 0.03), V(CX - 0.17, 0.3, 0.08), V(uIn.x + 0.08, uIn.y + 0.02, 0.05), uIn], 0x16338c);
  const vapPushPts = hose([uOut, V(uOut.x - 0.03, uOut.y - 0.02, 0.06), V(-0.2, 0.06, 0.06), V(-0.36, 0.2, 0.06), V(sVapPort.x + 0.05, sVapPort.y + 0.09, 0.05), sVapPort.clone().add(V(0, 0.02, 0))], 0xf0b400);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.04, 24), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, transmission: 0.9, transparent: true, opacity: 0.35 })); glass.rotation.z = Math.PI / 2; glass.position.copy(SG); scene.add(glass);
  const sgFill = new THREE.Mesh(new THREE.CylinderGeometry(0.0135, 0.0135, 0.036, 20), liqMat()); sgFill.rotation.z = Math.PI / 2; sgFill.position.copy(SG); scene.add(sgFill);
  const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.003, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), 10); scene.add(bubbles);
  name('sight glass', SG.clone().add(V(0, 0.04, 0.02)));
  const liqFlow = L.stream(liqPts, { f0: 1, f1: 1, n: 50, size: 0.0055, speed: 0.18 }); scene.add(liqFlow);
  const pull = L.stream(vapPullPts, { f0: 0.05, f1: 0.05, n: 24, size: 0.005, speed: 0.22 }); scene.add(pull);
  const push = L.stream(vapPushPts, { color: 0xff8a5a, n: 32, size: 0.005, speed: 0.24 }); scene.add(push);
  name('liquid pushed to the cylinder', V(-0.28, 0.1, 0.2), 'hi'); name('vapour pulled', V(0.28, 0.33, 0.1), 'lo'); name('vapour pushed', V(-0.3, 0.24, 0.08));
  const state = name('', V(0, 0.5, 0), 'hi');

  let tt = 0;
  const pose = (t, dt) => {
    // 12 s: the system empties over 8 s, the sight glass shows vapour, hold, start again
    const c = t % 12, k = Math.min(1, c / 8), done = c > 8;
    const sysLevel = SR * 1.6 * (1 - k) + 0.004, sysBottom = SY - SR + 0.004;
    sysLiq.scale.y = sysLevel; sysLiq.position.set(SX, sysBottom + sysLevel / 2, 0.0005);
    sysVap.scale.y = 2 * SR - sysLevel - 0.008; sysVap.position.set(SX, sysBottom + sysLevel + (2 * SR - sysLevel - 0.008) / 2, 0.0005);
    const cylLevel = 0.04 + 0.62 * CH * k; cylLiq.scale.y = cylLevel; cylLiq.position.set(CX, CB + cylLevel / 2, 0);
    sgFill.visible = !done; sgFill.scale.y = 1;
    for (let i = 0; i < 10; i++) { const d = new THREE.Object3D(); d.position.copy(SG).add(V(((i / 10 + t * 0.8) % 1) * 0.036 - 0.018, 0.004 * Math.sin(i * 2), 0.004 * Math.cos(i * 3))); d.scale.setScalar(done ? 1 : 0.0001); d.updateMatrix(); bubbles.setMatrixAt(i, d.matrix); }
    bubbles.instanceMatrix.needsUpdate = true;
    liqFlow.userData.update(dt, !done); pull.userData.update(dt, true); push.userData.update(dt, true);
    fan.rotation.y += dt * 20;
    state.setText(done ? 'Sight glass shows vapour: stop, then finish in vapour mode' : 'Push pull: liquid moving to the cylinder');
  };
  return {
    camera: { pos: [0.0, 0.6, 1.5], target: [0, 0.24, 0], fov: 36 },
    minDistance: 0.3,
    phase(t) { tt = t; pose(t, 0); },
    update(dt) { tt += dt; pose(tt, dt); },
    info: {},
  };
}
