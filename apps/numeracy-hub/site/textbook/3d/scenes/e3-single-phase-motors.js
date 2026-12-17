// Why a single phase motor needs a start winding.
// A stator with a run winding (vertical poles) and a start winding (horizontal poles, 90° away)
// around a squirrel cage rotor. The arrow is the stator magnetic field.
// Run winding only: the field pulses up and down but never turns, so a stopped rotor stays stopped.
// Run and start windings, with the start current shifted in time: the field rotates and drags the rotor.
// Running: the centrifugal switch has opened the start winding. Once turning, the rotor keeps turning.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const phys = o => new THREE.MeshPhysicalMaterial(o);
  const m = P.mats();
  const g = new THREE.Group(); g.position.y = 0.4; scene.add(g);

  // stator ring with four poles
  const lam = phys({ color: 0x6b7077, metalness: 0.75, roughness: 0.42 });
  g.add(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.04, 24, 96), lam));
  const pole = (a, mat, thick, label) => {
    const p = new THREE.Group(); p.rotation.z = a; g.add(p);
    const shoe = P.box(0.07, 0.13, 0.12, lam, 0.006); shoe.position.y = 0.22; p.add(shoe);
    const pts = []; const n = 10 * 30;
    for (let i = 0; i <= n; i++) { const t = i / 30 * Math.PI * 2; pts.push(V(Math.cos(t) * 0.06, 0.18 + i / n * 0.08, Math.sin(t) * 0.075)); }
    p.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, thick, 8), mat));
    return p;
  };
  const runMat = phys({ color: 0x9a4a22, metalness: 0.85, roughness: 0.3, emissive: 0x000000 });
  const startMat = phys({ color: 0xd08a48, metalness: 0.85, roughness: 0.3, emissive: 0x000000 });
  [0, Math.PI].forEach(a => pole(a, runMat, 0.007));
  [Math.PI / 2, -Math.PI / 2].forEach(a => pole(a, startMat, 0.0035));
  ctx.label('Run winding', V(0.12, 0.4 + 0.33, 0.08));
  ctx.label('Start winding', V(0.38, 0.4 + 0.08, 0.08));

  // squirrel cage rotor
  const rotor = new THREE.Group(); g.add(rotor);
  const core = P.cyl(0.11, 0.14, phys({ color: 0x8a8f96, metalness: 0.8, roughness: 0.4 }), 48); core.rotation.x = Math.PI / 2; rotor.add(core);
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; const bar = P.cyl(0.008, 0.16, m.alu, 10); bar.rotation.x = Math.PI / 2; bar.position.set(Math.cos(a) * 0.114, Math.sin(a) * 0.114, 0); rotor.add(bar); }
  for (const z of [-0.08, 0.08]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.114, 0.01, 10, 48), m.alu); ring.position.z = z; rotor.add(ring); }
  const stripe = P.box(0.02, 0.1, 0.004, m.yellowPaint, 0.002); stripe.position.set(0, 0.05, 0.081); rotor.add(stripe);

  // field arrow
  const arrow = new THREE.Group(); arrow.position.z = 0.13; g.add(arrow);
  const am = new THREE.MeshStandardMaterial({ color: 0x2f8bff, emissive: 0x1f6bff, emissiveIntensity: 0.8, roughness: 0.4 });
  const shaft = P.cyl(0.012, 1, am, 16); arrow.add(shaft);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.06, 24), am); arrow.add(head);
  const setArrow = (x, y) => {
    const len = Math.hypot(x, y); arrow.visible = len > 0.01;
    arrow.rotation.z = Math.atan2(y, x) - Math.PI / 2;
    shaft.scale.y = Math.max(0.001, len * 0.2); shaft.position.y = len * 0.1; head.position.y = len * 0.2 + 0.03;
  };
  const st = ctx.label('', V(0, 0.02, 0.1), { cls: 'hi' });
  ctx.label('Stator field', V(-0.2, 0.62, 0.15), { cls: 'lo' });

  let mode = 'split', t = 0, w = 0;
  const texts = {
    run: 'Run winding only: the field pulses up and down but never turns. A stopped rotor just hums.',
    split: 'Run and start windings: the start current is shifted in time, so the field rotates and drags the rotor around.',
    running: 'Running: the centrifugal switch has opened the start winding. The turning rotor keeps the motor running.',
  };
  const apply = () => { st.setText(texts[mode]); if (mode === 'run') w = 0; startMat.color.setHex(mode === 'running' ? 0x6a4a30 : 0xd08a48); };
  apply();

  return {
    camera: { pos: [0.0, 0.45, 1.25], target: [0, 0.38, 0], fov: 40 },
    noFloor: true,
    modes: [{ id: 'run', label: 'Run winding only' }, { id: 'split', label: 'Starting' }, { id: 'running', label: 'Running' }],
    setMode(id) { mode = id; apply(); },
    legend: [[0x2f8bff, 'Stator magnetic field']],
    update(dt) {
      t += dt;
      const ph = t * 2.2;
      const iRun = Math.cos(ph), iStart = mode === 'split' ? Math.cos(ph - Math.PI / 2) : 0;
      setArrow(iStart, iRun);
      runMat.emissive.setRGB(Math.abs(iRun) * 0.22, Math.abs(iRun) * 0.08, 0);
      startMat.emissive.setRGB(Math.abs(iStart) * 0.22, Math.abs(iStart) * 0.08, 0);
      const target = mode === 'run' ? 0 : 2.0;
      w += (target - w) * Math.min(1, dt * (mode === 'run' ? 3 : 0.8));
      rotor.rotation.z -= w * dt;
    },
    settle() { w = mode === 'run' ? 0 : 2.0; },
    info: {},
  };
}
