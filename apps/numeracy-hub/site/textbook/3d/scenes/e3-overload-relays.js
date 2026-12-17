// Two thermal overload relays side by side, Level 1 E3, from the BC electrical apprenticeship motor control module.
// Left, a melting alloy (solder pot) relay: heater coil, solder pot, spring-loaded ratchet wheel, pawl and n.c. contact.
// Right, a bimetallic strip relay: heater, bimetal strip, linkage and n.c. contact. Modes show normal running and an
// overload, when the heaters glow, the solder releases the ratchet, the strip bends and both contacts open.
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
  add(P.box(2.4, 0.04, 1.4, std(0x55585e, { roughness: 0.9 }), 0.006), 0, 0.02, 0);
  const heater = (x) => { const pts = []; for (let i = 0; i <= 80; i++) { const a = i / 80 * Math.PI * 10; pts.push(V(x + 0.05 * Math.cos(a), 0.15 + i / 80 * 0.4, 0.05 * Math.sin(a))); }
    const t = P.tube(pts, 0.008, std(0x6c7075, { metalness: 0.6, emissive: 0x000000 })); scene.add(t); return t; };
  const base = (x) => add(P.box(0.9, 0.05, 0.5, std(0x2a2c30), 0.01), x, 0.065, 0);
  base(-0.55); base(0.55);
  Lb('melting alloy (solder pot)', V(-0.55, 0.95, 0)); Lb('bimetallic strip', V(0.55, 0.95, 0));
  const h1 = heater(-0.85), h2 = heater(0.25);
  Lb('heater, motor current', V(-0.85, 0.62, 0.1), 'lo'); Lb('heater, motor current', V(0.25, 0.62, 0.1), 'lo');
  const pot = add(P.cyl(0.035, 0.36, std(0xffbc00, { metalness: 0.5, roughness: 0.3 }), 24), -0.85, 0.35, 0);
  Lb('solder pot', V(-0.72, 0.3, 0.12), 'lo');
  const wheel = new THREE.Group(); add(wheel, -0.55, 0.55, 0.05);
  wheel.add(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.025, 24), std(0xb8bdc2, { metalness: 0.7 })));
  for (let i = 0; i < 12; i++) { const tth = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.025, 0.025), std(0xb8bdc2, { metalness: 0.7 })); const a = i / 12 * Math.PI * 2; tth.position.set(Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1); tth.rotation.y = -a; wheel.add(tth); }
  wheel.rotation.x = Math.PI / 2;
  add(P.cyl(0.008, 0.36, std(0x8a9096, { metalness: 0.6 }), 12), -0.7, 0.55, 0.05).rotation.z = Math.PI / 2;
  Lb('ratchet wheel', V(-0.55, 0.72, 0.1), 'lo');
  const pawl = add(P.box(0.14, 0.02, 0.02, std(0xd2181f), 0.004), -0.4, 0.66, 0.05);
  Lb('spring-loaded pawl', V(-0.32, 0.78, 0.05), 'lo');
  const contact = (x) => { add(P.box(0.04, 0.04, 0.04, std(0xb87333, { metalness: 0.8 }), 0.004), x - 0.06, 0.4, 0.15); add(P.box(0.04, 0.04, 0.04, std(0xb87333, { metalness: 0.8 }), 0.004), x + 0.06, 0.4, 0.15);
    const g = new THREE.Group(); add(g, x - 0.06, 0.43, 0.15); const bar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.015, 0.03), std(0xb87333, { metalness: 0.8 })); bar.position.x = 0.06; g.add(bar); return g; };
  const c1 = contact(-0.3), c2 = contact(0.85);
  Lb('n.c. contact', V(-0.3, 0.3, 0.2), 'lo'); Lb('n.c. contact', V(0.85, 0.3, 0.2), 'lo');
  const strip = new THREE.Group(); add(strip, 0.5, 0.12, 0);
  const segs = [];
  for (let i = 0; i < 10; i++) { const s = new THREE.Group(); const a = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.055, 0.05), std(0xffbc00, { metalness: 0.6 })); a.position.set(-0.011, 0.0275, 0); const b = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.055, 0.05), std(0x6c7075, { metalness: 0.6 })); b.position.set(0.011, 0.0275, 0); s.add(a, b);
    (i === 0 ? strip : segs[i - 1]).add(s); if (i > 0) s.position.y = 0.055; segs.push(s); }
  Lb('bimetal strip', V(0.38, 0.4, 0.1), 'lo');
  const link = add(P.box(0.3, 0.015, 0.015, std(0x8a9096, { metalness: 0.6 }), 0.003), 0.68, 0.66, 0);
  Lb('linkage', V(0.68, 0.74, 0), 'lo');
  const lM = Lb('', V(0, 1.15, 0), 'lo');
  let mode = 'run', k = 0, spin = 0;
  const pose = () => {
    h1.material.emissive.setHex(0xff3a00); h1.material.emissiveIntensity = k * 1.6; h2.material.emissive.setHex(0xff3a00); h2.material.emissiveIntensity = k * 1.6;
    pot.material.color.setHex(k > 0.5 ? 0xffd766 : 0xffbc00);
    segs.forEach(s => { s.rotation.z = -0.07 * k; });
    pawl.rotation.z = 0.5 * k; c1.rotation.z = 0.6 * k; c2.rotation.z = 0.6 * k; link.position.x = 0.68 + 0.05 * k;
  };
  const show = () => { pose(); lM.setText(mode === 'run' ? 'normal running: the heaters carry the motor current and both n.c. contacts stay closed, so the starter coil stays in' : 'overload: the heaters glow, the solder melts and frees the ratchet, the bimetal bends, and both n.c. contacts open to drop the coil out'); };
  const SC = {
    camera: { pos: [0.0, 1.1, 2.0], target: [0.0, 0.45, 0.0], fov: 46 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'run', label: 'Normal running' }, { id: 'overload', label: 'Overload' }],
    setMode(id) { mode = id; show(); },
    settle() { k = mode === 'overload' ? 1 : 0; pose(); },
    update(dt) { const tgt = mode === 'overload' ? 1 : 0; k += (tgt - k) * Math.min(1, dt * 1.5); if (mode === 'overload' && k > 0.6) { spin += dt * 6; wheel.rotation.y = spin; } pose(); }, info: {},
  };
  show();
  return SC;
}
