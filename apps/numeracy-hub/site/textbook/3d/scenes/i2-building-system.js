// The building as a system, Level 2 I2. A tight house at full scale in metres, cut open at the front, with a basement.
// A natural draft water heater in the basement vents up through the house to the roof. Upstairs a range hood and a
// bath fan, and in the basement a clothes dryer, all push air out of the house. In the first view nothing brings air
// back in: the house goes negative, outdoor air is pulled down the vent, flue gas spills out of the draft hood into
// the basement and the CO alarm sounds. In the second view a make-up air duct with its damper open supplies the air
// the exhausts remove, the house stays near neutral and the vent draws normally. No pressure values are given: the
// amount depends on the house, and the test is done on site.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.7 }, o));
  const mk = (w, h, d, mat, x, y, z, r = 0.01) => { const b = P.box(w, h, d, mat, r); b.position.set(x, y, z); scene.add(b); return b; };
  const W = 9, D = 6, BF = -2.4, MF = 0, CL = 2.6;
  let mode = 'negative';

  // ---------------------------------------------------------------- house shell, front cut away
  const grass = std(0x9aa08f, { roughness: 1 });
  mk(14, 0.1, 3, grass, 0, -0.05, -D / 2 - 1.7); mk(2.5, 0.1, D + 3, grass, -W / 2 - 1.25, -0.05, 0); mk(2.5, 0.1, D + 3, grass, W / 2 + 1.25, -0.05, 0);
  [-1, 1].forEach(sx => mk(2.3, 2.4, D + 0.4, std(0x6b4a2e, { roughness: 1 }), sx * (W / 2 + 1.25), BF / 2 - 0.05, 0));
  const soil = std(0x6b4a2e, { roughness: 1 });
  mk(W + 0.8, 2.4, 0.4, soil, 0, BF / 2, -D / 2 - 0.2);
  const conc = std(0xb6b1a7, { roughness: 0.95 }), wallM = std(0xe8e2d8, { roughness: 0.9 }), floorM = std(0xc9b48f, { roughness: 0.8 });
  mk(W, 0.15, D, conc, 0, BF - 0.075, 0);
  mk(W, 2.4, 0.2, conc, 0, BF / 2, -D / 2); mk(0.2, 2.4, D, conc, -W / 2, BF / 2, 0); mk(0.2, 2.4, D, conc, W / 2, BF / 2, 0);
  mk(W, 0.2, D - 0.8, floorM, 0, -0.1, -0.4);
  mk(W, CL, 0.15, wallM, 0, CL / 2, -D / 2); mk(0.15, CL, D, wallM, -W / 2, CL / 2, 0); mk(0.15, CL, D, wallM, W / 2, CL / 2, 0);
  mk(W, 0.15, D, wallM, 0, CL + 0.075, 0);
  const roofM = std(0x55585e, { roughness: 0.85 });
  [-1].forEach(s => { const r = P.box(W + 0.4, 0.12, D / 2 / Math.cos(0.5) + 0.3, roofM, 0.01); r.position.set(0, CL + 0.15 + Math.tan(0.5) * D / 4, s * D / 4); r.rotation.x = s * 0.5; scene.add(r); });
  const RIDGE = CL + 0.15 + Math.tan(0.5) * D / 2;

  // ---------------------------------------------------------------- water heater and vent
  const WX = -2.8, WZ = -1.8;
  const tank = P.cyl(0.28, 1.4, new THREE.MeshPhysicalMaterial({ color: 0xeef0f2, roughness: 0.4, clearcoat: 0.5 }), 40); tank.position.set(WX, BF + 0.7, WZ); scene.add(tank);
  const hood = P.cyl(0.16, 0.16, std(0x8a9096, { metalness: 0.6, roughness: 0.35 }), 30); hood.position.set(WX, BF + 1.52, WZ); scene.add(hood);
  const ventM = std(0x8a9096, { metalness: 0.6, roughness: 0.35 });
  const ventTop = RIDGE + 0.3;
  const vent = P.cyl(0.08, ventTop - (BF + 1.6), ventM, 24); vent.position.set(WX, (ventTop + BF + 1.6) / 2, WZ); scene.add(vent);
  const ventCap = P.cyl(0.16, 0.06, std(0x4a4e54), 24); ventCap.position.set(WX, ventTop + 0.1, WZ); scene.add(ventCap);
  const burner = new THREE.Mesh(new THREE.CircleGeometry(0.06, 20), new THREE.MeshBasicMaterial({ color: 0x3f6bff })); burner.position.set(WX, BF + 0.12, WZ + 0.282); scene.add(burner);
  // CO alarm
  const alarm = P.box(0.16, 0.16, 0.05, std(0xfbfaf6), 0.02); alarm.position.set(-1.4, BF + 1.6, -D / 2 + 0.13); scene.add(alarm);
  const ledM = new THREE.MeshBasicMaterial({ color: 0x1d5e2c }); const led = new THREE.Mesh(new THREE.CircleGeometry(0.025, 16), ledM); led.position.set(-1.4, BF + 1.6, -D / 2 + 0.16); scene.add(led);
  const ringM = new THREE.MeshBasicMaterial({ color: 0xd2181f, transparent: true, opacity: 0, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.16, 32), ringM); ring.position.set(-1.4, BF + 1.6, -D / 2 + 0.17); scene.add(ring);

  // ---------------------------------------------------------------- exhaust equipment
  const stove = mk(0.76, 0.92, 0.65, std(0xeef0f2, { metalness: 0.3, roughness: 0.4 }), 1.6, 0.46, -D / 2 + 0.4);
  const rhood = mk(0.8, 0.3, 0.5, std(0x8a9096, { metalness: 0.6, roughness: 0.3 }), 1.6, 1.75, -D / 2 + 0.33);
  mk(0.25, 0.7, 0.25, std(0x8a9096, { metalness: 0.6, roughness: 0.3 }), 1.6, 2.25, -D / 2 + 0.2);
  const dryer = mk(0.68, 0.9, 0.7, std(0xfbfaf6, { roughness: 0.5 }), 2.8, BF + 0.45, -D / 2 + 0.5);
  const dDuct = P.tube([V(2.8, BF + 0.6, -D / 2 + 0.15), V(2.8, BF + 1.9, -D / 2 + 0.15), V(2.8, BF + 1.9, -D / 2 - 0.3)], 0.05, std(0xc9ced3, { metalness: 0.5 }), { bend: 0.15 }); scene.add(dDuct);
  const bath = mk(0.3, 0.12, 0.3, std(0xfbfaf6), -0.6, CL - 0.06, -1.0);
  // make-up air duct with a damper
  const MX = -4.0;
  const mua = P.tube([V(-W / 2 - 0.6, BF + 1.9, -1.2), V(MX, BF + 1.9, -1.2), V(MX, BF + 0.4, -1.2)], 0.1, std(0xc9ced3, { metalness: 0.5 }), { bend: 0.2 }); scene.add(mua);
  const damper = P.box(0.2, 0.012, 0.2, std(0xd2181f), 0.002); damper.position.set(MX, BF + 1.2, -1.2); scene.add(damper);

  // ---------------------------------------------------------------- air
  const S0 = (o) => { const s = P.airStream(o); scene.add(s); return s; };
  const exh = [
    S0({ from: V(1.6, 1.7, -D / 2 + 0.5), to: V(1.6, 3.3, -D / 2 - 0.6), spread: [0.3, 0.3], n: 70, color: 0xffbc00, size: 0.05, speed: 0.8 }),
    S0({ from: V(2.8, BF + 1.9, -D / 2 + 0.1), to: V(2.8, BF + 1.9, -D / 2 - 1.0), spread: [0.2, 0.2], n: 50, color: 0xffbc00, size: 0.05, speed: 0.8 }),
    S0({ from: V(-0.6, CL - 0.2, -1.0), to: V(-0.6, RIDGE + 0.6, -1.0), spread: [0.2, 0.2], n: 50, color: 0xffbc00, size: 0.05, speed: 0.8 }),
  ];
  const upFlue = S0({ from: V(WX, BF + 1.6, WZ), to: V(WX, ventTop + 0.9, WZ), spread: [0.1, 0.1], n: 110, color: 0xd2181f, size: 0.05, speed: 1.0 });
  const downVent = S0({ from: V(WX, ventTop + 0.6, WZ), to: V(WX, BF + 1.6, WZ), spread: [0.1, 0.1], n: 110, color: 0x16338c, size: 0.05, speed: 1.0 });
  const spill = S0({ from: V(WX, BF + 1.55, WZ), to: V(WX + 1.4, BF + 0.9, WZ + 2.6), spread: [0.8, 0.5], n: 220, color: 0x4a4e54, size: 0.07, speed: 0.35 });
  const makeup = S0({ from: V(-W / 2 - 0.6, BF + 1.9, -1.2), to: V(MX + 0.6, BF + 0.3, -0.6), spread: [0.2, 0.2], n: 90, color: 0x16338c, size: 0.05, speed: 0.7 });

  // ---------------------------------------------------------------- pressure dial
  const dial = P.decal(1.5, 0.9, () => {}, 400);
  dial.material = new THREE.MeshBasicMaterial({ map: dial.material.map, toneMapped: false }); dial.position.set(3.4, 1.5, -D / 2 + 0.1); scene.add(dial);
  const drawDial = neg => {
    const g = dial.material.map.image.getContext('2d'), Wd = g.canvas.width, H = g.canvas.height;
    g.fillStyle = hx(0x1a1a1a); g.fillRect(0, 0, Wd, H);
    g.fillStyle = hx(0xffffff); g.textAlign = 'center'; g.font = 'bold ' + Math.round(H * 0.11) + 'px Arial'; g.fillText('House pressure vs outdoors', Wd / 2, H * 0.15);
    const cx = Wd / 2, cy = H * 0.85, R = H * 0.55;
    g.lineWidth = H * 0.06;
    [[Math.PI, Math.PI * 1.4, 0xd2181f], [Math.PI * 1.4, Math.PI * 1.6, 0x1d5e2c], [Math.PI * 1.6, Math.PI * 2, 0x99c8ee]].forEach(([a, b, c]) => { g.strokeStyle = hx(c); g.beginPath(); g.arc(cx, cy, R, a, b); g.stroke(); });
    g.fillStyle = hx(0xffffff); g.font = Math.round(H * 0.08) + 'px Arial';
    g.fillText('negative', cx - R * 0.9, cy - R * 0.2); g.fillText('neutral', cx, cy - R - H * 0.08); g.fillText('positive', cx + R * 0.9, cy - R * 0.2);
    const a = neg ? Math.PI * 1.18 : Math.PI * 1.5;
    g.strokeStyle = hx(0xffbc00); g.lineWidth = H * 0.025; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R * 0.85, cy + Math.sin(a) * R * 0.85); g.stroke();
    dial.material.map.needsUpdate = true;
  };

  const Lb = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  Lb('range hood', V(1.6, 1.4, -D / 2 + 0.9)); Lb('clothes dryer', V(2.8, BF + 1.1, -D / 2 + 0.9)); Lb('bath fan', V(-0.6, CL - 0.35, -0.6));
  Lb('natural draft water heater', V(WX, BF + 0.4, WZ + 0.6)); Lb('vent', V(WX + 0.3, CL + 1.0, WZ));
  const lNeg = [Lb('outdoor air pulled down the vent', V(WX - 0.4, RIDGE + 0.3, WZ), 'hi'), Lb('flue gas spills out: CO', V(WX + 1.6, BF + 0.7, WZ + 2.8), 'hi'), Lb('CO alarm sounding', V(-0.7, BF + 1.35, -D / 2 + 0.3), 'hi'), Lb('make-up air damper closed', V(MX - 0.2, BF + 0.9, -0.8), 'hi')];
  const lOk = [Lb('flue gas goes up and out', V(WX - 0.4, RIDGE + 0.3, WZ), 'lo'), Lb('make-up air in, damper open', V(MX - 0.2, BF + 0.9, -0.8), 'lo')];
  const state = Lb('', V(0, RIDGE + 1.3, 0), 'hi');
  let tt = 0;
  const show = () => {
    const neg = mode === 'negative';
    upFlue.visible = !neg; downVent.visible = neg; spill.visible = neg; makeup.visible = !neg;
    damper.rotation.z = neg ? 0 : Math.PI / 2;
    damper.material.color.set(neg ? 0xd2181f : 0x1d5e2c);
    lNeg.forEach(l => l.visible = neg); lOk.forEach(l => l.visible = !neg);
    ledM.color.set(neg ? 0xd2181f : 0x1d5e2c);
    drawDial(neg);
    state.setText(neg ? 'Three exhausts and no make-up air: the house goes negative and the vent runs backwards'
      : 'Make-up air replaces what the exhausts remove: the house stays near neutral and the vent draws');
  };
  const S = {
    camera: { pos: [0.4, 0.5, 14.5], target: [0.4, 0.4, 0], fov: 46 },
    floorY: BF - 0.2,
    minDistance: 1.5,
    modes: [{ id: 'negative', label: 'No make-up air' }, { id: 'makeup', label: 'Make-up air supplied' }],
    setMode(id) { mode = id; show(); },
    settle() { show(); },
    update(dt) {
      tt += dt;
      [...exh, upFlue, downVent, spill, makeup].forEach(s => s.userData.update(dt));
      ringM.opacity = mode === 'negative' ? 0.5 + 0.5 * Math.sin(tt * 8) : 0;
    },
    info: {},
  };
  show();
  return S;
}
