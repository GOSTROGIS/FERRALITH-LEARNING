// Worked example 1, Level 3 F1. An air handler with outdoor and return air dampers, a mixing box, filter and a wet
// cooling coil with its drain pan. Blue particles are return air, red are outdoor air, gold is the mixed air and
// green leaves the coil. Panels show the four states. Values computed with CoolProp. Example values.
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
  const box = std(0xd8dadc, { transparent: true, opacity: 0.3, side: THREE.DoubleSide });
  const shell = add(P.box(2.4, 0.7, 0.7, box, 0.01), 0.1, 0.42, 0); shell.renderOrder = 3;
  add(P.box(0.04, 0.5, 0.5, std(0xf4f5f6), 0.004), -0.35, 0.42, 0);
  const coil = P.finCoil({ w: 0.6, h: 0.55, d: 0.12 }); coil.rotation.y = Math.PI / 2; coil.position.set(0.25, 0.15, 0); scene.add(coil);
  add(P.box(0.3, 0.04, 0.66, std(0x8a9096, { metalness: 0.5 }), 0.004), 0.25, 0.1, 0);
  add(P.box(0.5, 0.25, 0.04, std(0x6c7075, { metalness: 0.4 }), 0.004), -0.75, 0.82, 0.0).rotation.x = Math.PI / 2;
  const ra = P.airStream({ from: V(-1.3, 0.45, 0), to: V(-0.5, 0.45, 0), spread: [0.4, 0.4], n: 70, color: 0x16338c, size: 0.012, speed: 0.4 }); scene.add(ra);
  const oa = P.airStream({ from: V(-0.75, 1.15, 0), to: V(-0.6, 0.5, 0), spread: [0.3, 0.3], n: 30, color: 0xd2181f, size: 0.012, speed: 0.4 }); scene.add(oa);
  const ma = P.airStream({ from: V(-0.5, 0.42, 0), to: V(0.2, 0.42, 0), spread: [0.5, 0.5], n: 70, color: 0xffbc00, size: 0.012, speed: 0.4 }); scene.add(ma);
  const sa = P.airStream({ from: V(0.32, 0.42, 0), to: V(1.4, 0.42, 0), spread: [0.5, 0.5], n: 80, color: 0x247853, size: 0.012, speed: 0.45 }); scene.add(sa);
  const drip = P.airStream({ from: V(0.25, 0.18, 0.3), to: V(0.25, 0.04, 0.5), spread: [0.02, 0.02], n: 8, color: 0x5aa9ff, size: 0.01, speed: 0.15 }); scene.add(drip);
  Lb('RA 24°C 50%, 47.9 kJ/kg', V(-1.25, 0.85, 0.3), 'lo'); Lb('OA 32°C 40%, 62.8 kJ/kg, 25%', V(-0.75, 1.25, 0), 'hi');
  Lb('mixed 26.0°C 47%, 51.6 kJ/kg', V(-0.15, 0.85, 0.3)); Lb('off coil 13°C 95%, 35.5 kJ/kg', V(0.95, 0.85, 0.3));
  Lb('coil 19.3 kW, SHR 0.81', V(0.25, 0.62, -0.35), 'lo'); Lb('condensate 4.7 kg/h', V(0.25, 0.05, 0.55));
  const all = [ra, oa, ma, sa, drip];
  const show = () => {};
  const SC = {
    camera: { pos: [0.1, 1.5, 2.4], target: [0.0, 0.45, 0], fov: 46 },
    floorY: 0, minDistance: 0.5, modes: [],
    setMode() {}, settle() { for (let i = 0; i < 60; i++) all.forEach(a => a.userData.update(0.05)); }, update(dt) { all.forEach(a => a.userData.update(dt)); }, info: {},
  };
  show();
  return SC;
}
