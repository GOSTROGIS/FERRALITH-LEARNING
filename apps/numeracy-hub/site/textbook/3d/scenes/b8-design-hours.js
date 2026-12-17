// Design condition hours, Level 3 B8. A year laid out as a block of 8760 cubes, one for each hour: 120 columns of
// 73. The cubes for the hours a design value is exceeded on average light up in red, gold or blue: 35 h for 0.4%,
// 88 h for 1%, 175 h for 2% and 438 h for 5% (ASHRAE Handbook Fundamentals, annual values). Only the count of hours is
// shown. Which hours of the year they fall in, and the design temperature itself, depend on the location.
export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const COLS = 120, ROWS = 73, N = COLS * ROWS, S = 0.03;
  const geo = new THREE.BoxGeometry(S * 0.86, S * 0.86, S * 0.86);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
  const mesh = new THREE.InstancedMesh(geo, mat, N); scene.add(mesh);
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const c = i % COLS, r = Math.floor(i / COLS);
    m4.makeTranslation((c - COLS / 2) * S, 0.05 + r * S, 0); mesh.setMatrixAt(i, m4);
  }
  const base = P.box(COLS * S + 0.2, 0.04, 0.4, new THREE.MeshStandardMaterial({ color: 0x4a4e54, roughness: 0.9 }), 0.006); base.position.set(-S / 2, 0.0, 0); scene.add(base);
  const HOURS = { p04: 35, p1: 88, p2: 175, p5: 438 };
  const COLOR = { p04: 0xd2181f, p1: 0xffbc00, p2: 0x16338c, p5: 0x286864 };
  const NAME = { p04: '0.4%', p1: '1%', p2: '2%', p5: '5%' };
  const Lb = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  Lb('8760 hours in a year, one cube each', V(0, 0.05 + ROWS * S + 0.12, 0), 'lo');
  const lab = Lb('', V(0, 0, 0.1), 'hi');
  let mode = 'p1';
  const show = () => {
    const h = HOURS[mode];
    for (let i = 0; i < N; i++) { col.setHex(i < h ? COLOR[mode] : 0xe5e0da); mesh.setColorAt(i, col); }
    mesh.instanceColor.needsUpdate = true;
    const rows = Math.ceil(h / COLS);
    lab.position.set(-0.6, 0.05 + rows * S + 0.08, 0.05);
    lab.setText(NAME[mode] + ' design value: exceeded about ' + h + ' h of 8760');
  };
  const SC = {
    camera: { pos: [0.4, 1.6, 3.9], target: [0, 1.1, 0], fov: 42 },
    floorY: 0,
    minDistance: 0.6,
    modes: [{ id: 'p04', label: '0.4%' }, { id: 'p1', label: '1%' }, { id: 'p2', label: '2%' }, { id: 'p5', label: '5%' }],
    setMode(id) { mode = id; show(); },
    settle() {}, update() {}, info: {},
  };
  show();
  return SC;
}
