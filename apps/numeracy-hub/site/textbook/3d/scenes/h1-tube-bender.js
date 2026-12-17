// A lever tube bender, Level 1 H1. Layout content from the Swagelok Hand Tube Bender Manual.
// The bender is generic: a grooved forming die on a long handle, and a short handle carrying a roll die that
// wraps the tube around the die. Modes: set (tube in the die, bend mark lined up at the start of the bend),
// bent (a finished 90 degree bend, the short handle swung through 90 degrees) and offset (two 45 degree bends
// that move the run sideways around an obstruction, with the offset O and the distance L between bend marks).
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const phys = o => new THREE.MeshPhysicalMaterial(o);
  const m = P.mats();
  const R = 0.06, TR = 0.0075, Y = 0.42;
  const markMat = new THREE.MeshStandardMaterial({ color: 0x16338c, roughness: 0.5 });
  const ring = () => new THREE.Mesh(new THREE.TorusGeometry(TR * 1.15, 0.0018, 8, 32), markMat);

  
  // ---------------------------------------------------------------- bender, in the vertical XY plane at height Y
  const tool = new THREE.Group(); tool.position.set(0.05, Y, 0); scene.add(tool);
  const die = P.cyl(R - TR * 0.6, 0.03, phys({ color: 0x8c949c, metalness: 0.8, roughness: 0.3 }), 64); die.rotation.x = Math.PI / 2; die.position.set(0, -R, 0); tool.add(die);
  const groove = new THREE.Mesh(new THREE.TorusGeometry(R, TR * 1.05, 12, 64), phys({ color: 0x6c737a, metalness: 0.8, roughness: 0.35 })); groove.position.set(0, -R, 0); tool.add(groove);
  const longH = P.box(0.5, 0.03, 0.018, phys({ color: 0x1f4fb4, roughness: 0.4, clearcoat: 0.5 }), 0.006); longH.position.set(-0.29, -R - 0.03, -0.02); tool.add(longH);
  const zero = P.box(0.003, 0.03, 0.004, m.whitePlastic, 0.001); zero.position.set(0, -R + 0.005, 0.018); tool.add(zero);
  const arm = new THREE.Group(); arm.position.set(0, -R, 0.03); tool.add(arm);
  const shortH = P.box(0.03, 0.34, 0.016, phys({ color: 0xd2181f, roughness: 0.4, clearcoat: 0.5 }), 0.006); shortH.position.set(0, R + 0.2, 0); arm.add(shortH);
  const roll = P.cyl(0.02, 0.026, m.steel, 32); roll.rotation.x = Math.PI / 2; roll.position.set(0, R + TR + 0.02, -0.03); arm.add(roll);
  const toolLabels = [ctx.label('forming die', V(0.05, Y - 0.14, 0.05), { cls: 'lo' }), ctx.label('long handle', V(-0.36, Y - 0.13, 0.05), { cls: 'lo' }),
    ctx.label('short handle with roll die', V(0.05, Y + 0.32, 0.05), { cls: 'lo' })];

  let tubeMesh = null; const markA = ring(), refMark = ring(); tool.add(markA, refMark);
  const bendTube = a => {
    const pts = [];
    for (let x = -0.45; x < 0; x += 0.01) pts.push(V(x, 0));
    const n = Math.max(2, Math.round(a / 0.03));
    for (let i = 0; i <= n; i++) { const f = a * i / n; pts.push(V(R * Math.sin(f), -R + R * Math.cos(f))); }
    const ex = R * Math.sin(a), ey = -R + R * Math.cos(a);
    for (let s = 0.01; s <= 0.3; s += 0.01) pts.push(V(ex + s * Math.cos(a), ey - s * Math.sin(a)));
    if (tubeMesh) { tool.remove(tubeMesh); tubeMesh.geometry.dispose(); }
    tubeMesh = P.tube(pts, TR, m.copper, { bend: 0.002 }); tool.add(tubeMesh);
    const vx = R * Math.tan(a / 2);
    markA.position.set(vx, 0, 0); markA.rotation.y = Math.PI / 2; markA.visible = a < 0.2;
    refMark.position.set(-0.42, 0, 0); refMark.rotation.y = Math.PI / 2;
    arm.rotation.z = -a;
    toolLabels[2].position.set(0.05 + (R + 0.22) * Math.sin(a), Y - R + (R + 0.22) * Math.cos(a) + 0.04, 0.05);
  };
  const lB = ctx.label('bend mark', V(0.05, Y + 0.05, 0.04), { cls: 'hi' }); { const st = lB.setText; lB.setText = t => { st(t); lB.visible = !!t; }; }
  toolLabels.push(ctx.label('reference mark', V(-0.37, Y + 0.05, 0.04), { cls: 'lo' }));

  // ---------------------------------------------------------------- offset around an obstruction
  const off = new THREE.Group(); off.position.set(0, Y - 0.05, 0); scene.add(off);
  const O = 0.14, y0 = -0.1, xa = -0.14, xb = xa + O;
  off.add(P.tube([V(-0.5, y0), V(xa, y0), V(xb, y0 + O), V(0.5, y0 + O)], TR, m.copper, { bend: 0.05 }));
  const obs = P.box(0.22, 0.11, 0.12, phys({ color: 0x9a9da2, roughness: 0.7 }), 0.01); obs.position.set(0.24, y0, 0); off.add(obs);
  for (const [x, y] of [[xa, y0], [xb, y0 + O]]) { const r = ring(); r.position.set(x, y, 0); r.rotation.y = Math.PI / 2; off.add(r); }
  const dim = (a, b, c) => off.add(P.tube([a, b], 0.0025, new THREE.MeshBasicMaterial({ color: c }), { bend: 0.001 }));
  dim(V(xa - 0.06, y0), V(xa - 0.06, y0 + O), 0x16338c);
  dim(V(xa - 0.012, y0 + 0.012, 0.02), V(xb - 0.012, y0 + O + 0.012, 0.02), 0xd2181f);
  const offLabels = [ctx.label('O, the offset', V(xa - 0.14, Y - 0.05 + y0 + O / 2, 0.03), { cls: 'lo' }), ctx.label('L = O × 1.414 between bend marks', V(xa - 0.06, Y - 0.05 + y0 + O + 0.06, 0.03), { cls: 'hi' }), ctx.label('obstruction', V(0.24, Y - 0.05 + y0 + 0.08, 0.08), { cls: 'lo' })];
  offLabels.forEach(l => { const st = l.setText; l._t = ''; l.setText = s => { st(s); l.visible = !!s; }; });
  const offText = ['O, the offset', 'L = O × 1.414 between bend marks', 'obstruction'];
  const lM = ctx.label('', V(0, 0.82, 0));

  let mode = 'set', a = 0.0001;
  const tgt = () => mode === 'bent' ? Math.PI / 2 : 0.0001;
  const pose = () => {
    const o = mode === 'offset';
    tool.visible = !o; off.visible = o; toolLabels.forEach(l => { l.visible = !o; });
    if (!o) bendTube(a);
    lB.setText(!o && a < 0.2 ? 'bend mark lined up with the die zero' : '');
    offLabels.forEach((l, i) => l.setText(o ? offText[i] : ''));
    lM.setText(mode === 'set' ? 'Set: tube in the groove, reference mark at the end, bend mark lined up'
      : mode === 'bent' ? 'Bent: the roll die has wrapped the tube 90° around the forming die'
        : 'Offset: two 45° bends move the run up by O, with L = O × 1.414 between the bend marks');
  };
  pose();

  return {
    camera: { pos: [0.0, 0.42, 1.0], target: [0.0, 0.4, 0], fov: 42 },
    noFloor: true,
    modes: [{ id: 'set', label: 'Tube set' }, { id: 'bent', label: '90° bend' }, { id: 'offset', label: '45° offset' }],
    setMode(id) { mode = id; pose(); },
    update(dt) { if (mode === 'offset') return; const t = tgt(); if (Math.abs(t - a) > 0.002) { a += (t - a) * Math.min(1, dt * 1.6); pose(); } },
    settle() { a = tgt(); pose(); },
    info: {},
  };
}
