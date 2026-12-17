// An induced draft cooling tower, Level 4 L2, worked example 3. Fan on top, fill, basin, make-up float, blowdown valve and
// conductivity controller, with the condenser water loop. Modes show normal operation and a blowdown fault where the cycles
// of concentration climb and scale builds on the fill.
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
  const shellM = std(0xb8bdc2, { metalness: 0.3, transparent: true, opacity: 0.4, depthWrite: false });
  add(P.box(0.9, 0.9, 0.7, shellM, 0.01), 0, 0.62, 0); Lb('cooling tower (cut away)', V(-0.2, 1.22, 0.35), 'lo');
  const fill = add(P.box(0.8, 0.35, 0.6, std(0xeef2f5, { roughness: 0.9 }), 0.004), 0, 0.62, 0); Lb('fill', V(0.5, 0.7, 0.35), 'lo');
  const scale = add(P.box(0.81, 0.36, 0.61, std(0xd9cfb8, { roughness: 1, transparent: true, opacity: 0.7 }), 0.004), 0, 0.62, 0);
  add(P.box(0.9, 0.14, 0.7, std(0x16338c, { transparent: true, opacity: 0.7 }), 0.004), 0, 0.12, 0); Lb('basin', V(-0.55, 0.12, 0.4), 'lo');
  const fan = add(P.box(0.6, 0.02, 0.08, std(0x2a2c30), 0.004), 0, 1.1, 0); Lb('fan', V(0.0, 1.32, 0.0), 'lo');
  const evap = P.airStream({ from: V(0, 1.1, 0), to: V(0, 1.6, 0), spread: [0.2, 0.15], n: 50, color: 0xffffff, size: 0.014, speed: 0.5 }); scene.add(evap);
  const rain = P.airStream({ from: V(0, 0.95, 0), to: V(0, 0.2, 0), spread: [0.35, 0.25], n: 60, color: 0x99c8ee, size: 0.01, speed: 0.8 }); scene.add(rain);
  add(P.box(0.1, 0.12, 0.08, std(0xffbc00), 0.006), 0.62, 0.15, 0.2); Lb('blowdown valve', V(0.8, 0.3, 0.3), 'lo');
  const cc = screen(0.14, 0.08); add(cc, 0.62, 0.15, 0.242);
  add(P.box(0.06, 0.06, 0.06, std(0x16338c), 0.006), -0.62, 0.15, 0.2); Lb('make-up float valve', V(-0.8, 0.3, 0.3), 'lo');
  const sc = screen(0.45, 0.2); add(sc, -1.05, 0.95, -0.3); const lM = Lb('', V(0, 1.5, -0.3), 'lo');
  let mode = 'normal';
  const show = () => { const n = mode === 'normal'; scale.visible = !n;
    cc.draw((g, W, H) => { g.fillStyle = '#0b1a10'; g.fillRect(0, 0, W, H); g.fillStyle = n ? '#7dff9a' : '#ff6b6b'; fitText(g, W, n ? '4.0 cyc' : '7.5 cyc', 0.6, H, true, H * 0.72, W / 2, 'center'); });
    panel(sc, n ? 'E 5, B 1.67, M 6.67 gpm' : 'blowdown valve stuck shut', n ? '500 gpm, 10 F range, 4 cycles' : 'cycles climb, scale forms on fill', !n);
    lM.setText(n ? 'normal (example): 1% evaporates per 10 F of range, blowdown = 5 / (4 - 1), make-up replaces both' : 'blowdown fault (example): dissolved solids concentrate, scale builds on the fill and condenser. Repair the valve and controller, review the treatment'); };
  const SC = { camera: { pos: [0.4, 1.3, 2.2], target: [0.0, 0.65, 0.0], fov: 48 }, floorY: 0, minDistance: 0.5,
    modes: [{ id: 'normal', label: 'Normal' }, { id: 'fault', label: 'Blowdown fault' }],
    setMode(id) { mode = id; show(); }, settle() { for (let i = 0; i < 40; i++) { evap.userData.update(0.05); rain.userData.update(0.05); } },
    update(dt) { fan.rotation.y += dt * 8; evap.userData.update(dt); rain.userData.update(dt); }, info: {} };
  show();
  return SC;
}
