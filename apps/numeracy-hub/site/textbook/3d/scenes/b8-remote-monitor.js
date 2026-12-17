// Remote monitoring, Level 3 B8, the sample system from the chapter. A walk-in cooler with a box probe, a door switch
// and a controller, wired to a gateway with a cellular antenna. A cloud and a phone stand for the server and the
// dashboard. In the alarm view the door is open, the box probe reads above the alarm point, and after the alarm delay the
// phone shows a text. All settings and readings are example values. Real alarm points and delays come from the owner's
// food safety program.
export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55 }, o));
  const add = (o, x, y, z) => { o.position.set(x, y, z); scene.add(o); return o; };
  const panelM = std(0xf2f3f4, { metalness: 0.2 });
  add(P.box(6, 0.04, 4, std(0x9a9ea3, { roughness: 0.95 }), 0.005), 0, -0.02, 0);
  // walk-in: back, left, right walls, roof, front wall with door opening
  add(P.box(2.4, 2.2, 0.1, panelM, 0.01), -1.2, 1.1, -1.2);
  add(P.box(0.1, 2.2, 2.4, panelM, 0.01), -2.4, 1.1, 0);
  add(P.box(0.1, 2.2, 2.4, panelM, 0.01), 0.0, 1.1, 0);
  add(P.box(2.5, 0.1, 2.5, panelM, 0.01), -1.2, 2.25, 0);
  add(P.box(0.9, 2.2, 0.1, panelM, 0.01), -2.0, 1.1, 1.2);
  add(P.box(0.6, 2.2, 0.1, panelM, 0.01), -0.3, 1.1, 1.2);
  add(P.box(0.9, 0.3, 0.1, panelM, 0.01), -1.05, 2.05, 1.2);
  const door = new THREE.Group(); door.position.set(-1.5, 0, 1.25); scene.add(door);
  const dl = P.box(0.9, 1.9, 0.08, std(0xe8eaec, { metalness: 0.2 }), 0.01); dl.position.set(0.45, 0.95, 0); door.add(dl);
  const sw = add(P.box(0.05, 0.1, 0.04, std(0x2a2c30), 0.005), -0.63, 1.8, 1.28);
  const probe = add(P.cyl(0.012, 0.15, std(0xb8bdc2, { metalness: 0.8 }), 12), -1.2, 1.5, -1.1);
  // controller and gateway on the outside wall
  const ctrl = add(P.box(0.25, 0.3, 0.08, std(0xd8dadc), 0.01), 0.12, 1.4, 0.6); ctrl.rotation.y = Math.PI / 2;
  const disp = P.decal(0.2, 0.08, () => {}, 1600); disp.rotation.y = Math.PI / 2
  disp.material = new THREE.MeshBasicMaterial({ map: disp.material.map, toneMapped: false })
  add(disp, 0.165, 1.47, 0.6);
  const gw = add(P.box(0.22, 0.28, 0.1, std(0x2a2c30), 0.01), 0.12, 1.4, 0.05); gw.rotation.y = Math.PI / 2;
  add(P.cyl(0.01, 0.22, std(0x1a1a1a), 10), 0.12, 1.65, -0.02);
  scene.add(P.tube([V(0.17, 1.3, 0.48), V(0.2, 1.2, 0.3), V(0.17, 1.3, 0.12)], 0.008, std(0x1a1a1a)));
  // cloud and phone
  const cloud = new THREE.Group(); cloud.position.set(1.6, 2.5, -0.5); scene.add(cloud);
  [[0, 0, 0.28], [0.3, 0.05, 0.22], [-0.3, 0.02, 0.22], [0.12, 0.2, 0.22]].forEach(([x, y, r]) => { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), std(0xffffff, { roughness: 0.9 })); b.position.set(x, y, 0); cloud.add(b); });
  const phone = add(P.box(0.32, 0.62, 0.04, std(0x1a1a1a, { metalness: 0.3 }), 0.03), 1.8, 1.25, 0.7); phone.rotation.y = -0.35;
  const scr = P.decal(0.28, 0.54, () => {}, 1600); scr.rotation.y = -0.35
  scr.material = new THREE.MeshBasicMaterial({ map: scr.material.map, toneMapped: false })
  add(scr, 1.791, 1.25, 0.724);
  const link = (a, b) => { const n = 14; for (let i = 1; i < n; i += 2) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), std(0xffbc00, { emissive: 0xffbc00, emissiveIntensity: 0.4 })); d.position.copy(a.clone().lerp(b, i / n)); scene.add(d); } };
  link(V(0.12, 1.8, -0.02), V(1.3, 2.4, -0.5)); link(V(1.7, 2.3, -0.4), V(1.8, 1.6, 0.65));
  const draw = (alarm) => {
    let g = disp.material.map.image.getContext('2d'), W = disp.material.map.image.width, H = disp.material.map.image.height;
    g.fillStyle = hx(0x102364); g.fillRect(0, 0, W, H); g.fillStyle = alarm ? hx(0xff5a5a) : hx(0x9fd3ff); g.font = 'bold ' + Math.round(H * 0.55) + 'px Arial'; g.textAlign = 'center'; g.fillText(alarm ? 'AL 8.1 C' : 'box 2.0 C', W / 2, H * 0.72);
    disp.material.map.needsUpdate = true;
    const c = scr.material.map.image; g = c.getContext('2d'); W = c.width; H = c.height;
    g.fillStyle = hx(0xf7f4f1); g.fillRect(0, 0, W, H); g.textAlign = 'left';
    const fit = (t, f, b, y, col) => { let fs = Math.round(H * f); g.font = (b ? 'bold ' : '') + fs + 'px Arial'; while (g.measureText(t).width > W * 0.9 && fs > 8) { fs--; g.font = (b ? 'bold ' : '') + fs + 'px Arial'; } g.fillStyle = col; g.fillText(t, W * 0.05, y); };
    fit('Walk-in cooler 1', 0.05, true, H * 0.1, hx(0x1a1512));
    if (alarm) {
      g.fillStyle = hx(0xd2181f); g.fillRect(0, H * 0.16, W, H * 0.3);
      fit('HIGH TEMP ALARM', 0.055, true, H * 0.25, hx(0xffffff));
      fit('box 8.1 C, above 6.0 C', 0.045, false, H * 0.33, hx(0xffffff));
      fit('for 45 min (delay 40 min)', 0.045, false, H * 0.41, hx(0xffffff));
      fit('door open 50 min', 0.05, true, H * 0.55, hx(0x9e1217));
      fit('ACKNOWLEDGE', 0.05, true, H * 0.72, hx(0x16338c));
      fit('example values', 0.035, false, H * 0.92, hx(0x625d58));
    } else {
      fit('box 2.0 C   set point 2.0 C', 0.045, false, H * 0.25, hx(0x1a1512));
      fit('alarm 6.0 C after 40 min', 0.045, false, H * 0.33, hx(0x1a1512));
      fit('door closed', 0.045, false, H * 0.41, hx(0x1a1512));
      fit('no active alarms', 0.05, true, H * 0.55, hx(0x1d5e2c));
      fit('example values', 0.035, false, H * 0.92, hx(0x625d58));
    }
    scr.material.map.needsUpdate = true;
  };
  const Lb = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  Lb('box probe', V(-1.2, 1.62, -1.05));
  Lb('door switch', V(-0.63, 1.95, 1.3));
  Lb('controller', V(0.2, 1.62, 0.6));
  Lb('gateway, cellular', V(0.2, 1.85, 0.05));
  Lb('server or cloud: history, alarms', V(1.6, 2.9, -0.5), 'lo');
  const state = Lb('', V(1.8, 0.75, 0.7), 'hi');
  let mode = 'normal';
  const show = () => {
    const al = mode === 'alarm';
    door.rotation.y = al ? -1.25 : 0;
    draw(al);
    state.setText(al ? 'Text after the alarm delay: check the door before driving out' : 'Normal: logging every few minutes, no alarm');
  };
  const SC = {
    camera: { pos: [1.4, 2.3, 4.8], target: [0.0, 1.3, 0.2], fov: 42 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'normal', label: 'Normal' }, { id: 'alarm', label: 'Door left open' }],
    setMode(id) { mode = id; show(); },
    settle() {}, update() {}, info: {},
  };
  show();
  return SC;
}
