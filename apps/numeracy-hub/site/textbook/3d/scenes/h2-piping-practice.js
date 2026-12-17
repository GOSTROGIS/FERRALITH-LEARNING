// Running the suction line for a walk-in freezer, Level 2 H2, at full scale in metres. The unit cooler sits high in the
// freezer and the condensing unit stands on a steel platform above it, so the suction line leaves through the freezer
// wall, drops into a short P-trap at the foot of the riser, climbs a riser one size smaller than the horizontal run, then
// runs along under the slab pitched down toward the compressor. Clevis hangers carry the line at intervals with a shield
// under the insulation so the insulation stays continuous through every support. A wall clamp steadies the riser, and a
// transverse and a longitudinal seismic brace tie the run back to the structure. Labels name the contents, refrigerant
// and flow. The real pitch is about 4 mm per metre, which would not show, so the drawn pitch is steeper.
// Modes: finished (insulated and labelled), bare (insulation off to show trap, riser and pitch) and gap (one unsealed
// joint at a hanger, where moist air reaches the cold pipe and builds ice).
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const R7 = 0.0111, R5 = 0.0079, ZP = -0.6;
  const strutM = new THREE.MeshStandardMaterial({ color: 0xb9bec4, metalness: 0.6, roughness: 0.4 });
  const rodM = new THREE.MeshStandardMaterial({ color: 0x8d9298, metalness: 0.7, roughness: 0.35 });

  // ---------------------------------------------------------------- floor, freezer, back wall and slab
  const floor = P.box(7.2, 0.1, 3.2, new THREE.MeshStandardMaterial({ color: 0xa9a59d, roughness: 0.95 }), 0.02); floor.position.set(0.1, -0.05, -0.3); scene.add(floor);
  const panelM = new THREE.MeshPhysicalMaterial({ color: 0xf2f1ec, roughness: 0.55, clearcoat: 0.3 });
  const X0 = -3.0, X1 = -1.2, Z0 = -1.0, Z1 = 0.6, H = 2.4, T = 0.1;
  const wall = (w, h, d, x, y, z, mat = panelM) => { const b = P.box(w, h, d, mat, 0.01); b.position.set(x, y, z); scene.add(b); return b; };
  wall(X1 - X0, H, T, (X0 + X1) / 2, H / 2, Z0 - T / 2);
  wall(T, H, Z1 - Z0 + T, X0 - T / 2, H / 2, (Z0 + Z1) / 2);
  wall(T, H, Z1 - Z0 + T, X1 + T / 2, H / 2, (Z0 + Z1) / 2);
  wall(X1 - X0 + 0.2, T, 0.5, (X0 + X1) / 2, H + T / 2, Z0 + 0.2);
  const bldM = new THREE.MeshStandardMaterial({ color: 0xd9d4cc, roughness: 0.9 });
  wall(4.6, 3.75, 0.12, 1.1, 3.75 / 2, -1.16, bldM);
  const slab = wall(4.6, 0.15, 1.6, 1.1, 3.675, -0.38, new THREE.MeshStandardMaterial({ color: 0xbdb8ae, roughness: 0.9 }));

  // ---------------------------------------------------------------- unit cooler inside the freezer
  const UC = new THREE.Group(); UC.position.set(-2.1, 2.02, -0.78); scene.add(UC);
  const ucCase = new THREE.MeshPhysicalMaterial({ color: 0xe8e6e1, roughness: 0.45, clearcoat: 0.5 });
  UC.add(P.box(1.0, 0.34, 0.38, ucCase, 0.01));
  [-0.24, 0.24].forEach(x => { const hole = new THREE.Mesh(new THREE.CircleGeometry(0.13, 40), new THREE.MeshStandardMaterial({ color: 0x1c1d20 })); hole.position.set(x, 0, 0.1905); UC.add(hole);
    const g = P.fanGuard(0.13); g.position.set(x, 0, 0.2); UC.add(g); });
  const ucTag = P.nameplate(['UNIT COOLER', 'low temperature'], 0.12, 0.04); ucTag.position.set(-0.4, 0.12, 0.1905); UC.add(ucTag);

  // ---------------------------------------------------------------- platform and condensing unit
  const PY = 2.2;
  const deck = P.box(1.7, 0.06, 1.3, strutM, 0.006); deck.position.set(2.4, PY - 0.03, -0.45); scene.add(deck);
  [[1.6, -1.05], [3.2, -1.05], [1.6, 0.15], [3.2, 0.15]].forEach(([x, z]) => { const l = P.box(0.06, PY - 0.06, 0.06, strutM, 0.004); l.position.set(x, (PY - 0.06) / 2, z); scene.add(l); });
  const CU = new THREE.Group(); CU.position.set(2.45, PY, -0.45); scene.add(CU);
  const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
  CU.add(at(P.box(1.4, 0.06, 0.9, m.galv, 0.006), 0, 0.03, 0));
  const cCoil = P.finCoil({ w: 1.05, h: 0.6, d: 0.05, rows: 1, passes: 8, fpi: 10 }); cCoil.position.set(0.05, 0.1, -0.34); CU.add(cCoil);
  const frameM = new THREE.MeshPhysicalMaterial({ color: 0x8a9096, roughness: 0.5, metalness: 0.3, clearcoat: 0.4 });
  CU.add(at(P.box(1.18, 0.72, 0.02, frameM, 0.006), 0.05, 0.43, -0.41));
  const cFan = P.propFan({ r: 0.24, blades: 4 }); cFan.position.set(0.05, 0.4, -0.45); CU.add(cFan);
  const COMP = P.hermeticCompressor(); COMP.position.set(-0.3, 0.06, 0.12); CU.add(COMP);
  const sSV = P.serviceValve(R7); sSV.position.copy(COMP.userData.anchors.suction).add(COMP.position).add(V(-0.05, 0, 0)); sSV.rotation.y = Math.PI; CU.add(sSV);
  const cuTag = P.nameplate(['CONDENSING UNIT', 'R-448A'], 0.14, 0.05); cuTag.position.set(0.45, 0.12, 0.4505); CU.add(cuTag);
  scene.updateMatrixWorld(true);
  const W = (o, p) => o.localToWorld(p.clone());

  // ---------------------------------------------------------------- the suction line
  const evOut = W(UC, V(0.5, -0.06, 0.02));
  const ssv = W(CU, sSV.position.clone().add(V(-0.07, 0, 0)));
  const yA = 1.95, xT = -0.75, yTop = 3.18, DROP = 0.14, xEnd = ssv.x - 0.25;
  const slopeY = x => yTop - DROP * (x - (xT + 0.12)) / (xEnd - (xT + 0.12));
  const lineIn = P.tube([evOut, V(evOut.x + 0.15, evOut.y, evOut.z), V(evOut.x + 0.15, yA, ZP), V(xT - 0.16, yA, ZP)], R7, m.copper, { bend: 0.05 }); scene.add(lineIn);
  const trap = P.tube([V(xT - 0.16, yA, ZP), V(xT - 0.08, yA, ZP), V(xT - 0.08, yA - 0.12, ZP), V(xT + 0.06, yA - 0.12, ZP), V(xT + 0.06, yA + 0.02, ZP)], R7, m.copper, { bend: 0.04 }); scene.add(trap);
  const riser = P.tube([V(xT + 0.06, yA + 0.02, ZP), V(xT + 0.06, yTop, ZP), V(xT + 0.12, yTop, ZP)], R5, m.copper, { bend: 0.05 }); scene.add(riser);
  const run = P.tube([V(xT + 0.12, yTop, ZP), V(xEnd, slopeY(xEnd), ZP), V(ssv.x - 0.1, slopeY(xEnd) - 0.02, ZP), V(ssv.x - 0.1, ssv.y, ssv.z), ssv], R7, m.copper, { bend: 0.07 }); scene.add(run);
  // reducer at the top of the riser and at its foot
  [V(xT + 0.06, yA + 0.05, ZP)].forEach(p => { const red = P.cyl(R7 + 0.002, 0.04, m.copper, 24); red.position.copy(p); scene.add(red); });

  // ---------------------------------------------------------------- insulation, built in pieces so a gap can be opened
  const seg = (curve, r, a, b) => P.insulate(new THREE.CatmullRomCurve3(Array.from({ length: 120 }, (_, i) => curve.getPointAt(a + (b - a) * i / 119))), r);
  const runC = run.userData.curve, runL = runC.getLength();
  const xHang = [-0.25, 0.75, 1.65];
  const uAt = x => { let best = 0, d = 9; for (let i = 0; i <= 400; i++) { const p = runC.getPointAt(i / 400); const dd = Math.abs(p.x - x) + (Math.abs(p.y - slopeY(Math.min(x, xEnd))) > 0.05 ? 1 : 0); if (dd < d) { d = dd; best = i / 400; } } return best; };
  const uGap = uAt(xHang[1]), gapHalf = 0.06 / runL;
  const insFull = new THREE.Group(); scene.add(insFull);
  [lineIn, trap].forEach(t => insFull.add(P.insulate(t.userData.curve, R7)));
  insFull.add(P.insulate(riser.userData.curve, R5 * 1.4));
  const runWhole = P.insulate(runC, R7); insFull.add(runWhole);
  const runA = seg(runC, R7, 0, uGap - gapHalf), runB = seg(runC, R7, uGap + gapHalf, 1);
  insFull.add(runA); insFull.add(runB);
  const insR = R7 * 2.3;

  // ---------------------------------------------------------------- hangers, shields, riser clamp and seismic braces
  const hangers = new THREE.Group(); scene.add(hangers);
  xHang.forEach(x => {
    const y = slopeY(x);
    const rod = P.cyl(0.0048, 3.6 - (y + insR + 0.02), rodM, 12); rod.position.set(x, (3.6 + y + insR + 0.02) / 2, ZP); hangers.add(rod);
    const clevis = new THREE.Mesh(new THREE.TorusGeometry(insR + 0.012, 0.004, 8, 40, Math.PI), strutM); clevis.rotation.z = Math.PI; clevis.rotation.y = Math.PI / 2; clevis.position.set(x, y, ZP); hangers.add(clevis);
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(insR + 0.004, insR + 0.004, 0.18, 32, 1, true, Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: 0xc9ced3, metalness: 0.7, roughness: 0.3, side: THREE.DoubleSide }));
    shield.rotation.z = Math.PI / 2; shield.position.set(x, y, ZP); hangers.add(shield);
    const nut = P.hexNut(0.01, 0.012, rodM); nut.position.set(x, y + insR + 0.022, ZP); hangers.add(nut);
  });
  // riser clamp on a strut arm from the back wall
  const yClamp = (yA + yTop) / 2;
  const arm = P.box(0.04, 0.04, 0.5, strutM, 0.004); arm.position.set(xT + 0.06, yClamp, -0.85); hangers.add(arm);
  const clamp = new THREE.Mesh(new THREE.TorusGeometry(R5 * 1.4 * 2.3 + 0.01, 0.004, 8, 40), strutM); clamp.rotation.x = Math.PI / 2; clamp.position.set(xT + 0.06, yClamp, ZP); hangers.add(clamp);
  // braces: transverse at the middle hanger, longitudinal at the last
  const brace = (a, b) => { const d = b.clone().sub(a), L = d.length(); const s = P.box(0.035, L, 0.035, new THREE.MeshStandardMaterial({ color: 0xe0a21a, metalness: 0.4, roughness: 0.5 }), 0.004); s.position.copy(a).add(b).multiplyScalar(0.5); s.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); hangers.add(s); return s; };
  const yB1 = slopeY(xHang[1]) + insR + 0.03, yB2 = slopeY(xHang[2]) + insR + 0.03;
  brace(V(xHang[1], yB1, ZP), V(xHang[1], 3.6, -1.08));
  brace(V(xHang[2], yB2, ZP), V(xHang[2] - 0.45, 3.6, ZP));
  [V(xHang[1], 3.6, -1.08), V(xHang[2] - 0.45, 3.6, ZP)].forEach(p => { const plate = P.box(0.09, 0.012, 0.09, strutM, 0.002); plate.position.copy(p).add(V(0, -0.006, 0)); hangers.add(plate); });

  // ---------------------------------------------------------------- pipe identification labels
  const css = hex => new THREE.Color(hex).getStyle();
  const tag = (x, up) => {
    const d = P.decal(0.26, 0.042, (g, Wd, Hd) => { g.fillStyle = css(0x1d6b3a); g.fillRect(0, 0, Wd, Hd); g.fillStyle = '#ffffff'; g.font = 'bold ' + Math.round(Hd * 0.6) + 'px Arial'; g.fillText('SUCTION  R-448A  →', Wd * 0.05, Hd * 0.75); }, 4000);
    d.position.set(x, slopeY(x), ZP + insR + 0.003); d.rotation.z = -Math.atan(DROP / (xEnd - xT)); if (up) { d.rotation.z = Math.PI / 2; } d.renderOrder = 5; return d;
  };
  const tags = new THREE.Group(); scene.add(tags);
  tags.add(tag(0.25)); tags.add(tag(1.2));
  const tR = P.decal(0.26, 0.032, (g, Wd, Hd) => { g.fillStyle = css(0x1d6b3a); g.fillRect(0, 0, Wd, Hd); g.fillStyle = '#ffffff'; g.font = 'bold ' + Math.round(Hd * 0.62) + 'px Arial'; g.fillText('SUCTION  R-448A  →', Wd * 0.05, Hd * 0.76); }, 4000);
  tR.rotation.z = Math.PI / 2; tR.position.set(xT + 0.06, 2.65, ZP + R5 * 1.4 * 2.3 + 0.003); tags.add(tR);

  // ---------------------------------------------------------------- vapour flow, oil in the trap, ice at the gap
  const flow = P.flow([{ curve: lineIn.userData.curve, state: 'lv', r: R7 }, { curve: trap.userData.curve, state: 'lv', r: R7 }, { curve: riser.userData.curve, state: 'lv', r: R5 }, { curve: runC, state: 'lv', r: R7 }], { speed: 0.5, size: 0.006 }); scene.add(flow);
  const oil = P.tube([V(xT - 0.08, yA - 0.07, ZP), V(xT - 0.08, yA - 0.12, ZP), V(xT + 0.06, yA - 0.12, ZP), V(xT + 0.06, yA - 0.07, ZP)], R7 * 0.82, new THREE.MeshStandardMaterial({ color: 0xd69a1c, roughness: 0.25, transparent: true, opacity: 0.9 }), { bend: 0.04 }); scene.add(oil);
  const gapP = runC.getPointAt(uGap);
  const ice = new THREE.Group(); ice.position.copy(gapP); scene.add(ice);
  const iceM = new THREE.MeshStandardMaterial({ color: 0xf4fbff, roughness: 0.35, emissive: 0xdde8ff, emissiveIntensity: 0.25 });
  for (let i = 0; i < 70; i++) { const a = i * 2.39996, xx = ((i * 37) % 70) / 70 - 0.5; const r = insR * (0.95 + 0.35 * ((i * 13) % 7) / 7); const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.013 + 0.01 * ((i * 7) % 5) / 5, 0), iceM); s.position.set(xx * 0.2, Math.cos(a) * r, Math.sin(a) * r); ice.add(s); }
  for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.08 + 0.04 * (i % 3), 8), iceM); c.rotation.x = Math.PI; c.position.set(-0.09 + i * 0.036, -insR - 0.05 - 0.02 * (i % 3), 0.005); ice.add(c); }
  const wet = new THREE.Mesh(new THREE.CylinderGeometry(insR + 0.001, insR + 0.001, 0.16, 32, 1, true), new THREE.MeshStandardMaterial({ color: 0x3c4f63, roughness: 0.2, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
  wet.rotation.z = Math.PI / 2; wet.position.copy(gapP).add(V(0.13, 0, 0)); scene.add(wet);

  // ---------------------------------------------------------------- labels
  const Lb = (t, p, cls) => ctx.label(t, p, cls ? { cls } : {});
  const lab = {
    box: Lb('WALK-IN FREEZER', V(-1.45, 2.5, -0.2), 'lo'),
    cu: Lb('CONDENSING UNIT on its platform', V(1.75, 1.95, 0.4), 'lo'),
    trap: Lb('', V(xT - 0.2, yA - 0.26, ZP + 0.1)),
    riser: Lb('', V(xT + 0.2, 2.68, ZP + 0.1)),
    slope: Lb('', V(0.35, 2.55, ZP + 0.2)),
    hang: Lb('', V(-0.4, 2.86, ZP + 0.2)),
    clamp: Lb('riser clamp to the wall', V(xT + 0.2, yClamp - 0.25, ZP + 0.1)),
    tb: Lb('transverse seismic brace', V(xHang[1] - 0.05, 3.52, ZP + 0.1)),
    lb: Lb('longitudinal seismic brace', V(xHang[2] + 0.2, 3.4, ZP + 0.1)),
    tag: Lb('', V(1.0, slopeY(1.2) + 0.17, ZP + 0.1)),
    gap: Lb('', V(gapP.x - 0.45, gapP.y + 0.2, ZP + 0.1)),
  };
  const state = Lb('', V(-0.35, 3.95, 0.3), 'hi');
  Object.values(lab).forEach(l => { const st = l.setText; l.setText = t => { st(t); l.visible = !!t; }; });

  let mode = 'finished';
  const pose = () => {
    const bare = mode === 'bare', gap = mode === 'gap';
    insFull.visible = !bare; runWhole.visible = mode === 'finished'; runA.visible = runB.visible = gap;
    tags.visible = !bare; oil.visible = bare; flow.visible = bare; ice.visible = wet.visible = gap;
    lab.trap.setText(bare ? 'P-trap at the riser foot: oil collects, then the vapour lifts it' : 'trap at the riser foot');
    lab.riser.setText(bare ? 'riser one size smaller: faster vapour lifts the oil' : 'riser sized for oil return velocity');
    lab.slope.setText(bare ? 'pitched down toward the compressor, about 4 mm per metre (drawn steeper)' : 'horizontal run pitched toward the compressor');
    lab.hang.setText(bare ? 'clevis hangers at the specified spacing' : 'clevis hanger with a shield, insulation continuous through it');
    lab.tag.setText(mode === 'finished' ? 'label: contents, refrigerant and flow direction' : '');
    lab.gap.setText(gap ? 'unsealed joint: moist air reaches the cold pipe, condenses, freezes and soaks the insulation' : '');
    state.setText(mode === 'finished' ? 'Finished: trapped, pitched, supported, braced, insulated all the way and labelled'
      : bare ? 'Bare copper: the trap, the smaller riser and the pitch of the horizontal run'
        : 'Insulation gap at a hanger: every seam and butt joint must be glued, or the line ices up');
  };
  const S = {
    camera: { pos: [0.95, 2.8, 5.1], target: [0.95, 2.5, -0.5], fov: 34 },
    minDistance: 0.4,
    modes: [{ id: 'finished', label: 'Finished' }, { id: 'bare', label: 'Bare copper' }, { id: 'gap', label: 'Insulation gap' }],
    setMode(id) { mode = id; pose(); },
    settle() { pose(); },
    update(dt) { if (flow.visible) flow.userData.update(dt); cFan.userData.spin(dt, 900); },
    info: {},
  };
  pose();
  return S;
}
