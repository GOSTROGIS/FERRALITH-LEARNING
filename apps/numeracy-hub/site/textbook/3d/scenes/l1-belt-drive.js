// A motor driving a blower through a V-belt. The pulleys turn at the speeds set by D1 x N1 = D2 x N2,
// slowed down for viewing. Misaligned mode offsets the motor pulley, and the straightedge shows the gap.
// Pulley sizes and motor speed are illustrative: 100 mm at 1725 r/min driving 225 mm.

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const phys = o => new THREE.MeshPhysicalMaterial(o);

  const pulley = (r, mat) => {
    const g = new THREE.Group();
    const disc = P.cyl(r, 0.05, mat, 48); disc.rotation.x = Math.PI / 2; g.add(disc);
    const spoke = P.box(r * 1.8, 0.02, 0.054, m.charcoal, 0.004); g.add(spoke);
    return g;
  };
  const mot = pulley(0.08, m.steel); scene.add(mot);
  const blo = pulley(0.18, m.steel); blo.position.set(0.55, 0.3, 0); scene.add(blo);
  const motor = P.box(0.2, 0.16, 0.2, phys({ color: 0x2f62d8, roughness: 0.5 }), 0.02); scene.add(motor);
  const housing = P.box(0.06, 0.5, 0.5, phys({ color: 0x8a8f96, metalness: 0.4, roughness: 0.4 }), 0.02); housing.position.set(0.55, 0.3, -0.3); scene.add(housing);
  ctx.label('Motor pulley 100 mm, 1725 r/min', V(-0.25, 0.12, 0.05));
  ctx.label('Blower pulley 225 mm, 767 r/min', V(0.55, 0.53, 0.05));
  const belt = new THREE.Group(); scene.add(belt);
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.8 });
  const edgeMat = new THREE.MeshStandardMaterial({ color: 0x2bd46a, emissive: 0x1a8040, emissiveIntensity: 0.4 });
  const edge = P.box(1.0, 0.006, 0.006, edgeMat, 0.001); scene.add(edge);
  const note = ctx.label('', V(0.2, -0.05, 0.1), { cls: 'lo' });

  let mode = 'aligned', a = 0;
  const build = () => {
    const z = mode === 'aligned' ? 0 : 0.04;
    mot.position.set(0, 0.3, z); motor.position.set(0, 0.3, z - 0.15);
    belt.clear();
    belt.add(P.tube([V(0, 0.38, z), V(0.55, 0.48, 0)], 0.012, beltMat));
    belt.add(P.tube([V(0, 0.22, z), V(0.55, 0.12, 0)], 0.012, beltMat));
    edge.position.set(0.28, 0.3, 0.031);
    edgeMat.color.setHex(mode === 'aligned' ? 0x2bd46a : 0xd2181f);
    edgeMat.emissive.setHex(mode === 'aligned' ? 0x1a8040 : 0x801010);
    note.setText(mode === 'aligned' ? 'Aligned: both sheaves in one plane' : 'Offset: motor sheave 40 mm out of line, the belt wears on one side');
  };
  build();

  return {
    camera: { pos: [0.25, 1.15, 0.85], target: [0.25, 0.3, 0], fov: 40 },
    noFloor: true,
    modes: [{ id: 'aligned', label: 'Aligned' }, { id: 'offset', label: 'Offset' }],
    setMode(id) { mode = id; build(); },
    update(dt) { a += dt * 2.0; mot.rotation.z = -a; blo.rotation.z = -a * 100 / 225; },
    settle() {},
    info: {},
  };
}
