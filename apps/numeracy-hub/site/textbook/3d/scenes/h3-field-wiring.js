// Field wiring a walk-in freezer, Level 2 H3. Three factory wired sections on a backboard, joined by the wiring the
// installer adds: the evaporator junction box (1 fans, 2 defrost heaters, 3 DTFD switch, 4 drain heat trace), the
// defrost control (1 N normal output, 2 D defrost output, 3 termination input, 4 clock) and the condensing unit
// (1 contactor, 2 HP / LP / oil, 3 LLSV supply, 4 crankcase heat), numbered as in the 2D figure. Every field wire
// carries a sleeve label at both ends. The defrost output does not carry the heater load itself: it pulls in a
// heater contactor, whose contacts switch the heaters from their own fused supply. The termination wire from the DTFD
// switch runs in its own raceway above, apart from the power wiring below. Neutrals and grounds are left out so the
// switched legs can be followed. Modes: cooling (N output live), defrost (D output live) and the pre power-on check.
import * as E from '../eparts.js';

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0.012) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const css = hex => new THREE.Color(hex).getStyle();
  const BY = 1.0, BW = 0.95, BH = 0.95;
  const XS = { ev: -1.12, dc: 0, cu: 1.12 };

  // ---------------------------------------------------------------- backboard and the three sections
  const back = P.box(3.6, 1.9, 0.02, new THREE.MeshStandardMaterial({ color: 0xcdbfa6, roughness: 0.85 }), 0.004); back.position.set(0, BY - 0.15, -0.04); scene.add(back);
  const titles = { ev: ['EVAPORATOR', 'junction box'], dc: ['DEFROST CONTROL', 'time initiated'], cu: ['CONDENSING UNIT', 'control panel'] };
  Object.entries(XS).forEach(([k, x]) => { const b = E.board(BW, BH, titles[k]); b.position.set(x, BY, 0); scene.add(b); });

  // terminal strips with numbers
  const TY = BY - 0.32, TX = [-0.18, -0.06, 0.06, 0.18];
  const term = {};
  Object.entries(XS).forEach(([k, x]) => {
    const strip = P.box(0.5, 0.07, 0.02, new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.5 }), 0.004); strip.position.set(x, TY, 0.01); scene.add(strip);
    TX.forEach((dx, i) => {
      const t = E.terminal(); t.position.set(x + dx, TY, 0.022); scene.add(t);
      const n = P.decal(0.05, 0.04, (g, W, H) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.fillStyle = '#1a1512'; g.font = 'bold ' + Math.round(H * 0.8) + 'px Arial'; g.textAlign = 'center'; g.fillText(String(i + 1), W / 2, H * 0.82); }, 2400);
      n.position.set(x + dx, TY + 0.06, 0.021); scene.add(n);
      term[k + (i + 1)] = V(x + dx, TY, 0.03);
    });
  });

  // ---------------------------------------------------------------- evaporator section
  const ev = XS.ev;
  const fan = E.motorFan(); fan.scale.setScalar(0.85); fan.position.set(ev - 0.22, BY + 0.12, 0); scene.add(fan);
  const htrM = new THREE.MeshStandardMaterial({ color: 0x6a3a2a, emissive: 0x000000, roughness: 0.4, metalness: 0.5 });
  const htrPts = []; for (let i = 0; i <= 8; i++) htrPts.push(V(ev + 0.15 + i * 0.03, BY + 0.2 + (i % 2 ? 0.1 : -0.1), 0.03));
  const heater = P.tube(htrPts, 0.008, htrM, { bend: 0.015 }); scene.add(heater);
  const dtfd = P.cyl(0.03, 0.025, new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.5 }), 24); dtfd.rotation.x = Math.PI / 2; dtfd.position.set(ev + 0.05, BY - 0.08, 0.02); scene.add(dtfd);
  const traceM = new THREE.MeshStandardMaterial({ color: 0x7a2a1a, emissive: 0x000000, roughness: 0.5 });
  const trace = P.tube(Array.from({ length: 14 }, (_, i) => V(ev + 0.33 + 0.03 * Math.sin(i), BY - 0.02 - i * 0.012, 0.03)), 0.004, traceM, { bend: 0.01 }); scene.add(trace);

  // ---------------------------------------------------------------- defrost control section
  const dc = XS.dc;
  const clock = P.decal(0.22, 0.22, (g, W, H) => {
    g.fillStyle = '#f4f1ea'; g.beginPath(); g.arc(W / 2, H / 2, W * 0.48, 0, 7); g.fill();
    g.strokeStyle = '#1a1512'; g.lineWidth = W * 0.02; g.stroke();
    g.fillStyle = '#1a1512'; g.font = Math.round(W * 0.08) + 'px Arial'; g.textAlign = 'center';
    for (let h = 0; h < 24; h += 3) { const a = h / 24 * Math.PI * 2 - Math.PI / 2; g.fillText(String(h), W / 2 + Math.cos(a) * W * 0.36, H / 2 + Math.sin(a) * W * 0.36 + W * 0.03); }
    g.fillStyle = css(0xd2181f); [2, 8, 14, 20].forEach(h => { const a = h / 24 * Math.PI * 2 - Math.PI / 2; g.fillRect(W / 2 + Math.cos(a) * W * 0.44 - 5, H / 2 + Math.sin(a) * W * 0.44 - 5, 10, 10); });
  }, 2000);
  clock.position.set(dc - 0.24, BY + 0.14, 0.02); scene.add(clock);
  const hc = E.contactor('120 V coil'); hc.scale.setScalar(0.9); hc.position.set(dc + 0.2, BY + 0.1, 0); scene.add(hc);
  const hcT = k => { const [x, y] = hc.userData.terminals[k]; return V(dc + 0.2 + x * 0.9, BY + 0.1 + y * 0.9, 0.08); };
  const fuse = P.box(0.12, 0.05, 0.04, new THREE.MeshStandardMaterial({ color: 0x2a2c30 }), 0.004); fuse.position.set(dc + 0.2, BY + 0.36, 0.02); scene.add(fuse);

  // ---------------------------------------------------------------- condensing unit section
  const cu = XS.cu;
  const cc = E.contactor('24 V coil'); cc.scale.setScalar(0.9); cc.position.set(cu - 0.18, BY + 0.1, 0); scene.add(cc);
  const llsv = E.coil(0.03, 0.04); llsv.position.set(cu + 0.2, BY + 0.12, 0.02); scene.add(llsv);
  const safety = P.box(0.1, 0.07, 0.035, new THREE.MeshStandardMaterial({ color: 0x5a5f66 }), 0.004); safety.position.set(cu + 0.02, BY - 0.12, 0.02); scene.add(safety);

  // ---------------------------------------------------------------- field wires, routed in raceways
  const RY = BY - 0.55, CY = BY + 0.58;
  const W = {}, sleeves = [];
  const run = (id, a, b, color, lane, r = 0.0042) => {
    const y = lane >= 0 ? RY - lane * 0.035 : CY + (-lane - 1) * 0.035;
    const z = 0.012 + Math.abs(lane) * 0.004;
    const pts = [a, V(a.x, a.y - (lane >= 0 ? 0.08 : -0.08), z), V(a.x, y, z), V(b.x, y, z), V(b.x, b.y + (b.y > y ? -0.06 : 0.06), z), b];
    const w = E.wire(pts, color, r); scene.add(w); W[id] = w;
    [a, b].forEach((p, i) => {
      const s = new THREE.Group(); s.position.copy(p).add(V(0, (lane >= 0 ? -1 : 1) * (p.y < y ? -1 : 1) * 0.045, 0.004)); scene.add(s);
      const tube = P.cyl(r + 0.004, 0.03, new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.6, emissive: 0x000000 }), 16); s.add(tube);
      const txt = P.decal(0.12, 0.03, (g, Wd, Hd) => { g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, Wd, Hd); g.fillStyle = '#1a1512'; g.font = 'bold ' + Math.round(Hd * 0.75) + 'px Arial'; g.textAlign = 'center'; g.fillText(id, Wd / 2, Hd * 0.8); }, 3000);
      txt.position.set(0.075, 0, 0.005); s.add(txt);
      sleeves.push(tube);
    });
    return w;
  };
  W.DC1 = run('DC1-EV1', term.dc1, term.ev1, E.WIRE.black, 0);
  W.DC1b = run('DC1-CU3', V(term.dc1.x + 0.01, term.dc1.y, 0.03), term.cu3, E.WIRE.black, 1);
  const dcToHc = E.wire([term.dc2, V(term.dc2.x, term.dc2.y + 0.1), V(hcT('A1').x - 0.06, term.dc2.y + 0.1), V(hcT('A1').x - 0.06, hcT('A1').y + 0.05), V(hcT('A1').x, hcT('A1').y + 0.05), hcT('A1')], E.WIRE.orange); scene.add(dcToHc);
  const fuseToHc = E.wire([V(dc + 0.17, BY + 0.34, 0.04), V(hcT('L1').x, BY + 0.28, 0.06), hcT('L1')], E.WIRE.red, 0.006); scene.add(fuseToHc);
  // heater power leaves the contactor load side and runs to evaporator terminal 2, on the heavier conductor
  const hcOut = hcT('T1');
  const heatW = E.wire([hcOut, V(hcOut.x, hcOut.y - 0.06), V(hcOut.x + 0.07, hcOut.y - 0.12), V(hcOut.x + 0.07, RY - 0.1, 0.02), V(term.ev2.x, RY - 0.1, 0.02), V(term.ev2.x, term.ev2.y - 0.06), term.ev2], E.WIRE.red, 0.006); scene.add(heatW);
  W.DC2 = run('DC2-EV4', term.dc2, term.ev4, E.WIRE.orange, 3);
  run('EV3-DC3', term.ev3, term.dc3, E.WIRE.blue, -1);
  // short factory jumpers from the terminals to the loads, so the current can be followed
  const jump = (a, b, col) => { const w = E.wire([a, V(a.x, a.y + 0.08), V(b.x, a.y + 0.08), b], col); scene.add(w); return w; };
  const jFan = jump(term.ev1, V(ev - 0.22, BY + 0.04, 0.04), E.WIRE.black);
  const jHtr = jump(term.ev2, V(ev + 0.15, BY + 0.1, 0.03), E.WIRE.red);
  const jTrc = jump(term.ev4, V(ev + 0.33, BY - 0.18, 0.03), E.WIRE.orange);
  const jSol = jump(term.cu3, V(cu + 0.2, BY + 0.08, 0.04), E.WIRE.black);

  // ---------------------------------------------------------------- current
  const segs = {
    nEv: { curve: W.DC1.userData.curve, amps: 0 }, nCu: { curve: W.DC1b.userData.curve, amps: 0 }, fan: { curve: jFan.userData.curve, amps: 0 }, sol: { curve: jSol.userData.curve, amps: 0 },
    dHc: { curve: dcToHc.userData.curve, amps: 0 }, dTr: { curve: W.DC2.userData.curve, amps: 0 }, trc: { curve: jTrc.userData.curve, amps: 0 },
    fz: { curve: fuseToHc.userData.curve, amps: 0 }, heat: { curve: heatW.userData.curve, amps: 0 }, htr: { curve: jHtr.userData.curve, amps: 0 },
  };
  const cur = E.current(Object.values(segs)); scene.add(cur);
  const heavy = E.current([segs.heat, segs.fz, segs.htr], { size: 0.0065, spacing: 0.022 }); scene.add(heavy);

  // ---------------------------------------------------------------- labels
  const Lb = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  const lab = {
    fan: Lb('', V(ev - 0.22, BY + 0.34, 0.1)),
    htr: Lb('', V(ev + 0.27, BY + 0.38, 0.05)),
    dtfd: Lb('DTFD switch', V(ev + 0.05, BY - 0.15, 0.05)),
    hc: Lb('', V(dc + 0.62, BY + 0.32, 0.1)),
    cc: Lb('compressor contactor, factory wired with HP / LP / oil in its coil circuit', V(cu - 0.1, BY - 0.12, 0.1)),
    tEv: Lb('EVAPORATOR junction box', V(ev, BY + 0.55, 0.02), 'lo'),
    tDc: Lb('DEFROST CONTROL', V(dc, BY + 0.55, 0.02), 'lo'),
    tCu: Lb('CONDENSING UNIT panel', V(cu, BY + 0.55, 0.02), 'lo'),
    clock: Lb('', V(dc - 0.24, BY + 0.34, 0.05)),
    sol: Lb('', V(cu + 0.2, BY + 0.3, 0.05)),
    ctl: Lb('termination wire in its own raceway, apart from power', V(-0.55, CY + 0.12, 0.02)),
    pwr: Lb('power raceway', V(0.35, RY - 0.2, 0.02)),
    sleeve: Lb('', V(XS.cu - 0.3, TY - 0.2, 0.05)),
  };
  const state = Lb('', V(0, BY + 0.98, 0), 'hi');

  let mode = 'cooling', t = 0;
  const pose = () => {
    const cool = mode === 'cooling', def = mode === 'defrost', chk = mode === 'check';
    segs.nEv.amps = segs.nCu.amps = segs.fan.amps = segs.sol.amps = cool ? 0.8 : 0;
    segs.dHc.amps = segs.dTr.amps = segs.trc.amps = def ? 0.6 : 0;
    segs.fz.amps = segs.heat.amps = segs.htr.amps = def ? 1.6 : 0;
    hc.userData.set(def); llsv.userData.set(cool); cc.userData.set(cool);
    htrM.emissive.setHex(def ? 0xc23a10 : 0); htrM.color.setHex(def ? 0xff5a2a : 0x6a3a2a); traceM.emissive.setHex(def ? 0x8a2a10 : 0);
    sleeves.forEach(s => s.material.emissive.setHex(chk ? 0x806000 : 0));
    lab.fan.setText(cool ? 'fans running (output 1, N)' : def ? 'fans off during defrost' : '');
    lab.htr.setText(def ? 'defrost heaters ON' : '');
    lab.hc.setText(def ? 'heater contactor pulled in: its contacts carry the heater load' : chk ? 'heater load checked against the contactor rating, not the timer contact' : 'heater contactor');
    lab.clock.setText(cool ? 'normal: output 1 live' : def ? 'defrost: output 2 live' : 'set the defrost schedule and record it');
    lab.sol.setText(cool ? 'liquid line solenoid open' : def ? 'solenoid closed' : 'coil voltage matches the circuit');
    lab.sleeve.setText(chk ? 'every wire sleeved with its terminal at both ends' : '');
    lab.pwr.setText(chk ? '' : 'power raceway');
    state.setText(cool ? 'Cooling: the N output feeds the evaporator fans and the liquid line solenoid'
      : def ? 'Defrost: the D output pulls in the heater contactor and the drain heat trace. Heaters run on their own fused circuit'
        : 'Before power on: check every termination against the diagram, tug test it, and check each load against its contact rating');
  };
  const S = {
    camera: { pos: [0, BY + 0.05, 3.5], target: [0, BY + 0.05, 0], fov: 38 },
    floorY: -0.2,
    minDistance: 0.3,
    modes: [{ id: 'cooling', label: 'Cooling' }, { id: 'defrost', label: 'Defrost' }, { id: 'check', label: 'Pre power-on check' }],
    setMode(id) { mode = id; pose(); },
    settle() { pose(); for (let i = 0; i < 20; i++) { cur.userData.update(1 / 30); heavy.userData.update(1 / 30); } },
    update(dt) { t += dt; cur.userData.update(dt); heavy.userData.update(dt); if (mode === 'cooling' && fan.userData.fan.userData.spin) fan.userData.fan.userData.spin(dt, 1100); },
    info: {},
  };
  pose();
  return S;
}
