// Wire rope construction, Level 1 B7. After the Millwright Level 1 Rigging Procedures module (Alberta
// Advanced Education). A 6 x 7 rope on an independent wire rope core, drawn about 9 times full size for a
// 3/8 in class rope. The outer strands are cut back to show the IWRC.
// Modes: regular (wires turn opposite to the strands, so the crown wires run along the rope) and
// lang (wires turn the same way as the strands, so they run diagonally across the rope).
// The wire twist rate is chosen so that, in regular lay, the crown wire's sideways motion from the strand
// helix is cancelled by its own twist about the strand: dphi/dx = -(rs + rw) / rw * dtheta/dx.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const LAY = 0.3, RS = 0.03, RW = 0.01, WR = 0.0052;
  const XA = -0.42, XB = 0.14, XC = 0.3;
  const blueWire = new THREE.MeshPhysicalMaterial({ color: 0x2a55c8, metalness: 0.7, roughness: 0.3, clearcoat: 0.3 });
  const coreMat = new THREE.MeshPhysicalMaterial({ color: 0x8e949a, metalness: 1, roughness: 0.4 });
  const rope = new THREE.Group(); scene.add(rope);

  const helix = (x0, x1, rad, lay, phase, centreFn) => {
    const pts = [], n = Math.ceil((x1 - x0) / 0.0025);
    for (let i = 0; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n, a = 2 * Math.PI * x / lay + phase;
      const c = centreFn ? centreFn(x) : { y: 0, z: 0 };
      pts.push(V(x, c.y + rad * Math.cos(a), c.z + rad * Math.sin(a)));
    }
    return pts;
  };

  const build = mode => {
    while (rope.children.length) rope.remove(rope.children[0]);
    // IWRC: a small 1 + 6 strand rope at the centre
    rope.add(P.tube(helix(XA, XC, 0, 1, 0), 0.0055, coreMat, { bend: 0.002 }));
    for (let j = 0; j < 6; j++) rope.add(P.tube(helix(XA, XC, 0.0105, -0.12, j * Math.PI / 3), 0.005, coreMat, { bend: 0.002 }));
    // six outer strands, right hand lay
    const sgn = mode === 'regular' ? -1 : 1;
    const dphi = sgn * (RS + RW) / RW;          // wire turns per strand turn
    for (let k = 0; k < 6; k++) {
      const th0 = k * Math.PI / 3, mat = k === 0 ? blueWire : m.steel;
      const centre = x => { const t = 2 * Math.PI * x / LAY + th0; return { y: RS * Math.cos(t), z: RS * Math.sin(t) }; };
      // centre wire follows the strand helix
      const cpts = [];
      for (let x = XA; x <= XB + 1e-9; x += 0.0025) { const c = centre(x); cpts.push(V(x, c.y, c.z)); }
      rope.add(P.tube(cpts, WR, mat, { bend: 0.002 }));
      for (let j = 0; j < 6; j++) {
        const pts = [];
        for (let x = XA; x <= XB + 1e-9; x += 0.0025) {
          const t = 2 * Math.PI * x / LAY + th0, ph = dphi * 2 * Math.PI * x / LAY + j * Math.PI / 3;
          const ny = Math.cos(t), nz = Math.sin(t), ty = -Math.sin(t), tz = Math.cos(t);
          pts.push(V(x, RS * ny + RW * (Math.cos(ph) * ny + Math.sin(ph) * ty), RS * nz + RW * (Math.cos(ph) * nz + Math.sin(ph) * tz)));
        }
        rope.add(P.tube(pts, WR, mat, { bend: 0.002 }));
      }
    }
  };

  // one rope lay bracket above the rope, from one top crossing of the blue strand (theta = 0) to the next
  const x0 = -LAY;
  const barMat = new THREE.MeshBasicMaterial({ color: 0x16338c });
  const bar = new THREE.Mesh(new THREE.BoxGeometry(LAY, 0.003, 0.003), barMat); bar.position.set(x0 + LAY / 2, 0.075, 0); scene.add(bar);
  [x0, x0 + LAY].forEach(x => { const t = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.02, 0.003), barMat); t.position.set(x, 0.068, 0); scene.add(t); });
  ctx.label('one rope lay: the blue strand makes one full turn', V(x0 + 0.04, 0.092, 0), { cls: 'lo' });
  ctx.label('IWRC core', V(XC - 0.02, -0.02, 0.02), { cls: 'hi' });
  ctx.label('strand of 7 wires', V(XB, -0.055, 0.02), { cls: 'lo' });
  const lM = ctx.label('', V(-0.15, -0.11, 0));
  let mode = 'regular';
  const pose = () => {
    build(mode);
    lM.setText(mode === 'regular' ? 'Right regular lay: crown wires run along the rope' : 'Right Lang lay: wires run diagonally, more wire exposed to wear');
  };
  pose();

  return {
    camera: { pos: [-0.04, 0.16, 0.6], target: [-0.06, 0.005, 0], fov: 27 },
    noFloor: true,
    modes: [{ id: 'regular', label: 'Regular lay' }, { id: 'lang', label: 'Lang lay' }],
    setMode(id) { mode = id; pose(); },
    update() {},
    settle() { pose(); },
    info: {},
  };
}
