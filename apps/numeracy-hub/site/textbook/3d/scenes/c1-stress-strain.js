// A 400 kg air handler hung from a slab on 10 mm threaded rods. Full scale, 1 unit = 1 m.
// Four rods mode: each rod carries 981 N, a tensile stress of about 12.5 MPa.
// Two rods mode: with two rods left out, each carries 1962 N and the stress doubles to about 25 MPa. Values are illustrative.

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const phys = o => new THREE.MeshPhysicalMaterial(o);

  const slab = P.box(2.6, 0.2, 1.6, phys({ color: 0xb8b2aa, roughness: 0.9 }), 0.02); slab.position.set(0, 2.1, 0); scene.add(slab);
  const ahu = P.box(1.6, 0.6, 0.9, phys({ color: 0xe8e4da, roughness: 0.5, clearcoat: 0.3 }), 0.03); ahu.position.set(0, 0.9, 0); scene.add(ahu);
  const coil = P.box(0.5, 0.4, 0.02, m.charcoal, 0.01); coil.position.set(-0.4, 0.9, 0.46); scene.add(coil);
  ctx.label('Air handler, 400 kg', V(0, 1.35, 0.5));
  const rodMat = new THREE.MeshStandardMaterial({ color: 0xa8adb3, metalness: 0.7, roughness: 0.35, emissive: 0xd2181f, emissiveIntensity: 0 });
  const rods = [];
  for (const [x, z] of [[-0.7, -0.35], [0.7, -0.35], [-0.7, 0.35], [0.7, 0.35]]) {
    const r = P.cyl(0.005, 0.8, rodMat, 12); r.position.set(x, 1.6, z); scene.add(r);
    const nut = P.box(0.03, 0.02, 0.03, m.steel, 0.003); nut.position.set(x, 1.21, z); scene.add(nut);
    rods.push([r, nut]);
  }
  const readout = ctx.label('', V(0, 0.35, 0.5), { cls: 'lo' });
  const note = ctx.label('', V(0, 0.2, 0.5), { cls: 'hi' });

  let mode = 'four';
  const draw = () => {
    const two = mode === 'two';
    rods.forEach(([r, n], i) => { const on = !two || i === 0 || i === 3; r.visible = n.visible = on; });
    rodMat.emissiveIntensity = two ? 0.35 : 0;
    readout.setText(two ? 'Two rods: 1962 N each, stress about 25 MPa' : 'Four rods: 981 N each, stress about 12.5 MPa');
    note.setText(two ? 'Half the rods, double the stress in each' : 'Stress = load ÷ area = 981 ÷ 78.5 mm²');
  };
  draw();

  return {
    camera: { pos: [1.8, 1.7, 3.6], target: [0, 1.1, 0], fov: 42 },
    noFloor: true,
    modes: [{ id: 'four', label: 'Four rods' }, { id: 'two', label: 'Two rods' }],
    setMode(id) { mode = id; draw(); },
    update() {},
    settle() {},
    info: {},
  };
}
