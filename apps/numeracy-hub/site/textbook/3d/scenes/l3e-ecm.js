// An ECM blower in a furnace with a manometer reading external static pressure, Level 3 E3, worked example 5. Supply
// +75 Pa and return -50 Pa give 125 Pa total. Modes show the constant airflow motor holding airflow by speeding up
// and the constant torque motor letting airflow fall as the filter loads. Shapes only, example values.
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
  add(P.box(2.4, 0.04, 1.2, std(0x55585e, { roughness: 0.9 }), 0.006), 0, 0.02, 0);
  const cab = std(0xe9eaeb);
  add(P.box(0.6, 0.7, 0.04, cab, 0.004), 0, 0.39, -0.3); add(P.box(0.04, 0.7, 0.6, cab, 0.004), -0.3, 0.39, 0); add(P.box(0.04, 0.7, 0.6, cab, 0.004), 0.3, 0.39, 0);
  const bl = P.blower({ r: 0.14, w: 0.28 }); bl.position.set(0, 0.32, 0); scene.add(bl);
  const mod = add(P.box(0.06, 0.1, 0.1, std(0x2a2c30), 0.008), 0.33, 0.32, 0);
  Lb('ECM: motor with its module', V(0.42, 0.48, 0));
  // supply plenum and return with filter
  add(P.box(0.6, 0.4, 0.6, std(0xb8bdc2, { metalness: 0.5, transparent: true, opacity: 0.55 }), 0.004), 0, 0.95, 0);
  const filt = add(P.box(0.6, 0.03, 0.6, std(0xf4f5f6), 0.004), 0, 0.06, 0);
  const air = P.airStream({ from: V(0, 0.1, 0), to: V(0, 1.15, 0), spread: [0.4, 0.4], n: 160, color: 0x5aa9ff, size: 0.013, speed: 0.6 }); scene.add(air)
  const airT = P.airStream({ from: V(0, 0.1, 0), to: V(0, 1.15, 0), spread: [0.4, 0.4], n: 70, color: 0x5aa9ff, size: 0.013, speed: 0.4 }); scene.add(airT)
  const lF = Lb('', V(-0.45, 0.85, 0.2), 'lo')
  // manometer
  add(P.box(0.32, 0.22, 0.06, std(0xffbc00), 0.02), 0.85, 0.7, 0.2);
  const md = screen(0.26, 0.15); add(md, 0.85, 0.71, 0.231);
  wire([V(0.75, 0.7, 0.2), V(0.4, 0.95, 0.2), V(0.3, 0.95, 0.15)], 0xd2181f, 0.006);
  wire([V(0.75, 0.66, 0.2), V(0.5, 0.15, 0.2), V(0.3, 0.15, 0.15)], 0x16338c, 0.006);
  Lb('+75 Pa supply', V(0.42, 1.05, 0.2), 'hi'); Lb('−50 Pa return', V(0.5, 0.06, 0.3), 'lo');
  const lM = Lb('', V(-0.6, 1.25, 0));
  const MO = { airflow: { rpm: 900, sp: 0.6, n: 140, t: 'constant airflow: speeds up, airflow held, power rises' }, torque: { rpm: 700, sp: 0.42, n: 90, t: 'constant torque: speed about the same, airflow falls' } };
  let mode = 'airflow';
  const show = () => {
    const m = MO[mode];
    filt.material.color.setHex(0xb9b19a);
    lM.setText(m.t)
    air.visible = mode === 'airflow'
    airT.visible = mode === 'torque'
    lF.setText(mode === 'airflow' ? 'design airflow held' : 'less air through the filter')
    md.draw((g, W, H) => { g.fillStyle = hx(0xf4f5f6); g.fillRect(0, 0, W, H); g.fillStyle = hx(0x1a1a1a); fitText(g, W, 'TESP', 0.2, H, true, H * 0.28, W / 2, 'center'); fitText(g, W, '125 Pa', 0.44, H, true, H * 0.78, W / 2, 'center'); });
  };
  const SC = {
    camera: { pos: [0.45, 1.1, 2.0], target: [0.15, 0.55, 0], fov: 46 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'airflow', label: 'Constant airflow' }, { id: 'torque', label: 'Constant torque' }],
    setMode(id) { mode = id; show(); },
    settle() { for (let i = 0; i < 40; i++) { air.userData.update(0.05); airT.userData.update(0.05); } },
    update(dt) { const m = MO[mode]; bl.userData.spin(dt, m.rpm / 3); air.userData.update(dt); airT.userData.update(dt); }, info: {},
  };
  show();
  return SC;
}
