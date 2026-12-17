// Low voltage wiring for a heat pump thermostat, on the same trainer board as the split system figure. The 24 V
// transformer feeds R. The thermostat switches R to G (indoor fan relay), Y (outdoor contactor coil), O/B (reversing
// valve solenoid) and W (auxiliary heat relay), and every coil returns on C. This board is wired for an O type valve:
// the solenoid is energized in cooling and drops out in heating. The reversing valve is shown cut open, so the slide
// can be seen moving and the hot gas going to the outdoor coil in cooling and to the indoor coil in heating.
// Cable colours follow the common convention: R red, C blue, G green, Y yellow, O/B orange, W white.
import * as E from '../eparts.js';

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0.012) => new THREE.Vector3(x, y, z);
  const phys = o => new THREE.MeshPhysicalMaterial(o);
  const m = P.mats();

  const brd = E.board(1.7, 0.95, ['HEAT PUMP THERMOSTAT WIRING', '24 V control, O type reversing valve, auxiliary heat']);
  brd.position.y = 0.48; scene.add(brd);
  const root = new THREE.Group(); scene.add(root);
  const segs = [];
  const C = { R: E.WIRE.red, C: E.WIRE.blue, G: E.WIRE.green, Y: E.WIRE.yellow, O: 0xff7a1a, W: E.WIRE.white };
  const run = (pts, color, z = 0.012) => { const w = E.wire(pts.map(p => V(p[0], p[1], p[2] ?? z)), color, 0.0032); root.add(w); const s = { curve: w.userData.curve, amps: 0 }; segs.push(s); return s; };
  const bridge = pts => { const s = { curve: P.polyCurve(pts.map(p => V(...p))), amps: 0 }; segs.push(s); return s; };
  const put = (o, x, y, z = 0) => { o.position.set(x, y, z); root.add(o); return o; };
  const L = (t, q, cls) => ctx.label(t, V(...q), { cls });

  // ---------------------------------------------------------------- thermostat with a six terminal subbase
  const tx = -0.62, ty = 0.6;
  put(P.box(0.15, 0.13, 0.03, phys({ color: 0xf4f3ef, roughness: 0.35, clearcoat: 0.6 }), 0.012), tx, ty + 0.03, 0.015);
  put(P.box(0.09, 0.05, 0.004, new THREE.MeshStandardMaterial({ color: 0x10161c, emissive: 0x0a1a2a, roughness: 0.2 }), 0.004), tx, ty + 0.045, 0.031);
  put(P.box(0.19, 0.04, 0.012, m.whitePlastic, 0.004), tx, ty - 0.07, 0.006);
  const keys = ['R', 'C', 'G', 'Y', 'O', 'W'];
  const tT = {}; keys.forEach((k, i) => { tT[k] = [tx - 0.075 + i * 0.03, ty - 0.07]; put(E.terminal(), tT[k][0], tT[k][1], 0.012); });
  const disp = L('', [-0.25, 1.06, 0.05], 'hi');
  L('Subbase: R C G Y O/B W', [tx, ty - 0.12, 0.03]);

  // ---------------------------------------------------------------- air handler control board
  const bx = 0.0, by = 0.56;
  put(P.box(0.44, 0.3, 0.01, phys({ color: 0x1d5a34, roughness: 0.5, clearcoat: 0.5 }), 0.004), bx, by, 0.005);
  put(P.box(0.32, 0.04, 0.016, m.plastic, 0.004), bx, by + 0.11, 0.018);
  const bT = {}; keys.forEach((k, i) => { bT[k] = [bx - 0.125 + i * 0.05, by + 0.11]; put(E.terminal(), bT[k][0], bT[k][1], 0.026); });
  keys.forEach(k => { const np = P.nameplate([k === 'O' ? 'O/B' : k], 0.022, 0.014); np.position.set(bT[k][0], by + 0.08, 0.027); root.add(np); });
  const xf = new THREE.Group(); put(xf, bx - 0.14, by - 0.04, 0.012);
  xf.add(P.box(0.08, 0.07, 0.04, phys({ color: 0x5a5f66, metalness: 0.7, roughness: 0.45 }), 0.003));
  for (const sx of [-1, 1]) { const cl = P.cyl(0.018, 0.045, phys({ color: sx < 0 ? 0x9a4a22 : 0xb4622c, metalness: 0.8, roughness: 0.35 })); cl.position.set(sx * 0.022, 0, 0.02); xf.add(cl); }
  L('Transformer 120 V : 24 V', [bx - 0.14, by - 0.11, 0.06]);
  const fanRelay = put(E.coil(0.018, 0.026), bx + 0.03, by - 0.03, 0.016);
  const heatRelay = put(E.coil(0.018, 0.026), bx + 0.13, by - 0.03, 0.016);
  L('Fan relay', [bx + 0.03, by - 0.075, 0.05]);
  L('Aux heat relay', [bx + 0.13, by - 0.075, 0.05]);
  const xr = [bx - 0.14 + 0.03, by - 0.04 + 0.035];
  const tr = {};
  tr.R = run([[xr[0], xr[1], 0.04], [xr[0], by + 0.06, 0.03], [bT.R[0], by + 0.06, 0.03], [bT.R[0], bT.R[1], 0.03]], C.R);
  tr.C = run([[bT.C[0], bT.C[1], 0.03], [bT.C[0], by + 0.04, 0.03], [xr[0] - 0.06, by + 0.04, 0.03], [xr[0] - 0.06, xr[1], 0.04]], C.C);
  tr.G = run([[bT.G[0], bT.G[1], 0.03], [bT.G[0], by - 0.03, 0.03], [bx + 0.03 - 0.018, by - 0.03, 0.03]], C.G);
  tr.Gc = bridge([[bx + 0.03 - 0.018, by - 0.03, 0.04], [bx + 0.03 + 0.018, by - 0.03, 0.04]]);
  tr.W = run([[bT.W[0], bT.W[1], 0.03], [bT.W[0], by + 0.02, 0.03], [bx + 0.13, by + 0.02, 0.03], [bx + 0.13, by - 0.012, 0.03]], C.W);
  tr.Wc = bridge([[bx + 0.13, by - 0.012, 0.04], [bx + 0.13, by - 0.048, 0.04]]);
  tr.ret = run([[bx + 0.13, by - 0.048, 0.03], [bx + 0.13, by - 0.12, 0.03], [bx - 0.04, by - 0.12, 0.03], [bx - 0.04, by + 0.03, 0.03], [bT.C[0], by + 0.03, 0.03]], C.C);
  L('Air handler control board', [bx, by + 0.19, 0.04]);

  // ---------------------------------------------------------------- thermostat cable, six wires
  const cab = {};
  keys.forEach((k, i) => { const yy = 0.8 - i * 0.012; cab[k] = run([[tT[k][0], tT[k][1], 0.02], [tT[k][0], yy, 0.02], [bT[k][0], yy, 0.02], [bT[k][0], bT[k][1], 0.03]], C[k]); });
  const sw = {};
  ['G', 'Y', 'O', 'W'].forEach(k => { sw[k] = bridge([[tT.R[0], tT.R[1], 0.03], [tx, ty - 0.03, 0.04], [tT[k][0], tT[k][1], 0.03]]); });
  cab.R.curve = new P.Reversed(cab.R.curve);

  // ---------------------------------------------------------------- outdoor unit: contactor on Y, reversing valve solenoid on O
  const K = put(E.contactor('24 V coil'), 0.56, 0.68); K.scale.setScalar(0.8);
  const Tk = K.userData.terminals;
  const kp = t => [0.56 + Tk[t][0] * 0.8, 0.68 + Tk[t][1] * 0.8];
  const out = {};
  out.Y = run([[bT.Y[0], bT.Y[1], 0.03], [bT.Y[0], 0.87, 0.02], [kp('A1')[0], 0.87, 0.02], [kp('A1')[0], kp('A1')[1], 0.07]], C.Y);
  out.coil = bridge([[kp('A1')[0], kp('A1')[1], 0.08], [0.56, 0.72, 0.09], [kp('A2')[0], kp('A2')[1], 0.08]]);
  out.C = run([[kp('A2')[0], kp('A2')[1], 0.07], [kp('A2')[0], 0.9, 0.02], [bT.C[0] + 0.006, 0.9, 0.02], [bT.C[0] + 0.006, bT.C[1], 0.03]], C.C);
  L('Contactor coil (Y and C)', [0.56, 0.8, 0.1]);
  // reversing valve, cut open, with its pilot solenoid coil
  const RV = P.reversingValve(0.2, 0.026); put(RV, 0.6, 0.36, 0.08);
  scene.updateMatrixWorld(true);
  const cw = RV.userData.coil.getWorldPosition(new THREE.Vector3());
  const rvCoil = { userData: { set: on => { RV.userData.coil.traverse(o => { if (o.material && o.material.emissive) { o.material = o.material.clone(); o.material.emissive.setHex(on ? 0x7a3a00 : 0x000000); } }); } } };
  const ovT = [cw.x - 0.015, cw.y], ocT = [cw.x + 0.015, cw.y];
  out.O = run([[bT.O[0], bT.O[1], 0.03], [bT.O[0], 0.84, 0.02], [0.92, 0.84, 0.02], [0.92, cw.y + 0.08, 0.02], [ovT[0], cw.y + 0.08, 0.05], [ovT[0], ovT[1], cw.z + 0.02]], C.O);
  out.ocoil = bridge([[ovT[0], ovT[1], cw.z + 0.03], [cw.x, cw.y + 0.03, cw.z + 0.04], [ocT[0], ocT[1], cw.z + 0.03]]);
  out.OC = run([[ocT[0], ocT[1], cw.z + 0.02], [ocT[0] + 0.05, cw.y + 0.03, 0.03], [0.95, cw.y + 0.03, 0.02], [0.95, 0.92, 0.02], [bT.C[0] + 0.012, 0.92, 0.02], [bT.C[0] + 0.012, bT.C[1], 0.03]], C.C);
  L('Reversing valve: pilot solenoid on O/B and C, body cut open', [0.6, 0.6, 0.1]);
  // refrigerant stubs on the valve
  scene.updateMatrixWorld(true);
  const A = RV.userData.anchors, w = p => RV.localToWorld(p.clone());
  const stub = (a, dir, len) => { const p0 = w(a), p1 = p0.clone().addScaledVector(dir, len); const t = P.tube([p1, p0], 0.0075, m.copper, { radial: 14 }); root.add(t); return t; };
  const dis = stub(A.discharge, V(0, 1, 0), 0.09), lft = stub(A.left, V(0, -1, 0), 0.09), suc = stub(A.suction, V(0, -1, 0), 0.09), rgt = stub(A.right, V(0, -1, 0), 0.09);
  const rev = t => ({ curve: new P.Reversed(t.userData.curve) });
  const fl = list => { const f = P.flow(list.map(([c, s]) => ({ curve: c.curve || c.userData.curve, state: s, r: 0.006 })), { speed: 0.12, size: 0.004 }); root.add(f); return f; };
  const fCool = fl([[dis, 'hg'], [rev(rgt), 'hg'], [lft, 'lv'], [rev(suc), 'lv']]);
  const fHeat = fl([[dis, 'hg'], [rev(lft), 'hg'], [rgt, 'lv'], [rev(suc), 'lv']]);
  L('from compressor', [w(A.discharge).x, w(A.discharge).y + 0.12, 0.1]);
  L('to indoor coil', [w(A.left).x - 0.03, w(A.left).y - 0.13, 0.1]);
  L('to compressor suction', [w(A.suction).x, w(A.suction).y - 0.17, 0.1]);
  L('to outdoor coil', [w(A.right).x + 0.03, w(A.right).y - 0.13, 0.1]);

  // ---------------------------------------------------------------- loads: blower and aux heat strip
  const bl = put(P.blower({ r: 0.07, w: 0.11 }), -0.2, 0.2, 0.09); bl.rotation.y = Math.PI / 2; bl.scale.setScalar(0.62);
  L('Indoor blower', [-0.2, 0.06, 0.1]);
  const heatMat = phys({ color: 0x8a8f96, metalness: 0.9, roughness: 0.35, emissive: 0x000000 });
  const hp = []; for (let i = 0; i <= 400; i++) { const a = i / 400 * Math.PI * 2 * 18; hp.push(V(0.06 + i / 400 * 0.22, 0.2 + Math.sin(a) * 0.012, 0.05 + Math.cos(a) * 0.012)); }
  root.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hp), 800, 0.0018, 6), heatMat));
  for (const x of [0.05, 0.29]) put(P.box(0.02, 0.05, 0.03, m.whitePlastic, 0.003), x, 0.2, 0.03);
  L('Auxiliary heat strip', [0.17, 0.1, 0.06]);

  const flowG = E.current(segs, { k: 0.35, size: 0.0034, spacing: 0.024 }); root.add(flowG);

  // ---------------------------------------------------------------- modes
  let mode = 'cool', bspeed = 1, heat = 0, slide = -1;
  const apply = () => {
    const g = true, y = mode !== 'off', o = mode === 'cool', wv = mode === 'aux';
    const n = 1 + (y ? 1 : 0) + (o ? 1 : 0) + (wv ? 1 : 0);
    tr.R.amps = cab.R.amps = n; tr.C.amps = 1 + (wv ? 1 : 0);
    sw.G.amps = cab.G.amps = tr.G.amps = tr.Gc.amps = g ? 1 : 0;
    sw.Y.amps = cab.Y.amps = out.Y.amps = out.coil.amps = out.C.amps = y ? 1 : 0;
    sw.O.amps = cab.O.amps = out.O.amps = out.ocoil.amps = out.OC.amps = o ? 1 : 0;
    sw.W.amps = cab.W.amps = tr.W.amps = tr.Wc.amps = wv ? 1 : 0;
    tr.ret.amps = 1 + (wv ? 1 : 0);
    cab.C.amps = 0;
    fanRelay.userData.set(g); heatRelay.userData.set(wv); K.userData.set(y); rvCoil.userData.set(o);
    fCool.visible = o; fHeat.visible = !o;
    disp.setText(mode === 'cool' ? 'COOL: R to Y, G and O. The valve shifts, hot gas goes to the outdoor coil'
      : mode === 'heat' ? 'HEAT: R to Y and G. O is off, the valve rests, hot gas goes to the indoor coil'
        : 'HEAT with AUX: R to Y, G and W. The heat pump runs and the strip adds heat');
  };
  apply();
  L('B type thermostats energize the valve in heating instead. Read the wiring diagram.', [0.25, 0.0, 0.05], 'lo');

  return {
    camera: { pos: [0.2, 0.6, 1.95], target: [0.08, 0.5, 0], fov: 38 },
    modes: [{ id: 'cool', label: 'Cool (O on)' }, { id: 'heat', label: 'Heat (O off)' }, { id: 'aux', label: 'Heat with aux' }],
    setMode(id) { mode = id; apply(); },
    legend: [[E.AMP, '24 V control current'], [C.R, 'R'], [C.C, 'C'], [C.G, 'G'], [C.Y, 'Y'], [C.O, 'O/B'], [0xbdbdbd, 'W']],
    update(dt) {
      const o = mode === 'cool', wv = mode === 'aux';
      bspeed += (1 - bspeed) * Math.min(1, dt * 1.5);
      heat += ((wv ? 1 : 0) - heat) * Math.min(1, dt * 0.8);
      slide += ((o ? -1 : 1) - slide) * Math.min(1, dt * 2.5);
      RV.userData.setSlide(slide, true);
      bl.userData.spin(dt, 900 * bspeed);
      heatMat.emissive.setRGB(heat * 1.0, heat * 0.22, 0);
      flowG.userData.update(dt); fCool.userData.update(dt); fHeat.userData.update(dt);
    },
    settle() { heat = mode === 'aux' ? 1 : 0; slide = mode === 'cool' ? -1 : 1; RV.userData.setSlide(slide, true); },
    info: {},
  };
}
