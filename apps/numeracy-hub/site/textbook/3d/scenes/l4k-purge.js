// Purging a large gas line, Level 4 K3. A 4 inch line with nitrogen cylinders and a regulator at one end and a supervised
// purge burner outdoors at the other, with a combustible gas indicator. Modes show the inert gas purge and the fuel gas
// arriving at the purge burner.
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
  const line = add(P.cyl(0.05, 2.0, std(0xd8b400, { metalness: 0.4 }), 24), 0, 0.3, 0); line.rotation.z = Math.PI / 2; Lb('4 in line over 15 ft: inert purge required', V(0, 0.45, 0.1));
  const cyl = [0, 1, 2].map(i => add(P.cyl(0.07, 0.6, std(0x286864, { metalness: 0.3 }), 20), -1.25, 0.32, -0.3 + i * 0.16));
  Lb('nitrogen cylinders and regulator', V(-1.2, 0.75, 0), 'lo');
  add(P.cyl(0.03, 0.35, std(0x6c7075, { metalness: 0.5 }), 12), 1.05, 0.48, 0); Lb('purge burner outdoors', V(1.05, 0.95, 0), 'lo');
  const flame = add(P.cyl(0.04, 0.18, std(0xff8a20, { emissive: 0xff6a00, emissiveIntensity: 1.4, transparent: true, opacity: 0.85 }), 12), 1.05, 0.75, 0);
  const cgi = add(P.box(0.12, 0.18, 0.06, std(0xffbc00), 0.01), 0.8, 0.12, 0.3); const cs = screen(0.1, 0.06); add(cs, 0.8, 0.14, 0.332); Lb('combustible gas indicator', V(0.8, 0.3, 0.4), 'lo');
  const n2 = P.airStream({ from: V(-0.95, 0.3, 0), to: V(0.95, 0.3, 0), spread: [0.02, 0.02], n: 40, color: 0x99c8ee, size: 0.012, speed: 0.6 }); scene.add(n2);
  const gas = P.airStream({ from: V(-0.95, 0.3, 0), to: V(0.95, 0.3, 0), spread: [0.02, 0.02], n: 40, color: 0xffbc00, size: 0.012, speed: 0.6 }); scene.add(gas);
  const sc = screen(0.42, 0.18); add(sc, -0.4, 0.85, -0.4); const lM = Lb('', V(0, 1.2, -0.3), 'lo');
  let mode = 'inert';
  const show = () => { const i = mode === 'inert'; n2.visible = i; gas.visible = !i; flame.visible = !i; cyl.forEach(c => c.visible = true);
    cs.draw((g, W, H) => { g.fillStyle = '#0b1a10'; g.fillRect(0, 0, W, H); g.fillStyle = i ? '#7dff9a' : '#ffbc00'; fitText(g, W, i ? '0 %' : 'GAS', 0.6, H, true, H * 0.72, W / 2, 'center'); });
    panel(sc, i ? 'step 1: nitrogen pushes the air out' : 'step 2: fuel gas behind the nitrogen', i ? 'no fuel gas meets air in the pipe' : 'lit at the supervised purge burner', false);
    lM.setText(i ? 'inert purge: nitrogen separates the air from the incoming gas. B149.1-20 Table 6.4 lengths: 4 in to under 6 in, over 15 ft' : 'gas in: the gas indicator shows fuel gas at the outlet, the purge burner lights and is supervised, flow controlled with gauges and a regulator'); };
  const SC = { camera: { pos: [0.0, 1.2, 2.3], target: [0.0, 0.35, 0.0], fov: 48 }, floorY: 0, minDistance: 0.5,
    modes: [{ id: 'inert', label: 'Inert gas purge' }, { id: 'gas', label: 'Gas to purge burner' }],
    setMode(id) { mode = id; show(); }, settle() { for (let k = 0; k < 40; k++) { n2.userData.update(0.05); gas.userData.update(0.05); } }, update(dt) { n2.userData.update(dt); gas.userData.update(dt); }, info: {} };
  show();
  return SC;
}
