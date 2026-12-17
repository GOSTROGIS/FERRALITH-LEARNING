// A worker on a lanyard fall arrest system falls off a roof edge and is stopped. Full scale, 1 unit = 1 m.
// Clear mode: grade is 7 m below the anchor, more than the 5.57 m needed. Short mode: a lower roof sits 4 m below, so the worker strikes it.
// Lanyard, absorber, stretch, body and margin lengths are illustrative, as in Worked example 1.

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const phys = o => new THREE.MeshPhysicalMaterial(o);

  const H = 7; // anchor height above grade in clear mode
  const roof = P.box(3, 0.25, 2, phys({ color: 0x8a8f96, roughness: 0.6 }), 0.02); roof.position.set(-1.5, H - 0.125, 0); scene.add(roof);
  const wall = P.box(0.3, H, 2, phys({ color: 0xc9c2b8, roughness: 0.8 }), 0.02); wall.position.set(-0.15, H / 2, 0); scene.add(wall);
  const grade = P.box(6, 0.1, 3, phys({ color: 0x6b7f5a, roughness: 0.9 }), 0.02); grade.position.set(1, -0.05, 0); scene.add(grade);
  const lower = P.box(2.6, 0.25, 2, phys({ color: 0x9a7b5c, roughness: 0.7 }), 0.02); lower.position.set(1.3, H - 4 - 0.125, 0); scene.add(lower);
  const anchor = P.cyl(0.06, 0.12, new THREE.MeshStandardMaterial({ color: 0xd2181f }), 20); anchor.position.set(-0.4, H + 0.06, 0); scene.add(anchor);
  ctx.label('Anchor, at least 22 kN (s.11.6)', V(-0.9, H + 0.45, 0));

  // worker as a simple figure
  const worker = new THREE.Group(); scene.add(worker);
  const suit = phys({ color: 0xffbc00, roughness: 0.6 });
  const torso = P.box(0.4, 0.7, 0.25, suit, 0.05); torso.position.y = 1.1; worker.add(torso);
  const legs = P.box(0.32, 0.8, 0.22, phys({ color: 0x4a4e54, roughness: 0.7 }), 0.04); legs.position.y = 0.4; worker.add(legs);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), phys({ color: 0xffffff, roughness: 0.4 })); head.position.y = 1.6; worker.add(head);
  const lanyardMat = new THREE.MeshStandardMaterial({ color: 0x16338c, roughness: 0.6 });
  let lanyard = null;

  const marker = (y, text, cls) => { const l = ctx.label(text, V(2.9, y, 0.5), cls ? { cls } : undefined); return l; };
  const stopLab = marker(H - 4.67, '', 'lo');
  const result = ctx.label('', V(1.3, H + 0.9, 0.6), { cls: 'hi' });
  ctx.label('Needed below the anchor: 5.57 m', V(2.6, H - 5.57, 0.5));
  const clearLine = P.box(4.5, 0.02, 0.02, new THREE.MeshStandardMaterial({ color: 0xd2181f }), 0.005); clearLine.position.set(1.4, H - 5.57, 0.4); scene.add(clearLine);

  let mode = 'clear', t = 0;
  const feetStop = () => (mode === 'short' ? H - 4 : H - 4.67);
  const place = s => {
    // s from 0 (standing at the edge) to 1 (arrested)
    const y0 = H, y1 = feetStop();
    const y = y0 + (y1 - y0) * s;
    worker.position.set(0.45, y, 0);
    if (lanyard) { scene.remove(lanyard); lanyard.geometry.dispose(); }
    lanyard = P.tube([V(-0.4, H + 0.1, 0), V(0.02, H + 0.06, 0), V(0.3, (H + y + 1.3) / 2, 0), V(0.45, y + 1.35, -0.13)], 0.02, lanyardMat, { bend: 0.2 });
    scene.add(lanyard);
  };
  const draw = () => {
    lower.visible = mode === 'short';
    stopLab.setText(mode === 'short' ? 'Feet reach the lower roof 4 m down' : 'Feet stop 4.67 m below the anchor');
    result.setText(mode === 'short' ? 'Only 4 m clear: the worker strikes the lower roof before the absorber finishes' : '7 m clear to grade: arrested with the margin intact');
  };
  draw(); place(1);

  return {
    camera: { pos: [3.5, 8.5, 12.5], target: [0.8, 3.6, 0], fov: 42 },
    noFloor: true,
    modes: [{ id: 'clear', label: 'Enough clearance' }, { id: 'short', label: 'Not enough' }],
    setMode(id) { mode = id; draw(); t = 0; },
    update(dt) {
      t = (t + dt) % 5;
      const s = t < 1 ? 0 : Math.min(1, ((t - 1) / 0.8) ** 2);
      place(s);
    },
    settle() { t = 3.5; place(1); },
    info: {},
  };
}
