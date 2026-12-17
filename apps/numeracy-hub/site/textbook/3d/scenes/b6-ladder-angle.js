// Setting an extension ladder, at full scale in metres, using the worked example: a roof edge 6 m up.
// At about 4 to 1 the foot goes 6 / 4 = 1.5 m out from the wall. The rails reach the edge after about 6.2 m and run on
// about 1 m past it for a handhold, so the ladder is extended to about 7.2 m. The fly section is raised on its rope,
// the rung locks seat, the top is tied off, the feet sit on firm level ground, and the climber faces the ladder with
// three points of contact. The other modes swing the foot in and out to show too steep and too shallow.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const ease = x => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));

  // ---------------------------------------------------------------- ground, wall, eave and gutter
  const grass = P.box(16, 0.1, 12, new THREE.MeshStandardMaterial({ color: 0x5e6e4e, roughness: 1 }), 0.02); grass.position.set(0, -0.05, 3); scene.add(grass);
  const pad = P.box(3.4, 0.08, 4.6, new THREE.MeshStandardMaterial({ color: 0xb2aea6, roughness: 0.9 }), 0.02); pad.position.set(0, 0.04, 2.0); scene.add(pad);
  const EDGE = 6.0;                                                  // height of the roof edge
  const wall = new THREE.Group(); scene.add(wall);
  const siding = new THREE.MeshPhysicalMaterial({ color: 0xd8d2c4, roughness: 0.8 });
  for (let i = 0; i < 30; i++) { const b = P.box(9, 0.2, 0.03, siding, 0.004); b.position.set(0, 0.1 + i * 0.198, -0.015 - (i % 2) * 0.004); b.rotation.x = -0.04; wall.add(b); }
  const trim = new THREE.MeshPhysicalMaterial({ color: 0xf3efe6, roughness: 0.6 });
  const fascia = P.box(9, 0.25, 0.05, trim, 0.01); fascia.position.set(0, EDGE - 0.02, 0.42); wall.add(fascia);
  const soffit = P.box(9, 0.03, 0.45, trim, 0.005); soffit.position.set(0, EDGE - 0.14, 0.2); wall.add(soffit);
  const roof = P.box(9, 0.08, 3.4, new THREE.MeshStandardMaterial({ color: 0x3c3f44, roughness: 0.85 }), 0.01); roof.position.set(0, EDGE + 0.62, -1.15); roof.rotation.x = 0.4; wall.add(roof);
  const gutterShape = new THREE.Shape(); gutterShape.moveTo(0, 0); gutterShape.lineTo(0.13, 0); gutterShape.quadraticCurveTo(0.15, 0.06, 0.15, 0.13); gutterShape.lineTo(0.13, 0.13); gutterShape.quadraticCurveTo(0.13, 0.04, 0.0, 0.02); gutterShape.closePath();
  const gutter = new THREE.Mesh(new THREE.ExtrudeGeometry(gutterShape, { depth: 9, bevelEnabled: false }), trim); gutter.rotation.y = Math.PI / 2; gutter.position.set(-4.5, EDGE - 0.12, 0.45); wall.add(gutter);
  const REST = V(0, EDGE + 0.01, 0.6);                                // where the rails bear on the gutter edge

  // ---------------------------------------------------------------- the extension ladder
  const alu = new THREE.MeshPhysicalMaterial({ color: 0xc9ced3, metalness: 0.9, roughness: 0.3 });
  const LAD = new THREE.Group(); scene.add(LAD);                     // local y runs up the ladder, z toward the climber
  const section = (len, half, z) => {
    const g = new THREE.Group(); g.position.z = z;
    [-1, 1].forEach(s => { const rail = P.box(0.028, len, 0.085, alu, 0.004); rail.position.set(s * half, len / 2, 0); g.add(rail); });
    for (let y = 0.3; y < len - 0.1; y += 0.3) { const rung = P.cyl(0.017, half * 2, alu, 12); rung.rotation.z = Math.PI / 2; rung.position.set(0, y, 0); g.add(rung); }
    return g;
  };
  const BASE = 4.2, FLY = 4.2;
  const base = section(BASE, 0.22, 0); LAD.add(base);
  const fly = section(FLY, 0.18, 0.09); LAD.add(fly);
  const yellow = new THREE.MeshPhysicalMaterial({ color: 0xffbc00, roughness: 0.4, clearcoat: 0.5 });
  [-1, 1].forEach(s => { const lockG = P.box(0.07, 0.12, 0.05, yellow, 0.01); lockG.position.set(s * 0.18, 0.35, -0.05); fly.add(lockG); });
  [-1, 1].forEach(s => { const guide = P.box(0.05, 0.08, 0.13, m.charcoal, 0.01); guide.position.set(s * 0.22, BASE - 0.1, 0.045); base.add(guide); });
  const shoe = new THREE.MeshPhysicalMaterial({ color: 0x1c1d20, roughness: 0.85 });
  [-1, 1].forEach(s => { const f = P.box(0.09, 0.05, 0.16, shoe, 0.012); f.position.set(s * 0.22, 0.02, 0.01); base.add(f); });
  const pulley = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 10, 24), m.chrome); pulley.rotation.y = Math.PI / 2; pulley.position.set(0, BASE - 0.25, -0.02); base.add(pulley);
  const ropeM = new THREE.MeshStandardMaterial({ color: 0xd2a44a, roughness: 0.9 });
  const rope = new THREE.Mesh(new THREE.BufferGeometry(), ropeM); LAD.add(rope);
  const strap = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0xd2181f, roughness: 0.6 })); scene.add(strap);
  const eye = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 8, 16), m.chrome); eye.position.set(0.45, EDGE - 0.02, 0.46); scene.add(eye);

  // the climber, facing the ladder, two hands and one foot on it
  const skin = new THREE.MeshPhysicalMaterial({ color: 0x9aa3ab, roughness: 0.6 });
  const vest = new THREE.MeshPhysicalMaterial({ color: 0xffbc00, roughness: 0.6 });
  const climber = new THREE.Group(); LAD.add(climber);
  const limb = (a, b, r, mat = skin) => { const d = b.clone().sub(a), c = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.01, d.length() - 2 * r), 6, 12), mat); c.position.copy(a).add(b).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); climber.add(c); return c; };
  { const Z = 0.42, y0 = 2.4;                                         // in ladder coordinates
    const hip = V(0, y0 + 0.95, Z), neck = V(0, y0 + 1.55, Z - 0.05);
    limb(hip, neck, 0.17, vest);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 14), skin); head.position.set(0, y0 + 1.75, Z - 0.06); climber.add(head);
    const hat = new THREE.Mesh(new THREE.SphereGeometry(0.135, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), yellow); hat.position.copy(head.position).add(V(0, 0.02, 0)); climber.add(hat);
    [-1, 1].forEach(s => { limb(V(s * 0.2, y0 + 1.5, Z - 0.03), V(s * 0.2, y0 + 1.95, 0.08), 0.05); });
    limb(V(-0.1, y0 + 0.95, Z), V(-0.12, y0 + 0.62, Z - 0.05), 0.065); limb(V(-0.12, y0 + 0.62, Z - 0.05), V(-0.12, y0 + 0.3, 0.12), 0.055);
    limb(V(0.1, y0 + 0.95, Z), V(0.12, y0 + 0.9, Z - 0.1), 0.065); limb(V(0.12, y0 + 0.9, Z - 0.1), V(0.12, y0 + 0.62, 0.12), 0.055);
  }

  // ---------------------------------------------------------------- the 4 to 1 overlay
  const gold = new THREE.MeshBasicMaterial({ color: 0xffbc00 }), red = new THREE.MeshBasicMaterial({ color: 0xd2181f });
  const seg = mat => { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 10), mat); scene.add(s); return s; };
  const setSeg = (s, a, b) => { const d = b.clone().sub(a); s.position.copy(a).add(b).multiplyScalar(0.5); s.scale.set(1, d.length(), 1); s.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); };
  const runSeg = seg(gold), riseSeg = seg(gold), extSeg = seg(red);
  const Lb = (t, p, cls) => ctx.label(t, V(...p), cls ? { cls } : {});
  const runLab = Lb('', [0, 0, 0], 'hi'), riseLab = Lb('', [0, 0, 0], 'hi'), extLab = Lb('', [0, 0, 0], 'lo');
  const angLab = Lb('', [0, 0, 0]);
  const state = Lb('', [0, 8.2, 2.0], 'hi');
  const tieLab = Lb('tie off the top', [0.9, EDGE + 0.2, 0.6]);
  const faceLab = Lb('face the ladder, three points of contact', [0.4, 4.8, 2.2]);
  const footLab = Lb('feet on firm, level ground', [1.0, 0.25, 2.2], 'lo');

  // ---------------------------------------------------------------- pose: foot distance, extension, rope
  const LEN = 7.2;
  let mode = 'set', tt = 0, t0 = 0;
  const MODES = { set: 1.5, steep: 0.55, shallow: 3.1 };
  const pose = () => {
    const c = (tt - t0 + 4.5) % 9;
    const out = MODES[mode];
    const foot = V(0, 0.08, REST.z + out);
    const dir = REST.clone().sub(foot).normalize();
    LAD.position.copy(foot); LAD.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
    const reach = REST.distanceTo(foot);
    const raise = mode === 'set' ? ease((c - 0.5) / 2.5) : 1;
    const flyOff = (LEN - FLY) * (0.35 + 0.65 * raise);              // fly section rides up on the rope
    fly.position.y = flyOff;
    // rope from the fly's bottom rung, over the pulley, down to the climber's side of the base
    const rp = [V(0, flyOff + 0.3, 0.09), V(0, BASE - 0.21, 0.0), V(0, BASE - 0.29, -0.06), V(0.08, 1.2, -0.06), V(0.12, 0.5, 0.05)];
    rope.geometry.dispose(); rope.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rp), 60, 0.008, 6, false);
    const top = foot.clone().addScaledVector(dir, LEN);
    LAD.updateMatrixWorld(true);
    const railTop = fly.localToWorld(V(0.18, FLY - 0.6, 0));
    strap.geometry.dispose(); strap.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([railTop, railTop.clone().lerp(eye.position, 0.5).add(V(0, -0.05, 0)), eye.position.clone()]), 20, 0.012, 6, false);
    strap.visible = mode === 'set' && c > 3.2;
    climber.visible = mode === 'set';
    // overlay
    const base0 = V(0, 0.1, REST.z), up = V(0, REST.y, REST.z);
    setSeg(runSeg, base0, V(0, 0.1, foot.z)); setSeg(riseSeg, base0, up); setSeg(extSeg, REST, top);
    runLab.position.set(0.3, 0.35, (base0.z + foot.z) / 2); riseLab.position.set(0.3, REST.y / 2, REST.z - 0.1);
    extLab.position.copy(REST.clone().lerp(top, 0.6)).add(V(0.4, 0, 0));
    angLab.position.copy(foot).add(V(0.3, 1.3, -0.25));
    const ratio = REST.y / out, deg = Math.atan2(REST.y, out) * 180 / Math.PI, past = LEN - reach;
    runLab.setText(`${out.toFixed(2)} m out${mode === 'set' ? ' (1 unit)' : ''}`);
    riseLab.setText(`${REST.y.toFixed(1)} m up${mode === 'set' ? ' (4 units)' : ''}`);
    extLab.setText(`extends ${past.toFixed(1)} m past the landing`);
    angLab.setText(`${ratio.toFixed(1)} to 1, ${deg.toFixed(0)} degrees`);
    state.setText(mode === 'set' ? (c < 3 ? 'Raise the fly section until the ladder runs about 1 m past the edge' : 'About 4 to 1: foot 1.5 m out for a 6 m edge, ladder about 7.2 m')
      : mode === 'steep' ? 'Too steep: the ladder can tip back away from the wall' : 'Too shallow: the foot can kick out and the rails bend');
    footLab.visible = faceLab.visible = mode === 'set'; tieLab.visible = strap.visible;
  };
  const S = {
    camera: { pos: [15, 5.2, 7.6], target: [0, 3.5, 1.6], fov: 34 },
    minDistance: 1,
    modes: [{ id: 'set', label: 'About 4 to 1' }, { id: 'steep', label: 'Too steep' }, { id: 'shallow', label: 'Too shallow' }],
    setMode(id) { mode = id; t0 = tt; pose(); },
    phase(t) { tt = t; pose(); },
    update(dt) { tt += dt; pose(); },
    info: {},
  };
  pose();
  return S;
}
