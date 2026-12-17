// Capacity steps, Level 3 C8, worked example 3. Left: the head of a six-cylinder reciprocating compressor seen from
// above, cylinders in three pairs. Working cylinders glow gold and unloaded ones go grey. Middle: three equal
// compressors on a rack with run lights. Right: a variable speed scroll on a drive whose display shows the frequency.
// The three views step the capacity: full, two thirds and one third for the unloaders and the rack (45, 30, 15 kW), and
// 60, 50 and 40 Hz for the drive (30, 25, 20 kW). Capacity is taken in proportion to cylinders, compressors and speed.
// Example values.
export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55 }, o));
  const add = (o, x, y, z, parent = scene) => { o.position.set(x, y, z); parent.add(o); return o; };
  const Lb = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  const flat = m => { m.material = new THREE.MeshBasicMaterial({ map: m.material.map, toneMapped: false, transparent: true }); return m; };
  const fitText = (g, W, t, f, H, bold, y, x, anc) => { let fs = Math.round(H * f); g.font = (bold ? 'bold ' : '') + fs + 'px Arial'; while (g.measureText(t).width > W * 0.9 && fs > 8) { fs--; g.font = (bold ? 'bold ' : '') + fs + 'px Arial'; } g.textAlign = anc || 'left'; g.fillText(t, x, y); };
  add(P.box(4.2, 0.06, 1.4, std(0x55585e, { roughness: 0.9 }), 0.006), 0, 0.03, 0);
  // unloader head
  add(P.box(0.9, 0.4, 0.6, std(0x4a5560, { metalness: 0.5 }), 0.03), -1.4, 0.26, 0);
  const cyl = [];
  for (let i = 0; i < 6; i++) { const c = P.cyl(0.11, 0.05, std(0xffbc00, { emissive: 0xffbc00, emissiveIntensity: 0.5 }), 28); add(c, -1.7 + (i % 3) * 0.3, 0.49, i < 3 ? -0.14 : 0.14); cyl.push(c); }
  // rack of three
  add(P.box(1.2, 0.05, 0.6, std(0x8a9096, { metalness: 0.5 }), 0.005), 0, 0.09, 0);
  const runs = [];
  for (let i = 0; i < 3; i++) {
    const h = P.hermeticCompressor({ h: 0.42, r: 0.13 }); h.position.set(-0.38 + i * 0.38, 0.11, 0); scene.add(h);
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), std(0x1d5e2c, { emissive: 0x2fd15c, emissiveIntensity: 1 })); add(l, -0.38 + i * 0.38, 0.65, 0.12); runs.push(l);
  }
  // variable speed
  const vs = P.hermeticCompressor({ h: 0.42, r: 0.14 }); vs.position.set(1.25, 0.06, 0); scene.add(vs);
  add(P.box(0.3, 0.45, 0.15, std(0xd8dadc), 0.01), 1.7, 0.45, -0.2);
  const disp = P.decal(0.22, 0.1, () => {}, 2000); add(flat(disp), 1.7, 0.55, -0.123);
  const lU = Lb('', V(-1.4, 0.75, 0), 'lo'), lR = Lb('', V(0, 0.9, 0), 'lo'), lV = Lb('', V(1.45, 0.9, 0), 'lo');
  const S = { s100: [6, 3, 60], s67: [4, 2, 50], s33: [2, 1, 40] };
  let mode = 's100';
  const show = () => {
    const [nc, nr, hz] = S[mode];
    cyl.forEach((c, i) => { const on = (i % 3) < nc / 2; c.material.color.setHex(on ? 0xffbc00 : 0x6c7075); c.material.emissiveIntensity = on ? 0.5 : 0; });
    runs.forEach((l, i) => { const on = i < nr; l.material.emissiveIntensity = on ? 1 : 0; l.material.color.setHex(on ? 0x2fd15c : 0x3a3a3a); });
    const g = disp.material.map.image.getContext('2d'), W = disp.material.map.image.width, H = disp.material.map.image.height;
    g.fillStyle = hx(0x102364); g.fillRect(0, 0, W, H); g.fillStyle = hx(0x9fd3ff); fitText(g, W, hz + '.0 Hz', 0.6, H, true, H * 0.72, W / 2, 'center'); disp.material.map.needsUpdate = true;
    lU.setText('unloaders: ' + nc + ' of 6 cylinders, ' + (45 * nc / 6) + ' kW');
    lR.setText('rack: ' + nr + ' of 3 running, ' + (15 * nr) + ' kW');
    lV.setText('drive: ' + hz + ' Hz, ' + (30 * hz / 60) + ' kW');
  };
  const SC = {
    camera: { pos: [0, 1.6, 3.3], target: [0, 0.4, 0], fov: 46 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 's100', label: 'Full' }, { id: 's67', label: 'Two thirds' }, { id: 's33', label: 'One third' }],
    setMode(id) { mode = id; show(); },
    settle() {}, update() {}, info: {},
  };
  show();
  return SC;
}
