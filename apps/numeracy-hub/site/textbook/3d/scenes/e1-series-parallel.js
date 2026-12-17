// Series and parallel lamp circuits on a trainer board, with live current.
// Each lamp is a 100 W, 120 V incandescent lamp treated as a fixed 144 ohm resistance (R = V² / P).
// Top: three lamps in series. Bottom: three lamps in parallel. Gold dots show conventional current,
// and their speed follows the amperes in that part of the circuit.
import * as E from '../eparts.js';

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0.012) => new THREE.Vector3(x, y, z);
  const R = 144, VS = 120, PR = 100;
  const LS = 1.25, T = 0.028 * LS, F = 0.118 * LS;   // lamp scale, terminal offset, filament height

  const brd = E.board(1.5, 0.95, ['SERIES AND PARALLEL', 'Lamp trainer, 120 V AC']);
  brd.position.y = 0.48; scene.add(brd);
  const root = new THREE.Group(); scene.add(root);

  const segs = [];
  const run = (pts, color, z = 0.012) => {
    const w = E.wire(pts.map(p => V(p[0], p[1], p[2] ?? z)), color);
    root.add(w);
    const s = { curve: w.userData.curve, amps: 0 }; segs.push(s); return s;
  };
  const through = (x, y, vertical) => {     // path through the filament, for the dots
    const a = vertical ? [[x, y - T, 0.012], [x, y - 0.009, F], [x, y + 0.009, F], [x, y + T, 0.012]]
      : [[x - T, y, 0.012], [x - 0.015, y, F], [x + 0.015, y, F], [x + T, y, 0.012]];
    const s = { curve: P.polyCurve(a.map(p => V(...p))), amps: 0 }; segs.push(s); return s;
  };
  const mk = (part, x, y, rz = 0) => { const o = part; o.position.set(x, y, 0); o.rotation.z = rz; root.add(o); return o; };

  // ---------------------------------------------------------------- series circuit (top)
  const yS = 0.72;
  const supS = mk(E.supply('120 V AC'), -0.6, yS + 0.02);
  const swS = mk(E.toggle(), -0.38, yS);
  const xs = [-0.15, 0.1, 0.35];
  const lampsS = xs.map(x => { const l = mk(E.lamp(), x, yS); l.scale.setScalar(LS); return l; });
  const S = [];
  S.push(run([[-0.635, yS - 0.05, 0.078], [-0.635, 0.6, 0.078], [-0.635, 0.58, 0.022], [-0.38, 0.58, 0.022], [-0.38, yS - 0.04]], E.WIRE.black));
  S.push(run([[-0.38, yS + 0.04], [-0.38, 0.82], [xs[0] - T, 0.82], [xs[0] - T, yS]], E.WIRE.black));
  S.push(through(xs[0], yS));
  S.push(run([[xs[0] + T, yS], [xs[1] - T, yS]], E.WIRE.red));
  S.push(through(xs[1], yS));
  S.push(run([[xs[1] + T, yS], [xs[2] - T, yS]], E.WIRE.red));
  S.push(through(xs[2], yS));
  S.push(run([[xs[2] + T, yS], [0.47, yS], [0.47, 0.56], [-0.565, 0.56], [-0.565, 0.56, 0.078], [-0.565, yS - 0.05, 0.078]], E.WIRE.white));
  const meterS = mk(E.clampMeter(), -0.48, 0.58 - 0.095); meterS.position.z = 0.022; meterS.rotation.y = 1.35;

  // ---------------------------------------------------------------- parallel circuit (bottom)
  const yP = 0.27, yTop = 0.41, yBot = 0.12;
  mk(E.supply('120 V AC'), -0.6, yP + 0.02);
  const swP = mk(E.toggle(), -0.38, yP);
  const lampsP = xs.map(x => { const l = mk(E.lamp(), x, yP, Math.PI / 2); l.scale.setScalar(LS); return l; });
  const Q = {};
  Q.lead = run([[-0.635, yP - 0.05, 0.078], [-0.635, 0.17, 0.078], [-0.635, 0.15, 0.022], [-0.38, 0.15, 0.022], [-0.38, yP - 0.04]], E.WIRE.black);
  Q.top0 = run([[-0.38, yP + 0.04], [-0.38, yTop], [xs[0], yTop]], E.WIRE.black);
  Q.top1 = run([[xs[0], yTop], [xs[1], yTop]], E.WIRE.black);
  Q.top2 = run([[xs[1], yTop], [xs[2], yTop]], E.WIRE.black);
  Q.drop = xs.map(x => run([[x, yTop], [x, yP + T]], E.WIRE.black));
  Q.lamp = xs.map(x => through(x, yP, true));
  Q.lamp.forEach(s => { s.curve = new P.Reversed(s.curve); });   // current flows down through each lamp
  Q.rise = xs.map(x => run([[x, yP - T], [x, yBot]], E.WIRE.white));
  Q.bot2 = run([[xs[2], yBot], [xs[1], yBot]], E.WIRE.white);
  Q.bot1 = run([[xs[1], yBot], [xs[0], yBot]], E.WIRE.white);
  Q.bot0 = run([[xs[0], yBot], [-0.565, yBot], [-0.565, yBot, 0.078], [-0.565, yP - 0.05, 0.078]], E.WIRE.white);
  const meterP = mk(E.clampMeter(), -0.48, 0.15 - 0.095); meterP.position.z = 0.022; meterP.rotation.y = 1.35;

  root.add(E.current(segs));
  const flowG = root.children[root.children.length - 1];

  // ---------------------------------------------------------------- labels
  const L = (t, p, cls) => ctx.label(t, V(...p), { cls });
  const lS = xs.map(x => L('', [x, yS + 0.1, 0.13]));
  const lP = xs.map(x => L('', [x + 0.1, yP + 0.0, 0.13]));
  const mS = L('', [-0.48, 0.47, 0.06], 'hi');
  const mP = L('', [-0.48, 0.035, 0.06], 'hi');
  const sumS = L('', [0.1, 0.6, 0.06]);
  const sumP = L('', [0.15, 0.065, 0.06]);
  L('Series: one path', [-0.2, 0.9, 0.04]);
  L('Parallel: a path for each lamp', [-0.12, 0.47, 0.04]);

  let onS = true, onP = true, pulled = false;
  const solve = () => {
    // series: one current through every lamp, the supply voltage shared between them
    const nS = pulled ? 0 : 3;
    const IS = onS && nS === 3 ? VS / (3 * R) : 0;
    S.forEach(s => { s.amps = IS; });
    lampsS.forEach((l, i) => {
      l.userData.bulb.visible = !(pulled && i === 1);
      const v = IS * R; l.userData.set(IS * IS * R / PR);
      lS[i].setText(pulled && i === 1 ? 'Lamp removed' : v.toFixed(0) + ' V, ' + IS.toFixed(2) + ' A, ' + (IS * IS * R).toFixed(1) + ' W');
    });
    mS.setText('Clamp meter ' + IS.toFixed(2) + ' A');
    sumS.setText(IS > 0 ? 'Total R = 3 × 144 = 432 Ω. I = 120 ÷ 432 = 0.28 A. Each lamp gets 40 V.' : (pulled ? 'One open lamp opens the only path. Every lamp goes out.' : 'Switch open: no path, no current.'));
    // parallel: every lamp gets the full supply voltage, branch currents add
    const Ib = xs.map((_, i) => (onP && !(pulled && i === 1) ? VS / R : 0));
    const It = Ib.reduce((a, b) => a + b, 0);
    Q.lead.amps = It; Q.top0.amps = It; Q.top1.amps = Ib[1] + Ib[2]; Q.top2.amps = Ib[2];
    Q.drop.forEach((s, i) => { s.amps = Ib[i]; }); Q.lamp.forEach((s, i) => { s.amps = Ib[i]; }); Q.rise.forEach((s, i) => { s.amps = Ib[i]; });
    Q.bot2.amps = Ib[2]; Q.bot1.amps = Ib[1] + Ib[2]; Q.bot0.amps = It;
    lampsP.forEach((l, i) => {
      l.userData.bulb.visible = !(pulled && i === 1);
      l.userData.set(Ib[i] * Ib[i] * R / PR);
      lP[i].setText(pulled && i === 1 ? 'Lamp removed' : (Ib[i] ? '120 V, ' : '0 V, ') + Ib[i].toFixed(2) + ' A');
    });
    mP.setText('Clamp meter ' + It.toFixed(2) + ' A');
    sumP.setText(It > 0 ? 'Each lamp sees 120 V and draws 0.83 A. Total I = sum of branches = ' + It.toFixed(2) + ' A.' : 'Switch open: no current in any branch.');
    swS.userData.set(onS); swP.userData.set(onP);
  };
  solve();

  return {
    camera: { pos: [0.42, 0.72, 1.5], target: [0.0, 0.46, 0], fov: 38 },
    toggles: [
      { id: 'pull', label: 'Remove lamp 2', on: false },
      { id: 'sS', label: 'Series switch', on: true },
      { id: 'sP', label: 'Parallel switch', on: true },
    ],
    setToggle(id, on) { if (id === 'pull') pulled = on; if (id === 'sS') onS = on; if (id === 'sP') onP = on; solve(); },
    legend: [[E.AMP, 'Conventional current: dot speed follows the amperes']],
    update(dt) { flowG.userData.update(dt); },
    info: {},
  };
}
