// Refrigerant cylinder on a charging scale, Level 1 C6. After PE 4th Class Part A Book 1 ch 33 (cylinder
// features and markings). The cylinder stands upright on its foot ring with the valve, relief valve and
// guard ring on top. Modes: features (each part labelled, the liquid level drawn inside a cutaway) and weigh
// (worked example 3, illustrative: gross 15.2 kg, tare 6.8 kg, so 8.4 kg inside, then 2.5 kg charged into a
// system through the hose and the scale counts down to 12.7 kg).
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const grp = new THREE.Group(); scene.add(grp);
  const notes = [];
  const note = (t, p, cls) => { const l = ctx.label(t, p, { cls }); notes.push(l); return l; };

  // scale
  const plat = P.box(0.9, 0.08, 0.9, m.charcoal, 0.01); plat.position.set(0, 0.04, 0); grp.add(plat);
  const disp = P.box(0.34, 0.16, 0.05, m.steel, 0.01); disp.position.set(0, 0.12, 0.48); grp.add(disp);
  const B = 0.1;                                   // cylinder base height
  // foot ring
  const foot = P.cyl(0.26, 0.12, m.charcoal, 48); foot.position.set(0, B + 0.06, 0); grp.add(foot);
  // shell, cut away on the front so the liquid shows
  const shellMat = m.bluePaint.clone(); shellMat.side = THREE.DoubleSide;
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.0, 48, 1, true, Math.PI * 0.15, Math.PI * 1.7), shellMat);
  shell.position.set(0, B + 0.62, 0); grp.add(shell);
  const domeG = new THREE.SphereGeometry(0.3, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  const dome = new THREE.Mesh(domeG, m.bluePaint); dome.scale.y = 0.5; dome.position.set(0, B + 1.12, 0); grp.add(dome);
  const liqMat = new THREE.MeshStandardMaterial({ color: 0x99c8ee, transparent: true, opacity: 0.85 });
  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.285, 1, 48), liqMat); grp.add(liquid);
  const setLevel = h => { liquid.scale.y = h; liquid.position.set(0, B + 0.12 + h / 2, 0); };
  // valve, outlet, relief valve and guard ring
  const valve = P.cyl(0.05, 0.16, m.yellowPaint, 16); valve.position.set(0, B + 1.33, 0); grp.add(valve);
  const outlet = P.cyl(0.025, 0.12, m.yellowPaint, 12); outlet.rotation.z = Math.PI / 2; outlet.position.set(0.1, B + 1.36, 0); grp.add(outlet);
  const relief = P.cyl(0.025, 0.08, m.redPaint, 12); relief.rotation.z = Math.PI / 2; relief.position.set(-0.09, B + 1.36, 0); grp.add(relief);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.02, 10, 48), m.steel); ring.rotation.x = Math.PI / 2; ring.position.set(0, B + 1.46, 0); grp.add(ring);
  [0, Math.PI].forEach(a => {
    const post = P.cyl(0.018, 0.22, m.steel, 8); post.position.set(0.17 * Math.cos(a), B + 1.35, 0.17 * Math.sin(a)); grp.add(post);
  });
  // charging hose
  const hose = P.tube([V(0.16, B + 1.36, 0), V(0.45, B + 1.4, 0), V(0.75, B + 0.9, 0), V(0.95, 0.1, 0)], 0.018, m.charcoal, { bend: 0.15 });
  grp.add(hose);

  let mode = 'features', t = 0;
  let reading = null;
  const show = () => {
    notes.forEach(l => { l.visible = false; }); notes.length = 0;
    hose.visible = mode === 'weigh';
    if (mode === 'features') {
      setLevel(0.55);
      note('guard ring protects the valve', V(-0.6, B + 1.5, 0), 'lo');
      note('cylinder valve', V(0.5, B + 1.45, 0), 'lo');
      note('relief valve, in the vapour space', V(-0.7, B + 1.3, 0), 'hi');
      note('vapour', V(0, B + 0.92, 0.32), 'lo');
      note('liquid', V(0, B + 0.4, 0.32), 'lo');
      note('foot ring', V(0.55, B + 0.06, 0), 'lo');
      note('TW 6.8 kg stamped on the shoulder', V(0.65, B + 1.1, 0), 'lo');
    } else {
      note('tare weight TW 6.8 kg', V(-0.7, B + 1.1, 0), 'lo');
      reading = note('', V(0, 0.32, 0.5), 'hi');
      note('charged so far is the drop in the reading', V(0.9, 0.55, 0), 'lo');
    }
  };
  const weigh = f => {                        // f from 0 to 1 over the charge
    const gross = 15.2 - 2.5 * f, inside = gross - 6.8;
    setLevel(0.85 * inside / 8.4);
    if (reading) reading.setText(`scale ${gross.toFixed(1)} kg, ${inside.toFixed(1)} kg inside, ${(2.5 * f).toFixed(1)} kg charged`);
  };
  show();
  return {
    camera: { pos: [1.7, 1.6, 2.6], target: [0.1, 0.75, 0], fov: 42 },
    modes: [{ id: 'features', label: 'Features' }, { id: 'weigh', label: 'Weigh and charge' }],
    setMode(id) { mode = id; t = 0; show(); if (mode === 'weigh') weigh(0); },
    update(dt) {
      if (mode !== 'weigh') return;
      t += dt || 0.016;
      weigh(Math.min(1, (t % 10) / 8));
    },
    settle() { if (mode === 'weigh') weigh(1); },
    info: {},
  };
}
