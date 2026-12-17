// Multi-boiler piping, Level 3 F4. Two boilers piped three ways: primary piping with the system pump through both,
// primary and secondary with closely spaced tees on a primary loop, and a low loss header between boiler pumps and
// system pumps.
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
  const cu = std(0xb87333, { metalness: 0.75, roughness: 0.35 }), galv = std(0xb8bdc2, { metalness: 0.6, roughness: 0.4 }), redM = std(0xb5141b), blueM = std(0x16338c);
  const pipe = (pts, c, r) => { const t = P.tube(pts, r || 0.02, std(c, { metalness: 0.6, roughness: 0.4 })); scene.add(t); return t; };
  const b1 = add(P.box(0.4, 0.7, 0.4, redM, 0.02), -0.6, 0.4, 0), b2 = add(P.box(0.4, 0.7, 0.4, redM, 0.02), 0.0, 0.4, 0);
  const G = {};
  const grp = k => (G[k] = new THREE.Group(), scene.add(G[k]), G[k]);
  const tp = (k, pts, c, r) => { const t = P.tube(pts, r || 0.02, std(c, { metalness: 0.6, roughness: 0.4 })); G[k].add(t); };
  grp('primary'); tp('primary', [V(-0.6, 0.75, 0), V(-0.6, 1.0, 0), V(1.2, 1.0, 0)], 0xd2181f); tp('primary', [V(0, 0.75, 0), V(0, 1.0, 0)], 0xd2181f);
  tp('primary', [V(-0.6, 0.05, 0.25), V(1.2, 0.05, 0.25)], 0x16338c); tp('primary', [V(-0.6, 0.05, 0.25), V(-0.6, 0.1, 0.2)], 0x16338c);
  grp('ps'); const loop = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.02, 10, 60), std(0x4a4e54)); loop.rotation.x = Math.PI / 2; loop.scale.set(1.3, 1, 0.5); loop.position.set(0.1, 1.1, 0); G.ps.add(loop);
  for (const x of [-0.6, 0]) { tp('ps', [V(x - 0.05, 0.75, 0), V(x - 0.05, 1.1, 0.27)], 0xd2181f, 0.015); tp('ps', [V(x + 0.05, 0.75, 0), V(x + 0.05, 1.1, 0.27)], 0x16338c, 0.015); for (const dx of [-0.05, 0.05]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), glow(0xffbc00)); m.position.set(x + dx, 1.1, 0.29); G.ps.add(m); } }
  grp('header'); const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.9, 24), galv); hd.position.set(0.6, 0.55, 0); G.header.add(hd);
  for (const [x, y] of [[-0.6, 0.85], [0, 0.85]]) tp('header', [V(x, 0.75, 0), V(x, y, 0), V(0.52, y, 0)], 0xd2181f, 0.015);
  for (const x of [-0.6, 0]) tp('header', [V(x, 0.05, 0.2), V(0.52, 0.25, 0)], 0x16338c, 0.015);
  tp('header', [V(0.68, 0.9, 0), V(1.3, 0.9, 0)], 0xd2181f); tp('header', [V(0.68, 0.2, 0), V(1.3, 0.2, 0)], 0x16338c);
  const lM = Lb('', V(0.2, 1.45, 0));
  let mode = 'primary';
  const show = () => { Object.keys(G).forEach(k => (G[k].visible = k === mode)); lM.setText(mode === 'primary' ? 'primary: system pump moves water through both boilers' : mode === 'ps' ? 'primary/secondary: closely spaced tees (gold) separate each boiler loop' : 'low loss header: boiler side on the left, system side on the right'); };
  const SC = {
    camera: { pos: [0.2, 1.5, 2.3], target: [0.1, 0.6, 0], fov: 46 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'primary', label: 'Primary' }, { id: 'ps', label: 'Primary/secondary' }, { id: 'header', label: 'Low loss header' }],
    setMode(id) { mode = id; show(); },
    settle() {}, update() {}, info: {},
  };
  show();
  return SC;
}
