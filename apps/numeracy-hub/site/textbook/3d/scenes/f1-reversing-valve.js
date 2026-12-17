// A 4-way reversing valve with a see-through body. The slide connects the discharge port to one coil
// and the suction port to the other. Stuck mode shows the slide hung at mid-stroke, so hot gas leaks into suction.
// Tube colours show hot (red) and cold (blue) lines. Temperatures are illustrative.

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const hot = new THREE.MeshStandardMaterial({ color: 0xd2181f, roughness: 0.4, metalness: 0.4 });
  const cold = new THREE.MeshStandardMaterial({ color: 0x2f62d8, roughness: 0.4, metalness: 0.4 });
  const warm = new THREE.MeshStandardMaterial({ color: 0xe8862a, roughness: 0.4, metalness: 0.4 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.56, 40, 1, true),
    new THREE.MeshPhysicalMaterial({ color: 0xc8a070, transparent: true, opacity: 0.25, metalness: 0.5, roughness: 0.3, side: THREE.DoubleSide }));
  body.rotation.z = Math.PI / 2; body.position.set(0, 0.32, 0); scene.add(body);
  const slide = P.box(0.22, 0.05, 0.1, m.charcoal, 0.02); slide.position.set(0, 0.29, 0); scene.add(slide);
  ctx.label('Slide', V(0, 0.24, 0.12));

  const tube = (pts, mat) => { const t = P.tube(pts, 0.016, mat, { bend: 0.03 }); scene.add(t); return t; };
  const tubes = {
    dis: tube([V(0, 0.4), V(0, 0.62)], hot),
    ind: tube([V(-0.16, 0.24), V(-0.16, 0.02)], hot),
    suc: tube([V(0, 0.24), V(0, 0.02)], cold),
    out: tube([V(0.16, 0.24), V(0.16, 0.02)], cold),
  };
  ctx.label('Discharge from compressor', V(0, 0.68, 0.03));
  const L = {
    ind: ctx.label('', V(-0.16, -0.04, 0.03)),
    suc: ctx.label('', V(0, -0.1, 0.03)),
    out: ctx.label('', V(0.16, -0.04, 0.03)),
  };
  const note = ctx.label('', V(0.48, 0.45, 0.03), { cls: 'lo' });

  const set = mode => {
    if (mode === 'heat') {
      slide.position.x = 0.08;
      tubes.ind.material = hot; tubes.suc.material = cold; tubes.out.material = cold;
      L.ind.setText('Indoor coil 70 °C'); L.suc.setText('Suction 4 °C'); L.out.setText('Outdoor coil 2 °C');
      note.setText('Heating: discharge to indoor coil');
    } else if (mode === 'cool') {
      slide.position.x = -0.08;
      tubes.ind.material = cold; tubes.suc.material = cold; tubes.out.material = hot;
      L.ind.setText('Indoor coil 8 °C'); L.suc.setText('Suction 10 °C'); L.out.setText('Outdoor coil 70 °C');
      note.setText('Cooling: discharge to outdoor coil');
    } else {
      slide.position.x = 0.03;
      tubes.ind.material = hot; tubes.suc.material = warm; tubes.out.material = cold;
      L.ind.setText('Indoor coil 66 °C'); L.suc.setText('Suction 26 °C'); L.out.setText('Outdoor coil 2 °C');
      note.setText('Stuck mid-stroke: hot gas leaks into suction');
    }
  };
  set('heat');

  return {
    camera: { pos: [0.12, 0.3, 1.2], target: [0.12, 0.3, 0], fov: 40 },
    noFloor: true,
    modes: [{ id: 'heat', label: 'Heating' }, { id: 'cool', label: 'Cooling' }, { id: 'stuck', label: 'Stuck mid-stroke' }],
    setMode(id) { set(id); },
    update() {},
    settle() {},
    info: {},
  };
}
