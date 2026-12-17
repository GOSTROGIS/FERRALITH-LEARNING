// The metering device family, each cut open and working. Liquid comes in at high pressure (red) and leaves the
// restriction at low pressure (blue). The flow speeds up and slows down with each device's opening.
// Fixed: a piston orifice and a capillary tube, no moving parts. Hand valve: a needle set by hand.
// AXV: spring above the diaphragm opens it, evaporator pressure below closes it. TXV: bulb pressure above opens it,
// spring and evaporator pressure close it. EEV: a stepper motor moves the needle in steps. Subcooling valve: senses
// the condenser outlet. Low side float: opens as the evaporator level drops. High side float: opens as liquid collects.
import * as L from '../lab.js';

export default function (ctx) {
  const { THREE, P, scene, camera, controls, renderer } = ctx;
  renderer.localClippingEnabled = true;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const brass = new THREE.MeshPhysicalMaterial({ color: 0xc9a050, metalness: 0.9, roughness: 0.32, clearcoat: 0.3 });
  const POS = { fixed: [-0.93, -0.36], hand: [-0.31, -0.36], axv: [0.31, -0.36], txv: [0.93, -0.36], eev: [-0.93, 0.36], sub: [-0.31, 0.36], lowf: [0.31, 0.36], highf: [0.93, 0.36] };
  const CY = 0.2;
  const units = {};
  const unit = k => {
    const [x, z] = POS[k], g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    const pl = P.box(0.54, 0.04, 0.46, m.charcoal, 0.008); pl.position.y = 0.02; g.add(pl);
    const u = { g, z, streams: [], open: () => 1, pose: () => {} }; units[k] = u;
    return u;
  };
  const cut = (u, geo, mat, at, rot) => { const c = L.cutaway(geo, mat || brass, u.z); c.position.copy(at); if (rot) c.rotation.set(...rot); u.g.add(c); return c; };
  const flowPair = (u, inPts, outPts, n = 18) => {
    const a = L.stream(inPts.map(p => V(...p)), { f0: 1, f1: 1, n, size: 0.0065, speed: 0.2 });
    const b = L.stream(outPts.map(p => V(...p)), { f0: 0.05, f1: 0, n, size: 0.0065, speed: 0.2 });
    u.g.add(a, b); u.streams.push(a, b);
  };
  const helixSpring = (r, h, turns, wire = 0.0025) => {
    const pts = []; for (let i = 0; i <= turns * 24; i++) { const a = i / 24 * Math.PI * 2; pts.push(V(Math.cos(a) * r, i / (turns * 24) * h, Math.sin(a) * r)); }
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * 40, wire, 8, false), m.steel);
    return mesh;     // scale.y compresses it
  };
  const stubs = u => [-1, 1].forEach(s => { const p = P.cyl(0.012, 0.09, m.copper, 16); p.rotation.z = Math.PI / 2; p.position.set(s * 0.17, CY, 0); u.g.add(p); const post = P.box(0.022, CY - 0.04, 0.022, m.charcoal, 0.004); post.position.set(s * 0.19, (CY + 0.04) / 2, 0); u.g.add(post); });

  // a modulating valve body: horizontal barrel, seat, moving pin, bonnet. Returns the pin to move.
  const body = u => {
    stubs(u);
    cut(u, new THREE.CylinderGeometry(0.04, 0.04, 0.24, 48, 1, true), brass, V(0, CY, 0), [0, 0, Math.PI / 2]);
    cut(u, new THREE.CylinderGeometry(0.03, 0.03, 0.1, 40, 1, true), brass, V(0, CY + 0.07, 0));
    const wall = P.box(0.006, 0.05, 0.07, brass, 0.001); wall.position.set(-0.03, CY + 0.012, 0); u.g.add(wall);          // inlet side partition up to the seat
    const seatPlate = P.box(0.06, 0.006, 0.07, brass, 0.001); seatPlate.position.set(0, CY - 0.012, 0); u.g.add(seatPlate);
    const seat = new THREE.Mesh(new THREE.TorusGeometry(0.008, 0.003, 8, 24), m.chrome); seat.rotation.x = Math.PI / 2; seat.position.y = CY - 0.009; u.g.add(seat);
    const pin = new THREE.Group(); u.g.add(pin);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.03, 24), m.steel); cone.rotation.x = Math.PI; cone.position.y = 0.015; pin.add(cone);
    const rod = P.cyl(0.004, 0.12, m.chrome, 12); rod.position.y = 0.09; pin.add(rod);
    flowPair(u, [[-0.24, CY, 0], [-0.05, CY - 0.02, 0], [0, CY - 0.02, 0]], [[0, CY - 0.002, 0], [0.02, CY + 0.02, 0], [0.24, CY, 0]]);
    return pin;
  };
  const setPin = (pin, o) => { pin.position.y = CY - 0.01 + 0.004 + 0.022 * o; };
  // diaphragm head on top of the bonnet. Returns { disc, springTop or springBelow }
  const head = (u, opts = {}) => {
    const y = CY + 0.13;
    cut(u, new THREE.SphereGeometry(0.06, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), m.steel, V(0, y, 0), [0, 0, 0]);
    cut(u, new THREE.CylinderGeometry(0.06, 0.06, 0.012, 48), m.steel, V(0, y - 0.006, 0));
    const disc = P.cyl(0.055, 0.003, m.chrome, 48); disc.position.y = y + 0.004; u.g.add(disc);
    let spring = null;
    if (opts.springAbove) { spring = helixSpring(0.022, 0.04, 6); spring.position.y = y + 0.006; u.g.add(spring); }
    else { spring = helixSpring(0.015, 0.05, 7, 0.002); spring.position.y = CY + 0.02; u.g.add(spring); }
    return { disc, spring, y };
  };

  // ================= FIXED: piston orifice and capillary tube
  {
    const u = unit('fixed');
    stubs(u);
    cut(u, new THREE.CylinderGeometry(0.03, 0.03, 0.16, 40, 1, true), brass, V(-0.06, CY, 0), [0, 0, Math.PI / 2]);
    [-0.14, 0.02].forEach(x => { const n = P.hexNut(0.036, 0.03, brass); n.rotation.z = Math.PI / 2; n.position.set(x, CY, 0); u.g.add(n); });
    const piston = L.extrude(L.disc(0.022, 0.003), 0.03, m.brass); piston.rotation.y = Math.PI / 2; piston.position.set(-0.06, CY, 0); u.g.add(piston);
    const flutes = P.cyl(0.024, 0.006, m.steel, 6); flutes.rotation.z = Math.PI / 2; flutes.position.set(-0.08, CY, 0); u.g.add(flutes);
    // capillary tube coil after it, feeding a short outlet
    const coil = []; for (let i = 0; i <= 140; i++) { const a = i / 140 * Math.PI * 2 * 5; coil.push(V(0.09 + Math.cos(a) * 0.04, CY + 0.1 - i / 140 * 0.1, Math.sin(a) * 0.04)); }
    u.g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 400, 0.0025, 8, false), m.copper));
    const a = L.stream([V(-0.24, CY, 0), V(-0.07, CY, 0)], { f0: 1, f1: 1, n: 12, size: 0.0065, speed: 0.2 });
    const b = L.stream([V(-0.05, CY, 0), V(0.24, CY, 0)], { f0: 0.1, f1: 0, n: 14, size: 0.0065, speed: 0.2 });
    const c = L.stream(coil, { f0: 0.7, f1: 0.1, n: 30, size: 0.004, speed: 0.16 });
    u.g.add(a, b, c); u.streams.push(a, b, c);
  }

  // ================= HAND EXPANSION VALVE: a needle set by hand
  {
    const u = unit('hand'), pin = body(u);
    const wheel = new THREE.Group(); wheel.position.y = CY + 0.17; u.g.add(wheel);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.006, 10, 40), m.redPaint); rim.rotation.x = Math.PI / 2; wheel.add(rim);
    for (let i = 0; i < 3; i++) { const sp = P.box(0.04, 0.006, 0.008, m.redPaint, 0.002); sp.position.x = 0.02; const h = new THREE.Group(); h.rotation.y = i * 2.094; h.add(sp); wheel.add(h); }
    u.open = t => 0.45 + 0.05 * Math.sin(t * 0.3);
    u.pose = (o, t) => { setPin(pin, o); wheel.rotation.y = -o * 6; };
  }

  // ================= AXV: spring above opens, evaporator pressure below closes
  {
    const u = unit('axv'), pin = body(u), h = head(u, { springAbove: true });
    const knob = P.cyl(0.012, 0.03, m.steel, 16); knob.position.y = h.y + 0.07; u.g.add(knob);
    u.open = t => 0.5 + 0.32 * Math.sin(t * 0.8);
    u.pose = o => { setPin(pin, o); h.disc.position.y = h.y + 0.004 - 0.006 * (1 - o); h.spring.scale.y = 0.75 + 0.25 * o; };
  }

  // ================= TXV: bulb pressure above opens, spring and evaporator pressure close
  {
    const u = unit('txv'), pin = body(u), h = head(u);
    const bulb = P.cyl(0.012, 0.07, m.copper, 16); bulb.rotation.z = Math.PI / 2; bulb.position.set(0.13, 0.08, 0.12); u.g.add(bulb);
    const suction = P.cyl(0.016, 0.3, m.copper, 16); suction.rotation.z = Math.PI / 2; suction.position.set(0.06, 0.06, 0.12); u.g.add(suction);
    [0.11, 0.15].forEach(x => { const clamp = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.002, 6, 20), m.steel); clamp.rotation.y = Math.PI / 2; clamp.position.set(x, 0.07, 0.12); u.g.add(clamp); });
    u.g.add(P.tube([[0, h.y + 0.06, 0], [0, h.y + 0.1, 0], [0.13, h.y + 0.1, 0.06], [0.16, 0.18, 0.12], [0.16, 0.08, 0.12]], 0.0022, m.copper, { bend: 0.03 }));
    u.open = t => 0.5 + 0.35 * Math.sin(t * 0.6 + 1);
    u.pose = o => { setPin(pin, o); h.disc.position.y = h.y + 0.004 - 0.006 * o; h.spring.scale.y = 1 - 0.3 * o; };
  }

  // ================= EEV: a stepper motor moves the needle in steps from a controller
  {
    const u = unit('eev'), pin = body(u);
    const can = P.cyl(0.035, 0.1, new THREE.MeshPhysicalMaterial({ color: 0x23262b, metalness: 0.3, roughness: 0.4, clearcoat: 0.6 }), 40); can.position.y = CY + 0.17; u.g.add(can);
    const coil = P.cyl(0.042, 0.06, m.bluePaint, 40); coil.position.y = CY + 0.16; u.g.add(coil);
    const box = P.box(0.12, 0.08, 0.04, m.whitePlastic, 0.008); box.position.set(0.14, 0.38, -0.08); u.g.add(box);
    [0, 1, 2, 3].forEach(i => { const c = [0xd2181f, 0x1a1a1a, 0xf0b400, 0x16338c][i]; u.g.add(P.tube([[0.03, CY + 0.17 + i * 0.008, -0.02], [0.08, CY + 0.2 + i * 0.008, -0.06], [0.1, 0.37 + i * 0.006, -0.08]], 0.0016, new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }), { bend: 0.02 })); });
    const steps = ctx.label('', V(POS.eev[0] + 0.14, 0.45, POS.eev[1] - 0.06), { cls: 'hi' });
    let last = -1;
    u.open = t => Math.round((0.5 + 0.38 * Math.sin(t * 0.5)) * 24) / 24;           // the needle moves in steps
    u.pose = o => { setPin(pin, o); const s = Math.round(o * 480); if (s !== last) { steps.setText('Step ' + s + ' of 480'); last = s; } };
    u.detail = [steps];
  }

  // ================= SUBCOOLING CONTROL VALVE: senses the condenser outlet
  {
    const u = unit('sub'), pin = body(u), h = head(u);
    const line = P.cyl(0.014, 0.3, m.copper, 16); line.rotation.z = Math.PI / 2; line.position.set(0.04, 0.07, -0.13); u.g.add(line);
    const sensor = P.cyl(0.011, 0.06, m.copper, 16); sensor.rotation.z = Math.PI / 2; sensor.position.set(0.1, 0.09, -0.13); u.g.add(sensor);
    u.g.add(P.tube([[0, h.y + 0.06, 0], [0, h.y + 0.1, 0], [0.1, h.y + 0.1, -0.08], [0.13, 0.16, -0.13], [0.13, 0.09, -0.13]], 0.0022, m.copper, { bend: 0.03 }));
    const s = L.stream([V(-0.11, 0.07, -0.13), V(0.19, 0.07, -0.13)], { f0: 1, f1: 1, n: 10, size: 0.006, speed: 0.15 }); u.g.add(s); u.streams.push(s);
    u.open = t => 0.5 + 0.3 * Math.sin(t * 0.7 + 2);
    u.pose = o => { setPin(pin, o); h.disc.position.y = h.y + 0.004 - 0.006 * o; h.spring.scale.y = 1 - 0.3 * o; };
  }

  // ================= FLOATS: a chamber, a float on an arm and a needle at the inlet or outlet
  const float = (k, high) => {
    const u = unit(k);
    const cx = 0, cy = 0.24, R = 0.075, H = 0.26;
    cut(u, new THREE.CylinderGeometry(R, R, H, 56, 1, true), m.steel, V(cx, cy, 0));
    [-1, 1].forEach(s => { const c = P.cyl(R + 0.004, 0.012, m.charcoal, 56); c.position.y = cy + s * H / 2; u.g.add(c); });
    const liqMat = new THREE.MeshPhysicalMaterial({ color: high ? 0xd2181f : 0x16338c, roughness: 0.12, transparent: true, opacity: 0.5, clearcoat: 1, depthWrite: false });
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.003, R - 0.003, 1, 48), liqMat); u.g.add(liq);
    const arm = new THREE.Group(); arm.position.set(0.05, cy - 0.06, 0); u.g.add(arm);
    const lever = P.box(0.09, 0.004, 0.006, m.steel, 0.001); lever.position.x = -0.045; arm.add(lever);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.024, 32, 20), m.chrome); ball.position.x = -0.09; arm.add(ball);
    const pivot = P.cyl(0.004, 0.02, m.steel, 10); pivot.rotation.x = Math.PI / 2; pivot.position.copy(arm.position); u.g.add(pivot);
    const valve = P.cyl(0.012, 0.03, brass, 16); valve.rotation.z = Math.PI / 2; valve.position.set(0.075, cy - 0.06, 0); u.g.add(valve);
    const port = P.cyl(0.01, 0.12, m.copper, 16); port.rotation.z = Math.PI / 2; port.position.set(0.14, cy - 0.06, 0); u.g.add(port);
    const top = P.cyl(0.012, 0.1, m.copper, 16); top.position.set(-0.03, cy + H / 2 + 0.05, 0); u.g.add(top);
    // high side float: liquid drains in from the condenser at the top and passes out to the evaporator.
    // low side float: liquid comes in at the side valve, vapour leaves at the top to the compressor.
    const s1 = high ? L.stream([V(-0.03, cy + H / 2 + 0.1, 0), V(-0.03, cy - 0.02, 0)], { f0: 1, f1: 1, n: 10, size: 0.006, speed: 0.18 })
      : L.stream([V(0.2, cy - 0.06, 0), V(0.07, cy - 0.06, 0), V(0.02, cy - 0.1, 0)], { f0: 1, f1: 0, n: 12, size: 0.006, speed: 0.18 });
    const s2 = high ? L.stream([V(0.05, cy - 0.06, 0), V(0.2, cy - 0.06, 0)], { f0: 0.2, f1: 0, n: 10, size: 0.006, speed: 0.18 })
      : L.stream([V(-0.03, cy + 0.06, 0), V(-0.03, cy + H / 2 + 0.1, 0)], { color: 0x8fb3e6, n: 10, size: 0.006, speed: 0.18 });
    u.g.add(s1, s2); u.streams.push(s1, s2);
    u.open = t => { const lev = 0.5 + 0.28 * Math.sin(t * 0.6); u.level = lev; return high ? lev : 1 - lev; };
    u.pose = () => {
      const lev = u.level == null ? 0.5 : u.level, yTop = cy - H / 2 + 0.02 + lev * (H - 0.06);
      liq.scale.y = yTop - (cy - H / 2); liq.position.set(cx, (yTop + cy - H / 2) / 2, 0);
      arm.rotation.z = Math.asin(Math.max(-0.95, Math.min(0.95, -(yTop - arm.position.y) / 0.09)));   // the ball rides the surface
    };
  };
  float('lowf', false); float('highf', true);

  // ================= labels, modes, info
  const Lb = (t, p, cls) => ctx.label(t, V(...p), cls ? { cls } : {});
  const names = { fixed: 'Fixed orifice and cap tube', hand: 'Hand expansion valve', axv: 'AXV', txv: 'TXV', eev: 'EEV', sub: 'Subcooling control valve', lowf: 'Low side float', highf: 'High side float' };
  const holds = { fixed: 'fixed restriction', hand: 'set by hand', axv: 'holds evaporator pressure', txv: 'holds superheat', eev: 'controller and stepper motor', sub: 'holds condenser subcooling', lowf: 'holds the evaporator level', highf: 'passes liquid as it condenses' };
  Object.entries(names).forEach(([k, t]) => { Lb(t, [POS[k][0], 0.56, POS[k][1]]); });
  const detail = {};
  Object.entries(holds).forEach(([k, t]) => { detail[k] = [Lb(t, [POS[k][0], 0.51, POS[k][1] + 0.02], 'lo')].concat(units[k].detail || []); });
  const showDetail = k => Object.entries(detail).forEach(([kk, arr]) => arr.forEach(o => { o.visible = k === 'all' || kk === k; }));
  const views = { all: { pos: V(0.2, 1.75, 2.45), target: V(0, 0.2, 0) } };
  Object.keys(POS).forEach(k => { views[k] = { pos: V(POS[k][0] + 0.22, 0.5, POS[k][1] + 0.72), target: V(POS[k][0], 0.26, POS[k][1]) }; });
  let want = null, moveT = 0;
  const setMode = id => { want = views[id]; moveT = 1; showDetail(id); };
  let tt = 0;
  const step = dt => Object.values(units).forEach(u => { const o = u.open(tt); u.pose(o, tt); u.streams.forEach(s => s.userData.update(dt * (0.35 + 0.9 * o), true)); });
  const S = {
    camera: { pos: [0.2, 1.75, 2.45], target: [0, 0.2, 0], fov: 34 },
    modes: [{ id: 'all', label: 'All' }, ...Object.entries(names).map(([id, label]) => ({ id, label: label.replace(' and cap tube', '').replace(' control valve', '') }))],
    setMode,
    phase(t) { tt = t; step(0); },
    update(dt) {
      tt += dt; step(dt);
      if (moveT > 0 && want) { const k = 1 - Math.pow(0.0015, dt); camera.position.lerp(want.pos, k); controls.target.lerp(want.target, k); moveT -= dt * 0.8; }
    },
    settle() { if (want) { camera.position.copy(want.pos); controls.target.copy(want.target); } },
    info: {
      fixed: ['Fixed orifice and capillary tube', 'A small calibrated hole, often a piston in a holder, or a long small bore tube. No moving parts, so they cannot respond to load. Flow depends on the pressure difference and the subcooling. Cap tube systems have no receiver, are critically charged, and equalize during the off cycle.'],
      hand: ['Hand expansion valve', 'A needle valve set by hand. It cannot respond to load changes, so it is used where an operator watches the system, or as a bypass.'],
      axv: ['Automatic expansion valve (AXV)', 'Holds evaporator pressure constant. The adjustable spring above the diaphragm pushes the valve open, evaporator pressure under it pushes it closed. It overfeeds at light loads and starves at heavy loads, so it suits steady loads.'],
      txv: ['Thermostatic expansion valve (TXV)', 'Holds evaporator outlet superheat constant. Bulb pressure above the diaphragm opens it, the spring and evaporator pressure close it. The standard choice for most DX systems with changing loads.'],
      eev: ['Electronic expansion valve (EEV)', 'A stepper motor valve driven by a controller that reads pressure and temperature sensors. The needle moves in small steps, holding superheat precisely over a wide range. Used on variable speed, inverter driven equipment.'],
      sub: ['Subcooling control valve', 'Modulates to hold a set amount of liquid subcooling at the condenser outlet, keeping the condenser properly filled as conditions change. Found on some heat pumps.'],
      lowf: ['Low side float', 'In a flooded evaporator, a float keeps the liquid level constant. As the level drops, the float drops and opens the valve to let more liquid in. Vapour leaves from the top to the compressor.'],
      highf: ['High side float', 'A float in a chamber on the high side passes liquid to the evaporator as fast as it condenses. As liquid collects, the float rises and opens the valve. The charge must be exact, because all of it ends up on the low side.'],
    },
  };
  Object.entries(units).forEach(([k, u]) => ctx.pickable(u.g, k));
  setMode('all');
  return S;
}
