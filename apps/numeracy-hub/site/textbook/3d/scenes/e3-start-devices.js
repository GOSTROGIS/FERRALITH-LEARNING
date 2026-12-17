// The three start devices from E3, each wired to a single phase motor on one board and run through a start cycle:
// off, starting (locked rotor), running, stopped. Wiring follows the chapter:
//   potential relay  start capacitor in series with the NC contacts (1 and 2) between run and start, coil across start
//                    and common (2 and 5). Capacitor start, capacitor run (CSCR), so a run capacitor sits across R and S.
//                    At pickup the coil opens the contacts and takes the start capacitor out.
//   current relay    coil (a few turns of heavy wire) between line and run, NO contacts between line and start. The locked
//                    rotor current closes them, and they drop open as the current falls.
//   PTC              PTC in series with the start winding, run capacitor across R and S (PSC with PTC start assist).
//                    It heats in a fraction of a second, its resistance rises and the start winding current drops.
// The gold dots show current, with speed following the relative current. Values are illustrative, not measurements.
import * as E from '../eparts.js';

export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const V = (x, y, z = 0.012) => new THREE.Vector3(x, y, z);
  const phys = o => new THREE.MeshPhysicalMaterial(o);
  const m = P.mats();

  const brd = E.board(1.74, 0.78); scene.add(brd);

  // ---------------------------------------------------------------- shared parts
  const winding = (r, h) => { const c = E.coil(r, h); return c; };
  const startCap = () => {
    const g = new THREE.Group();
    const body = P.cyl(0.022, 0.07, phys({ color: 0x1c1c1e, roughness: 0.35, clearcoat: 0.6 }), 32); body.rotation.z = Math.PI / 2; body.position.z = 0.024; g.add(body);
    const np = P.nameplate(['START', '88 to 108 µF'], 0.05, 0.03); np.position.set(0, 0, 0.047); g.add(np);
    for (const sx of [-1, 1]) { const t = E.terminal(); t.position.set(sx * 0.04, 0, 0.024); t.rotation.y = sx * Math.PI / 2; g.add(t); }
    const bleed = E.resistor(0.05); bleed.scale.setScalar(0.7); bleed.position.set(0, 0.03, 0.03); g.add(bleed);
    return g;
  };
  const runCap = () => {
    const g = new THREE.Group();
    const body = P.cyl(0.02, 0.07, phys({ color: 0xb9bec4, metalness: 0.85, roughness: 0.3 }), 32); body.position.z = 0.022; g.add(body);
    const np = P.nameplate(['RUN', '370 V AC'], 0.034, 0.024); np.position.set(0, 0, 0.043); g.add(np);
    return g;
  };
  const ptc = () => {
    const g = new THREE.Group();
    const body = P.box(0.06, 0.045, 0.03, phys({ color: 0xe9e4d8, roughness: 0.45, clearcoat: 0.3 }), 0.006); body.position.z = 0.015; g.add(body);
    const pillMat = phys({ color: 0x5a5d62, roughness: 0.4, emissive: 0x000000 });
    const pill = P.cyl(0.014, 0.006, pillMat, 32); pill.rotation.x = Math.PI / 2; pill.position.z = 0.033; g.add(pill);
    g.userData.heat = k => { pillMat.emissive.setRGB(0.9 * k, 0.22 * k, 0.02 * k); pillMat.color.setRGB(0.35 + 0.4 * k, 0.36, 0.38); };
    return g;
  };

  // ---------------------------------------------------------------- one column per device
  // Layout, column local: L1 and L2 at the top, C on the left, run winding C to R on the upper row,
  // start winding C to S below it, the start branch along the bottom back to the line side of R.
  const cols = {};
  const build = (key, x0, title) => {
    const g = new THREE.Group(); g.position.x = x0; scene.add(g);
    const W = [], segs = {};
    const w = (pts, color, name) => { const mesh = E.wire(pts.map(p => V(...p)), color); g.add(mesh); if (name) segs[name] = { curve: mesh.userData.curve, amps: 0 }; return mesh; };
    for (const [n, x] of [['L1', -0.2], ['L2', 0.22]]) { const t = E.terminal(); t.position.set(x, 0.3, 0.004); g.add(t); ctx.label(n, V(x0 + x, 0.335, 0.02)); }
    const RW = winding(0.03, 0.03); RW.position.set(-0.06, 0.14, 0.012); g.add(RW);
    const SW = winding(0.02, 0.02); SW.position.set(-0.06, 0.0, 0.012); g.add(SW);
    for (const [n, p] of [['C', [-0.2, 0.14]], ['R', [0.07, 0.14]], ['S', [0.07, 0.0]]]) {
      const t = E.terminal(); t.position.set(p[0], p[1], 0.004); g.add(t);
      ctx.label(n, V(x0 + p[0] - 0.02, p[1] + 0.03, 0.02), n === 'C' ? { cls: 'hi' } : {});
    }
    w([[-0.2, 0.3], [-0.2, 0.14]], E.WIRE.black, 'line1');
    w([[-0.2, 0.14], [-0.09, 0.14]], E.WIRE.black, 'run1');
    w([[-0.03, 0.14], [0.07, 0.14]], E.WIRE.black, 'run2');
    w([[-0.2, 0.14], [-0.2, 0.0], [-0.08, 0.0]], E.WIRE.black, 'st1');
    w([[-0.04, 0.0], [0.07, 0.0]], E.WIRE.black, 'st2');
    const np = P.nameplate([title], 0.3, 0.035); np.position.set(0.01, -0.33, 0.004); g.add(np);
    cols[key] = { g, segs, RW, SW, w };
    return cols[key];
  };

  // potential relay: CSCR motor
  {
    const c = build('pot', -0.58, 'POTENTIAL RELAY (CSCR)');
    c.w([[0.07, 0.14], [0.22, 0.14], [0.22, 0.3]], E.WIRE.red, 'line2');
    const coil = E.coil(0.018, 0.026); coil.position.set(-0.06, -0.11, 0.012); c.g.add(coil);
    c.w([[-0.2, 0.0], [-0.2, -0.11], [-0.08, -0.11]], E.WIRE.blue);
    c.w([[-0.04, -0.11], [0.12, -0.11], [0.12, 0.0], [0.07, 0.0]], E.WIRE.blue);
    const k = E.contact(true); k.position.set(0.12, -0.22, 0); c.g.add(k);
    const sc = startCap(); sc.position.set(-0.06, -0.22, 0); c.g.add(sc);
    c.w([[0.07, 0.0], [0.07, -0.05], [-0.15, -0.05], [-0.15, -0.22], [-0.1, -0.22]], E.WIRE.yellow, 'sb1');
    c.w([[-0.02, -0.22], [0.092, -0.22]], E.WIRE.yellow, 'sb2');
    c.w([[0.148, -0.22], [0.22, -0.22], [0.22, 0.14]], E.WIRE.yellow, 'sb3');
    const rc = runCap(); rc.position.set(0.15, 0.07, 0); c.g.add(rc);
    c.w([[0.07, 0.0], [0.15, 0.0], [0.15, 0.04]], E.WIRE.white, 'rc1');
    c.w([[0.15, 0.1], [0.15, 0.14]], E.WIRE.white);
    ctx.label('Coil 2 to 5, across start and common', V(-0.58 + -0.06, -0.135, 0.05));
    ctx.label('NC contacts 1 and 2', V(-0.58 + 0.12, -0.255, 0.05));
    ctx.label('Start capacitor and bleed resistor', V(-0.58 + -0.06, -0.27, 0.06));
    ctx.label('Run capacitor', V(-0.58 + 0.17, 0.1, 0.06));
    c.coil = coil; c.contact = k;
  }
  // current relay: small fractional horsepower compressor
  {
    const c = build('cur', 0.0, 'CURRENT RELAY');
    const coil = E.coil(0.016, 0.022); coil.position.set(0.15, 0.14, 0.012); c.g.add(coil);
    c.w([[0.07, 0.14], [0.13, 0.14]], E.WIRE.red, 'cr1');
    c.w([[0.17, 0.14], [0.22, 0.14], [0.22, 0.3]], E.WIRE.red, 'line2');
    const k = E.contact(false); k.position.set(0.06, -0.2, 0); c.g.add(k);
    c.w([[0.07, 0.0], [0.07, -0.06], [-0.04, -0.06], [-0.04, -0.2], [0.032, -0.2]], E.WIRE.yellow, 'sb1');
    c.w([[0.088, -0.2], [0.22, -0.2], [0.22, 0.14]], E.WIRE.yellow, 'sb3');
    ctx.label('Coil: heavy turns in series with run', V(0.0 + 0.17, 0.225, 0.05));
    ctx.label('NO contacts, line to start', V(0.0 + 0.06, -0.24, 0.05));
    ctx.label('Mount upright: many drop open by gravity', V(0.0 + 0.02, -0.28, 0.05));
    c.coil = coil; c.contact = k;
  }
  // PTC: PSC with PTC start assist
  {
    const c = build('ptc', 0.58, 'PTC START DEVICE');
    c.w([[0.07, 0.14], [0.22, 0.14], [0.22, 0.3]], E.WIRE.red, 'line2');
    const d = ptc(); d.position.set(0.06, -0.2, 0); c.g.add(d);
    c.w([[0.07, 0.0], [0.07, -0.06], [-0.04, -0.06], [-0.04, -0.2], [0.03, -0.2]], E.WIRE.yellow, 'sb1');
    c.w([[0.09, -0.2], [0.22, -0.2], [0.22, 0.14]], E.WIRE.yellow, 'sb3');
    const rc = runCap(); rc.position.set(0.15, 0.07, 0); c.g.add(rc);
    c.w([[0.07, 0.0], [0.15, 0.0], [0.15, 0.04]], E.WIRE.white, 'rc1');
    c.w([[0.15, 0.1], [0.15, 0.14]], E.WIRE.white);
    ctx.label('PTC in series with start', V(0.58 + 0.06, -0.245, 0.05));
    ctx.label('Run capacitor', V(0.58 + 0.17, 0.1, 0.06));
    c.ptc = d;
  }
  Object.values(cols).forEach(c => { c.flow = E.current(Object.values(c.segs)); c.g.add(c.flow); });
  Object.values(cols).forEach(c => { ctx.label('Run winding', V(-0.06, 0.185, 0.05).add(c.g.position)); ctx.label('Start winding', V(-0.06, -0.03, 0.05).add(c.g.position)); });

  const state = ctx.label('', V(0, 0.44, 0.02), { cls: 'hi' });

  // ---------------------------------------------------------------- the start cycle
  // phases: 0 off, 1 starting (locked rotor current, start winding in), 2 running, 3 stopped
  const T = [0.8, 2.0, 5.0, 1.2], CYCLE = T.reduce((a, b) => a + b);
  const TEXT = [
    'Off: potential relay contacts closed, current relay contacts open, PTC cold',
    'Starting: high locked rotor current, start winding energized',
    'Running: start winding out of the start circuit',
    'Stopped: the PTC must cool before the next start',
  ];
  let t = 0, held = null, ptcHeat = 0, last = -1;
  const phaseAt = tt => { let a = 0; for (let i = 0; i < 4; i++) { a += T[i]; if (tt < a) return i; } return 3; };
  const apply = (ph, dt) => {
    const on = ph === 1 || ph === 2, starting = ph === 1;
    ptcHeat += ((on ? 1 : 0) - ptcHeat) * Math.min(1, dt * (on ? 3.2 : 0.6));
    const s = (c, o) => Object.entries(o).forEach(([k, v]) => { if (c.segs[k]) c.segs[k].amps = v; });
    const run = starting ? 1.6 : on ? 0.6 : 0;
    // potential: start cap branch only while starting, start winding keeps a little current through the run cap
    s(cols.pot, { line1: on ? run + (starting ? 1 : 0.25) : 0, run1: run, run2: run, line2: on ? run + (starting ? 1 : 0.25) : 0,
      st1: starting ? 1 : on ? 0.25 : 0, st2: starting ? 1 : on ? 0.25 : 0, sb1: starting ? 0.75 : 0, sb2: starting ? 0.75 : 0, sb3: starting ? 0.75 : 0, rc1: on ? 0.25 : 0 });
    cols.pot.contact.userData.set(!on || starting);
    cols.pot.coil.userData.set(ph === 2);
    // current: contacts closed only while the current is high
    const cst = starting ? 1 : 0;
    s(cols.cur, { line1: run + cst, run1: run, run2: run, cr1: run, line2: run + cst, st1: cst, st2: cst, sb1: cst, sb3: cst });
    cols.cur.contact.userData.set(starting);
    cols.cur.coil.userData.set(starting);
    // PTC: current through it falls as it heats, start winding keeps a little current through the run cap
    const pI = on ? Math.max(0, 1 - ptcHeat * 1.15) : 0;
    s(cols.ptc, { line1: on ? run + pI + 0.25 : 0, run1: run, run2: run, line2: on ? run + pI + 0.25 : 0, st1: on ? pI + 0.25 : 0, st2: on ? pI + 0.25 : 0, sb1: pI, sb3: pI, rc1: on ? 0.25 : 0 });
    cols.ptc.ptc.userData.heat(ptcHeat);
    Object.values(cols).forEach(c => { c.RW.userData.set(on); c.SW.userData.set(c === cols.cur ? starting : (starting || (on && c !== cols.cur))); });
    if (ph !== last) { state.setText(TEXT[ph]); last = ph; }
  };

  const VIEWS = { all: [V(0, 0.02, 1.95, 0), V(0, 0.02, 0)], pot: [V(-0.5, 0.05, 0.95), V(-0.58, 0.0, 0)], cur: [V(0.06, 0.05, 0.95), V(0.0, 0.0, 0)], ptc: [V(0.64, 0.05, 0.95), V(0.58, 0.0, 0)] };
  let want = VIEWS.all, moveT = 0;
  return {
    camera: { pos: VIEWS.all[0].toArray(), target: VIEWS.all[1].toArray(), fov: 34 },
    minDistance: 0.3,
    modes: [{ id: 'all', label: 'All three' }, { id: 'pot', label: 'Potential relay' }, { id: 'cur', label: 'Current relay' }, { id: 'ptc', label: 'PTC' }],
    setMode(id) { want = VIEWS[id]; moveT = 1.2; },
    toggles: [{ id: 'start', label: 'Hold at the start', on: false }, { id: 'run', label: 'Hold at running', on: false }],
    setToggle(id, on) { held = on ? (id === 'start' ? 1 : 2) : null; },
    settle() { camera.position.copy(want[0]); controls.target.copy(want[1]); t = T[0] + 0.1; for (let i = 0; i < 6; i++) apply(1, 0.05); Object.values(cols).forEach(c => c.flow.userData.update(0.5)); },
    update(dt) {
      if (moveT > 0) { const k = 1 - Math.pow(0.002, dt); camera.position.lerp(want[0], k); controls.target.lerp(want[1], k); moveT -= dt * 0.8; }
      t = (t + dt) % CYCLE;
      apply(held ?? phaseAt(t), dt);
      Object.values(cols).forEach(c => c.flow.userData.update(dt));
    },
    info: {},
  };
}
