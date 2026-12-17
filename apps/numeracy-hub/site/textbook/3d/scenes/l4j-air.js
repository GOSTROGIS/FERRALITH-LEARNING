// An appliance enclosure, Level 4 J6, worked example 2. A boiler and water heater with two outdoor air openings through metal
// louvres, one high and one low. Modes show the passive openings and a mechanical air supply fan proven by an air switch
// before the burner can fire.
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
  const wallM = std(0xe8eaed, { transparent: true, opacity: 0.35, depthWrite: false });
  add(P.box(0.04, 1.2, 1.2, wallM, 0.004), -0.9, 0.62, 0); add(P.box(1.8, 1.2, 0.04, wallM, 0.004), 0, 0.62, -0.6);
  add(P.box(0.4, 0.7, 0.4, std(0xd2181f, { metalness: 0.3 }), 0.02), 0.0, 0.37, -0.2); Lb('boiler 150 MBH', V(0.0, 0.85, -0.2), 'lo');
  add(P.cyl(0.18, 0.6, std(0xb8bdc2, { metalness: 0.4 }), 28), 0.6, 0.32, -0.2); Lb('water heater 50 MBH', V(0.6, 0.75, -0.2), 'lo');
  const lvT = add(P.box(0.02, 0.18, 0.36, std(0x8a9096, { metalness: 0.6 }), 0.003), -0.89, 1.1, 0.1), lvB = add(P.box(0.02, 0.18, 0.36, std(0x8a9096, { metalness: 0.6 }), 0.003), -0.89, 0.15, 0.1);
  Lb('top louvre 66.7 in2 gross', V(-0.6, 1.28, 0.2), 'lo'); Lb('bottom louvre 66.7 in2 gross', V(-0.55, 0.32, 0.4), 'lo');
  const fanB = add(P.cyl(0.12, 0.08, std(0x16338c, { metalness: 0.4 }), 24), -0.82, 0.15, 0.1); fanB.rotation.z = Math.PI / 2;
  const blade = add(P.box(0.02, 0.2, 0.03, std(0xffffff), 0.003), -0.77, 0.15, 0.1);
  const sw = add(P.box(0.06, 0.06, 0.04, std(0xffbc00), 0.005), -0.75, 0.32, 0.1);
  const lowIn = P.airStream({ from: V(-1.3, 0.15, 0.1), to: V(-0.1, 0.12, -0.05), spread: [0.08, 0.04], n: 50, color: 0x99c8ee, size: 0.012, speed: 0.5 }); scene.add(lowIn);
  const highOut = P.airStream({ from: V(0.2, 1.0, -0.1), to: V(-1.3, 1.1, 0.1), spread: [0.08, 0.04], n: 35, color: 0xffc9a8, size: 0.012, speed: 0.4 }); scene.add(highOut);
  const sc = screen(0.42, 0.18); add(sc, 0.5, 1.05, -0.57);
  const lM = Lb('', V(0.2, 1.45, -0.3), 'lo');
  let mode = 'passive';
  const show = () => { const m = mode === 'mech'; fanB.visible = m; blade.visible = m; sw.visible = m; lvT.visible = !m; highOut.visible = !m;
    lowIn.userData.speed = m ? 0.9 : 0.5;
    sc.draw((g, W, H) => { g.fillStyle = '#0b1a10'; g.fillRect(0, 0, W, H); g.fillStyle = '#7dff9a';
      fitText(g, W, m ? 'fan proven: burner permitted' : '200 000 / 4000 = 50 in2 free', 0.34, H, true, H * 0.42, W / 2, 'center'); fitText(g, W, m ? 'interlocked: no air, no fire' : 'each opening, / 0.75 metal', 0.26, H, false, H * 0.8, W / 2, 'center'); });
    lM.setText(m ? 'mechanical supply: the fan brings in outdoor air and its air switch is interlocked so the burner cannot fire unless the air is proven' : 'passive supply: two permanent openings to the outdoors, sized on net free area (US code method shown, B149.1 in Canada)'); };
  const SC = { camera: { pos: [0.6, 1.35, 2.2], target: [-0.2, 0.55, -0.1], fov: 48 }, floorY: 0, minDistance: 0.5,
    modes: [{ id: 'passive', label: 'Passive openings' }, { id: 'mech', label: 'Mechanical supply' }],
    setMode(id) { mode = id; show(); }, settle() { for (let i = 0; i < 40; i++) { lowIn.userData.update(0.05); highOut.userData.update(0.05); } },
    update(dt) { if (mode === 'mech') blade.rotation.x += dt * 14; lowIn.userData.update(dt); highOut.userData.update(dt); }, info: {} };
  show();
  return SC;
}
