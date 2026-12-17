// Keys, Level 1 C9. After the Millwright Level 1 Non-threaded Fasteners and Locking Devices module.
// Modes: square (a 2 in shaft with a 1/2 in square key, the hub slid along the shaft so the key shows
// half in the shaft keyseat and half in the hub keyway) and woodruff (a No. 1022 Woodruff key, 5/16 in wide
// and 2 3/4 in diameter, seated in its curved keyseat in a 4 in shaft drawn see-through). Drawn about 4 times full size.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const grp = new THREE.Group(); scene.add(grp);
  const notes = [];
  const note = (t, p, cls) => { const l = ctx.label(t, p, { cls }); notes.push(l); return l; };
  const IN = 0.0254 * 4, Y = 1.0;
  const R = 1 * IN, L = 9 * IN;
  const keyMat = new THREE.MeshStandardMaterial({ color: 0xd2181f, metalness: 0.4, roughness: 0.4 });
  const build = mode => {
    while (grp.children.length) grp.remove(grp.children[0]);
    notes.forEach(l => { l.visible = false; }); notes.length = 0;
    const glass = new THREE.MeshPhysicalMaterial({ color: 0xb8bdc2, metalness: 0.2, roughness: 0.3, transparent: true, opacity: 0.35, depthWrite: false });
    const SR = mode === 'square' ? R : 2 * IN;
    const shaft = P.cyl(SR, L, mode === 'square' ? m.steel : glass, 64); shaft.rotation.z = Math.PI / 2; shaft.position.set(0, Y, 0); grp.add(shaft);
    if (mode === 'square') {
      const W = 0.5 * IN, KL = 3 * IN;
      const key = P.box(KL, W, W, keyMat, 0.002); key.position.set(-0.5 * IN, Y + R, 0); grp.add(key);
      // hub: a ring with a keyway, slid to the right so the key shows
      const shape = new THREE.Shape(); shape.absarc(0, 0, 2.2 * IN, 0, Math.PI * 2, false);
      const hole = new THREE.Path(); hole.moveTo(R * Math.cos(1.4), R * Math.sin(1.4));
      hole.absarc(0, 0, R, 1.82, 1.32 + 2 * Math.PI, false);
      hole.lineTo(W / 2, R + W / 2); hole.lineTo(-W / 2, R + W / 2); hole.closePath();
      shape.holes.push(hole);
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 2.5 * IN, bevelEnabled: false, curveSegments: 48 });
      const hub = new THREE.Mesh(geo, m.charcoal); hub.rotation.y = Math.PI / 2; hub.position.set(1.4 * IN, Y, 1.25 * IN * 0); grp.add(hub);
      note('square key 1/2 in on a 2 in shaft (1/4 of the diameter)', V(-1.6 * IN, Y + R + 0.25, 0), 'hi');
      note('keyseat in the shaft', V(-2.2 * IN, Y + R - 0.05, 0.3), 'lo');
      note('keyway in the hub', V(2.2 * IN, Y + 2.4 * IN, 0), 'lo');
    } else {
      const W = 5 / 16 * IN, D = 2.75 * IN;
      const half = new THREE.Shape(); half.moveTo(-D / 2, 0); half.lineTo(D / 2, 0); half.absarc(0, 0, D / 2, 0, -Math.PI, true);
      const geo = new THREE.ExtrudeGeometry(half, { depth: W, bevelEnabled: false, curveSegments: 40 });
      const key = new THREE.Mesh(geo, keyMat); key.position.set(0, Y + SR + 0.2 * IN, -W / 2); grp.add(key);
      note('No. 1022 Woodruff key', V(-1.2 * IN, Y + SR + 0.3, 0), 'hi');
      note('10/32 = 5/16 in wide, 22/8 = 2 3/4 in diameter', V(-2.4 * IN, Y - SR - 0.1, 0.2), 'lo');
      note('most of the key sits in the shaft', V(1.6 * IN, Y + SR - 0.6 * IN, 0.4), 'lo');
    }
  };
  let mode = 'square';
  build(mode);
  return {
    camera: { pos: [0.55, 1.55, 1.6], target: [0, 1.05, 0], fov: 45 },
    modes: [{ id: 'square', label: 'Square key' }, { id: 'woodruff', label: 'Woodruff' }],
    setMode(id) { mode = id; build(mode); },
    update() {},
    settle() { build(mode); },
    info: {},
  };
}
