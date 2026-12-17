// Multi-temperature system with an EPR valve, Level 2 F2. One compressor serves a cooler (box 2 C) and a freezer
// (box -20 C). Each box has a unit cooler. The cooler's suction line carries an evaporator pressure regulating valve
// (EPR) and the freezer's a check valve, then both join the common suction to the compressor.
// The coil temperatures are example values to show the idea: the compressor holds the common suction at about -28 C
// for the freezer, and the EPR holds the cooler coil at about -6 C. Without the EPR the cooler coil falls to the common
// suction temperature, the TD grows and the coil strips moisture from the product. With the freezer idle, the check
// valve closes so warmer, higher pressure gas from the cooler cannot flow back into the cold freezer coil.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const m = P.mats();
  const bx = (w, h, d, mat, x, y, z) => { const b = P.box(w, h, d, mat, 0.006); b.position.set(x, y, z); scene.add(b); return b; };
  const wallM = new THREE.MeshStandardMaterial({ color: 0xeef0f2, roughness: 0.6 });
  const prodM = new THREE.MeshStandardMaterial({ color: 0xc9a04a, roughness: 0.8 });
  const iceM = new THREE.MeshStandardMaterial({ color: 0xdde8ff, roughness: 0.8 });
  const BW = 1.3, BH = 1.1, BD = 1.0;
  const boxes = {};
  const room = (key, x, name, prod) => {
    bx(BW, 0.05, BD, wallM, x, 0.025, 0); bx(BW, BH, 0.07, wallM, x, BH / 2, -BD / 2); bx(0.07, BH, BD, wallM, x - BW / 2, BH / 2, 0); bx(0.07, BH, BD, wallM, x + BW / 2, BH / 2, 0);
    [[-0.3, 0.17], [0.05, 0.17], [-0.12, 0.44]].forEach(([dx, y]) => bx(0.28, 0.26, 0.34, prod, x + dx, y, 0.05));
    bx(0.7, 0.26, 0.3, new THREE.MeshPhysicalMaterial({ color: 0xe8e6e1, roughness: 0.45, clearcoat: 0.5 }), x + 0.15, BH - 0.2, -BD / 2 + 0.2);
    const coil = P.finCoil({ w: 0.62, h: 0.2, d: 0.05, rows: 2, passes: 5 }); coil.position.set(x + 0.15, BH - 0.2, -BD / 2 + 0.36); scene.add(coil);
    const frostM = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.9, transparent: true, opacity: 0 });
    bx(0.64, 0.22, 0.015, frostM, x + 0.15, BH - 0.2, -BD / 2 + 0.39);
    const disp = P.decal(0.62, 0.3, () => {}, 900); disp.material = new THREE.MeshBasicMaterial({ map: disp.material.map, toneMapped: false }); disp.position.set(x, BH + 0.32, -BD / 2); scene.add(disp);
    boxes[key] = { x, frostM, disp, name };
  };
  room('cool', -1.55, 'COOLER  box 2 C', prodM);
  room('frz', 0.0, 'FREEZER  box -20 C', iceM);

  // ---------------------------------------------------------------- suction piping, EPR, check valve, compressor
  const CX = 1.45, CY = 0.0;
  const comp = P.hermeticCompressor({ h: 0.36, r: 0.12 }); comp.position.set(CX, CY, -0.6); scene.add(comp);
  const pipeM = new THREE.MeshStandardMaterial({ color: 0xb87333, metalness: 0.7, roughness: 0.35 });
  const YS = BH + 0.12, ZS = -BD / 2 - 0.12;
  const cOut = V(-1.55 + 0.5, BH - 0.2, -BD / 2 + 0.2), fOut = V(0.5, BH - 0.2, -BD / 2 + 0.2);
  const eprX = -0.75, chkX = 0.78, JX = 1.05;
  const pCool = [cOut, V(cOut.x, YS, -BD / 2 + 0.2), V(cOut.x, YS, ZS), V(eprX - 0.08, YS, ZS)];
  const pCool2 = [V(eprX + 0.08, YS, ZS), V(JX, YS, ZS)];
  const pFrz = [fOut, V(fOut.x, YS - 0.12, -BD / 2 + 0.2), V(fOut.x, YS - 0.12, ZS + 0.12), V(chkX - 0.07, YS - 0.12, ZS + 0.12)];
  const pFrz2 = [V(chkX + 0.07, YS - 0.12, ZS + 0.12), V(JX, YS - 0.12, ZS + 0.12), V(JX, YS, ZS)];
  const pCommon = [V(JX, YS, ZS), V(CX, YS, ZS), V(CX, 0.5, ZS), V(CX, 0.3, -0.6)];
  [pCool, pCool2, pFrz, pFrz2, pCommon].forEach(p => scene.add(P.tube(p, 0.018, pipeM, { bend: 0.06 })));
  // EPR: body, spring bonnet and adjusting cap
  const epr = new THREE.Group(); epr.position.set(eprX, YS, ZS); scene.add(epr);
  const eb = P.cyl(0.05, 0.16, m.brass, 24); eb.rotation.z = Math.PI / 2; epr.add(eb);
  const bon = P.cyl(0.035, 0.14, m.brass, 24); bon.position.y = 0.1; epr.add(bon);
  const cap = P.hexNut(0.03, 0.03, m.steel); cap.position.y = 0.19; epr.add(cap);
  const eprPipe = P.cyl(0.018, 0.16, pipeM, 16); eprPipe.rotation.z = Math.PI / 2; eprPipe.position.set(eprX, YS, ZS); scene.add(eprPipe);
  // check valve: clear body with a disc that swings
  const chk = new THREE.Group(); chk.position.set(chkX, YS - 0.12, ZS + 0.12); chk.scale.setScalar(1.8); scene.add(chk);
  const cb = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.14, 24, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xd9e3ea, transparent: true, opacity: 0.35, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false }));
  cb.rotation.z = Math.PI / 2; chk.add(cb);
  const hinge = new THREE.Group(); hinge.position.set(0, 0.04, 0); chk.add(hinge);
  const disc = P.cyl(0.036, 0.006, new THREE.MeshStandardMaterial({ color: 0xd2181f, metalness: 0.3, roughness: 0.4 }), 24); disc.rotation.z = Math.PI / 2; disc.position.y = -0.04; hinge.add(disc);

  // suction vapour flow on each branch
  const curve = pts => P.polyCurve(pts);
  const mkFlow = pts => { const f = P.flow([{ curve: curve(pts), state: 'lv', r: 0.012, size: 0.009 }], { speed: 0.25, size: 0.009 }); scene.add(f); return f; };
  const fCool = mkFlow([...pCool, ...pCool2]), fFrz = mkFlow([...pFrz, ...pFrz2]), fCom = mkFlow(pCommon);

  const Lb = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  const eprL = Lb('', V(eprX, YS + 0.32, ZS));
  Lb('check valve', V(chkX, YS + 0.08, ZS + 0.12));
  Lb('compressor at the lowest suction', V(CX, 0.5, -0.3));
  Lb('common suction', V(1.25, YS + 0.12, ZS), 'lo');
  const state = Lb('', V(-0.4, 1.95, 0), 'hi');

  const MODES = {
    epr: { cool: -6, frz: -28, frzOn: 1, epr: 1, msg: 'With the EPR: the cooler coil is held at about -6 C while the common suction runs at about -28 C for the freezer' },
    noepr: { cool: -28, frz: -28, frzOn: 1, epr: 0, msg: 'No EPR: the cooler coil falls to the common suction, the TD grows to about 30 K, and the coil frosts and dries the product' },
    idle: { cool: -6, frz: -28, frzOn: 0, epr: 1, msg: 'Freezer satisfied: its solenoid is shut and the check valve closes, so cooler gas cannot flow back into the cold freezer coil' },
  };
  let md = MODES.epr;
  const panel = (b, coil, box, on) => {
    const g = b.disp.material.map.image.getContext('2d'), W = g.canvas.width, H = g.canvas.height;
    g.fillStyle = hx(0x1a1a1a); g.fillRect(0, 0, W, H); g.fillStyle = hx(0xffebb2); g.textAlign = 'left';
    g.font = 'bold ' + Math.round(H * 0.2) + 'px Arial'; g.fillText(b.name, W * 0.05, H * 0.27);
    g.font = Math.round(H * 0.19) + 'px Arial';
    g.fillText(on ? 'coil ' + coil + ' C (example)' : 'idle, solenoid shut', W * 0.05, H * 0.57);
    g.fillText(on ? 'TD ' + (box - coil) + ' K' : '', W * 0.05, H * 0.85);
    b.disp.material.map.needsUpdate = true;
  };
  const show = () => {
    panel(boxes.cool, md.cool, 2, 1); panel(boxes.frz, md.frz, -20, md.frzOn);
    boxes.cool.frostM.opacity = md.cool < -20 ? 0.85 : 0; boxes.frz.frostM.opacity = 0.3;
    epr.visible = !!md.epr; eprPipe.visible = !md.epr;
    eprL.setText(md.epr ? 'EPR holds the cooler coil up' : 'no EPR here'); eprL.position.set(eprX, YS + (md.epr ? 0.32 : 0.12), ZS);
    hinge.rotation.z = md.frzOn ? -0.9 : 0;
    fFrz.visible = !!md.frzOn;
    state.setText(md.msg);
  };
  const S = {
    camera: { pos: [-0.1, 2.0, 3.9], target: [-0.1, 0.75, -0.2], fov: 42 },
    floorY: -0.02,
    minDistance: 0.6,
    modes: [{ id: 'epr', label: 'With EPR' }, { id: 'noepr', label: 'Without EPR' }, { id: 'idle', label: 'Freezer idle' }],
    setMode(id) { md = MODES[id]; show(); },
    settle() { show(); },
    update(dt) { [fCool, fFrz, fCom].forEach(f => f.visible !== false && f.userData.update(dt)); },
    info: {},
  };
  show();
  return S;
}
