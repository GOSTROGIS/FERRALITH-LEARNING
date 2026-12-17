// A combination gas valve on test, Level 3 M5, worked example 5. Manometers on the inlet and outlet pressure taps.
// Modes show the regulator holding 3.5 in. w.c. at the outlet as the inlet falls from 7.0 to 5.5 in. w.c., and the
// tightness of closure check with the valve de-energized and the burner off.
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
  const flame = (h, r, c) => new THREE.Mesh(new THREE.ConeGeometry(r, h, 20, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.75, blending: THREE.NormalBlending, depthWrite: false, side: THREE.DoubleSide }));
  pipe([V(-0.9, 0.3, 0), V(-0.25, 0.3, 0)], 0x6c7075, 0.025);
  Lb('gas in', V(-0.8, 0.4, 0), 'lo');
  add(P.box(0.5, 0.22, 0.2, std(0x2a2c30, { metalness: 0.4 }), 0.02), 0, 0.3, 0);
  add(P.cyl(0.05, 0.08, std(0xffbc00), 20), -0.1, 0.45, 0); add(P.cyl(0.05, 0.08, std(0xffbc00), 20), 0.1, 0.45, 0);
  Lb('redundant valve coils', V(0, 0.58, 0));
  add(P.cyl(0.035, 0.05, std(0x8a9096), 16), 0.2, 0.44, 0.04); Lb('regulator', V(0.3, 0.5, 0.1), 'lo');
  pipe([V(0.25, 0.3, 0), V(0.8, 0.3, 0)], 0x6c7075, 0.025);
  const flames = []; for (let i = 0; i < 3; i++) { const f = flame(0.14, 0.04, 0x3a6cff); f.rotation.z = -Math.PI / 2; add(f, 0.9, 0.3, -0.1 + i * 0.1); flames.push(f); }
  Lb('manifold to burners', V(0.85, 0.42, 0), 'lo');
  const mano = (x, lbl) => { add(P.box(0.18, 0.4, 0.04, std(0xffffff), 0.01), x, 0.62, 0.3);
    const col = add(P.box(0.02, 0.2, 0.02, std(0x5aa9ff, { emissive: 0x16338c, emissiveIntensity: 0.3 }), 0.002), x, 0.6, 0.33);
    const sc = screen(0.15, 0.08); add(sc, x, 0.78, 0.322); Lb(lbl, V(x, 0.9, 0.3)); return { col, sc }; };
  const mi = mano(-0.35, 'inlet tap'), mo = mano(0.45, 'outlet tap');
  wire([V(-0.35, 0.42, 0.3), V(-0.2, 0.35, 0.12)], 0x9a9a9a, 0.006); wire([V(0.45, 0.42, 0.3), V(0.22, 0.35, 0.12)], 0x9a9a9a, 0.006);
  const lM = Lb('', V(0.0, 1.15, 0), 'lo');
  let mode = 'reg', t = 0, pin = 7.0, pout = 3.5;
  const draw = () => {
    mi.sc.draw((g, W, H) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.fillStyle = '#16338c'; fitText(g, W, pin.toFixed(1) + ' in. w.c.', 0.42, H, true, H * 0.6, W / 2, 'center'); });
    mo.sc.draw((g, W, H) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.fillStyle = mode === 'reg' ? '#1d5e2c' : '#1a1a1a'; fitText(g, W, pout.toFixed(1) + ' in. w.c.', 0.42, H, true, H * 0.6, W / 2, 'center'); });
    mi.col.scale.y = pin / 7; mo.col.scale.y = Math.max(0.02, pout / 7);
  };
  const show = () => {
    const r = mode === 'reg'; flames.forEach(f => f.visible = r); pout = r ? 3.5 : 0.0; pin = 7.0;
    lM.setText(r ? 'burner firing: inlet falls from 7.0 to 5.5 in. w.c., outlet holds 3.5 in. w.c. (0.872 kPa), the regulator is regulating' : 'valve de-energized, burner off: outlet stays at 0.0, no leak-through. A rising outlet means replace the valve');
    draw();
  };
  const SC = {
    camera: { pos: [0.1, 0.9, 1.6], target: [0.05, 0.45, 0.1], fov: 46 },
    floorY: 0, minDistance: 0.4,
    modes: [{ id: 'reg', label: 'Regulation' }, { id: 'tight', label: 'Tightness of closure' }],
    setMode(id) { mode = id; show(); },
    settle() { if (mode === 'reg') { pin = 5.5; draw(); } }, update(dt) { t += dt; if (mode === 'reg') { pin = 6.25 + 0.75 * Math.cos(t * 0.8); draw(); flames.forEach((f, i) => f.scale.set(1, 1 + 0.08 * Math.sin(t * 9 + i), 1)); } }, info: {},
  };
  show();
  return SC;
}
