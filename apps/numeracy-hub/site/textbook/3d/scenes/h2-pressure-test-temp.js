// A copper line set under a nitrogen standing pressure test, in the afternoon sun. 1 unit = 1 m.
// Tight mode: the gauge has risen with the pipe temperature to the corrected 1585 kPa, so the test holds.
// Leak mode: the gauge reads only 1520 kPa, 65 kPa below the corrected value, and soap bubbles grow at a flare joint.
// Pressures and temperatures are illustrative.

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();

  const pts = [V(-1.2, 0.3, 0), V(1.0, 0.3, 0), V(1.0, 0.9, 0), V(-1.2, 0.9, 0)];
  scene.add(P.tube([pts[0], pts[1], pts[2], pts[3]], 0.02, m.copperWarm, { bend: 0.08 }));
  // gauge on a short stub
  scene.add(P.tube([V(-1.2, 0.9, 0), V(-1.2, 1.15, 0)], 0.012, m.brass));
  const face = P.cyl(0.13, 0.04, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }), 40); face.rotation.x = Math.PI / 2; face.position.set(-1.2, 1.3, 0.02); scene.add(face);
  const rim = P.cyl(0.14, 0.03, m.chrome, 40); rim.rotation.x = Math.PI / 2; rim.position.set(-1.2, 1.3, 0); scene.add(rim);
  const needle = P.box(0.11, 0.008, 0.006, new THREE.MeshStandardMaterial({ color: 0xd2181f }), 0.002); needle.position.set(-1.2, 1.3, 0.05); scene.add(needle);
  const reading = ctx.label('', V(-0.8, 1.45, 0.1), { cls: 'lo' });
  // nitrogen cylinder valve closed, sun
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 16), new THREE.MeshStandardMaterial({ color: 0xffbc00, emissive: 0xffaa00, emissiveIntensity: 1 })); sun.position.set(1.4, 1.6, -0.4); scene.add(sun);
  ctx.label('Afternoon: pipe at 25°C (set at 1500 kPa at 10°C)', V(0.9, 1.9, 0));
  // flare joint with bubbles
  const joint = P.box(0.07, 0.07, 0.07, m.brass, 0.01); joint.position.set(0.3, 0.3, 0); scene.add(joint);
  const bubMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, roughness: 0.05, clearcoat: 1 });
  const bubbles = [];
  for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 8), bubMat); scene.add(b); bubbles.push(b); }
  const jointLab = ctx.label('', V(0.3, 0.12, 0.1), { cls: 'hi' });

  let mode = 'tight', t = 0;
  const draw = () => {
    const leak = mode === 'leak';
    const kpa = leak ? 1520 : 1585;
    needle.rotation.z = Math.PI * 0.75 - (kpa / 2500) * Math.PI * 1.5;
    reading.setText(leak ? 'Gauge 1520 kPa: 65 kPa below the corrected 1585' : 'Gauge 1585 kPa: equal to the corrected value, the test holds');
    jointLab.setText(leak ? 'Soap bubbles at the flare joint' : 'Flare joint, soap test clean');
    bubbles.forEach(b => (b.visible = leak));
  };
  draw();

  return {
    camera: { pos: [0, 1.1, 3.6], target: [0, 0.85, 0], fov: 42 },
    noFloor: true,
    modes: [{ id: 'tight', label: 'Test holds' }, { id: 'leak', label: 'Leak' }],
    setMode(id) { mode = id; draw(); },
    update(dt) {
      t += dt;
      bubbles.forEach((b, i) => { const a = i * 0.9 + t * 0.6; b.position.set(0.3 + Math.cos(a) * 0.045, 0.3 + Math.sin(a) * 0.045, 0.045); b.scale.setScalar(0.6 + ((t * 0.5 + i * 0.3) % 1)); });
    },
    settle() {},
    info: {},
  };
}
