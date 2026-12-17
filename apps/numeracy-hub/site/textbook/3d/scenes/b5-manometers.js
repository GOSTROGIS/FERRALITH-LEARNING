// Reading low air pressures, Level 2 B5. A duct section, cut open, with a static pressure tip through its wall. The tip
// is teed to the HIGH side of three instruments on a board, and the other side of each is open to the room, so all three
// read the duct static pressure against the room. The U-tube shows the difference as the height between its two
// surfaces, at full size, so a small pressure moves it only a few millimetres. The inclined manometer is drawn at a
// 1 in 10 slope, so the liquid travels ten times the height along its tube and small pressures read precisely. Its scale
// ends at 1.0 in. w.c. Past that it is over range. The diaphragm dial gauge reads 0 to 2 in. w.c. with no liquid.
// 1 in. w.c. is about 249 Pa. The slider sets the duct static pressure.
export default function (ctx) {
  const { THREE, P, scene, renderer } = ctx;
  renderer.localClippingEnabled = true;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const css = hex => new THREE.Color(hex).getStyle();
  const IN = 0.0254, PA = 249;
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xcfe8ff, transmission: 0.6, transparent: true, opacity: 0.5, roughness: 0.05, thickness: 0.004, depthWrite: false, clearcoat: 1 });
  const water = new THREE.MeshStandardMaterial({ color: 0x1f9e57, emissive: 0x0c4a28, emissiveIntensity: 0.4, roughness: 0.2 });
  const oil = new THREE.MeshStandardMaterial({ color: 0xd2181f, emissive: 0x5a0a0a, emissiveIntensity: 0.4, roughness: 0.2 });
  const hoseM = new THREE.MeshPhysicalMaterial({ color: 0xe9eef2, transmission: 0.4, transparent: true, opacity: 0.75, roughness: 0.3 });

  // ---------------------------------------------------------------- board
  const board = P.box(2.05, 1.3, 0.03, new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.8 }), 0.006); board.position.set(0.15, 0.72, -0.03); scene.add(board);

  // ---------------------------------------------------------------- duct, cut open, with a static tip
  const cut = [new THREE.Plane(V(0, 0, -1), 0.08)];
  const ductM = new THREE.MeshStandardMaterial({ color: 0xbfc5cb, metalness: 0.75, roughness: 0.35, side: THREE.DoubleSide, clippingPlanes: cut });
  const DX = -0.45, DY = 1.22;
  const duct = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.18, 0.3, 1, 1, 1), ductM); duct.position.set(DX, DY, 0.08); scene.add(duct);
  const tip = P.tube([V(DX + 0.1, DY - 0.05, 0.08), V(DX + 0.1, DY - 0.15, 0.08)], 0.004, new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.8, roughness: 0.3 }), { bend: 0.01 }); scene.add(tip);
  const tipFoot = P.tube([V(DX + 0.1, DY - 0.05, 0.08), V(DX + 0.1, DY + 0.01, 0.08), V(DX + 0.04, DY + 0.01, 0.08)], 0.004, new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.8, roughness: 0.3 }), { bend: 0.015 }); scene.add(tipFoot);
  const NA = 90, airM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.006, 8, 6), new THREE.MeshStandardMaterial({ color: 0x8fc8ff, emissive: 0x3a7ad0, emissiveIntensity: 0.5 }), NA); scene.add(airM);
  const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  const ap = Array.from({ length: NA }, (_, i) => ({ x: rnd(i, 1), y: (rnd(i, 2) - 0.5) * 0.14, z: rnd(i, 3) * 0.2 - 0.02 }));
  const dummy = new THREE.Object3D();

  // ---------------------------------------------------------------- U-tube
  const UX = -0.6, UY0 = 0.27, UH = 0.4, UG = 0.05, R = 0.007;
  [-1, 1].forEach(s => { const g = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.002, R + 0.002, UH, 20, 1, true), glass); g.position.set(UX + s * UG, UY0 + UH / 2, 0.03); scene.add(g); });
  const ubend = new THREE.Mesh(new THREE.TorusGeometry(UG, R + 0.002, 12, 32, Math.PI), glass); ubend.rotation.z = Math.PI; ubend.position.set(UX, UY0, 0.03); scene.add(ubend);
  const ubendL = new THREE.Mesh(new THREE.TorusGeometry(UG, R, 12, 32, Math.PI), water); ubendL.rotation.z = Math.PI; ubendL.position.set(UX, UY0, 0.03); scene.add(ubendL);
  const legs = [-1, 1].map(s => { const c = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 1, 20), water); c.position.set(UX + s * UG, 0, 0.03); scene.add(c); return c; });
  const UZ = UY0 + UH / 2;                                   // zero line
  const uScale = P.decal(0.09, UH, (g, W, H) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.fillStyle = '#1a1512'; g.textAlign = 'center'; g.font = 'bold ' + Math.round(W * 0.3) + 'px Arial';
    const pxIn = H / (UH / IN);
    for (let k = -7; k <= 7; k++) { const y = H / 2 - k * pxIn; const big = k % 2 === 0; g.fillRect(big ? 0 : W * 0.25, y - 1.5, big ? W * 0.3 : W * 0.15, 3); g.fillRect(W - (big ? W * 0.3 : W * 0.15) - (big ? 0 : W * 0.1), y - 1.5, big ? W * 0.3 : W * 0.15, 3); if (k % 2 === 0) g.fillText(String(Math.abs(k)), W / 2, y + W * 0.1); }
  }, 1200);
  uScale.position.set(UX, UZ, 0.012); scene.add(uScale);
  const uHi = V(UX - UG, UY0 + UH + 0.01, 0.03), uLo = V(UX + UG, UY0 + UH + 0.01, 0.03);

  // ---------------------------------------------------------------- inclined manometer (well type)
  const IX0 = -0.25, IY0 = 0.36, SLOPE = 0.1, ANG = Math.atan(SLOPE), ILEN = 0.5;
  const ibase = P.box(ILEN + 0.16, 0.05, 0.06, new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.5 }), 0.006); ibase.position.set(IX0 + ILEN / 2 + 0.03, IY0 - 0.08, 0.03); scene.add(ibase);
  const well = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.09, 32, 1, true), glass); well.position.set(IX0, IY0 - 0.005, 0.03); scene.add(well);
  const wellLiq = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.06, 32), oil); wellLiq.position.set(IX0, IY0 - 0.02, 0.03); scene.add(wellLiq);
  const dirI = V(Math.cos(ANG), Math.sin(ANG), 0);
  const itube = new THREE.Mesh(new THREE.CylinderGeometry(R, R, ILEN, 16, 1, true), glass); itube.position.copy(V(IX0, IY0, 0.03).addScaledVector(dirI, ILEN / 2)); itube.rotation.z = ANG - Math.PI / 2; scene.add(itube);
  const iLiq = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.85, R * 0.85, 1, 16), oil); iLiq.rotation.z = ANG - Math.PI / 2; scene.add(iLiq);
  const IRANGE = 1.0, ITRAVEL = IRANGE * IN / SLOPE;          // 1.0 in. w.c. full scale, 0.254 m along the tube
  const iScale = P.decal(ITRAVEL + 0.06, 0.05, (g, W, H) => {
    g.fillStyle = '#fffbe6'; g.fillRect(0, 0, W, H); g.fillStyle = '#1a1512'; g.textAlign = 'center'; g.font = Math.round(H * 0.36) + 'px Arial';
    const x = v => W * (0.03 / (ITRAVEL + 0.06)) + v / IRANGE * W * (ITRAVEL / (ITRAVEL + 0.06));
    for (let k = 0; k <= 50; k++) { const v = k / 50; const big = k % 5 === 0; g.fillRect(x(v) - 1, 0, 2, H * (big ? 0.45 : 0.25)); if (big && k % 10 === 0) g.fillText(v.toFixed(1), x(v), H * 0.9); }
  }, 2400);
  iScale.position.copy(V(IX0, IY0, 0.035).addScaledVector(dirI, (ITRAVEL + 0.06) / 2)).add(V(Math.sin(ANG) * 0.035, -Math.cos(ANG) * 0.035, 0)); iScale.rotation.z = ANG; scene.add(iScale);
  const bubble = P.cyl(0.012, 0.03, glass, 16); bubble.rotation.z = Math.PI / 2; bubble.position.set(IX0 + 0.42, IY0 - 0.045, 0.065); scene.add(bubble);
  const iHi = V(IX0, IY0 + 0.05, 0.03);
  const iEnd = V(IX0, IY0, 0.03).addScaledVector(dirI, ILEN);

  // ---------------------------------------------------------------- diaphragm dial gauge
  const GX = 0.82, GY = 0.5, GR = 0.13;
  const body = P.cyl(GR, 0.07, new THREE.MeshPhysicalMaterial({ color: 0x2c2f33, roughness: 0.4, clearcoat: 0.6 }), 64); body.rotation.x = Math.PI / 2; body.position.set(GX, GY, 0.04); scene.add(body);
  const SW = 1.5 * Math.PI, G0 = Math.PI * 1.25, GMAX = 2.0;     // 270 degree sweep, 0 at lower left
  const face = P.decal(GR * 1.8, GR * 1.8, (g, W, H) => {
    const cx = W / 2, cy = H / 2, r = W * 0.47;
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
    g.strokeStyle = '#1a1512'; g.fillStyle = '#1a1512'; g.textAlign = 'center';
    for (let k = 0; k <= 40; k++) { const v = k / 40 * GMAX, a = G0 - k / 40 * SW, big = k % 5 === 0; g.lineWidth = big ? 5 : 2;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * r * 0.92, cy - Math.sin(a) * r * 0.92); g.lineTo(cx + Math.cos(a) * r * (big ? 0.78 : 0.85), cy - Math.sin(a) * r * (big ? 0.78 : 0.85)); g.stroke();
      if (k % 10 === 0) { g.font = 'bold ' + Math.round(W * 0.07) + 'px Arial'; g.fillText(v.toFixed(1), cx + Math.cos(a) * r * 0.62, cy - Math.sin(a) * r * 0.62 + W * 0.025); } }
    g.font = Math.round(W * 0.055) + 'px Arial'; g.fillText('in. w.c.', cx, cy + r * 0.45); g.fillText('DIFFERENTIAL', cx, cy + r * 0.6);
  }, 3000);
  face.position.set(GX, GY, 0.076); scene.add(face);
  const needle = new THREE.Group(); needle.position.set(GX, GY, 0.082); scene.add(needle);
  const nd = P.box(GR * 0.78, 0.008, 0.003, new THREE.MeshStandardMaterial({ color: 0xd2181f, roughness: 0.4 }), 0.001); nd.position.x = GR * 0.32; needle.add(nd);
  needle.add(P.cyl(0.012, 0.008, new THREE.MeshStandardMaterial({ color: 0x1a1512 }), 16).rotateX(Math.PI / 2));
  const lens = new THREE.Mesh(new THREE.CircleGeometry(GR * 0.95, 48), glass); lens.position.set(GX, GY, 0.09); scene.add(lens);
  const port = (x, y) => { const p = P.cyl(0.008, 0.04, new THREE.MeshStandardMaterial({ color: 0xc9a04a, metalness: 0.8, roughness: 0.3 }), 12); p.position.set(x, y, 0.04); scene.add(p); return V(x, y + 0.02, 0.04); };
  const gHi = port(GX - 0.06, GY + GR + 0.01), gLo = port(GX + 0.06, GY + GR + 0.01);

  // ---------------------------------------------------------------- tubing: tip to a tee, tee to each HIGH side
  const tee = V(DX + 0.1, DY - 0.28, 0.05);
  const hose = pts => { const h = P.tube(pts, 0.0055, hoseM, { bend: 0.04 }); scene.add(h); return h; };
  hose([V(DX + 0.1, DY - 0.15, 0.08), V(DX + 0.1, DY - 0.22, 0.07), tee]);
  hose([tee, V(uHi.x, tee.y, 0.05), V(uHi.x, uHi.y + 0.05, 0.04), uHi]);
  hose([tee, V(iHi.x, tee.y - 0.02, 0.05), V(iHi.x, iHi.y + 0.06, 0.04), iHi]);
  hose([tee, V(gHi.x, tee.y - 0.04, 0.05), V(gHi.x, gHi.y + 0.06, 0.04), gHi]);
  const teeM = P.box(0.03, 0.03, 0.03, new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.7, roughness: 0.3 }), 0.004); teeM.position.copy(tee); scene.add(teeM);

  // ---------------------------------------------------------------- labels
  const Lb = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  const lab = {
    duct: Lb('duct, static pressure tip through the wall', V(DX, DY + 0.16, 0.1)),
    ut: Lb('U-TUBE', V(UX, 0.15, 0.05), 'lo'),
    it: Lb('INCLINED (1 in 10 slope)', V(IX0 + 0.27, 0.15, 0.05), 'lo'),
    dg: Lb('DIAPHRAGM GAUGE', V(GX, GY - GR - 0.07, 0.05), 'lo'),
    uR: Lb('', V(UX + 0.05, UY0 + UH + 0.1, 0.05)),
    iR: Lb('', V(IX0 + 0.3, IY0 + 0.17, 0.05)),
    gR: Lb('', V(GX + 0.05, GY + GR + 0.1, 0.05)),
    open: Lb('the other side of each is open to the room', V(0.55, 0.98, 0.05)),
  };
  const state = Lb('', V(0.55, 1.28, 0), 'hi');

  let p = 0.5, t = 0;
  const fmt = v => v.toFixed(2) + ' in. w.c. (' + Math.round(v * PA) + ' Pa)';
  const show = () => {
    // U-tube: each surface moves half the height difference
    const h = p * IN, base = UZ;
    const hiTop = base - h / 2, loTop = base + h / 2;
    [[legs[0], hiTop], [legs[1], loTop]].forEach(([c, top]) => { const L = top - UY0; c.scale.y = L; c.position.y = UY0 + L / 2; });
    // inclined: liquid front travels p / SLOPE along the tube, clipped at the open end
    const over = p > IRANGE, s = Math.min(ILEN - 0.01, 0.03 + p * IN / SLOPE);
    iLiq.scale.y = s; iLiq.position.copy(V(IX0, IY0, 0.03).addScaledVector(dirI, s / 2));
    // dial
    needle.rotation.z = G0 - Math.min(p, GMAX * 1.03) / GMAX * SW;
    lab.uR.setText('height difference ' + (p * IN * 1000).toFixed(1) + ' mm = ' + fmt(p));
    lab.iR.setText(over ? 'over range: past 1.0 in. w.c. full scale, use another gauge' : 'liquid travels ' + (Math.min(p, IRANGE) * IN / SLOPE * 1000).toFixed(0) + ' mm along the slope = ' + fmt(p));
    lab.gR.setText(p > GMAX ? 'past full scale' : fmt(p));
    state.setText(p === 0 ? 'Fan off: all three read zero. Zero each instrument before reading' : 'Duct static ' + fmt(p) + ' against the room');
  };
  const PRESET = { running: 0.5, low: 0.1, zero: 0 };
  const S = {
    camera: { pos: [0.12, 0.76, 2.15], target: [0.12, 0.74, 0], fov: 36 },
    floorY: -0.05,
    minDistance: 0.25,
    modes: [{ id: 'running', label: 'Fan running 0.50' }, { id: 'low', label: 'Low 0.10' }, { id: 'zero', label: 'Fan off' }],
    sliders: [{ id: 'p', label: 'Duct static', min: 0, max: 2.2, step: 0.01, value: 0.5, unit: ' in. w.c.' }],
    setMode(id) { p = PRESET[id]; show(); S.sliders[0].sync && S.sliders[0].sync(p); },
    setSlider(id, v) { p = v; show(); },
    settle() { show(); },
    update(dt) { t += dt; const sp = 0.15 + 0.5 * Math.sqrt(p);
      ap.forEach((a, i) => { a.x = (a.x + dt * sp / 0.9) % 1; dummy.position.set(DX - 0.4 + a.x * 0.8, DY + a.y, a.z); dummy.updateMatrix(); airM.setMatrixAt(i, dummy.matrix); }); airM.instanceMatrix.needsUpdate = true; },
    info: {},
  };
  S.update(0); show();
  return S;
}
