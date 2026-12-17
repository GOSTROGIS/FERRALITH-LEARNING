// A freezer unit cooler during defrost, Level 3 F2, worked example 5. Electric mode lights the coil and pan heaters,
// 3 kW for 20 minutes. Hot gas mode shows discharge gas entering the coil through the hot gas line. Water mode sprays
// water over the stopped coil. Frost on the fins melts in every mode. Example values.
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
  add(P.box(1.6, 0.06, 0.8, std(0xe9eaeb), 0.004), 0, 1.2, 0);
  add(P.box(1.4, 0.45, 0.5, std(0xd8dadc, { transparent: true, opacity: 0.35 }), 0.01), 0, 0.92, 0);
  const coil = P.finCoil({ w: 1.1, h: 0.36, d: 0.12 }); coil.position.set(0, 0.74, 0.05); scene.add(coil);
  const frost = add(P.box(1.12, 0.38, 0.14, std(0xffffff, { transparent: true, opacity: 0.55 }), 0.004), 0, 0.93, 0.05);
  const heat = []; for (let i = 0; i < 3; i++) heat.push(add(P.cyl(0.012, 1.1, std(0x6c4f3a, { emissive: 0xff5a1f, emissiveIntensity: 0 }), 10), 0, 0.8 + i * 0.1, 0.13));
  heat.forEach(h => (h.rotation.z = Math.PI / 2));
  const pan = add(P.box(1.4, 0.04, 0.5, std(0x8a9096, { metalness: 0.5, emissive: 0xff5a1f, emissiveIntensity: 0 }), 0.004), 0, 0.66, 0);
  const hg = P.tube([V(-1.4, 0.3, 0.2), V(-0.9, 0.3, 0.2), V(-0.8, 0.85, 0.2), V(-0.6, 0.85, 0.15)], 0.016, std(0xd2181f, { emissive: 0xd2181f, emissiveIntensity: 0.4 })); scene.add(hg);
  const spray = P.airStream({ from: V(0, 1.15, 0.05), to: V(0, 0.68, 0.05), spread: [1.0, 0.1], n: 90, color: 0x5aa9ff, size: 0.01, speed: 0.5 }); scene.add(spray);
  const lM = Lb('', V(0, 1.45, 0)), lS = Lb('', V(0.9, 0.6, 0.3), 'lo');
  let mode = 'electric';
  const show = () => {
    const e = mode === 'electric', g = mode === 'hotgas', w = mode === 'water';
    heat.forEach(h => (h.material.emissiveIntensity = e ? 1.8 : 0)); pan.material.emissiveIntensity = e || g ? 0.6 : 0;
    hg.visible = g; spray.visible = w; frost.material.opacity = 0.35;
    lM.setText(e ? 'electric: 3 kW heaters, 20 min, 1 kWh per defrost' : g ? 'hot gas: discharge gas warms the coil from inside' : 'water: spray melts frost, coil and fans off');
    lS.setText(e ? '4 defrosts a day: 4 kWh' : g ? 'liquid returns to the liquid line' : 'drain must empty before restart');
  };
  const SC = {
    camera: { pos: [0.4, 1.3, 2.1], target: [0, 0.8, 0], fov: 46 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'electric', label: 'Electric' }, { id: 'hotgas', label: 'Hot gas' }, { id: 'water', label: 'Water' }],
    setMode(id) { mode = id; show(); },
    settle() { for (let i = 0; i < 40; i++) spray.userData.update(0.05); }, update(dt) { spray.userData.update(dt); }, info: {},
  };
  show();
  return SC;
}
