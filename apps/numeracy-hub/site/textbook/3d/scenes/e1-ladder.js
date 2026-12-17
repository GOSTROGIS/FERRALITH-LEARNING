// PLC ladder logic from Level 2 E1: the three freezer rungs of the 2D figure, built as a 3D ladder above a small PLC.
//   rung 1  TSTAT (NO)   DEFROST (NC)            -> LLS   box thermostat calls and no defrost: liquid solenoid opens
//   rung 2  LP (NO)      HP (NO)      OIL (NO)   -> C     low pressure closed, high pressure and oil safety OK: compressor
//   rung 3  DEFROST (NO) DTFD (NC)               -> HTR   timer in defrost and termination not reached: heaters on
// A contact shows a gold bridge when it is closed (NO with its input on, NC with its input off). Wire segments light gold
// as far as the power reaches from the left rail, and a coil lights when its rung is complete. A scan bar sweeps the
// rungs to show the PLC reading inputs, solving each rung and updating outputs. The PLC LEDs show inputs and outputs.
// Scenarios are illustrative sequences of input states.
export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const phys = o => new THREE.MeshPhysicalMaterial(o);
  const m = P.mats();

  const panel = P.box(1.6, 1.12, 0.02, phys({ color: 0xf7f4f1, roughness: 0.8 }), 0.01); panel.position.set(0, 0.14, -0.012); scene.add(panel);
  const DEAD = 0x4a4e54, LIVE = 0xffbc00;
  const mat = () => new THREE.MeshStandardMaterial({ color: DEAD, emissive: 0x000000, roughness: 0.45, metalness: 0.2 });
  const setLive = (mt, on) => { mt.color.setHex(on ? LIVE : DEAD); mt.emissive.setHex(on ? 0x6a4a00 : 0x000000); };
  const bar = (x0, x1, y, mt, r = 0.006) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r, x1 - x0, 12), mt); b.rotation.z = Math.PI / 2; b.position.set((x0 + x1) / 2, y, 0.01); scene.add(b); return b; };

  // rails, always powered on the left
  const XL = -0.66, XR = 0.66;
  const railL = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.86, 16), mat()); railL.position.set(XL, 0.3, 0.01); scene.add(railL); setLive(railL.material, true);
  const railR = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.86, 16), mat()); railR.position.set(XR, 0.3, 0.01); scene.add(railR);
  ctx.label('L1', V(XL, 0.76, 0.02)); ctx.label('L2', V(XR, 0.76, 0.02));

  const contact = (x, y, nc, name) => {
    const cm = phys({ color: 0x1a1a1a, roughness: 0.4 });
    [-0.018, 0.018].forEach(dx => { const p = P.box(0.008, 0.07, 0.012, cm, 0.002); p.position.set(x + dx, y, 0.012); scene.add(p); });
    if (nc) { const s = P.box(0.006, 0.09, 0.01, cm, 0.002); s.position.set(x, y, 0.014); s.rotation.z = -0.65; scene.add(s); }
    const bridgeM = new THREE.MeshStandardMaterial({ color: LIVE, emissive: 0x7a5200, roughness: 0.35 });
    const bridge = P.box(0.03, 0.012, 0.014, bridgeM, 0.003); bridge.position.set(x, y, 0.022); scene.add(bridge);
    ctx.label(name + (nc ? ' (NC)' : ''), V(x, y + 0.07, 0.03));
    return { x, nc, name, bridge };
  };
  const coil = (x, y, name) => {
    const cm = new THREE.MeshStandardMaterial({ color: 0xd2181f, emissive: 0x000000, roughness: 0.4 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.006, 12, 40), cm); ring.position.set(x, y, 0.012); scene.add(ring);
    const fillM = new THREE.MeshBasicMaterial({ color: 0xffbc00, transparent: true, opacity: 0 });
    const fill = new THREE.Mesh(new THREE.CircleGeometry(0.03, 32), fillM); fill.position.set(x, y, 0.008); scene.add(fill);
    ctx.label(name, V(x, y + 0.075, 0.03), { cls: 'hi' });
    return { set: on => { cm.emissive.setHex(on ? 0x8a0000 : 0x000000); fillM.opacity = on ? 0.85 : 0; } };
  };

  const RUNGS = [
    { y: 0.58, cs: [['TSTAT', false, -0.48], ['DEFROST', true, -0.3]], out: 'LLS', text: 'Box thermostat calls and no defrost: liquid solenoid opens' },
    { y: 0.3, cs: [['LP', false, -0.48], ['HP', false, -0.3], ['OIL', false, -0.12]], out: 'C', text: 'Low pressure closed, high pressure and oil safety OK: compressor' },
    { y: 0.02, cs: [['DEFROST', false, -0.48], ['DTFD', true, -0.3]], out: 'HTR', text: 'Timer in defrost and termination not reached: heaters on' },
  ];
  const XC = 0.45;
  RUNGS.forEach(r => {
    r.c = r.cs.map(([n, nc, x]) => contact(x, r.y, nc, n));
    const xs = [XL, ...r.c.map(c => c.x), XC];
    r.segs = [];
    for (let i = 0; i < xs.length - 1; i++) { const mt = mat(); r.segs.push(mt); bar(xs[i] + (i ? 0.024 : 0.012), xs[i + 1] - (i < xs.length - 2 ? 0.024 : 0.036), r.y, mt); }
    r.tail = mat(); bar(XC + 0.036, XR - 0.012, r.y, r.tail);
    r.coil = coil(XC, r.y, r.out);
    ctx.label(r.text, V(-0.18, r.y - 0.075, 0.02));
  });

  // scan bar
  const scanM = new THREE.MeshBasicMaterial({ color: 0x4aa3ff, transparent: true, opacity: 0.22, depthWrite: false });
  const scan = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.11), scanM); scan.position.set(0, 0.58, 0.03); scene.add(scan);

  // ---------------------------------------------------------------- the PLC below the ladder
  const plc = new THREE.Group(); plc.position.set(0, -0.3, 0.02); scene.add(plc);
  const rail = P.box(1.2, 0.035, 0.01, m.galv, 0.002); rail.position.z = 0.005; plc.add(rail);
  const mod = (x, w, color, title) => { const b = P.box(w, 0.2, 0.09, phys({ color, roughness: 0.45, clearcoat: 0.3 }), 0.008); b.position.set(x, 0, 0.05); plc.add(b); const np = P.nameplate([title], w * 0.8, 0.025); np.position.set(x, 0.075, 0.0955); plc.add(np); return b; };
  mod(-0.45, 0.16, 0x3c4046, 'CPU');
  mod(-0.07, 0.5, 0x5a5f66, 'INPUTS');
  mod(0.37, 0.3, 0x5a5f66, 'OUTPUTS');
  const led = (x, y, color) => { const lm = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0x000000, roughness: 0.3 }); const l = new THREE.Mesh(new THREE.SphereGeometry(0.008, 12, 10), lm); l.position.set(x, y, 0.097); plc.add(l); return on => { lm.emissive.setHex(on ? color : 0x000000); lm.color.setHex(on ? color : 0x222222); }; };
  const run = led(-0.45, 0.02, 0x22cc44); ctx.label('RUN', V(-0.45, -0.3 - 0.05, 0.13));
  const INS = ['TSTAT', 'DEFROST', 'LP', 'HP', 'OIL', 'DTFD'];
  const inLed = {}; INS.forEach((n, i) => { inLed[n] = led(-0.27 + i * 0.08, 0.02, 0x22cc44); ctx.label(n, V(-0.27 + i * 0.08, -0.3 - (i % 2 ? 0.085 : 0.045), 0.13)); });
  const OUTS = ['LLS', 'C', 'HTR'];
  const outLed = {}; OUTS.forEach((n, i) => { outLed[n] = led(0.27 + i * 0.1, 0.02, 0xff5a1a); ctx.label(n, V(0.27 + i * 0.1, -0.3 - 0.05, 0.13)); });
  ctx.label('Field inputs in, scan, outputs updated', V(-0.02, -0.5, 0.1));

  // ---------------------------------------------------------------- scenarios
  const S = {
    cool: { TSTAT: 1, DEFROST: 0, LP: 1, HP: 1, OIL: 1, DTFD: 0, text: 'Cooling: the thermostat calls, so the solenoid opens, the suction pressure rises and LP closes' },
    satisfied: { TSTAT: 0, DEFROST: 0, LP: 0, HP: 1, OIL: 1, DTFD: 0, text: 'Box satisfied: the solenoid closes, the system pumps down and LP opens' },
    oil: { TSTAT: 1, DEFROST: 0, LP: 1, HP: 1, OIL: 0, DTFD: 0, text: 'Oil safety trips: one open contact in series and the compressor rung is broken' },
    defrost: { TSTAT: 1, DEFROST: 1, LP: 0, HP: 1, OIL: 1, DTFD: 0, text: 'Defrost: the NC defrost contact opens rung 1, rung 3 turns the heaters on' },
    term: { TSTAT: 1, DEFROST: 1, LP: 0, HP: 1, OIL: 1, DTFD: 1, text: 'Termination reached: the NC DTFD contact opens and the heaters go off' },
  };
  const head = ctx.label('', V(0, 0.8, 0.03), { cls: 'hi' });
  let sc = 'cool', t = 0;
  const apply = () => {
    const s = S[sc];
    let any = false;
    RUNGS.forEach(r => {
      let live = true;
      r.c.forEach((c, i) => {
        setLive(r.segs[i], live);
        const closed = c.nc ? !s[c.name] : !!s[c.name];
        c.bridge.visible = closed;
        live = live && closed;
      });
      setLive(r.segs[r.c.length], live);
      setLive(r.tail, live);
      r.coil.set(live);
      outLed[r.out](live);
      any = any || live;
    });
    setLive(railR.material, any);
    INS.forEach(n => inLed[n](!!s[n]));
    head.setText(s.text);
  };
  apply();

  const VIEWS = { all: [V(0, 0.16, 2.25), V(0, 0.16, 0)] };
  let still = false;
  return {
    camera: { pos: VIEWS.all[0].toArray(), target: VIEWS.all[1].toArray(), fov: 36 },
    minDistance: 0.3,
    modes: [{ id: 'cool', label: 'Cooling' }, { id: 'satisfied', label: 'Box satisfied' }, { id: 'oil', label: 'Oil safety trips' }, { id: 'defrost', label: 'Defrost' }, { id: 'term', label: 'Termination' }],
    setMode(id) { sc = id; apply(); },
    settle() { camera.position.copy(VIEWS.all[0]); controls.target.copy(VIEWS.all[1]); still = true; scanM.opacity = 0; },
    update(dt) {
      t += dt;
      const k = (t * 0.8) % 1;
      scan.position.y = 0.58 - k * 0.56 * 1.25 + 0.0;
      scanM.opacity = still || k > 0.8 ? 0 : 0.22;
      run(Math.sin(t * 6) > 0);
    },
    info: {},
  };
}
