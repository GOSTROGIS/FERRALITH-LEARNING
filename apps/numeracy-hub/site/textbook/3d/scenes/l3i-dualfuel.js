// A dual-fuel burner, Level 3 I3. A gas train with its manual shutoff, regulator and two safety shutoff valves, and
// an oil line with its tank shutoff, filter and oil safety valve, both feeding one burner. The selector and interlock
// let only one fuel fire. Modes: firing on gas and firing on oil, with the idle fuel shut off.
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
  const flameMat = new THREE.MeshBasicMaterial({ color: 0x4f8cff, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.35, 24, 1, true), flameMat);
  add(P.box(0.5, 0.6, 0.5, std(0x2a2c30, { transparent: true, opacity: 0.3, depthWrite: false }), 0.01), 1.05, 0.4, 0);
  add(P.box(0.3, 0.35, 0.3, std(0xd2181f), 0.02), 0.6, 0.4, 0); Lb('dual-fuel burner', V(0.6, 0.72, 0), 'hi');
  flame.rotation.z = -Math.PI / 2; flame.position.set(1.0, 0.4, 0); scene.add(flame);
  const gas = pipe([V(-1.3, 0.55, -0.3), V(0.3, 0.55, -0.3), V(0.45, 0.45, -0.1)], 0xffbc00, 0.02);
  const oil = pipe([V(-1.3, 0.2, 0.3), V(0.3, 0.2, 0.3), V(0.45, 0.35, 0.1)], 0xb87333, 0.01);
  const gv = [], ov = [];
  [[-1.0, 'manual shutoff'], [-0.6, 'regulator'], [-0.25, 'safety shutoff 1'], [0.05, 'safety shutoff 2']].forEach(([x, n]) => { gv.push(add(P.box(0.1, 0.1, 0.08, std(0xffbc00), 0.01), x, 0.55, -0.3)); Lb(n, V(x, 0.72, -0.3)); });
  [[-1.0, 'tank shutoff'], [-0.6, 'filter'], [-0.25, 'pump'], [0.05, 'oil safety valve']].forEach(([x, n]) => { ov.push(add(P.box(0.1, 0.1, 0.08, std(0x6c7075), 0.01), x, 0.2, 0.3)); Lb(n, V(x, 0.05, 0.45), 'lo'); });
  add(P.box(0.2, 0.25, 0.08, std(0xf4f5f6), 0.01), -0.4, 0.95, 0.0);
  const sel = screen(0.16, 0.1); add(sel, -0.4, 0.97, 0.041);
  Lb('selector and interlock: one fuel at a time', V(-0.4, 1.2, 0), 'hi');
  const lM = Lb('', V(0.6, 1.45, 0), 'lo');
  let mode = 'gas', t = 0;
  const show = () => {
    const g = mode === 'gas';
    gv.forEach(v => v.material.emissive.setHex(g ? 0x335500 : 0x000000)); ov.forEach(v => v.material.emissive.setHex(g ? 0x000000 : 0x335500));
    gas.material.emissive.setHex(g ? 0x664400 : 0); oil.material.emissive.setHex(g ? 0 : 0x552200);
    flameMat.color.setHex(g ? 0x4f8cff : 0xff8a30);
    sel.draw((c, W, H) => { c.fillStyle = '#102364'; c.fillRect(0, 0, W, H); c.fillStyle = '#ffbc00'; fitText(c, W, g ? 'GAS' : 'OIL', 0.6, H, true, H * 0.72, W / 2, 'center'); });
    lM.setText(g ? 'firing on gas: oil safety valve closed, gas air setting' : 'firing on oil: gas safety valves closed, purge before light-off, oil air setting');
  };
  const SC = {
    camera: { pos: [0.1, 1.5, 2.4], target: [-0.1, 0.5, 0], fov: 46 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'gas', label: 'Gas' }, { id: 'oil', label: 'Oil' }],
    setMode(id) { mode = id; show(); },
    settle() {}, update(dt) { t += dt; flameMat.opacity = 0.65 + 0.1 * Math.sin(t * 20); }, info: {},
  };
  show();
  return SC;
}
