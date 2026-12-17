// A low pressure switch held closed by the refrigerant, on a trainer board, Level 1 E2.
// Content from Herman, Industrial Motor Control, 7th ed., chapters 2 and 22. The rung is an example circuit:
// L1, LP switch (normally open, held closed), HP switch (normally closed), contactor coil C and a pilot lamp in
// parallel with the coil, back to L2. Wire numbers follow the book's three numbering rules: 1 to 4.
// Modes: charged (suction pressure holds the LP contact closed, the coil and lamp are on), leak (the pressure falls,
// the LP contact returns to normally open and the coil drops out) and numbers (the wire number tags are shown).
import * as E from '../eparts.js';

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0.012) => new THREE.Vector3(x, y, z);
  const phys = o => new THREE.MeshPhysicalMaterial(o);
  const m = P.mats();

  const brd = E.board(1.4, 0.78, ['LOW PRESSURE SWITCH, HELD CLOSED', 'Example compressor contactor rung, wire numbers 1 to 4']); brd.position.y = 0.42; scene.add(brd);
  const root = new THREE.Group(); scene.add(root);
  const put = (o, x, y, z = 0) => { o.position.set(x, y, z); root.add(o); return o; };
  const run = (pts, c) => root.add(E.wire(pts.map(p => V(p[0], p[1], p[2] ?? 0.012)), c));

  // pressure control: case, face, nameplate, contact
  const control = (x, y, name, nc, col) => {
    const g = put(new THREE.Group(), x, y);
    g.add(P.box(0.15, 0.17, 0.06, phys({ color: col, metalness: 0.4, roughness: 0.45 }), 0.01)).position.z = 0.03;
    const np = P.nameplate([name, nc ? 'opens on rise' : 'closes on rise'], 0.11, 0.035); np.position.set(0, 0.05, 0.061); g.add(np);
    const k = E.contact(nc); k.position.set(0, -0.02, 0.06); g.add(k);
    const bel = P.cyl(0.02, 0.03, m.chrome, 24); bel.position.set(0, -0.1, 0.03); g.add(bel);
    return { g, k };
  };
  const lp = control(-0.36, 0.5, 'LP switch', false, 0x2f5e9e);
  const hp = control(-0.06, 0.5, 'HP switch', true, 0x9e2f2f);
  ctx.label('LP: normally open, held closed', V(-0.36, 0.63, 0.08));
  ctx.label('HP: normally closed', V(-0.06, 0.63, 0.08));

  // refrigerant line with a suction gauge feeding the LP bellows
  const gauge = P.gauge({ kind: 'low', r: 0.055 }); gauge.position.set(-0.47, 0.25, 0.02); root.add(gauge);
  root.add(P.tube([V(-0.47, 0.305, 0.02), V(-0.47, 0.34, 0.03), V(-0.36, 0.34, 0.03), V(-0.36, 0.385, 0.03)], 0.003, m.copperWarm, { bend: 0.02 }));
  root.add(P.tube([V(-0.68, 0.12, 0.03), V(0.66, 0.12, 0.03)], 0.009, m.copper));
  ctx.label('suction line', V(0.45, 0.1, 0.06), { cls: 'lo' });
  const gL = ctx.label('', V(-0.18, 0.26, 0.08), { cls: 'lo' });

  // supply, contactor, lamp
  put(E.supply('120 V AC'), -0.6, 0.53);
  const ct = put(E.contactor('120 V coil'), 0.27, 0.48);
  const lamp = put(E.lamp(), 0.53, 0.32);
  ctx.label('contactor coil C', V(0.27, 0.64, 0.1));
  ctx.label('pilot lamp', V(0.53, 0.43, 0.1), { cls: 'lo' });

  // wires 1 to 4 and their tags
  run([[-0.635, 0.47, 0.05], [-0.635, 0.405], [-0.45, 0.405], [-0.39, 0.48, 0.07]], E.WIRE.black);          // 1: L1 to LP C
  run([[-0.32, 0.48, 0.07], [-0.2, 0.46], [-0.1, 0.48, 0.07]], E.WIRE.red);            // 2: LP NO to HP C
  run([[-0.02, 0.48, 0.07], [0.1, 0.57], [0.205, 0.565, 0.08]], E.WIRE.red);           // 3: HP NC to A1
  run([[0.1, 0.57], [0.1, 0.32], [0.5, 0.32, 0.03]], E.WIRE.red);                      // 3: to lamp X1
  run([[0.335, 0.565, 0.08], [0.66, 0.57], [0.66, 0.175], [-0.565, 0.175], [-0.565, 0.47, 0.05]], E.WIRE.white); // 4: A2 to L2
  run([[0.56, 0.32, 0.03], [0.66, 0.32], [0.66, 0.57]], E.WIRE.white);                 // 4: lamp X2 to L2
  const tags = [['wire 1', -0.55, 0.39], ['wire 2', -0.21, 0.43], ['wire 3', 0.1, 0.45], ['wire 4', 0.66, 0.45]].map(([t, x, y]) => {
    const l = ctx.label(t, V(x, y, 0.05), { cls: 'hi' }); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return [l, t]; });
  const lM = ctx.label('', V(0.0, 0.86, 0.05));

  let mode = 'charged', p = 1;
  const pose = () => {
    const held = p > 0.5;
    lp.k.userData.set(held); hp.k.userData.set(true);
    ct.userData.set(held); lamp.userData.set(held ? 1 : 0);
    gauge.userData.setValue(30 + 220 * p);
    gL.setText(held ? 'suction pressure holds the LP contact closed' : 'pressure lost: LP contact back to normally open');
    tags.forEach(([l, t]) => l.setText(mode === 'numbers' ? t : ''));
    lM.setText(mode === 'numbers' ? 'Each number is one wire: every terminal with the same number is joined'
      : held ? 'Charged system: LP held closed, coil C and the pilot lamp are on'
        : 'After a leak: the LP switch opens and coil C drops out');
  };
  pose();

  return {
    camera: { pos: [0.0, 0.44, 1.42], target: [0.0, 0.43, 0], fov: 42 },
    noFloor: true,
    modes: [{ id: 'charged', label: 'Charged' }, { id: 'leak', label: 'Leak' }, { id: 'numbers', label: 'Wire numbers' }],
    setMode(id) { mode = id; pose(); },
    update(dt) { const tgt = mode === 'leak' ? 0 : 1; p += (tgt - p) * Math.min(1, dt * 0.8); pose(); },
    settle() { p = mode === 'leak' ? 0 : 1; pose(); },
    info: {},
  };
}
