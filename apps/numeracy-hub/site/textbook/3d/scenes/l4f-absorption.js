// A single effect lithium bromide absorption chiller, Level 4 F2, worked example 3. Upper shell with generator and
// condenser, lower shell with evaporator and absorber, solution pump and heat exchanger, and the purge. Modes show normal
// running and crystallization after the cooling water runs too cold.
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
  const up = add(P.cyl(0.25, 1.6, std(0xb8bdc2, { metalness: 0.5, transparent: true, opacity: 0.45, depthWrite: false }), 32), 0, 0.95, 0); up.rotation.z = Math.PI / 2;
  const lw = add(P.cyl(0.3, 1.6, std(0xb8bdc2, { metalness: 0.5, transparent: true, opacity: 0.45, depthWrite: false }), 32), 0, 0.38, 0); lw.rotation.z = Math.PI / 2;
  const gen = add(P.box(0.6, 0.2, 0.3, std(0xd2181f, { emissive: 0x000000 }), 0.01), -0.4, 0.95, 0); Lb('generator (heat in)', V(-0.4, 1.28, 0), 'lo');
  add(P.box(0.6, 0.2, 0.3, std(0x16338c), 0.01), 0.4, 0.95, 0); Lb('condenser (tower water)', V(0.45, 1.28, 0), 'lo');
  add(P.box(0.6, 0.25, 0.35, std(0x99c8ee), 0.01), 0.4, 0.36, 0); Lb('evaporator (chilled water)', V(0.45, 0.05, 0.4), 'lo');
  const ab = add(P.box(0.6, 0.25, 0.35, std(0xffbc00, { emissive: 0x000000 }), 0.01), -0.4, 0.36, 0); Lb('absorber', V(-0.45, 0.05, 0.4), 'lo');
  add(P.cyl(0.07, 0.12, std(0x2a2c30, { metalness: 0.5 }), 16), -0.9, 0.12, 0.35); Lb('solution pump', V(-1.05, 0.25, 0.4), 'lo');
  const shx = add(P.box(0.3, 0.1, 0.1, std(0x8a9096, { metalness: 0.5 }), 0.01), -0.9, 0.66, 0.35); Lb('solution HX', V(-1.15, 0.66, 0.4), 'lo');
  add(P.box(0.12, 0.2, 0.12, std(0x286864), 0.01), 0.95, 0.6, 0.35); Lb('purge', V(1.05, 0.78, 0.4), 'lo');
  wire([V(-0.9, 0.18, 0.35), V(-0.9, 0.6, 0.35), V(-0.6, 0.9, 0.1)], 0xffbc00, 0.01); wire([V(-0.3, 0.85, 0.1), V(-0.7, 0.7, 0.35), V(-0.45, 0.45, 0.15)], 0xd2181f, 0.01);
  const vap = P.airStream({ from: V(0.4, 0.45, 0), to: V(-0.4, 0.45, 0), spread: [0.08, 0.08], n: 50, color: 0xe8f4ff, size: 0.012, speed: 0.6 }); scene.add(vap);
  const xtal = []; for (let i = 0; i < 18; i++) { const c = add(P.box(0.025, 0.025, 0.025, std(0xffffff, { emissive: 0x666666 }), 0.002), -0.9 + (i % 6) * 0.05 - 0.12, 0.66 + Math.floor(i / 6) * 0.03 - 0.03, 0.42); c.rotation.set(i, i * 2, i * 3); xtal.push(c); }
  const sc = screen(0.5, 0.2); add(sc, 0, 1.35, -0.2);
  const lM = Lb('', V(0, 1.65, -0.2), 'lo');
  let mode = 'run';
  const show = () => { const r = mode === 'run'; vap.visible = r; xtal.forEach(c => c.visible = !r);
    gen.material.emissive.setHex(r ? 0x801000 : 0x200400);
    sc.draw((g, W, H) => { g.fillStyle = r ? '#0b1a10' : '#3a0b0b'; g.fillRect(0, 0, W, H); g.fillStyle = r ? '#7dff9a' : '#ff6b6b';
      fitText(g, W, r ? 'evap 0.84 kPa abs, 4.4 C' : 'CRYSTALLIZATION', 0.36, H, true, H * 0.42, W / 2, 'center'); fitText(g, W, r ? 'under 1% of atmospheric' : 'heat input limited, overflow returns solution', 0.24, H, false, H * 0.8, W / 2, 'center'); });
    lM.setText(r ? 'running: water boils in the vacuum and chills the water, strong lithium bromide absorbs the vapour, the generator boils it back out' : 'crystallization: cooling water too cold, the strong solution crystallizes in the heat exchanger and blocks flow (York: most common cause)'); };
  const SC = { camera: { pos: [0.2, 1.5, 2.9], target: [0.0, 0.75, 0.0], fov: 46 }, floorY: 0, minDistance: 0.5,
    modes: [{ id: 'run', label: 'Running' }, { id: 'crystal', label: 'Crystallization' }],
    setMode(id) { mode = id; show(); }, settle() { for (let i = 0; i < 40; i++) vap.userData.update(0.05); }, update(dt) { vap.userData.update(dt); }, info: {} };
  show();
  return SC;
}
