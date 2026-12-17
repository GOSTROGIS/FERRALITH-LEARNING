// Centre of gravity, Level 1 B7 worked example 7. After the Millwright Level 1 Rigging Procedures module.
// Column 22,000 lb and bed 12,000 lb, CGs 12.6 ft apart. Combined CG = 22,000 / 34,000 x 12.6 = 8.2 ft
// from the bed's CG toward the column. Shapes are illustrative: the bed is a 26.6 ft x 3 ft x 5 ft block,
// the column 5 ft x 10 ft x 5 ft on its right end, so the column CG sits 6.5 ft higher and 10.79 ft along
// (sqrt(12.6^2 - 6.5^2)), keeping the module's 12.6 ft. Modes: balanced (hook over the combined CG, the load
// lifts level) and offcentre (hook over the middle of the bed, the load swings until its CG hangs under the
// hook and tilts toward the column).
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const at = (o, x, y, z, parent) => { o.position.set(x, y, z); parent.add(o); return o; };
  const S = 0.3048 * 0.6;                       // feet to scene units (scaled down to fit)
  const BED = { x: 0, y: 1.5 }, COL = { x: Math.sqrt(12.6 * 12.6 - 6.5 * 6.5), y: 8.0 };
  const k = 22000 / 34000;
  const CG = { x: BED.x + k * (COL.x - BED.x), y: BED.y + k * (COL.y - BED.y) };
  const LUG_L = -12.0, LUG_R = 6.5, HOOK_Y = 24.0;   // lugs on the bed top (3 ft), hook height in load frame

  const pivot = new THREE.Group(); scene.add(pivot);   // sits at the hook
  const load = new THREE.Group(); pivot.add(load);     // load frame in feet x S
  const blk = (w, h, d, mat, x, y) => at(P.box(w * S, h * S, d * S, mat, 0.02), x * S, y * S, 0, load);
  blk(26.6, 3, 5, m.bluePaint, 0, 1.5);
  blk(5, 10, 5, m.charcoal, COL.x, 8);
  const ball = (p, r, mat) => at(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), mat), p.x * S, p.y * S, 2.7 * S, load);
  ball(BED, 0.09, m.steel); ball(COL, 0.09, m.steel); ball(CG, 0.13, m.redPaint);
  load.add(P.tube([V(BED.x * S, BED.y * S, 2.7 * S), V(COL.x * S, COL.y * S, 2.7 * S)], 0.015, m.steel));
  [LUG_L, LUG_R].forEach(x => at(P.box(0.5 * S, 0.8 * S, 0.4 * S, m.steel, 0.01), x * S, 3.4 * S, 0, load));

  const hookG = new THREE.Group(); scene.add(hookG);
  const t = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.035, 16, 40, Math.PI * 1.5), m.yellowPaint); t.rotation.z = Math.PI * 0.75; hookG.add(t);
  at(P.box(0.07, 0.35, 0.07, m.yellowPaint, 0.01), 0, 0.27, 0, hookG);
  at(P.box(0.34, 0.42, 0.18, m.charcoal, 0.02), 0, 0.64, 0, hookG);
  at(P.cyl(0.016, 1.6, m.steel), 0, 1.65, 0, hookG);

  const slings = new THREE.Group(); pivot.add(slings);
  const lT = ctx.label('', V(0, 0, 0));
  const lA = ctx.label('', V(0, 0, 0), { cls: 'lo' });
  const lB = ctx.label('', V(0, 0, 0), { cls: 'lo' });
  const lC = ctx.label('', V(0, 0, 0), { cls: 'hi' });
  let mode = 'balanced';
  const LIFT = 1.0;   // ground clearance in scene units when hung

  const pose = () => {
    const hx = mode === 'balanced' ? CG.x : 0;          // hook position in the load frame (ft)
    load.position.set(-hx * S, -HOOK_Y * S, 0);
    while (slings.children.length) slings.remove(slings.children[0]);
    [LUG_L, LUG_R].forEach(x => slings.add(P.tube([V(0, -0.1), V((x - hx) * S, (3.8 - HOOK_Y) * S)], 0.02, m.steel, { bend: 0.002 })));
    // swing until the CG hangs straight under the hook
    const dx = CG.x - hx, dy = HOOK_Y - CG.y;
    const phi = -Math.atan2(dx, dy);
    pivot.rotation.z = phi;
    // hook height so the lowest bed corner clears the floor
    const c = Math.cos(phi), s = Math.sin(phi);
    let low = Infinity;
    [[-13.3, 0], [13.3, 0]].forEach(([x, y]) => { const px = (x - hx) * S, py = (y - HOOK_Y) * S; low = Math.min(low, px * s + py * c); });
    const hy = LIFT - low;
    pivot.position.set(0, hy, 0);
    hookG.position.set(0, hy, 0);
    const w = (x, y, z = 2.7) => { const px = (x - hx) * S, py = (y - HOOK_Y) * S; return V(px * c - py * s, hy + px * s + py * c, z * S); };
    lA.position.copy(w(COL.x + 3, COL.y + 6.5)); lA.setText('column 22,000 lb');
    lB.position.copy(w(BED.x - 9, BED.y - 3.5)); lB.setText('bed and table 12,000 lb');
    if (mode === 'balanced') {
      lC.position.copy(w(CG.x + 1.0, CG.y + 2.2)); lC.setText('combined CG, 8.2 ft from the bed CG');
      lT.setText('Hook over the combined CG: the load lifts level');
    } else {
      lC.position.copy(w(CG.x + 1.0, CG.y + 2.2)); lC.setText(`tilts ${Math.abs(phi * 180 / Math.PI).toFixed(0)} deg toward the column`);
      lT.setText('Hook over the middle of the bed: the load swings until its CG is under the hook');
    }
    lT.position.set(0, hy + 0.55, 0);
  };
  pose();

  return {
    camera: { pos: [1.0, 3.8, 12.5], target: [0.3, 3.1, 0], fov: 45 },
    modes: [{ id: 'balanced', label: 'Balanced' }, { id: 'offcentre', label: 'Off centre' }],
    setMode(id) { mode = id; pose(); },
    update() {},
    settle() { pose(); },
    info: {},
  };
}
