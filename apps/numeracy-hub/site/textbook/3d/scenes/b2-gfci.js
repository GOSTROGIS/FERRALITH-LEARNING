// How a GFCI protects you, inside an inline GFCI with a clear case. Hot and neutral both pass through one toroid core. While
// the current going out on the hot equals the current coming back on the neutral, their fields cancel and the sensing
// coil sees nothing. When the drill's case becomes live and a person touches it, about 6 mA leaks through the person to
// ground and never comes back on the neutral: 5.000 A out, 4.994 A back. The core senses the difference, the solenoid
// fires, and both contacts open in a fraction of a second. The trip point is a difference of about 5 mA.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const floor = P.box(1.6, 0.03, 0.7, m.charcoal, 0.006); floor.position.y = 0.015; scene.add(floor);
  const wall = P.box(0.02, 0.7, 0.7, new THREE.MeshStandardMaterial({ color: 0xe9e5de, roughness: 0.9 }), 0.004); wall.position.set(-0.78, 0.36, 0); scene.add(wall);
  const plate = P.box(0.012, 0.11, 0.07, m.whitePlastic, 0.006); plate.position.set(-0.765, 0.3, 0); scene.add(plate);

  // ---------- the GFCI: a clear case, the toroid with hot and neutral through it, the sensing coil, solenoid and contacts
  const G = new THREE.Group(); G.position.set(-0.5, 0.3, 0); scene.add(G);
  const caseMat = new THREE.MeshPhysicalMaterial({ color: 0xf2f0ea, roughness: 0.15, transmission: 0.7, thickness: 0.01, transparent: true, opacity: 0.35, depthWrite: false });
  const shell = P.box(0.26, 0.12, 0.14, caseMat, 0.02); G.add(shell);
  const core = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.011, 20, 64), new THREE.MeshPhysicalMaterial({ color: 0x2b2d31, metalness: 0.3, roughness: 0.5, clearcoat: 0.4 })); core.rotation.y = Math.PI / 2; core.position.x = -0.04; G.add(core);
  const winding = []; for (let i = 0; i < 26; i++) { const a = -0.9 + i * 0.07; const w = new THREE.Mesh(new THREE.TorusGeometry(0.0125, 0.0012, 6, 16), m.copper); w.position.set(-0.04, Math.sin(a) * 0.03 + 0.0, Math.cos(a) * 0.03); w.rotation.set(a, Math.PI / 2, 0); w.rotation.order = 'YXZ'; G.add(w); winding.push(w); }
  const sol = P.cyl(0.014, 0.04, m.redPaint, 24); sol.rotation.z = Math.PI / 2; sol.position.set(0.04, -0.035, 0); G.add(sol);
  const plunger = P.cyl(0.005, 0.03, m.chrome, 12); plunger.rotation.z = Math.PI / 2; plunger.position.set(0.07, -0.035, 0); G.add(plunger);
  const contacts = [0.022, -0.022].map(z => { const fixed = P.box(0.012, 0.006, 0.012, m.brass, 0.001); fixed.position.set(0.08, 0.01, z); G.add(fixed); const arm = new THREE.Group(); arm.position.set(0.11, 0.022, z); G.add(arm); const bar = P.box(0.035, 0.004, 0.01, m.brass, 0.001); bar.position.x = -0.017; arm.add(bar); return arm; });
  const btnT = P.box(0.03, 0.012, 0.03, m.whitePlastic, 0.004); btnT.position.set(-0.06, 0.066, 0.02); G.add(btnT);
  const btnR = P.box(0.03, 0.012, 0.03, m.redPaint, 0.004); btnR.position.set(0.0, 0.066, 0.02); G.add(btnR);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.006, 12, 8), new THREE.MeshStandardMaterial({ color: 0x1d5e2c, emissive: 0x1d5e2c, emissiveIntensity: 1 })); led.position.set(0.07, 0.062, 0.03); G.add(led);
  // the two conductors: in from the plug, through the core, through the contacts, out to the cord
  const hotPath = [V(-0.77, 0.31, 0.022), V(-0.68, 0.31, 0.022), V(-0.62, 0.3, 0.022), V(-0.54, 0.3, 0.008), V(-0.5, 0.3, 0.008), V(-0.44, 0.31, 0.022), V(-0.42, 0.31, 0.022), V(-0.36, 0.3, 0.02), V(-0.26, 0.3, 0.02)];
  const neuPath = hotPath.map(p => V(p.x, p.y, -p.z));
  const wire = (pts, color) => { const c = new THREE.CatmullRomCurve3(pts); scene.add(new THREE.Mesh(new THREE.TubeGeometry(c, 120, 0.004, 10, false), new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, clearcoat: 0.4 }))); return c; };
  const cHot = wire(hotPath, 0x1a1a1a), cNeu = wire(neuPath, 0xf4f4f0);
  const plug = P.box(0.03, 0.05, 0.05, m.whitePlastic, 0.006); plug.position.set(-0.745, 0.3, 0); scene.add(plug);

  // ---------- the cord and the drill
  const cord = new THREE.CatmullRomCurve3([V(-0.36, 0.3, 0), V(-0.2, 0.2, 0.05), V(0.05, 0.08, 0.08), V(0.22, 0.1, 0.04), V(0.3, 0.26, 0.0)]);
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(cord, 100, 0.008, 12, false), new THREE.MeshPhysicalMaterial({ color: 0xf0b400, roughness: 0.5 })));
  const drill = new THREE.Group(); drill.position.set(0.34, 0.3, 0); scene.add(drill);
  const drillMat = new THREE.MeshPhysicalMaterial({ color: 0x2f3236, metalness: 0.5, roughness: 0.4, clearcoat: 0.4, emissive: 0xd2181f, emissiveIntensity: 0 });
  const bodyD = P.box(0.16, 0.06, 0.05, drillMat, 0.012); bodyD.position.set(0.08, 0.05, 0); drill.add(bodyD);
  const grip = P.box(0.04, 0.1, 0.045, drillMat, 0.01); grip.position.set(0.03, -0.02, 0); grip.rotation.z = 0.2; drill.add(grip);
  const chuck = P.cyl(0.016, 0.04, m.chrome, 20); chuck.rotation.z = Math.PI / 2; chuck.position.set(0.18, 0.05, 0); drill.add(chuck);
  const bit = P.cyl(0.003, 0.07, m.steel, 10); bit.rotation.z = Math.PI / 2; bit.position.set(0.23, 0.05, 0); drill.add(bit);

  // ---------- a person (simple mannequin) standing behind the drill on a wet floor, a hand on the grip
  const person = new THREE.Group(); person.position.set(0.3, 0.03, -0.24); scene.add(person);
  const skin = new THREE.MeshPhysicalMaterial({ color: 0x9aa3ab, roughness: 0.6 });
  const limb = (a, b, r) => { const d = b.clone().sub(a), c = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.001, d.length() - 2 * r), 8, 14), skin); c.position.copy(a).add(b).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); scene.add(c); return c; };
  const P0 = person.position, hip = P0.clone().add(V(0, 0.3, 0)), neck = P0.clone().add(V(0, 0.54, 0)), shoulder = P0.clone().add(V(0.0, 0.5, 0.05));
  limb(hip, neck, 0.04); limb(P0.clone().add(V(-0.03, 0.02, 0)), hip.clone().add(V(-0.03, 0, 0)), 0.02); limb(P0.clone().add(V(0.03, 0.02, 0)), hip.clone().add(V(0.03, 0, 0)), 0.02);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.045, 24, 16), skin); head.position.copy(neck).add(V(0, 0.07, 0)); scene.add(head);
  const gripPt = V(0.33, 0.27, 0.0);
  const elbow = shoulder.clone().lerp(gripPt, 0.5).add(V(0, -0.04, 0.02));
  const armA = limb(shoulder, elbow, 0.016), armB = limb(elbow, gripPt, 0.015);
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(0.14, 48), new THREE.MeshPhysicalMaterial({ color: 0x6fa8d6, roughness: 0.05, transparent: true, opacity: 0.6, clearcoat: 1 })); puddle.rotation.x = -Math.PI / 2; puddle.position.set(P0.x, 0.031, P0.z); scene.add(puddle);
  const leakPath = new THREE.CatmullRomCurve3([gripPt.clone(), elbow.clone(), shoulder.clone(), neck.clone().add(V(0, -0.1, 0)), hip.clone(), P0.clone().add(V(0.03, 0.12, 0)), P0.clone().add(V(0.03, 0.01, 0))]);
  const arm = { rotation: { z: 0 } };

  // ---------- current: dots on hot and neutral, and the leak through the person
  const dots = (n, color) => { const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0045, 8, 6), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.5 }), n); scene.add(mesh); return mesh; };
  const dHot = dots(24, 0xff7a1a), dNeu = dots(24, 0x7fb1ec), dLeak = dots(10, 0xd2181f), dCord = dots(20, 0xff7a1a);
  const fieldRings = [0, 1].map(i => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.045 + i * 0.012, 0.0012, 6, 48), new THREE.MeshBasicMaterial({ color: 0xd2181f, transparent: true, opacity: 0 })); r.rotation.y = Math.PI / 2; r.position.set(-0.54, 0.3, 0); scene.add(r); return r; });

  // ---------- labels
  const Lb = (t, p, cls) => ctx.label(t, V(...p), cls ? { cls } : {});
  const hotLab = Lb('', [-0.56, 0.42, 0.06]), neuLab = Lb('', [-0.56, 0.2, -0.06], 'lo'), diffLab = Lb('', [-0.5, 0.5, 0], 'hi');
  Lb('sensing core: hot and neutral both pass through it', [-0.6, 0.12, 0.08]);
  Lb('contacts', [-0.4, 0.38, 0.08]); Lb('trip solenoid', [-0.44, 0.22, 0.08]);
  const leakLab = Lb('6 mA leaking through a person to ground', [0.46, 0.66, -0.24], 'hi');
  const state = Lb('', [0, 0.72, 0], 'hi');

  let mode = 'fault', t0 = 0, tt = 0;
  const dummy = new THREE.Object3D();
  const place = (mesh, curve, n, t, speed, on, rev = false) => { for (let i = 0; i < n; i++) { let u = ((i / n) + t * speed) % 1; if (rev) u = 1 - u; dummy.position.copy(curve.getPointAt(u)); dummy.scale.setScalar(on ? 1 : 0.0001); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); } mesh.instanceMatrix.needsUpdate = true; };
  const pose = t => {
    const c = mode === 'fault' ? (t - t0 + 5.5) % 7 : 0;                    // a still lands inside the fault, before the trip
    const fault = mode === 'fault' && c > 1.5, tripped = mode === 'fault' && c > 3.6;   // the trip is slowed down here so it can be seen
    const flowing = !tripped;
    place(dHot, cHot, 24, t, 0.35, flowing); place(dNeu, cNeu, 24, t, 0.35, flowing, true); place(dCord, cord, 20, t, 0.35, flowing);
    place(dLeak, leakPath, 10, t, 0.6, fault && !tripped);
    drillMat.emissiveIntensity = fault && !tripped ? 0.35 : 0;
    arm.rotation.z = mode === 'fault' ? -0.35 * Math.min(1, c / 1.5) : 0;
    contacts.forEach(a => { a.rotation.z = tripped ? 0.5 : 0; }); plunger.position.x = tripped ? 0.085 : 0.07;
    led.material.color.set(tripped ? 0xd2181f : 0x1d5e2c); led.material.emissive.set(tripped ? 0xd2181f : 0x1d5e2c);
    fieldRings.forEach((r, i) => { r.material.opacity = fault && !tripped ? 0.6 * (0.5 + 0.5 * Math.sin(t * 20 + i)) : 0; });
    hotLab.setText(tripped ? 'hot: 0 A' : 'hot: 5.000 A out'); neuLab.setText(tripped ? 'neutral: 0 A' : fault ? 'neutral: 4.994 A back' : 'neutral: 5.000 A back');
    diffLab.setText(tripped ? 'Tripped: both contacts open' : fault ? 'Difference 6 mA, above about 5 mA: trip' : 'Out equals back: no difference, no trip');
    leakLab.visible = fault && !tripped;
    state.setText(mode === 'normal' ? 'Normal: all the current comes back on the neutral' : tripped ? 'The GFCI tripped in a fraction of a second (slowed down here)' : fault ? 'The drill case is live and someone touches it' : 'Drill running normally');
  };
  return {
    camera: { pos: [0.02, 0.62, 1.55], target: [0.0, 0.33, 0], fov: 36 },
    minDistance: 0.25,
    modes: [{ id: 'fault', label: 'Ground fault' }, { id: 'normal', label: 'Normal' }],
    setMode(id) { mode = id; t0 = tt; pose(tt); },
    phase(t) { tt = t; pose(t); },
    update(dt) { tt += dt; pose(tt); },
    info: {},
  };
}
