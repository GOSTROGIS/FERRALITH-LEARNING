// Longest length method, Level 2 J3, Worked example 1 at full scale in metres (1 ft = 0.3048 m). The gas meter on the
// outside wall feeds section A, 10 ft, to a tee. Branch B runs 15 ft to the 100 MBH furnace. The main continues as C,
// 20 ft, to a second tee, which feeds the 40 MBH water heater through D, 10 ft, and the 65 MBH range through E, 5 ft.
// The farthest outlet is the water heater, 10 + 20 + 10 = 40 ft from the meter, so every section is sized from the
// 40 ft row of the example table using the load that section carries. Pipe diameters are drawn three times life size,
// coloured by size. The second view lights up the longest run.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.6 }, o));
  const FT = 0.3048, Y = 1.0;
  const OD = { '1 in': 1.315, '3/4 in': 1.05, '1/2 in': 0.84 };
  const COLS = { '1 in': 0x16338c, '3/4 in': 0x286864, '1/2 in': 0xbf8d00 };
  const r = s => OD[s] * 0.0254 * 3 / 2;
  const T1 = V(-6 + 10 * FT, Y, 0), M0 = V(-6, Y, 0), T2 = T1.clone().add(V(20 * FT, 0, 0));
  const FURN = T1.clone().add(V(0, 0, 15 * FT)), WH = T2.clone().add(V(0, 0, -10 * FT)), RNG = T2.clone().add(V(0, 0, 5 * FT));
  const SEC = [
    { id: 'A', a: M0, b: T1, len: 10, load: 205, size: '1 in', cap: 320, long: true },
    { id: 'B', a: T1, b: FURN, len: 15, load: 100, size: '3/4 in', cap: 170, long: false },
    { id: 'C', a: T1, b: T2, len: 20, load: 105, size: '3/4 in', cap: 170, long: true },
    { id: 'D', a: T2, b: WH, len: 10, load: 40, size: '1/2 in', cap: 81, long: true },
    { id: 'E', a: T2, b: RNG, len: 5, load: 65, size: '1/2 in', cap: 81, long: false },
  ];
  let mode = 'sizes';

  // ---------------------------------------------------------------- floor, wall, meter, appliances
  const floor = P.box(12, 0.08, 9, std(0xd9d2c6, { roughness: 0.95 }), 0.01); floor.position.set(-0.2, -0.04, 0.6); scene.add(floor);
  const wall = P.box(0.25, 0.7, 9, std(0xc9b8a0, { roughness: 0.9 }), 0.01); wall.position.set(-6.3, 0.35, 0.6); scene.add(wall);
  const meter = P.box(0.35, 0.4, 0.3, std(0x8a9096, { metalness: 0.5, roughness: 0.4 }), 0.03); meter.position.set(-6.6, Y, 0); scene.add(meter);
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.08, 24), std(0xfbfaf6)); dial.rotation.y = -Math.PI / 2; dial.position.set(-6.78, Y + 0.05, 0); scene.add(dial);
  const furn = P.box(0.6, 1.3, 0.75, std(0xd9dcdf, { metalness: 0.2, roughness: 0.5 }), 0.02); furn.position.set(FURN.x, 0.65, FURN.z + 0.45); scene.add(furn);
  const wh = P.cyl(0.28, 1.4, std(0xeef0f2, { roughness: 0.4 }), 36); wh.position.set(WH.x, 0.7, WH.z - 0.35); scene.add(wh);
  const rng = P.box(0.76, 0.92, 0.65, std(0xeef0f2, { metalness: 0.3, roughness: 0.4 }), 0.02); rng.position.set(RNG.x, 0.46, RNG.z + 0.4); scene.add(rng);

  // ---------------------------------------------------------------- pipes
  const glowM = new THREE.MeshBasicMaterial({ color: 0xffbc00, transparent: true, opacity: 0, depthWrite: false });
  const pipes = SEC.map(s => {
    const mat = new THREE.MeshPhysicalMaterial({ color: COLS[s.size], metalness: 0.4, roughness: 0.4 });
    const d = s.b.clone().sub(s.a), len = d.length();
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r(s.size), r(s.size), len, 24), mat);
    c.position.copy(s.a).add(s.b).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); scene.add(c);
    const g = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, len, 24), glowM); g.position.copy(c.position); g.quaternion.copy(c.quaternion); if (s.long) scene.add(g);
    return c;
  });
  // drops to each appliance and the meter riser
  const drop = (p, y2, s) => { const c = P.cyl(r(s), Y - y2, new THREE.MeshPhysicalMaterial({ color: COLS[s], metalness: 0.4, roughness: 0.4 }), 18); c.position.set(p.x, (Y + y2) / 2, p.z); scene.add(c); };
  drop(FURN, 0.9, '3/4 in'); drop(WH, 1.25, '1/2 in'); drop(RNG, 0.6, '1/2 in');
  [T1, T2].forEach(t => { const k = P.box(0.09, 0.09, 0.09, std(0x1a1a1a, { metalness: 0.5 }), 0.01); k.position.copy(t); scene.add(k); });
  { const rs = P.cyl(0.03, Y - 0.2, std(0x4a4e54, { metalness: 0.5 }), 16); rs.position.set(-6.6, (Y - 0.2) / 2, 0); scene.add(rs); const st = P.cyl(r('1 in'), 0.6, new THREE.MeshPhysicalMaterial({ color: COLS['1 in'], metalness: 0.4, roughness: 0.4 }), 18); st.rotation.z = Math.PI / 2; st.position.set(-6.3, Y, 0); scene.add(st); }
  const shut = P.box(0.06, 0.12, 0.03, std(0xffbc00), 0.005); shut.position.copy(M0).add(V(0.25, 0.08, 0)); scene.add(shut);

  // ---------------------------------------------------------------- labels and table
  const Lb = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  const secL = SEC.map(s => Lb(s.id + ': ' + s.len + ' ft, carries ' + s.load + ', ' + s.size, s.a.clone().add(s.b).multiplyScalar(0.5).add(V(0, 0.35, 0))));
  Lb('meter', V(-6.6, Y + 0.45, 0)); Lb('furnace 100 MBH', V(FURN.x, 1.55, FURN.z + 0.45)); Lb('water heater 40 MBH (farthest)', V(WH.x, 1.65, WH.z - 0.35), 'hi'); Lb('range 65 MBH', V(RNG.x, 1.15, RNG.z + 0.4));
  const longL = Lb('', V(-0.5, 2.3, -0.4), 'hi');
  const board = P.decal(4.4, 2.6, () => {}, 380);
  board.material = new THREE.MeshBasicMaterial({ map: board.material.map, toneMapped: false }); board.position.set(-2.6, 1.9, -3.6); board.lookAt(-0.2, 9.0, 11.8); scene.add(board);
  const draw = () => {
    const g = board.material.map.image.getContext('2d'), W = g.canvas.width, H = g.canvas.height;
    g.fillStyle = hx(0xffffff); g.fillRect(0, 0, W, H); g.fillStyle = hx(0x1a1a1a); g.fillRect(0, 0, W, H * 0.14);
    g.fillStyle = hx(0xffffff); g.font = 'bold ' + Math.round(H * 0.08) + 'px Arial'; g.textAlign = 'left'; g.fillText('All sections from the 40 ft row', W * 0.04, H * 0.1);
    const cols = [0.04, 0.2, 0.42, 0.64, 0.84];
    g.fillStyle = hx(0x625d58); g.font = 'bold ' + Math.round(H * 0.06) + 'px Arial';
    ['Sec', 'Length', 'Load', 'Size', 'Carries'].forEach((t, i) => g.fillText(t, W * cols[i], H * 0.24));
    SEC.forEach((s, k) => {
      const y = H * (0.36 + k * 0.12);
      g.fillStyle = s.long && mode === 'longest' ? hx(0xffebb2) : (k % 2 ? hx(0xfafafa) : hx(0xffffff)); g.fillRect(0, y - H * 0.08, W, H * 0.12);
      g.fillStyle = hx(COLS[s.size]); g.fillRect(W * 0.6, y - H * 0.06, W * 0.025, H * 0.08);
      g.fillStyle = hx(0x1a1a1a); g.font = Math.round(H * 0.065) + 'px Arial';
      [s.id, s.len + ' ft', s.load + ' ft3/h', s.size, String(s.cap)].forEach((t, i) => g.fillText(t, W * cols[i], y));
    });
    board.material.map.needsUpdate = true;
  };
  const show = () => {
    const lg = mode === 'longest';
    glowM.opacity = lg ? 0.55 : 0;
    secL.forEach((l, i) => l.visible = !lg || SEC[i].long || true);
    longL.setText(lg ? 'Longest length: A + C + D = 10 + 20 + 10 = 40 ft' : 'Each section sized for the load it carries, from the 40 ft row');
    draw();
  };
  const S = {
    camera: { pos: [-0.2, 9.0, 11.8], target: [-0.6, 0.4, 0.2], fov: 46 },
    floorY: -0.08,
    minDistance: 1.0,
    modes: [{ id: 'sizes', label: 'Section sizes' }, { id: 'longest', label: 'Longest length' }],
    setMode(id) { mode = id; show(); },
    settle() { show(); },
    update() {},
    info: {},
  };
  show();
  return S;
}
