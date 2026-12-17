// A 4-20 mA duct static pressure loop and the control transformer, Level 3 K2, worked examples 9 and 10. The
// transmitter on the duct sends a current to the controller, whose screen converts it to pascals. Modes show the bottom
// of the range, the worked example reading, and a broken loop at 0 mA.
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
  const pipe = (pts, c, r) => { const t = P.tube(pts, r || 0.02, std(c, { metalness: 0.6, roughness: 0.4 })); scene.add(t); return t; };
  add(P.box(1.4, 0.3, 0.4, std(0xb8bdc2, { metalness: 0.6, roughness: 0.35 }), 0.006), 0, 0.3, -0.3);
  Lb('supply duct', V(-0.5, 0.52, -0.3));
  const air = P.airStream({ from: V(-0.65, 0.3, -0.3), to: V(0.65, 0.3, -0.3), spread: [0.1, 0.12], n: 40, color: 0x5aa9ff, size: 0.012, speed: 0.6 }); scene.add(air);
  add(P.box(0.14, 0.16, 0.07, std(0xf4f5f6), 0.008), 0.0, 0.55, -0.12);
  wire([V(0.0, 0.46, -0.12), V(0.0, 0.45, -0.12), V(0.0, 0.45, -0.2)], 0x2a7de1, 0.006);
  Lb('transmitter 0-500 Pa, 4-20 mA', V(0.0, 0.72, -0.12));
  add(P.box(0.4, 0.3, 0.06, std(0x2a2c30), 0.01), 0.8, 0.35, 0.25);
  const sc = screen(0.34, 0.22); add(sc, 0.8, 0.36, 0.281);
  Lb('controller', V(0.8, 0.56, 0.25));
  const w1 = wire([V(0.05, 0.6, -0.1), V(0.3, 0.62, 0.1), V(0.6, 0.4, 0.25)], 0xd2181f, 0.007);
  wire([V(-0.05, 0.6, -0.1), V(0.25, 0.58, 0.12), V(0.6, 0.32, 0.25)], 0x1a1a1a, 0.007);
  const mA = screen(0.16, 0.08); add(mA, 0.35, 0.7, 0.12);
  add(P.box(0.2, 0.15, 0.1, std(0x6c7075, { metalness: 0.4 }), 0.008), -0.6, 0.12, 0.3);
  const tx = screen(0.18, 0.08); add(tx, -0.6, 0.13, 0.351);
  tx.draw((g, W, H) => { g.fillStyle = '#1a1a1a'; g.fillRect(0, 0, W, H); g.fillStyle = '#7dff9a'; fitText(g, W, '40 VA, 24 V: 1.67 A', 0.36, H, true, H * 0.4, W / 2, 'center'); fitText(g, W, 'load 1.2 A, 72 %', 0.32, H, true, H * 0.85, W / 2, 'center'); });
  Lb('control transformer on the 208 V tap', V(-0.6, 0.3, 0.3), 'lo');
  const lM = Lb('', V(0.1, 1.0, 0), 'lo');
  let mode = 'mid';
  const show = () => {
    const d = { low: [4, '0 Pa', 'bottom of range: 4 mA is a live zero, the loop is powered'], mid: [10.4, '200 Pa', '(10.4 − 4) ÷ 16 × 500 = 200 Pa, reference 196 Pa: 0.8 % of span high'], broken: [0, 'LOOP FAULT', '0 mA: below the live zero, the controller knows the wire is broken, not the pressure zero'] }[mode];
    mA.draw((g, W, H) => { g.fillStyle = '#1a1a1a'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffbc00'; fitText(g, W, d[0].toFixed(1) + ' mA', 0.6, H, true, H * 0.72, W / 2, 'center'); });
    sc.draw((g, W, H) => { g.fillStyle = '#0b1a10'; g.fillRect(0, 0, W, H); g.fillStyle = d[0] ? '#7dff9a' : '#ff6b6b'; fitText(g, W, 'duct static', 0.12, H, false, H * 0.22, W / 2, 'center'); fitText(g, W, d[1], 0.3, H, true, H * 0.62, W / 2, 'center'); if (!d[0]) fitText(g, W, 'ALARM', 0.16, H, true, H * 0.9, W / 2, 'center'); });
    air.visible = mode !== 'low'; w1.material.color.setHex(d[0] ? 0xd2181f : 0x555555);
    lM.setText(d[2]);
  };
  const SC = {
    camera: { pos: [0.3, 1.1, 1.9], target: [0.1, 0.4, 0], fov: 48 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'low', label: '4 mA' }, { id: 'mid', label: '10.4 mA' }, { id: 'broken', label: 'Broken loop' }],
    setMode(id) { mode = id; show(); },
    settle() { for (let i = 0; i < 40; i++) air.userData.update(0.05); }, update(dt) { air.userData.update(dt); }, info: {},
  };
  show();
  return SC;
}
