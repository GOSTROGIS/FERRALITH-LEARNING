// Mechanical Aptitude, module 7: a hydraulic jack, stroke by stroke, from the page's own model (VIZ.API.m7.state()).
// Clear cylinders show the oil. The small piston goes down its 40 mm stroke, oil passes the check valve, and the big piston
// rises by 40 × (d1 ÷ d2)² mm per stroke. Sizes are to one scale, 1 mm = 1.5 mm in the scene, so the bores, the stroke and
// the rise compare as they really do.
import * as M from '../mech.js';

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const m = P.mats();
  const V = M.V, MM = 0.0015;
  // standing alone (the textbook) the scene keeps its own state, and a mode can set a worked example's bores
  const own = { d1: 20, d2: 80, F: 200, strokes: 12, sp: 18, rise: 30, per: 2.5, stroke: 40 };
  const EXAMPLES = { page: [20, 80], ex11: [25, 100] };
  const setOwn = id => { const [d1, d2] = EXAMPLES[id] || EXAMPLES.page; own.d1 = d1; own.d2 = d2; own.per = own.stroke * (d1 / d2) ** 2; own.rise = own.strokes * own.per; };
  const state = ctx.opts && ctx.opts.state ? ctx.opts.state : () => own;
  const glowNames = ctx.opts && ctx.opts.glow ? ctx.opts.glow : () => [];
  const glow = M.glowLink();
  const X1 = -0.2, X2 = 0.1, BASE = 0.04, TOP = 0.4;
  const iron = new THREE.MeshPhysicalMaterial({ color: 0x3b3f45, metalness: 0.6, roughness: 0.45, clearcoat: 0.35 });
  const bench = P.box(0.9, 0.03, 0.36, M.wood(0xe8cfa8), 0.006); bench.position.y = -0.015; scene.add(bench);
  const base = P.box(0.5, BASE, 0.17, iron, 0.008); base.position.set((X1 + X2) / 2, BASE / 2, 0); scene.add(base);
  const acrylic = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 0.92, thickness: 0.01, roughness: 0.04, ior: 1.49, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide });
  const oil = new THREE.MeshPhysicalMaterial({ color: 0xe0a21a, roughness: 0.12, clearcoat: 1, transmission: 0.25, transparent: true, opacity: 0.92, emissive: 0x000000 }); glow.add('fluid', [oil]);
  const pistonMat = new THREE.MeshPhysicalMaterial({ color: 0xc8ccd2, metalness: 1, roughness: 0.22, clearcoat: 0.4, emissive: 0x000000 });
  const bigMat = pistonMat.clone(); glow.add('small', [pistonMat]); glow.add('big', [bigMat]);

  // the line between the cylinders, in front of the base, with the check valve ball
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, X2 - X1, 20), oil); line.rotation.z = Math.PI / 2; line.position.set((X1 + X2) / 2, BASE * 0.45, 0.086); scene.add(line);
  const lineGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, X2 - X1, 24, 1, true), acrylic); lineGlass.rotation.z = Math.PI / 2; lineGlass.position.copy(line.position); scene.add(lineGlass);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 20, 14), m.redPaint); scene.add(ball);
  const valveSeat = P.cyl(0.016, 0.012, m.brass, 24); valveSeat.rotation.z = Math.PI / 2; valveSeat.position.set((X1 + X2) / 2 - 0.02, BASE * 0.45, 0.086); scene.add(valveSeat);
  // pressure gauge on the line
  const gauge = new THREE.Group(); gauge.position.set((X1 + X2) / 2 + 0.03, BASE + 0.05, 0.086); scene.add(gauge);
  const gStem = P.cyl(0.004, 0.05, m.brass, 12); gStem.position.y = -0.025; gauge.add(gStem);
  const gBody = P.cyl(0.03, 0.014, m.chrome, 40); gBody.rotation.x = Math.PI / 2; gauge.add(gBody);
  const gFace = P.cyl(0.026, 0.002, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }), 40); gFace.rotation.x = Math.PI / 2; gFace.position.z = 0.0075; gauge.add(gFace);
  const needle = P.box(0.022, 0.002, 0.001, m.redPaint, 0.0003); needle.geometry.translate(0.009, 0, 0); needle.position.z = 0.0095; gauge.add(needle);

  let built = '', C = null;
  const build = (d1, d2) => {
    if (C) C.group.removeFromParent();
    const group = new THREE.Group(); scene.add(group);
    const r1 = d1 / 2 * MM, r2 = d2 / 2 * MM;
    const cyl = (x, r) => {
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.004, r + 0.004, TOP - BASE, 48, 1, true), acrylic); glass.position.set(x, (TOP + BASE) / 2, 0); group.add(glass);
      const collar = P.cyl(r + 0.012, 0.014, iron, 48); collar.position.set(x, TOP, 0); group.add(collar);
      const foot = P.cyl(r + 0.012, 0.014, iron, 48); foot.position.set(x, BASE + 0.007, 0); group.add(foot);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 48), oil); col.position.x = x; group.add(col);
      return col;
    };
    const oil1 = cyl(X1, r1), oil2 = cyl(X2, r2);
    // small piston: disc, rod and a T-handle on top
    const p1 = new THREE.Group(); group.add(p1);
    const disc1 = P.cyl(r1, 0.016, pistonMat, 40); disc1.position.y = 0.008; p1.add(disc1);
    const rod1 = P.cyl(Math.max(0.004, r1 * 0.35), 0.2, m.chrome, 20); rod1.position.y = 0.1; p1.add(rod1);
    const tee = P.cyl(0.008, 0.07, pistonMat, 16); tee.rotation.z = Math.PI / 2; tee.position.y = 0.2; p1.add(tee);
    // big piston: ram and a loaded platform
    const p2 = new THREE.Group(); group.add(p2);
    const disc2 = P.cyl(r2, 0.024, bigMat, 64); disc2.position.y = 0.012; p2.add(disc2);
    const ram = P.cyl(r2 * 0.8, 0.32, bigMat, 48); ram.position.y = 0.16; p2.add(ram);
    const plate = P.cyl(r2 + 0.02, 0.012, iron, 48); plate.position.y = 0.326; p2.add(plate);
    const crate = P.box(r2 * 2 + 0.03, 0.07, 0.1, M.wood(0xa8743f), 0.006); crate.position.y = 0.367; p2.add(crate);
    glow.add('big', [crate.material]);
    C = { group, r1, r2, oil1, oil2, p1, p2 };
    built = d1 + '/' + d2;
  };

  const push = M.arrow(M.RED, 0.007); push.rotation.z = Math.PI; scene.add(push); glow.add('effort', [push.userData.mat]);
  const lift = M.arrow(0x4a4e54, 0.007); scene.add(lift); glow.add('big', [lift.userData.mat]);
  const dS = M.dimension(), dB = M.dimension(); scene.add(dS, dB); glow.add('dsmall', [dS.userData.mat]); glow.add('dbig', [dB.userData.mat]);
  const note = strong => { const l = ctx.label('', V(0, 0, 0), strong ? { cls: 'hi' } : {}); return { l, t: M.liveText(l) }; };
  const lF = note(true), lW = note(false), l1 = note(false), l2 = note(false), lP = note(false), lR = note(false);
  let tt = 0, lastSp = 0, ballLift = 0;

  const pose = dt => {
    const st = state();
    if (st.d1 + '/' + st.d2 !== built) build(st.d1, st.d2);
    const rest1 = 0.3, rest2 = 0.08;
    const y1 = rest1 - st.sp * MM, y2 = rest2 + st.rise * MM;
    C.p1.position.set(X1, y1, 0); C.p2.position.set(X2, y2, 0);
    C.oil1.scale.y = y1 - BASE; C.oil1.position.y = (y1 + BASE) / 2;
    C.oil2.scale.y = y2 - BASE; C.oil2.position.y = (y2 + BASE) / 2;
    const Fo = st.F * (st.d2 / st.d1) ** 2;
    // the ball lifts off its seat while the small piston is going down, and drops back on the return
    const down = st.sp > lastSp + 1e-4; lastSp = st.sp;
    ballLift += ((down ? 1 : 0) - ballLift) * Math.min(1, dt * 12);
    ball.position.set((X1 + X2) / 2 - 0.008, BASE * 0.45 + 0.004 * ballLift, 0.086);
    const area = Math.PI * (st.d1 / 2) ** 2, kPa = st.F / area * 1000;
    needle.rotation.z = Math.PI * 0.75 - Math.min(1, kPa / 6000) * Math.PI * 1.5;
    const pl = 0.05 + 0.06 * Math.min(1, st.F / 500);
    push.userData.set(pl); push.position.set(X1, y1 + 0.21 + pl, 0);
    lF.t('Push ' + st.F + ' N'); lF.l.position.set(X1 + 0.04, y1 + 0.24 + pl * 0.6, 0);
    lift.userData.set(0.1); lift.position.set(X2 + C.r2 + 0.06, y2 + 0.3, 0);
    lW.t('Lifts ' + (+Fo.toFixed(0)) + ' N'); lW.l.position.set(X2 + C.r2 + 0.09, y2 + 0.38, 0);
    dS.userData.set(X1 - C.r1, X1 + C.r1, 0); dS.position.set(0, 0.008, 0.15);
    dB.userData.set(X2 - C.r2, X2 + C.r2, 0); dB.position.set(0, 0.008, 0.15);
    l1.t(st.d1 + ' mm across'); l1.l.position.set(X1, 0.0, 0.17);
    l2.t(st.d2 + ' mm across'); l2.l.position.set(X2, 0.0, 0.17);
    lP.t(Math.round(kPa) + ' kPa'); lP.l.position.set((X1 + X2) / 2 + 0.06, BASE + 0.08, 0.1);
    lR.t(st.strokes + (st.strokes === 1 ? ' stroke · risen ' : ' strokes · risen ') + (+(st.strokes * st.per).toFixed(2)) + ' mm'); lR.l.position.set(X2 + C.r2 + 0.09, y2 + 0.12, 0.05);
  };
  pose(0);
  return {
    camera: { pos: [0.04, 0.58, 1.3], target: [-0.04, 0.27, 0], fov: 38 },
    minDistance: 0.25,
    ...(ctx.opts && ctx.opts.state ? {} : { modes: [{ id: 'page', label: '20 and 80 mm' }, { id: 'ex11', label: 'Worked example 11' }], setMode(id) { setOwn(id); pose(0); } }),
    update(dt) { tt += dt; pose(dt); glow.update(glowNames(), tt); },
    info: {},
  };
}
