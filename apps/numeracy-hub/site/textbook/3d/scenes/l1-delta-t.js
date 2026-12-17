// The temperature split (delta T) test on a furnace with a cased A-coil above it, at full scale in metres. The blower
// door and the front of the coil case are off. Return air comes in through the filter at the side, the blower pushes
// it up through the A-coil, and it leaves through the supply plenum. One probe thermometer reads return air just below
// the coil and one reads supply air just above it, both out of direct radiant heat from the coil. The worked example
// reads 24 and 12, a 12 K split. The other two views show example readings for a low split and a high split, with a
// clogged filter for the high split, to set against the causes in the text.
export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const css = hex => new THREE.Color(hex).getStyle();

  // ---------------------------------------------------------------- floor and cabinets
  const floor = P.box(4, 0.1, 3, new THREE.MeshStandardMaterial({ color: 0xa9a59d, roughness: 0.95 }), 0.02); floor.position.set(0, -0.05, 0.2); scene.add(floor);
  const sheet = new THREE.MeshPhysicalMaterial({ color: 0xd9d6cf, roughness: 0.5, metalness: 0.2, clearcoat: 0.4, side: THREE.DoubleSide });
  const galv = new THREE.MeshPhysicalMaterial({ color: 0xb9bec4, metalness: 0.7, roughness: 0.4, side: THREE.DoubleSide });
  const W = 0.5, D = 0.7;
  const shell = (y0, y1, mat, front = false) => {
    const h = y1 - y0, g = new THREE.Group();
    [[-1], [1]].forEach(([s]) => { const p = P.box(0.012, h, D, mat, 0.003); p.position.set(s * (W / 2 - 0.006), y0 + h / 2, 0); g.add(p); });
    const back = P.box(W, h, 0.012, mat, 0.003); back.position.set(0, y0 + h / 2, -D / 2 + 0.006); g.add(back);
    if (front) { const f = P.box(W, h, 0.012, mat, 0.003); f.position.set(0, y0 + h / 2, D / 2 - 0.006); g.add(f); }
    scene.add(g); return g;
  };
  shell(0, 0.82, sheet);                                               // furnace, blower door off
  const deck = P.box(W, 0.012, D, sheet, 0.003); deck.position.set(0, 0.82, 0); scene.add(deck);
  const deckHole = P.box(W - 0.08, 0.014, D - 0.12, new THREE.MeshStandardMaterial({ color: 0x1c1d20 }), 0.002); deckHole.position.set(0, 0.822, 0); scene.add(deckHole);
  deckHole.visible = false;
  shell(0.82, 1.34, sheet);                                            // coil case, front off
  const pl = shell(1.34, 1.68, galv, true);                            // supply plenum
  const plTop = P.box(W, 0.012, D, galv, 0.003); plTop.position.set(0, 1.68, 0); scene.add(plTop);
  const furnTag = P.nameplate(['FURNACE', 'upflow'], 0.12, 0.05); furnTag.position.set(-0.24 + 0.001, 0.62, 0.1); furnTag.rotation.y = -Math.PI / 2; scene.add(furnTag);

  // ---------------------------------------------------------------- blower and heat exchanger
  const BL = P.blower({ r: 0.14, w: 0.3 }); BL.position.set(0, 0.24, 0.02); scene.add(BL);
  const hx = new THREE.Group(); hx.position.set(0, 0.62, 0); scene.add(hx);
  for (let i = 0; i < 4; i++) { const c = P.box(0.09, 0.24, 0.5, new THREE.MeshPhysicalMaterial({ color: 0x6b6f75, metalness: 0.7, roughness: 0.45 }), 0.02); c.position.x = -0.165 + i * 0.11; hx.add(c); }
  const blDeck = P.box(W, 0.012, D, sheet, 0.003); blDeck.position.set(0, 0.46, 0); scene.add(blDeck);

  // ---------------------------------------------------------------- cased A-coil and drain pan
  const pan = P.box(W - 0.03, 0.04, D - 0.03, new THREE.MeshPhysicalMaterial({ color: 0x2b2d31, roughness: 0.6 }), 0.006); pan.position.set(0, 0.85, 0); scene.add(pan);
  [-1, 1].forEach(s => {
    const g = new THREE.Group(); g.position.set(s * 0.19, 0.87, 0); g.rotation.z = s * 0.42; scene.add(g);
    const c = P.finCoil({ w: 0.6, h: 0.44, d: 0.07, rows: 3, passes: 8, fpi: 8 }); c.rotation.y = Math.PI / 2; g.add(c);
  });
  const apex = P.box(0.06, 0.01, 0.62, sheet, 0.002); apex.position.set(0, 1.27, 0); scene.add(apex);
  const coilTag = P.nameplate(['CASED A-COIL', 'evaporator'], 0.12, 0.05); coilTag.position.set(0.249, 1.2, 0.18); coilTag.rotation.y = Math.PI / 2; scene.add(coilTag);

  // ---------------------------------------------------------------- filter and ducts
  const filterMat = new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.95 });
  const FR = new THREE.Group(); FR.position.set(-0.262, 0.26, 0); scene.add(FR);
  const fFrame = P.box(0.03, 0.42, 0.62, new THREE.MeshStandardMaterial({ color: 0x8a6a40, roughness: 0.9 }), 0.003); FR.add(fFrame);
  const pleats = new THREE.Group(); FR.add(pleats);
  for (let i = 0; i < 24; i++) { const p = P.box(0.024, 0.4, 0.024, filterMat, 0.002); p.position.set(0, 0, -0.29 + i * 0.025); p.rotation.y = (i % 2 ? 1 : -1) * 0.6; pleats.add(p); }
  const ductRet = P.box(0.6, 0.42, 0.55, galv, 0.004); ductRet.position.set(-0.58, 0.26, 0); scene.add(ductRet);
  const ductSup = P.box(0.6, 0.26, 0.5, galv, 0.004); ductSup.position.set(0.55, 1.5, 0); scene.add(ductSup);
  [ductRet, ductSup].forEach(d => { d.material = galv.clone(); d.material.transparent = true; d.material.opacity = 0.35; d.material.depthWrite = false; });

  // ---------------------------------------------------------------- air
  const streams = [
    P.airStream({ from: V(-0.85, 0.26, 0), to: V(-0.28, 0.26, 0), spread: [0.16, 0.22], n: 60, color: 0xff9a4a, size: 0.017, speed: 0.5 }),
    P.airStream({ from: V(0, 0.48, 0), to: V(0, 0.86, 0), spread: [0.18, 0.24], n: 50, color: 0xff9a4a, size: 0.017, speed: 0.5 }),
    P.airStream({ from: V(0, 1.12, 0), to: V(0, 1.55, 0), spread: [0.18, 0.24], n: 50, color: 0x6fb4ff, size: 0.017, speed: 0.5 }),
    P.airStream({ from: V(0.28, 1.5, 0), to: V(0.85, 1.5, 0), spread: [0.1, 0.2], n: 60, color: 0x6fb4ff, size: 0.017, speed: 0.5 }),
  ];
  streams.forEach(st => { st.renderOrder = 5; scene.add(st); });

  // ---------------------------------------------------------------- probe thermometers
  const meter = (pos, rotY, stemDir) => {
    const g = new THREE.Group(); g.position.copy(pos); g.rotation.y = rotY; scene.add(g);
    const body = P.box(0.07, 0.13, 0.03, new THREE.MeshPhysicalMaterial({ color: 0xffbc00, roughness: 0.45, clearcoat: 0.6 }), 0.01); g.add(body);
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 160;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.055, 0.034), new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.6 })); scr.position.set(0, 0.03, 0.0155); g.add(scr);
    const btn = P.box(0.03, 0.012, 0.006, new THREE.MeshStandardMaterial({ color: 0x1b1c1f }), 0.003); btn.position.set(0, -0.02, 0.016); g.add(btn);
    const lead = P.tube([V(0, -0.065, 0), V(0, -0.11, 0.02), stemDir.clone().multiplyScalar(0.12).add(V(0, -0.14, 0.03))], 0.003, new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.6 }), { bend: 0.04, radial: 8 }); g.add(lead);
    g.userData.draw = (title, t) => { const c = cv.getContext('2d'); c.fillStyle = css(0xc9d6c4); c.fillRect(0, 0, 256, 160); c.fillStyle = css(0x1a1a1a); c.font = 'bold 30px Arial'; c.fillText(title, 16, 40); c.font = 'bold 82px Arial'; c.fillText(t.toFixed(1), 16, 128); c.font = 'bold 34px Arial'; c.fillText('°C', 186, 128); tex.needsUpdate = true; };
    return g;
  };
  // the probe stems go through the casing into the air stream
  const stem = (a, b) => { const t = P.tube([a, b], 0.0022, m.chrome, { radial: 10 }); scene.add(t); const tip = P.cyl(0.003, 0.012, m.chrome, 10); tip.position.copy(b); scene.add(tip); return t; };
  stem(V(0.18, 0.92, D / 2 + 0.05), V(0.0, 0.92, 0.12));
  stem(V(0.18, 1.45, D / 2 + 0.04), V(0.0, 1.45, 0.12));
  const mRet = meter(V(0.36, 0.95, D / 2 + 0.08), -0.35, V(-1, 0, -0.5));
  const mSup = meter(V(0.36, 1.48, D / 2 + 0.08), -0.35, V(-1, 0, -0.5));

  // ---------------------------------------------------------------- labels
  const Lb = (t, p, cls) => ctx.label(t, V(...p), cls ? { cls } : {});
  Lb('evaporator (cased A-coil)', [-0.05, 1.32, 0.35]);
  const rLab = Lb('', [0.62, 0.95, 0.45]);
  const sLab = Lb('', [0.62, 1.48, 0.45]);
  const fLab = Lb('filter', [-0.3, 0.02, 0.35], 'lo');
  const dt = Lb('', [-0.75, 1.65, 0.0], 'hi');
  const note = Lb('', [-0.45, 1.85, 0.0], 'lo');

  // ---------------------------------------------------------------- modes
  const MODES = {
    normal: { r: 24, s: 12, note: '', dirty: false, flow: 1 },
    low: { r: 24, s: 16, note: 'Example low split: low charge, restricted metering device, weak compressor or too much airflow', dirty: false, flow: 1 },
    high: { r: 24, s: 8, note: 'Example high split: too little airflow, here a clogged filter', dirty: true, flow: 0.45 },
  };
  MODES.normal.note = 'Compare with the manufacturer’s expected range and past readings';
  let mode = 'normal';
  const apply = () => {
    const M = MODES[mode];
    mRet.userData.draw('RETURN', M.r); mSup.userData.draw('SUPPLY', M.s); rLab.setText(`return air ${M.r} °C, just below the coil`); sLab.setText(`supply air ${M.s} °C, just above the coil`);
    dt.setText(`ΔT = ${M.r} - ${M.s} = ${M.r - M.s} K`); note.setText(M.note);
    filterMat.color.set(M.dirty ? 0x6b5e4a : 0xf2efe6); fLab.setText(M.dirty ? 'clogged filter' : 'filter');
  };
  apply();
  return {
    camera: { pos: [1.0, 1.6, 3.0], target: [0.05, 0.95, 0], fov: 36 },
    minDistance: 0.3,
    modes: [{ id: 'normal', label: 'Worked example' }, { id: 'low', label: 'Low split' }, { id: 'high', label: 'High split' }],
    setMode(id) { mode = id; apply(); },
    update(dt_) { const f = MODES[mode].flow; streams.forEach(st => st.userData.update(dt_ * f)); BL.userData.spin && BL.userData.spin(dt_, 900); },
    info: {},
  };
}
