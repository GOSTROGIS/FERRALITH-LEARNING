// A refrigerant press fitting made, shown as a section cut down the middle. The fitting is a copper coupling with a bead
// near each mouth. Inside each bead sits an O-ring that touches the tube. The tube is marked for depth and pushed in
// until the mark meets the fitting and the tube end meets the centre stop. The tool's jaws close on the bead and crimp it
// inward, squeezing the O-ring flat against the tube wall, with no flame. The left side is already pressed so the two can
// be compared. Use only fittings rated for refrigerant pressures and the jaws the maker names.
export default function (ctx) {
  const { THREE, P, scene, renderer } = ctx;
  renderer.localClippingEnabled = true;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const cut = [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)];          // keep z <= 0: a section through the axis
  const clip = (mat, extra = {}) => { const c = mat.clone(); c.clippingPlanes = cut; c.side = THREE.DoubleSide; Object.assign(c, extra); return c; };

  const base = P.box(1.0, 0.04, 0.5, m.charcoal, 0.008); base.position.y = 0.02; scene.add(base);
  const Y = 0.2;                                                              // axis height
  const TR = 0.03, TW = 0.0028;                                               // tube outside radius and wall
  const GAP = 0.0006, FW = 0.0038, FL = 0.1;                                  // fitting clearance, wall, half length
  const RI = TR + GAP, RO = RI + FW;                                          // fitting inside and outside radius
  const OR = 0.0042, BX = 0.072, BW = 0.014, BH = 2 * OR + 0.0008;            // O-ring section radius, bead centre, half width, height

  // fitting profile in (axial, radius): the beads bulge out, and crimping pulls a bead back in and flattens it
  const bulge = (x, xc, c) => {
    const u = (x - xc) / (BW * (1 + 0.25 * c));
    if (Math.abs(u) >= 1) return 0;
    const s = Math.cos(u * Math.PI / 2) ** (2 - 1.4 * c);                     // flatter top as it crimps
    return BH * (1 - 0.62 * c) * s;
  };
  const stop = x => { const u = x / 0.006; return Math.abs(u) < 1 ? 0.0034 * Math.cos(u * Math.PI / 2) ** 2 : 0; };
  const N = 140;
  const fitProfile = (cL, cR) => {
    const out = [], inn = [];
    for (let i = 0; i <= N; i++) {
      const x = -FL + (2 * FL * i) / N, b = bulge(x, -BX, cL) + bulge(x, BX, cR) - stop(x);
      out.push([x, RO + b]); inn.push([x, RI + b]);
    }
    return out.concat(inn.reverse());
  };
  const latheOf = (poly, phiStart = 0, phiLen = Math.PI * 2, seg = 96) => new THREE.LatheGeometry(poly.map(([x, r]) => new THREE.Vector2(r, x)), seg, phiStart, phiLen);
  const ringSection = (cx, cr, a, b, n = 36) => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * Math.PI * 2; return [cx + a * Math.cos(t), cr + b * Math.sin(t)]; });
  const oringPoly = c => { const b = OR * (1 - 0.42 * c), a = OR * (1 + 0.32 * c); return ringSection(0, TR + b, a, b); };

  const asm = new THREE.Group(); asm.position.set(0, Y, 0); asm.rotation.z = -Math.PI / 2; scene.add(asm);   // lathe y -> world x
  // morph targets let the right bead and its O-ring crimp smoothly
  const fitGeo = latheOf(fitProfile(1, 0));
  fitGeo.morphAttributes.position = [latheOf(fitProfile(1, 1)).attributes.position];
  const fitting = new THREE.Mesh(fitGeo, clip(m.copperWarm)); fitting.morphTargetInfluences = [0]; asm.add(fitting);
  const rubber = clip(m.rubber, { color: new THREE.Color(0x232427) });
  const orings = [-BX, BX].map((xc, k) => {
    const g = latheOf(oringPoly(k === 0 ? 1 : 0), 0, Math.PI * 2, 72);
    if (k === 1) g.morphAttributes.position = [latheOf(oringPoly(1), 0, Math.PI * 2, 72).attributes.position];
    const o = new THREE.Mesh(g, rubber); o.position.y = xc; if (k === 1) o.morphTargetInfluences = [0]; asm.add(o); return o;
  });
  // tubes: left already pressed, right one slides in
  const tubePoly = len => [[0, TR - TW], [len, TR - TW], [len, TR], [0, TR]];
  const tubeMat = clip(m.copper);
  const tubeL = new THREE.Mesh(latheOf(tubePoly(0.22)), tubeMat); tubeL.position.y = -0.22 - 0.0015; asm.add(tubeL);
  const tubeR = new THREE.Group(); asm.add(tubeR);
  tubeR.add(new THREE.Mesh(latheOf(tubePoly(0.22)), tubeMat));
  const markMat = clip(new THREE.MeshStandardMaterial({ color: 0x14110f, roughness: 0.6 }));
  const markGeo = latheOf([[FL - 0.0012, TR + 0.0001], [FL + 0.0012, TR + 0.0001], [FL + 0.0012, TR + 0.0004], [FL - 0.0012, TR + 0.0004]]);
  tubeR.add(new THREE.Mesh(markGeo, markMat));
  const markL = new THREE.Mesh(markGeo, markMat); markL.scale.y = -1; markL.position.y = -0.0015; asm.add(markL);

  // flat section faces in the cut plane, so the walls read as solid metal and rubber
  const faceMat = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.35, side: THREE.DoubleSide });
  const copperFace = faceMat(0xe8a06c), rubberFace = faceMat(0x3a3b40), tubeFace = faceMat(0xa8643a);
  const faces = new THREE.Group(); faces.position.set(0, Y, 0.0002); scene.add(faces);
  const shapeOf = (poly, sy) => { const s = new THREE.Shape(); poly.forEach(([x, r], i) => (i ? s.lineTo(x, sy * r) : s.moveTo(x, sy * r))); return new THREE.ShapeGeometry(s); };
  const addFace = (mat, build) => [1, -1].map(sy => { const f = new THREE.Mesh(build(sy), mat); faces.add(f); return f; });
  let cNow = -1;
  const fitFaces = addFace(copperFace, sy => shapeOf(fitProfile(1, 0), sy));
  const oFaces = [-BX, BX].map((xc, k) => addFace(rubberFace, sy => shapeOf(oringPoly(k === 0 ? 1 : 0).map(([x, r]) => [x + xc, r]), sy)));
  addFace(tubeFace, sy => shapeOf(tubePoly(0.22).map(([x, r]) => [x - 0.2215, r]), sy));
  const tubeRFaces = addFace(tubeFace, sy => shapeOf(tubePoly(0.22), sy));
  const setCrimp = c => {
    if (Math.abs(c - cNow) < 0.004) return; cNow = c;
    fitting.morphTargetInfluences[0] = c; orings[1].morphTargetInfluences[0] = c;
    fitFaces.forEach((f, k) => { f.geometry.dispose(); f.geometry = shapeOf(fitProfile(1, c), k ? -1 : 1); });
    oFaces[1].forEach((f, k) => { f.geometry.dispose(); f.geometry = shapeOf(oringPoly(c).map(([x, r]) => [x + BX, r]), k ? -1 : 1); });
  };

  // the press tool: a hinged jaw pair whose groove matches the crimped bead, on a red tool body behind the cut
  const steel = new THREE.MeshPhysicalMaterial({ color: 0x4a4f57, metalness: 0.85, roughness: 0.3, clearcoat: 0.3 });
  const steelC = clip(steel);
  const RJ = 0.078, JW = 0.024;
  const jawPoly = () => {
    const inner = []; for (let i = 0; i <= 40; i++) { const x = BX - JW + (2 * JW * i) / 40; inner.push([x, RO + 0.0004 + bulge(x, BX, 1)]); }
    return inner.concat([[BX + JW, RJ], [BX - JW, RJ]]).map(([x, r]) => [x - BX, r]);
  };
  const tool = new THREE.Group(); scene.add(tool);
  const hinge = V(BX, Y, -RJ);
  const jaw = (phiStart, sgn) => {
    const piv = new THREE.Group(); piv.position.copy(hinge); tool.add(piv);
    const holder = new THREE.Group(); holder.position.set(0, 0, RJ); holder.rotation.z = -Math.PI / 2; piv.add(holder);
    holder.add(new THREE.Mesh(latheOf(jawPoly(), phiStart, Math.PI, 64), steelC));
    const ear = P.box(JW * 2, 0.03, 0.05, steel, 0.004); ear.position.set(sgn * 0.035, 0, -RJ - 0.012); holder.add(ear);
    return piv;
  };
  const jTop = jaw(Math.PI, 1), jBot = jaw(0, -1);
  const pin = P.cyl(0.007, JW * 2 + 0.012, m.chrome, 20); pin.rotation.z = Math.PI / 2; pin.position.copy(hinge); tool.add(pin);
  const red = new THREE.MeshPhysicalMaterial({ color: 0xc8202a, metalness: 0.15, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.2 });
  const body = P.cyl(0.032, 0.2, red, 40); body.rotation.x = Math.PI / 2; body.position.set(BX, Y, -RJ - 0.13); tool.add(body);
  const grip = P.cyl(0.026, 0.12, m.rubber, 32); grip.rotation.x = Math.PI / 2; grip.position.set(BX, Y, -RJ - 0.29); tool.add(grip);
  const yoke = P.box(0.06, 0.1, 0.04, steel, 0.006); yoke.position.set(BX, Y, -RJ - 0.025); tool.add(yoke);

  // V-blocks holding the tubes
  [-0.19, 0.19].forEach(x => { const vb = P.box(0.04, Y - TR - 0.04, 0.08, m.charcoal, 0.005); vb.position.set(x, 0.04 + (Y - TR - 0.04) / 2, 0); scene.add(vb); });

  const Lb = (t, p, cls) => ctx.label(t, V(...p), cls ? { cls } : {});
  Lb('O-ring or sealing element in the bead', [-BX, Y + 0.075, 0], 'hi');
  Lb('pressed: bead and O-ring squeezed onto the tube', [-BX - 0.02, Y - 0.08, 0]);
  Lb('tube inserted to the full depth mark', [FL + 0.03, Y + 0.05, 0]);
  Lb('centre stop', [0, Y - 0.045, 0], 'lo');
  const jawLab = Lb('the jaw crimps the bead around the tube', [BX + 0.03, Y + 0.105, 0], 'lo');
  Lb('rated for refrigerant pressures, with the jaws the maker names', [-0.06, 0.09, 0.06]);
  const state = Lb('', [-0.02, Y + 0.13, 0], 'hi');

  const ease = x => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
  let tt = 0;
  const pose = t => {
    const c = (t + 1.2) % 9.5;                                                // a still lands with the jaws closed on the bead
    tubeR.position.y = 0.0015 + 0.14 * (1 - ease(c / 2));                     // slides along the axis
    tubeRFaces.forEach(f => (f.position.x = tubeR.position.y));
    const drop = 1 - ease((c - 2) / 0.8) + ease((c - 7.2) / 0.8);             // tool comes down, then lifts away
    tool.position.y = 0.22 * Math.min(1, drop);
    const close = ease((c - 3) / 0.9) * (1 - ease((c - 6.4) / 0.7));
    const open = 0.55 * (1 - close);
    jTop.rotation.x = open; jBot.rotation.x = -open;
    setCrimp(ease((c - 3.5) / 0.6));
    jawLab.visible = c > 2.6 && c < 7.4;
    state.setText(c < 2 ? 'Push the tube in until the depth mark meets the fitting'
      : c < 3.2 ? 'Set the jaws square on the bead'
      : c < 6.4 ? 'The jaws close: the bead is crimped and the O-ring squeezed flat on the tube'
      : 'Done: a sealed joint, made with no flame');
  };
  return {
    camera: { pos: [0.22, 0.4, 0.56], target: [0.03, 0.19, -0.02], fov: 36 },
    minDistance: 0.15,
    phase(t) { tt = t; pose(t); },
    update(dt) { tt += dt; pose(tt); },
    info: {},
  };
}
