// A heat pump outdoor unit in heating and in defrost, Level 3 L4. In heating the outdoor coil frosts and the fan runs.
// In defrost the reversing valve shifts to cooling, the fan stops, hot gas melts the frost and auxiliary heat runs
// indoors. Settings shown are example values from a manufacturer's service manual.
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
  const cab = add(P.box(0.7, 0.65, 0.7, std(0xdde1e5, { metalness: 0.3, transparent: true, opacity: 0.35, depthWrite: false }), 0.01), 0, 0.36, 0);
  const coil = add(P.box(0.62, 0.55, 0.04, std(0x3a3d42, { metalness: 0.6 }), 0.004), 0, 0.36, -0.33);
  const frost = add(P.box(0.64, 0.57, 0.06, std(0xf4fbff, { roughness: 1 }), 0.004), 0, 0.36, -0.31);
  const lC = Lb('', V(-0.25, 0.72, -0.35));
  const blades = new THREE.Group(); blades.position.set(0, 0.69, 0); scene.add(blades);
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.006, 0.06), std(0x2a2c30)); b.position.x = 0.12; const h = new THREE.Group(); h.rotation.y = (i * 2 * Math.PI) / 3; h.add(b); blades.add(h); }
  Lb('outdoor fan', V(0.3, 0.8, 0.1));
  const comp = P.hermeticCompressor({ h: 0.26, r: 0.08 }); comp.position.set(-0.15, 0.04, 0.12); scene.add(comp);
  const rv = add(P.cyl(0.025, 0.12, std(0xb87333, { metalness: 0.8 }), 16), 0.15, 0.22, 0.15); rv.rotation.z = Math.PI / 2;
  Lb('reversing valve', V(0.2, 0.32, 0.3));
  add(P.box(0.14, 0.04, 0.1, std(0x16338c), 0.004), 0.22, 0.06, 0.25);
  const sc = screen(0.14, 0.04); add(sc, 0.22, 0.081, 0.25); sc.rotation.x = -Math.PI / 2;
  const sensor = add(P.box(0.02, 0.02, 0.04, std(0xd2181f), 0.003), 0.28, 0.2, -0.3);
  Lb('coil sensor', V(0.45, 0.15, -0.25), 'lo');
  const ah = add(P.box(0.4, 0.5, 0.3, std(0xf4f5f6, { transparent: true, opacity: 0.35, depthWrite: false }), 0.01), 1.0, 0.3, 0.1);
  const heat = add(P.box(0.32, 0.05, 0.22, std(0xff6b3a, { emissive: 0x000000 }), 0.004), 1.0, 0.45, 0.1);
  Lb('indoor air handler, auxiliary heat', V(1.0, 0.65, 0.1));
  const water = P.airStream({ from: V(0, 0.6, -0.33), to: V(0, 0.08, -0.33), spread: [0.28, 0.01], n: 40, color: 0x5aa9ff, size: 0.01, speed: 0.4 }); scene.add(water);
  const lM = Lb('', V(0.3, 1.05, 0), 'lo');
  let mode = 'heat', t = 0;
  const show = () => {
    const d = mode === 'defrost';
    frost.visible = !d; water.visible = d; lC.setText(d ? 'coil clearing' : 'outdoor coil frosted'); heat.material.color.setHex(d ? 0xff4a10 : 0x6c7075); heat.material.emissive.setHex(d ? 0xff3a00 : 0x000000); rv.material.color.setHex(d ? 0xd2181f : 0xb87333);
    sc.draw((g, W, H) => { g.fillStyle = '#0b1a10'; g.fillRect(0, 0, W, H); g.fillStyle = d ? '#ff6b6b' : '#7dff9a'; fitText(g, W, d ? 'DEFROST' : 'HEAT 60 MIN', 0.7, H, true, H * 0.75, W / 2, 'center'); });
    lM.setText(d ? 'defrost: valve to cooling, fan off, hot gas melts the frost, aux heat on. Ends at 18.3 °C on the coil or 10 min (example)' : 'heating: coil at or below 0 °C, run time accumulates toward the 60 min interval (example)');
  };
  const SC = {
    camera: { pos: [0.5, 1.1, 1.9], target: [0.35, 0.35, 0], fov: 48 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'heat', label: 'Heating' }, { id: 'defrost', label: 'Defrost' }],
    setMode(id) { mode = id; show(); },
    settle() { for (let i = 0; i < 40; i++) water.userData.update(0.05); }, update(dt) { t += dt; if (mode === 'heat') blades.rotation.y += dt * 8; water.userData.update(dt); }, info: {},
  };
  show();
  return SC;
}
