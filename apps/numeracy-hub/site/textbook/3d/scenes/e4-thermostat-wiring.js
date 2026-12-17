// Low voltage thermostat wiring for a split system with electric heat.
// The 24 V transformer secondary feeds R. The thermostat connects R to G (indoor fan relay), Y (outdoor
// contactor coil) or W (heat relay). Every coil returns on C to the other side of the transformer.
// Cable colours follow the common convention: R red, C blue, G green, Y yellow, W white.
import * as E from '../eparts.js';

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0.012) => new THREE.Vector3(x, y, z);
  const phys = o => new THREE.MeshPhysicalMaterial(o);
  const m = P.mats();

  const brd = E.board(1.6, 0.95, ['THERMOSTAT WIRING', '24 V control, split system with electric heat']);
  brd.position.y = 0.48; scene.add(brd);
  const root = new THREE.Group(); scene.add(root);
  const segs = [];
  const C = { R: E.WIRE.red, C: E.WIRE.blue, G: E.WIRE.green, Y: E.WIRE.yellow, W: E.WIRE.white };
  const run = (pts, color, z = 0.012) => {
    const w = E.wire(pts.map(p => V(p[0], p[1], p[2] ?? z)), color, 0.0032); root.add(w);
    const s = { curve: w.userData.curve, amps: 0 }; segs.push(s); return s;
  };
  const bridge = pts => { const s = { curve: P.polyCurve(pts.map(p => V(...p))), amps: 0 }; segs.push(s); return s; };
  const put = (o, x, y, z = 0) => { o.position.set(x, y, z); root.add(o); return o; };
  const L = (t, q, cls) => ctx.label(t, V(...q), { cls });

  // ---------------------------------------------------------------- thermostat on the wall
  const tx = -0.58, ty = 0.6;
  const ts = put(P.box(0.13, 0.13, 0.03, phys({ color: 0xf4f3ef, roughness: 0.35, clearcoat: 0.6 }), 0.012), tx, ty + 0.03, 0.015);
  const scr = put(P.box(0.08, 0.05, 0.004, new THREE.MeshStandardMaterial({ color: 0x10161c, emissive: 0x0a1a2a, roughness: 0.2 }), 0.004), tx, ty + 0.045, 0.031);
  const sub = put(P.box(0.15, 0.04, 0.012, m.whitePlastic, 0.004), tx, ty - 0.07, 0.006);
  const keys = ['R', 'C', 'G', 'Y', 'W'];
  const tT = {}; keys.forEach((k, i) => { tT[k] = [tx - 0.06 + i * 0.03, ty - 0.07]; put(E.terminal(), tT[k][0], tT[k][1], 0.012); });
  const disp = L('', [tx, ty + 0.13, 0.05], 'hi');
  L('Thermostat subbase: R C G Y W', [tx, ty - 0.12, 0.03]);

  // ---------------------------------------------------------------- air handler control board
  const bx = 0.02, by = 0.56;
  put(P.box(0.4, 0.3, 0.01, phys({ color: 0x1d5a34, roughness: 0.5, clearcoat: 0.5 }), 0.004), bx, by, 0.005);
  const strip = put(P.box(0.26, 0.04, 0.016, m.plastic, 0.004), bx, by + 0.11, 0.018);
  const bT = {}; keys.forEach((k, i) => { bT[k] = [bx - 0.1 + i * 0.05, by + 0.11]; put(E.terminal(), bT[k][0], bT[k][1], 0.026); });
  keys.forEach(k => { const np = P.nameplate([k], 0.02, 0.014); np.position.set(bT[k][0], by + 0.08, 0.027); root.add(np); });
  // transformer: laminated core with two coils
  const xf = new THREE.Group(); put(xf, bx - 0.12, by - 0.04, 0.012);
  xf.add(P.box(0.08, 0.07, 0.04, phys({ color: 0x5a5f66, metalness: 0.7, roughness: 0.45 }), 0.003));
  for (const sx of [-1, 1]) { const cl = P.cyl(0.018, 0.045, phys({ color: sx < 0 ? 0x9a4a22 : 0xb4622c, metalness: 0.8, roughness: 0.35 })); cl.position.set(sx * 0.022, 0, 0.02); xf.add(cl); }
  L('Transformer 120 V : 24 V', [bx - 0.12, by - 0.11, 0.06]);
  const fanRelay = put(E.coil(0.018, 0.026), bx + 0.03, by - 0.03, 0.016);
  const heatRelay = put(E.coil(0.018, 0.026), bx + 0.12, by - 0.03, 0.016);
  L('Fan relay', [bx + 0.03, by - 0.075, 0.05]);
  L('Heat relay', [bx + 0.12, by - 0.075, 0.05]);
  // board traces from the transformer secondary to R and C
  const xr = [bx - 0.12 + 0.03, by - 0.04 + 0.035];
  const tr = {};
  tr.R = run([[xr[0], xr[1], 0.04], [xr[0], by + 0.06, 0.03], [bT.R[0], by + 0.06, 0.03], [bT.R[0], bT.R[1], 0.03]], C.R);
  tr.C = run([[bT.C[0], bT.C[1], 0.03], [bT.C[0], by + 0.04, 0.03], [xr[0] - 0.06, by + 0.04, 0.03], [xr[0] - 0.06, xr[1], 0.04]], C.C);
  // board runs from G and W to their relays and back to C
  tr.G = run([[bT.G[0], bT.G[1], 0.03], [bT.G[0], by - 0.03, 0.03], [bx + 0.03 - 0.018, by - 0.03, 0.03]], C.G);
  tr.Gc = bridge([[bx + 0.03 - 0.018, by - 0.03, 0.04], [bx + 0.03 + 0.018, by - 0.03, 0.04]]);
  tr.W = run([[bT.W[0], bT.W[1], 0.03], [bT.W[0], by + 0.02, 0.03], [bx + 0.12, by + 0.02, 0.03], [bx + 0.12, by - 0.012, 0.03]], C.W);
  tr.Wc = bridge([[bx + 0.12, by - 0.012, 0.04], [bx + 0.12, by - 0.048, 0.04]]);
  tr.ret = run([[bx + 0.12, by - 0.048, 0.03], [bx + 0.12, by - 0.12, 0.03], [bx - 0.04, by - 0.12, 0.03], [bx - 0.04, by + 0.03, 0.03], [bT.C[0], by + 0.03, 0.03]], C.C);
  L('Air handler control board', [bx, by + 0.19, 0.04]);

  // ---------------------------------------------------------------- thermostat cable (5 wires) from the subbase to the strip
  const cab = {};
  keys.forEach((k, i) => {
    const yy = 0.8 - i * 0.012;
    cab[k] = run([[tT[k][0], tT[k][1], 0.02], [tT[k][0], yy, 0.02], [bT[k][0], yy, 0.02], [bT[k][0], bT[k][1], 0.03]], C[k]);
  });
  // inside the thermostat: R switched to G, Y or W
  const sw = {};
  ['G', 'Y', 'W'].forEach(k => { sw[k] = bridge([[tT.R[0], tT.R[1], 0.03], [tx, ty - 0.03, 0.04], [tT[k][0], tT[k][1], 0.03]]); });
  cab.R.curve = new P.Reversed(cab.R.curve);          // R travels from the board out to the thermostat
  ['G', 'Y', 'W'].forEach(k => { cab[k].amps = 0; });

  // ---------------------------------------------------------------- outdoor unit: contactor coil on Y and C
  const K = put(E.contactor('24 V coil'), 0.6, 0.62); K.scale.setScalar(0.85);
  const Tk = K.userData.terminals;
  const kp = t => [0.6 + Tk[t][0] * 0.85, 0.62 + Tk[t][1] * 0.85];
  const out = {};
  out.Y = run([[bT.Y[0], bT.Y[1], 0.03], [bT.Y[0], 0.86, 0.02], [kp('A1')[0], 0.86, 0.02], [kp('A1')[0], kp('A1')[1], 0.07]], C.Y);
  out.coil = bridge([[kp('A1')[0], kp('A1')[1], 0.08], [0.6, 0.66, 0.09], [kp('A2')[0], kp('A2')[1], 0.08]]);
  out.C = run([[kp('A2')[0], kp('A2')[1], 0.07], [kp('A2')[0], 0.88, 0.02], [bT.C[0] + 0.006, 0.88, 0.02], [bT.C[0] + 0.006, bT.C[1], 0.03]], C.C);
  L('Outdoor unit: contactor coil (Y and C)', [0.6, 0.76, 0.1]);

  // ---------------------------------------------------------------- loads: indoor blower, heat strip, condenser fan
  const bl = put(P.blower({ r: 0.07, w: 0.11 }), -0.12, 0.2, 0.09); bl.rotation.y = Math.PI / 2; bl.scale.setScalar(0.62);
  L('Indoor blower', [-0.12, 0.06, 0.1]);
  const heatMat = phys({ color: 0x8a8f96, metalness: 0.9, roughness: 0.35, emissive: 0x000000 });
  const hp = []; for (let i = 0; i <= 400; i++) { const a = i / 400 * Math.PI * 2 * 18; hp.push(V(0.16 + i / 400 * 0.22, 0.2 + Math.sin(a) * 0.012, 0.05 + Math.cos(a) * 0.012)); }
  root.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hp), 800, 0.0018, 6), heatMat));
  for (const x of [0.15, 0.39]) put(P.box(0.02, 0.05, 0.03, m.whitePlastic, 0.003), x, 0.2, 0.03);
  L('Electric heat strip', [0.27, 0.1, 0.06]);
  const cf = put(E.motorFan(), 0.62, 0.24); cf.scale.setScalar(0.85);
  L('Condenser fan and compressor', [0.62, 0.08, 0.12]);

  const flowG = E.current(segs, { k: 0.35, size: 0.0034, spacing: 0.024 }); root.add(flowG);

  let mode = 'cool', bspeed = 1, cspeed = 1, heat = 0;
  const apply = () => {
    const g = mode !== 'off', y = mode === 'cool', w = mode === 'heat';
    const n = (g ? 1 : 0) + (y ? 1 : 0) + (w ? 1 : 0);
    tr.R.amps = cab.R.amps = n; tr.C.amps = n;
    sw.G.amps = cab.G.amps = tr.G.amps = tr.Gc.amps = g ? 1 : 0;
    sw.Y.amps = cab.Y.amps = out.Y.amps = out.coil.amps = out.C.amps = y ? 1 : 0;
    sw.W.amps = cab.W.amps = tr.W.amps = tr.Wc.amps = w ? 1 : 0;
    tr.ret.amps = (g ? 1 : 0) + (w ? 1 : 0);
    cab.C.amps = 0;
    fanRelay.userData.set(g); heatRelay.userData.set(w); K.userData.set(y);
    disp.setText(mode === 'off' ? 'Thermostat: OFF. Only R is live (24 V).' : mode === 'fan' ? 'Fan ON: R to G. The fan relay runs the blower.' : mode === 'cool' ? 'COOL: R to Y and G. Contactor and fan relay pull in.' : 'HEAT: R to W and G. The heat relay energizes the strip.');
  };
  apply();

  return {
    camera: { pos: [0.18, 0.66, 1.55], target: [0.02, 0.47, 0], fov: 38 },
    modes: [{ id: 'off', label: 'Off' }, { id: 'fan', label: 'Fan on' }, { id: 'cool', label: 'Cool' }, { id: 'heat', label: 'Heat' }],
    setMode(id) { mode = id; apply(); },
    legend: [[E.AMP, '24 V control current'], [C.R, 'R'], [C.C, 'C'], [C.G, 'G'], [C.Y, 'Y'], [0xbdbdbd, 'W']],
    update(dt) {
      const g = mode !== 'off', y = mode === 'cool', w = mode === 'heat';
      bspeed += ((g ? 1 : 0) - bspeed) * Math.min(1, dt * 1.5);
      cspeed += ((y ? 1 : 0) - cspeed) * Math.min(1, dt * 1.5);
      heat += ((w ? 1 : 0) - heat) * Math.min(1, dt * 0.8);
      bl.userData.spin(dt, 900 * bspeed);
      cf.userData.fan.userData.spin(dt, 1000 * cspeed);
      heatMat.emissive.setRGB(heat * 1.0, heat * 0.22, 0);
      flowG.userData.update(dt);
    },
    settle() { const g = mode !== 'off'; bspeed = g ? 1 : 0; cspeed = mode === 'cool' ? 1 : 0; heat = mode === 'heat' ? 1 : 0; },
    info: {},
  };
}
