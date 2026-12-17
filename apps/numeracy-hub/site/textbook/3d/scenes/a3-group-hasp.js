// A group lock-out on a fused safety disconnect. The handle swings to OFF, a scissor hasp goes through the
// handle's lock-out tab, and four workers add their own lock and tag: electrician, RAC mechanic, apprentice and
// millwright, as in the 2D figure. Later the locks come off one at a time. The handle can only go back to ON
// once the last lock is gone. The cycle runs 13 s.

export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const css = hex => new THREE.Color(hex).getStyle();
  const ease = x => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));

  // ---------------------------------------------------------------- wall, conduit and the disconnect
  const wall = P.box(2.4, 2.4, 0.05, new THREE.MeshStandardMaterial({ color: 0xcfcac2, roughness: 0.95 }), 0.005); wall.position.set(0, 1.2, -0.025); scene.add(wall);
  const floor = P.box(2.4, 0.04, 1.6, new THREE.MeshStandardMaterial({ color: 0x8e9196, roughness: 0.9 }), 0.005); floor.position.set(0, -0.02, 0.8); scene.add(floor);
  const greyM = new THREE.MeshPhysicalMaterial({ color: 0x8d949b, metalness: 0.35, roughness: 0.45, clearcoat: 0.4 });
  const box = P.box(0.3, 0.46, 0.15, greyM, 0.012); box.position.set(0, 1.4, 0.075); scene.add(box);
  const door = P.box(0.27, 0.43, 0.006, greyM, 0.004); door.position.set(0, 1.4, 0.153); scene.add(door);
  [0.14, -0.14].forEach(y => { const c = P.cyl(0.018, 0.5, m.galv, 16); c.position.set(0, 1.4 + y * 2.9, 0.05); scene.add(c); });
  const plate = P.decal(0.2, 0.09, (g, W, H) => {
    g.fillStyle = css(0xf2efe8); g.fillRect(0, 0, W, H); g.fillStyle = css(0x1a1512); g.textAlign = 'center';
    g.font = 'bold ' + (H * 0.3 | 0) + 'px Arial'; g.fillText('DISCONNECT', W / 2, H * 0.4);
    g.font = (H * 0.2 | 0) + 'px Arial'; g.fillText('condensing unit CU-1', W / 2, H * 0.75);
  }, 2400); plate.position.set(0, 1.55, 0.157); scene.add(plate);
  const onoff = P.decal(0.05, 0.16, (g, W, H) => {
    g.fillStyle = css(0x8d949b); g.fillRect(0, 0, W, H); g.fillStyle = css(0x1a1512); g.textAlign = 'center'; g.font = 'bold ' + (W * 0.36 | 0) + 'px Arial';
    g.fillText('ON', W / 2, H * 0.16); g.fillText('OFF', W / 2, H * 0.94);
  }, 2400); onoff.rotation.y = Math.PI / 2; onoff.position.set(0.1515, 1.43, 0.11); scene.add(onoff);

  // the handle pivots on the right side, about an axis along x. Up is ON, down is OFF.
  const PIV = V(0.165, 1.43, 0.1), ARM = 0.11, ON = 0.95, OFF = -0.95;
  const handle = new THREE.Group(); handle.position.copy(PIV); scene.add(handle);
  const hub = P.cyl(0.022, 0.02, m.charcoal, 24); hub.rotation.z = Math.PI / 2; handle.add(hub);
  const lever = P.box(0.016, 0.02, ARM, new THREE.MeshPhysicalMaterial({ color: 0x1b1c1f, roughness: 0.5 }), 0.004); lever.position.z = ARM / 2; handle.add(lever);
  const grip = P.box(0.024, 0.03, 0.045, new THREE.MeshPhysicalMaterial({ color: 0xd2181f, roughness: 0.5 }), 0.008); grip.position.z = ARM + 0.01; handle.add(grip);
  const htab = P.box(0.004, 0.036, 0.03, m.steel, 0.002); htab.position.set(-0.004, -0.028, ARM * 0.72); handle.add(htab);
  // the fixed tab on the box lines up with the handle tab only at OFF
  const holeAt = a => PIV.clone().add(V(-0.004, -0.028, ARM * 0.72).applyAxisAngle(V(1, 0, 0), -a));
  const HOLE = holeAt(OFF);
  const ftab = P.box(0.004, 0.036, 0.03, m.steel, 0.002); ftab.position.copy(HOLE).add(V(0.006, 0, 0)); ftab.quaternion.setFromAxisAngle(V(1, 0, 0), -OFF); scene.add(ftab);
  const setHandle = a => { handle.rotation.x = -a; };

  // ---------------------------------------------------------------- the scissor hasp: a jaw through the tabs and a paddle with six holes
  const hasp = new THREE.Group(); scene.add(hasp);
  const jaw = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0035, 10, 40), m.steel); jaw.position.y = -0.024; hasp.add(jaw);
  const paddle = P.decal(0.2, 0.06, (g, W, H) => {
    g.fillStyle = css(0xd2181f); g.fillRect(0, 0, W, H);
    g.fillStyle = css(0x2a1a1a); for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(W * (0.12 + i * 0.152), H * 0.72, H * 0.12, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = css(0xffffff); g.font = 'bold ' + (H * 0.22 | 0) + 'px Arial'; g.textAlign = 'center'; g.fillText('LOCK OUT', W / 2, H * 0.34);
  }, 3000);
  paddle.position.set(0.1, -0.075, 0.03); hasp.add(paddle);
  const paddleBack = P.box(0.2, 0.06, 0.003, new THREE.MeshPhysicalMaterial({ color: 0xd2181f, roughness: 0.5 }), 0.002); paddleBack.position.set(0.1, -0.075, 0.028); hasp.add(paddleBack);
  const holeX = i => 0.0 + 0.2 * (0.12 + i * 0.152);
  const HOLEY = -0.075 + 0.03 - 0.06 * 0.72;
  const haspHome = HOLE.clone(), haspAway = HOLE.clone().add(V(0.25, -0.1, 0.25));

  // ---------------------------------------------------------------- four workers' locks and tags
  const WORK = [['electrician', 0xd2181f], ['RAC mechanic', 0x16338c], ['apprentice', 0x1d6e33], ['millwright', 0xffbc00]];
  const locks = WORK.map(([who, col], i) => {
    const g = new THREE.Group(); scene.add(g);
    const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0028, 10, 32, Math.PI), m.chrome); shackle.rotation.y = Math.PI / 2; shackle.position.y = -0.006; g.add(shackle);
    [-1, 1].forEach(s => { const leg = P.cyl(0.0028, 0.012, m.chrome, 10); leg.position.set(0, -0.012, s * 0.012); g.add(leg); });
    const body = P.box(0.028, 0.036, 0.034, new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.4, clearcoat: 0.6 }), 0.005); body.position.y = -0.036; g.add(body);
    const key = P.cyl(0.004, 0.003, m.brass, 12); key.rotation.x = Math.PI / 2; key.position.set(0, -0.045, 0.018); g.add(key);
    const tag = P.decal(0.044, 0.08, (c, W, H) => {
      c.fillStyle = css(0xffffff); c.fillRect(0, 0, W, H); c.fillStyle = css(0xd2181f); c.fillRect(0, 0, W, H * 0.3);
      c.fillStyle = css(0xffffff); c.textAlign = 'center'; c.font = 'bold ' + (H * 0.12 | 0) + 'px Arial'; c.fillText('DANGER', W / 2, H * 0.18);
      c.fillStyle = css(0x1a1512); c.font = 'bold ' + (H * 0.075 | 0) + 'px Arial'; c.fillText('DO NOT', W / 2, H * 0.41); c.fillText('OPERATE', W / 2, H * 0.5);
      c.font = (H * 0.07 | 0) + 'px Arial'; c.fillText(who, W / 2, H * 0.65); c.fillText('name, date,', W / 2, H * 0.78); c.fillText('reason', W / 2, H * 0.87);
    }, 4000);
    tag.position.set(0, -0.1, 0.004); tag.rotation.z = (i - 1.5) * 0.04; g.add(tag);
    const string = P.tube([V(0, -0.02, 0.0), V(0.002, -0.04, 0.012), V(0, -0.058, 0.004)], 0.0008, new THREE.MeshBasicMaterial({ color: 0x1a1512 }), { radial: 4 }); g.add(string);
    return { g, who, slot: [0, 2, 3, 5][i] };
  });
  const lockHome = l => haspHome.clone().add(V(holeX(l.slot), HOLEY + 0.012, 0.03));

  // ---------------------------------------------------------------- the 13 s cycle
  const ON_T = { off: [0.2, 0.9], haspIn: [1.1, 1.6], lockIn: [1.8, 2.3, 2.8, 3.3], lockOut: [8.0, 8.8, 9.6, 10.4], haspOut: [11.0, 11.4], on: [11.7, 12.3] };
  const seg = (t, [a, b]) => ease((t - a) / (b - a));
  let tt = 0, lastCount = -1;
  const Lb = (t, p, cls) => ctx.label(t, p, cls ? { cls } : {});
  const state = Lb('', V(-0.05, 1.08, 0.2), 'hi');
  const L1 = Lb('Disconnect: the isolating device', V(-0.32, 1.62, 0.16), 'lo');
  const L2 = Lb('Handle in OFF, tabs lined up', PIV.clone().add(V(0.03, 0.05, 0.1)));
  const L3 = Lb('Group hasp', HOLE.clone().add(V(0.21, -0.05, 0.04)));
  const L4 = Lb('One lock and tag per worker', HOLE.clone().add(V(0.24, -0.19, 0.04)));
  const pose = t => {
    const a = OFF + (ON - OFF) * (1 - seg(t, ON_T.off)) + (ON - OFF) * seg(t, ON_T.on);
    setHandle(t < ON_T.on[0] ? OFF + (ON - OFF) * (1 - seg(t, ON_T.off)) : a);
    const hin = seg(t, ON_T.haspIn) * (1 - seg(t, ON_T.haspOut));
    hasp.position.copy(haspAway).lerp(haspHome, hin); hasp.visible = hin > 0.001;
    hasp.rotation.y = (1 - hin) * 0.8;
    let count = 0;
    locks.forEach((l, i) => {
      const k = seg(t, [ON_T.lockIn[i], ON_T.lockIn[i] + 0.45]) * (1 - seg(t, [ON_T.lockOut[i], ON_T.lockOut[i] + 0.45]));
      const away = lockHome(l).add(V(0.15 + i * 0.05, -0.2, 0.3));
      l.g.position.copy(away).lerp(lockHome(l), k); l.g.visible = k > 0.001; l.g.rotation.y = (1 - k) * 1.2;
      if (k > 0.9) count++;
    });
    if (count !== lastCount) {
      lastCount = count;
      state.setText(count ? `${count} lock${count > 1 ? 's' : ''} on: the disconnect stays OFF until every lock is removed` : (t > 6 ? 'Last lock off: only now can the handle go back to ON' : 'Handle to OFF, then the hasp, then each worker\'s lock'));
    }
  };

  // ---------------------------------------------------------------- modes
  const VIEWS = { locked: [V(0.6, 1.52, 1.1), V(0.14, 1.32, 0.08)], removal: [V(0.6, 1.52, 1.1), V(0.14, 1.32, 0.08)] };
  let mode = 'locked', want = VIEWS.locked, moveT = 0;
  pose(0);
  return {
    camera: { pos: VIEWS.locked[0].toArray(), target: VIEWS.locked[1].toArray(), fov: 34 },
    minDistance: 0.2,
    modes: [{ id: 'locked', label: 'Locking on' }, { id: 'removal', label: 'Taking locks off' }],
    setMode(id) { mode = id; want = VIEWS[id]; moveT = 1.2; tt = id === 'removal' ? 8.5 : 3.0; },
    settle() { camera.position.copy(want[0]); controls.target.copy(want[1]); },
    update(dt) {
      tt = (tt + dt) % 13; pose(tt);
      if (moveT > 0) { const k = 1 - Math.pow(0.002, dt); camera.position.lerp(want[0], k); controls.target.lerp(want[1], k); moveT -= dt * 0.8; }
    },
    info: {},
  };
}
