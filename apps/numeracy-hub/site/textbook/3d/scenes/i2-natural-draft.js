// Natural draft, Level 2 I2, Worked example 2 at full scale in metres. A gas water heater with a draft hood vents up
// a single wall vent h metres tall. Beside the vent stands a ghost column of outdoor air of the same height. The hot
// flue gas column weighs less than the cold outdoor column, and the difference in weight per square metre is the
// draft, Draft = h x g x (outdoor density - flue density), with density about 353 / T in kelvin at atmospheric
// pressure. The board shows the weight of each column as a bar and the difference between them. Sliders change the
// outdoor temperature, the flue gas temperature and the vent height. The result is the theoretical draft. Friction in
// the vent makes the real draft smaller.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.7 }, o));
  const G = 9.81;
  const st = { tOut: 0, tFlue: 150, h: 6 };
  const calc = () => { const ro = 353 / (st.tOut + 273), rf = 353 / (st.tFlue + 273); return { ro, rf, po: st.h * G * ro, pf: st.h * G * rf, d: st.h * G * (ro - rf) }; };

  // ---------------------------------------------------------------- ground and water heater
  const ground = P.box(7, 0.1, 4, std(0x9aa08f, { roughness: 1 }), 0.01); ground.position.set(0.6, -0.05, 0); scene.add(ground);
  const tankM = new THREE.MeshPhysicalMaterial({ color: 0xeef0f2, roughness: 0.4, metalness: 0.2, clearcoat: 0.5 });
  const tank = P.cyl(0.28, 1.4, tankM, 40); tank.position.set(0, 0.72, 0); scene.add(tank);
  const top = P.cyl(0.29, 0.04, std(0x4a4e54, { metalness: 0.5 }), 40); top.position.set(0, 1.44, 0); scene.add(top);
  const hood = P.cyl(0.14, 0.14, std(0x8a9096, { metalness: 0.6, roughness: 0.35 }), 30); hood.position.set(0, 1.55, 0); scene.add(hood);
  const burnerGlow = new THREE.Mesh(new THREE.CircleGeometry(0.06, 20), new THREE.MeshBasicMaterial({ color: 0x3f6bff })); burnerGlow.position.set(0, 0.12, 0.282); scene.add(burnerGlow);
  // gas line and control
  scene.add(P.tube([V(-0.9, 0.35, 0), V(-0.4, 0.35, 0), V(-0.29, 0.35, 0)], 0.012, std(0x1a1a1a, { metalness: 0.5 })));
  const gv = P.box(0.12, 0.14, 0.1, std(0x4a4e54), 0.01); gv.position.set(-0.32, 0.35, 0.05); scene.add(gv);

  // ---------------------------------------------------------------- vent and outdoor column, rebuilt when height changes
  const Y0 = 1.62, OX = 1.5;
  const ventM = new THREE.MeshPhysicalMaterial({ color: 0xc9ced3, metalness: 0.5, roughness: 0.3, transparent: true, opacity: 0.35, depthWrite: false });
  const flueFill = new THREE.MeshBasicMaterial({ color: 0xd2181f, transparent: true, opacity: 0.18, depthWrite: false });
  const outFill = new THREE.MeshBasicMaterial({ color: 0x16338c, transparent: true, opacity: 0.16, depthWrite: false });
  const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1, 32, 1, true), ventM); scene.add(vent);
  const flueCol = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 1, 32), flueFill); scene.add(flueCol);
  const outCol = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1, 32), outFill); scene.add(outCol);
  const outEdge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CylinderGeometry(0.14, 0.14, 1, 16)), new THREE.LineBasicMaterial({ color: 0x16338c, transparent: true, opacity: 0.5 })); scene.add(outEdge);
  const cap = P.cyl(0.18, 0.05, std(0x4a4e54, { metalness: 0.5 }), 24); scene.add(cap);
  const dimL = P.decal(0.5, 1, () => {}, 300); dimL.material = new THREE.MeshBasicMaterial({ map: dimL.material.map, transparent: true, toneMapped: false }); scene.add(dimL);
  let rise = null, sink = null;
  const rebuild = () => {
    const h = st.h, yc = Y0 + h / 2;
    [vent, flueCol].forEach(o => { o.scale.y = h; o.position.set(0, yc, 0); });
    [outCol, outEdge].forEach(o => { o.scale.y = h; o.position.set(OX, yc, 0); });
    cap.position.set(0, Y0 + h + 0.15, 0);
    dimL.scale.y = h; dimL.position.set(OX + 0.55, yc, 0);
    const g = dimL.material.map.image.getContext('2d'), W = g.canvas.width, H = g.canvas.height;
    g.clearRect(0, 0, W, H); g.strokeStyle = hx(0x1a1a1a); g.lineWidth = 5;
    g.beginPath(); g.moveTo(W * 0.3, 2); g.lineTo(W * 0.3, H - 2); g.moveTo(W * 0.1, 3); g.lineTo(W * 0.5, 3); g.moveTo(W * 0.1, H - 3); g.lineTo(W * 0.5, H - 3); g.stroke();
    dimL.material.map.needsUpdate = true;
    if (rise) scene.remove(rise); if (sink) scene.remove(sink);
    rise = P.airStream({ from: V(0, Y0, 0), to: V(0, Y0 + h + 0.6, 0), spread: [0.12, 0.12], n: Math.round(40 + h * 12), color: 0xd2181f, size: 0.02, speed: 0.8 }); scene.add(rise);
    sink = P.airStream({ from: V(OX, Y0 + h, 0), to: V(OX, Y0, 0), spread: [0.12, 0.12], n: Math.round(30 + h * 8), color: 0x16338c, size: 0.016, speed: 0.15 }); scene.add(sink);
  };
  const inAir = P.airStream({ from: V(-1.2, 0.15, 0.6), to: V(-0.1, 0.12, 0.3), spread: [0.3, 0.2], n: 50, color: 0x99c8ee, size: 0.018, speed: 0.4 }); scene.add(inAir);

  // ---------------------------------------------------------------- board
  const BW = 3.3, BH = 4.0, BXp = 4.3;
  const board = P.decal(BW, BH, () => {}, 420);
  board.material = new THREE.MeshBasicMaterial({ map: board.material.map, toneMapped: false }); scene.add(board);
  const back = P.box(BW + 0.08, BH + 0.08, 0.04, std(0x4a4e54), 0.01); back.position.z = -0.03; board.add(back);
  const draw = () => {
    const c = calc(), g = board.material.map.image.getContext('2d'), W = g.canvas.width, H = g.canvas.height;
    g.fillStyle = hx(0xfbfaf6); g.fillRect(0, 0, W, H);
    g.fillStyle = hx(0x1a1a1a); g.textAlign = 'left'; g.font = 'bold ' + Math.round(H * 0.04) + 'px Arial'; g.fillText('Weight of each column', W * 0.06, H * 0.06);
    g.font = Math.round(H * 0.026) + 'px Arial'; g.fillStyle = hx(0x625d58); g.fillText('per square metre, h x g x density, in Pa', W * 0.06, H * 0.1);
    const B = H * 0.62, T = H * 0.16, maxP = c.po * 1.2;
    const bar = (x, p, col, name, rho) => {
      const bh = (B - T) * p / maxP; g.fillStyle = hx(col); g.fillRect(x, B - bh, W * 0.22, bh);
      g.fillStyle = hx(0x1a1a1a); g.textAlign = 'center'; g.font = 'bold ' + Math.round(H * 0.032) + 'px Arial'; g.fillText(p.toFixed(1) + ' Pa', x + W * 0.11, B - bh - H * 0.015);
      g.font = Math.round(H * 0.026) + 'px Arial'; g.fillText(name, x + W * 0.11, B + H * 0.035); g.fillText(rho.toFixed(2) + ' kg/m3', x + W * 0.11, B + H * 0.065);
    };
    g.strokeStyle = hx(0x1a1a1a); g.lineWidth = 3; g.beginPath(); g.moveTo(W * 0.06, B); g.lineTo(W * 0.94, B); g.stroke();
    bar(W * 0.12, c.po, 0x16338c, 'outdoor air ' + st.tOut + ' C', c.ro);
    bar(W * 0.42, c.pf, 0xd2181f, 'flue gas ' + st.tFlue + ' C', c.rf);
    const dh = (B - T) * c.d / maxP; g.fillStyle = hx(0xffbc00); g.fillRect(W * 0.72, B - dh, W * 0.18, dh);
    g.fillStyle = hx(0x1a1a1a); g.textAlign = 'center'; g.font = 'bold ' + Math.round(H * 0.032) + 'px Arial'; g.fillText('draft', W * 0.81, B + H * 0.035);
    g.textAlign = 'left'; g.font = Math.round(H * 0.03) + 'px Arial';
    g.fillText('Draft = ' + st.h + ' x 9.81 x (' + c.ro.toFixed(2) + ' - ' + c.rf.toFixed(2) + ')', W * 0.06, H * 0.76);
    g.fillStyle = hx(0x940010); g.font = 'bold ' + Math.round(H * 0.06) + 'px Arial'; g.fillText(c.d.toFixed(0) + ' Pa  =  ' + (c.d / 249).toFixed(2) + ' in. w.c.', W * 0.06, H * 0.85);
    g.fillStyle = hx(0x625d58); g.font = Math.round(H * 0.025) + 'px Arial';
    g.fillText('Theoretical draft. Friction in the vent makes the real draft smaller.', W * 0.06, H * 0.92);
    g.fillText('Density about 353 / T, with T in kelvin.', W * 0.06, H * 0.96);
    board.material.map.needsUpdate = true;
  };
  const Lb = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const s0 = l.setText; l.setText = s => { s0(s); l.visible = !!s; }; return l; };
  const lFlue = Lb('', V(-0.25, 0, 0), 'hi'), lOut = Lb('', V(OX, 0, 0), 'lo'), lh = Lb('', V(OX + 0.85, 0, 0));
  Lb('water heater and draft hood', V(-0.6, 1.2, 0.3)); Lb('combustion air in', V(-1.1, 0.35, 0.6), 'lo');
  const state = Lb('', V(1.6, 0, -0.5), 'hi');
  const show = () => {
    const c = calc();
    rebuild();
    board.position.set(BXp, Math.max(BH / 2 + 0.1, Y0 + st.h / 2), 0.2);
    lFlue.position.set(-0.35, Y0 + st.h * 0.65, 0); lFlue.setText('hot, light flue gas ' + st.tFlue + ' C');
    lOut.position.set(OX, Y0 + st.h * 0.35, 0); lOut.setText('same height of outdoor air ' + st.tOut + ' C');
    lh.position.set(OX + 0.55, Y0 + st.h * 0.8, 0); lh.setText('h = ' + st.h + ' m');
    state.position.set(2.2, Y0 + st.h + 0.9, 0); state.setText(st.tOut >= 15 ? 'Mild weather: a smaller temperature difference gives a weaker draft' : 'Cold outdoor air is heavier than the hot flue gas. The difference pushes the flue gas up');
        draw();
  };
  const S = {
    camera: { pos: [2.2, 4.6, 13.0], target: [2.2, 3.9, 0], fov: 44 },
    floorY: -0.1,
    minDistance: 1.0,
    modes: [{ id: 'cold', label: 'Cold day (0 C)' }, { id: 'mild', label: 'Mild day (20 C)' }],
    sliders: [
      { id: 'tOut', label: 'Outdoor air', min: -30, max: 30, step: 1, value: 0, unit: ' C' },
      { id: 'tFlue', label: 'Flue gas', min: 80, max: 250, step: 5, value: 150, unit: ' C' },
      { id: 'h', label: 'Vent height', min: 2, max: 12, step: 0.5, value: 6, unit: ' m' },
    ],
    setMode(id) { st.tOut = id === 'mild' ? 20 : 0; st.tFlue = 150; st.h = 6; S.sliders.forEach(s => s.sync && s.sync(st[s.id])); show(); },
    setSlider(id, v) { st[id] = v; show(); },
    settle() { show(); },
    update(dt) { [rise, sink, inAir].forEach(s => s && s.userData.update(dt)); },
    info: {},
  };
  show();
  return S;
}
