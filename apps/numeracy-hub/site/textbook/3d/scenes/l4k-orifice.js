// A four burner manifold, Level 4 K3, worked example 1. Orifices on the manifold, burner flames, a manometer on the outlet
// tap and the meter test dial. Modes show correct orifices with soft blue flames, and an overfired burner with lifting,
// yellow tipped flames and a fast test dial.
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
  const panel = (sc, t1, t2, bad) => sc.draw((g, W, H) => { g.fillStyle = bad ? '#3a0b0b' : '#0b1a10'; g.fillRect(0, 0, W, H); g.fillStyle = bad ? '#ff6b6b' : '#7dff9a'; fitText(g, W, t1, 0.36, H, true, H * 0.42, W / 2, 'center'); fitText(g, W, t2, 0.25, H, false, H * 0.8, W / 2, 'center'); });
  add(P.box(1.0, 0.04, 0.04, std(0xb8bdc2, { metalness: 0.7 }), 0.004), 0, 0.3, 0.2); Lb('manifold 3.5 in. w.c.', V(-0.5, 0.42, 0.25), 'lo');
  const flames = [];
  for (let i = 0; i < 4; i++) { const x = -0.36 + i * 0.24;
    add(P.cyl(0.012, 0.04, std(0xb87333, { metalness: 0.8 }), 12), x, 0.3, 0.15).rotation.x = Math.PI / 2;
    const tube = add(P.cyl(0.035, 0.5, std(0x6c7075, { metalness: 0.5 }), 16), x, 0.3, -0.15); tube.rotation.x = Math.PI / 2;
    const fl = add(P.cyl(0.03, 0.12, std(0x3a7bff, { emissive: 0x3a7bff, emissiveIntensity: 1.2, transparent: true, opacity: 0.8 }), 12), x, 0.38, -0.35); flames.push(fl); }
  Lb('orifices (0.084 in)', V(0.4, 0.4, 0.3), 'lo'); Lb('burners', V(0.45, 0.55, -0.35), 'lo');
  const dial = add(P.cyl(0.1, 0.03, std(0xffffff), 32), -0.9, 0.55, -0.2); dial.rotation.x = Math.PI / 2;
  const hand = add(P.box(0.01, 0.09, 0.01, std(0xd2181f), 0.002), -0.9, 0.59, -0.18); Lb('meter test dial', V(-0.9, 0.72, -0.2), 'lo');
  const sc = screen(0.42, 0.18); add(sc, 0.5, 0.9, -0.5); const lM = Lb('', V(0, 1.15, -0.3), 'lo');
  let mode = 'correct', ang = 0;
  const show = () => { const c = mode === 'correct';
    flames.forEach(f => { f.scale.set(1, c ? 1 : 1.7, 1); f.position.y = c ? 0.38 : 0.44; f.material.color.setHex(c ? 0x3a7bff : 0xffa020); f.material.emissive.setHex(c ? 0x3a7bff : 0xffa020); });
    panel(sc, c ? '80 000 Btu/h, 45 s per ft3' : '96 000 Btu/h, 37.5 s per ft3', c ? 'input matches the rating plate' : 'overfired: lifting, yellow tips', !c);
    lM.setText(c ? 'correct: 20 ft3/h per orifice at 3.5 in. w.c., clocked at 45 s per cubic foot = 80 000 Btu/h' : 'overfired (example): orifices too large, the dial turns faster, flames lift and yellow. Fit the right orifices, never compensate by guesswork'); };
  const SC = { camera: { pos: [0.2, 1.1, 1.8], target: [0.0, 0.4, -0.1], fov: 46 }, floorY: 0, minDistance: 0.5,
    modes: [{ id: 'correct', label: 'Correct orifices' }, { id: 'over', label: 'Overfired' }],
    setMode(id) { mode = id; show(); }, settle() {}, update(dt) { ang += dt * (mode === 'correct' ? 2 * Math.PI / 45 : 2 * Math.PI / 37.5) * 6; hand.position.set(-0.9 + 0.045 * Math.sin(ang), 0.55 + 0.045 * Math.cos(ang), -0.18); hand.rotation.z = -ang; }, info: {} };
  show();
  return SC;
}
