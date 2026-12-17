// A belt-driven fan drive and a balancing valve, Level 3 K1, worked examples 6 and 7. The motor sheave drives the fan
// sheave at 773 rpm. A tension tester deflects the belt 3/8 in at mid span and a straightedge checks the sheave faces.
// Mode set shows a correct drive, mode misaligned shows an offset motor sheave.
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
  const mot = add(P.cyl(0.11, 0.26, std(0x16338c, { metalness: 0.3 }), 24), -0.6, 0.2, -0.05); mot.rotation.x = Math.PI / 2;
  const ms = add(P.cyl(0.05, 0.04, std(0x8a9096, { metalness: 0.7 }), 24), -0.6, 0.2, 0.12); ms.rotation.x = Math.PI / 2;
  const fs = add(P.cyl(0.1125, 0.04, std(0x8a9096, { metalness: 0.7 }), 32), 0.35, 0.45, 0.12); fs.rotation.x = Math.PI / 2;
  const fan = add(P.cyl(0.25, 0.3, std(0xdde1e5, { metalness: 0.4, transparent: true, opacity: 0.5, depthWrite: false }), 32), 0.35, 0.45, -0.12); fan.rotation.x = Math.PI / 2;
  const spokes = []; for (let i = 0; i < 6; i++) { const s = add(P.box(0.02, 0.2, 0.02, std(0x2a2c30), 0.002), 0.35, 0.45, 0.12); s.rotation.z = (i * Math.PI) / 3; spokes.push(s); }
  Lb('motor 1740 rpm, 4.0 in sheave', V(-0.6, 0.45, -0.05)); Lb('fan 9.0 in sheave, 773 rpm', V(0.35, 0.82, 0.1));
  const belt = new THREE.Group(); scene.add(belt);
  const mkBelt = (dz, defl) => { while (belt.children.length) belt.remove(belt.children[0]); const m = std(0x1a1a1a, { roughness: 0.8 });
    const a = V(-0.6, 0.25, 0.12 + dz), b = V(0.35, 0.5625, 0.12), mid = a.clone().lerp(b, 0.5); mid.y -= defl;
    belt.add(P.tube([a, mid, b], 0.008, m)); belt.add(P.tube([V(-0.6, 0.15, 0.12 + dz), V(0.35, 0.3375, 0.12)], 0.008, m)); return mid; };
  const tester = add(P.cyl(0.012, 0.18, std(0xffbc00, { metalness: 0.4 }), 12), 0, 0.5, 0.12);
  const edge = add(P.box(1.2, 0.01, 0.01, std(0xffbc00), 0.002), -0.12, 0.12, 0.15);
  const vb = add(P.box(0.12, 0.08, 0.08, std(0xb87333, { metalness: 0.7 }), 0.01), 0.9, 0.1, 0.3);
  pipe([V(0.6, 0.1, 0.3), V(1.2, 0.1, 0.3)], 0x16338c, 0.025);
  const bv = screen(0.16, 0.08); add(bv, 0.9, 0.24, 0.3);
  bv.draw((g, W, H) => { g.fillStyle = '#0b1a10'; g.fillRect(0, 0, W, H); g.fillStyle = '#7dff9a'; fitText(g, W, '12 kPa, Kv 4.0', 0.4, H, true, H * 0.45, W / 2, 'center'); fitText(g, W, '0.385 L/s', 0.35, H, true, H * 0.88, W / 2, 'center'); });
  Lb('balancing valve, 12 kPa across the ports', V(0.9, 0.36, 0.45), 'lo');
  const lM = Lb('', V(-0.1, 1.05, 0), 'lo');
  let mode = 'set', t = 0;
  const show = () => {
    const mis = mode === 'misaligned'; const dz = mis ? 0.12 : 0;
    ms.position.z = 0.12 + dz; const mid = mkBelt(dz, 0.025); tester.position.set(mid.x, mid.y + 0.1, mid.z);
    edge.rotation.y = mis ? 0.12 : 0; edge.material.color.setHex(mis ? 0xd2181f : 0xffbc00);
    lM.setText(mis ? 'misaligned: motor sheave offset, straightedge does not touch both faces, belt and sheaves wear' : 'set: straightedge touches both sheave faces, belt deflects 3/8 in over a 24 in span at the table force');
  };
  const SC = {
    camera: { pos: [0.2, 1.0, 1.9], target: [0.0, 0.35, 0.1], fov: 48 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'set', label: 'Set correctly' }, { id: 'misaligned', label: 'Misaligned' }],
    setMode(id) { mode = id; show(); },
    settle() {}, update(dt) { t += dt; spokes.forEach((s, i) => (s.rotation.z = (i * Math.PI) / 3 - t * 2)); }, info: {},
  };
  show();
  return SC;
}
