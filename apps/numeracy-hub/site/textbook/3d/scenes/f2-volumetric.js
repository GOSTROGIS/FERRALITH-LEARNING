// A single compressor cylinder running. On each downstroke the clearance gas re-expands first,
// and the suction valve opens only after that. The bar on the right shows the part of the stroke that draws in vapour.
// Opening points are illustrative: earlier at a low compression ratio, later at a high one.

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();

  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.5, 40, 1, true),
    new THREE.MeshPhysicalMaterial({ color: 0xb8c0c8, transparent: true, opacity: 0.25, metalness: 0.4, roughness: 0.3, side: THREE.DoubleSide }));
  cyl.position.set(-0.25, 0.32, 0); scene.add(cyl);
  const head = P.box(0.3, 0.03, 0.3, m.steel, 0.006); head.position.set(-0.25, 0.585, 0); scene.add(head);
  const piston = P.cyl(0.115, 0.08, m.steel, 40); scene.add(piston);
  const rod = P.cyl(0.015, 0.3, m.charcoal, 16); scene.add(rod);
  const gasMat = new THREE.MeshStandardMaterial({ color: 0x7cc4ff, transparent: true, opacity: 0.5 });
  const gas = new THREE.Mesh(new THREE.CylinderGeometry(0.113, 0.113, 1, 32), gasMat); scene.add(gas);
  const vMat = new THREE.MeshStandardMaterial({ color: 0x203050, emissive: 0x2f62d8, emissiveIntensity: 0 });
  const valve = P.box(0.06, 0.012, 0.06, vMat, 0.003); valve.position.set(-0.31, 0.565, 0); scene.add(valve);
  ctx.label('Suction valve', V(-0.42, 0.64, 0.05));
  const vLab = ctx.label('', V(-0.25, 0.02, 0.1), { cls: 'lo' });

  // stroke bar
  const barBg = P.box(0.06, 0.42, 0.02, new THREE.MeshStandardMaterial({ color: 0xd9d4ce }), 0.004); barBg.position.set(0.25, 0.32, 0); scene.add(barBg);
  const fillMat = new THREE.MeshStandardMaterial({ color: 0x2f62d8 });
  const fill = P.box(0.062, 1, 0.024, fillMat, 0.002); scene.add(fill);
  const veLab = ctx.label('', V(0.45, 0.32, 0.03), { cls: 'hi' });
  ctx.label('Top of stroke', V(0.42, 0.54, 0.03)); ctx.label('Bottom', V(0.38, 0.1, 0.03));

  const TOP = 0.5, BOT = 0.14;
  let open = 0.15, t = 0.3;
  const setMode = id => {
    open = id === 'low' ? 0.15 : 0.35;
    fillMat.color.setHex(id === 'low' ? 0x2f62d8 : 0xd2181f);
    const h = 0.42 * (1 - open);
    fill.scale.y = h; fill.position.set(0.25, 0.11 + h / 2, 0.002);
    veLab.setText('Vapour drawn in over about ' + Math.round((1 - open) * 100) + ' % of the stroke');
  };
  const draw = () => {
    const ph = t % 1, down = ph < 0.5, s = down ? ph * 2 : 2 - ph * 2;
    const y = TOP - (TOP - BOT) * s;
    piston.position.set(-0.25, y, 0); rod.position.set(-0.25, y - 0.19, 0);
    const gh = 0.57 - (y + 0.04); gas.scale.y = Math.max(0.005, gh); gas.position.set(-0.25, y + 0.04 + gh / 2, 0);
    const isOpen = down && s > open;
    vMat.emissiveIntensity = isOpen ? 1.3 : 0; valve.position.y = isOpen ? 0.55 : 0.565;
    gasMat.opacity = down && !isOpen ? 0.75 : 0.45;
    vLab.setText(!down ? 'Upstroke: compressing' : isOpen ? 'Suction valve open: vapour entering' : 'Clearance gas re-expanding');
  };
  setMode('low'); draw();

  return {
    camera: { pos: [0.05, 0.34, 1.3], target: [0.05, 0.32, 0], fov: 40 },
    noFloor: true,
    modes: [{ id: 'low', label: 'Low compression ratio' }, { id: 'high', label: 'High compression ratio' }],
    setMode(id) { setMode(id); draw(); },
    update(dt) { t += dt * 0.35; draw(); },
    settle() { t = 0.32; draw(); },
    info: {},
  };
}
