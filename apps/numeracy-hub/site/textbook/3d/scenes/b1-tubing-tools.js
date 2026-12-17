// Three hand operations on soft copper, each with its real tool.
// Cut: the tube cutter rides on two rollers while its wheel scores a groove. The feed knob is tightened a little at the
//   start of each turn, the groove deepens, and the tube parts with a burr turned in at the cut, which is reamed off.
// Flare: the flare nut goes on first. The tube is clamped in the flaring bar at the set height, and the yoke's 45 degree
//   cone is screwed down to roll the end out against the bar's bevel into a flare that seals metal to metal.
// Swage: a stepped punch is driven into the end to expand it into a socket, and the mating tube slides in so the overlap
//   equals the socket depth, ready for one brazed joint.
import * as L from '../lab.js';

export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const ease = x => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
  const clamp01 = x => Math.min(1, Math.max(0, x));
  const bench = P.box(0.9, 0.04, 0.5, m.charcoal, 0.006); bench.position.y = 0.02; scene.add(bench);
  const TR = 0.016, TW = 0.0018;                                   // tube outside radius and wall
  const lathe = (poly, seg = 72) => new THREE.LatheGeometry(poly.map(([y, r]) => new THREE.Vector2(r, y)), seg);
  const paintRed = new THREE.MeshPhysicalMaterial({ color: 0xc8202a, metalness: 0.2, roughness: 0.36, clearcoat: 0.8, clearcoatRoughness: 0.18 });
  const steel = new THREE.MeshPhysicalMaterial({ color: 0x8d949c, metalness: 0.9, roughness: 0.28, clearcoat: 0.25 });
  const dark = new THREE.MeshPhysicalMaterial({ color: 0x2c3036, metalness: 0.6, roughness: 0.4 });
  const copperIn = m.copper.clone(); copperIn.side = THREE.DoubleSide;
  const labels = { cut: [], flare: [], swage: [] };
  const Lb = (mode, t, p, cls) => { const l = ctx.label(t, V(...p), cls ? { cls } : {}); labels[mode].push(l); return l; };

  // =============================================================== CUT
  const cut = new THREE.Group(); scene.add(cut);
  const Y = 0.14, LEN = 0.2, W = 0.0042;
  // one tube half in (axial, radius), axial from -LEN to 0, with the groove at the cut end and the burr turned inward
  const halfProfile = d => {
    const xs = [-LEN, -W, -0.75 * W, -0.5 * W, -0.25 * W, 0];
    const burr = 0.0011 * clamp01(d / TW);
    const out = xs.map(x => [x, x <= -W ? TR : TR - d * (1 + x / W)]);
    const inn = xs.slice().reverse().map(x => [x, x <= -W ? TR - TW : TR - TW - burr * (1 + x / W)]);
    return out.concat(inn);
  };
  const halfGeo = mirror => {
    const prof = d => { const p = halfProfile(d); return mirror ? p.map(([x, r]) => [-x, r]).reverse() : p; };
    const g = lathe(prof(0), 96);
    g.morphAttributes.position = [lathe(prof(TW), 96).attributes.position];
    return g;
  };
  const tubeAxis = new THREE.Group(); tubeAxis.position.set(0, Y, 0); tubeAxis.rotation.z = -Math.PI / 2; cut.add(tubeAxis);
  const leftHalf = new THREE.Mesh(halfGeo(false), copperIn); leftHalf.morphTargetInfluences = [0]; tubeAxis.add(leftHalf);
  const rightHalf = new THREE.Mesh(halfGeo(true), copperIn); rightHalf.morphTargetInfluences = [0]; tubeAxis.add(rightHalf);
  const mark = new THREE.Mesh(new THREE.TorusGeometry(TR + 0.0002, 0.0004, 6, 64), new THREE.MeshStandardMaterial({ color: 0x15110e }));
  mark.rotation.y = Math.PI / 2; mark.position.set(0.0055, Y, 0); cut.add(mark);
  [-0.17, 0.17].forEach(x => { const vb = P.box(0.03, Y - TR - 0.04, 0.05, m.charcoal, 0.004); vb.position.set(x, 0.04 + (Y - TR - 0.04) / 2, 0); cut.add(vb); });

  // the cutter, built in its own frame with the tube along x
  const cutter = new THREE.Group(); cutter.position.set(0, Y, 0); cut.add(cutter);
  const RR = 0.0062, RW = 0.0115, RA = 0.72;                       // roller radius, wheel radius, roller angle from straight down
  const frameShape = new THREE.Shape();
  const fy0 = -TR - 2 * RR - 0.006, fy1 = TR + RW + 0.03, fz = 0.03;
  frameShape.moveTo(-fz, fy0 + 0.008); frameShape.quadraticCurveTo(-fz, fy0, -fz + 0.008, fy0); frameShape.lineTo(fz - 0.008, fy0);
  frameShape.quadraticCurveTo(fz, fy0, fz, fy0 + 0.008); frameShape.lineTo(fz, fy1 - 0.006); frameShape.quadraticCurveTo(fz, fy1, fz - 0.006, fy1);
  frameShape.lineTo(-fz + 0.006, fy1); frameShape.quadraticCurveTo(-fz, fy1, -fz, fy1 - 0.006); frameShape.closePath();
  const win = new THREE.Path(); const wz = 0.019, wy0 = fy0 + 0.006, wy1 = fy1 - 0.007;
  win.moveTo(-wz, wy0 + 0.01); win.quadraticCurveTo(-wz, wy0, -wz + 0.01, wy0); win.lineTo(wz - 0.01, wy0); win.quadraticCurveTo(wz, wy0, wz, wy0 + 0.01);
  win.lineTo(wz, wy1); win.lineTo(-wz, wy1); win.closePath(); frameShape.holes.push(win);
  const frame = L.extrude(frameShape, 0.022, paintRed, { bevel: 0.0015 }); frame.rotation.y = Math.PI / 2; cutter.add(frame);
  [-1, 1].forEach(s => {
    const a = s * RA, rc = TR + RR;
    const roller = P.cyl(RR, 0.02, m.chrome, 32); roller.rotation.z = Math.PI / 2; roller.position.set(0, -rc * Math.cos(a), rc * Math.sin(a)); cutter.add(roller);
    const axle = P.cyl(0.0018, 0.03, steel, 12); axle.rotation.z = Math.PI / 2; axle.position.copy(roller.position); cutter.add(axle);
  });
  const slide = new THREE.Group(); cutter.add(slide);
  const wheel = new THREE.Mesh(new THREE.LatheGeometry([[0.003, -0.0016], [RW - 0.0032, -0.0016], [RW, 0], [RW - 0.0032, 0.0016], [0.003, 0.0016]].map(([r, y]) => new THREE.Vector2(r, y)), 64), m.chrome);
  wheel.rotation.z = Math.PI / 2; slide.add(wheel);
  const hub = P.cyl(0.0035, 0.012, steel, 16); hub.rotation.z = Math.PI / 2; slide.add(hub);
  const cheeks = [-1, 1].map(s => { const cheek = P.box(0.003, 0.018, 0.012, paintRed, 0.001); cheek.position.x = s * 0.0042; slide.add(cheek); return cheek; });
  const block = P.box(0.014, 0.008, 0.026, paintRed, 0.0015); block.position.y = 0.019; slide.add(block);
  const screw = P.cyl(0.0032, 0.05, m.chrome, 20); slide.add(screw);
  const knob = new THREE.Group(); slide.add(knob);
  const knobBody = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0125, 0.016, 28, 1), new THREE.MeshPhysicalMaterial({ color: 0x1b1c1f, roughness: 0.55, flatShading: true }));
  knob.add(knobBody);
  const cap = P.cyl(0.006, 0.0035, m.chrome, 20); cap.position.y = 0.0095; knob.add(cap);
  const reamer = new THREE.Mesh(new THREE.ConeGeometry(0.004, 0.022, 3), m.chrome); reamer.rotation.x = Math.PI / 2; reamer.position.set(0, fy1 - 0.012, -fz - 0.006); cutter.add(reamer);

  let depth = -0.003;
  const placeSlide = () => {
    const wy = TR + RW - Math.max(depth, -0.003);
    wheel.position.y = hub.position.y = wy;
    block.position.y = wy + 0.019; cheeks.forEach(c => (c.position.y = wy + 0.007));
    const sb = wy + 0.023, st = fy1 + 0.016;                                // screw from the slide block up through the frame to the knob
    screw.position.y = (sb + st) / 2; screw.scale.y = (st - sb) / 0.05;
    knob.position.y = st + 0.008;
  };
  const cutState = Lb('cut', '', [-0.07, Y + 0.075, 0], 'hi');
  const pin = (l, parent, x, y, z) => { parent.add(l); l.position.set(x, y, z); return l; };   // labels that ride on the moving cutter
  pin(Lb('cut', 'cutting wheel', [0, 0, 0]), block, 0.012, -0.019 + RW * 0.6, 0);
  pin(Lb('cut', 'rollers', [0, 0, 0]), cutter, 0.012, -TR - RR - 0.004, 0);
  pin(Lb('cut', 'feed knob', [0, 0, 0]), knob, 0, 0.01, 0);
  const burrLab = Lb('cut', 'burr turned in at the cut: ream it off, tube end down', [0.035, Y - 0.04, 0.02], 'lo');
  const poseCut = c => {
    // c: 0-1 bring the wheel down, 1-8 four turns with a feed at the start of each, 8-9 part, 9-11 hold
    const turnLen = 1.75, k = Math.floor(clamp01((c - 1) / 7) * 4 - 1e-6);
    let d = -0.003 + 0.003 * ease(c);
    const turns = clamp01((c - 1) / 7) * 4;
    if (c >= 1) d = TW * (Math.floor(turns) + ease((turns % 1) / 0.18)) / 4;
    if (c >= 8) d = TW;
    depth = d;
    const groove = clamp01(d / TW);
    leftHalf.morphTargetInfluences[0] = rightHalf.morphTargetInfluences[0] = groove;
    const ang = c < 1 ? 0 : Math.min(turns, 4) * Math.PI * 2;
    cutter.rotation.x = -ang;
    wheel.rotation.x = ang * TR / RW;
    knob.rotation.y = (c < 1 ? ease(c) : 1 + Math.floor(turns) + ease((turns % 1) / 0.18)) * 1.6;
    const part = ease((c - 8) / 0.8);
    rightHalf.position.y = 0.035 * part;                                    // lathe y is the tube axis
    cutter.position.x = 0.035 * part;
    mark.visible = groove < 0.05;
    placeSlide();
    burrLab.visible = c > 8.5;
    cutState.setText(c < 1 ? 'Wheel on the mark, tighten until it just bites'
      : c < 8 ? `Turn ${Math.min(4, k + 1)} of 4: tighten a little each turn`
      : 'Parted. Too much pressure flattens the tube and raises a bigger burr');
  };

  // =============================================================== FLARE and SWAGE share the bar and yoke
  const rig = new THREE.Group(); scene.add(rig);
  const YB = 0.17, BH = 0.034, BD = 0.026, BL = 0.13, CS = 0.0045;      // bar top, height, half depth, half length, bevel
  const holes = [[-0.095, 0.0055], [-0.055, 0.009], [0, TR + 0.0002], [0.058, 0.021], [0.1, 0.012]];
  const barShape = (rExtra) => {
    const s = new THREE.Shape(); s.moveTo(-BL, 0);
    for (const [xc, r0] of holes) { const r = xc === 0 ? r0 + rExtra : r0; s.lineTo(xc - r, 0); s.absarc(xc, 0, r, Math.PI, 0, true); }
    s.lineTo(BL, 0); s.lineTo(BL, BD); s.lineTo(-BL, BD); s.closePath(); return s;
  };
  [1, -1].forEach(sz => {
    const lower = L.extrude(barShape(0), BH - CS, steel, { bevel: 0.0008 }); lower.rotation.x = Math.PI / 2; lower.scale.y = sz; lower.position.y = YB - CS - (BH - CS) / 2; rig.add(lower);
    const upper = L.extrude(barShape(CS), CS, steel); upper.rotation.x = Math.PI / 2; upper.scale.y = sz; upper.position.y = YB - CS / 2; rig.add(upper);
  });
  const bevel = new THREE.Mesh(lathe([[YB - CS, TR + 0.0002], [YB, TR + 0.0002 + CS]], 64), new THREE.MeshPhysicalMaterial({ color: 0x9aa1a9, metalness: 0.9, roughness: 0.22, side: THREE.DoubleSide }));
  rig.add(bevel);
  [-1, 1].forEach(s => {
    const bolt = P.cyl(0.004, 2 * BD + 0.03, m.chrome, 16); bolt.rotation.x = Math.PI / 2; bolt.position.set(s * (BL - 0.012), YB - BH / 2, 0); rig.add(bolt);
    const wing = new THREE.Group(); wing.position.set(s * (BL - 0.012), YB - BH / 2, BD + 0.012); rig.add(wing);
    const hubw = P.cyl(0.007, 0.01, m.brass, 16); hubw.rotation.x = Math.PI / 2; wing.add(hubw);
    [-1, 1].forEach(t => { const w = P.box(0.012, 0.016, 0.004, m.brass, 0.002); w.position.set(t * 0.011, 0.004, 0); w.rotation.z = -t * 0.3; wing.add(w); });
  });
  [-1, 1].forEach(s => { const blk = P.box(0.03, YB - BH - 0.04, 0.05, m.charcoal, 0.004); blk.position.set(s * 0.085, 0.04 + (YB - BH - 0.04) / 2, 0); rig.add(blk); });
  // yoke: an inverted U across the bar, hooked under its edges
  const YT = YB + 0.07, YW = 0.034;
  const yokeShape = new THREE.Shape();
  yokeShape.moveTo(-YW, YB - BH - 0.008); yokeShape.lineTo(-BD + 0.004, YB - BH - 0.008); yokeShape.lineTo(-BD + 0.004, YB - BH - 0.002);
  yokeShape.lineTo(-YW + 0.007, YB - BH - 0.002); yokeShape.lineTo(-YW + 0.007, YT - 0.012); yokeShape.lineTo(YW - 0.007, YT - 0.012);
  yokeShape.lineTo(YW - 0.007, YB - BH - 0.002); yokeShape.lineTo(BD - 0.004, YB - BH - 0.002); yokeShape.lineTo(BD - 0.004, YB - BH - 0.008);
  yokeShape.lineTo(YW, YB - BH - 0.008); yokeShape.lineTo(YW, YT - 0.01); yokeShape.quadraticCurveTo(YW, YT, YW - 0.01, YT);
  yokeShape.lineTo(-YW + 0.01, YT); yokeShape.quadraticCurveTo(-YW, YT, -YW, YT - 0.01); yokeShape.closePath();
  const yokeG = new THREE.Group(); rig.add(yokeG);                         // yoke and screw lift off together
  const yoke = L.extrude(yokeShape, 0.02, paintRed, { bevel: 0.0012 }); yoke.rotation.y = Math.PI / 2; yokeG.add(yoke);
  // feed screw with T handle, carrying either the flare cone or the swage punch
  const feed = new THREE.Group(); yokeG.add(feed);
  const fscrew = P.cyl(0.0045, 0.09, m.chrome, 20); fscrew.position.y = 0.045; feed.add(fscrew);
  for (let i = 0; i < 14; i++) { const th = new THREE.Mesh(new THREE.TorusGeometry(0.0046, 0.0008, 6, 24), m.chrome); th.rotation.x = Math.PI / 2; th.position.y = 0.012 + i * 0.0045; feed.add(th); }
  const tbar = P.cyl(0.0035, 0.07, steel, 16); tbar.rotation.z = Math.PI / 2; tbar.position.y = 0.092; feed.add(tbar);
  [-1, 1].forEach(s => { const k = P.cyl(0.006, 0.012, new THREE.MeshPhysicalMaterial({ color: 0x1b1c1f, roughness: 0.5 }), 20); k.rotation.z = Math.PI / 2; k.position.set(s * 0.038, 0.092, 0); feed.add(k); });
  const coneRmax = TR + 0.008;
  const cone = new THREE.Mesh(lathe([[0, 0], [coneRmax, coneRmax], [coneRmax + 0.006, coneRmax], [coneRmax + 0.012, 0.007]], 64), m.chrome);
  feed.add(cone);
  const punch = new THREE.Mesh(lathe([[0, 0], [0.006, TR - TW - 0.0004], [0.0062, TR - TW - 0.0004], [0.0102, TR + 0.0002], [0.04, TR + 0.0002], [0.041, TR + 0.006], [0.05, TR + 0.006], [0.054, 0.006], [0.07, 0.006]].map(([y, r]) => [y, r]), 64), steel);
  feed.add(punch);
  // the vertical tube in the bar
  const VT = 0.11;                                                         // length below the bar top
  const flareTube = new THREE.Mesh(new THREE.BufferGeometry(), copperIn); rig.add(flareTube);
  const nut = P.hexNut(0.021, 0.018, m.brass); nut.position.y = YB - BH - 0.045; rig.add(nut);
  const nutCone = new THREE.Mesh(lathe([[-0.009, TR + 0.0004], [0.009, TR + 0.0004]], 32), m.brass); nutCone.position.y = nut.position.y; rig.add(nutCone);
  const swTube = new THREE.Mesh(new THREE.BufferGeometry(), copperIn); rig.add(swTube);
  const mate = new THREE.Mesh(lathe([[0, TR - TW], [0.12, TR - TW], [0.12, TR], [0, TR]], 64), copperIn); rig.add(mate);
  const SD = 0.026;                                                        // socket depth
  const band = new THREE.Mesh(new THREE.CylinderGeometry(TR + TW + 0.0016, TR + TW + 0.0016, SD, 64, 1, true), new THREE.MeshBasicMaterial({ color: 0xffbc00, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
  rig.add(band);

  let flareKey = -1, swKey = -1;
  const flareGeo = f => {
    const y0 = YB - CS, sTop = CS + 0.0025, th = f * Math.PI / 4, n = 18;
    const out = [[YB - VT, TR]], inn = [];
    for (let i = 0; i <= n; i++) { const s = (sTop * i) / n; out.push([y0 + s * Math.cos(th), TR + s * Math.sin(th)]); }
    for (let i = n; i >= 0; i--) { const s = (sTop * i) / n; inn.push([y0 + s * Math.cos(th), TR - TW + s * Math.sin(th)]); }
    inn.push([YB - VT, TR - TW]);
    return lathe(out.concat(inn), 72);
  };
  const swGeo = e => {
    const yTop = YB + SD, R2 = TR + 0.0002 + TW, taper = 0.004, yE = yTop - e;
    const pts = [[YB - VT, TR], [yE - taper, TR], [yE, e > 0 ? R2 : TR], [yTop, e > 0 ? R2 : TR], [yTop, (e > 0 ? R2 : TR) - TW], [yE, (e > 0 ? R2 : TR) - TW], [yE - taper, TR - TW], [YB - VT, TR - TW]];
    return lathe(pts, 72);
  };
  const flState = Lb('flare', '', [-0.05, YB + 0.07, 0], 'hi');
  Lb('flare', '45 degree flare face', [0.03, YB + 0.008, 0.02]);
  Lb('flare', 'flare nut, slipped on first', [0.03, YB - BH - 0.045, 0.02], 'lo');
  Lb('flare', 'flaring bar, tube at the set height', [-0.09, YB - 0.012, 0.03]);
  const yokeLabF = Lb('flare', 'yoke and 45 degree cone', [0.045, YB + 0.05, 0]);
  const swState = Lb('swage', '', [-0.07, YB + 0.085, 0], 'hi');
  const yokeLabS = Lb('swage', 'stepped swage punch', [0.04, YB + 0.05, 0]);
  const ovLab = Lb('swage', 'overlap = socket depth', [0.03, YB + SD / 2, 0.02], 'lo');
  Lb('swage', 'soft (annealed) tube only', [-0.09, YB - 0.012, 0.03]);

  const poseFlare = c => {
    // 0-1 cone over the tube, 1-5 screw down, 5-6.5 back off and lift the yoke away, 6.5-9 hold the finished flare
    const f = ease((c - 1) / 4);
    const key = Math.round(f * 200);
    if (key !== flareKey) { flareKey = key; flareTube.geometry.dispose(); flareTube.geometry = flareGeo(f); }
    const yTop0 = YB + 0.0025, tip0 = yTop0 - (TR - TW), tip1 = YB - CS - (TR - TW);
    const back = ease((c - 5) / 0.6);
    const tip = tip0 + 0.012 * (1 - ease(c)) - f * (tip0 - tip1) + 0.012 * back;
    feed.position.y = tip; feed.rotation.y = -f * 18 + back * 3;
    yokeG.position.y = 0.16 * ease((c - 5.6) / 0.9); yokeG.visible = yokeLabF.visible = c < 6.6;
    flState.setText(c < 1 ? 'A drop of refrigeration oil on the cone' : c < 5 ? 'Turn the yoke down to roll the end out to 45 degrees' : 'Smooth, concentric, no cracks: it seals metal to metal');
  };
  const poseSwage = c => {
    // 0-5 punch driven in, 5-6.5 punch out, 6.5-9 mating tube slides in, 9-12 hold
    const pin = ease(c / 5) * (1 - ease((c - 5) / 1.5));
    const reach = SD + 0.0102;
    const e = Math.max(0, Math.min(SD, (c < 5 ? ease(c / 5) * reach : reach) - 0.0102));
    const key = Math.round(e * 4000);
    if (key !== swKey) { swKey = key; swTube.geometry.dispose(); swTube.geometry = swGeo(e); }
    const yTop = YB + SD;
    feed.position.y = yTop + 0.006 - pin * (reach + 0.006); feed.rotation.y = -pin * 14;
    yokeG.position.y = 0.18 * ease((c - 5.6) / 0.8); yokeG.visible = yokeLabS.visible = c < 6.5;
    const drop = ease((c - 6.5) / 2.5);
    mate.visible = c > 6.4; mate.position.y = yTop - SD + 0.07 * (1 - drop);
    band.visible = ovLab.visible = c > 9; band.position.y = yTop - SD / 2;
    swState.setText(c < 5 ? 'Drive the punch in to expand the end' : c < 6.5 ? 'Withdraw the punch: the end is now a socket' : c < 9 ? 'The other tube slides in' : 'One brazed joint, with no coupling fitting');
  };

  // =============================================================== modes
  let mode = 'cut', tt = 0, t0 = 0, want = null, moveT = 0;
  const OFF = { cut: 0.9, flare: 6.5, swage: 9 };
  const VIEWS = { cut: { pos: V(0.24, 0.23, 0.2), target: V(0.0, 0.15, 0) }, flare: { pos: V(0.13, 0.3, 0.24), target: V(0, 0.16, 0) }, swage: { pos: V(0.17, 0.31, 0.36), target: V(0, 0.18, 0) } };
  const setMode = id => {
    mode = id; t0 = tt; want = VIEWS[id]; moveT = 1.2;
    cut.visible = id === 'cut'; rig.visible = id !== 'cut';
    cone.visible = flareTube.visible = nut.visible = nutCone.visible = id === 'flare';
    punch.visible = swTube.visible = id === 'swage'; mate.visible = band.visible = false;
    for (const k of Object.keys(labels)) labels[k].forEach(l => (l.visible = k === id));
    pose();
  };
  const pose = () => {
    const c = tt - t0 + OFF[mode];
    if (mode === 'cut') poseCut(c % 11);
    else if (mode === 'flare') poseFlare(c % 9);
    else poseSwage(c % 12);
  };
  const S = {
    camera: { pos: VIEWS.cut.pos.toArray(), target: VIEWS.cut.target.toArray(), fov: 34 },
    minDistance: 0.12,
    modes: [{ id: 'cut', label: '1 Cut' }, { id: 'flare', label: '2 Flare' }, { id: 'swage', label: '3 Swage' }],
    setMode,
    phase(t) { tt = t; pose(); },
    update(dt) {
      tt += dt; pose();
      if (moveT > 0 && want) { const k = 1 - Math.pow(0.0015, dt); camera.position.lerp(want.pos, k); controls.target.lerp(want.target, k); moveT -= dt * 0.8; }
    },
    settle() { if (want) { camera.position.copy(want.pos); controls.target.copy(want.target); } },
    info: {},
  };
  setMode('cut'); want = null;
  return S;
}
