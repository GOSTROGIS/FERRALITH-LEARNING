// A double acting barometric damper on a bull head tee, Level 4 J8. Appliance, vent connector, chimney, draft gauge at the
// appliance outlet and a spill switch beside the damper. Modes show normal draft with the gate swung in to admit room air,
// and a downdraft where the gate swings out, flue gas spills and the spill switch opens.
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
  add(P.box(0.5, 0.6, 0.45, std(0x286864, { metalness: 0.3 }), 0.02), -0.8, 0.32, 0); Lb('appliance', V(-0.8, 0.7, 0.25), 'lo');
  const pm = std(0xb8bdc2, { metalness: 0.6 });
  add(P.cyl(0.06, 0.25, pm, 20), -0.8, 0.75, 0);
  const h = add(P.cyl(0.06, 1.1, pm, 20), -0.25, 0.88, 0); h.rotation.z = Math.PI / 2;
  add(P.cyl(0.09, 1.6, std(0x8a5a3c, { roughness: 0.9 }), 20), 0.35, 0.82, 0); Lb('chimney', V(0.35, 1.68, 0), 'lo');
  const tee = add(P.cyl(0.065, 0.16, pm, 20), 0.05, 0.88, 0.09); tee.rotation.x = Math.PI / 2;
  add(P.cyl(0.075, 0.02, std(0x2a2c30), 24), 0.05, 0.88, 0.17).rotation.x = Math.PI / 2;
  const gate = new THREE.Group(); gate.position.set(0.05, 0.94, 0.18); scene.add(gate);
  const gp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.008, 24), std(0xffbc00, { metalness: 0.4 })); gp.rotation.x = Math.PI / 2; gp.position.set(0, -0.06, 0); gate.add(gp);
  Lb('double acting damper on bull head tee', V(0.05, 1.12, 0.25));
  add(P.box(0.06, 0.04, 0.04, std(0xd2181f), 0.004), 0.17, 0.88, 0.1); const lS = Lb('', V(0.3, 1.0, 0.2), 'lo');
  const gauge = add(P.box(0.12, 0.16, 0.04, std(0x16338c), 0.01), -0.55, 1.05, 0.15); const gs = screen(0.1, 0.06); add(gs, -0.55, 1.07, 0.172);
  Lb('draft gauge at outlet', V(-0.55, 1.2, 0.15), 'lo');
  const roomAir = P.airStream({ from: V(0.05, 0.88, 0.45), to: V(0.05, 0.88, 0.12), spread: [0.03, 0.03], n: 25, color: 0x99c8ee, size: 0.011, speed: 0.5 }); scene.add(roomAir);
  const spill = P.airStream({ from: V(0.05, 0.88, 0.12), to: V(0.1, 1.05, 0.55), spread: [0.04, 0.04], n: 35, color: 0x9a7bd8, size: 0.013, speed: 0.4 }); scene.add(spill);
  const up = P.airStream({ from: V(0.35, 0.9, 0), to: V(0.35, 1.7, 0), spread: [0.03, 0.03], n: 30, color: 0xffc9a8, size: 0.011, speed: 0.6 }); scene.add(up);
  const lM = Lb('', V(-0.2, 1.5, -0.2), 'lo');
  let mode = 'draft';
  const show = () => { const d = mode === 'draft'; gate.rotation.x = d ? -0.5 : 0.6; roomAir.visible = d; spill.visible = !d; up.visible = d;
    gs.draw((g, W, H) => { g.fillStyle = '#0b1a10'; g.fillRect(0, 0, W, H); g.fillStyle = d ? '#7dff9a' : '#ff6b6b'; fitText(g, W, d ? '-0.02' : '+0.01', 0.6, H, true, H * 0.72, W / 2, 'center'); });
    lS.setText(d ? 'spill switch closed' : 'spill switch OPEN');
    lM.setText(d ? 'normal draft: the gate swings in and admits room air to hold the draft. Example reading 0.02 in. w.c. at the outlet (rule of thumb 0.01 to 0.03)' : 'downdraft: the double acting gate swings out, flue gas spills, the spill switch opens and shuts the burner off. Find the cause before restarting'); };
  const SC = { camera: { pos: [0.4, 1.3, 2.0], target: [-0.1, 0.85, 0.0], fov: 46 }, floorY: 0, minDistance: 0.5,
    modes: [{ id: 'draft', label: 'Normal draft' }, { id: 'down', label: 'Downdraft' }],
    setMode(id) { mode = id; show(); }, settle() { for (let i = 0; i < 40; i++) { roomAir.userData.update(0.05); spill.userData.update(0.05); up.userData.update(0.05); } },
    update(dt) { roomAir.userData.update(dt); spill.userData.update(dt); up.userData.update(dt); }, info: {} };
  show();
  return SC;
}
