// An ECM blower motor on the bench, Level 4 E3, worked example 2, following Genteq's test procedure. Modes show the line
// voltage check at the 5-pin plug, a tester on the 16-pin communication plug, and the winding test on the motor module
// 3-pin plug with the control module separated.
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
  add(P.box(3.0, 0.04, 1.6, std(0x55585e, { roughness: 0.9 }), 0.006), 0, 0.02, 0);
  const mm = add(P.cyl(0.14, 0.22, std(0x6c7075, { metalness: 0.6 }), 32), 0, 0.2, 0); mm.rotation.z = Math.PI / 2;
  add(P.cyl(0.015, 0.3, std(0xb8bdc2, { metalness: 0.8 }), 12), -0.25, 0.2, 0).rotation.z = Math.PI / 2;
  Lb('motor module', V(-0.05, 0.42, 0));
  const ctl = add(P.cyl(0.14, 0.12, std(0x2a2c30, { metalness: 0.4 }), 32), 0.18, 0.2, 0); ctl.rotation.z = Math.PI / 2;
  const lC = Lb('control module', V(0.25, 0.42, 0));
  const p5 = add(P.box(0.06, 0.03, 0.04, std(0xffffff), 0.004), 0.26, 0.24, 0.06), p16 = add(P.box(0.08, 0.03, 0.04, std(0xffffff), 0.004), 0.26, 0.15, 0.06);
  const p3 = add(P.box(0.05, 0.025, 0.03, std(0xffffff), 0.004), 0.12, 0.08, 0.2);
  const meter = add(P.box(0.2, 0.3, 0.05, std(0xffbc00), 0.02), 0.65, 0.32, 0.25); const msc = screen(0.16, 0.1); add(msc, 0.65, 0.38, 0.277);
  const tester = add(P.box(0.18, 0.1, 0.12, std(0x16338c), 0.01), 0.6, 0.1, -0.2); const tLed = add(P.cyl(0.015, 0.01, std(0x30ff60, { emissive: 0x30ff60 }), 12), 0.6, 0.155, -0.2);
  const lT = Lb('', V(0.6, 0.25, -0.2), 'lo');
  const w5 = wire([V(0.6, 0.2, 0.25), V(0.4, 0.26, 0.15), V(0.29, 0.24, 0.06)], 0xd2181f, 0.005);
  const w16 = wire([V(0.55, 0.1, -0.15), V(0.4, 0.14, -0.05), V(0.3, 0.15, 0.06)], 0x16338c, 0.006);
  const w3 = wire([V(0.6, 0.2, 0.25), V(0.3, 0.1, 0.25), V(0.14, 0.08, 0.2)], 0x1a1a1a, 0.005);
  const lP = Lb('', V(0.26, 0.04, 0.15), 'lo');
  const lM = Lb('', V(0.1, 0.85, 0), 'lo');
  let mode = 'power';
  const show = () => { const p = mode === 'power', c = mode === 'comm', w = mode === 'wind';
    ctl.position.x = w ? 0.42 : 0.18; lC.position.set(w ? 0.48 : 0.25, 0.42, 0);
    [p5, p16].forEach(o => o.position.x = w ? 0.5 : 0.26); p3.visible = w; w5.visible = p; w16.visible = c; w3.visible = w; tester.visible = tLed.visible = c; meter.visible = !c; lT.setText(c ? 'TECMate tester on 24 V' : '');
    lP.setText(p ? '5-pin line voltage plug' : c ? '16-pin communication plug' : '3-pin motor module plug');
    msc.draw((g, W, H) => { g.fillStyle = '#0b1a10'; g.fillRect(0, 0, W, H); g.fillStyle = '#7dff9a'; fitText(g, W, p ? '232 V AC' : '6.1 / 6.3 / 6.0 Ω', 0.45, H, true, H * 0.62, W / 2, 'center'); fitText(g, W, 'example reading', 0.2, H, false, H * 0.9, W / 2, 'center'); });
    lM.setText(p ? 'line voltage at the 5-pin plug, present with power on and no call, within ±10% of nominal' : c ? 'tester in place of the system harness: runs on the tester only means the fault is in the system' : 'wait 5 min, separate the control: phase to phase under 20 Ω and within ±10%, each pin to frame over 100 kΩ');
  };
  const SC = { camera: { pos: [0.3, 0.8, 1.3], target: [0.25, 0.2, 0.05], fov: 46 }, floorY: 0, minDistance: 0.4,
    modes: [{ id: 'power', label: 'Line voltage' }, { id: 'comm', label: 'Communication' }, { id: 'wind', label: 'Windings' }],
    setMode(id) { mode = id; show(); }, settle() {}, update() {}, info: {} };
  show();
  return SC;
}
