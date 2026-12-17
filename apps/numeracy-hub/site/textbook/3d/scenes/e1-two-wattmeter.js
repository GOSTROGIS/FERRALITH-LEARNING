// The two-wattmeter method on a balanced three phase motor load, Level 1 E1, from the BC electrical apprenticeship
// three-phase module. Lines A, B and C run across a board to a motor. W1 and W2 have their current coils in lines A and B
// and their potential coils to line C. Modes show 100, 87 and 50 percent power factor for the same 6.0 kW total.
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
  add(P.box(2.4, 0.04, 1.4, std(0x55585e, { roughness: 0.9 }), 0.006), 0, 0.02, 0);
  add(P.box(1.9, 0.03, 0.9, std(0xf4f5f6), 0.01), 0, 0.055, 0);
  const cols = [0xd2181f, 0x1a1a1a, 0x16338c], zs = [-0.25, 0, 0.25], names = ['A', 'B', 'C'];
  const lines = zs.map((z, i) => { const w = wire([V(-0.9, 0.08, z), V(0.55, 0.08, z)], cols[i], 0.01); Lb('line ' + names[i], V(-0.85, 0.15, z), 'lo'); return w; });
  const mot = add(P.cyl(0.16, 0.36, std(0x286864, { metalness: 0.4 }), 28), 0.75, 0.24, 0); mot.rotation.x = Math.PI / 2;
  add(P.cyl(0.02, 0.2, std(0xb8bdc2, { metalness: 0.8 }), 12), 0.75, 0.24, 0.27).rotation.x = Math.PI / 2;
  Lb('balanced 3 phase motor', V(0.75, 0.5, 0));
  const meter = (x, z, n) => { add(P.box(0.26, 0.2, 0.2, std(0x2a2c30), 0.02), x, 0.18, z); const sc = screen(0.22, 0.12); sc.rotation.x = -0.35; add(sc, x, 0.2, z + 0.105); Lb(n, V(x, 0.42, z)); return sc; };
  const s1 = meter(-0.35, -0.25, 'W1, current coil in line A'), s2 = meter(0.1, 0, 'W2, current coil in line B');
  wire([V(-0.3, 0.2, -0.15), V(-0.2, 0.12, 0.1), V(-0.2, 0.08, 0.25)], 0x99c8ee, 0.005);
  wire([V(0.15, 0.2, 0.1), V(0.22, 0.12, 0.2), V(0.25, 0.08, 0.25)], 0x99c8ee, 0.005);
  Lb('potential coils to line C', V(0.0, 0.18, 0.4), 'lo');
  const dots = zs.map((z, i) => P.airStream({ from: V(-0.85, 0.09, z), to: V(0.55, 0.09, z), spread: [0.003, 0.003], n: 14, color: 0xffbc00, size: 0.012, speed: 0.5 }));
  dots.forEach(d => scene.add(d));
  const lM = Lb('', V(0, 0.7, -0.3), 'lo');
  const DATA = { '100': [3.0, 3.0, 'PF 100 %: both wattmeters read half the total, 3.0 + 3.0 = 6.0 kW'], '87': [4.0, 2.0, 'PF 87 %: tan θ = 1.732 × (4.0 − 2.0) ÷ 6.0 = 0.577, θ = 30°. Total 6.0 kW'], '50': [6.0, 0.0, 'PF 50 %: W2 reads zero and W1 reads the whole 6.0 kW'] };
  let mode = '87';
  const rd = (sc, v) => sc.draw((g, W, H) => { g.fillStyle = '#0b1a10'; g.fillRect(0, 0, W, H); g.fillStyle = v === 0 ? '#ffbc00' : '#7dff9a'; fitText(g, W, v.toFixed(1) + ' kW', 0.55, H, true, H * 0.7, W / 2, 'center'); });
  const show = () => { const d = DATA[mode]; rd(s1, d[0]); rd(s2, d[1]); lM.setText(d[2] + ' (example values)'); };
  const SC = {
    camera: { pos: [-0.1, 1.2, 1.5], target: [0.0, 0.2, 0.0], fov: 46 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: '100', label: 'PF 100 %' }, { id: '87', label: 'PF 87 %' }, { id: '50', label: 'PF 50 %' }],
    setMode(id) { mode = id; show(); },
    settle() { for (let i = 0; i < 30; i++) dots.forEach(d => d.userData.update(0.05)); }, update(dt) { dots.forEach(d => d.userData.update(dt)); }, info: {},
  };
  show();
  return SC;
}
