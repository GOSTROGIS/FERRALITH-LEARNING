// Working at elevation, at full scale in metres. A one storey building with a 3 m roof carries a rooftop unit. A
// ladder set at 4 to 1 is tied off at the top and runs 1 m past the edge, and a worker climbs it with three points of
// contact, moving one hand or foot at a time. On the roof a second worker in a full body harness works at the unit on
// a restraint lanyard to a roof anchor, so they cannot reach the edge, with a warning line set back from the edge, a
// guarded skylight and a wrench on a tool lanyard. Below, the area under the work is barricaded. An overhead power
// line runs past one corner. The two views label the hazards and the precautions that answer them.
import { worker } from '../worker.js';

export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const css = hex => new THREE.Color(hex).getStyle();
  const ease = x => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));

  // ---------------------------------------------------------------- ground and building
  const grass = P.box(24, 0.1, 18, new THREE.MeshStandardMaterial({ color: 0x8fa36a, roughness: 1 }), 0.02); grass.position.set(0, -0.05, 2); scene.add(grass);
  const walk = P.box(12, 0.02, 3, new THREE.MeshStandardMaterial({ color: 0xb6b1a7, roughness: 0.95 }), 0.01); walk.position.set(0, 0.01, 4.1); scene.add(walk);
  const BW = 9, BD = 6, H = 3;
  const wallM = new THREE.MeshPhysicalMaterial({ color: 0xc9b8a0, roughness: 0.9 });
  const bld = P.box(BW, H, BD, wallM, 0.02); bld.position.set(0, H / 2, -BD / 2 + 2.5); scene.add(bld);
  const roofM = new THREE.MeshStandardMaterial({ color: 0x55585e, roughness: 0.85 });
  const roof = P.box(BW + 0.1, 0.06, BD + 0.1, roofM, 0.01); roof.position.set(0, H + 0.03, -BD / 2 + 2.5); scene.add(roof);
  const cap = P.box(BW + 0.16, 0.08, 0.1, new THREE.MeshPhysicalMaterial({ color: 0x8a9096, metalness: 0.6, roughness: 0.4 }), 0.01); cap.position.set(0, H + 0.06, 2.55); scene.add(cap);
  const door = P.box(1.0, 2.1, 0.04, new THREE.MeshPhysicalMaterial({ color: 0x3d5a80, roughness: 0.5 }), 0.01); door.position.set(-2.4, 1.05, 2.52); scene.add(door);
  for (const x of [-0.8, 3.4]) { const win = P.box(1.4, 1.0, 0.04, new THREE.MeshPhysicalMaterial({ color: 0x9fc3df, roughness: 0.05, metalness: 0.3 }), 0.01); win.position.set(x, 1.5, 2.52); scene.add(win); }
  const roofY = H + 0.06;
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(0.6, 40), new THREE.MeshPhysicalMaterial({ color: 0x6f8faa, roughness: 0.03, transparent: true, opacity: 0.7, clearcoat: 1 })); puddle.rotation.x = -Math.PI / 2; puddle.scale.set(1.4, 0.8, 1); puddle.position.set(-2.6, roofY + 0.002, 0.2); scene.add(puddle);

  // ---------------------------------------------------------------- rooftop unit
  const RTU = new THREE.Group(); RTU.position.set(-0.6, roofY, -0.9); scene.add(RTU);
  const curb = P.box(2.3, 0.3, 1.5, new THREE.MeshPhysicalMaterial({ color: 0x8a9096, metalness: 0.5, roughness: 0.5 }), 0.01); curb.position.y = 0.15; RTU.add(curb);
  const box = P.box(2.4, 1.05, 1.5, new THREE.MeshPhysicalMaterial({ color: 0xd9d6cf, roughness: 0.5, clearcoat: 0.5 }), 0.02); box.position.y = 0.82; RTU.add(box);
  for (let i = 0; i < 2; i++) { const fg = P.fanGuard(0.32); fg.rotation.x = -Math.PI / 2; fg.position.set(-0.55 + i * 1.1, 1.36, 0); RTU.add(fg); const fan = P.propFan({ r: 0.3, blades: 3 }); fan.rotation.x = -Math.PI / 2; fan.position.set(-0.55 + i * 1.1, 1.3, 0); RTU.add(fan); RTU.userData['fan' + i] = fan; }
  const panel = P.box(0.6, 0.7, 0.02, new THREE.MeshPhysicalMaterial({ color: 0xc8c4bc, roughness: 0.5 }), 0.005); panel.position.set(0.7, 0.85, 0.77); RTU.add(panel);
  const np = P.nameplate(['ROOFTOP UNIT', 'gas heat / electric cooling'], 0.3, 0.1); np.position.set(-0.6, 0.95, 0.756); RTU.add(np);

  // ---------------------------------------------------------------- skylight with a screen guard
  const SKY = new THREE.Group(); SKY.position.set(2.6, roofY, -1.6); scene.add(SKY);
  const skCurb = P.box(1.3, 0.25, 1.3, new THREE.MeshStandardMaterial({ color: 0x8a9096, roughness: 0.5 }), 0.01); skCurb.position.y = 0.125; SKY.add(skCurb);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.62, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xcfe4f2, roughness: 0.05, transparent: true, opacity: 0.55, clearcoat: 1 })); dome.scale.y = 0.35; dome.position.y = 0.25; SKY.add(dome);
  const screen = new THREE.Group(); screen.position.y = 0.5; SKY.add(screen);
  for (let i = -6; i <= 6; i++) { const a = P.box(1.36, 0.012, 0.012, m.galv, 0.002); a.position.z = i * 0.1; screen.add(a); const b = P.box(0.012, 0.012, 1.36, m.galv, 0.002); b.position.x = i * 0.1; screen.add(b); }
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { const leg = P.box(0.03, 0.27, 0.03, m.galv, 0.003); leg.position.set(sx * 0.66, -0.13, sz * 0.66); screen.add(leg); });

  // ---------------------------------------------------------------- warning line set back from the edge, and a roof anchor
  const EDGE = 2.5, SET = 2.0;
  const flagM = new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.7, side: THREE.DoubleSide });
  const lineX = [-4.2, 4.2];
  [-4.2, -2.1, 0, 2.1, 4.2].forEach(x => { const st = new THREE.Group(); st.position.set(x, roofY, EDGE - SET); scene.add(st);
    const base = P.cyl(0.18, 0.05, new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.8 }), 20); base.position.y = 0.025; st.add(base);
    const post = P.cyl(0.02, 0.95, new THREE.MeshStandardMaterial({ color: 0xffbc00, roughness: 0.5 }), 12); post.position.y = 0.5; st.add(post); });
  const rope = P.tube([V(lineX[0], roofY + 0.9, EDGE - SET), V(lineX[1], roofY + 0.9, EDGE - SET)], 0.006, new THREE.MeshStandardMaterial({ color: 0xffbc00 }), { radial: 8 }); scene.add(rope);
  for (let x = -4.1; x < 4.2; x += 0.35) { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.16), flagM); f.position.set(x, roofY + 0.82, EDGE - SET); f.rotation.y = 0.3; scene.add(f); }
  const anchor = new THREE.Group(); anchor.position.set(1.45, roofY, -0.45); scene.add(anchor);
  const anchorPost = P.cyl(0.05, 0.4, m.galv, 20); anchorPost.position.y = 0.2; anchor.add(anchorPost);
  const anchorPlate = P.box(0.25, 0.02, 0.25, m.galv, 0.004); anchorPlate.position.y = 0.01; anchor.add(anchorPlate);
  const anchorEye = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.008, 8, 24), m.chrome); anchorEye.position.y = 0.44; anchor.add(anchorEye);

  // ---------------------------------------------------------------- the ladder, 4 to 1, tied off, 1 m past the edge
  const LX = 3.3, topZ = EDGE, baseZ = EDGE + H / 4;
  const lad = new THREE.Group(); scene.add(lad);
  const railM = new THREE.MeshPhysicalMaterial({ color: 0xffbc00, roughness: 0.4, clearcoat: 0.5 });
  const along = V(0, H + 1.0, -(H + 1.0) / 4), lenL = along.length(), dir = along.clone().normalize();
  const foot = V(LX, 0, baseZ);
  [-0.22, 0.22].forEach(dx => { const r = P.tube([foot.clone().add(V(dx, 0, 0)), foot.clone().add(V(dx, 0, 0)).add(along)], 0.025, railM, { radial: 10 }); lad.add(r); const shoe = P.box(0.07, 0.05, 0.14, m.rubber, 0.01); shoe.position.copy(foot).add(V(dx, 0.025, 0)); lad.add(shoe); });
  const rungs = [];
  for (let i = 1; i * 0.3 < lenL - 0.05; i++) { const p = foot.clone().addScaledVector(dir, i * 0.3); const r = P.cyl(0.016, 0.44, m.alu, 12); r.rotation.z = Math.PI / 2; r.position.copy(p); lad.add(r); rungs.push(p); }
  const tieP = V(LX, H + 0.03, EDGE - 0.02);
  const tie = P.tube([tieP.clone().add(V(-0.22, 0.06, 0.02)), tieP.clone().add(V(-0.1, -0.04, -0.15)), tieP.clone().add(V(0.1, -0.04, -0.15)), tieP.clone().add(V(0.22, 0.06, 0.02))], 0.008, new THREE.MeshStandardMaterial({ color: 0x2e6fd8 }), { bend: 0.05, radial: 8 }); scene.add(tie);
  const tieAnchor = P.box(0.12, 0.05, 0.08, m.galv, 0.01); tieAnchor.position.copy(tieP).add(V(0, 0.0, -0.2)); scene.add(tieAnchor);

  // ---------------------------------------------------------------- the climber, three points of contact
  const climber = worker(P, { hatColor: 0xffffff }); scene.add(climber);
  const back = V(0, 0.1, 1).normalize();                               // out from the ladder, toward the climber
  const perp = V(0, dir.z, -dir.y).negate().normalize();               // normal to the ladder plane, pointing away from the wall
  const rungPt = (i, dx) => (rungs[Math.max(0, Math.min(rungs.length - 1, i))] || foot).clone().add(V(dx, 0, 0));
  // limb order: right hand, left foot, left hand, right foot. Hands lead the feet by four rungs.
  let climbT = 0;
  const poseClimber = t => {
    const cycle = 2.4, steps = Math.floor(t / cycle * 4), f = (t / cycle * 4) % 1;
    const base = Math.floor(steps / 4), k = steps % 4;
    const idx = { RH: base + 4 + (k >= 1 ? 1 : 0), LF: base + (k >= 2 ? 1 : 0), LH: base + 4 + (k >= 3 ? 1 : 0), RF: base };
    const moving = ['RH', 'LF', 'LH', 'RF'][k];
    const lim = Math.min(rungs.length - 6, 6);
    const pos = (key, dx, isHand) => {
      let i = Math.min(idx[key], lim + (isHand ? 4 : 0));
      const p = rungPt(i, dx);
      if (key === moving && i < lim + (isHand ? 4 : 0)) { const n = rungPt(i + 1, dx); p.lerp(n, ease(f)).addScaledVector(perp, Math.sin(Math.PI * f) * 0.08); }
      return isHand ? p.addScaledVector(perp, 0.03) : p.addScaledVector(perp, 0.02).add(V(0, 0.02, 0));
    };
    const RH = pos('RH', 0.15, true), LH = pos('LH', -0.15, true), LF = pos('LF', -0.12, false), RF = pos('RF', 0.12, false);
    const mid = LF.clone().add(RF).multiplyScalar(0.5);
    const hip = mid.clone().addScaledVector(dir, 0.92).addScaledVector(perp, 0.3);
    climber.userData.pose({ hip, turn: Math.PI, lean: -0.18, hands: { L: LH, R: RH }, feet: { L: LF.clone().add(V(0, -0.09, 0)), R: RF.clone().add(V(0, -0.09, 0)) } });
    return moving;
  };

  // ---------------------------------------------------------------- the roof worker on a restraint lanyard
  const roofer = worker(P, { harness: true, hatColor: 0xffbc00 }); roofer.position.set(0, 0, 0); scene.add(roofer);
  const rPos = V(0.3, roofY, -0.0);
  roofer.userData.pose({ hip: rPos.clone().add(V(0, 0.9, 0)), turn: Math.PI, lean: 0.25, hands: { L: V(0.05, roofY + 1.0, -0.13), R: V(0.55, roofY + 0.95, -0.12) }, feet: { L: rPos.clone().add(V(-0.15, 0, 0.1)), R: rPos.clone().add(V(0.18, 0, 0.05)) } });
  scene.updateMatrixWorld(true);
  const dr = roofer.userData.dring() || rPos.clone().add(V(0, 1.3, 0.1));
  const lanyard = P.tube([dr, dr.clone().add(V(-0.2, -0.6, -0.3)), anchorEye.getWorldPosition(new THREE.Vector3())], 0.008, new THREE.MeshStandardMaterial({ color: 0x1d5e2c, roughness: 0.7 }), { bend: 0.2, radial: 8 }); scene.add(lanyard);
  // wrench on a tool lanyard at the belt
  const wrench = P.box(0.03, 0.22, 0.012, m.chrome, 0.004); wrench.position.copy(rPos).add(V(0.22, 0.72, 0.02)); wrench.rotation.z = 0.2; scene.add(wrench);
  const toolLan = P.tube([rPos.clone().add(V(0.15, 0.92, -0.05)), rPos.clone().add(V(0.25, 0.8, 0.05)), wrench.position.clone().add(V(0, 0.1, 0))], 0.004, new THREE.MeshStandardMaterial({ color: 0xff7a1a }), { bend: 0.05, radial: 6 }); scene.add(toolLan);

  // ---------------------------------------------------------------- barricade below the work
  const coneM = new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.6 });
  const corners = [V(1.6, 0, 2.7), V(4.6, 0, 2.7), V(4.6, 0, 5.0), V(1.6, 0, 5.0)];
  corners.forEach(c => { const cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.7, 24), coneM); cone.position.copy(c).add(V(0, 0.35, 0)); scene.add(cone); const band = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.1, 24), m.chrome); band.position.copy(c).add(V(0, 0.42, 0)); scene.add(band); });
  const tape = P.tube([...corners, corners[0]].map(c => c.clone().add(V(0, 0.66, 0))), 0.012, new THREE.MeshStandardMaterial({ color: 0xffbc00, emissive: 0x402a00 }), { bend: 0.02, radial: 6 }); scene.add(tape);
  const sign = P.decal(0.5, 0.35, (g, W, Hh) => { g.fillStyle = css(0xffbc00); g.fillRect(0, 0, W, Hh); g.fillStyle = css(0x1a1a1a); g.font = 'bold ' + Math.round(Hh * 0.22) + 'px Arial'; g.fillText('DANGER', W * 0.2, Hh * 0.32); g.font = 'bold ' + Math.round(Hh * 0.14) + 'px Arial'; g.fillText('OVERHEAD WORK', W * 0.1, Hh * 0.58); g.fillText('KEEP OUT', W * 0.26, Hh * 0.82); }, 1200);
  sign.position.set(1.6, 0.9, 5.02); scene.add(sign);
  const signPost = P.cyl(0.015, 0.8, m.galv, 10); signPost.position.set(1.6, 0.4, 4.99); scene.add(signPost);

  // ---------------------------------------------------------------- overhead power line past the corner
  const poleM = new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.9 });
  [V(8.0, 0, 4.5), V(8.0, 0, -6.0)].forEach(p => { const pole = P.cyl(0.14, 9, poleM, 16); pole.position.copy(p).add(V(0, 4.5, 0)); scene.add(pole); const arm = P.box(1.6, 0.1, 0.1, poleM, 0.01); arm.position.copy(p).add(V(0, 8.6, 0)); scene.add(arm); });
  [-0.6, 0, 0.6].forEach(dx => { const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push(V(8.0 + dx, 8.7 - Math.sin(u * Math.PI) * 0.6, 4.5 - u * 10.5)); } scene.add(P.tube(pts, 0.012, new THREE.MeshStandardMaterial({ color: 0x2b2d31 }), { radial: 6 })); });

  // ---------------------------------------------------------------- labels: hazards and precautions
  const Lb = (t, p, cls) => ctx.label(t, p.isVector3 ? p : V(...p), cls ? { cls } : {});
  const HAZ = [
    Lb('falls from the edge', [-3.2, roofY + 0.3, EDGE + 0.05], 'hi'),
    Lb('skylights and openings', [2.6, roofY + 1.0, -1.6], 'hi'),
    Lb('dropped tools below', [3.1, 1.6, 4.0], 'hi'),
    Lb('wet, icy or windy roofs', [-2.6, roofY + 0.4, 0.2], 'hi'),
    Lb('overhead power lines', [7.0, 8.0, 0.5], 'hi'),
  ];
  const PRE = [
    Lb('warning line set back from the edge', [-3.2, roofY + 1.15, EDGE - SET], 'lo'),
    Lb('fall restraint: harness and lanyard to a roof anchor', [-0.6, roofY + 1.8, -0.2], 'lo'),
    Lb('skylight screen guard', [2.6, roofY + 1.0, -1.6], 'lo'),
    Lb('ladder tied off, 1 m past the edge', [LX + 0.6, H + 1.1, EDGE], 'lo'),
    Lb('three points of contact', [LX + 0.9, 1.6, EDGE + 0.5], 'lo'),
    Lb('tool lanyard, barricade below', [3.1, 1.6, 4.0], 'lo'),
    Lb('check the weather', [-2.6, roofY + 0.4, 0.2], 'lo'),
  ];
  const climbLab = Lb('', [LX - 1.0, 2.3, EDGE + 0.9]);
  const state = Lb('', [-3.5, 5.6, 0], 'hi');

  // ---------------------------------------------------------------- modes
  const VIEWS = { hazards: [V(-6.5, 6.8, 13.5), V(0.6, 2.2, 0.8)], precautions: [V(-6.5, 6.8, 13.5), V(0.6, 2.2, 0.8)], ladder: [V(7.0, 3.6, 7.5), V(3.2, 2.0, 3.0)] };
  let mode = 'precautions', tt = 0, want = VIEWS.precautions, moveT = 0;
  const show = () => {
    HAZ.forEach(l => { l.visible = mode === 'hazards'; }); PRE.forEach(l => { l.visible = mode !== 'hazards'; });
    state.setText(mode === 'hazards' ? 'Hazards of working at elevation' : mode === 'ladder' ? 'On the ladder: move one hand or foot at a time' : 'Precautions: guardrails or a warning line, restraint before arrest, three points of contact, tethered tools');
  };
  const step = dt => {
    const moving = poseClimber((tt * 0.9) % 9);
    climbLab.setText(`moving ${{ RH: 'right hand', LF: 'left foot', LH: 'left hand', RF: 'right foot' }[moving]}, three points stay on the ladder`);
    climbLab.visible = mode === 'ladder';
    RTU.userData.fan0.userData.spin(dt, 600); RTU.userData.fan1.userData.spin(dt, 600);
    if (moveT > 0 && want) { const k = 1 - Math.pow(0.002, dt); camera.position.lerp(want[0], k); controls.target.lerp(want[1], k); moveT -= dt * 0.8; }
  };
  show(); step(0);
  return {
    camera: { pos: VIEWS.precautions[0].toArray(), target: VIEWS.precautions[1].toArray(), fov: 34 },
    minDistance: 1,
    modes: [{ id: 'precautions', label: 'Precautions' }, { id: 'hazards', label: 'Hazards' }, { id: 'ladder', label: 'Three points of contact' }],
    setMode(id) { mode = id; want = VIEWS[id]; moveT = 1.2; show(); },
    settle() { camera.position.copy(want[0]); controls.target.copy(want[1]); },
    update(dt) { tt += dt; step(dt); },
    info: {},
  };
}
