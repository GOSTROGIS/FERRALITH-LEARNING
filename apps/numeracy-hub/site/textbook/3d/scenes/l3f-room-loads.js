// The room of worked example 3, Level 3 F1. A cutaway room with 30 m2 of wall at RSI 3.5, a 4 m2 window at U 1.6, cold
// air leaking in at 20 L/s, and in summer four people and 300 W of lights. Modes: winter heat loss and summer gains.
// Example values.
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
  const wallM = std(0xe9e3da), ins = std(0xf2c14e);
  add(P.box(2.2, 1.0, 0.12, wallM, 0.004), 0, 0.54, -0.6); add(P.box(0.12, 1.0, 1.2, wallM, 0.004), -1.04, 0.54, 0);
  add(P.box(2.2, 1.0, 0.04, ins, 0.002), 0, 0.54, -0.52);
  const win = add(P.box(0.8, 0.5, 0.03, std(0x7fa7e0, { transparent: true, opacity: 0.9, metalness: 0.2 }), 0.004), 0.3, 0.6, -0.49);
  add(P.box(0.86, 0.56, 0.02, std(0xf4f5f6), 0.004), 0.3, 0.6, -0.505)
  add(P.box(2.2, 0.03, 1.2, std(0xcfc8c1), 0.004), 0, 0.05, 0);
  const cold = P.airStream({ from: V(-1.0, 0.15, -0.55), to: V(-0.4, 0.15, 0.2), spread: [0.1, 0.1], n: 40, color: 0x5aa9ff, size: 0.012, speed: 0.3 }); scene.add(cold);
  const heatOut = P.airStream({ from: V(-0.5, 0.6, -0.45), to: V(-0.5, 0.6, -0.9), spread: [0.8, 0.6], n: 50, color: 0xd2181f, size: 0.01, speed: 0.2 }); scene.add(heatOut);
  const ppl = [];
  for (let i = 0; i < 4; i++) { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.3, 16), std(0x16338c)); b.position.y = 0.2; g.add(b); const h = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), std(0x8a5a3c)); h.position.y = 0.4; g.add(h); g.position.set(-0.4 + i * 0.35, 0.05, 0.15); scene.add(g); ppl.push(g); }
  const lights = [];
  for (let i = 0; i < 3; i++) lights.push(add(P.box(0.4, 0.03, 0.12, glow(0xfff2c0), 0.004), -0.6 + i * 0.6, 1.0, 0));
  const lW = Lb('', V(-0.4, 1.15, -0.6)), lG = Lb('', V(0.3, 0.95, -0.55), 'lo'), lI = Lb('', V(-0.6, 0.3, 0.2), 'lo'), lT = Lb('', V(0.5, 0.65, 0.3), 'hi');
  let mode = 'winter';
  const show = () => {
    const w = mode === 'winter';
    ppl.forEach(p => (p.visible = !w)); lights.forEach(l => (l.visible = !w)); cold.visible = w; heatOut.visible = w;
    lW.setText(w ? 'wall 30 m², RSI 3.5: 240 W' : '');
    lG.setText(w ? 'window 4 m², U 1.6: 179 W' : '');
    lI.setText(w ? 'infiltration 20 L/s: 678 W' : '');
    lT.setText(w ? 'heat loss 1097 W at 21°C in, −7°C out' : '4 people: 300 W sensible, 220 W latent, lights 300 W');
  };
  const SC = {
    camera: { pos: [0.4, 1.4, 2.2], target: [0, 0.5, -0.1], fov: 46 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'winter', label: 'Winter loss' }, { id: 'summer', label: 'Summer gains' }],
    setMode(id) { mode = id; show(); },
    settle() { for (let i = 0; i < 40; i++) { cold.userData.update(0.05); heatOut.userData.update(0.05); } }, update(dt) { cold.userData.update(dt); heatOut.userData.update(dt); }, info: {},
  };
  show();
  return SC;
}
