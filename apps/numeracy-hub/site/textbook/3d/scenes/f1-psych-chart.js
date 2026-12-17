// Psychrometric chart with a working cooling coil, Level 2 F1. The chart is drawn from CoolProp values for sea
// level (101.325 kPa): RH curves at 20, 40, 60, 80 and 100%, and wet bulb lines at 10, 15, 20 and 25 C. Beside it, a
// cutaway duct carries air through a finned cooling coil. The slider moves a tracked parcel of air through the coil
// depth, and its state point moves from A (26 C, 50% RH, entering) to B (13 C, 90% RH, leaving) along the straight
// line the 2D figure draws. The panel reads dry bulb, RH, humidity ratio, dew point and enthalpy for that point,
// computed with CoolProp. Water drips from the coil because the coil is colder than the dew point. The points
// between A and B are an illustration of the straight-line process, not a coil model.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const DATA = {"pts":[[26.0,10.544,50.0,53.02,14.78],[25.35,10.438,51.5,52.09,14.63],[24.7,10.331,53.0,51.15,14.47],[24.05,10.225,54.5,50.21,14.32],[23.4,10.119,56.1,49.28,14.16],[22.75,10.013,57.7,48.34,14.0],[22.1,9.907,59.4,47.4,13.84],[21.45,9.801,61.2,46.47,13.68],[20.8,9.695,63.0,45.53,13.51],[20.15,9.589,64.9,44.6,13.34],[19.5,9.483,66.8,43.66,13.18],[18.85,9.377,68.8,42.73,13.01],[18.2,9.271,70.9,41.8,12.84],[17.55,9.165,73.0,40.86,12.66],[16.9,9.059,75.2,39.93,12.49],[16.25,8.952,77.5,38.99,12.31],[15.6,8.846,79.8,38.06,12.13],[14.95,8.74,82.3,37.13,11.95],[14.3,8.634,84.8,36.2,11.77],[13.65,8.528,87.3,35.26,11.59],[13.0,8.422,90.0,34.33,11.4]],"rh":{"20":[[0,0.754],[1,0.811],[2,0.871],[3,0.936],[4,1.004],[5,1.077],[6,1.155],[7,1.238],[8,1.325],[9,1.419],[10,1.518],[11,1.623],[12,1.734],[13,1.852],[14,1.977],[15,2.11],[16,2.25],[17,2.399],[18,2.556],[19,2.722],[20,2.897],[21,3.082],[22,3.278],[23,3.485],[24,3.703],[25,3.933],[26,4.175],[27,4.43],[28,4.699],[29,4.983],[30,5.281],[31,5.595],[32,5.925],[33,6.272],[34,6.637],[35,7.02],[36,7.423],[37,7.846],[38,8.29],[39,8.756],[40,9.245],[41,9.757],[42,10.295],[43,10.858],[44,11.449],[45,12.068]],"40":[[0,1.51],[1,1.624],[2,1.745],[3,1.875],[4,2.012],[5,2.159],[6,2.314],[7,2.48],[8,2.656],[9,2.844],[10,3.043],[11,3.254],[12,3.478],[13,3.715],[14,3.967],[15,4.234],[16,4.516],[17,4.816],[18,5.132],[19,5.467],[20,5.821],[21,6.196],[22,6.591],[23,7.009],[24,7.45],[25,7.915],[26,8.406],[27,8.924],[28,9.47],[29,10.046],[30,10.652],[31,11.291],[32,11.964],[33,12.672],[34,13.417],[35,14.2],[36,15.025],[37,15.892],[38,16.803],[39,17.761],[40,18.768],[41,19.826],[42,20.936],[43,22.103],[44,23.327],[45,24.613]],"60":[[0,2.268],[1,2.439],[2,2.622],[3,2.816],[4,3.023],[5,3.243],[6,3.478],[7,3.728],[8,3.993],[9,4.275],[10,4.575],[11,4.893],[12,5.231],[13,5.589],[14,5.97],[15,6.372],[16,6.799],[17,7.252],[18,7.73],[19,8.237],[20,8.773],[21,9.34],[22,9.939],[23,10.573],[24,11.242],[25,11.949],[26,12.695],[27,13.483],[28,14.315],[29,15.192],[30,16.116],[31,17.092],[32,18.12],[33,19.203],[34,20.344],[35,21.547],[36,22.813],[37,24.146],[38,25.55],[39,27.028],[40,28.583],[41,30.22]],"80":[[0,3.028],[1,3.257],[2,3.5],[3,3.76],[4,4.037],[5,4.332],[6,4.646],[7,4.98],[8,5.336],[9,5.714],[10,6.115],[11,6.542],[12,6.994],[13,7.475],[14,7.985],[15,8.526],[16,9.099],[17,9.706],[18,10.35],[19,11.031],[20,11.753],[21,12.516],[22,13.323],[23,14.177],[24,15.08],[25,16.035],[26,17.043],[27,18.108],[28,19.234],[29,20.422],[30,21.676],[31,22.999],[32,24.396],[33,25.87],[34,27.425],[35,29.065]],"100":[[0,3.79],[1,4.076],[2,4.382],[3,4.708],[4,5.055],[5,5.425],[6,5.819],[7,6.238],[8,6.684],[9,7.158],[10,7.663],[11,8.199],[12,8.768],[13,9.372],[14,10.013],[15,10.694],[16,11.415],[17,12.181],[18,12.991],[19,13.851],[20,14.76],[21,15.724],[22,16.744],[23,17.823],[24,18.965],[25,20.173],[26,21.451],[27,22.802],[28,24.229],[29,25.738],[30,27.333],[31,29.018]]},"wb":{"10":[[10,7.663],[11,7.251],[12,6.84],[13,6.429],[14,6.019],[15,5.61],[16,5.201],[17,4.793],[18,4.385],[19,3.979],[20,3.572],[21,3.167],[22,2.762],[23,2.357],[24,1.954],[25,1.55],[26,1.148],[27,0.746],[28,0.344]],"15":[[15,10.694],[16,10.278],[17,9.862],[18,9.447],[19,9.033],[20,8.619],[21,8.206],[22,7.794],[23,7.382],[24,6.971],[25,6.56],[26,6.15],[27,5.741],[28,5.332],[29,4.924],[30,4.517],[31,4.11],[32,3.704],[33,3.298],[34,2.893],[35,2.489],[36,2.085],[37,1.681],[38,1.279],[39,0.877],[40,0.475],[41,0.074]],"20":[[20,14.76],[21,14.339],[22,13.918],[23,13.498],[24,13.078],[25,12.66],[26,12.241],[27,11.824],[28,11.407],[29,10.991],[30,10.575],[31,10.16],[32,9.745],[33,9.332],[34,8.918],[35,8.506],[36,8.094],[37,7.683],[38,7.272],[39,6.862],[40,6.452],[41,6.044],[42,5.635],[43,5.228],[44,4.821],[45,4.414]],"25":[[25,20.173],[26,19.746],[27,19.318],[28,18.892],[29,18.466],[30,18.041],[31,17.616],[32,17.192],[33,16.769],[34,16.347],[35,15.925],[36,15.503],[37,15.083],[38,14.663],[39,14.243],[40,13.825],[41,13.407],[42,12.989],[43,12.572],[44,12.156],[45,11.74]]}};
  const PTS = DATA.pts;                                  // [db C, W g/kg, RH %, h kJ/kg, dew point C]
  // chart frame in world units: dry bulb 0 to 45 C across, humidity ratio 0 to 30 g/kg up
  const X0 = 0, X1 = 2.0, Y0 = 0.15, Y1 = 1.35, Z = 0;
  const cx = t => X0 + (X1 - X0) * t / 45, cy = w => Y0 + (Y1 - Y0) * w / 30;
  const DW = 2.5, DH = 1.62, DX = 0.95, DY = 0.73;        // decal size and centre
  const chart = P.decal(DW, DH, (g, W, H) => {
    const s = W / DW, px = x => (x - (DX - DW / 2)) * s, py = y => (DY + DH / 2 - y) * s;
    g.fillStyle = hx(0xfbfaf6); g.fillRect(0, 0, W, H);
    g.strokeStyle = hx(0xd9d4cc); g.lineWidth = 1.5;
    for (let t = 0; t <= 45; t += 5) { g.beginPath(); g.moveTo(px(cx(t)), py(cy(0))); g.lineTo(px(cx(t)), py(cy(30))); g.stroke(); }
    for (let w = 0; w <= 30; w += 5) { g.beginPath(); g.moveTo(px(cx(0)), py(cy(w))); g.lineTo(px(cx(45)), py(cy(w))); g.stroke(); }
    const poly = (pts, col, lw, dash) => { g.strokeStyle = col; g.lineWidth = lw; g.setLineDash(dash || []); g.beginPath(); pts.forEach(([t, w], i) => { const X = px(cx(t)), Y = py(cy(Math.min(w, 30))); i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.stroke(); g.setLineDash([]); };
    Object.entries(DATA.rh).forEach(([r, pts]) => poly(pts, hx(0x16338c), r === '100' ? 5 : 2.2));
    Object.entries(DATA.wb).forEach(([b, pts]) => poly(pts, hx(0xbf8d00), 2.2, [10, 8]));
    g.fillStyle = hx(0x1a1a1a); g.font = Math.round(0.045 * s) + 'px Arial'; g.textAlign = 'center';
    for (let t = 0; t <= 45; t += 5) g.fillText(String(t), px(cx(t)), py(cy(0)) + 0.06 * s);
    g.textAlign = 'left'; for (let w = 0; w <= 30; w += 5) g.fillText(String(w), px(cx(45)) + 0.02 * s, py(cy(w)) + 0.015 * s);
    g.textAlign = 'center'; g.fillText('dry bulb temperature, C', px(cx(22.5)), py(cy(0)) + 0.12 * s);
    g.save(); g.translate(px(cx(45)) + 0.14 * s, py(cy(15))); g.rotate(Math.PI / 2); g.fillText('humidity ratio, g/kg', 0, 0); g.restore();
    g.fillStyle = hx(0x16338c); g.font = Math.round(0.04 * s) + 'px Arial';
    Object.entries(DATA.rh).forEach(([r, pts]) => { if (r === '100') return; const ok = pts.filter(q => q[1] <= 26 && q[0] <= 41); const q = ok[ok.length - 1]; g.textAlign = 'right'; g.fillText(r + '%', px(cx(q[0])) - 0.015 * s, py(cy(q[1])) - 0.012 * s); g.textAlign = 'center'; });
    g.textAlign = 'right'; g.fillText('saturation (100% RH)', px(cx(26.5)), py(cy(25))); g.textAlign = 'center';
    g.fillStyle = hx(0xbf8d00); Object.entries(DATA.wb).forEach(([b, pts]) => g.fillText('WB ' + b, px(cx(pts[0][0])) - 0.07 * s, py(cy(pts[0][1])) - 0.02 * s));
    g.fillStyle = hx(0x1a1a1a); g.font = 'bold ' + Math.round(0.055 * s) + 'px Arial'; g.textAlign = 'left';
    g.fillText('Psychrometric chart, sea level', px(cx(0)), py(cy(30)) - 0.05 * s);
  }, 800);
  chart.material = new THREE.MeshBasicMaterial({ map: chart.material.map, toneMapped: false });
  chart.position.set(DX, DY, Z); scene.add(chart);
  const back = P.box(DW + 0.06, DH + 0.06, 0.03, new THREE.MeshStandardMaterial({ color: 0x4a4e54, roughness: 0.6 }), 0.006); back.position.set(DX, DY, Z - 0.02); scene.add(back);

  // process line A to B and the moving state point
  const lineM = new THREE.MeshStandardMaterial({ color: 0xd2181f, roughness: 0.4 });
  const pA = V(cx(PTS[0][0]), cy(PTS[0][1]), 0.02), pB = V(cx(PTS[20][0]), cy(PTS[20][1]), 0.02);
  scene.add(P.tube([pA, pB], 0.008, lineM));
  [pA, pB].forEach(p => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.022, 20, 14), lineM); d.position.copy(p); scene.add(d); });
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.03, 24, 16), new THREE.MeshStandardMaterial({ color: 0xffbc00, emissive: 0xffbc00, emissiveIntensity: 0.6 }));
  scene.add(dot);
  const dewM = new THREE.MeshStandardMaterial({ color: 0x16338c, roughness: 0.5 });
  const dew = P.box(1, 0.006, 0.006, dewM, 0.001); scene.add(dew);
  const dewDot = new THREE.Mesh(new THREE.SphereGeometry(0.018, 16, 12), dewM); scene.add(dew); scene.add(dewDot);

  // duct with a cooling coil, front and top left off
  const DUX = -1.5, DUY = 0.55, DUZ = 0.45, LEN = 2.2, WD = 0.62, HT = 0.52;
  const sheet = new THREE.MeshStandardMaterial({ color: 0xb8bdc2, metalness: 0.55, roughness: 0.35, side: THREE.DoubleSide });
  const bx = (w, h, d, mat, x, y, z) => { const b = P.box(w, h, d, mat, 0.003); b.position.set(x, y, z); scene.add(b); return b; };
  bx(LEN, 0.01, WD, sheet, DUX, DUY - HT / 2, DUZ);
  bx(LEN, HT, 0.01, sheet, DUX, DUY, DUZ - WD / 2);
  const coil = P.finCoil({ w: WD - 0.04, h: HT - 0.04, d: 0.16, rows: 4, passes: 8, fpi: 10 }); coil.rotation.y = Math.PI / 2; coil.position.set(DUX, DUY, DUZ); scene.add(coil);
  const pan = bx(0.3, 0.03, WD - 0.04, new THREE.MeshStandardMaterial({ color: 0x4a4e54, metalness: 0.5, roughness: 0.4 }), DUX, DUY - HT / 2 + 0.02, DUZ);
  const air = P.airStream({ from: V(DUX - LEN / 2 + 0.05, DUY, DUZ), to: V(DUX + LEN / 2 - 0.05, DUY, DUZ), spread: [HT * 0.7, WD * 0.7], n: 140, color: 0x9fd3ff, size: 0.008, speed: 0.4 }); scene.add(air);
  const parcel = new THREE.Mesh(new THREE.SphereGeometry(0.04, 24, 16), new THREE.MeshStandardMaterial({ color: 0xffbc00, emissive: 0xffbc00, emissiveIntensity: 0.6 })); scene.add(parcel);
  const ND = 24, dropM = new THREE.MeshStandardMaterial({ color: 0x99c8ee, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.85 });
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.008, 10, 8), dropM, ND); scene.add(drops);
  const dmy = new THREE.Object3D(), rnd = (i, k) => { const q = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return q - Math.floor(q); };

  // readout panel
  const panel = P.decal(0.95, 0.42, () => {}, 900);
  panel.material = new THREE.MeshBasicMaterial({ map: panel.material.map, toneMapped: false }); panel.position.set(DUX, 1.25, DUZ - WD / 2); scene.add(panel);
  const Lb = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  Lb('A  26 C, 50% RH (entering)', V(pA.x + 0.05, pA.y + 0.07, 0.03));
  Lb('B  13 C, 90% RH (leaving)', V(pB.x + 0.05, pB.y - 0.14, 0.03));
  Lb('cooling coil', V(DUX, DUY + HT / 2 + 0.07, DUZ));
  Lb('condensate', V(DUX + 0.22, DUY - HT / 2 + 0.02, DUZ + 0.3));
  const dewL = Lb('', V(0, 0, 0.03), 'lo');
  const state = Lb('', V(0.2, 1.72, 0.2), 'hi');

  let f = 0, t = 0;
  const show = () => {
    const i = Math.min(19, Math.floor(f * 20)), u = f * 20 - i, a = PTS[i], b = PTS[i + 1];
    const q = a.map((v, k) => v + (b[k] - v) * u);
    dot.position.set(cx(q[0]), cy(q[1]), 0.03);
    const xd = cx(q[4]);
    dew.scale.x = Math.max(0.001, dot.position.x - xd); dew.position.set((dot.position.x + xd) / 2, dot.position.y, 0.025);
    dewDot.position.set(xd, dot.position.y, 0.03);
    dewL.setText('dew point ' + q[4].toFixed(1) + ' C'); dewL.position.set(xd - 0.3, dot.position.y + 0.1, 0.03);
    parcel.position.set(DUX - 0.08 + 0.16 * f, DUY, DUZ + 0.36);
    const g = panel.material.map.image.getContext('2d'), W = g.canvas.width, H = g.canvas.height;
    g.fillStyle = hx(0x1a1a1a); g.fillRect(0, 0, W, H); g.fillStyle = hx(0xffebb2); g.font = 'bold ' + Math.round(H * 0.13) + 'px Arial'; g.textAlign = 'left';
    const rows = ['Dry bulb  ' + q[0].toFixed(1) + ' C', 'RH  ' + q[2].toFixed(0) + ' %', 'Humidity ratio  ' + q[1].toFixed(2) + ' g/kg', 'Dew point  ' + q[4].toFixed(1) + ' C', 'Enthalpy  ' + q[3].toFixed(1) + ' kJ/kg'];
    rows.forEach((r, k) => g.fillText(r, W * 0.06, H * (0.19 + k * 0.18)));
    panel.material.map.needsUpdate = true;
    state.setText(f < 0.02 ? 'A: air entering the coil' : f > 0.98 ? 'B: air leaving the coil, cooler and drier' : 'Through the coil: dry bulb and humidity ratio both fall');
  };
  const S = {
    camera: { pos: [-0.2, 1.0, 5.0], target: [-0.2, 0.78, 0.1], fov: 42 },
    floorY: -0.05,
    minDistance: 0.6,
    modes: [{ id: 'enter', label: 'Entering (A)' }, { id: 'mid', label: 'Halfway' }, { id: 'leave', label: 'Leaving (B)' }],
    sliders: [{ id: 'f', label: 'Through the coil', min: 0, max: 1, step: 0.01, value: 0, unit: '' }],
    setMode(id) { f = { enter: 0, mid: 0.5, leave: 1 }[id]; show(); S.sliders[0].sync && S.sliders[0].sync(f); },
    setSlider(id, v) { f = v; show(); },
    settle() { show(); },
    update(dt) {
      t += dt; air.userData.update && air.userData.update(dt);
      for (let i = 0; i < ND; i++) {
        const a = (rnd(i, 1) + t * (0.5 + rnd(i, 2) * 0.4)) % 1;
        dmy.position.set(DUX + (rnd(i, 3) - 0.5) * 0.14, DUY - HT / 2 + 0.24 - a * 0.2, DUZ + (rnd(i, 4) - 0.5) * (WD - 0.1));
        dmy.updateMatrix(); drops.setMatrixAt(i, dmy.matrix);
      }
      drops.instanceMatrix.needsUpdate = true;
    },
    info: {},
  };
  show(); S.update(0);
  return S;
}
