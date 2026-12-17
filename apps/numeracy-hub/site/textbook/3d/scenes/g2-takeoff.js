// Material take-off, Level 2 G2, Worked example 2 at full scale in metres. At the back, the installed run: 15 m of
// insulated suction line and bare liquid line on a wall between a walk-in and its condensing unit, held by 10 supports
// at an even spacing under the 1.8 m example limit. In front, what was ordered, laid out on the shop floor from the
// same start line: 3 lengths of each copper at 6.1 m, 10 pieces of insulation at 1.83 m and 10 supports, over a
// floor tape marked at 15 m (from the drawing), 16.5 m (with the 10% allowance) and 18.3 m (what the rounding buys).
// Pipe diameters are drawn larger than life so they show at this scale.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.7 }, o));
  const mk = (w, h, d, mat, x, y, z, r = 0.01) => { const b = P.box(w, h, d, mat, r); b.position.set(x, y, z); scene.add(b); return b; };
  const X0 = -9.3, RUN = 15, NEED = RUN * 1.1, CU = 6.1, INS = 1.83, NS = Math.ceil(RUN / 1.8) + 1;
  const nCu = Math.ceil(NEED / CU), nIns = Math.ceil(NEED / INS);
  const copper = m.copper || std(0xc27a45, { metalness: 0.8, roughness: 0.3 });
  const foamM = std(0x1a1a1a, { roughness: 0.95 });
  const rod = (x1, x2, r, mat, y, z) => { const c = P.cyl(r, x2 - x1, mat, 18); c.rotation.z = Math.PI / 2; c.position.set((x1 + x2) / 2, y, z); scene.add(c); return c; };

  // ---------------------------------------------------------------- the installed run at the back
  mk(RUN + 3.2, 3.0, 0.2, std(0xd9d2c6, { roughness: 0.95 }), X0 + RUN / 2, 1.5, -2.6);
  mk(RUN + 3.2, 0.08, 7.6, std(0xb6b1a7, { roughness: 0.95 }), X0 + RUN / 2 + 1.5, -0.04, 0.9);
  mk(1.4, 2.4, 1.6, std(0xeef0f2, { metalness: 0.2, roughness: 0.5 }), X0 - 0.75, 1.2, -1.7);
  const cab = new THREE.MeshPhysicalMaterial({ color: 0xd9dcdf, roughness: 0.5, metalness: 0.2, clearcoat: 0.4 });
  mk(1.1, 0.85, 0.7, cab, X0 + RUN + 0.6, 0.45, -2.05);
  const YS = 1.9, YL = 1.7, ZW = -2.38;
  rod(X0, X0 + RUN, 0.055, foamM, YS, ZW);
  rod(X0, X0 + RUN, 0.025, copper, YL, ZW);
  scene.add(P.tube([V(X0 + RUN, YS, ZW), V(X0 + RUN + 0.5, YS, ZW), V(X0 + RUN + 0.5, 0.75, -2.05)], 0.055, foamM, { bend: 0.2 }));
  scene.add(P.tube([V(X0 + RUN, YL, ZW), V(X0 + RUN + 0.35, YL, ZW), V(X0 + RUN + 0.35, 0.6, -2.05)], 0.025, copper, { bend: 0.2 }));
  const sup = std(0x8a9096, { metalness: 0.6, roughness: 0.35 });
  const SP = RUN / (NS - 1);
  for (let i = 0; i < NS; i++) { const x = X0 + i * SP; mk(0.05, 0.5, 0.06, sup, x, 1.8, -2.47); mk(0.06, 0.05, 0.16, sup, x, 2.02, -2.4); mk(0.06, 0.05, 0.16, sup, x, 1.6, -2.4); }
  const dim = P.decal(RUN, 0.35, (g, W, H) => {
    g.strokeStyle = hx(0x1a1a1a); g.lineWidth = 4; g.beginPath(); g.moveTo(4, H / 2); g.lineTo(W - 4, H / 2); g.moveTo(4, H * 0.15); g.lineTo(4, H * 0.85); g.moveTo(W - 4, H * 0.15); g.lineTo(W - 4, H * 0.85); g.stroke();
    g.fillStyle = hx(0xd9d2c6); g.fillRect(W * 0.35, H * 0.1, W * 0.3, H * 0.8);
    g.fillStyle = hx(0x1a1a1a); g.font = 'bold ' + Math.round(H * 0.6) + 'px Arial'; g.textAlign = 'center'; g.fillText('15 m from the drawing', W / 2, H * 0.72);
  }, 200);
  dim.position.set(X0 + RUN / 2, 2.55, -2.49); scene.add(dim);

  // ---------------------------------------------------------------- what was ordered, laid out from the same start
  const rows = { suc: 0.0, liq: 0.8, ins: 1.6, sup: 2.4 };
  for (let i = 0; i < nCu; i++) { const a = X0 + i * CU; rod(a + 0.02, a + CU - 0.02, 0.03, copper, 0.05, rows.suc); rod(a + 0.02, a + CU - 0.02, 0.016, copper, 0.04, rows.liq); }
  for (let i = 0; i < nIns; i++) { const a = X0 + i * INS; rod(a + 0.03, a + INS - 0.03, 0.055, foamM, 0.06, rows.ins); }
  for (let i = 0; i < NS; i++) { const x = X0 + 0.4 + i * 0.5; mk(0.05, 0.3, 0.06, sup, x, 0.15, rows.sup); mk(0.06, 0.05, 0.16, sup, x, 0.29, rows.sup + 0.05); }
  // floor tape with the three marks
  const TL = 19.5;
  const tape = P.decal(TL, 0.7, (g, W, H) => {
    const px = W / TL; g.fillStyle = hx(0xffbc00); g.fillRect(0, 0, W, H);
    g.fillStyle = hx(0x1a1a1a); g.font = 'bold ' + Math.round(H * 0.28) + 'px Arial'; g.textAlign = 'center';
    for (let i = 0; i <= 19; i++) { g.fillRect(i * px - 2, 0, 4, H * (i % 5 ? 0.25 : 0.4)); if (i % 5 === 0 || i === 19) g.fillText(i + ' m', i * px + (i === 0 ? 30 : 0), H * 0.72); }
    const mark = (v, c) => { g.fillStyle = hx(c); g.fillRect(v * px - 6, 0, 12, H); };
    mark(RUN, 0x16338c); mark(NEED, 0xd2181f); mark(nCu * CU, 0x1d5e2c);
  }, 60);
  tape.rotation.x = -Math.PI / 2; tape.position.set(X0 + TL / 2, 0.006, 3.25); scene.add(tape);
  // guide lines up from the tape marks
  const guide = (v, c) => { const l = mk(0.03, 0.01, 3.4, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.6 }), X0 + v, 0.008, 1.5, 0.002); return l; };
  guide(RUN, 0x16338c); guide(NEED, 0xd2181f); guide(nCu * CU, 0x1d5e2c);

  // ---------------------------------------------------------------- the take-off sheet
  const sheet = P.decal(3.4, 2.4, (g, W, H) => {
    g.fillStyle = hx(0xffffff); g.fillRect(0, 0, W, H);
    g.fillStyle = hx(0x1a1a1a); g.fillRect(0, 0, W, H * 0.13);
    g.fillStyle = hx(0xffffff); g.font = 'bold ' + Math.round(H * 0.07) + 'px Arial'; g.textAlign = 'left'; g.fillText('Material take-off: piping', W * 0.04, H * 0.09);
    const L = [['Run from drawing', '15 m'], ['With 10% allowance', '15 x 1.10 = 16.5 m'], ['Copper, each size', '16.5 / 6.1 = 2.7, order 3'], ['Insulation', '16.5 / 1.83 = 9.0, order 10'], ['Supports at 1.8 m', '15 / 1.8 = 8.3, 9 spaces, 10']];
    L.forEach(([a, b], i) => { const y = H * (0.25 + i * 0.13); g.fillStyle = i % 2 ? hx(0xfafafa) : hx(0xffffff); g.fillRect(0, y - H * 0.08, W, H * 0.13); g.fillStyle = hx(0x4a4e54); g.font = 'bold ' + Math.round(H * 0.05) + 'px Arial'; g.fillText(a, W * 0.04, y); g.fillStyle = hx(0x1a1a1a); g.font = 'bold ' + Math.round(H * 0.055) + 'px Arial'; g.fillText(b, W * 0.45, y); });
    g.fillStyle = hx(0x940010); g.font = 'bold ' + Math.round(H * 0.05) + 'px Arial'; g.fillText('Always round up to what the supplier sells.', W * 0.04, H * 0.93);
  }, 420);
  sheet.position.set(X0 + 20.3, 1.6, 2.4); sheet.rotation.y = -0.25; sheet.rotation.x = -0.35; sheet.scale.setScalar(1.35); scene.add(sheet);
  const back = P.box(3.5, 2.5, 0.05, std(0x4a4e54), 0.01); back.position.z = -0.03; sheet.add(back);
  const leg = P.box(0.08, 1.4, 0.08, std(0x4a4e54), 0.01); leg.position.set(0, -1.6, -0.05); sheet.add(leg);

  // ---------------------------------------------------------------- labels
  const Lb = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  Lb('walk-in', V(X0 - 0.75, 2.7, -1.7)); Lb('condensing unit', V(X0 + RUN + 0.6, 1.2, -2.0));
  Lb('suction, insulated', V(X0 + 3, 2.25, -2.3)); Lb('liquid', V(X0 + 3, 1.35, -2.3));
  Lb('10 supports, 9 even spaces of ' + SP.toFixed(2) + ' m', V(X0 + 11, 1.2, -2.3), 'lo');
  Lb('3 lengths suction copper, 6.1 m each', V(X0 + 3, 0.45, rows.suc + 0.1)); Lb('3 lengths liquid copper, 6.1 m each', V(X0 + 9, 0.4, rows.liq + 0.1));
  Lb('10 pieces insulation, 1.83 m each', V(X0 + 12.5, 0.45, rows.ins + 0.1)); Lb('10 supports', V(X0 + 6.2, 0.5, rows.sup));
  Lb('15 m drawing', V(X0 + RUN, 0.35, 3.55), 'lo'); Lb('16.5 m with allowance', V(X0 + NEED, 0.75, 3.55), 'hi'); Lb('18.3 m bought', V(X0 + nCu * CU, 1.15, 3.55));
  const S = {
    camera: { pos: [1.8, 13.5, 15.0], target: [1.8, 0.0, -0.6], fov: 46 },
    floorY: -0.08,
    minDistance: 1.5,
    settle() {},
    update() {},
    info: {},
  };
  return S;
}
