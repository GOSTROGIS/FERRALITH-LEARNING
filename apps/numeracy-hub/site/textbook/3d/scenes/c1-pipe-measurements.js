// Worked example 5 assembled: two copper elbows 1200 mm centre to centre, end to centre 38 mm, socket depth 22 mm. The
// elbows are cut open so the tube can be seen stopping on the socket shoulder 16 mm short of each centre line. The tube is
// cut to 1200 − 16 − 16 = 1168 mm, the elbows slide onto it, and the dimensions come in one at a time.
// Drawn to one scale: 1 mm = 0.8 mm in the scene.
import * as L from '../lab.js';
import * as M from '../mech.js';

export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  renderer(ctx);
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const S = 0.0008, CC = 1200 * S, EC = 38 * S, SD = 22 * S, FA = EC - SD;
  const TR = 14.3 * S, WALL = 1.3 * S, RO = TR + WALL + 0.0004, RB = 12 * S, Y = 0.16;
  const XA = -CC / 2, XB = CC / 2;
  const plate = P.box(1.25, 0.04, 0.3, m.charcoal, 0.008); plate.position.y = 0.02; scene.add(plate);

  // an elbow cut open, its horizontal socket pointing toward the other elbow (dir −1 for the right one, +1 for the left)
  const elbow = dir => {
    const g = new THREE.Group();
    const sock = L.cutaway(new THREE.CylinderGeometry(RO, RO, EC - RB, 48, 1, true), m.copperWarm, 0);
    sock.rotation.z = Math.PI / 2; sock.position.set(dir * (EC + RB) / 2, 0, 0); g.add(sock);
    const bend = L.cutaway(new THREE.TorusGeometry(RB, RO, 20, 24, Math.PI / 2), m.copperWarm, 0);
    bend.position.set(dir * RB, RB, 0); bend.rotation.z = dir > 0 ? Math.PI : -Math.PI / 2; g.add(bend);
    const up = L.cutaway(new THREE.CylinderGeometry(RO, RO, EC - RB, 48, 1, true), m.copperWarm, 0);
    up.position.set(0, (EC + RB) / 2, 0); g.add(up);
    [[dir * FA, 0, 'x'], [0, FA, 'y']].forEach(([x, y, ax]) => {       // the shoulders the tube stops on
      const ring = L.cutaway(new THREE.CylinderGeometry(RO, RO, 0.0012, 48, 1, false), m.copperWarm, 0);
      if (ax === 'x') ring.rotation.z = Math.PI / 2; ring.position.set(x, y, 0); g.add(ring);
    });
    return g;
  };
  const eA = elbow(1), eB = elbow(-1); scene.add(eA, eB);
  const tube = P.cyl(TR, CC - 2 * FA, m.copper, 48); tube.rotation.z = Math.PI / 2; tube.position.y = Y; scene.add(tube);
  const risers = [XA, XB].map(x => { const r = P.cyl(TR, 0.17, m.copper, 48); r.position.set(x, Y + FA + 0.085, 0); scene.add(r); return r; });
  // centre lines
  const clMat = new THREE.MeshStandardMaterial({ color: 0x1a1512 });
  [XA, XB].forEach(x => { for (let y = 0.05; y < 0.42; y += 0.018) { const d = P.box(0.0012, 0.01, 0.0012, clMat, 0); d.position.set(x, y, 0.03); scene.add(d); } });

  // dimensions
  const dims = {}, labs = {};
  const dim = (k, color, text, cls) => { dims[k] = M.dimension(color); dims[k].position.z = 0.035; scene.add(dims[k]); labs[k] = ctx.label(text, V(0, 0, 0), cls ? { cls } : {}); };
  dim('cc', M.INK, 'Centre to centre 1200 mm');
  dim('cut', M.RED, 'Cut length 1168 mm', 'hi');
  dim('ec', 0x16338c, 'End to centre 38', 'lo');
  dim('sd', M.INK, 'Socket depth 22');
  dim('fa', M.RED, 'Fitting allowance 16', 'hi');
  const yCC = 0.43, yCut = 0.085, yEC = Y + 0.026, ySD = Y - 0.022, yFA = Y - 0.034;
  const sum = ctx.label('1200 − 16 − 16 = 1168 mm', V(0, 0.5, 0.03), { cls: 'hi' });

  let tt = 0;
  const ease = x => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
  const small = { ec: 1, sd: 1, fa: 1 };
  Object.keys(small).forEach(k => dims[k].scale.set(1, 0.3, 0.5));           // short ticks for the 16 to 38 mm dimensions
  const show = (k, on, x1, x2, y, lx, ly) => { dims[k].visible = on; labs[k].visible = on; if (on) { dims[k].userData.set(x1, x2, 0); dims[k].position.y = y; labs[k].position.set(lx, ly, 0.04); } };
  const pose = t => {
    const c = t % 10, slide = ease((c - 0.2) / 0.7), out = 0.08 * (1 - slide);
    eA.position.set(XA - out, Y, 0); eB.position.set(XB + out, Y, 0);
    risers[0].position.x = XA - out; risers[1].position.x = XB + out;
    show('cut', true, XA + FA, XB - FA, yCut, 0, yCut - 0.03);
    const on = k => c > k;
    show('cc', on(1.0), XA, XB, yCC, 0, yCC + 0.03);
    show('ec', on(1.6), XB - EC, XB, yEC, XB - 0.06, yEC + 0.012);
    show('sd', on(2.2), XB - EC, XB - FA, ySD, XB - 0.075, ySD);
    show('fa', on(2.8), XB - FA, XB, yFA, XB - 0.03, yFA - 0.014);
    sum.visible = on(3.4);
  };
  const views = { all: { pos: V(0, 0.45, 1.25), target: V(0, 0.24, 0) }, elbow: { pos: V(XB - 0.03, Y + 0.05, 0.34), target: V(XB - 0.02, Y + 0.01, 0) } };
  let want = null, moveT = 0;
  return {
    camera: { pos: [0, 0.45, 1.25], target: [0, 0.24, 0], fov: 36 },
    minDistance: 0.12,
    modes: [{ id: 'all', label: 'Whole run' }, { id: 'elbow', label: 'Inside the elbow' }],
    setMode(id) { want = views[id]; moveT = 1; },
    phase(t) { tt = t; pose(t); },
    update(dt) {
      tt += dt; pose(tt);
      if (moveT > 0 && want) { const k = 1 - Math.pow(0.0015, dt); camera.position.lerp(want.pos, k); controls.target.lerp(want.target, k); moveT -= dt * 0.8; }
    },
    settle() { if (want) { camera.position.copy(want.pos); controls.target.copy(want.target); } },
    info: {},
  };
}

function renderer(ctx) { ctx.renderer.localClippingEnabled = true; }
