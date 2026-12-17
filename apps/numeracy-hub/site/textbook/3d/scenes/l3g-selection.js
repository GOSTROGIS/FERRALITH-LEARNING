// Matching a unit to the load, Level 3 G2, worked example 1. Three outdoor units of 5, 6 and 7 tons stand beside
// capacity bars at their nominal kW. The red line is the 19.3 kW design load. Modes pick each unit in turn.
// Example values. Real selection uses the performance table at the design conditions.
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
  const ou = (x, z, s) => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.42 * s, 0.4 * s, 0.42 * s), std(0xd8dadc)); b.position.y = 0.2 * s; g.add(b); const f = P.propFan({ r: 0.15 * s }); f.rotation.x = -Math.PI / 2; f.position.y = 0.41 * s; g.add(f); const gd = P.fanGuard(0.16 * s); gd.rotation.x = -Math.PI / 2; gd.position.y = 0.41 * s; g.add(gd); g.position.set(x, 0.04, z); scene.add(g); g.userData.fan = f; return g; };
  const TON = 3.517, LOAD = 19.3, k = 0.04, base = 0.04;
  const units = [], bars = [];
  [5, 6, 7].forEach((t, i) => {
    const x = -0.9 + i * 0.9, s = 0.85 + i * 0.1;
    const u = ou(x - 0.2, 0.15, s); units.push(u);
    const h = t * TON * k;
    const bar = add(P.box(0.14, h, 0.14, std(t === 6 ? 0x247853 : 0x16338c, { emissive: 0x000000 }), 0.004), x + 0.22, base + h / 2, 0.15); bars.push(bar);
    Lb(t + ' ton: ' + (t * TON).toFixed(1) + ' kW, ' + (t * TON / LOAD).toFixed(2) + ' of load', V(x, base + h + 0.12, 0.15));
  });
  const ly = base + LOAD * k;
  add(P.box(2.6, 0.012, 0.16, glow(0xd2181f), 0.001), 0, ly, 0.15);
  Lb('design load 19.3 kW = 5.49 tons', V(-1.35, ly + 0.06, 0.15), 'hi');
  const lM = Lb('', V(0, 1.25, 0.2), 'lo');
  let mode = 'six';
  const txt = { five: '5 ton: 9% short at nominal rating', six: '6 ton: 9% over, confirm 19.3 kW total and 15.7 kW sensible in the performance table', seven: '7 ton: 28% over, oversized, short cycles and leaves the space humid' };
  const show = () => {
    const i = { five: 0, six: 1, seven: 2 }[mode];
    bars.forEach((b, j) => { b.material.emissive.setHex(j === i ? 0xffbc00 : 0x000000); b.material.emissiveIntensity = j === i ? 0.5 : 0; });
    units.forEach((u, j) => u.scale.setScalar(j === i ? 1.06 : 1));
    lM.setText(txt[mode]);
  };
  const SC = {
    camera: { pos: [0.2, 1.4, 2.5], target: [0, 0.5, 0], fov: 46 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'five', label: '5 ton' }, { id: 'six', label: '6 ton' }, { id: 'seven', label: '7 ton' }],
    setMode(id) { mode = id; show(); },
    settle() {}, update(dt) { units.forEach(u => (u.userData.fan.rotation.y += dt * 8)); }, info: {},
  };
  show();
  return SC;
}
