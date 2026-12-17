// An electric duct heater in a cut-away duct, Level 4 E2. Elements in two stages, an airflow switch, an automatic reset
// limit and a manual reset limit, with the control box on the side. Modes show normal heating with air moving, and a
// low airflow fault where the airflow switch opens and the stages drop out.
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
  const duct = add(P.box(1.6, 0.5, 0.6, std(0xb8bdc2, { metalness: 0.5, transparent: true, opacity: 0.35, depthWrite: false }), 0.01), 0, 0.3, 0);
  Lb('duct (cut away)', V(-0.7, 0.62, 0), 'lo');
  const els = [];
  for (let s = 0; s < 2; s++) for (let i = 0; i < 4; i++) { const e = add(P.cyl(0.008, 0.5, std(0x6c7075, { emissive: 0x000000 }), 10), -0.05 + s * 0.1, 0.15 + i * 0.1, 0); e.rotation.x = Math.PI / 2; els.push([s, e]); }
  Lb('element stage 1 and 2', V(0.0, 0.62, 0.1));
  const cb = add(P.box(0.4, 0.4, 0.12, std(0x8a9096, { metalness: 0.4 }), 0.01), 1.05, 0.3, 0.2);
  const cs = screen(0.34, 0.3); add(cs, 1.05, 0.3, 0.262);
  Lb('control box', V(1.05, 0.56, 0.25), 'lo');
  const air = P.airStream({ from: V(-0.8, 0.3, 0), to: V(0.8, 0.3, 0), spread: [0.2, 0.25], n: 70, color: 0x99c8ee, size: 0.012, speed: 0.8 }); scene.add(air);
  const sw = add(P.box(0.06, 0.06, 0.04, std(0x16338c), 0.006), -0.45, 0.58, 0.0); Lb('airflow switch', V(-0.45, 0.7, 0), 'lo');
  add(P.cyl(0.02, 0.03, std(0xffbc00), 12), 0.2, 0.55, 0.1); Lb('auto reset limit', V(0.32, 0.7, 0.1), 'lo');
  add(P.cyl(0.02, 0.03, std(0xd2181f), 12), 0.2, 0.55, -0.1); Lb('manual reset limit', V(0.45, 0.58, -0.25), 'lo');
  const lM = Lb('', V(0, 1.0, 0), 'lo');
  let mode = 'heat';
  const show = () => { const h = mode === 'heat'; air.visible = h;
    els.forEach(([s, e]) => { e.material.emissive.setHex(h ? 0xff4a10 : 0x000000); e.material.emissiveIntensity = h ? (s === 0 ? 1.6 : 1.0) : 0; });
    cs.draw((g, W, H) => { g.fillStyle = '#0b1a10'; g.fillRect(0, 0, W, H); const rows = h ? [['W1 call', 1], ['airflow proven', 1], ['C1 stage 1', 1], ['C2 stage 2', 1]] : [['W1 call', 1], ['airflow OPEN', 0], ['C1 stage 1', 0], ['C2 stage 2', 0]];
      rows.forEach(([t, ok], i) => { g.fillStyle = ok ? '#7dff9a' : '#ff6b6b'; fitText(g, W, (ok ? 'ON  ' : 'OFF ') + t, 0.15, H, true, H * (0.22 + i * 0.22), W * 0.08, 'left'); }); });
    lM.setText(h ? 'heating: W1 calls, air is moving, the airflow switch closes, the stages come on through both limits' : 'low airflow: the airflow switch opens and both stages drop out. Find the airflow fault before resetting any limit');
  };
  const SC = { camera: { pos: [0.5, 1.1, 2.0], target: [0.2, 0.3, 0.05], fov: 46 }, floorY: 0, minDistance: 0.5,
    modes: [{ id: 'heat', label: 'Heating' }, { id: 'lowflow', label: 'Low airflow' }],
    setMode(id) { mode = id; show(); }, settle() { for (let i = 0; i < 40; i++) air.userData.update(0.05); }, update(dt) { air.userData.update(dt); }, info: {} };
  show();
  return SC;
}
