// Multi-tap control transformer: primary taps 120, 208 and 240 V, secondary 24 V, 40 VA.
// The supply is 240 V. Choosing a tap sets the turns ratio. The load slider sets the load in VA at 24 V.
// Blue dots circulate in the core as magnetic flux. Gold dots are current in the primary and secondary.
// Ratio: Ep / Es = Np / Ns. Power: Ep x Ip = Es x Is (losses ignored).
import * as E from '../eparts.js';

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0.012) => new THREE.Vector3(x, y, z);
  const phys = o => new THREE.MeshPhysicalMaterial(o);
  const m = P.mats();

  const brd = E.board(1.5, 0.95, ['CONTROL TRANSFORMER', 'Multi-tap primary 120 / 208 / 240 V, 24 V secondary, 40 VA']);
  brd.position.y = 0.48; scene.add(brd);
  const root = new THREE.Group(); scene.add(root);
  const segs = [];
  const run = (pts, color, r) => { const w = E.wire(pts.map(p => V(p[0], p[1], p[2] ?? 0.012)), color, r); root.add(w); const s = { curve: w.userData.curve, amps: 0 }; segs.push(s); return s; };
  const put = (o, x, y, z = 0) => { o.position.set(x, y, z); root.add(o); return o; };
  const L = (t, q, cls) => ctx.label(t, V(...q), { cls });

  // ---------------------------------------------------------------- core: laminated rectangular ring in the board plane
  const cx = 0.0, cy = 0.46, W = 0.34, H = 0.36, leg = 0.06, depth = 0.07;
  const lam = phys({ color: 0x6b7077, metalness: 0.75, roughness: 0.42 });
  const core = new THREE.Group(); core.position.set(cx, cy, 0.05); root.add(core);
  [[0, H / 2 - leg / 2, W, leg], [0, -H / 2 + leg / 2, W, leg], [-W / 2 + leg / 2, 0, leg, H - 2 * leg], [W / 2 - leg / 2, 0, leg, H - 2 * leg]].forEach(([x, y, w, h]) => {
    for (let i = 0; i < 7; i++) { const s = P.box(w, h, depth / 7 - 0.0012, lam, 0.001); s.position.set(x, y, -depth / 2 + (i + 0.5) * depth / 7); core.add(s); }
  });
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const b = P.cyl(0.006, depth + 0.02, m.steel, 12); b.rotation.x = Math.PI / 2; b.position.set(sx * (W / 2 - leg / 2), sy * (H / 2 - leg / 2), 0); core.add(b); }

  // ---------------------------------------------------------------- windings as real helices: 50 primary turns, 5 secondary
  const helix = (x, turns, r, y0, y1, wr, mat) => {
    const pts = []; const n = turns * 24;
    for (let i = 0; i <= n; i++) { const a = i / 24 * Math.PI * 2; pts.push(new THREE.Vector3(x + Math.cos(a) * r, y0 + (y1 - y0) * i / n, Math.sin(a) * r)); }
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 3, wr, 6), mat); mesh.castShadow = true; core.add(mesh);
    return pts;
  };
  const xP = -W / 2 + leg / 2, xS = W / 2 - leg / 2;
  const enamelP = phys({ color: 0xb2582a, metalness: 0.85, roughness: 0.3, clearcoat: 0.6 });
  const enamelS = phys({ color: 0xc98a3a, metalness: 0.85, roughness: 0.3, clearcoat: 0.6 });
  const hp = helix(xP, 50, 0.052, -0.12, 0.12, 0.0022, enamelP);
  const hs = helix(xS, 5, 0.05, -0.08, 0.08, 0.0055, enamelS);
  const tapAt = n => hp[Math.min(hp.length - 1, Math.round(n * 24))].clone().add(core.position);
  // taps on the primary: common at turn 0, 120 V at turn 25, 208 V at turn 43, 240 V at turn 50
  const taps = { com: 0, 120: 25, 208: 43, 240: 50 };
  const tapPos = {}; Object.entries(taps).forEach(([k, n]) => { tapPos[k] = tapAt(n); });

  // terminal strip for the primary on the left
  const strip = put(P.box(0.06, 0.26, 0.016, m.plastic, 0.004), -0.36, 0.46, 0.008);
  const tY = { com: 0.36, 120: 0.43, 208: 0.5, 240: 0.57 };
  Object.entries(tY).forEach(([k, y]) => { put(E.terminal(), -0.36, y, 0.016); const np = P.nameplate([k === 'com' ? 'COM' : k + ' V'], 0.04, 0.014); np.position.set(-0.36, y - 0.022, 0.0165); root.add(np); });
  Object.keys(taps).forEach(k => { const a = tapPos[k]; root.add(E.wire([V(a.x, a.y, a.z), V(a.x - 0.04, a.y, 0.08), V(-0.36 + 0.03, tY[k], 0.03), V(-0.36, tY[k], 0.024)], E.WIRE.black, 0.0022)); });

  // supply 240 V and its leads to COM and the selected tap
  put(E.supply('240 V AC'), -0.6, 0.62);
  const sup = {};
  sup.com = run([[-0.565, 0.55, 0.078], [-0.565, 0.32, 0.078], [-0.565, 0.3], [-0.36, 0.3], [-0.36, tY.com, 0.024]], E.WIRE.white);
  const hot = {};
  ['120', '208', '240'].forEach(k => { hot[k] = run([[-0.36, tY[k], 0.026], [-0.42, tY[k], 0.026], [-0.42, 0.47, 0.026], [-0.635, 0.47, 0.078], [-0.635, 0.55, 0.078]], E.WIRE.black); hot[k].curve = new P.Reversed(hot[k].curve); });
  sup.com.curve = new P.Reversed(sup.com.curve);
  const hotMesh = root.children.filter(o => o.isMesh).slice(-3);

  // secondary to a 24 V load lamp
  const s1 = hs[0].clone().add(core.position), s2 = hs[hs.length - 1].clone().add(core.position);
  const sec = {};
  const lamp = put(E.lamp(), 0.45, 0.46, 0); lamp.rotation.z = Math.PI / 2; lamp.scale.setScalar(1.2);
  sec.a = run([[s2.x, s2.y, s2.z], [s2.x + 0.06, s2.y + 0.04, 0.05], [0.45, 0.6, 0.02], [0.45, 0.46 + 0.034, 0.012]], E.WIRE.red, 0.0034);
  sec.b = run([[0.45, 0.46 - 0.034, 0.012], [0.45, 0.32, 0.02], [s1.x + 0.06, s1.y - 0.04, 0.05], [s1.x, s1.y, s1.z]], E.WIRE.blue, 0.0034);
  sec.lamp = { curve: P.polyCurve([V(0.45, 0.46 + 0.034, 0.012), V(0.45, 0.47, 0.14), V(0.45, 0.45, 0.14), V(0.45, 0.46 - 0.034, 0.012)]), amps: 0 }; segs.push(sec.lamp);

  // flux: dots that circulate around the core centre line
  const fluxPath = P.polyCurve([V(xP, -H / 2 + leg / 2, 0.095), V(xP, H / 2 - leg / 2, 0.095), V(xS, H / 2 - leg / 2, 0.095), V(xS, -H / 2 + leg / 2, 0.095), V(xP, -H / 2 + leg / 2, 0.095)].map(v => v.add(new THREE.Vector3(cx, cy, 0))));
  const NF = 70;
  const fm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.006, 10, 8), new THREE.MeshStandardMaterial({ color: 0x4aa3ff, emissive: 0x2a7dff, emissiveIntensity: 1.2, transparent: true, opacity: 0.9 }), NF);
  fm.frustumCulled = false; root.add(fm);
  const foff = Array.from({ length: NF }, (_, i) => i / NF);

  const flowG = E.current(segs, { k: 0.12, size: 0.0036, spacing: 0.026 }); root.add(flowG);

  // ---------------------------------------------------------------- readings
  const lP = L('', [-0.2, 0.86, 0.06], 'hi');
  const lS = L('', [0.36, 0.72, 0.06], 'lo');
  const lR = L('', [0.0, 0.18, 0.08]);
  L('Primary: 50 turns, tapped', [xP + cx, 0.64, 0.12]);
  L('Secondary: 5 turns', [xS + cx, 0.64, 0.12]);
  L('Laminated iron core', [cx, 0.27, 0.1]);
  L('24 V load', [0.45, 0.36, 0.08]);

  let tap = '240', va = 40, t = 0;
  const NP = { 120: 25, 208: 43, 240: 50 }, NS = 5, SUP = 240;
  const solve = () => {
    const Es = SUP * NS / NP[tap];
    const R = 24 * 24 / Math.max(va, 0.001);
    const Is = va > 0 ? Es / R : 0;
    const Ip = Es * Is / SUP;
    Object.entries(hot).forEach(([k, s]) => { s.amps = k === tap ? Ip * 4 : 0; });
    hotMesh.forEach((mesh, i) => { mesh.visible = ['120', '208', '240'][i] === tap; });
    sup.com.amps = Ip * 4;
    sec.a.amps = sec.b.amps = sec.lamp.amps = Is;
    lamp.userData.set((Is * Is * R) / 40);
    lP.setText('Primary: 240 V on the ' + tap + ' V tap. Ip = ' + Ip.toFixed(2) + ' A');
    lS.setText('Secondary: ' + Es.toFixed(1) + ' V, Is = ' + Is.toFixed(2) + ' A');
    lR.setText('Turns ratio ' + NP[tap] + ' : ' + NS + ' = ' + (NP[tap] / NS).toFixed(1) + ' : 1. ' +
      (tap === '240' ? 'Correct tap: 24 V control voltage.' : tap === '208' ? 'Wrong tap for 240 V: the control voltage runs about 16 % high and coils run hot.' : 'Wrong tap: the secondary doubles to 48 V and the transformer and coils are damaged.'));
    return Es;
  };
  let es = solve();

  return {
    camera: { pos: [0.3, 0.62, 1.45], target: [0.0, 0.47, 0], fov: 38 },
    modes: [{ id: '240', label: '240 V tap' }, { id: '208', label: '208 V tap' }, { id: '120', label: '120 V tap' }],
    setMode(id) { tap = id; es = solve(); },
    sliders: [{ id: 'va', label: 'Load', min: 0, max: 40, step: 1, value: 40, unit: ' VA' }],
    setSlider(id, v) { va = v; es = solve(); },
    legend: [[E.AMP, 'Current'], [0x4aa3ff, 'Magnetic flux in the core']],
    update(dt) {
      t += dt;
      const d = new THREE.Object3D();
      const sp = 0.12 * (es / 24);
      for (let i = 0; i < NF; i++) {
        foff[i] = (foff[i] + dt * sp * Math.cos(t * 1.2) / 1.2 + 1) % 1;
        fluxPath.getPointAt(foff[i], d.position); d.updateMatrix(); fm.setMatrixAt(i, d.matrix);
      }
      fm.instanceMatrix.needsUpdate = true;
      flowG.userData.update(dt);
    },
    info: {},
  };
}
