// A permitted gas job, Level 3 C3. A rooftop unit with a gas heating section, about full scale, on a roof curb. The
// rough-in view shows the new gas line with its shutoff valve, capped and under a pressure test with a test gauge, and
// a clipboard with the permit and a notify card for the rough-in phase. The final view shows the unit connected, the
// test gauge gone and the notification of completion form on the clipboard, which must be submitted before the unit
// goes into service. Gas Safety Regulation s.34 and Technical Safety BC directive D-GA-2015-03.
export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55 }, o));
  const add = (o, x, y, z, parent = scene) => { o.position.set(x, y, z); parent.add(o); return o; };
  const Lb = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  const flat = m => { m.material = new THREE.MeshBasicMaterial({ map: m.material.map, toneMapped: false, transparent: true }); return m; };
  const fitText = (g, W, t, f, H, bold, y, x, anc) => { let fs = Math.round(H * f); g.font = (bold ? 'bold ' : '') + fs + 'px Arial'; while (g.measureText(t).width > W * 0.9 && fs > 8) { fs--; g.font = (bold ? 'bold ' : '') + fs + 'px Arial'; } g.textAlign = anc || 'left'; g.fillText(t, x, y); };
  add(P.box(6, 0.1, 4, std(0x55585e, { roughness: 0.95 }), 0.005), 0, -0.05, 0);
  add(P.box(2.2, 0.35, 1.3, std(0x8a9096, { metalness: 0.4 }), 0.01), 0, 0.17, 0);
  const rtu = add(P.box(2.4, 1.1, 1.5, std(0xe8e6e0, { metalness: 0.3 }), 0.02), 0, 0.9, 0);
  add(P.box(0.9, 0.6, 0.02, std(0xb8bdc2, { metalness: 0.6 }), 0.004), -0.6, 0.95, 0.76);
  const rp = P.decal(0.3, 0.16, (g, W, H) => { g.fillStyle = hx(0xffffff); g.fillRect(0, 0, W, H); g.fillStyle = hx(0x1a1512); fitText(g, W, 'certified appliance', 0.2, H, true, H * 0.3, W * 0.05); fitText(g, W, 'rating plate', 0.17, H, false, H * 0.55, W * 0.05); fitText(g, W, 'natural gas, input and clearances', 0.14, H, false, H * 0.8, W * 0.05); }, 2400);
  add(flat(rp), 0.75, 1.1, 0.762);
  const yel = std(0xf2c200, { metalness: 0.3 });
  const pipe = [V(2.6, 0.25, 0.2), V(1.6, 0.25, 0.2), V(1.6, 0.65, 0.2), V(1.5, 0.65, 0.2)];
  scene.add(P.tube(pipe, 0.022, yel));
  const valve = add(P.box(0.09, 0.07, 0.07, std(0xc9a43a, { metalness: 0.7 }), 0.01), 1.9, 0.25, 0.2);
  add(P.box(0.14, 0.02, 0.03, std(0xd2181f), 0.004), 1.9, 0.3, 0.2);
  const conn = P.tube([V(1.5, 0.65, 0.2), V(1.25, 0.65, 0.2)], 0.018, yel); scene.add(conn);
  const cap = add(P.cyl(0.03, 0.04, std(0x4a4e54), 16), 1.49, 0.65, 0.2); cap.rotation.z = Math.PI / 2;
  const gauge = new THREE.Group(); scene.add(gauge); gauge.position.set(1.6, 0.85, 0.2);
  add(P.cyl(0.01, 0.15, std(0xc9a43a, { metalness: 0.7 }), 10), 0, -0.08, 0, gauge);
  const gd = P.cyl(0.08, 0.04, std(0x2a2c30), 28); gd.rotation.x = Math.PI / 2; add(gd, 0, 0.05, 0, gauge);
  const gf = P.decal(0.14, 0.14, (g, W, H) => { g.fillStyle = hx(0xffffff); g.beginPath(); g.arc(W / 2, H / 2, W / 2, 0, Math.PI * 2); g.fill(); g.strokeStyle = hx(0x1a1512); g.lineWidth = W * 0.03; g.beginPath(); g.moveTo(W / 2, H / 2); g.lineTo(W * 0.78, H * 0.3); g.stroke(); g.fillStyle = hx(0x1a1512); fitText(g, W, 'TEST', 0.14, H, true, H * 0.78, W / 2, 'center'); }, 2400);
  add(flat(gf), 0, 0.05, 0.022, gauge);
  const flue = add(P.box(0.25, 0.3, 0.12, std(0x4a4e54, { metalness: 0.5 }), 0.01), -0.3, 0.75, 0.8);
  const clip = new THREE.Group(); scene.add(clip); clip.position.set(2.4, 0.9, 1.3); clip.rotation.y = -0.5;
  add(P.box(0.4, 0.55, 0.02, std(0x8a5a3c), 0.01), 0, 0, 0, clip);
  const sheet = P.decal(0.36, 0.48, () => {}, 1800); add(flat(sheet), 0, -0.02, 0.012, clip);
  add(P.cyl(0.6, 0.02, std(0x55585e), 4), 2.4, 0.45, 1.3).scale.set(0.2, 22, 0.2);
  const draw = final => {
    const c = sheet.material.map.image, g = c.getContext('2d'), W = c.width, H = c.height;
    g.fillStyle = hx(0xffffff); g.fillRect(0, 0, W, H); g.fillStyle = hx(0x1a1512);
    fitText(g, W, 'Gas installation permit', 0.07, H, true, H * 0.09, W * 0.05);
    fitText(g, W, 'licensed contractor', 0.05, H, false, H * 0.16, W * 0.05);
    g.fillStyle = final ? hx(0xd2181f) : hx(0xbf8d00); g.fillRect(0, H * 0.22, W, H * 0.3); g.fillStyle = hx(0xffffff);
    fitText(g, W, final ? 'NOTIFICATION OF' : 'ROUGH-IN PHASE', 0.065, H, true, H * 0.31, W * 0.05);
    fitText(g, W, final ? 'COMPLETION' : 'NOTIFY', 0.065, H, true, H * 0.39, W * 0.05);
    fitText(g, W, final ? 'submit before service' : 'before the next phase', 0.05, H, false, H * 0.47, W * 0.05);
    g.fillStyle = hx(0x1a1512);
    fitText(g, W, final ? 'phase: final' : 'phase: rough-in', 0.05, H, false, H * 0.62, W * 0.05);
    fitText(g, W, 'piping, pressure test, venting', 0.045, H, false, H * 0.7, W * 0.05);
    fitText(g, W, 'example form layout', 0.04, H, false, H * 0.93, W * 0.05);
    sheet.material.map.needsUpdate = true;
  };
  const lTest = Lb('pressure test gauge on the capped line', V(1.6, 1.05, 0.25));
  Lb('certified appliance: rating plate', V(0.75, 1.28, 0.8));
  Lb('shutoff valve', V(1.9, 0.42, 0.25));
  const state = Lb('', V(0.0, 1.9, 0), 'hi');
  let mode = 'rough';
  const show = () => {
    const fin = mode === 'final';
    gauge.visible = !fin; cap.visible = !fin; conn.visible = fin; flue.visible = fin;
    lTest.setText(fin ? '' : 'pressure test gauge on the capped line');
    draw(fin);
    state.setText(fin ? 'Final: connected and tested. Submit the notification of completion before service' : 'Rough-in: piping tested and capped. Notify before the next phase starts');
  };
  const SC = {
    camera: { pos: [2.4, 2.0, 4.2], target: [1.0, 0.7, 0.4], fov: 42 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'rough', label: 'Rough-in' }, { id: 'final', label: 'Final' }],
    setMode(id) { mode = id; show(); },
    settle() {}, update() {}, info: {},
  };
  show();
  return SC;
}
