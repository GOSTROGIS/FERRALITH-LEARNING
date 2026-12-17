// Temperature glide, Level 3 H2, worked example 4. A serpentine evaporator tube in which the refrigerant boils from
// inlet to outlet. Colour shows temperature. R-407C warms from its bubble point to its dew point as it boils, while
// R-410A stays at almost one temperature. The bulb on the suction line reads 12.0 C. Computed with CoolProp.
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
  const pts = [];
  for (let r = 0; r < 6; r++) { const y = 0.2 + r * 0.12, a = r % 2 ? 0.9 : -0.9, b = -a; pts.push(V(a, y, 0), V(b, y, 0)); }
  pts.push(V(0.9 + 0.1, 0.8, 0), V(1.3, 0.8, 0));
  const cur = new THREE.CurvePath(); cur.add(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.1));
  const tube = P.tube(cur, 0.025, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.3 })); scene.add(tube);
  const pos = tube.geometry.attributes.position, col = new Float32Array(pos.count * 3); tube.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const uv = tube.geometry.attributes.uv;
  const tAt = (u, m) => { const boil = 0.9; if (m === 'r410a') return u < boil ? 7.2 + 0.1 * u / boil : 7.3 + (12 - 7.3) * (u - boil) / (1 - boil); return u < boil ? -0.9 + 6.1 * u / boil : 5.2 + (12 - 5.2) * (u - boil) / (1 - boil); };
  const cOf = T => { const k = Math.min(1, Math.max(0, (T + 2) / 14)); return new THREE.Color().setHSL(0.66 - 0.66 * k, 0.85, 0.5); };
  add(P.cyl(0.03, 0.08, std(0xffbc00), 16), 1.2, 0.8, 0.04).rotation.x = Math.PI / 2;
  Lb('bulb: 12.0°C', V(1.2, 0.92, 0.05), 'hi');
  Lb('liquid in', V(-0.95, 0.12, 0), 'lo');
  const lIn = Lb('', V(-0.9, 0.3, 0.2)), lOut = Lb('', V(0.6, 0.95, 0.1)), lS = Lb('', V(0.2, 1.2, 0), 'lo');
  let mode = 'r407c';
  const paint = () => {
    for (let i = 0; i < pos.count; i++) { const c = cOf(tAt(uv.getX(i), mode)); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    tube.geometry.attributes.color.needsUpdate = true;
  };
  const show = () => {
    paint();
    const z = mode === 'r407c';
    lIn.setText(z ? 'bubble point −0.9°C at 450 kPa(g)' : 'R-410A at 900 kPa(g): 7.2°C');
    lOut.setText(z ? 'dew point 5.2°C, all vapour' : 'all vapour at 7.3°C, glide about 0.1 K');
    lS.setText(z ? 'R-407C glide 6.1 K, superheat from the dew point: 12.0 − 5.2 = 6.8 K' : 'near-azeotropic: boils at almost one temperature');
  };
  const SC = {
    camera: { pos: [0.1, 1.2, 2.3], target: [0.1, 0.5, 0], fov: 46 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'r407c', label: 'R-407C' }, { id: 'r410a', label: 'R-410A' }],
    setMode(id) { mode = id; show(); },
    settle() {}, update() {}, info: {},
  };
  show();
  return SC;
}
