// A brazed socket joint, cut open, made step by step. The tube comes up into the fitting's socket from below. The torch
// heats the tube first, then the fitting, until both glow a dull cherry red. The rod is touched to the joint opposite the
// flame, the alloy melts on contact, and capillary action draws it up through the whole gap, uphill, the full socket
// depth, leaving a fillet at the mouth. Dry nitrogen flows through the tube the whole time. The gap is drawn far wider
// than the real 0.025 to 0.13 mm so it can be seen.
export default function (ctx) {
  const { THREE, P, scene, renderer } = ctx;
  renderer.localClippingEnabled = true;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const base = P.box(0.9, 0.04, 0.5, m.charcoal, 0.008); base.position.y = 0.02; scene.add(base);
  const booth = P.box(0.9, 0.6, 0.02, new THREE.MeshStandardMaterial({ color: 0x24262a, roughness: 0.9 }), 0.004); booth.position.set(0, 0.34, -0.2); scene.add(booth);   // dark wall so the flame and glow show
  const plane = [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)];
  const cutMats = (mat) => [Object.assign(mat.clone(), { clippingPlanes: plane, side: THREE.FrontSide }), new THREE.MeshStandardMaterial({ color: 0xf0b400, roughness: 0.55, side: THREE.BackSide, clippingPlanes: plane })];
  const ring = (r0, r1, y0, y1, mats) => {             // a wall between radii r0 and r1, from y0 to y1, cut open at z = 0
    const g = new THREE.LatheGeometry([new THREE.Vector2(r0, y0), new THREE.Vector2(r1, y0), new THREE.Vector2(r1, y1), new THREE.Vector2(r0, y1), new THREE.Vector2(r0, y0)], 72);
    const grp = new THREE.Group(); mats.forEach(mt => { const mesh = new THREE.Mesh(g, mt); mesh.castShadow = true; grp.add(mesh); }); scene.add(grp); return grp;
  };
  const TR = 0.04, TW = 0.004, GAP = 0.009, FW = 0.005, Y0 = 0.08, JY = 0.26, SOCK = 0.075;
  const tubeMat = m.copper.clone(), fitMat = m.copperWarm.clone();
  [tubeMat, fitMat].forEach(mt => { mt.emissive = new THREE.Color(0xb3171d); mt.emissiveIntensity = 0; });
  const tubeM = cutMats(tubeMat), fitM = cutMats(fitMat);
  ring(TR - TW, TR, Y0, JY + SOCK - 0.004, tubeM);                                          // the tube, up into the socket
  const RI = TR + GAP, RO = RI + FW;
  ring(RI, RO, JY, JY + SOCK, fitM);                                                      // the socket
  ring(TR - TW, RO, JY + SOCK, JY + SOCK + 0.006, fitM);                                  // the stop
  ring(TR - TW, TR, JY + SOCK + 0.006, JY + SOCK + 0.1, tubeM);                          // the fitting runs on above
  const stand = P.box(0.05, Y0 - 0.04, 0.1, m.charcoal, 0.004); stand.position.set(0, (Y0 + 0.04) / 2, 0); scene.add(stand);

  // the alloy: an annulus in the gap that climbs, and a fillet at the mouth
  const alloyMat = new THREE.MeshPhysicalMaterial({ color: 0xf4f4f0, metalness: 1, roughness: 0.15, clearcoat: 0.6, emissive: 0xffa040, emissiveIntensity: 0.2, clippingPlanes: plane, side: THREE.DoubleSide });
  const alloy = new THREE.Mesh(new THREE.CylinderGeometry(RI - 0.0004, RI - 0.0004, 1, 72, 1, true), alloyMat); scene.add(alloy);
  const alloyIn = new THREE.Mesh(new THREE.CylinderGeometry(TR + 0.0004, TR + 0.0004, 1, 72, 1, true), alloyMat); scene.add(alloyIn);
  const alloyCap = new THREE.Mesh(new THREE.RingGeometry(TR, RI, 72), alloyMat); alloyCap.rotation.x = -Math.PI / 2; scene.add(alloyCap);
  const slices = [-1, 1].map(s => { const b = new THREE.Mesh(new THREE.BoxGeometry(GAP - 0.0006, 1, 0.0012), alloyMat); b.position.set(s * (TR + GAP / 2), 0, 0.0004); scene.add(b); return b; });   // the alloy seen in the cut face, as in a section
  const fillet = new THREE.Mesh(new THREE.TorusGeometry(RI - 0.001, 0.0045, 12, 72), alloyMat); fillet.rotation.x = Math.PI / 2; fillet.position.y = JY - 0.001; scene.add(fillet);

  // the torch on the left, the rod on the right
  const torch = new THREE.Group(); scene.add(torch);
  const tb = P.cyl(0.008, 0.16, m.brass, 16); tb.rotation.z = Math.PI / 2; tb.position.x = -0.1; torch.add(tb);
  const tip = P.cyl(0.004, 0.03, m.copperWarm, 12); tip.rotation.z = Math.PI / 2; tip.position.x = -0.008; torch.add(tip);
  const glowMat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false });
  const flame = new THREE.Group(); flame.position.x = 0.007; torch.add(flame);
  const shell = (len, r, mat) => { const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push(new THREE.Vector2(Math.max(0.0003, r * (u < 0.35 ? Math.pow(u / 0.35, 0.35) : Math.pow(1 - (u - 0.35) / 0.65, 0.8))), u * len)); } const g = new THREE.LatheGeometry(pts, 32); g.rotateZ(-Math.PI / 2); return new THREE.Mesh(g, mat); };
  flame.add(shell(0.018, 0.003, glowMat(0xffffff, 0.85)), shell(0.09, 0.011, glowMat(0x6a8cff, 0.5)), shell(0.095, 0.017, glowMat(0x6a8cff, 0.05)));
  const rod = new THREE.Group(); scene.add(rod);
  const wire = P.cyl(0.0022, 0.26, new THREE.MeshPhysicalMaterial({ color: 0xd8c08a, metalness: 1, roughness: 0.3 }), 10); wire.position.y = 0.13; rod.add(wire);
  const rodTip = new THREE.Mesh(new THREE.SphereGeometry(0.003, 10, 8), alloyMat); rod.add(rodTip);

  // nitrogen purge: up the tube and out the top
  const n2 = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0035, 8, 6), new THREE.MeshStandardMaterial({ color: 0x7fb1ec, emissive: 0x16338c, emissiveIntensity: 0.3 }), 40);
  const nseed = Array.from({ length: 40 }, () => [Math.random() * 2 * Math.PI, Math.random() * 0.7, Math.random()]); scene.add(n2);

  // labels
  const Lb = (t, p, cls) => ctx.label(t, V(...p), cls ? { cls } : {});
  Lb('tube', [0.08, Y0 + 0.08, 0.03]); Lb('fitting', [0.1, JY + SOCK + 0.05, 0.03]);
  Lb('filler fed here, opposite the flame', [RO + 0.15, JY - 0.035, 0.03], 'hi');
  Lb('clearance gap 0.025 to 0.13 mm, drawn far wider', [RO + 0.15, JY + SOCK - 0.01, 0.03]);
  Lb('socket depth: the length of the bond', [RO + 0.15, JY + SOCK * 0.45, 0.03]);
  Lb('dry nitrogen purge inside', [0.0, JY + SOCK + 0.13, 0.03], 'lo');
  const state = Lb('', [0, 0.52, 0], 'hi');

  const dummy = new THREE.Object3D(), C = 10;
  let tt = 0;
  const ease = x => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
  const pose = t => {
    const c = (t + 3.4) % C;                           // start part way, so a still catches the alloy climbing
    // the torch heats the tube first, then moves up to the fitting
    const toFit = ease((c - 1.5) / 1), fy = (JY - 0.05) + toFit * (0.05 + SOCK * 0.45);
    const away = ease((c - 8.2) / 0.8);
    torch.position.set(-0.17 - away * 0.08, fy, 0.03); flame.visible = c < 8.4;
    const heatT = ease(c / 2.5) * (1 - ease((c - 8.2) / 1.8)), heatF = ease((c - 1.5) / 2) * (1 - ease((c - 8.2) / 1.8));
    tubeMat.emissiveIntensity = 0.55 * heatT; fitMat.emissiveIntensity = 0.55 * heatF;
    tubeM[0].emissiveIntensity = tubeMat.emissiveIntensity; fitM[0].emissiveIntensity = fitMat.emissiveIntensity;
    // the rod comes in opposite the flame, the alloy climbs the gap
    const rodIn = ease((c - 3.2) / 0.8) * (1 - ease((c - 7.6) / 0.6));
    rod.position.set(RO + 0.06 - rodIn * 0.058, JY - 0.004, 0.02); rod.rotation.z = -0.55;   // leaning away from the fitting
    const fill = ease((c - 4) / 3.2), h = Math.max(0.0005, fill * SOCK);
    [alloy, alloyIn, ...slices].forEach(a => { a.scale.y = h; a.position.y = JY + h / 2; a.visible = fill > 0.002; });
    alloyCap.position.y = JY + h; alloyCap.visible = fill > 0.002;
    fillet.scale.setScalar(Math.max(0.001, ease((c - 4.4) / 2))); fillet.visible = c > 4.4;
    alloyMat.emissiveIntensity = 0.35 * (1 - ease((c - 8.2) / 1.8));
    for (let i = 0; i < 40; i++) { const [a, r, p] = nseed[i]; const u = (p + t * 0.25) % 1; dummy.position.set(Math.cos(a) * r * (TR - TW), Y0 + u * (JY + SOCK + 0.1 - Y0), Math.sin(a) * r * (TR - TW) - 0.012); dummy.updateMatrix(); n2.setMatrixAt(i, dummy.matrix); }
    n2.instanceMatrix.needsUpdate = true;
    state.setText(c < 1.5 ? 'Heat the tube first' : c < 3.2 ? 'Then the fitting, until both glow a dull cherry red' : c < 4 ? 'Touch the rod to the joint opposite the flame' : c < 7.6 ? 'The alloy melts on contact and capillary action draws it up the gap' : 'A full bond through the socket depth, with a fillet at the mouth');
  };
  return {
    camera: { pos: [0.08, 0.4, 0.95], target: [0.02, 0.3, 0], fov: 36 },
    minDistance: 0.2,
    phase(t) { tt = t; pose(t); },
    update(dt) { tt += dt; pose(tt); },
    info: {},
  };
}
