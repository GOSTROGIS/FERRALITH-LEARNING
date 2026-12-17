// A 120 V AC relay coil on a laminated core with a moving armature. 1 unit = 1 m, drawn larger than life.
// Pickup: the armature is open, the air gap is large, XL is low and the coil draws its high pull in current.
// Sealed: the gap closes, XL rises and the current falls to the holding value, about 0.11 A for the illustrative 3 H coil.
// DC: the same coil on 120 V DC has only its 40 ohm resistance to limit current, 3 A, and overheats. Values are illustrative.

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();

  const core = new THREE.Group(); scene.add(core);
  const lam = m.charcoal;
  const back = P.box(0.06, 0.3, 0.12, lam, 0.006); back.position.set(-0.15, 0, 0); core.add(back);
  for (const y of [-0.12, 0, 0.12]) { const leg = P.box(0.24, 0.06, 0.12, lam, 0.006); leg.position.set(-0.03, y, 0); core.add(leg); }
  const heat = new THREE.MeshStandardMaterial({ color: 0xb87333, metalness: 0.5, roughness: 0.35, emissive: 0xff2a00, emissiveIntensity: 0 });
  const coil = P.cyl(0.055, 0.16, heat, 40); coil.rotation.z = Math.PI / 2; coil.position.set(-0.03, 0, 0); core.add(coil);
  const arm = P.box(0.05, 0.3, 0.12, m.steel, 0.006); scene.add(arm);
  ctx.label('Laminated core and coil', V(-0.1, 0.24, 0.08));
  ctx.label('Armature', V(0.2, 0.24, 0.08));
  const amps = ctx.label('', V(0.05, -0.27, 0.1), { cls: 'lo' });
  const note = ctx.label('', V(0.05, -0.36, 0.1), { cls: 'hi' });

  let mode = 'sealed';
  const draw = () => {
    const open = mode === 'pickup';
    arm.position.set(open ? 0.2 : 0.115, 0, 0);
    heat.emissiveIntensity = mode === 'dc' ? 0.9 : 0;
    amps.setText(mode === 'dc' ? '120 V DC: I = 120 ÷ 40 = 3 A' : open ? '120 V AC, armature open: large air gap, low XL, high current' : '120 V AC, sealed: XL about 1131 Ω, I about 0.11 A');
    note.setText(mode === 'dc' ? 'No reactance on DC: the coil overheats' : open ? 'The pull in current falls as the armature closes' : 'Holding current is low while the armature stays sealed');
  };
  draw();

  return {
    camera: { pos: [0.05, 0.08, 1.1], target: [0.05, -0.04, 0], fov: 40 },
    noFloor: true,
    modes: [{ id: 'pickup', label: 'Armature open' }, { id: 'sealed', label: 'Sealed' }, { id: 'dc', label: 'On DC' }],
    setMode(id) { mode = id; draw(); },
    update() {},
    settle() {},
    info: {},
  };
}
