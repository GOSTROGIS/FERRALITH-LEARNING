// The fuels of Level 3 I3, worked example 1. A gas meter, a propane cylinder and an oil tank each feed the same
// 80 kW appliance. The display shows the fuel burned in an hour at full input, from the NRCan energy contents.
// Modes: natural gas, propane and oil. Example values.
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
  add(P.box(3.2, 0.04, 1.8, std(0x55585e, { roughness: 0.9 }), 0.006), 0, 0.02, 0);
  const galv = std(0xb8bdc2, { metalness: 0.6, roughness: 0.4 });
  const pipe = (pts, c, r) => { const t = P.tube(pts, r || 0.02, std(c, { metalness: 0.6, roughness: 0.4 })); scene.add(t); return t; };
  const app = add(P.box(0.45, 0.7, 0.4, std(0xf4f5f6), 0.02), 0.9, 0.39, 0);
  Lb('appliance, 80 kW input', V(0.9, 0.85, 0), 'hi');
  const d = screen(0.3, 0.16); add(d, 0.9, 0.5, 0.201);
  add(P.box(0.22, 0.3, 0.16, std(0x8a9096, { metalness: 0.4 }), 0.01), -1.1, 0.5, -0.4); Lb('gas meter', V(-1.1, 0.75, -0.4));
  add(P.cyl(0.14, 0.75, std(0xf4f5f6), 28), -0.4, 0.42, -0.45); add(P.cyl(0.05, 0.06, galv, 16), -0.4, 0.82, -0.45); Lb('propane cylinder', V(-0.4, 0.98, -0.45));
  const tank = add(P.cyl(0.22, 0.9, std(0x6c7075), 32), -0.8, 0.28, 0.45); tank.rotation.z = Math.PI / 2; Lb('oil tank', V(-0.8, 0.2, 0.75), 'lo');
  const lines = {
    gas: pipe([V(-1.1, 0.35, -0.4), V(-1.1, 0.12, -0.2), V(0.7, 0.12, -0.2), V(0.7, 0.3, -0.1)], 0xffbc00, 0.02),
    propane: pipe([V(-0.4, 0.85, -0.45), V(-0.4, 0.95, -0.2), V(0.6, 0.95, -0.2), V(0.68, 0.6, -0.1)], 0x16338c, 0.012),
    oil: pipe([V(-0.35, 0.28, 0.45), V(0.4, 0.1, 0.45), V(0.7, 0.1, 0.2), V(0.7, 0.2, 0.1)], 0xd2181f, 0.01),
  };
  const lM = Lb('', V(0, 1.3, 0), 'lo');
  const info = { gas: ['natural gas 37.5 MJ/m³', '7.68 m³/h'], propane: ['propane 25.3 MJ/L', '11.38 L/h'], oil: ['furnace oil 38.2 MJ/L', '7.54 L/h'] };
  let mode = 'gas';
  const show = () => {
    for (const k in lines) { lines[k].material.emissive.setHex(k === mode ? 0x664400 : 0x000000); lines[k].material.opacity = 1; }
    const [a, b] = info[mode];
    d.draw((g, W, H) => { g.fillStyle = '#102364'; g.fillRect(0, 0, W, H); g.fillStyle = '#9fd3ff'; fitText(g, W, a, 0.22, H, false, H * 0.36, W / 2, 'center'); g.fillStyle = '#ffbc00'; fitText(g, W, b, 0.38, H, true, H * 0.82, W / 2, 'center'); });
    lM.setText('288 MJ in an hour ÷ ' + a.replace(/^[a-z ]+ /, '') + ' = ' + b);
  };
  const SC = {
    camera: { pos: [0.2, 1.5, 2.4], target: [0, 0.45, 0], fov: 46 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'gas', label: 'Natural gas' }, { id: 'propane', label: 'Propane' }, { id: 'oil', label: 'Oil' }],
    setMode(id) { mode = id; show(); },
    settle() {}, update() {}, info: {},
  };
  show();
  return SC;
}
