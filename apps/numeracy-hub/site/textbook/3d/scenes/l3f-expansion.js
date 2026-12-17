// A diaphragm expansion tank cut open, Level 3 F4, worked example 7. Cold: the 200 L system at 10 C, the tank's air side
// at its 82.7 kPa(g) precharge. Hot: at 82 C the water has grown 6.0 L, the diaphragm moves up, the air is compressed
// and the gauge reads 186 kPa(g). The tank is 16.7 L. Example values.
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
  const shellM = std(0x16338c, { transparent: true, opacity: 0.35, side: THREE.DoubleSide });
  const tank = add(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.7, 40, 1, true), shellM), 0, 0.5, 0);
  add(P.cyl(0.22, 0.02, std(0x16338c), 40), 0, 0.86, 0); add(P.cyl(0.22, 0.02, std(0x16338c), 40), 0, 0.14, 0);
  const water = add(P.cyl(0.21, 0.1, std(0x5aa9ff, { transparent: true, opacity: 0.8 }), 40), 0, 0.2, 0);
  const air = add(P.cyl(0.21, 0.5, std(0xf4f5f6, { transparent: true, opacity: 0.6 }), 40), 0, 0.6, 0);
  const dia = add(P.cyl(0.215, 0.015, std(0x1d1e20), 40), 0, 0.25, 0);
  pipe([V(0, 0.13, 0), V(0, 0.05, 0), V(0.8, 0.05, 0)], 0xb87333, 0.02);
  add(P.box(0.4, 0.6, 0.4, redM, 0.02), 1.1, 0.35, 0);
  const g = P.gauge({ kind: 'low', max: 300, r: 0.08 }); g.position.set(-0.45, 0.6, 0.1); scene.add(g);
  const gd = screen(0.24, 0.1); add(gd, -0.45, 0.4, 0.12);
  const lW = Lb('', V(0.3, 0.2, 0.25), 'lo'), lA = Lb('', V(0.3, 0.75, 0.25)), lT = Lb('', V(0, 1.05, 0)), lB = Lb('', V(1.1, 0.8, 0), 'hi');
  let mode = 'cold';
  const show = () => {
    const h = mode === 'hot', ww = h ? 0.24 : 0.1, wy = 0.15 + ww / 2;
    water.scale.y = ww / 0.1; water.position.y = wy; dia.position.y = 0.15 + ww + 0.008;
    air.scale.y = (0.7 - ww - 0.02) / 0.5; air.position.y = 0.15 + ww + 0.02 + (0.7 - ww - 0.02) / 2;
    gd.draw((c, W, H) => { c.fillStyle = hx(0x102364); c.fillRect(0, 0, W, H); c.fillStyle = hx(0xffffff); fitText(c, W, (h ? '186' : '82.7') + ' kPa(g)', 0.6, H, true, H * 0.72, W / 2, 'center'); });
    lW.setText(h ? 'expanded water 6.0 L' : 'little water in the tank'); lA.setText(h ? 'air compressed to 287.3 kPa abs' : 'air precharge 184.0 kPa abs');
    lT.setText('diaphragm tank, 16.7 L'); lB.setText(h ? 'boiler at 82°C' : 'filled at 10°C, 200 L system');
  };
  const SC = {
    camera: { pos: [0.3, 1.0, 1.7], target: [0.25, 0.5, 0], fov: 44 },
    floorY: 0, minDistance: 0.4,
    modes: [{ id: 'cold', label: 'Cold fill' }, { id: 'hot', label: 'Hot' }],
    setMode(id) { mode = id; show(); },
    settle() {}, update() {}, info: {},
  };
  show();
  return SC;
}
