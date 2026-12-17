// Compressor types in working cutaway: reciprocating, rotary (rolling piston), scroll and screw.
// Each mechanism is animated from its real geometry: slider crank, eccentric roller with vane,
// orbiting involute scroll, and a meshing 4 lobe male and 6 flute female rotor pair.
export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xdfe6ec, metalness: 0, roughness: 0.06, transmission: 0.9, thickness: 0.01, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide });
  const iron = new THREE.MeshPhysicalMaterial({ color: 0x5b6168, metalness: 0.7, roughness: 0.45, clearcoat: 0.2 });
  const cutFace = new THREE.MeshStandardMaterial({ color: 0xc23a2b, roughness: 0.6, metalness: 0.1 });
  const gasMat = new THREE.MeshStandardMaterial({ color: 0x2fb2ff, emissive: 0x2fb2ff, emissiveIntensity: 0.5, transparent: true, opacity: 0.55, depthWrite: false });
  const lo = new THREE.Color(P.STATE.lv.color), hi = new THREE.Color(P.STATE.hg.color);
  const units = {};
  const XS = { recip: -0.72, rotary: 0, centrif: 0.72, scroll: -0.36, screw: 0.36 };
  const ZS = { recip: -0.36, rotary: -0.36, centrif: -0.36, scroll: 0.36, screw: 0.36 };
  const plinth = (x, z) => { const p = P.box(0.6, 0.04, 0.6, m.charcoal, 0.008); p.position.set(x, 0.02, z); scene.add(p); };

  // ================= RECIPROCATING: crankshaft, rod, piston, reed valves, head
  {
    const g = new THREE.Group(); g.position.set(XS.recip, 0.04, ZS.recip); scene.add(g); plinth(XS.recip, ZS.recip);
    const R = 0.045, Lr = 0.17, bore = 0.065, CY = 0.14;          // crank radius, rod length, bore radius, crank centre height
    const ccase = P.box(0.3, 0.2, 0.24, glass, 0.02); ccase.position.set(0, CY, -0.03); g.add(ccase);
    const sump = P.box(0.3, 0.05, 0.24, iron, 0.01); sump.position.set(0, 0.03, -0.03); g.add(sump);
    const caseCut = P.box(0.3, 0.2, 0.004, cutFace, 0.001); caseCut.position.set(0, CY, 0.0925); caseCut.visible = false; g.add(caseCut);
    const cylTop = CY + R + Lr + 0.09;
    const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(bore + 0.012, bore + 0.012, cylTop - CY - 0.06, 48, 1, true), glass);
    cylinder.position.set(0, (cylTop + CY + 0.06) / 2, 0); g.add(cylinder);
    for (let i = 0; i < 6; i++) { const fin = new THREE.Mesh(new THREE.TorusGeometry(bore + 0.022, 0.006, 6, 48), iron); fin.rotation.x = Math.PI / 2; fin.position.y = CY + 0.12 + i * 0.03; fin.material = glass; g.add(fin); }
    const plate = P.box(0.2, 0.014, 0.2, m.steel, 0.003); plate.position.y = cylTop + 0.007; g.add(plate);
    const head = P.box(0.2, 0.07, 0.2, iron, 0.012); head.position.y = cylTop + 0.05; head.material = glass; g.add(head);
    const wall = P.box(0.006, 0.06, 0.18, iron, 0.002); wall.position.set(0, cylTop + 0.045, 0); g.add(wall);
    // reed valves: suction under the plate (left), discharge on top (right)
    const reedS = P.box(0.05, 0.003, 0.03, m.chrome, 0.001); reedS.geometry.translate(0.025, 0, 0); reedS.position.set(-0.05, cylTop - 0.002, 0); g.add(reedS);
    const reedD = P.box(0.05, 0.003, 0.03, m.chrome, 0.001); reedD.geometry.translate(-0.025, 0, 0); reedD.position.set(0.05, cylTop + 0.016, 0); g.add(reedD);
    const sPort = P.cyl(0.014, 0.08, m.copper); sPort.rotation.z = Math.PI / 2; sPort.position.set(-0.13, cylTop + 0.05, 0); g.add(sPort);
    const dPort = P.cyl(0.011, 0.08, m.copper); dPort.rotation.z = Math.PI / 2; dPort.position.set(0.13, cylTop + 0.05, 0); g.add(dPort);
    // crankshaft with throw and counterweight
    const crank = new THREE.Group(); crank.position.set(0, CY, 0); g.add(crank);
    const shaft = P.cyl(0.018, 0.34, m.steel); shaft.rotation.x = Math.PI / 2; crank.add(shaft);
    const web = P.box(0.03, R + 0.06, 0.03, m.steel, 0.006); web.position.set(0, R / 2 - 0.02, 0.03); crank.add(web);
    const web2 = web.clone(); web2.position.z = -0.03; crank.add(web2);
    const cw = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.025, 40, 1, false, Math.PI / 2, Math.PI), iron); cw.rotation.x = Math.PI / 2; cw.position.set(0, -0.005, -0.06); cw.castShadow = true; crank.add(cw);
    const pin = P.cyl(0.016, 0.09, m.chrome); pin.rotation.x = Math.PI / 2; pin.position.y = R; crank.add(pin);
    const rod = new THREE.Group(); g.add(rod);
    const rodBody = P.box(0.022, Lr, 0.016, m.alu, 0.004); rodBody.position.y = Lr / 2; rod.add(rodBody);
    const big = P.cyl(0.026, 0.024, m.alu); big.rotation.x = Math.PI / 2; rod.add(big);
    const small = P.cyl(0.016, 0.02, m.alu); small.rotation.x = Math.PI / 2; small.position.y = Lr; rod.add(small);
    const piston = new THREE.Group(); g.add(piston);
    const pb = P.cyl(bore, 0.07, m.alu, 48); pb.position.y = 0.02; piston.add(pb);
    for (let i = 0; i < 3; i++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(bore + 0.0005, 0.0025, 6, 48), m.steel); ring.rotation.x = Math.PI / 2; ring.position.y = 0.045 - i * 0.012; piston.add(ring); }
    const wrist = P.cyl(0.011, bore * 1.9, m.chrome); wrist.rotation.x = Math.PI / 2; piston.add(wrist);
    const gas = new THREE.Mesh(new THREE.CylinderGeometry(bore - 0.002, bore - 0.002, 1, 40), gasMat.clone()); g.add(gas);
    const tdc = CY + R + Lr;
    units.recip = {
      g, focus: V(XS.recip, 0.3, ZS.recip + 0),
      step(a) {
        crank.rotation.z = -a;
        const px = Math.sin(a) * R, py = Math.cos(a) * R;
        const wy = py + Math.sqrt(Lr * Lr - px * px);
        rod.position.set(px, CY + py, 0);
        rod.rotation.z = Math.atan2(px, wy - py);
        piston.position.y = CY + wy;
        const top = piston.position.y + 0.055;
        const h = cylTop - top; gas.scale.y = Math.max(0.002, h); gas.position.y = top + h / 2;
        const up = Math.sin(a) > 0;                               // piston rising after bottom dead centre
        const f = (tdc + 0.0 - (CY + wy)) / (2 * R);              // 1 at bottom dead centre, 0 at top
        const press = up ? Math.pow(1 - f, 3) : 0;
        gas.material.color.copy(lo).lerp(hi, press); gas.material.emissive.copy(gas.material.color);
        reedS.rotation.z = up ? 0 : -0.35;
        reedD.rotation.z = up && f < 0.25 ? 0.4 : 0;
      },
      cut(on) { caseCut.visible = on; },
    };
  }

  // ================= ROTARY (rolling piston): eccentric, roller, vane
  {
    const g = new THREE.Group(); g.position.set(XS.rotary, 0.04, ZS.rotary); scene.add(g); plinth(XS.rotary, ZS.rotary);
    const Rb = 0.12, e = 0.022, Rr = Rb - e, H = 0.08, CY = 0.26;
    const bodyShape = new THREE.Shape(); bodyShape.absarc(0, 0, 0.17, 0, Math.PI * 2, false);
    const hole = new THREE.Path(); hole.absarc(0, 0, Rb, 0, Math.PI * 2, true); bodyShape.holes.push(hole);
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(bodyShape, { depth: H, bevelEnabled: false, curveSegments: 64 }), iron);
    body.position.set(0, CY, -H / 2); g.add(body); body.castShadow = true;
    const slot = P.box(0.018, 0.08, H + 0.002, m.charcoal, 0.001); slot.position.set(0, CY + Rb + 0.035, 0); g.add(slot);
    const lower = P.cyl(0.17, 0.02, iron, 64); lower.rotation.x = Math.PI / 2; lower.position.set(0, CY, -H / 2 - 0.01); g.add(lower);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 64), glass); upper.rotation.x = Math.PI / 2; upper.position.set(0, CY, H / 2 + 0.01); g.add(upper);
    const shaft = P.cyl(0.022, 0.32, m.steel); shaft.rotation.x = Math.PI / 2; shaft.position.set(0, CY, 0); g.add(shaft);
    const ecc = P.cyl(0.05, H * 0.98, m.chrome, 40); ecc.rotation.x = Math.PI / 2; g.add(ecc);
    const roller = new THREE.Mesh(new THREE.CylinderGeometry(Rr, Rr, H * 0.97, 64), m.steel); roller.rotation.x = Math.PI / 2; roller.castShadow = true; g.add(roller);
    const mark = P.box(0.01, 0.03, H * 0.98, m.charcoal, 0.002); g.add(mark);
    const vane = P.box(0.014, 0.1, H * 0.96, m.chrome, 0.002); g.add(vane);
    const spring = P.tube(Array.from({ length: 60 }, (_, i) => V(Math.cos(i * 0.8) * 0.008, i * 0.0012, Math.sin(i * 0.8) * 0.008)), 0.0015, m.steel, { bend: 0.001 });
    g.add(spring);
    const sp = P.cyl(0.013, 0.12, m.copper); sp.rotation.z = Math.PI / 2; sp.position.set(-0.22, CY + 0.06, 0); g.add(sp);
    const dp = P.cyl(0.01, 0.1, m.copper); dp.position.set(0.05, CY + 0.12, H / 2 + 0.06); dp.rotation.x = Math.PI / 2; g.add(dp);
    units.rotary = {
      g, focus: V(XS.rotary, 0.3, ZS.rotary + 0),
      step(a) {
        const cx = e * Math.sin(a), cy = e * Math.cos(a);
        ecc.position.set(cx * 0.5, CY + cy * 0.5, 0);
        roller.position.set(cx, CY + cy, 0);
        mark.position.set(cx, CY + cy + Rr * 0.6, 0);
        mark.rotation.z = -a * 0.08;                    // the roller rolls slowly against the bore
        const tip = cy + Math.sqrt(Rr * Rr - cx * cx);
        vane.position.set(0, CY + tip + 0.05, 0);
        spring.position.set(0, CY + tip + 0.1, 0);
        spring.scale.y = (Rb + 0.12 - tip - 0.1) / 0.072;
      },
      cut() {},
    };
  }

  // ================= SCROLL: fixed and orbiting involute wraps
  {
    const g = new THREE.Group(); g.position.set(XS.scroll, 0.04, ZS.scroll); scene.add(g); plinth(XS.scroll, ZS.scroll);
    const a = 0.0065, t = 0.009, turns = 3.1, H = 0.07, CY = 0.26;
    const wrapShape = (phase) => {
      const pts = [], back = [];
      const tMax = turns * Math.PI * 2;
      for (let i = 0; i <= 220; i++) {
        const s = 0.6 + (tMax - 0.6) * i / 220;
        const c = Math.cos(s + phase), si = Math.sin(s + phase);
        const x = a * (c + s * si), y = a * (si - s * c);
        const nx = -Math.sin(s + phase), ny = Math.cos(s + phase);   // involute normal direction
        pts.push(new THREE.Vector2(x - nx * t / 2, y - ny * t / 2));
        back.push(new THREE.Vector2(x + nx * t / 2, y + ny * t / 2));
      }
      const sh = new THREE.Shape(); sh.setFromPoints([...pts, ...back.reverse()]);
      return sh;
    };
    const plateF = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.02, 64), glass.clone()); plateF.material.opacity = 0.15; plateF.rotation.x = Math.PI / 2; plateF.position.set(0, CY, H + 0.01); g.add(plateF);
    const fixed = new THREE.Mesh(new THREE.ExtrudeGeometry(wrapShape(0), { depth: H, bevelEnabled: false, curveSegments: 1 }), iron);
    fixed.position.set(0, CY, 0); fixed.castShadow = true; g.add(fixed);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.012, 12, 64), iron); rim.position.set(0, CY, H / 2); rim.scale.z = 3; g.add(rim);
    const orb = new THREE.Group(); orb.position.set(0, CY, 0); g.add(orb);
    const owrap = new THREE.Mesh(new THREE.ExtrudeGeometry(wrapShape(Math.PI), { depth: H, bevelEnabled: false, curveSegments: 1 }), m.brass);
    owrap.castShadow = true; orb.add(owrap);
    const obase = P.cyl(0.16, 0.014, m.alu, 64); obase.rotation.x = Math.PI / 2; obase.position.z = -0.007; orb.add(obase);
    const port = new THREE.Mesh(new THREE.CircleGeometry(0.012, 24), new THREE.MeshBasicMaterial({ color: P.STATE.hg.color })); port.position.set(0, CY, H + 0.021); g.add(port);
    
    const sTube = P.cyl(0.013, 0.12, m.copper); sTube.rotation.z = Math.PI / 2; sTube.position.set(-0.25, CY - 0.08, H / 2); g.add(sTube);
    const ro = Math.PI * a - t;                        // orbit radius: pitch / 2 minus wall thickness
    units.scroll = {
      g, focus: V(XS.scroll, 0.3, ZS.scroll + 0.05),
      step(ang) { orb.position.set(ro * Math.cos(-ang), CY + ro * Math.sin(-ang), 0); },
      cut() {},
    };
  }

  // ================= SCREW: helical male (4 lobe) and female (6 flute) rotors
  {
    const g = new THREE.Group(); g.position.set(XS.screw, 0.04, ZS.screw); scene.add(g); plinth(XS.screw, ZS.screw);
    const L = 0.44, CY = 0.2, Rm = 0.062, Rf = 0.074, cd = 0.118;
    const rotor = (lobes, rOut, rRoot, wrapAngle, mat) => {
      const sh = new THREE.Shape();
      const N = lobes * 40;
      for (let i = 0; i <= N; i++) {
        const th = i / N * Math.PI * 2;
        const k = 0.5 + 0.5 * Math.cos(th * lobes);
        const r = rRoot + (rOut - rRoot) * Math.pow(k, 0.7);
        const v = new THREE.Vector2(Math.cos(th) * r, Math.sin(th) * r);
        i ? sh.lineTo(v.x, v.y) : sh.moveTo(v.x, v.y);
      }
      const geo = new THREE.ExtrudeGeometry(sh, { depth: L, steps: 80, bevelEnabled: false, curveSegments: 1 });
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const z = pos.getZ(i), x = pos.getX(i), y = pos.getY(i);
        const ang = wrapAngle * z / L;
        pos.setXY(i, x * Math.cos(ang) - y * Math.sin(ang), x * Math.sin(ang) + y * Math.cos(ang));
      }
      geo.computeVertexNormals();
      geo.translate(0, 0, -L / 2);
      const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = true;
      return mesh;
    };
    const male = rotor(4, Rm, Rm * 0.45, Math.PI * 1.4, m.steel);
    const female = rotor(6, Rf, Rf * 0.72, -Math.PI * 1.4 * 4 / 6, iron);
    const mg = new THREE.Group(); mg.add(male); mg.rotation.y = Math.PI / 2; mg.position.set(0, CY, -cd / 2); g.add(mg);
    const fg = new THREE.Group(); fg.add(female); fg.rotation.y = Math.PI / 2; fg.position.set(0, CY, cd / 2); g.add(fg);
    const casing = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, L * 0.86, 8, 48), glass); casing.rotation.z = Math.PI / 2; casing.scale.set(1, 1, 1.55); casing.position.set(0, CY, 0); g.add(casing);
    for (const s of [-1, 1]) { const sh = P.cyl(0.018, 0.08, m.steel); sh.rotation.z = Math.PI / 2; sh.position.set(s * (L / 2 + 0.04), CY, -cd / 2); g.add(sh); }
    const inlet = P.box(0.12, 0.05, 0.16, iron, 0.008); inlet.position.set(-L / 2 + 0.06, CY + 0.13, 0); g.add(inlet);
    const outlet = P.box(0.1, 0.05, 0.12, iron, 0.008); outlet.position.set(L / 2 - 0.05, CY - 0.13, 0); g.add(outlet);
    const feet = P.box(L, 0.03, 0.2, iron, 0.006); feet.position.set(0, 0.05, 0); g.add(feet);
    for (const x of [-0.15, 0.15]) { const ped = P.box(0.04, CY - 0.12, 0.05, iron, 0.004); ped.position.set(x, 0.05 + (CY - 0.12) / 2, 0); g.add(ped); }
    units.screw = {
      g, focus: V(XS.screw, 0.25, ZS.screw + 0),
      step(ang) { male.rotation.z = ang; female.rotation.z = -ang * 4 / 6 + Math.PI / 6; },
      cut() {},
    };
  }


  // ================= CENTRIFUGAL: backward curved impeller in a volute
  {
    const g = new THREE.Group(); g.position.set(XS.centrif, 0.04, ZS.centrif); scene.add(g); plinth(XS.centrif, ZS.centrif);
    const CY = 0.27, Ri = 0.15;
    const imp = new THREE.Group(); imp.position.set(0, CY, 0); g.add(imp);
    const disc = P.lathe([[0, -0.012], [Ri, -0.012], [Ri, -0.004], [0.05, 0.01], [0.03, 0.04], [0, 0.045]], m.alu, 64); disc.rotation.x = Math.PI / 2; imp.add(disc);
    const vs = new THREE.Shape(); const vp = [];
    for (let i = 0; i <= 20; i++) { const r = 0.045 + (Ri - 0.045) * i / 20; const a = -i / 20 * 0.9; vp.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r)); }
    const back = vp.map(v => new THREE.Vector2(v.x * 1.0 - 0.004 * Math.sin(Math.atan2(v.y, v.x)), v.y + 0.004 * Math.cos(Math.atan2(v.y, v.x)))).reverse();
    vs.setFromPoints([...vp, ...back]);
    const vgeo = new THREE.ExtrudeGeometry(vs, { depth: 0.035, bevelEnabled: false });
    for (let i = 0; i < 12; i++) { const v = new THREE.Mesh(vgeo, m.alu); v.rotation.z = i / 12 * Math.PI * 2; v.castShadow = true; imp.add(v); }
    const shroud = new THREE.Mesh(new THREE.RingGeometry(0.07, Ri, 64), new THREE.MeshPhysicalMaterial({ color: 0xd4d8dc, metalness: 0.9, roughness: 0.3, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })); shroud.position.z = 0.035; imp.add(shroud);
    const vol = new THREE.Shape(); const pts = [];
    for (let i = 0; i <= 80; i++) { const a = i / 80 * Math.PI * 1.85; const r = 0.17 + 0.07 * i / 80; pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r)); }
    const outer = pts.map(p => p.clone().multiplyScalar(1.08)).reverse();
    vol.setFromPoints([...pts, ...outer]);
    const volute = new THREE.Mesh(new THREE.ExtrudeGeometry(vol, { depth: 0.07, bevelEnabled: false }), iron); volute.position.set(0, CY, -0.02); volute.castShadow = true; g.add(volute);
    const backPlate = P.cyl(0.25, 0.012, iron, 64); backPlate.rotation.x = Math.PI / 2; backPlate.position.set(0, CY, -0.026); g.add(backPlate);
    const front = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.01, 64), glass); front.rotation.x = Math.PI / 2; front.position.set(0, CY, 0.055); g.add(front);
    const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 40, 1, true), m.steel); eye.material = m.steel.clone(); eye.material.side = THREE.DoubleSide; eye.rotation.x = Math.PI / 2; eye.position.set(0, CY, 0.14); g.add(eye);
    const dis = P.box(0.08, 0.17, 0.07, iron, 0.006); dis.position.set(0.21, CY + 0.12, 0.015); g.add(dis);
    const motor = P.cyl(0.11, 0.2, m.charcoal); motor.rotation.x = Math.PI / 2; motor.position.set(0, CY, -0.14); g.add(motor);
    const stand = P.box(0.3, CY - 0.1, 0.3, iron, 0.006); stand.position.set(0, (CY - 0.1) / 2, -0.08); g.add(stand);
    units.centrif = { g, focus: V(XS.centrif, 0.3, ZS.centrif), step(ang) { imp.rotation.z = -ang * 2.2; }, cut() {} };
  }

  // ================= labels
  const L = (t, p, cls) => ctx.label(t, V(...p), { cls });
  const lab = [
    L('Reciprocating', [XS.recip - 0.16, 0.72, ZS.recip + 0.15]), L('Rotary (rolling piston)', [XS.rotary - 0.2, 0.52, ZS.rotary + 0.12]),
    L('Scroll', [XS.scroll - 0.1, 0.52, ZS.scroll + 0.12]), L('Screw', [XS.screw - 0.1, 0.42, ZS.screw + 0.15]), L('Centrifugal', [XS.centrif - 0.12, 0.58, ZS.centrif + 0.12]),
  ];
  const detail = {
    recip: [L('Discharge reed', [XS.recip + 0.1, 0.56, ZS.recip + 0.06], 'hi'), L('Suction reed', [XS.recip - 0.16, 0.5, ZS.recip + 0.06], 'lo'), L('Piston and rings', [XS.recip + 0.1, 0.42, ZS.recip + 0.06]), L('Connecting rod', [XS.recip + 0.08, 0.27, ZS.recip + 0.06]), L('Crankshaft and counterweight', [XS.recip + 0.13, 0.13, ZS.recip + 0.1])],
    rotary: [L('Vane', [XS.rotary + 0.03, 0.5, ZS.rotary + 0.06]), L('Rolling piston', [XS.rotary + 0.07, 0.25, ZS.rotary + 0.08]), L('Eccentric on the shaft', [XS.rotary - 0.05, 0.3, ZS.rotary + 0.12])],
    scroll: [L('Fixed scroll', [XS.scroll + 0.16, 0.42, ZS.scroll + 0.08]), L('Orbiting scroll', [XS.scroll - 0.18, 0.16, ZS.scroll + 0.08]), L('Discharge port', [XS.scroll, 0.32, ZS.scroll + 0.14], 'hi')],
    centrif: [L('Impeller', [XS.centrif + 0.05, 0.3, ZS.centrif + 0.08]), L('Volute', [XS.centrif - 0.24, 0.2, ZS.centrif + 0.06]), L('Suction eye', [XS.centrif + 0.07, 0.36, ZS.centrif + 0.2], 'lo'), L('Discharge', [XS.centrif + 0.25, 0.48, ZS.centrif + 0.02], 'hi')],
    screw: [L('Male rotor, 4 lobes', [XS.screw - 0.05, 0.22, ZS.screw + -0.12]), L('Female rotor, 6 flutes', [XS.screw + 0.05, 0.3, ZS.screw + 0.17]), L('Suction', [XS.screw - 0.16, 0.42, ZS.screw + 0.05], 'lo'), L('Discharge', [XS.screw + 0.18, 0.08, ZS.screw + 0.05], 'hi')],
  };
  const showDetail = k => Object.entries(detail).forEach(([kk, arr]) => arr.forEach(o => { o.visible = kk === k; }));

  // ================= camera moves between the overview and each compressor
  const views = {
    all: { pos: V(0.75, 1.6, 2.55), target: V(0, 0.2, 0) },
    recip: { pos: V(XS.recip + 0.55, 0.65, ZS.recip + 0.95), target: V(XS.recip, 0.33, ZS.recip + 0) },
    rotary: { pos: V(XS.rotary + 0.35, 0.55, ZS.rotary + 0.85), target: V(XS.rotary, 0.3, ZS.rotary + 0) },
    scroll: { pos: V(XS.scroll + 0.3, 0.62, ZS.scroll + 0.85), target: V(XS.scroll, 0.3, ZS.scroll + 0.03) },
    screw: { pos: V(XS.screw + 0.5, 0.75, ZS.screw + 0.9), target: V(XS.screw, 0.24, ZS.screw + 0) },
    centrif: { pos: V(XS.centrif + 0.35, 0.6, ZS.centrif + 0.9), target: V(XS.centrif, 0.3, ZS.centrif + 0) },
  };
  let want = null, moveT = 0;
  const setMode = id => { want = views[id]; moveT = 1; showDetail(id); };
  let ang = 0;
  const S = {
    camera: { pos: [0.75, 1.6, 2.55], target: [0, 0.2, 0], fov: 34 },
    modes: [{ id: 'all', label: 'All five' }, { id: 'recip', label: 'Reciprocating' }, { id: 'rotary', label: 'Rotary' }, { id: 'scroll', label: 'Scroll' }, { id: 'screw', label: 'Screw' }, { id: 'centrif', label: 'Centrifugal' }],
    setMode,
    update(dt, t) {
      ang += dt * 2.4;
      Object.values(units).forEach(u => u.step(ang));
      if (moveT > 0 && want) {
        const k = 1 - Math.pow(0.0015, dt);
        camera.position.lerp(want.pos, k); controls.target.lerp(want.target, k);
        moveT -= dt * 0.8;
      }
    },
    settle() { if (want) { camera.position.copy(want.pos); controls.target.copy(want.target); } },
    info: {},
  };
  Object.entries(units).forEach(([k, u]) => ctx.pickable(u.g, k));
  S.info = {
    recip: ['Reciprocating compressor', 'A crankshaft drives a piston up and down. On the down stroke the suction reed opens and vapour fills the cylinder. On the up stroke the gas is squeezed until its pressure beats the discharge pressure, then the discharge reed opens. The gas left at the top of the stroke re-expands before new gas can enter, which is why volumetric efficiency falls as the compression ratio rises.'],
    rotary: ['Rotary (rolling piston) compressor', 'An eccentric on the shaft rolls a steel piston around the inside of the cylinder. A spring loaded vane rides on the piston and divides the suction side from the compression side. Small, smooth and common in window units, mini splits and small heat pumps.'],
    scroll: ['Scroll compressor', 'One spiral is fixed and the other orbits without turning. Crescent shaped pockets of vapour are trapped at the outside and pushed toward the centre, getting smaller and hotter, until they leave through the discharge port. No valves, few moving parts and quiet running.'],
    centrif: ['Centrifugal compressor', 'A fast spinning impeller flings vapour outward, giving it speed. The volute and diffuser slow the vapour down, turning that speed into pressure. Used in large chillers, where it moves very large volumes of low pressure vapour.'],
    screw: ['Screw compressor', 'Two meshing helical rotors trap gas at the suction end and carry it along the rotors, shrinking the pocket, to the discharge end. Used for large commercial and industrial loads, often with oil injection for sealing and cooling.'],
  };
  setMode('all');
  return S;
}
