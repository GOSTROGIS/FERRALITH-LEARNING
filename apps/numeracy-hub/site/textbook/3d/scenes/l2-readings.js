// The six readings as one temperature ladder, Level 2 L2. A tall thermometer column runs from -10 C to 60 C. Six
// rings sit on it at the example values from Example 1 for an R-404A walk-in cooler: evaporating -7 C (dew point at
// 376 kPa(g)), suction line -1 C, box 2 C, condenser air in 30 C, liquid line 39 C and condensing 45 C (bubble point at
// 1958 kPa(g)). Coloured bars beside the column span the four differences: superheat 6 K and evaporator TD 9 K on the
// low side, subcooling 6 K and condenser split 15 K on the high side. The second view is Example 2, the dirty
// condenser: condensing 55 C at 2484 kPa(g), split 25 K and compression ratio 5.4. Its liquid line value of 49 C
// follows the 6 K subcooling the chapter gives for that pattern. All values are examples for one system.
export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.5 }, o));
  const BLUE = 0x16338c, RED = 0xd2181f, GOLD = 0xffbc00, TEAL = 0x286864, INK = 0x1a1512;
  const T0 = -10, K = 0.035;                      // 1 K = 3.5 cm on the ladder
  const Y = t => (t - T0) * K + 0.1;

  // ---------------------------------------------------------------- base and column
  const base = P.box(1.6, 0.08, 1.0, std(0x4a4e54), 0.01); base.position.set(0, 0.04, 0); scene.add(base);
  const glassM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 0.6, roughness: 0.05, thickness: 0.05, transparent: true, opacity: 0.5 });
  const tube = P.cyl(0.05, Y(60) - 0.1, glassM, 32); tube.position.set(0, (Y(60) + 0.1) / 2, 0); scene.add(tube);
  // scale ticks every 5 K and a number board every 10 K
  for (let t = T0; t <= 60; t += 5) {
    const tk = P.box(t % 10 === 0 ? 0.14 : 0.09, 0.006, 0.006, std(INK), 0.001); tk.position.set(-0.11 - (t % 10 === 0 ? 0.025 : 0), Y(t), 0.0); scene.add(tk);
  }
  const nums = P.decal(0.2, Y(60) + 0.1, (g, W, H) => {
    g.fillStyle = hx(0x1a1512); g.textAlign = 'right'; g.textBaseline = 'middle'; g.font = 'bold ' + Math.round(W * 0.2) + 'px Arial';
    for (let t = T0; t <= 60; t += 10) g.fillText(t + ' C', W * 0.95, H - (Y(t) / (Y(60) + 0.1)) * H);
  }, 600);
  nums.position.set(-0.32, (Y(60) + 0.1) / 2, 0); scene.add(nums);

  // ---------------------------------------------------------------- rings, bars and labels
  const ring = (c) => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 14, 40), std(c, { emissive: c, emissiveIntensity: 0.25 })); r.rotation.x = Math.PI / 2; scene.add(r); return r; };
  const bar = (c, x) => { const b = P.box(0.05, 1, 0.05, std(c, { emissive: c, emissiveIntensity: 0.2 }), 0.008); b.position.x = x; scene.add(b); return b; };
  const Lb = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  const R = { evap: ring(BLUE), sline: ring(0x5577cc), box: ring(TEAL), amb: ring(GOLD), liq: ring(0xe06a6e), cond: ring(RED) };
  const B = { sh: bar(BLUE, 0.22), td: bar(TEAL, 0.34), sc: bar(RED, 0.22), split: bar(GOLD, 0.34) };
  const DATA = {
    normal: { evap: -7, sline: -1, box: 2, amb: 30, liq: 39, cond: 45, ps: 376, pd: 1958, cr: '4.3' },
    dirty: { evap: -7, sline: -1, box: 2, amb: 30, liq: 49, cond: 55, ps: 376, pd: 2484, cr: '5.4' },
  };
  const NAME = { evap: 'evaporating', sline: 'suction line', box: 'box air', amb: 'condenser air in', liq: 'liquid line', cond: 'condensing' };
  const LR = {}, LB = {};
  Object.keys(R).forEach(k => { LR[k] = Lb('', V(-0.5, 0, 0)); });
  Object.keys(B).forEach(k => { LB[k] = Lb('', V(0.5, 0, 0), k === 'sh' || k === 'td' ? 'lo' : 'hi'); });
  const board = Lb('', V(0, 0, 0), 'hi');
  const setBar = (b, a, z) => { b.scale.y = (z - a) * K; b.position.y = (Y(a) + Y(z)) / 2; };

  let mode = 'normal';
  const VIEWS = { normal: { pos: [1.3, 1.7, 4.6], target: [0.2, 1.38, 0] }, dirty: { pos: [1.3, 1.7, 4.6], target: [0.2, 1.38, 0] } };
  const show = () => {
    const d = DATA[mode];
    Object.keys(R).forEach(k => { R[k].position.set(0, Y(d[k]), 0); });
    const ext = { evap: ' (' + d.ps + ' kPa(g))', cond: ' (' + d.pd + ' kPa(g))' };
    Object.keys(R).forEach(k => { LR[k].position.set(-0.55, Y(d[k]), 0.05); LR[k].setText(NAME[k] + ' ' + d[k] + ' C' + (ext[k] || '')); });
    setBar(B.sh, d.evap, d.sline); setBar(B.td, d.evap, d.box); setBar(B.sc, d.liq, d.cond); setBar(B.split, d.amb, d.cond);
    LB.sh.position.set(0.22, Y(d.evap) - 0.09, 0.05); LB.sh.setText('superheat ' + (d.sline - d.evap) + ' K');
    LB.td.position.set(0.34, Y(d.box) + 0.1, 0.05); LB.td.setText('evaporator TD ' + (d.box - d.evap) + ' K');
    LB.sc.position.set(0.5, Y((d.liq + d.cond) / 2), 0.05); LB.sc.setText('subcooling ' + (d.cond - d.liq) + ' K');
    LB.split.position.set(0.62, Y((d.amb + d.cond) / 2) - 0.12, 0.05); LB.split.setText('condenser split ' + (d.cond - d.amb) + ' K');
    board.position.set(0, Y(60) + 0.22, 0);
    board.setText(mode === 'normal' ? 'Example 1, normal: compression ratio (1958 + 101) / (376 + 101) = 4.3' : 'Example 2, dirty condenser: split 25 K against 15 K, ratio (2484 + 101) / (376 + 101) = 5.4');
    const v = VIEWS[mode]; camera.position.set(...v.pos); controls.target.set(...v.target); controls.update && controls.update();
  };
  const S = {
    camera: { pos: VIEWS.normal.pos, target: VIEWS.normal.target, fov: 42 },
    floorY: 0,
    minDistance: 0.6,
    modes: [{ id: 'normal', label: 'Normal' }, { id: 'dirty', label: 'Dirty condenser' }],
    setMode(id) { mode = id; show(); },
    settle() {},
    update() {},
    info: {},
  };
  show();
  return S;
}
