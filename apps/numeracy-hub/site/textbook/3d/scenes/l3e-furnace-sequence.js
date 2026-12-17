// An induced draft gas furnace with its front panel off, Level 3 E2. Inducer, pressure switch, hot surface igniter,
// gas valve, burners, heat exchanger and blower. Modes step through the sequence of operation: inducer and pressure
// switch, ignition, flame proven, blower on, and the end of the call. Example times, set by the manufacturer.
export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55 }, o));
  const glow = c => std(c, { emissive: c, emissiveIntensity: 0.9 });
  const add = (o, x, y, z, parent = scene) => { o.position.set(x, y, z); parent.add(o); return o; };
  const Lb = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  const flat = m => { m.material = new THREE.MeshBasicMaterial({ map: m.material.map, toneMapped: false, transparent: true }); return m; };
  const fitText = (g, W, t, f, H, bold, y, x, anc) => { let fs = Math.round(H * f); g.font = (bold ? 'bold ' : '') + fs + 'px Arial'; while (g.measureText(t).width > W * 0.92 && fs > 8) { fs--; g.font = (bold ? 'bold ' : '') + fs + 'px Arial'; } g.textAlign = anc || 'left'; g.fillText(t, x, y); };
  const screen = (w, h, ppm) => { const d = flat(P.decal(w, h, () => {}, ppm || 2400)); d.draw = fn => { const c = d.material.map.image, g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); fn(g, c.width, c.height); d.material.map.needsUpdate = true; }; return d; };
  const wire = (pts, c, r) => { const t = P.tube(pts, r || 0.006, std(c)); scene.add(t); return t; };
  const bench = (w, d) => add(P.box(w, 0.06, d, std(0x55585e, { roughness: 0.9 }), 0.006), 0, 0.03, 0);
  add(P.box(1.6, 0.04, 1.0, std(0x55585e, { roughness: 0.9 }), 0.006), 0, 0.02, 0);
  const cab = std(0xe9eaeb, { side: THREE.DoubleSide });
  add(P.box(0.62, 1.3, 0.04, cab, 0.004), 0, 0.69, -0.3);
  add(P.box(0.04, 1.3, 0.6, cab, 0.004), -0.31, 0.69, 0); add(P.box(0.04, 1.3, 0.6, cab, 0.004), 0.31, 0.69, 0);
  add(P.box(0.62, 0.04, 0.6, cab, 0.004), 0, 1.34, 0); add(P.box(0.58, 0.03, 0.56, std(0xb8bdc2, { metalness: 0.5 }), 0.003), 0, 0.5, 0);
  // heat exchanger
  for (let i = 0; i < 4; i++) add(P.box(0.08, 0.36, 0.3, std(0x6c7075, { metalness: 0.6 }), 0.02), -0.18 + i * 0.12, 0.92, -0.08);
  // burners and flames
  const fl = [];
  for (let i = 0; i < 4; i++) { add(P.cyl(0.025, 0.2, std(0x4a4e54, { metalness: 0.6 }), 16), -0.18 + i * 0.12, 0.66, 0.08).rotation.x = Math.PI / 2; const f = add(new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.1, 16), std(0x3b6cff, { emissive: 0x3b6cff, emissiveIntensity: 1.2, transparent: true, opacity: 0.85 })), -0.18 + i * 0.12, 0.72, -0.03); fl.push(f); }
  const valve = add(P.box(0.12, 0.09, 0.1, std(0x1d1e20), 0.01), 0.18, 0.62, 0.18);
  const vled = add(new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 8), std(0x333333, { emissive: 0x2fd15c, emissiveIntensity: 0 })), 0.18, 0.675, 0.22);
  const ign = add(P.box(0.05, 0.03, 0.1, std(0x6c4f3a, { emissive: 0xff5a1f, emissiveIntensity: 0 }), 0.004), -0.25, 0.72, 0.02)
  const halo = add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 14), new THREE.MeshBasicMaterial({ color: 0xff7a2a, transparent: true, opacity: 0.45, depthWrite: false })), -0.25, 0.72, 0.02)
  // inducer and pressure switch
  const ind = add(P.cyl(0.08, 0.07, std(0x4a4e54, { metalness: 0.5 }), 28), 0.12, 1.2, 0.02); ind.rotation.x = Math.PI / 2;
  const wheel = add(P.box(0.13, 0.012, 0.012, std(0xd8dadc), 0.002), 0.12, 1.2, 0.065);
  const ps = add(P.cyl(0.04, 0.03, std(0x16338c), 24), -0.15, 1.2, 0.02); ps.rotation.x = Math.PI / 2;
  const psl = add(new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 8), std(0x333333, { emissive: 0x2fd15c, emissiveIntensity: 0 })), -0.15, 1.2, 0.04);
  // blower
  const bl = P.blower({ r: 0.13, w: 0.26 }); bl.position.set(0, 0.25, 0); scene.add(bl);
  const air = P.airStream({ from: V(0, 0.6, 0), to: V(0, 1.4, 0), spread: [0.4, 0.3], n: 90, color: 0xffb27a, size: 0.012, speed: 0.6 }); scene.add(air);
  // board display
  add(P.box(0.18, 0.12, 0.02, std(0x1d5e2c), 0.004), 0.2, 0.36, 0.28);
  const bd = screen(0.14, 0.07); add(bd, 0.2, 0.37, 0.292);
  const lA = Lb('', V(0, 1.55, 0)), lB = Lb('', V(0.55, 1.2, 0.1), 'lo'), lC = Lb('', V(0.55, 0.72, 0.1), 'hi'), lD = Lb('', V(0.55, 0.3, 0.1), 'lo');
  const ST = {
    inducer: { t: '0 to 20 s', ind: 1, ps: 1, ign: 0, gas: 0, bl: 0, a: 'call: inducer on, pressure switch closes, prepurge' },
    ignite: { t: '20 to 37 s', ind: 1, ps: 1, ign: 1, gas: 0, bl: 0, a: 'hot surface igniter warms up' },
    flame: { t: '37 to 69 s', ind: 1, ps: 1, ign: 0, gas: 1, bl: 0, a: 'gas valve open, flame proven in µA DC' },
    blower: { t: '69 to 300 s', ind: 1, ps: 1, ign: 0, gas: 1, bl: 1, a: 'blower on after its on delay' },
    off: { t: '300 to 390 s', ind: 0, ps: 0, ign: 0, gas: 0, bl: 1, a: 'call ends: gas off, postpurge, blower off delay' },
  };
  let mode = 'inducer';
  const show = () => {
    const s = ST[mode];
    psl.material.emissiveIntensity = s.ps ? 1.2 : 0; vled.material.emissiveIntensity = s.gas ? 1.2 : 0;
    ign.material.emissiveIntensity = s.ign ? 2.2 : 0; halo.visible = !!s.ign; fl.forEach(f => (f.visible = !!s.gas)); air.visible = !!s.bl;
    lA.setText(s.a); lB.setText(s.ind ? 'inducer running, pressure switch closed' : 'inducer postpurge then off');
    lC.setText(s.ign ? 'igniter glowing' : s.gas ? 'burners lit' : ''); lD.setText(s.bl ? 'blower at heat speed' : 'blower off');
    bd.draw((g, W, H) => { g.fillStyle = hx(0x0b1a12); g.fillRect(0, 0, W, H); g.fillStyle = hx(0x6cff9a); fitText(g, W, s.t, 0.42, H, true, H * 0.65, W / 2, 'center'); });
  };
  const SC = {
    camera: { pos: [0.55, 1.1, 2.15], target: [0.08, 0.72, 0], fov: 46 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'inducer', label: 'Inducer' }, { id: 'ignite', label: 'Ignition' }, { id: 'flame', label: 'Flame' }, { id: 'blower', label: 'Blower' }, { id: 'off', label: 'End of call' }],
    setMode(id) { mode = id; show(); },
    settle() { for (let i = 0; i < 40; i++) air.userData.update(0.05); },
    update(dt) { const s = ST[mode]; if (s.ind) wheel.rotation.z += dt * 30; if (s.bl) { bl.userData.spin(dt, 300); air.userData.update(dt); } }, info: {},
  };
  show();
  return SC;
}
