// Venting, Level 3 J7, worked example 6. Modes: a Category I furnace with a Type B vent rising through the roof,
// and a Category IV condensing boiler with a sealed plastic vent sloping back to its condensate trap and a side
// wall termination. Flue gas particles show the flow, blue drops the condensate.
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
  const cat1 = new THREE.Group(), cat4 = new THREE.Group(); scene.add(cat1); scene.add(cat4);
  add(P.box(0.45, 0.75, 0.4, std(0xf4f5f6), 0.02), -0.6, 0.41, 0, cat1);
  const bv = P.tube([V(-0.6, 0.8, 0), V(-0.6, 1.0, 0), V(-0.3, 1.15, 0), V(-0.3, 1.8, 0)], 0.06, std(0xb8bdc2, { metalness: 0.7 })); cat1.add(bv);
  const gas1 = P.airStream({ from: V(-0.3, 1.15, 0), to: V(-0.3, 1.8, 0), spread: [0.03, 0.03], n: 30, color: 0xdddddd, size: 0.012, speed: 0.4 }); cat1.add(gas1);
  add(P.box(0.45, 0.7, 0.35, std(0xf4f5f6), 0.02), -0.6, 0.39, 0, cat4);
  const pv = P.tube([V(-0.6, 0.75, 0), V(-0.6, 0.95, 0), V(1.1, 1.05, 0)], 0.035, std(0xf2f2f2)); cat4.add(pv);
  add(P.box(0.06, 1.4, 1.2, std(0xcfc8c1), 0.004), 1.15, 0.72, 0, cat4);
  const tr = P.tube([V(-0.4, 0.1, 0.1), V(-0.4, 0.03, 0.1), V(-0.3, 0.03, 0.1), V(-0.3, 0.1, 0.1)], 0.012, std(0xf2f2f2)); cat4.add(tr);
  const gas4 = P.airStream({ from: V(-0.6, 0.95, 0), to: V(1.1, 1.05, 0), spread: [0.02, 0.02], n: 30, color: 0xdddddd, size: 0.012, speed: 0.5 }); cat4.add(gas4);
  const drip = P.airStream({ from: V(0.9, 1.03, 0), to: V(-0.55, 0.95, 0), spread: [0.005, 0.005], n: 10, color: 0x5aa9ff, size: 0.012, speed: 0.15 }); cat4.add(drip);
  const lA = Lb('', V(-0.6, 0.2, 0.3), 'lo'), lB = Lb('', V(0.3, 1.35, 0), 'lo'), lC = Lb('', V(0.5, 0.8, 0.2));
  let mode = 'cat4';
  const show = () => {
    const four = mode === 'cat4'; cat1.visible = !four; cat4.visible = four;
    lA.setText(four ? 'Category IV boiler: positive, condensing' : 'Category I furnace: non-positive, no condensing');
    lB.setText(four ? 'gastight ULC S636 (Type BH) vent, class to suit the flue gas temperature' : 'Type B double wall vent, rises to the roof');
    lC.setText(four ? 'slopes back to the appliance, condensate to a trap: up to 4.4 kg/h formed at 30 kW' : 'connector rises toward the vent');
  };
  const SC = {
    camera: { pos: [0.2, 1.3, 2.4], target: [0.1, 0.8, 0], fov: 46 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'cat1', label: 'Category I' }, { id: 'cat4', label: 'Category IV' }],
    setMode(id) { mode = id; show(); },
    settle() { for (let i = 0; i < 40; i++) [gas1, gas4, drip].forEach(a => a.userData.update(0.05)); }, update(dt) { [gas1, gas4, drip].forEach(a => a.userData.update(dt)); }, info: {},
  };
  show();
  return SC;
}
