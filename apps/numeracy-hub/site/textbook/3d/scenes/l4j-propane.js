// A 500 gallon propane tank, Level 4 J10, worked example 3. Cut away to show the liquid level and the wetted surface, with the
// first stage regulator and the vapour line. Modes show a full tank in mild weather and a tank near refill on a cold day with
// frost on the shell and too little vapour for the load.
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
  const shell = add(P.cyl(0.25, 1.5, std(0xe8eaed, { metalness: 0.3, transparent: true, opacity: 0.4, depthWrite: false }), 36), 0, 0.33, 0); shell.rotation.z = Math.PI / 2;
  Lb('500 gal tank (cut away)', V(0, 0.68, 0.2));
  const liq = add(P.box(1.4, 0.36, 0.38, std(0x99c8ee, { transparent: true, opacity: 0.75 }), 0.004), 0, 0.28, 0);
  const frost = add(P.cyl(0.255, 1.48, std(0xffffff, { roughness: 1, transparent: true, opacity: 0.55, depthWrite: false }), 36, 1, false, 0, Math.PI), 0, 0.33, 0); frost.rotation.z = Math.PI / 2; frost.rotation.y = Math.PI;
  add(P.box(0.2, 0.04, 0.2, std(0x2a2c30), 0.004), 0, 0.6, 0);
  add(P.cyl(0.04, 0.08, std(0xffbc00, { metalness: 0.4 }), 16), 0.15, 0.64, 0.05); Lb('first stage regulator', V(0.4, 0.8, 0.05), 'lo');
  wire([V(0.15, 0.68, 0.05), V(0.6, 0.7, 0.05), V(1.1, 0.4, 0.05)], 0xffbc00, 0.008);
  add(P.box(0.25, 0.4, 0.25, std(0xe8eaed), 0.02), 1.2, 0.22, 0.05); Lb('load 170 MBH', V(1.2, 0.5, 0.05), 'lo');
  const vap = P.airStream({ from: V(0, 0.42, 0), to: V(0.1, 0.56, 0), spread: [0.5, 0.05], n: 50, color: 0xeef6ff, size: 0.012, speed: 0.4 }); scene.add(vap);
  const sc = screen(0.5, 0.2); add(sc, -0.5, 1.0, -0.3);
  const lM = Lb('', V(0, 1.15, -0.3), 'lo');
  let mode = 'full';
  const show = () => { const f = mode === 'full'; liq.scale.y = f ? 1 : 0.25; liq.position.y = f ? 0.27 : 0.135; frost.visible = !f; vap.userData.speed = f ? 0.6 : 0.12;
    sc.draw((g, W, H) => { g.fillStyle = f ? '#0b1a10' : '#3a0b0b'; g.fillRect(0, 0, W, H); g.fillStyle = f ? '#7dff9a' : '#ff6b6b';
      fitText(g, W, f ? '80% full, mild day' : '20% full, -10 F', 0.36, H, true, H * 0.42, W / 2, 'center'); fitText(g, W, f ? 'plenty of wetted surface' : 'about 132 MBH, under the 170 MBH load', 0.24, H, false, H * 0.8, W / 2, 'center'); });
    lM.setText(f ? 'full (80%): liquid wets most of the shell, heat from the air boils off plenty of vapour' : 'near refill on a cold day: little wetted surface, frost insulates the shell, vaporization falls behind the load'); };
  const SC = { camera: { pos: [0.3, 1.2, 2.2], target: [0.2, 0.4, 0.0], fov: 46 }, floorY: 0, minDistance: 0.5,
    modes: [{ id: 'full', label: 'Full, mild day' }, { id: 'low', label: 'Near refill, cold day' }],
    setMode(id) { mode = id; show(); }, settle() { for (let i = 0; i < 40; i++) vap.userData.update(0.05); }, update(dt) { vap.userData.update(dt); }, info: {} };
  show();
  return SC;
}
