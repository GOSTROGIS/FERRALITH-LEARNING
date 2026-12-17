// Connecting a clamp meter the right way, on a real 120 V circuit fed from a disconnect.
// Voltage: the circuit is live and the probes go across the load, on the motor's L1 and N terminals.
// Current: the jaws close round ONE conductor. Round the whole cord they read zero, because the current out on the hot
// and back on the neutral make equal and opposite fields that cancel. Round the black wire alone they read the load.
// Resistance: the disconnect is off and locked, one end of the heater element is lifted off its terminal so nothing else
// is in parallel, and the probes go across the element, the meter supplying its own small test current.
import * as L from '../lab.js';

export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const ease = x => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
  const css = hex => new THREE.Color(hex).getStyle();

  const bench = P.box(1.0, 0.04, 0.5, m.charcoal, 0.006); bench.position.set(0, 0.02, 0); scene.add(bench);
  const board = P.box(1.0, 0.5, 0.02, new THREE.MeshStandardMaterial({ color: 0xcfc6b4, roughness: 0.85 }), 0.003); board.position.set(0, 0.29, -0.23); scene.add(board);

  // ---------------------------------------------------------------- disconnect, with a padlock for lockout
  const disc = new THREE.Group(); disc.position.set(-0.36, 0.3, -0.19); scene.add(disc);
  disc.add(P.box(0.12, 0.16, 0.06, new THREE.MeshPhysicalMaterial({ color: 0x8b9096, metalness: 0.5, roughness: 0.4, clearcoat: 0.4 }), 0.006));
  const handle = new THREE.Group(); handle.position.set(0.064, 0.02, 0.0); disc.add(handle);
  const hArm = P.box(0.012, 0.07, 0.016, new THREE.MeshPhysicalMaterial({ color: 0xd2181f, roughness: 0.4, clearcoat: 0.6 }), 0.003); hArm.position.y = 0.03; handle.add(hArm);
  const lockG = new THREE.Group(); lockG.position.set(0.075, -0.035, 0.02); disc.add(lockG);
  lockG.add(P.box(0.022, 0.026, 0.012, new THREE.MeshPhysicalMaterial({ color: 0xd2181f, roughness: 0.35, clearcoat: 0.7 }), 0.003));
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.008, 0.0018, 8, 24, Math.PI), m.chrome); shackle.position.y = 0.013; lockG.add(shackle);
  const tag = P.box(0.03, 0.045, 0.002, new THREE.MeshStandardMaterial({ color: 0xffbc00, roughness: 0.6 }), 0.002); tag.position.set(0.0, -0.04, 0.004); lockG.add(tag);

  // ---------------------------------------------------------------- the cord and its three conductors
  const insul = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.42, clearcoat: 0.5 });
  const wireMesh = (pts, mat, r = 0.0032) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'centripetal'), 120, r, 12, false), mat);
  // the cord comes off the disconnect and runs forward along a pair of standoffs, where its three conductors separate
  const RY = 0.25;                                                   // height of the run, so a clamp meter can hang below it
  const cordPts = [[-0.36, 0.22, -0.18], [-0.34, RY, -0.16], [-0.2, RY, -0.165], [-0.12, RY, -0.15], [-0.088, RY, -0.12], [-0.088, RY, -0.06]];
  scene.add(wireMesh(cordPts, insul(0x8e8f92), 0.0115));
  { const post = P.cyl(0.006, RY - 0.05, m.steel, 16); post.position.set(-0.088, 0.04 + (RY - 0.05) / 2, -0.14); scene.add(post); const saddle = P.box(0.05, 0.008, 0.02, m.charcoal, 0.002); saddle.position.set(-0.088, RY - 0.015, -0.14); scene.add(saddle); }
  const BLK = insul(0x18191b), WHT = insul(0xe9e7e2), GRN = insul(0x2f8a3a);
  const XB = -0.125, XW = -0.088, XG = -0.051;                       // spaced so the jaws close round one wire
  const pathsMotor = {
    hot: [[-0.096, RY, -0.06], [XB, RY, -0.04], [XB, RY, 0.07], [-0.08, RY + 0.006, 0.1], [0.0, RY + 0.01, 0.06], [0.03, 0.247, 0.02], [0.037, 0.236, 0.01]],
    neu: [[XW, RY, -0.06], [XW, RY, 0.07], [-0.04, RY + 0.01, 0.085], [0.03, RY + 0.012, 0.05], [0.056, 0.246, 0.02], [0.063, 0.236, 0.01]],
    gnd: [[-0.08, RY, -0.06], [XG, RY, -0.04], [XG, RY, 0.07], [0.0, RY + 0.008, 0.06], [0.04, 0.246, 0.0], [0.05, 0.236, -0.012]],
  };
  const pathsHeater = {
    hot: [[-0.096, RY, -0.06], [XB, RY, -0.04], [XB, RY, 0.07], [-0.1, RY - 0.03, 0.12], [-0.06, RY - 0.075, 0.13]],                // lifted off, end in the air
    neu: [[XW, RY, -0.06], [XW, RY, 0.07], [0.0, 0.2, 0.08], [0.16, 0.12, 0.05], [0.23, 0.104, 0.002]],
    gnd: [[-0.08, RY, -0.06], [XG, RY, -0.04], [XG, RY, 0.07], [0.06, 0.12, 0.08], [0.13, 0.064, 0.05]],
  };
  const motorWires = new THREE.Group(), heaterWires = new THREE.Group(); scene.add(motorWires, heaterWires);
  motorWires.add(wireMesh(pathsMotor.hot, BLK), wireMesh(pathsMotor.neu, WHT), wireMesh(pathsMotor.gnd, GRN));
  heaterWires.add(wireMesh(pathsHeater.hot, BLK), wireMesh(pathsHeater.neu, WHT), wireMesh(pathsHeater.gnd, GRN));
  const bare = P.cyl(0.0022, 0.012, m.copper, 12); bare.position.set(-0.053, RY - 0.08, 0.131); bare.rotation.z = -0.9; heaterWires.add(bare);

  // current flow: out on the hot, back on the neutral
  const flowHot = L.stream(pathsMotor.hot.map(p => V(...p)), { color: 0xd2181f, n: 16, size: 0.0035, speed: 0.08 });
  const flowNeu = L.stream(pathsMotor.neu.slice().reverse().map(p => V(...p)), { color: 0x16338c, n: 16, size: 0.0035, speed: 0.08 });
  scene.add(flowHot, flowNeu);

  // ---------------------------------------------------------------- the motor with its terminal box
  const motorG = new THREE.Group(); motorG.position.set(0.16, 0.12, 0); scene.add(motorG);
  const mot = L.motor(0.26, 0.07, ['MOTOR', '120 V  1 PH  4.8 A']); motorG.add(mot);
  [-1, 1].forEach(s => { const foot = P.box(0.05, 0.012, 0.13, m.charcoal, 0.003); foot.position.set(s * 0.08, -0.074, 0); motorG.add(foot); });
  const shaft = P.cyl(0.008, 0.04, m.chrome, 16); shaft.rotation.z = Math.PI / 2; shaft.position.x = 0.165; motorG.add(shaft);
  const tbox = P.box(0.055, 0.035, 0.05, m.charcoal, 0.004); tbox.position.set(0.05, 0.2095, 0); scene.add(tbox);
  const strip = P.box(0.048, 0.004, 0.04, new THREE.MeshStandardMaterial({ color: 0xe9e7e2, roughness: 0.6 }), 0.001); strip.position.set(0.05, 0.229, 0); scene.add(strip);
  const terms = [];
  const term = (x, z, mat) => { const s = P.cyl(0.0045, 0.004, mat, 16); s.position.set(x, 0.233, z); scene.add(s); terms.push(s); return V(x, 0.235, z); };
  const L1 = term(0.037, 0.01, m.brass), N = term(0.063, 0.01, m.chrome); term(0.05, -0.012, new THREE.MeshPhysicalMaterial({ color: 0x2f8a3a, metalness: 0.6, roughness: 0.3 }));

  // ---------------------------------------------------------------- the heater element, for the resistance check
  const heater = new THREE.Group(); scene.add(heater);
  const ceramic = new THREE.MeshPhysicalMaterial({ color: 0xf3efe6, roughness: 0.5, clearcoat: 0.3 });
  const hb = P.box(0.24, 0.012, 0.07, ceramic, 0.003); hb.position.set(0.13, 0.076, 0); heater.add(hb);
  [-1, 1].forEach(s => { const so = P.box(0.02, 0.03, 0.05, m.charcoal, 0.003); so.position.set(0.13 + s * 0.09, 0.055, 0); heater.add(so); });
  const helix = []; for (let i = 0; i <= 900; i++) { const a = i * 0.21, x = 0.045 + (0.17 * i) / 900; helix.push(V(x, 0.092 + 0.0075 * Math.sin(a), 0.0075 * Math.cos(a))); }
  const coilMat = new THREE.MeshPhysicalMaterial({ color: 0x8d8f93, metalness: 1, roughness: 0.35 });
  heater.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helix), 1600, 0.0011, 6, false), coilMat));
  const HL = V(0.03, 0.104, 0.0), HR = V(0.23, 0.104, 0.0);
  [HL, HR].forEach(p => { const post = P.cyl(0.005, 0.022, m.brass, 16); post.position.set(p.x, 0.093, 0); heater.add(post); const nut = P.hexNut(0.007, 0.004, m.brass); nut.position.set(p.x, 0.1, 0); heater.add(nut); });
  const gScrew = P.cyl(0.004, 0.004, new THREE.MeshPhysicalMaterial({ color: 0x2f8a3a, metalness: 0.6, roughness: 0.3 }), 12); gScrew.position.set(0.13, 0.064, 0.05); gScrew.rotation.x = Math.PI / 2; heater.add(gScrew);

  // ---------------------------------------------------------------- the clamp meter
  const meter = new THREE.Group(); scene.add(meter);                 // origin at the jaw centre, face toward +z
  const bodyM = new THREE.MeshPhysicalMaterial({ color: 0x2a2d31, roughness: 0.5, clearcoat: 0.3 });
  const yellow = new THREE.MeshPhysicalMaterial({ color: 0xffbc00, roughness: 0.45, clearcoat: 0.4 });
  const JR = 0.026;
  [0, Math.PI].forEach(a => { const j = new THREE.Mesh(new THREE.TorusGeometry(JR, 0.0075, 18, 48, Math.PI), a ? yellow : bodyM); j.rotation.z = a + Math.PI / 2; meter.add(j); });
  const body = P.box(0.072, 0.17, 0.034, bodyM, 0.01); body.position.y = -JR - 0.0075 - 0.085; meter.add(body);
  const rim = P.box(0.078, 0.176, 0.026, yellow, 0.011); rim.position.copy(body.position); meter.add(rim);
  const trigger = P.box(0.012, 0.03, 0.02, yellow, 0.004); trigger.position.set(0.04, -0.05, 0); meter.add(trigger);
  const lcd = document.createElement('canvas'); lcd.width = 512; lcd.height = 300; const lg = lcd.getContext('2d');
  const lcdTex = new THREE.CanvasTexture(lcd); lcdTex.colorSpace = THREE.SRGBColorSpace;
  let shown = '';
  const showReading = (val, unit, note) => {
    const key = val + unit + note; if (key === shown) return; shown = key;
    lg.fillStyle = css(0xb7c4a6); lg.fillRect(0, 0, 512, 300);
    lg.fillStyle = css(0x1a1a1a); lg.textAlign = 'right'; lg.textBaseline = 'alphabetic';
    lg.font = 'bold 118px "IBM Plex Mono", Consolas, monospace'; lg.fillText(val, 392, 200);
    lg.font = 'bold 70px "IBM Plex Mono", Consolas, monospace'; lg.textAlign = 'left'; lg.fillText(unit, 408, 205);
    lg.font = 'bold 40px Archivo, Arial, sans-serif'; lg.fillText(note, 24, 270);
    lcdTex.needsUpdate = true;
  };
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.056, 0.033), new THREE.MeshBasicMaterial({ map: lcdTex })); screen.position.set(0, -0.07, 0.0175); meter.add(screen);
  const dialFace = document.createElement('canvas'); dialFace.width = dialFace.height = 256; { const g = dialFace.getContext('2d'); g.fillStyle = css(0x2a2d31); g.fillRect(0, 0, 256, 256); g.fillStyle = css(0xf4f5f6); g.font = 'bold 34px Archivo, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; [['OFF', 150], ['V~', 105], ['A', 60], ['Ω', 15]].forEach(([s, deg]) => { const a = (deg * Math.PI) / 180; g.fillText(s, 128 + 100 * Math.cos(a), 128 - 100 * Math.sin(a)); }); }
  const dTex = new THREE.CanvasTexture(dialFace); dTex.colorSpace = THREE.SRGBColorSpace;
  const dialPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.05), new THREE.MeshBasicMaterial({ map: dTex })); dialPlate.position.set(0, -0.12, 0.0172); meter.add(dialPlate);
  const knob = new THREE.Group(); knob.position.set(0, -0.12, 0.0175); meter.add(knob);
  const kb = P.cyl(0.0125, 0.008, bodyM, 32); kb.rotation.x = Math.PI / 2; kb.position.z = 0.004; knob.add(kb);
  const ridge = P.box(0.004, 0.022, 0.004, yellow, 0.001); ridge.position.set(0, 0.0, 0.009); knob.add(ridge);
  const jackAt = [V(-0.016, -0.18, 0.0175), V(0.016, -0.18, 0.0175)];   // COM, then V-Ω
  jackAt.forEach((p, i) => { const j = new THREE.Mesh(new THREE.TorusGeometry(0.0045, 0.0016, 10, 24), i ? new THREE.MeshPhysicalMaterial({ color: 0xd2181f, roughness: 0.4 }) : bodyM); j.position.copy(p); meter.add(j); });

  // probes and leads
  const probeMat = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.4, clearcoat: 0.5 });
  const makeProbe = c => {
    const g = new THREE.Group();
    const tip = P.cyl(0.0012, 0.014, m.chrome, 10); tip.position.y = 0.007; g.add(tip);
    const guard = P.cyl(0.0058, 0.003, probeMat(c), 18); guard.position.y = 0.016; g.add(guard);
    const handle2 = P.cyl(0.0042, 0.075, probeMat(c), 18); handle2.position.y = 0.055; g.add(handle2);
    scene.add(g); return g;
  };
  const probes = [makeProbe(0x18191b), makeProbe(0xd2181f)];
  const leads = [0x18191b, 0xd2181f].map(c => { const l = new THREE.Mesh(new THREE.BufferGeometry(), probeMat(c)); scene.add(l); return l; });
  const placeProbe = (pr, tip, dir) => { pr.position.copy(tip); pr.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize()); };
  const routeLeads = () => {
    meter.updateMatrixWorld(true);
    probes.forEach((pr, i) => {
      const back = V(0, 0.095, 0).applyQuaternion(pr.quaternion).add(pr.position);
      const jack = meter.localToWorld(jackAt[i].clone());
      const mid = back.clone().lerp(jack, 0.5); mid.y = 0.1; mid.z = Math.max(back.z, jack.z) + 0.12;      // drape down in front of the load
      leads[i].geometry.dispose();
      leads[i].geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([back, mid, jack.clone().add(V(0, -0.03, 0.01)), jack]), 80, 0.0018, 8, false);
    });
  };

  // magnetic field round the clamped conductor
  const rings = [0, 1, 2].map(i => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.008 + i * 0.006, 0.0007, 6, 40), new THREE.MeshBasicMaterial({ color: 0xd2181f, transparent: true, opacity: 0.5, depthWrite: false })); scene.add(r); return r; });

  const labels = { volt: [], amp: [], ohm: [] };
  const Lb = (mode, t, p, cls) => { const l = ctx.label(t, V(...p), cls ? { cls } : {}); labels[mode].push(l); return l; };
  Lb('volt', 'live: leads across the load, L1 to N', [0.05, 0.28, 0.02], 'hi');
  Lb('volt', 'disconnect ON', [-0.36, 0.4, -0.16]);
  const ampNote = Lb('amp', '', [-0.2, 0.32, 0.0], 'hi');
  Lb('amp', 'clamp one wire only, not the whole cord', [0.03, 0.2, 0.08], 'lo');
  Lb('ohm', 'power OFF, locked out and tagged', [-0.36, 0.4, -0.16], 'hi');
  Lb('ohm', 'one end disconnected', [-0.05, RY - 0.09, 0.14], 'lo');
  Lb('ohm', 'heater element', [0.13, 0.12, 0.03]);

  // ---------------------------------------------------------------- modes
  let mode = 'volt', tt = 0, t0 = 0, want = null, moveT = 0;
  const VIEWS = {
    volt: { pos: V(0.16, 0.6, 1.3), target: V(0.02, 0.17, 0.02) },
    amp: { pos: V(0.06, 0.44, 1.05), target: V(-0.06, 0.17, 0.0) },
    ohm: { pos: V(0.18, 0.58, 1.25), target: V(0.04, 0.13, 0.02) },
  };
    const setMode = id => {
    mode = id; t0 = tt; want = VIEWS[id]; moveT = 1.2;
    const live = id !== 'ohm';
    motorG.visible = tbox.visible = strip.visible = motorWires.visible = id !== 'ohm';
    heater.visible = heaterWires.visible = id === 'ohm';
    terms.forEach(o => (o.visible = id !== 'ohm'));
    handle.rotation.z = live ? 0 : Math.PI; lockG.visible = !live;
    probes.forEach(p => (p.visible = id !== 'amp')); leads.forEach(l => (l.visible = id !== 'amp'));
    rings.forEach(r => (r.visible = id === 'amp'));
    knob.rotation.z = ({ volt: 105, amp: 60, ohm: 15 }[id] - 90) * Math.PI / 180;
    if (id === 'amp') meter.quaternion.identity();
    else { meter.quaternion.setFromEuler(new THREE.Euler(0, -0.32, 0)); meter.position.set(0.36, 0.245, 0.12); }
    if (id === 'volt') { placeProbe(probes[1], L1, V(-0.25, 1, 0.75)); placeProbe(probes[0], N, V(0.35, 1, 0.75)); }
    if (id === 'ohm') { placeProbe(probes[1], HL, V(-0.2, 1, 0.8)); placeProbe(probes[0], HR, V(0.3, 1, 0.8)); }
    if (id !== 'amp') routeLeads();
    for (const k of Object.keys(labels)) labels[k].forEach(l => (l.visible = k === id));
    pose(0);
  };
  const pose = dt => {
    const c = (tt - t0 + 3.2) % 8;
    flowHot.visible = flowNeu.visible = mode !== 'ohm';
    flowHot.userData.update(dt, true); flowNeu.userData.update(dt, true);
    if (mode === 'volt') showReading((120.4 + 0.1 * Math.sin(tt * 3)).toFixed(1), 'V', 'AC');
    if (mode === 'ohm') showReading('9.6', 'Ω', 'power off');
    if (mode === 'amp') {
      const move = ease((c - 2) / 1.6);                                   // from round the cord to round the black wire
      const x = -0.088 + (XB + 0.088) * move, z = -0.085 + 0.1 * move;
      meter.position.set(x, RY, z);
      const one = move > 0.98;
      showReading(one ? (4.8 + 0.03 * Math.sin(tt * 4)).toFixed(2) : '0.00', 'A', one ? 'one conductor' : 'whole cord');
      ampNote.setText(one ? 'Black wire alone: reads the load, 4.8 A' : 'Whole cord: out and back cancel, reads 0');
      rings.forEach((r, i) => { r.position.set(XB, RY, 0.04); const s = 1 + 0.25 * ((tt * 0.8 + i / 3) % 1); r.scale.setScalar(s); r.material.opacity = one ? 0.5 * (1.25 - s) * 2 : 0; });
    }
  };
  const S = {
    camera: { pos: VIEWS.volt.pos.toArray(), target: VIEWS.volt.target.toArray(), fov: 34 },
    minDistance: 0.08,
    modes: [{ id: 'volt', label: 'Voltage' }, { id: 'amp', label: 'Current' }, { id: 'ohm', label: 'Resistance' }],
    setMode,
    phase(t) { tt = t; pose(1 / 60); },
    update(dt) {
      tt += dt; pose(dt);
      if (moveT > 0 && want) { const k = 1 - Math.pow(0.0015, dt); camera.position.lerp(want.pos, k); controls.target.lerp(want.target, k); moveT -= dt * 0.8; }
    },
    settle() { if (want) { camera.position.copy(want.pos); controls.target.copy(want.target); } },
    info: {},
  };
  setMode('volt'); want = null;
  return S;
}
