// Four common valves cut open in a trainer cutaway: gate, globe, ball and swing check.
// They run one cycle together: open, close, stay shut, open again. Each closing part moves the way it really does:
// the gate wedge rises into the bonnet on a rising stem, the globe plug lifts off its seat, the ball turns a quarter
// turn under its lever, and the check disc swings on its hinge with the flow and drops shut when the flow stops.
// The fluid rides the real path through each body, and slows and stops as the valve closes.
import * as L from '../lab.js';

export default function (ctx) {
  const { THREE, P, scene, camera, controls, renderer } = ctx;
  renderer.localClippingEnabled = true;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const bronze = new THREE.MeshPhysicalMaterial({ color: 0xa8743a, metalness: 0.85, roughness: 0.42, clearcoat: 0.25 });
  const XS = { gate: -0.9, globe: -0.3, ball: 0.3, check: 0.9 }, CY = 0.22, PR = 0.03;
  const units = {};
  const cut = (geo, at, rot) => { const g = L.cutaway(geo, bronze, 0); if (rot) g.rotation.set(...rot); g.position.copy(at); return g; };
  const xTube = (r, len) => new THREE.CylinderGeometry(r, r, len, 48, 1, true);
  const closedX = (r, len) => new THREE.CylinderGeometry(r, r, len, 48);
  const hv = n => new THREE.Vector3(...n);

  // shared: plinth, copper pipe stubs and the threaded body ends, and the body tubes either side of the chamber
  const base = (x) => {
    const g = new THREE.Group(); g.position.set(x, 0, 0); scene.add(g);
    const plinth = P.box(0.52, 0.04, 0.3, m.charcoal, 0.008); plinth.position.y = 0.02; g.add(plinth);
    [-1, 1].forEach(s => {
      const pipe = P.cyl(PR, 0.09, m.copper, 32); pipe.rotation.z = Math.PI / 2; pipe.position.set(s * 0.215, CY, 0); g.add(pipe);
      const end = P.hexNut(0.05, 0.03, bronze); end.rotation.z = Math.PI / 2; end.position.set(s * 0.155, CY, 0); g.add(end);
      g.add(cut(xTube(0.042, 0.1), V(s * 0.095, CY, 0), [0, 0, Math.PI / 2]));
      const post = P.box(0.03, CY - 0.04, 0.03, m.charcoal, 0.004); post.position.set(s * 0.215, (CY + 0.04) / 2, 0); g.add(post);
    });
    return g;
  };
  const wheel = (r = 0.052) => {
    const w = new THREE.Group();
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.007, 12, 48), m.redPaint); rim.rotation.x = Math.PI / 2; w.add(rim);
    for (let i = 0; i < 3; i++) { const sp = P.box(r, 0.008, 0.01, m.redPaint, 0.002); sp.position.x = r / 2; const h = new THREE.Group(); h.rotation.y = i * Math.PI * 2 / 3; h.add(sp); w.add(h); }
    const hub = P.cyl(0.012, 0.02, m.redPaint, 20); w.add(hub);
    return w;
  };
  const flow = (pts, n = 34) => { const s = L.stream(pts.map(p => V(...p)), { f0: 0, f1: 0, n, size: 0.0075, speed: 0.22 }); return s; };

  // ================= GATE: wedge rises into the bonnet on a rising stem
  {
    const g = base(XS.gate);
    g.add(cut(closedX(0.06, 0.15), V(0, CY + 0.005, 0)));                       // chamber
    g.add(cut(xTube(0.04, 0.17), V(0, CY + 0.15, 0)));                           // bonnet
    const gland = P.hexNut(0.03, 0.025, bronze); gland.position.y = CY + 0.245; g.add(gland);
    const disc = P.box(0.026, 0.085, 0.078, m.steel, 0.006); g.add(disc);
    const stem = P.cyl(0.007, 0.26, m.chrome, 16); g.add(stem);
    const w = wheel(); g.add(w);
    const s = flow([[-0.26, CY, 0], [0.26, CY, 0]]); g.add(s);
    units.gate = { g, s, step(o) {
      const y = CY + 0.098 * o;
      disc.position.y = y; stem.position.y = y + 0.13; w.position.y = y + 0.27; w.rotation.y = -o * Math.PI * 6;   // a rising stem: wheel and stem climb as they turn
      return o;
    } };
  }

  // ================= GLOBE: plug onto a horizontal seat, flow turns up through it
  {
    const g = base(XS.globe);
    g.add(cut(new THREE.SphereGeometry(0.078, 48, 32), V(0, CY, 0)));
    g.add(cut(xTube(0.035, 0.12), V(0, CY + 0.12, 0)));
    const gland = P.hexNut(0.028, 0.025, bronze); gland.position.y = CY + 0.19; g.add(gland);
    // the partition: a seat plate with its hole, a wall above on the inlet side and below on the outlet side
    const partMat = new THREE.MeshStandardMaterial({ color: 0xf0b400, roughness: 0.55, metalness: 0.05, side: THREE.DoubleSide, clippingPlanes: [new THREE.Plane(V(0, 0, -1), 0)] });
    const plate = L.extrude(L.disc(0.07, 0.022), 0.01, partMat); plate.rotation.x = Math.PI / 2; plate.position.y = CY - 0.02; plate.scale.set(0.5, 1, 1); plate.position.x = 0; g.add(plate);
    const wallUp = P.box(0.008, 0.08, 0.15, partMat, 0.001); wallUp.position.set(-0.035, CY + 0.02, 0); g.add(wallUp);
    const wallDn = P.box(0.008, 0.06, 0.15, partMat, 0.001); wallDn.position.set(0.035, CY - 0.05, 0); g.add(wallDn);
    const seat = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.004, 10, 40), m.brass); seat.rotation.x = Math.PI / 2; seat.position.y = CY - 0.014; g.add(seat);
    const plug = P.cyl(0.027, 0.018, m.steel, 32); g.add(plug);
    const stem = P.cyl(0.006, 0.3, m.chrome, 16); g.add(stem);
    const w = wheel(0.048); w.position.y = CY + 0.255; g.add(w);
    const s = flow([[-0.26, CY, 0], [-0.07, CY - 0.01, 0], [-0.03, CY - 0.045, 0], [0, CY - 0.045, 0], [0, CY + 0.02, 0], [0.04, CY + 0.03, 0], [0.26, CY, 0]], 40);
    g.add(s);
    units.globe = { g, s, step(o) {
      const y = CY - 0.003 + 0.04 * o;
      plug.position.y = y; stem.position.y = y + 0.15; w.rotation.y = -o * Math.PI * 4;   // the wheel turns in place, the stem screws up through it
      return o;
    } };
  }

  // ================= BALL: quarter turn of a bored ball under a lever
  {
    const g = base(XS.ball);
    g.add(cut(new THREE.SphereGeometry(0.075, 48, 32), V(0, CY, 0)));
    g.add(cut(xTube(0.022, 0.07), V(0, CY + 0.095, 0)));
    const R = 0.058, rb = 0.026, h = Math.sqrt(R * R - rb * rb), prof = [new THREE.Vector2(rb, -h), new THREE.Vector2(rb, h)];
    for (let i = 0; i <= 40; i++) { const y = h - 2 * h * i / 40; prof.push(new THREE.Vector2(Math.sqrt(Math.max(0, R * R - y * y)), y)); }
    const ballGeo = new THREE.LatheGeometry(prof, 64); ballGeo.rotateZ(Math.PI / 2);        // bore along x when open
    const ball = new THREE.Group(); ball.position.y = CY; g.add(ball);
    const bm = new THREE.Mesh(ballGeo, m.chrome); bm.castShadow = true; ball.add(bm);
    [-1, 1].forEach(s => { const seat = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.006, 10, 40), m.whitePlastic); seat.rotation.y = Math.PI / 2; seat.position.set(s * 0.05, CY, 0); g.add(seat); });
    const stem = P.cyl(0.008, 0.11, m.steel, 16); stem.position.y = CY + 0.09; g.add(stem);
    const lever = new THREE.Group(); lever.position.y = CY + 0.14; g.add(lever);
    const bar = P.box(0.2, 0.008, 0.024, m.steel, 0.003); bar.position.x = 0.09; lever.add(bar);
    const grip = P.box(0.09, 0.02, 0.032, m.redPaint, 0.008); grip.position.x = 0.15; lever.add(grip);
    const s = flow([[-0.26, CY, 0], [0.26, CY, 0]]); g.add(s);
    units.ball = { g, s, step(o) {
      const k = THREE.MathUtils.smoothstep(o, 0.15, 0.85), a = (1 - k) * Math.PI / 2;
      ball.rotation.y = a; lever.rotation.y = a;                                   // the lever lies along the pipe when the valve is open
      return k;
    } };
  }

  // ================= SWING CHECK: hinged disc lifts with the flow and drops shut
  {
    const g = base(XS.check);
    g.add(cut(new THREE.SphereGeometry(0.078, 48, 32), V(0, CY + 0.01, 0)));
    const capNut = P.hexNut(0.04, 0.03, bronze); capNut.position.y = CY + 0.095; g.add(capNut);
    const seat = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 10, 40), m.brass); seat.rotation.y = Math.PI / 2; seat.position.set(-0.025, CY, 0); g.add(seat);
    const hinge = new THREE.Group(); hinge.position.set(-0.02, CY + 0.045, 0); g.add(hinge);
    const pin = P.cyl(0.004, 0.06, m.chrome, 12); pin.rotation.x = Math.PI / 2; hinge.add(pin);
    const armB = P.box(0.006, 0.04, 0.012, m.steel, 0.002); armB.position.set(0.004, -0.02, 0); hinge.add(armB);
    const disc = P.cyl(0.034, 0.009, m.steel, 40); disc.rotation.z = Math.PI / 2; disc.position.set(0.006, -0.045, 0); hinge.add(disc);
    // cast flow arrow on the back of the body
    const arrow = new THREE.Group(); arrow.position.set(0, CY + 0.075, -0.03); arrow.rotation.x = -0.6; g.add(arrow);
    const shaft = P.box(0.07, 0.008, 0.004, bronze, 0.001); arrow.add(shaft);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.024, 3), bronze); head.rotation.z = -Math.PI / 2; head.position.x = 0.045; arrow.add(head);
    const s = flow([[-0.26, CY, 0], [-0.03, CY, 0], [0.02, CY - 0.02, 0], [0.26, CY, 0]]); g.add(s);
    let ang = 0;
    units.check = { g, s, step(o, dt) {
      const want = 1.15 * THREE.MathUtils.smoothstep(o, 0.05, 0.6);                // flow lifts it, gravity drops it back
      ang += (want - ang) * Math.min(1, dt * (want > ang ? 5 : 9));
      hinge.rotation.z = ang;
      return o;
    } };
  }

  // ================= labels and info
  const Lb = (t, p, cls) => ctx.label(t, V(...p), cls ? { cls } : {});
  [['Gate', 'gate'], ['Globe', 'globe'], ['Ball', 'ball'], ['Swing check', 'check']].forEach(([t, k]) => Lb(t, [XS[k], 0.6, 0.05]));
  const detail = {
    gate: [Lb('Wedge rises out of the flow', [XS.gate + 0.07, CY + 0.06, 0.07]), Lb('Rising stem', [XS.gate + 0.04, CY + 0.32, 0.03]), Lb('Bonnet', [XS.gate - 0.12, CY + 0.15, 0.03])],
    globe: [Lb('Plug and seat', [XS.globe + 0.08, CY + 0.02, 0.07]), Lb('Flow turns up through the seat', [XS.globe - 0.02, CY - 0.11, 0.08]), Lb('Handwheel', [XS.globe + 0.08, CY + 0.27, 0.03])],
    ball: [Lb('Ball with a full port', [XS.ball + 0.06, CY - 0.06, 0.08]), Lb('Quarter-turn lever', [XS.ball + 0.12, CY + 0.18, 0.03]), Lb('PTFE seats', [XS.ball - 0.12, CY + 0.07, 0.05])],
    check: [Lb('Hinged disc', [XS.check + 0.05, CY + 0.08, 0.07]), Lb('Seat', [XS.check - 0.1, CY - 0.06, 0.06]), Lb('Flow arrow on the body', [XS.check, CY + 0.14, -0.02])],
  };
  const showDetail = k => Object.entries(detail).forEach(([kk, arr]) => arr.forEach(o => { o.visible = k === 'all' || kk === k; }));
  const state = Lb('', [0, 0.62, 0], 'hi');

  const views = {
    all: { pos: V(0.2, 1.15, 2.75), target: V(0, 0.22, 0) },
    gate: { pos: V(XS.gate + 0.22, 0.42, 0.78), target: V(XS.gate, 0.28, 0) },
    globe: { pos: V(XS.globe + 0.22, 0.38, 0.72), target: V(XS.globe, 0.24, 0) },
    ball: { pos: V(XS.ball + 0.22, 0.4, 0.72), target: V(XS.ball, 0.24, 0) },
    check: { pos: V(XS.check + 0.2, 0.38, 0.7), target: V(XS.check, 0.23, 0) },
  };
  let want = null, moveT = 0;
  const setMode = id => { want = views[id]; moveT = 1; showDetail(id); };

  // the cycle: open, close, shut, open (8 s)
  const opening = t => { const u = t % 8; return u < 2.6 ? 1 : u < 4 ? 1 - (u - 2.6) / 1.4 : u < 6.4 ? 0 : (u - 6.4) / 1.6; };
  let tt = 0.5;
  const S = {
    camera: { pos: [0.2, 1.15, 2.75], target: [0, 0.22, 0], fov: 34 },
    modes: [{ id: 'all', label: 'All four' }, { id: 'gate', label: 'Gate' }, { id: 'globe', label: 'Globe' }, { id: 'ball', label: 'Ball' }, { id: 'check', label: 'Swing check' }],
    setMode,
    phase(t) { tt = t; Object.values(units).forEach(u => { const f = u.step(opening(tt), 1); u.s.userData.update(0, f > 0.05); }); },
    update(dt) {
      tt += dt;
      const o = opening(tt);
      state.setText(o > 0.98 ? 'Open' : o < 0.02 ? 'Shut' : o > (opening(tt - 0.05)) ? 'Opening' : 'Closing');
      Object.values(units).forEach(u => { const f = u.step(o, dt); u.s.userData.update(dt * f, f > 0.05); });
      if (moveT > 0 && want) { const k = 1 - Math.pow(0.0015, dt); camera.position.lerp(want.pos, k); controls.target.lerp(want.target, k); moveT -= dt * 0.8; }
    },
    settle() { if (want) { camera.position.copy(want.pos); controls.target.copy(want.target); } },
    info: {
      gate: ['Gate valve', 'A wedge or gate rises out of the flow path. Fully open it leaves a straight bore with almost no pressure drop. Use it fully open or fully closed only: throttling wears the gate and seat.'],
      globe: ['Globe valve', 'A disc or plug moves onto a seat, and the flow turns up through the body. Good for throttling and regulating, with a higher pressure drop. Follow the flow arrow.'],
      ball: ['Ball valve', 'A ball with a hole through it turns a quarter turn. Lever along the pipe is open, across the pipe is shut. Full port ball valves cause almost no pressure drop. Refrigeration ball valves are rated for refrigerant.'],
      check: ['Swing check valve', 'A hinged disc lets flow go one way only. Flow lifts it, and it drops shut against the seat when the flow stops or tries to reverse. Install in horizontal lines or vertical lines with upward flow, with the arrow pointing the way of flow.'],
    },
  };
  Object.entries(units).forEach(([k, u]) => ctx.pickable(u.g, k));
  setMode('all');
  return S;
}
