// A three phase motor starter panel, Level 4 E3, worked example 1. Three contactors (main, wye or part 2, delta) and a timer
// over a six-lead motor. Modes show the wye start (main and wye closed, about one third of the across the line current),
// the delta run (main and delta closed), and a part winding start (first winding contactor closed, about 65 percent).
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
  add(P.box(1.6, 1.0, 0.04, std(0xe8eaed), 0.01), 0, 0.6, -0.4);
  const names = ['M main', 'S wye / PW2', 'D delta'];
  const cons = names.map((n, i) => { const x = -0.5 + i * 0.45; const b = add(P.box(0.26, 0.32, 0.16, std(0x2a2c30), 0.015), x, 0.7, -0.3);
    const lamp = add(P.cyl(0.03, 0.02, std(0x333333, { emissive: 0x000000 }), 16), x, 0.9, -0.21); lamp.rotation.x = Math.PI / 2; Lb(n, V(x, 0.98, -0.3), 'lo'); return lamp; });
  add(P.box(0.14, 0.12, 0.08, std(0x16338c), 0.01), 0.55, 0.45, -0.3); Lb('timer', V(0.55, 0.36, -0.3), 'lo');
  const ms = screen(0.5, 0.16); add(ms, -0.05, 0.4, -0.37);
  const mot = add(P.cyl(0.18, 0.45, std(0x286864, { metalness: 0.4 }), 28), 0.4, 0.22, 0.3); mot.rotation.z = Math.PI / 2;
  add(P.cyl(0.025, 0.2, std(0xb8bdc2, { metalness: 0.8 }), 12), 0.75, 0.22, 0.3).rotation.z = Math.PI / 2;
  Lb('six-lead motor', V(0.4, 0.5, 0.3));
  for (let i = 0; i < 6; i++) wire([V(-0.55 + i * 0.09, 0.53, -0.28), V(-0.4 + i * 0.05, 0.25, 0.0), V(0.2 + i * 0.03, 0.3, 0.25)], [0xd2181f, 0x1a1a1a, 0x16338c][i % 3], 0.006);
  const lM = Lb('', V(0, 1.2, -0.3), 'lo');
  const ST = { wye: [[1, 1, 0], '200 A', 'wye start: M and S closed. Each winding sees 460 / 1.732 = 265.6 V, current and torque about one third'],
               delta: [[1, 0, 1], 'run', 'delta run: S opens, D closes after the timer. M and D are interlocked against S so wye and delta never close together'],
               pw: [[1, 0, 0], '390 A', 'part winding start: the first winding only, about 65% of the full winding current and 50% torque, second winding after about 1 s'] };
  let mode = 'wye';
  const show = () => { const s = ST[mode]; cons.forEach((l, i) => { l.material.emissive.setHex(s[0][i] ? 0x30ff60 : 0x000000); l.material.color.setHex(s[0][i] ? 0x30ff60 : 0x333333); });
    ms.draw((g, W, H) => { g.fillStyle = '#0b1a10'; g.fillRect(0, 0, W, H); g.fillStyle = '#7dff9a'; fitText(g, W, 'line current ' + s[1], 0.55, H, true, H * 0.7, W / 2, 'center'); });
    lM.setText(s[2] + ' (example LRC 600 A)'); };
  const SC = { camera: { pos: [0.0, 1.1, 2.0], target: [0.0, 0.5, -0.05], fov: 46 }, floorY: 0, minDistance: 0.5,
    modes: [{ id: 'wye', label: 'Wye start' }, { id: 'delta', label: 'Delta run' }, { id: 'pw', label: 'Part winding start' }],
    setMode(id) { mode = id; show(); }, settle() {}, update() {}, info: {} };
  show();
  return SC;
}
