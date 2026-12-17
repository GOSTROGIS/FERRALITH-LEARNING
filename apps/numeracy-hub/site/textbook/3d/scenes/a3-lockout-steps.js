// The seven steps of a lock-out on a condensing unit beside a building, one step every 3 s: plan the energy
// sources, notify, shut down with the normal control, isolate at the disconnect, lock and tag, release stored
// energy, and verify zero energy. The fan coasts to a stop after shut down, the disconnect handle goes to OFF,
// a lock and tag go on, the service panel opens and the run capacitor is discharged with an insulated tool, and
// a voltage tester proven on a known live source reads 0 V at the contactor. Each button jumps to its step.
import { worker } from '../worker.js';

export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const css = hex => new THREE.Color(hex).getStyle();
  const ease = x => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));

  // ---------------------------------------------------------------- ground, wall and a door
  const ground = P.box(5, 0.04, 3.2, new THREE.MeshStandardMaterial({ color: 0x9a9d92, roughness: 1 }), 0.005); ground.position.set(0.3, -0.02, 1.4); scene.add(ground);
  const wall = P.box(5, 2.8, 0.1, new THREE.MeshStandardMaterial({ color: 0xc9b8a0, roughness: 0.92 }), 0.005); wall.position.set(0.3, 1.4, -0.05); scene.add(wall);
  const door = P.box(0.9, 2.05, 0.04, new THREE.MeshPhysicalMaterial({ color: 0x3d5a80, roughness: 0.5 }), 0.006); door.position.set(-1.45, 1.025, 0.02); scene.add(door);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), m.brass); knob.position.set(-1.1, 1.0, 0.06); scene.add(knob);
  const pad = P.box(1.2, 0.08, 1.1, new THREE.MeshStandardMaterial({ color: 0xb6b1a7, roughness: 0.95 }), 0.01); pad.position.set(1.05, 0.04, 0.75); scene.add(pad);

  // ---------------------------------------------------------------- the condensing unit, with a service panel that opens
  const U = new THREE.Group(); U.position.set(1.05, 0.08, 0.75); scene.add(U);
  const casM = new THREE.MeshPhysicalMaterial({ color: 0xd9d6cf, roughness: 0.5, clearcoat: 0.4 });
  const louver = P.decal(0.86, 0.62, (g, W, H) => { g.fillStyle = css(0xc8c4bc); g.fillRect(0, 0, W, H); g.strokeStyle = css(0x8a8680); g.lineWidth = 3; for (let y = 8; y < H; y += 14) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } }, 800);
  [[0, 0.45], [Math.PI / 2, 0.45], [Math.PI, 0.45], [-Math.PI / 2, 0.45]].forEach(([a, d]) => { const l = louver.clone(); l.position.set(Math.sin(a) * d, 0.4, Math.cos(a) * d); l.rotation.y = a; U.add(l); });
  const frame = P.box(0.9, 0.78, 0.9, new THREE.MeshPhysicalMaterial({ color: 0xd9d6cf, roughness: 0.5, transparent: true, opacity: 0 }), 0.01); frame.position.y = 0.39; U.add(frame);
  const topP = P.box(0.92, 0.04, 0.92, casM, 0.01); topP.position.y = 0.8; U.add(topP);
  const posts = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => { const p = P.box(0.04, 0.78, 0.04, casM, 0.006); p.position.set(sx * 0.45, 0.39, sz * 0.45); U.add(p); return p; });
  const guard = P.fanGuard(0.3); guard.rotation.x = -Math.PI / 2; guard.position.y = 0.83; U.add(guard);
  const fan = P.propFan({ r: 0.28, blades: 3 }); fan.rotation.x = -Math.PI / 2; fan.position.y = 0.78; U.add(fan);
  // the electrical compartment behind the service panel at the front right corner
  const box = P.box(0.22, 0.3, 0.02, new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.6 }), 0.004); box.position.set(0.3, 0.45, 0.37); U.add(box);
  const cap = P.cyl(0.03, 0.09, new THREE.MeshPhysicalMaterial({ color: 0xb8bcc2, metalness: 0.7, roughness: 0.3 }), 24); cap.position.set(0.36, 0.5, 0.41); U.add(cap);
  [-1, 1].forEach(s => { const t = P.box(0.008, 0.012, 0.008, m.brass, 0.001); t.position.set(0.36 + s * 0.012, 0.552, 0.41); U.add(t); });
  const contactor = P.box(0.07, 0.08, 0.06, new THREE.MeshPhysicalMaterial({ color: 0x2a2c30, roughness: 0.5 }), 0.005); contactor.position.set(0.25, 0.42, 0.41); U.add(contactor);
  [-1, 0, 1].forEach(i => { const t = P.box(0.01, 0.01, 0.008, m.brass, 0.001); t.position.set(0.25 + i * 0.02, 0.39, 0.442); U.add(t); });
  const panel = new THREE.Group(); panel.position.set(0.45, 0.45, 0.462); U.add(panel);   // hinge at the corner
  const pnl = P.box(0.32, 0.5, 0.012, casM, 0.004); pnl.position.set(-0.16, 0, 0); panel.add(pnl);
  const warn = P.decal(0.12, 0.05, (g, W, H) => { g.fillStyle = css(0xffbc00); g.fillRect(0, 0, W, H); g.fillStyle = css(0x1a1512); g.font = 'bold ' + (H * 0.42 | 0) + 'px Arial'; g.textAlign = 'center'; g.fillText('HIGH VOLTAGE', W / 2, H * 0.65); }, 3000);
  warn.position.set(-0.16, 0.15, 0.007); panel.add(warn);
  // service valves: stored pressure
  [0, 1].forEach(i => { const sv = P.cyl(0.018, 0.05, m.brass, 16); sv.rotation.z = Math.PI / 2; sv.position.set(-0.47, 0.2 + i * 0.07, 0.3); U.add(sv); });

  // ---------------------------------------------------------------- disconnect on the wall, with its whip to the unit
  const D = V(0.2, 1.25, 0);
  const greyM = new THREE.MeshPhysicalMaterial({ color: 0x8d949b, metalness: 0.35, roughness: 0.45, clearcoat: 0.4 });
  const dbox = P.box(0.24, 0.34, 0.12, greyM, 0.01); dbox.position.copy(D).add(V(0, 0, 0.06)); scene.add(dbox);
  const dlab = P.decal(0.16, 0.05, (g, W, H) => { g.fillStyle = css(0xf2efe8); g.fillRect(0, 0, W, H); g.fillStyle = css(0x1a1512); g.font = 'bold ' + (H * 0.45 | 0) + 'px Arial'; g.textAlign = 'center'; g.fillText('DISCONNECT CU-1', W / 2, H * 0.66); }, 3000);
  dlab.position.copy(D).add(V(0, 0.1, 0.121)); scene.add(dlab);
  scene.add(P.tube([D.clone().add(V(0, -0.17, 0.06)), V(D.x, 0.5, 0.06), V(0.35, 0.32, 0.3), V(0.62, 0.3, 0.55)], 0.014, new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.6 }), { bend: 0.12 }));
  const PIV = D.clone().add(V(0.135, 0.02, 0.08)), ARM = 0.09, ON = 0.95, OFF = -0.95;
  const handle = new THREE.Group(); handle.position.copy(PIV); scene.add(handle);
  const lever = P.box(0.014, 0.018, ARM, new THREE.MeshPhysicalMaterial({ color: 0x1b1c1f, roughness: 0.5 }), 0.004); lever.position.z = ARM / 2; handle.add(lever);
  const grip = P.box(0.02, 0.026, 0.04, new THREE.MeshPhysicalMaterial({ color: 0xd2181f, roughness: 0.5 }), 0.007); grip.position.z = ARM + 0.008; handle.add(grip);
  const tabPt = PIV.clone().add(V(0, -0.024, ARM * 0.7).applyAxisAngle(V(1, 0, 0), -OFF));
  const lock = new THREE.Group(); scene.add(lock);
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0026, 10, 32, Math.PI), m.chrome); shackle.rotation.y = Math.PI / 2; lock.add(shackle);
  const lbody = P.box(0.026, 0.034, 0.03, new THREE.MeshPhysicalMaterial({ color: 0x16338c, roughness: 0.4, clearcoat: 0.6 }), 0.005); lbody.position.y = -0.028; lock.add(lbody);
  const tag = P.decal(0.045, 0.08, (c, W, H) => {
    c.fillStyle = css(0xffffff); c.fillRect(0, 0, W, H); c.fillStyle = css(0xd2181f); c.fillRect(0, 0, W, H * 0.3);
    c.fillStyle = css(0xffffff); c.textAlign = 'center'; c.font = 'bold ' + (H * 0.12 | 0) + 'px Arial'; c.fillText('DANGER', W / 2, H * 0.18);
    c.fillStyle = css(0x1a1512); c.font = 'bold ' + (H * 0.075 | 0) + 'px Arial'; c.fillText('DO NOT', W / 2, H * 0.42); c.fillText('OPERATE', W / 2, H * 0.51);
    c.font = (H * 0.068 | 0) + 'px Arial'; c.fillText('name, date,', W / 2, H * 0.7); c.fillText('reason', W / 2, H * 0.8);
  }, 4000); tag.position.set(0, -0.095, 0.004); lock.add(tag);
  lock.position.copy(tabPt).add(V(0.0, -0.012, 0.0));

  // ---------------------------------------------------------------- thermostat: the normal control
  const T = V(-0.55, 1.45, 0);
  const tbox = P.box(0.12, 0.12, 0.03, new THREE.MeshPhysicalMaterial({ color: 0xf0efe9, roughness: 0.4 }), 0.008); tbox.position.copy(T).add(V(0, 0, 0.015)); scene.add(tbox);
  const disp = on => P.decal(0.08, 0.04, (g, W, H) => { g.fillStyle = css(0x22303a); g.fillRect(0, 0, W, H); g.fillStyle = css(on ? 0x7fd3ff : 0xffbc00); g.font = 'bold ' + (H * 0.55 | 0) + 'px Arial'; g.textAlign = 'center'; g.fillText(on ? 'COOL' : 'OFF', W / 2, H * 0.72); }, 3000);
  const dOn = disp(true), dOff = disp(false); [dOn, dOff].forEach(d => { d.position.copy(T).add(V(0, 0.01, 0.031)); scene.add(d); });

  // ---------------------------------------------------------------- the mechanic and the tools
  const mech = worker(P, { hatColor: 0xffffff }); scene.add(mech);
  const stick = new THREE.Group(); scene.add(stick);   // insulated capacitor discharge tool
  const sh = P.cyl(0.012, 0.22, new THREE.MeshPhysicalMaterial({ color: 0xffbc00, roughness: 0.5 }), 16); sh.position.y = 0.11; stick.add(sh);
  const res = P.box(0.03, 0.05, 0.02, new THREE.MeshPhysicalMaterial({ color: 0x1b1c1f }), 0.004); res.position.y = 0.245; stick.add(res);
  [-1, 1].forEach(s => { const pr = P.cyl(0.002, 0.04, m.steel, 8); pr.position.set(s * 0.01, 0.29, 0); stick.add(pr); });
  const tester = new THREE.Group(); scene.add(tester);
  const tb = P.box(0.07, 0.13, 0.03, new THREE.MeshPhysicalMaterial({ color: 0xffbc00, roughness: 0.5 }), 0.01); tester.add(tb);
  const tdisp = P.decal(0.05, 0.03, (g, W, H) => { g.fillStyle = css(0xc9d8c2); g.fillRect(0, 0, W, H); g.fillStyle = css(0x1a1512); g.font = 'bold ' + (H * 0.65 | 0) + 'px Arial'; g.textAlign = 'center'; g.fillText('0 V', W / 2, H * 0.78); }, 4000);
  tdisp.position.set(0, 0.03, 0.016); tester.add(tdisp);
  const leadM = new THREE.MeshStandardMaterial({ color: 0xd2181f }), leadB = new THREE.MeshStandardMaterial({ color: 0x1b1c1f });
  let leads = [];
  const CAPTOP = V(1.05 + 0.36, 0.08 + 0.56, 0.75 + 0.41);
  const STICK_D = V(0, 1, 0).applyEuler(new THREE.Euler(0.25, 0, 0.6));
  const STICK_POS = CAPTOP.clone().sub(STICK_D.clone().multiplyScalar(0.3));
  const CT = V(1.05 + 0.25, 0.08 + 0.39, 0.75 + 0.445);   // contactor load terminals, world

  // ---------------------------------------------------------------- steps
  const STEPS = [
    ['Plan', 'Find every energy source and every isolating device'],
    ['Notify', 'Tell the operator, the building staff and anyone affected'],
    ['Shut down', 'Use the normal control so the equipment stops safely'],
    ['Isolate', 'Open the disconnect'],
    ['Lock and tag', 'Your personal lock and tag on the isolation point'],
    ['Release stored energy', 'Discharge the capacitor with an insulated tool'],
    ['Verify', 'Test for zero energy with a tester proven on a known live source'],
  ];
  const Lb = (t, p, cls) => ctx.label(t, p, cls ? { cls } : {});
  const head = Lb('', V(-1.85, 2.4, 0.2), 'hi');
  const SRC = [
    Lb('Electrical: disconnect', D.clone().add(V(-0.12, 0.2, 0.14)), 'lo'),
    Lb('Stored electrical: run capacitor', V(1.42, 0.62, 1.3), 'lo'),
    Lb('Pressure: refrigerant in the system', V(0.55, 0.32, 1.05), 'lo'),
    Lb('Kinetic: condenser fan', V(1.05, 0.98, 0.75), 'lo'),
  ];
  const notifyL = Lb('Operator and building staff told', V(-1.45, 1.75, 0.1));
  const tstatL = Lb('Thermostat: normal control, not an isolating device', T.clone().add(V(0.07, 0.08, 0.05)));
  const testL = Lb('0 V at the contactor load side', CT.clone().add(V(0.05, -0.05, 0.1)));
  const PERIOD = 3, CYCLE = 7 * PERIOD + 2;
  let tt = 18.6, fanSpeed = 600;
  const pose = (t, dt) => {
    const k = Math.min(6, Math.floor(t / PERIOD)), f = (t % PERIOD) / PERIOD;
    const s = t >= 7 * PERIOD ? 6 : k;
    head.setText(`Step ${s + 1} of 7  ${STEPS[s][0]}: ${STEPS[s][1]}`); head.position.copy(want === VIEWS.unit ? V(0.55, 1.5, 1.3) : V(-1.85, 2.4, 0.2));
    SRC.forEach(l => { l.visible = s === 0; }); notifyL.visible = s === 1; tstatL.visible = s === 2; testL.visible = s === 6;
    // thermostat and fan
    const off = s >= 2; dOn.visible = !off; dOff.visible = off;
    const target = off ? 0 : 600; fanSpeed += (target - fanSpeed) * Math.min(1, dt * 0.9);
    fan.userData.spin(dt, fanSpeed);
    // disconnect handle
    const ha = s < 3 ? ON : s === 3 ? ON + (OFF - ON) * ease(f * 2) : OFF; handle.rotation.x = -ha;
    // lock and tag
    const lk = s < 4 ? 0 : s === 4 ? ease(f * 2) : 1; lock.visible = lk > 0.01;
    lock.position.copy(tabPt).add(V(0, -0.012, 0)).add(V(0.15, -0.15, 0.25).multiplyScalar(1 - lk));
    // service panel
    const pa = s < 5 ? 0 : s === 5 ? ease(f * 2) : 1; panel.rotation.y = pa * 1.6;
    // mechanic: by the door, then the thermostat, then the disconnect, then the unit
    const spots = [V(-0.3, 0, 0.9), V(-1.0, 0, 0.6), V(-0.55, 0, 0.45), V(-0.08, 0, 0.42), V(-0.08, 0, 0.42), V(1.78, 0, 1.2), V(1.78, 0, 1.2)];
    const prev = spots[Math.max(0, s - 1)], cur = spots[s], wk = ease(f * 2.5);
    const at = prev.clone().lerp(cur, wk);
    const face = s >= 5 ? Math.PI + 1.15 : Math.PI;   // facing the wall, or the unit's front from in front of it
    let reachR = null;
    if (s === 2) reachR = T.clone().add(V(0, -0.02, 0.06));
    if (s === 3 || s === 4) reachR = PIV.clone().add(V(0.01, -0.06, 0.12));
    if (s === 5) reachR = STICK_POS.clone().add(STICK_D.clone().multiplyScalar(0.06));
    if (s === 6) reachR = at.clone().add(V(-0.3, 1.03, -0.12));
    const hip = at.clone().add(V(0, 0.95, 0));
    const R = reachR && wk > 0.9 ? reachR : hip.clone().add(V(-0.22 * Math.cos(face), -0.2, -0.1));
    mech.userData.pose({ hip, turn: face, lean: s >= 5 ? 0.15 : 0.05, hands: { R, L: s === 6 ? hip.clone().add(V(-0.12, 0.1, -0.3)) : hip.clone().add(V(0.22, -0.2, 0.04)) }, feet: { L: at.clone().add(V(0.1, 0, 0)), R: at.clone().add(V(-0.1, 0, 0)) } });
    // tools
    stick.visible = s === 5 && pa > 0.9; stick.rotation.set(0.25, 0, 0.6); stick.position.copy(STICK_POS);
    tester.visible = s === 6; tester.position.copy(hip).add(V(-0.36, 0.1, -0.16)); tester.rotation.y = -1.1; tester.rotation.x = -0.4;
    leads.forEach(o => { scene.remove(o); o.geometry.dispose(); }); leads = [];
    if (s === 6) {
      const a = tester.position.clone().add(V(-0.02, -0.06, 0)), b = tester.position.clone().add(V(0.02, -0.06, 0));
      leads.push(P.tube([a, a.clone().add(V(0.05, -0.15, 0.05)), CT.clone().add(V(-0.02, -0.03, 0.05)), CT.clone().add(V(-0.02, 0, 0.01))], 0.003, leadM, { radial: 6 }));
      leads.push(P.tube([b, b.clone().add(V(0.08, -0.12, 0.05)), CT.clone().add(V(0.02, -0.03, 0.05)), CT.clone().add(V(0.02, 0, 0.01))], 0.003, leadB, { radial: 6 }));
      leads.forEach(o => scene.add(o));
    }
  };

  // ---------------------------------------------------------------- views
  let want, moveT = 0;
  const VIEWS = { wide: [V(0.1, 2.6, 6.2), V(0.1, 1.05, 0.4)], unit: [V(0.4, 1.9, 4.3), V(1.35, 0.7, 1.0)] };
  want = VIEWS.wide;
  pose(tt, 0.033);
  return {
    camera: { pos: VIEWS.wide[0].toArray(), target: VIEWS.wide[1].toArray(), fov: 34 },
    minDistance: 0.4,
    modes: STEPS.map((s, i) => ({ id: 's' + (i + 1), label: `${i + 1} ${s[0]}` })),
    setMode(id) { const i = +id.slice(1) - 1; tt = i * PERIOD + 0.4; want = i >= 5 ? VIEWS.unit : VIEWS.wide; moveT = 1.2; if (i >= 2) fanSpeed = i >= 3 ? 0 : fanSpeed; },
    settle() { camera.position.copy(want[0]); controls.target.copy(want[1]); },
    update(dt) {
      tt = (tt + dt) % CYCLE; pose(tt, dt);
      if (moveT > 0) { const k = 1 - Math.pow(0.002, dt); camera.position.lerp(want[0], k); controls.target.lerp(want[1], k); moveT -= dt * 0.8; }
    },
    info: {},
  };
}
