// A CO2 and ammonia cascade, Level 4 F2, worked example 2. Low stage compressor and evaporator on the left, the cascade
// heat exchanger in the middle, the ammonia high stage and condenser on the right. Modes show normal running and a
// standstill where the high stage is off and the CO2 side warms and its pressure rises.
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
  const lo = add(P.box(0.3, 0.25, 0.3, std(0x16338c, { metalness: 0.4 }), 0.02), -0.95, 0.18, 0.2); Lb('CO2 compressor', V(-0.95, 0.42, 0.2), 'lo');
  const ev = add(P.box(0.5, 0.3, 0.12, std(0xb8bdc2, { metalness: 0.5 }), 0.01), -0.95, 0.35, -0.4); Lb('evaporator -40 C', V(-0.95, 0.62, -0.4), 'lo');
  const cHX = add(P.cyl(0.16, 0.7, std(0xffbc00, { metalness: 0.5 }), 28), 0, 0.4, 0); cHX.rotation.z = Math.PI / 2; Lb('cascade heat exchanger', V(0, 0.66, 0));
  const hi = add(P.box(0.3, 0.25, 0.3, std(0xd2181f, { metalness: 0.4 }), 0.02), 0.95, 0.18, 0.2); Lb('ammonia compressor', V(0.95, 0.42, 0.2), 'lo');
  const cd = add(P.box(0.5, 0.3, 0.12, std(0x8a9096, { metalness: 0.5 }), 0.01), 0.95, 0.35, -0.4); Lb('condenser 35 C', V(0.95, 0.62, -0.4), 'lo');
  const fan = add(P.cyl(0.12, 0.02, std(0x2a2c30), 6), 0.95, 0.35, -0.33); fan.rotation.x = Math.PI / 2;
  wire([V(-0.95, 0.3, 0.2), V(-0.5, 0.45, 0.1), V(-0.35, 0.42, 0)], 0x16338c, 0.012); wire([V(-0.35, 0.36, 0), V(-0.7, 0.3, -0.3), V(-0.95, 0.3, -0.34)], 0x16338c, 0.012);
  wire([V(0.35, 0.42, 0), V(0.6, 0.45, 0.1), V(0.95, 0.3, 0.2)], 0xd2181f, 0.012); wire([V(0.95, 0.3, -0.34), V(0.6, 0.3, -0.2), V(0.35, 0.36, 0)], 0xd2181f, 0.012);
  const cs = screen(0.42, 0.22); add(cs, -0.5, 0.95, -0.3); const hs = screen(0.42, 0.22); add(hs, 0.5, 0.95, -0.3);
  const flowL = P.airStream({ from: V(-0.9, 0.3, -0.3), to: V(-0.4, 0.42, 0), spread: [0.03, 0.03], n: 30, color: 0x99c8ee, size: 0.012, speed: 0.5 }); scene.add(flowL);
  const flowR = P.airStream({ from: V(0.4, 0.42, 0), to: V(0.9, 0.3, 0.2), spread: [0.03, 0.03], n: 30, color: 0xff8a6b, size: 0.012, speed: 0.5 }); scene.add(flowR);
  const lM = Lb('', V(0, 1.3, -0.3), 'lo');
  let mode = 'run';
  const panel = (sc, t1, t2, bad) => sc.draw((g, W, H) => { g.fillStyle = bad ? '#3a0b0b' : '#0b1a10'; g.fillRect(0, 0, W, H); g.fillStyle = bad ? '#ff6b6b' : '#7dff9a'; fitText(g, W, t1, 0.36, H, true, H * 0.42, W / 2, 'center'); fitText(g, W, t2, 0.26, H, false, H * 0.8, W / 2, 'center'); });
  const show = () => { const r = mode === 'run'; flowL.visible = r; flowR.visible = r;
    panel(cs, r ? 'CO2 3045.9 kPa' : 'CO2 rising', r ? 'ratio 3.03' : 'toward saturation at room temp', !r);
    panel(hs, r ? 'NH3 1350 kPa' : 'NH3 stage off', r ? 'ratio 4.65' : 'start it first, then the low stage', false);
    lM.setText(r ? 'running: CO2 condenses at -5 C in the cascade heat exchanger, which is the ammonia evaporator. Single stage ratio would be 18.9' : 'standstill: with the high stage off nothing cools the CO2, so its pressure rises. A standstill unit or relief holds it down'); };
  const SC = { camera: { pos: [0.0, 1.4, 2.4], target: [0.0, 0.4, -0.1], fov: 46 }, floorY: 0, minDistance: 0.5,
    modes: [{ id: 'run', label: 'Running' }, { id: 'stand', label: 'Standstill' }],
    setMode(id) { mode = id; show(); }, settle() { for (let i = 0; i < 40; i++) { flowL.userData.update(0.05); flowR.userData.update(0.05); } },
    update(dt) { if (mode === 'run') fan.rotation.y += dt * 10; flowL.userData.update(dt); flowR.userData.update(dt); }, info: {} };
  show();
  return SC;
}
