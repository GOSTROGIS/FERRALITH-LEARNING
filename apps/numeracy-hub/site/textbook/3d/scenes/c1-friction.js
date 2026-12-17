// A 350 kg condensing unit on a steel skid is pushed across a concrete floor. Full scale, 1 unit = 1 m.
// Hold mode: a 900 N push is less than the 1030 N of static friction, so nothing moves.
// Sliding mode: once it breaks free, 858 N keeps it moving at a steady speed. Mass and coefficients are illustrative.

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const phys = o => new THREE.MeshPhysicalMaterial(o);

  const floor = P.box(5, 0.08, 2.2, phys({ color: 0xb7b2aa, roughness: 0.95 }), 0.01); floor.position.set(0.6, -0.04, 0); scene.add(floor);
  const unit = new THREE.Group(); scene.add(unit);
  const skid = P.box(1.1, 0.1, 0.8, m.steel, 0.01); skid.position.y = 0.05; unit.add(skid);
  const body = P.box(1.0, 0.8, 0.7, phys({ color: 0xe8e4da, roughness: 0.5, clearcoat: 0.3 }), 0.03); body.position.y = 0.5; unit.add(body);
  const grille = P.box(0.7, 0.6, 0.02, m.charcoal, 0.01); grille.position.set(0, 0.52, 0.36); unit.add(grille);
  ctx.label('Condensing unit on a steel skid, 350 kg', V(-0.3, 1.25, 0.3));

  const arrowMat = new THREE.MeshStandardMaterial({ color: 0x16338c });
  const shaft = P.box(0.6, 0.05, 0.05, arrowMat, 0.01); unit.add(shaft);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 20), arrowMat); head.rotation.z = -Math.PI / 2; unit.add(head);
  shaft.position.set(-0.85, 0.5, 0); head.position.set(-0.5, 0.5, 0);
  const pushLab = ctx.label('', V(-1.2, 0.75, 0.3), { cls: 'lo' });
  const fricLab = ctx.label('', V(0.2, -0.3, 0.6), { cls: 'hi' });
  const result = ctx.label('', V(0.6, 1.7, 0.3));

  let mode = 'hold', t = 0, x = 0;
  const draw = () => {
    const slide = mode === 'slide';
    pushLab.setText(slide ? 'Push 858 N' : 'Push 900 N');
    fricLab.setText(slide ? 'Kinetic friction 0.25 × 3434 N = 858 N' : 'Static friction can reach 0.30 × 3434 N = 1030 N');
    result.setText(slide ? 'Push equals kinetic friction: steady speed' : '900 N is under 1030 N: the skid does not move');
  };
  draw();

  return {
    camera: { pos: [0.4, 1.6, 4.6], target: [0.4, 0.5, 0], fov: 42 },
    noFloor: true,
    modes: [{ id: 'hold', label: 'Not enough push' }, { id: 'slide', label: 'Sliding' }],
    setMode(id) { mode = id; draw(); t = 0; x = 0; unit.position.x = 0; },
    update(dt) {
      t += dt;
      if (mode === 'slide') { x = (x + dt * 0.3) % 1.6; unit.position.x = x; }
      else unit.position.x = Math.sin(t * 30) * 0.002;
    },
    settle() { if (mode === 'slide') { x = 0.8; unit.position.x = x; } },
    info: {},
  };
}
