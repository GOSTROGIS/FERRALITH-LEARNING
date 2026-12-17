// Mixing box and cooling coil, Level 3 B8, worked examples 2 and 3. An air handler cut open: 800 L/s of return air at
// 24 C and 50% RH (gold) and 200 L/s of outdoor air at 32 C and 40% RH (orange) meet in the mixing box, pass the
// filter as mixed air at 25.6 C and 9.84 g/kg (enthalpy 50.8 kJ/kg) and cross the cooling coil. Condensate drips into
// the drain pan, and the air leaves at 13 C and 95% RH (35.5 kJ/kg). The panel shows the coil load for standard air:
// 18 360 W total, 15 246 W sensible, 3 114 W latent, SHR 0.83. Example values. Air properties from CoolProp.
export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55 }, o));
  const sheet = std(0xb8bdc2, { metalness: 0.6, roughness: 0.35 });
  const add = (o, x, y, z) => { o.position.set(x, y, z); scene.add(o); return o; };
  // casing: floor, back and top only, so the front is open like a cutaway
  add(P.box(3.0, 0.03, 0.9, sheet, 0.004), 0, 0.0, 0);
  add(P.box(3.0, 1.0, 0.03, sheet, 0.004), 0, 0.5, -0.45);
  add(P.box(3.0, 0.03, 0.9, std(0xd8dadc, { metalness: 0.4, transparent: true, opacity: 0.25 }), 0.004), 0, 1.0, 0);
  // return duct on the end, outdoor air duct on top
  add(P.box(0.03, 1.0, 0.9, std(0xd8dadc, { transparent: true, opacity: 0.2 }), 0.004), -1.5, 0.5, 0);
  const oaDuct = add(P.box(0.5, 0.5, 0.6, std(0x8a9096, { metalness: 0.5 }), 0.01), -1.05, 1.27, 0);
  // dampers
  for (let k = 0; k < 4; k++) { const b = P.box(0.02, 0.2, 0.8, std(0x4a4e54), 0.003); b.rotation.z = 0.6; add(b, -1.48, 0.15 + k * 0.23, 0); }
  // filter
  add(P.box(0.06, 0.95, 0.85, std(0xf2ead2, { roughness: 0.95 }), 0.005), -0.35, 0.5, 0);
  // coil
  const coil = P.finCoil({ w: 0.85, h: 0.9, d: 0.12 }); coil.rotation.y = Math.PI / 2; add(coil, 0.3, 0.5, 0);
  const pan = add(P.box(0.5, 0.05, 0.88, std(0x6c7075, { metalness: 0.5 }), 0.005), 0.3, 0.03, 0);
  const drops = [];
  for (let i = 0; i < 18; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), std(0x9fd3ff, { transparent: true, opacity: 0.8 })); d.userData.x = 0.24 + Math.random() * 0.12; d.userData.z = -0.38 + Math.random() * 0.76; d.userData.y = Math.random(); scene.add(d); drops.push(d); }
  // fan
  const fan = P.blower ? P.blower({ r: 0.25, w: 0.4 }) : P.cyl(0.25, 0.4, std(0x2a2c30), 30); fan.rotation.y = Math.PI / 2; add(fan, 1.05, 0.5, 0);
  // air streams
  const ret = P.airStream({ from: V(-2.0, 0.45, 0), to: V(-0.4, 0.5, 0), spread: [0.35, 0.3], n: 140, color: 0xffbc00, size: 0.012, speed: 0.5 });
  const oa = P.airStream({ from: V(-1.05, 1.7, 0), to: V(-0.7, 0.6, 0), spread: [0.18, 0.2], n: 50, color: 0xff7a1a, size: 0.012, speed: 0.5 });
  const mix = P.airStream({ from: V(-0.3, 0.5, 0), to: V(0.2, 0.5, 0), spread: [0.38, 0.35], n: 90, color: 0xd9a650, size: 0.012, speed: 0.5 });
  const sup = P.airStream({ from: V(0.4, 0.5, 0), to: V(2.0, 0.5, 0), spread: [0.35, 0.3], n: 140, color: 0x16338c, size: 0.012, speed: 0.5 });
  [ret, oa, mix, sup].forEach(s => scene.add(s));
  // load panel
  const panel = P.decal(1.0, 0.62, (g, W, H) => {
    g.fillStyle = hx(0xffffff); g.fillRect(0, 0, W, H); g.strokeStyle = hx(0xcfc8c1); g.lineWidth = W * 0.01; g.strokeRect(0, 0, W, H);
    g.fillStyle = hx(0x1a1512); g.textAlign = 'left';
    const L = [['Coil load, 1000 L/s, standard air', true], ['total 1.2 x 1000 x (50.8 - 35.5) = 18 360 W', false], ['sensible 1.21 x 1000 x (25.6 - 13) = 15 246 W', false], ['latent 18 360 - 15 246 = 3 114 W', false], ['SHR 15 246 / 18 360 = 0.83', true], ['Example values', false]];
    L.forEach(([t, b], i) => { let fs = Math.round(H * 0.095); g.font = (b ? 'bold ' : '') + fs + 'px Arial'; while (g.measureText(t).width > W * 0.92 && fs > 8) { fs--; g.font = (b ? 'bold ' : '') + fs + 'px Arial'; } g.fillText(t, W * 0.04, H * (0.15 + i * 0.15)); });
  }, 1400);
  panel.material = new THREE.MeshBasicMaterial({ map: panel.material.map, toneMapped: false })
  add(panel, 0.9, 1.55, -0.4);
  const Lb = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  Lb('return 800 L/s, 24 C 50% RH', V(-1.9, 0.95, 0.3));
  Lb('outdoor 200 L/s, 32 C 40% RH', V(-1.05, 1.62, 0.32));
  Lb('mixed 25.6 C, 9.84 g/kg, 50.8 kJ/kg', V(-0.35, 0.12, 0.48), 'hi');
  Lb('leaving 13 C 95% RH, 35.5 kJ/kg', V(1.7, 0.95, 0.3), 'lo');
  Lb('condensate: the latent load', V(0.3, 0.1, 0.5), 'lo');
  let mode = 'all';
  const VIEWS = { all: { pos: [-0.2, 1.8, 3.9], target: [-0.15, 0.75, 0] }, coil: { pos: [0.9, 0.9, 1.6], target: [0.3, 0.45, 0] } };
  const show = () => { const v = VIEWS[mode]; camera.position.set(...v.pos); controls.target.set(...v.target); controls.update && controls.update(); };
  const tick = dt => {
    [ret, oa, mix, sup].forEach(s => s.userData.update(dt));
    drops.forEach(d => { d.userData.y = (d.userData.y + dt * 0.9) % 1; d.position.set(d.userData.x, 0.9 - d.userData.y * 0.85, d.userData.z); });
    if (fan.userData.spin) fan.userData.spin(dt, 600);
  };
  const SC = {
    camera: { pos: VIEWS.all.pos, target: VIEWS.all.target, fov: 42 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'all', label: 'Mixing and coil' }, { id: 'coil', label: 'Coil and condensate' }],
    setMode(id) { mode = id; show(); },
    settle() { for (let i = 0; i < 60; i++) tick(0.05); },
    update: tick, info: {},
  };
  show();
  return SC;
}
