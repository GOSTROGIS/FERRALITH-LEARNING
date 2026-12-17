// External static pressure, Level 3 J9, worked example 8. A furnace with its supply plenum and return, a filter,
// and two manometer readings. Modes: a clean filter at 0.50 in. w.c. external static, and a dirty filter that pushes
// the return reading lower and the external static over the rating. Example values.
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
  add(P.box(0.5, 0.8, 0.5, std(0xf4f5f6), 0.02), 0, 0.44, 0); Lb('furnace', V(0, 0.95, 0.3), 'hi');
  add(P.box(0.5, 0.35, 0.5, std(0xb8bdc2, { metalness: 0.5 }), 0.01), 0, 1.02, 0); Lb('supply plenum', V(0.4, 1.15, 0.2));
  add(P.box(0.6, 0.5, 0.5, std(0xb8bdc2, { metalness: 0.5 }), 0.01), -0.6, 0.29, 0); Lb('return', V(-0.8, 0.6, 0.2));
  const filt = add(P.box(0.03, 0.45, 0.45, std(0xfff2c0), 0.002), -0.28, 0.29, 0); Lb('filter', V(-0.28, 0.1, 0.35), 'lo');
  const mS = add(P.box(0.14, 0.2, 0.03, std(0x2a2c30), 0.01), 0.32, 1.02, 0.27), mR = add(P.box(0.14, 0.2, 0.03, std(0x2a2c30), 0.01), -0.6, 0.62, 0.27);
  const dS = screen(0.12, 0.08), dR = screen(0.12, 0.08); add(dS, 0.32, 1.05, 0.286); add(dR, -0.6, 0.65, 0.286);
  const air = P.airStream({ from: V(-0.9, 0.29, 0), to: V(-0.3, 0.29, 0), spread: [0.15, 0.15], n: 40, color: 0x5aa9ff, size: 0.01, speed: 0.5 }); scene.add(air);
  const lM = Lb('', V(0, 1.55, 0), 'lo');
  let mode = 'clean';
  const show = () => {
    const c = mode === 'clean', s = c ? 0.30 : 0.33, r = c ? -0.20 : -0.42;
    const wr = (d, v) => d.draw((g, W, H) => { g.fillStyle = '#0b1a10'; g.fillRect(0, 0, W, H); g.fillStyle = '#7dff9a'; fitText(g, W, (v > 0 ? '+' : '') + v.toFixed(2), 0.55, H, true, H * 0.7, W / 2, 'center'); });
    wr(dS, s); wr(dR, r);
    filt.material.color.setHex(c ? 0xfff2c0 : 0x6b5b3a);
    lM.setText(c ? 'ESP = 0.30 − (−0.20) = 0.50 in. w.c. = 125 Pa, at the rating' : 'dirty filter: 0.33 − (−0.42) = 0.75 in. w.c., over the rating, less air, higher temperature rise');
  };
  const SC = {
    camera: { pos: [0.6, 1.4, 2.0], target: [-0.1, 0.6, 0], fov: 46 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'clean', label: 'Clean filter' }, { id: 'dirty', label: 'Dirty filter' }],
    setMode(id) { mode = id; show(); },
    settle() { for (let i = 0; i < 40; i++) air.userData.update(0.05); }, update(dt) { air.userData.update(dt * (mode === 'clean' ? 1 : 0.6)); }, info: {},
  };
  show();
  return SC;
}
