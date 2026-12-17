// Inside a Bourdon tube gauge, with the cover glass off. Pressure enters the socket at the fixed end of a curved tube
// whose cross section is a flattened oval. As pressure rises the oval tries to go round, which uncurls the tube a little,
// and its free end moves outward. A link pulls the toothed sector round its pivot, the sector turns the small pinion on the
// pointer shaft, and the pointer swings across the dial. The hairspring takes up play in the gears. The faint outline is
// the tube at zero pressure. The tube's movement is exaggerated so it can be seen, and the dial is marked from this same
// mechanism, the way a real gauge is calibrated.
import * as L from '../lab.js';

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const ease = x => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));

  const base = P.box(0.34, 0.03, 0.22, m.charcoal, 0.006); base.position.y = 0.015; scene.add(base);
  const G = new THREE.Group(); G.position.set(0, 0.19, 0); scene.add(G);

  // ---------------------------------------------------------------- the tube: an arc that uncurls with pressure
  const C = [0, 0.003], R0 = 0.033, A0 = -75 * Math.PI / 180, SWEEP = 265 * Math.PI / 180, LTOT = R0 * SWEEP;
  let UNCURL = 0.085;                                                       // tuned below so full scale is 270 degrees
  const P0 = [C[0] + R0 * Math.cos(A0), C[1] + R0 * Math.sin(A0)], TH0 = A0 + Math.PI / 2;
  const at = (p, l) => {
    const k = (1 / R0) * (1 - UNCURL * p), th = TH0 + k * l;
    return [-(P0[0] + (Math.sin(th) - Math.sin(TH0)) / k), P0[1] + (Math.cos(TH0) - Math.cos(th)) / k];   // coiled clockwise from the socket
  };
  const oval = new THREE.Shape(); oval.absellipse(0, 0, 0.0017, 0.0046, 0, Math.PI * 2, false);
  const tubeGeo = p => {
    const pts = []; for (let i = 0; i <= 60; i++) { const [x, y] = at(p, (LTOT * i) / 60); pts.push(V(x, y, 0)); }
    return new THREE.ExtrudeGeometry(oval, { steps: 120, bevelEnabled: false, extrudePath: new THREE.CatmullRomCurve3(pts) });
  };
  const bronze = new THREE.MeshPhysicalMaterial({ color: 0xc08a4a, metalness: 1, roughness: 0.28, clearcoat: 0.3 });
  const tube = new THREE.Mesh(tubeGeo(0), bronze); tube.castShadow = true; G.add(tube);
  const ghost = new THREE.Mesh(tubeGeo(0), new THREE.MeshBasicMaterial({ color: 0x16338c, transparent: true, opacity: 0.18, depthWrite: false })); ghost.scale.z = 1.02; G.add(ghost);
  const tip = P.box(0.007, 0.006, 0.01, m.brass, 0.0012); G.add(tip);
  const tipPin = P.cyl(0.0012, 0.014, m.chrome, 12); tipPin.rotation.x = Math.PI / 2; G.add(tipPin);

  // socket at the fixed end, with the threaded stem below the case
  const socket = P.box(0.016, 0.022, 0.014, m.brass, 0.002); socket.position.set(-P0[0] + 0.002, P0[1] - 0.011, 0); G.add(socket);
  const hex = P.hexNut(0.011, 0.012, m.brass); hex.position.set(socket.position.x, -0.072, 0); G.add(hex);
  const stem = P.cyl(0.0055, 0.06, m.brass, 20); stem.position.set(socket.position.x, -0.09, 0); G.add(stem);
  for (let i = 0; i < 7; i++) { const th = new THREE.Mesh(new THREE.TorusGeometry(0.0056, 0.0007, 6, 24), m.brass); th.rotation.x = Math.PI / 2; th.position.set(socket.position.x, -0.106 + i * 0.0032, 0); G.add(th); }
  const pipe = P.cyl(0.011, 0.07, m.steel, 24); pipe.position.set(socket.position.x, 0.065, 0); scene.add(pipe);

  // ---------------------------------------------------------------- the movement: sector, pinion, pointer, hairspring
  const RP = 0.0026, RS = 0.016, PS = [0, -(RS + RP)], RA = 0.031, GA0 = -7.5 * Math.PI / 180;            // long tail so the link runs along the tip's travel
  const sector = new THREE.Group(); sector.position.set(PS[0], PS[1], 0.002); G.add(sector);
  const sShape = new THREE.Shape(); const a1 = 52 * Math.PI / 180, a2 = 128 * Math.PI / 180, nT = 30;
  sShape.moveTo(0.0025 * Math.cos(a1), 0.0025 * Math.sin(a1));
  for (let i = 0; i <= nT; i++) {
    const a = a1 + ((a2 - a1) * i) / nT, r = i % 2 ? RS + 0.0009 : RS - 0.0006;
    sShape.lineTo(r * Math.cos(a), r * Math.sin(a));
  }
  sShape.lineTo(0.0025 * Math.cos(a2), 0.0025 * Math.sin(a2));
  sShape.lineTo(0.0035 * Math.cos(GA0 - 0.4), 0.0035 * Math.sin(GA0 - 0.4));
  sShape.lineTo((RA + 0.002) * Math.cos(GA0 - 0.05), (RA + 0.002) * Math.sin(GA0 - 0.05));
  sShape.lineTo((RA + 0.002) * Math.cos(GA0 + 0.12), (RA + 0.002) * Math.sin(GA0 + 0.12));
  sShape.lineTo(0.0035 * Math.cos(GA0 + 0.5), 0.0035 * Math.sin(GA0 + 0.5)); sShape.lineTo(0.0025 * Math.cos(a1 - 0.6), 0.0025 * Math.sin(a1 - 0.6)); sShape.closePath();
  const brassM = new THREE.MeshPhysicalMaterial({ color: 0xd9b45a, metalness: 1, roughness: 0.22, clearcoat: 0.4 });
  sector.add(L.extrude(sShape, 0.0016, brassM));
  const sPivot = P.cyl(0.0016, 0.012, m.chrome, 12); sPivot.rotation.x = Math.PI / 2; sector.add(sPivot);
  const armPin = P.cyl(0.0011, 0.008, m.chrome, 12); armPin.rotation.x = Math.PI / 2; armPin.position.set(RA * Math.cos(GA0), RA * Math.sin(GA0), 0); sector.add(armPin);
  const pinion = new THREE.Group(); pinion.position.set(0, 0, 0.002); G.add(pinion);
  pinion.add(L.extrude(L.gearShape(12, RP - 0.0006, RP + 0.0007, 0), 0.0024, m.chrome));
  const shaft = P.cyl(0.0009, 0.026, m.chrome, 12); shaft.rotation.x = Math.PI / 2; shaft.position.z = 0.004; G.add(shaft);
  const spiral = []; for (let i = 0; i <= 160; i++) { const a = i * 0.22, r = 0.0026 + 0.0000415 * i; spiral.push(V(r * Math.cos(a), r * Math.sin(a), -0.0035)); }
  G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiral), 300, 0.00028, 5, false), brassM));
  const bridge = new THREE.Shape(); bridge.moveTo(-0.006, 0.004); bridge.lineTo(0.006, 0.004); bridge.lineTo(0.008, PS[1] - 0.004); bridge.lineTo(-0.008, PS[1] - 0.004); bridge.closePath();
  const plate = L.extrude(bridge, 0.0015, new THREE.MeshPhysicalMaterial({ color: 0xbfa060, metalness: 0.9, roughness: 0.35 })); plate.position.z = -0.006; G.add(plate);
  const link = new THREE.Mesh(new THREE.CylinderGeometry(0.0008, 0.0008, 1, 10), m.chrome); link.position.z = 0.0035; G.add(link);

  // solve the four-bar: find the sector angle that keeps the link its own length
  const tipAt = p => at(p, LTOT);
  const armAt = b => [PS[0] + RA * Math.cos(GA0 + b), PS[1] + RA * Math.sin(GA0 + b)];
  const T0 = tipAt(0), A00 = armAt(0), LINK = Math.hypot(T0[0] - A00[0], T0[1] - A00[1]);
  const solve = (p, b0 = 0) => {
    const T = tipAt(p), f = b => { const A = armAt(b); return Math.hypot(T[0] - A[0], T[1] - A[1]) - LINK; };
    let b = b0; for (let i = 0; i < 30; i++) { const d = (f(b + 1e-5) - f(b - 1e-5)) / 2e-5; if (Math.abs(d) < 1e-9) break; b -= Math.max(-0.05, Math.min(0.05, f(b) / d)); }
    return b;
  };
  const solveC = p => { let b = 0; for (let i = 1; i <= 24; i++) b = solve((p * i) / 24, b); return b; };   // follow the linkage from zero
  const RATIO = RS / RP, PHI0 = 225 * Math.PI / 180;
  for (let i = 0; i < 6; i++) { const b = solveC(0.92); UNCURL *= (1.5 * Math.PI / RATIO) / Math.abs(b); }   // like setting the link on a real gauge
  const pointerAngle = b => PHI0 - b * RATIO;                                // the pointer turns with the pinion
  // calibrate the dial from the mechanism itself
  const MAXKPA = 1000, ticks = []; { let b = 0; for (let v = 0; v <= MAXKPA; v += 20) { b = solve(v / MAXKPA * 0.92, b); ticks.push([v, pointerAngle(b)]); } }
  const RO = 0.057, RI = 0.036;
  const dialTex = (() => {
    const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
    const px = (r, a) => [N / 2 + (r / RO) * (N / 2) * Math.cos(a), N / 2 - (r / RO) * (N / 2) * Math.sin(a)];
    g.fillStyle = 'rgb(247,244,241)'; g.beginPath(); g.arc(N / 2, N / 2, N / 2, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgb(26,21,18)'; g.lineCap = 'round';
    g.lineWidth = 6; g.beginPath(); const aS = ticks[0][1], aE = ticks[ticks.length - 1][1];
    g.arc(N / 2, N / 2, (0.0535 / RO) * N / 2, -aS, -aE, false); g.stroke();
    // red band over the top tenth of the range
    g.strokeStyle = 'rgb(196, 96, 43)'; g.lineWidth = 16; g.beginPath(); g.arc(N / 2, N / 2, (0.0512 / RO) * N / 2, -ticks[45][1], -aE, false); g.stroke();
    g.strokeStyle = 'rgb(26,21,18)';
    for (const [v, a] of ticks) {
      const major = v % 100 === 0, [x1, y1] = px(0.0535, a), [x2, y2] = px(major ? 0.046 : 0.0495, a);
      g.lineWidth = major ? 7 : 3; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      if (v % 200 === 0) { const [tx, ty] = px(0.0415, a); g.fillStyle = 'rgb(26,21,18)'; g.font = 'bold 44px Archivo, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(v), tx, ty); }
    }
    g.fillStyle = 'rgb(74,78,84)'; g.font = 'bold 34px Archivo, Arial, sans-serif'; g.textAlign = 'center'; g.fillText('kPa', N / 2, N / 2 + (0.046 / RO) * N / 2);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  })();
  const dialGeo = new THREE.RingGeometry(RI, RO, 128, 1);
  { const pos = dialGeo.attributes.position, uv = dialGeo.attributes.uv; for (let i = 0; i < pos.count; i++) uv.setXY(i, 0.5 + pos.getX(i) / (2 * RO), 0.5 + pos.getY(i) / (2 * RO)); }
  const dial = new THREE.Mesh(dialGeo, new THREE.MeshPhysicalMaterial({ map: dialTex, roughness: 0.5, clearcoat: 0.3 })); dial.position.z = 0.009; G.add(dial);
  const ptr = new THREE.Group(); ptr.position.z = 0.0125; G.add(ptr);
  const pShape = new THREE.Shape(); pShape.moveTo(-0.009, -0.0016); pShape.lineTo(0.051, -0.0004); pShape.lineTo(0.053, 0); pShape.lineTo(0.051, 0.0004); pShape.lineTo(-0.009, 0.0016); pShape.closePath();
  ptr.add(L.extrude(pShape, 0.0012, new THREE.MeshPhysicalMaterial({ color: 0xd2181f, metalness: 0.2, roughness: 0.3, clearcoat: 0.8 })));
  const hubCap = P.cyl(0.0034, 0.003, m.chrome, 20); hubCap.rotation.x = Math.PI / 2; hubCap.position.z = 0.0012; ptr.add(hubCap);

  // case: back, open rim and bezel, glass removed
  const caseM = new THREE.MeshPhysicalMaterial({ color: 0x24262a, metalness: 0.6, roughness: 0.35, clearcoat: 0.6 });
  const back = P.cyl(0.062, 0.004, caseM, 64); back.rotation.x = Math.PI / 2; back.position.z = -0.012; G.add(back);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.0625, 0.0625, 0.026, 96, 1, true), caseM); rim.rotation.x = Math.PI / 2; rim.position.z = 0.001; rim.material.side = THREE.DoubleSide; G.add(rim);
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.0628, 0.0022, 12, 96), m.chrome); bezel.position.z = 0.014; G.add(bezel);

  // pressure coming in
  const inflow = L.stream([V(socket.position.x, -0.25, 0.0), V(socket.position.x, -0.05, 0)].map(v => v.add(V(0, 0.19, 0))), { f0: 0.2, f1: 1, n: 14, size: 0.004, speed: 0.18 });
  scene.add(inflow);

  const Lb = (t, p, cls) => ctx.label(t, V(...p), cls ? { cls } : {});
  Lb('curved, flattened tube', [-0.03, 0.19 + 0.028, 0.006]);
  Lb('free end moves as pressure rises', [0.04, 0.19 - 0.005, 0.006], 'hi');
  Lb('linkage and gear turn the pointer', [-0.008, 0.19 - 0.022, 0.006], 'lo');
  Lb('pressure enters at the fixed end', [0.008, 0.19 - 0.1, 0.01]);
  const read = Lb('', [-0.075, 0.19 + 0.055, 0], 'hi');

  let tt = 0, last = -1, beta = 0;
  const pose = t => {
    const p = 0.92 * 0.8 * ease(((t % 8) / 4) > 1 ? 2 - (t % 8) / 4 : (t % 8) / 4);
    if (Math.abs(p - last) > 0.003) { last = p; tube.geometry.dispose(); tube.geometry = tubeGeo(p); }
    beta = solve(p, beta);
    const T = tipAt(p), A = armAt(beta);
    tip.position.set(T[0], T[1], 0); tipPin.position.set(T[0], T[1], 0.002);
    sector.rotation.z = beta; pinion.rotation.z = -beta * RATIO;
    const dx = A[0] - T[0], dy = A[1] - T[1], len = Math.hypot(dx, dy);
    link.position.set((A[0] + T[0]) / 2, (A[1] + T[1]) / 2, 0.0035); link.scale.y = len; link.rotation.z = Math.atan2(dy, dx) - Math.PI / 2;
    ptr.rotation.z = pointerAngle(beta);
    inflow.userData.update(1 / 60, true);
    read.setText(`Pressure in: ${Math.round((p / 0.92) * 100) * 10} kPa`);
  };
  return {
    camera: { pos: [0.09, 0.25, 0.3], target: [0, 0.175, 0], fov: 34 },
    minDistance: 0.06,
    phase(t) { tt = t; pose(t); },
    update(dt) { tt += dt; pose(tt); },
    info: {},
  };
}
