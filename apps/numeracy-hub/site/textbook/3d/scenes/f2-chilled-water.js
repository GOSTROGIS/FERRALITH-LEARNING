// Chilled water system, Level 2 F2. A chiller cools water, a pump sends it along the supply main (for example 7 C)
// to two air handler coils, and the water returns warmer (for example 12 C) along the return main. Each coil has a
// control valve. Water is shown as moving dots coloured by temperature, and the panel works the formula
// kW = 4.19 x L/s x rise in K for the flow on the slider, with the 5 K rise of the example temperatures.
// Modes: both valves open, coil 2 throttled by a two-way valve (that coil's flow and the total flow fall), and coil 2
// on a three-way valve (the water it does not need goes round the coil through the bypass, so the total flow stays
// the same). The 40% valve opening is an illustration.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const m = P.mats();
  const bx = (w, h, d, mat, x, y, z) => { const b = P.box(w, h, d, mat, 0.008); b.position.set(x, y, z); scene.add(b); return b; };
  const cold = new THREE.Color(0x3d7fd6), warm = new THREE.Color(0xe36a12), tc = new THREE.Color();
  const col = T => tc.copy(cold).lerp(warm, Math.min(1, Math.max(0, (T - 7) / 5)));
  let flow = 10, mode = 'full', t = 0;

  // ---------------------------------------------------------------- equipment
  const CHX = -2.1;
  bx(1.0, 0.85, 0.8, new THREE.MeshPhysicalMaterial({ color: 0x2f5f9e, roughness: 0.45, metalness: 0.3, clearcoat: 0.4, transparent: true, opacity: 0.35, depthWrite: false }), CHX, 0.45, 0);
  const barrel = P.cyl(0.16, 0.8, new THREE.MeshStandardMaterial({ color: 0x4a4e54, metalness: 0.5, roughness: 0.4 }), 32); barrel.rotation.z = Math.PI / 2; barrel.position.set(CHX, 0.25, 0.1); scene.add(barrel);
  const comp = P.hermeticCompressor({ h: 0.34, r: 0.11 }); comp.position.set(CHX - 0.2, 0.42, -0.2); scene.add(comp);
  const pipeM = new THREE.MeshPhysicalMaterial({ color: 0x8a9096, metalness: 0.2, roughness: 0.2, transparent: true, opacity: 0.3, depthWrite: false });
  const insM = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9 });
  const pipe = (pts, r = 0.035, mat = pipeM) => { scene.add(P.tube(pts, r, mat, { bend: 0.05 })); return P.polyCurve(pts); };
  // pump on the supply
  const PX = -1.25, YS = 0.25, ZS = 0.35, YR = 0.25, ZR = -0.35;
  const pump = P.cyl(0.11, 0.16, new THREE.MeshStandardMaterial({ color: 0x2f5f9e, metalness: 0.4, roughness: 0.4 }), 24); pump.rotation.x = Math.PI / 2; pump.position.set(PX, YS, ZS); scene.add(pump);
  const mot = P.fanMotor(0.08, 0.2); mot.position.set(PX, YS, ZS + 0.18); scene.add(mot);
  const coilAt = x => {
    bx(0.55, 0.7, 0.35, new THREE.MeshPhysicalMaterial({ color: 0xe8e6e1, roughness: 0.5, transparent: true, opacity: 0.35, depthWrite: false }), x, 0.95, 0);
    const c = P.finCoil({ w: 0.48, h: 0.5, d: 0.06, rows: 3, passes: 6 }); c.position.set(x, 0.95, 0); scene.add(c);
  };
  const AX = [0.0, 1.3];
  AX.forEach(coilAt);
  // mains
  const supMain = pipe([V(CHX + 0.5, YS, ZS), V(PX - 0.1, YS, ZS)]);
  const supMain2 = pipe([V(PX + 0.1, YS, ZS), V(AX[0], YS, ZS), V(AX[1], YS, ZS)]);
  const retMain = pipe([V(AX[1], YR, ZR), V(AX[0], YR, ZR), V(CHX + 0.5, YR, ZR)]);
  // branches: supply up into the coil, out of the coil, through the valve, down to the return
  const branch = x => {
    const up = pipe([V(x, YS, ZS), V(x, 0.75, ZS), V(x, 0.75, 0.05)], 0.025);
    const through = P.polyCurve([V(x, 0.75, 0.05), V(x - 0.2, 0.85, 0), V(x + 0.2, 1.0, 0), V(x - 0.2, 1.1, 0), V(x, 1.15, -0.05)]);
    const down = pipe([V(x, 1.15, -0.05), V(x, 1.15, ZR + 0.1), V(x, 0.55, ZR), V(x, YR, ZR)], 0.025);
    const valve = P.cyl(0.05, 0.12, m.brass, 20); valve.position.set(x, 0.62, ZR); scene.add(valve);
    const act = P.box(0.1, 0.1, 0.1, m.charcoal, 0.006); act.position.set(x, 0.75, ZR - 0.1); scene.add(act);
    return { up, through, down };
  };
  const B = AX.map(branch);
  const bypass = pipe([V(AX[1] + 0.12, 0.45, ZS), V(AX[1] + 0.12, 0.45, ZR)], 0.022);
  const bypassG = scene.children[scene.children.length - 1];
  const tee = P.cyl(0.04, 0.1, m.brass, 16); tee.rotation.x = Math.PI / 2; tee.position.set(AX[1] + 0.12, 0.45, ZR + 0.05); scene.add(tee);
  pipe([V(AX[1], YS, ZS), V(AX[1] + 0.12, YS, ZS), V(AX[1] + 0.12, 0.45, ZS)], 0.022);
  const byFeed = scene.children[scene.children.length - 1];

  // ---------------------------------------------------------------- water dots
  const streams = [];
  const dots = (curve, Tfn, n, rate) => {
    const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.022, 10, 8), new THREE.MeshStandardMaterial({ roughness: 0.3, emissive: 0x111111 }), n);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); scene.add(mesh);
    const s = { curve, Tfn, n, rate, mesh, k: Array.from({ length: n }, (_, i) => i / n) }; streams.push(s); return s;
  };
  const sSup = [dots(supMain, () => 7, 14, 1), dots(supMain2, () => 7, 22, 1)];
  const sRet = dots(retMain, () => 12, 30, 1);
  const sB = B.map(b => [dots(b.up, () => 7, 8, 0.5), dots(b.through, u => 7 + 5 * u, 12, 0.5), dots(b.down, () => 12, 10, 0.5)]);
  const sBy = [dots(P.polyCurve([V(AX[1], YS, ZS), V(AX[1] + 0.12, YS, ZS), V(AX[1] + 0.12, 0.45, ZS), V(AX[1] + 0.12, 0.45, ZR)]), () => 7, 10, 0)];
  const dmy = new THREE.Object3D();
  const tick = dt => streams.forEach(s => {
    const visible = s.rate > 0.001; s.mesh.visible = visible; if (!visible) return;
    for (let i = 0; i < s.n; i++) {
      s.k[i] = (s.k[i] + dt * 0.08 * s.rate * flow / 10 / (s.curve.getLength() / 2)) % 1;
      dmy.position.copy(s.curve.getPointAt(s.k[i])); dmy.updateMatrix(); s.mesh.setMatrixAt(i, dmy.matrix); s.mesh.setColorAt(i, col(s.Tfn(s.k[i])));
    }
    s.mesh.instanceMatrix.needsUpdate = true; s.mesh.instanceColor.needsUpdate = true;
  });

  // ---------------------------------------------------------------- panel and labels
  const disp = P.decal(1.3, 0.42, () => {}, 800); disp.material = new THREE.MeshBasicMaterial({ map: disp.material.map, toneMapped: false }); disp.position.set(-1.6, 1.35, -0.4); scene.add(disp);
  const Lb = (tx, p, cls) => { const l = ctx.label(tx, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  Lb('chiller', V(CHX, 0.98, 0.3)); Lb('pump', V(PX, YS + 0.22, ZS + 0.1));
  Lb('supply, for example 7 C', V(-0.6, YS - 0.12, ZS + 0.15), 'lo'); Lb('return, for example 12 C', V(-0.6, YR - 0.12, ZR - 0.1), 'lo');
  Lb('AHU 1', V(AX[0], 1.42, 0)); Lb('AHU 2', V(AX[1], 1.42, 0));
  const vL = Lb('', V(AX[1] + 0.2, 0.62, ZR - 0.15));
  const byL = Lb('', V(AX[1] + 0.45, 0.45, 0));
  const state = Lb('', V(-0.3, 1.85, 0), 'hi');
  const show = () => {
    const thr = mode !== 'full';
    sB[1].forEach(s => { s.rate = thr ? 0.2 : 0.5; });
    sBy[0].rate = mode === 'threeway' ? 0.35 : 0;
    bypassG.visible = byFeed.visible = tee.visible = mode === 'threeway';
    const total = mode === 'twoway' ? flow * 0.7 : flow;
    [...sSup, sRet].forEach(s => { s.rate = total / flow; });
    vL.setText(mode === 'twoway' ? 'two-way valve 40% open' : mode === 'threeway' ? 'three-way valve' : '');
    byL.setText(mode === 'threeway' ? 'bypass round the coil' : '');
    const g = disp.material.map.image.getContext('2d'), W = g.canvas.width, H = g.canvas.height;
    g.fillStyle = hx(0x1a1a1a); g.fillRect(0, 0, W, H); g.fillStyle = hx(0xffebb2); g.textAlign = 'left';
    g.font = 'bold ' + Math.round(H * 0.17) + 'px Arial'; g.fillText('kW = 4.19 x L/s x rise', W * 0.04, H * 0.25);
    g.font = Math.round(H * 0.16) + 'px Arial';
    g.fillText('4.19 x ' + flow.toFixed(1) + ' x 5 = ' + (4.19 * flow * 5).toFixed(1) + ' kW', W * 0.04, H * 0.55);
    g.fillText(mode === 'full' ? 'both coils open, 5 K rise' : mode === 'twoway' ? 'loop flow falls as coil 2 throttles' : 'loop flow stays the same', W * 0.04, H * 0.83);
    disp.material.map.needsUpdate = true;
    state.setText(mode === 'full' ? 'Both valves open: the full flow passes through both coils'
      : mode === 'twoway' ? 'Two-way valve: coil 2 gets less water, so the total flow falls (variable flow, variable speed pump)'
      : 'Three-way valve: the water coil 2 does not need goes round it, so the total flow stays the same');
  };
  const S = {
    camera: { pos: [-0.3, 2.1, 3.9], target: [-0.3, 0.6, 0], fov: 42 },
    floorY: -0.02,
    minDistance: 0.6,
    modes: [{ id: 'full', label: 'Both open' }, { id: 'twoway', label: 'Two-way valve' }, { id: 'threeway', label: 'Three-way valve' }],
    sliders: [{ id: 'flow', label: 'Loop flow', min: 2, max: 15, step: 0.5, value: 10, unit: ' L/s' }],
    setMode(id) { mode = id; show(); },
    setSlider(id, v) { flow = v; show(); },
    settle() { show(); },
    update(dt) { t += dt; tick(dt); },
    info: {},
  };
  show(); S.update(0.01);
  return S;
}
