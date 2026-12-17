// Freezer box load, Level 2 F3. A cutaway walk-in freezer at -18 C with the four parts of its 24-hour load shown as
// streams of heat moving into the box: transmission through the insulated panels, air change at the open door,
// product (1000 kg of beef a day), and miscellaneous gains from a person, the light, the fan motors and defrost.
// A board beside it adds them up with the numbers from Worked example 8 and divides by the run time. The slider sets
// the hours a day the system is allowed to run. Example values only. Real jobs use published product tables.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const m = P.mats();
  // Worked example 8, kJ per 24 hours
  const STEP = [['Cool to freezing, 5 to -2 C', 1000 * 3.1 * 7], ['Freeze (latent heat)', 1000 * 230], ['Cool below freezing, -2 to -18 C', 1000 * 1.7 * 16]];
  const PROD = STEP.reduce((s, r) => s + r[1], 0);
  const COL = { tr: 0xd2181f, air: 0xffbc00, prod: 0x286864, misc: 0x8a5a3c };
  const PARTS = [['tr', 'Transmission (600 W x 24 h)', 0.6 * 86400], ['air', 'Air change', 40000], ['prod', 'Product', PROD], ['misc', 'Miscellaneous', 30000]];
  const TOTAL = PARTS.reduce((s, r) => s + r[2], 0);
  let hours = 18, mode = 'all';

  // ---------------------------------------------------------------- insulated panel box, front cut away
  const skinM = new THREE.MeshStandardMaterial({ color: 0xeef0f2, roughness: 0.5, metalness: 0.2 });
  const foamM = new THREE.MeshStandardMaterial({ color: 0xf2d27a, roughness: 0.95 });
  const bx = (w, h, d, mat, x, y, z) => { const b = P.box(w, h, d, mat, 0.004); b.position.set(x, y, z); scene.add(b); return b; };
  const BX = -1.35, BW = 1.9, BH = 1.35, BD = 1.4, T = 0.1, SK = 0.012;
  // a panel is two metal skins with foam between, so the cut edge at the front shows the sandwich
  const panel = (axis, w, h, x, y, z) => {
    if (axis === 'x') { bx(SK, h, w, skinM, x - T / 2 + SK / 2, y, z); bx(T - 2 * SK, h, w, foamM, x, y, z); bx(SK, h, w, skinM, x + T / 2 - SK / 2, y, z); }
    else if (axis === 'z') { bx(w, h, SK, skinM, x, y, z - T / 2 + SK / 2); bx(w, h, T - 2 * SK, foamM, x, y, z); bx(w, h, SK, skinM, x, y, z + T / 2 - SK / 2); }
    else { bx(w, SK, h, skinM, x, y - T / 2 + SK / 2, z); bx(w, T - 2 * SK, h, foamM, x, y, z); bx(w, SK, h, skinM, x, y + T / 2 - SK / 2, z); }
  };
  panel('y', BW, BD, BX, T / 2, 0);                                  // insulated floor
  panel('z', BW, BH, BX, BH / 2 + T / 2, -BD / 2);                   // back wall
  panel('x', BD, BH, BX - BW / 2, BH / 2 + T / 2, 0);                // left wall
  const DW = 0.55, DZ = 0.2;                                           // door opening in the right wall
  panel('x', BD / 2 + DZ - DW / 2 - 0.02, BH, BX + BW / 2, BH / 2 + T / 2, -BD / 2 + (BD / 2 + DZ - DW / 2) / 2);
  panel('x', BD / 2 - DZ - DW / 2, BH, BX + BW / 2, BH / 2 + T / 2, BD / 2 - (BD / 2 - DZ - DW / 2) / 2);
  bx(T, 0.22, DW, skinM, BX + BW / 2, BH + T / 2 - 0.11 + 0.02, DZ);
  panel('y', BW, BD * 0.55, BX, BH + T, -BD * 0.225);                 // part of the ceiling
  const door = new THREE.Group(); door.position.set(BX + BW / 2 + T / 2, T, DZ + DW / 2); scene.add(door);
  const dp = P.box(0.08, BH - 0.24, DW - 0.02, foamM, 0.004); dp.position.set(0.04, (BH - 0.24) / 2, -(DW - 0.02) / 2); door.add(dp);
  const dsk = P.box(0.012, BH - 0.22, DW, skinM, 0.004); dsk.position.set(0.086, (BH - 0.22) / 2, -DW / 2); door.add(dsk);
  door.rotation.y = -1.1;
  // strip curtain hanging in the doorway
  const stripM = new THREE.MeshStandardMaterial({ color: 0xdde8ff, transparent: true, opacity: 0.35, roughness: 0.2, depthWrite: false });
  for (let i = 0; i < 5; i++) bx(0.006, BH - 0.32, 0.1, stripM, BX + BW / 2 - 0.06, T + (BH - 0.32) / 2 + 0.06, DZ - DW / 2 + 0.06 + i * 0.105);

  // ---------------------------------------------------------------- unit cooler, light, product, person
  const ucM = new THREE.MeshPhysicalMaterial({ color: 0xe8e6e1, roughness: 0.45, clearcoat: 0.5 });
  const UY = BH - 0.12, UZ = -BD / 2 + T / 2 + 0.2;
  bx(1.0, 0.32, 0.36, ucM, BX - 0.1, UY, UZ);
  const coil = P.finCoil({ w: 0.9, h: 0.26, d: 0.06, rows: 2, passes: 6 }); coil.position.set(BX - 0.1, UY, UZ + 0.19); scene.add(coil);
  const heatM = new THREE.MeshStandardMaterial({ color: 0x5a1010, emissive: 0xff3010, emissiveIntensity: 0.0, roughness: 0.5 });
  [-0.06, 0.06].forEach(dy => { const r = P.cyl(0.008, 0.9, heatM, 12); r.rotation.z = Math.PI / 2; r.position.set(BX - 0.1, UY + dy, UZ + 0.225); scene.add(r); });
  const fans = [-0.35, 0.15].map(dx => { const f = P.propFan({ r: 0.1 }); f.position.set(BX - 0.1 + dx, UY, UZ + 0.235); scene.add(f); return f; });
  const lampM = new THREE.MeshStandardMaterial({ color: 0xfff8e6, emissive: 0xfff2c0, emissiveIntensity: 0.9 });
  bx(0.5, 0.04, 0.12, lampM, BX - 0.1, BH + T / 2 - 0.03, 0.0);
  const palM = new THREE.MeshStandardMaterial({ color: 0xb08850, roughness: 0.9 });
  const PX = BX - 0.35, PZ = 0.18;
  bx(0.8, 0.1, 0.6, palM, PX, T + 0.05, PZ);
  const boxM = new THREE.MeshStandardMaterial({ color: 0xc9a04a, roughness: 0.85 });
  const prodBoxes = [];
  for (let iy = 0; iy < 3; iy++) for (let ix = 0; ix < 3; ix++) for (let iz = 0; iz < 2; iz++) prodBoxes.push(bx(0.25, 0.17, 0.28, boxM, PX - 0.26 + ix * 0.26, T + 0.19 + iy * 0.175, PZ - 0.145 + iz * 0.29));
  const tag = P.decal(0.34, 0.12, (g, W, H) => { g.fillStyle = hx(0xffffff); g.fillRect(0, 0, W, H); g.fillStyle = hx(0x1a1a1a); g.font = 'bold ' + Math.round(H * 0.42) + 'px Arial'; g.textAlign = 'center'; g.fillText('BEEF  1000 kg', W / 2, H * 0.62); }, 1400);
  tag.position.set(PX, T + 0.36, PZ + 0.3); scene.add(tag);
  const personM = new THREE.MeshStandardMaterial({ color: 0x16338c, roughness: 0.7 });
  const person = new THREE.Group(); person.position.set(BX + 0.55, T, 0.25); scene.add(person);
  const body = P.cyl(0.11, 0.6, personM, 20); body.position.y = 0.62; person.add(body);
  [-0.06, 0.06].forEach(dx => { const lg = P.cyl(0.045, 0.34, new THREE.MeshStandardMaterial({ color: 0x4a4e54, roughness: 0.7 }), 12); lg.position.set(dx, 0.17, 0); person.add(lg); });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.085, 20, 14), new THREE.MeshStandardMaterial({ color: 0x8a5a3c, roughness: 0.6 })); head.position.y = 1.03; person.add(head);
  const hat = new THREE.Mesh(new THREE.SphereGeometry(0.09, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffbc00, roughness: 0.5 })); hat.position.y = 1.05; person.add(hat);

  // ---------------------------------------------------------------- heat streams, one colour per part of the load
  const streams = { tr: [], air: [], prod: [], misc: [] };
  const add = (k, o) => { const s = P.airStream(Object.assign({ color: COL[k], size: 0.011, speed: 0.22 }, o)); scene.add(s); streams[k].push(s); return s; };
  add('tr', { from: V(BX, 0.75, -BD / 2 - 0.35), to: V(BX, 0.75, -BD / 2 + 0.15), spread: [1.5, 0.9], n: 90 });
  add('tr', { from: V(BX - BW / 2 - 0.35, 0.75, 0), to: V(BX - BW / 2 + 0.15, 0.75, 0), spread: [1.1, 0.9], n: 70 });
  add('tr', { from: V(BX, BH + 0.45, -0.3), to: V(BX, BH - 0.05, -0.3), spread: [1.5, 0.6], n: 70 });
  add('tr', { from: V(BX, -0.3, 0), to: V(BX, 0.16, 0), spread: [1.5, 1.0], n: 50 });
  add('air', { from: V(BX + BW / 2 + 0.6, T + BH * 0.78, DZ), to: V(BX + BW / 2 - 0.45, T + BH * 0.7, DZ), spread: [0.35, 0.18], n: 90, speed: 0.3, size: 0.014 });
  const spill = P.airStream({ from: V(BX + BW / 2 - 0.3, T + 0.25, DZ), to: V(BX + BW / 2 + 0.7, T + 0.08, DZ), spread: [0.35, 0.12], n: 60, color: 0x99c8ee, size: 0.012, speed: 0.3 });
  scene.add(spill); streams.air.push(spill);
  add('prod', { from: V(PX, T + 0.7, PZ), to: V(BX - 0.1, UY - 0.12, UZ + 0.3), spread: [0.5, 0.35], n: 110, speed: 0.2 });
  add('misc', { from: V(BX + 0.55, 1.15, 0.25), to: V(BX + 0.15, UY - 0.1, UZ + 0.3), spread: [0.18, 0.18], n: 40 });
  add('misc', { from: V(BX - 0.1, BH + T / 2 - 0.08, 0.0), to: V(BX - 0.1, UY - 0.1, UZ + 0.3), spread: [0.3, 0.1], n: 35 });

  // ---------------------------------------------------------------- the board: add the parts, divide by run time
  const CW = 1.95, CH = 1.5, CX = 1.45, CY = 0.85;
  const board = P.decal(CW, CH, () => {}, 760);
  board.material = new THREE.MeshBasicMaterial({ map: board.material.map, toneMapped: false }); board.position.set(CX, CY, 0); scene.add(board);
  bx(CW + 0.06, CH + 0.06, 0.03, new THREE.MeshStandardMaterial({ color: 0x4a4e54, roughness: 0.6 }), CX, CY, -0.02);
  const fmt = v => Math.round(v).toLocaleString('en-CA').replace(/,/g, ' ');
  const draw = () => {
    const g = board.material.map.image.getContext('2d'), W = g.canvas.width, H = g.canvas.height;
    g.fillStyle = hx(0xfbfaf6); g.fillRect(0, 0, W, H);
    const L = W * 0.05, R = W * 0.95;
    g.fillStyle = hx(0x1a1a1a); g.textAlign = 'left'; g.font = 'bold ' + Math.round(H * 0.05) + 'px Arial';
    g.fillText(mode === 'product' ? 'Product load: three steps' : '24-hour freezer load', L, H * 0.08);
    g.font = Math.round(H * 0.032) + 'px Arial'; g.fillStyle = hx(0x625d58);
    g.fillText('Worked example 8. Example values, kJ per 24 hours', L, H * 0.13);
    const rows = mode === 'product' ? STEP.map((r, i) => ['prod', r[0], r[1], [0.55, 1, 0.75][i]]) : PARTS.map(r => [r[0], r[1], r[2], 1]);
    const ref = mode === 'product' ? PROD : TOTAL;
    const BL = L, BR = W * 0.66, rowH = H * 0.115, top = H * 0.2;
    rows.forEach(([k, name, v, a], i) => {
      const y = top + i * rowH;
      g.fillStyle = hx(0x1a1a1a); g.font = Math.round(H * 0.036) + 'px Arial'; g.textAlign = 'left'; g.fillText(name, BL, y);
      g.fillStyle = hx(0xece8e2); g.fillRect(BL, y + H * 0.015, BR - BL, H * 0.045);
      g.globalAlpha = a; g.fillStyle = hx(COL[k]); g.fillRect(BL, y + H * 0.015, (BR - BL) * v / ref, H * 0.045); g.globalAlpha = 1;
      g.fillStyle = hx(0x1a1a1a); g.textAlign = 'right'; g.font = 'bold ' + Math.round(H * 0.038) + 'px Arial'; g.fillText(fmt(v), W * 0.84, y + H * 0.052);
      g.font = Math.round(H * 0.034) + 'px Arial'; g.fillStyle = hx(0x625d58); g.fillText(Math.round(100 * v / ref) + '%', R, y + H * 0.052);
    });
    let y = top + rows.length * rowH + H * 0.01;
    g.strokeStyle = hx(0x1a1a1a); g.lineWidth = 3; g.beginPath(); g.moveTo(L, y); g.lineTo(R, y); g.stroke();
    g.textAlign = 'left'; g.fillStyle = hx(0x1a1a1a); g.font = 'bold ' + Math.round(H * 0.042) + 'px Arial';
    g.fillText(mode === 'product' ? 'Product total' : 'Total for 24 hours', L, y + H * 0.06);
    g.textAlign = 'right'; g.fillText(fmt(ref) + ' kJ', W * 0.84, y + H * 0.06);
    y += H * 0.13;
    g.textAlign = 'left';
    if (mode === 'product') {
      g.font = Math.round(H * 0.036) + 'px Arial'; g.fillStyle = hx(0x1a1a1a);
      g.fillText('Freezing the water in the meat is ' + Math.round(100 * STEP[1][1] / PROD) + '% of the product load.', L, y);
      g.fillText('The two sensible steps together are only ' + Math.round(100 * (STEP[0][1] + STEP[2][1]) / PROD) + '%.', L, y + H * 0.055);
    } else {
      const kw = TOTAL / (hours * 3600);
      g.font = Math.round(H * 0.038) + 'px Arial'; g.fillStyle = hx(0x1a1a1a);
      g.fillText(fmt(TOTAL) + ' kJ  /  (' + hours + ' h x 3600 s)  =', L, y);
      g.fillStyle = hx(0x940010); g.font = 'bold ' + Math.round(H * 0.075) + 'px Arial'; g.fillText(kw.toFixed(2) + ' kW', L, y + H * 0.1);
      g.font = Math.round(H * 0.032) + 'px Arial'; g.fillStyle = hx(hours >= 24 ? 0x940010 : 0x625d58);
      g.fillText(hours >= 24 ? 'Running 24 h leaves no time for defrost. Do not size a freezer this way.' : 'Run time allows ' + (24 - hours) + ' h a day for defrost and off cycles.', L, y + H * 0.16);
    }
    board.material.map.needsUpdate = true;
  };

  const Lb = (tx, p, cls) => { const l = ctx.label(tx, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  Lb('freezer at -18 C', V(BX - 0.5, BH + T + 0.25, -0.3), 'lo');
  const labs = {
    tr: Lb('transmission through the panels', V(BX - BW / 2 - 0.15, 1.55, -0.2)),
    air: Lb('air change at the door', V(BX + BW / 2 + 0.45, T + BH + 0.05, DZ + 0.2)),
    prod: Lb('product: 1000 kg of beef a day', V(PX, T + 0.82, PZ + 0.45)),
    misc: Lb('people, lights, fans, defrost', V(BX + 0.62, 1.28, 0.45)),
  };
  const state = Lb('', V(0, 1.95, 0), 'hi');
  const show = () => {
    Object.entries(streams).forEach(([k, arr]) => arr.forEach(s => { s.material.opacity = mode === 'product' ? (k === 'prod' ? 0.75 : 0.08) : 0.55; }));
    Object.entries(labs).forEach(([k, l]) => { l.visible = mode !== 'product' || k === 'prod'; });
    heatM.emissiveIntensity = mode === 'product' ? 0 : 0.6;
    state.setText(mode === 'product' ? 'The product brings most of the load, and most of that is the latent heat of freezing'
      : 'Four parts added for 24 hours, then divided by the hours the system can run');
    draw();
  };
  const S = {
    camera: { pos: [-0.05, 1.45, 5.3], target: [-0.05, 0.8, 0], fov: 42 },
    floorY: -0.02,
    minDistance: 0.6,
    modes: [{ id: 'all', label: 'All four parts' }, { id: 'product', label: 'Product load' }],
    sliders: [{ id: 'hours', label: 'Run time', min: 12, max: 24, step: 1, value: 18, unit: ' h a day' }],
    setMode(id) { mode = id; if (id === 'all') { hours = 18; S.sliders[0].sync && S.sliders[0].sync(18); } show(); },
    setSlider(id, v) { hours = Math.round(v); if (mode === 'product') mode = 'all'; show(); },
    settle() { show(); },
    update(dt) {
      fans.forEach(f => f.userData.spin(dt, 1200));
      Object.values(streams).forEach(arr => arr.forEach(s => s.userData.update(dt)));
    },
    info: {},
  };
  show();
  return S;
}
