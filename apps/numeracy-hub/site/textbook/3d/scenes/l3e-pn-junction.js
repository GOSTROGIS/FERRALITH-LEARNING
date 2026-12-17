// A silicon P-N junction, Level 3 E1. The left half is P-type with holes (red) and the right half is N-type with free
// electrons (blue). The gold slab is the depletion region. Modes: no bias, forward bias with carriers crossing and
// current flowing, and reverse bias with a wide depletion region and leakage only.
export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55 }, o));
  const glow = c => std(c, { emissive: c, emissiveIntensity: 0.9 });
  const add = (o, x, y, z, parent = scene) => { o.position.set(x, y, z); parent.add(o); return o; };
  const Lb = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  const flat = m => { m.material = new THREE.MeshBasicMaterial({ map: m.material.map, toneMapped: false, transparent: true }); return m; };
  const fitText = (g, W, t, f, H, bold, y, x, anc) => { let fs = Math.round(H * f); g.font = (bold ? 'bold ' : '') + fs + 'px Arial'; while (g.measureText(t).width > W * 0.92 && fs > 8) { fs--; g.font = (bold ? 'bold ' : '') + fs + 'px Arial'; } g.textAlign = anc || 'left'; g.fillText(t, x, y); };
  const screen = (w, h, ppm) => { const d = flat(P.decal(w, h, () => {}, ppm || 2400)); d.draw = fn => { const c = d.material.map.image, g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); fn(g, c.width, c.height); d.material.map.needsUpdate = true; }; return d; };
  const wire = (pts, c, r) => { const t = P.tube(pts, r || 0.006, std(c)); scene.add(t); return t; };
  const bench = (w, d) => add(P.box(w, 0.06, d, std(0x55585e, { roughness: 0.9 }), 0.006), 0, 0.03, 0);
  bench(2.4, 1.2);
  const W = 1.4, H = 0.42, Dp = 0.42, Y = 0.36;
  const pMat = std(0xf2babc, { transparent: true, opacity: 0.35 }), nMat = std(0xb9c8ef, { transparent: true, opacity: 0.35 });
  const pb = add(P.box(W / 2, H, Dp, pMat, 0.004), -W / 4, Y, 0), nb = add(P.box(W / 2, H, Dp, nMat, 0.004), W / 4, Y, 0);
  pb.renderOrder = nb.renderOrder = 2;
  const dep = add(P.box(1, H + 0.01, Dp + 0.01, std(0xffbc00, { transparent: true, opacity: 0.28, emissive: 0xffbc00, emissiveIntensity: 0.25 }), 0.002), 0, Y, 0);
  const N = 70, sg = new THREE.SphereGeometry(0.018, 14, 10);
  const holes = new THREE.InstancedMesh(sg, glow(0xd2181f), N), elec = new THREE.InstancedMesh(sg, glow(0x16338c), N);
  scene.add(holes); scene.add(elec);
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const hs = Array.from({ length: N }, () => [rnd(), rnd(), rnd()]), es = Array.from({ length: N }, () => [rnd(), rnd(), rnd()]);
  const o = new THREE.Object3D();
  // battery and leads
  const batt = add(P.cyl(0.07, 0.3, std(0x2a2c30), 28), 0, 0.14, 0.55); batt.rotation.z = Math.PI / 2;
  const capP = add(P.cyl(0.03, 0.03, std(0xb8bdc2, { metalness: 0.8 }), 18), 0.165, 0.14, 0.55); capP.rotation.z = Math.PI / 2;
  const bl = screen(0.26, 0.09); add(bl, 0, 0.14, 0.622);
  wire([V(-W / 2 - 0.02, Y, 0), V(-W / 2 - 0.15, Y, 0), V(-W / 2 - 0.15, 0.14, 0.55), V(-0.15, 0.14, 0.55)], 0x1a1a1a);
  wire([V(W / 2 + 0.02, Y, 0), V(W / 2 + 0.15, Y, 0), V(W / 2 + 0.15, 0.14, 0.55), V(0.18, 0.14, 0.55)], 0x1a1a1a);
  const arr = add(new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 20), glow(0x247853)), 0.0, Y + H / 2 + 0.12, 0)
  arr.rotation.z = -Math.PI / 2
  const shaft = add(P.cyl(0.015, 0.5, glow(0x247853), 12), -0.3, Y + H / 2 + 0.12, 0)
  shaft.rotation.z = Math.PI / 2
  arr.position.x = 0.0
  const lP = Lb('P-type: holes', V(-W / 4, Y + 0.32, 0), 'hi'), lN = Lb('N-type: free electrons', V(W / 4, Y + 0.32, 0), 'lo');
  const lD = Lb('', V(0, Y + 0.42, 0)), lS = Lb('', V(0, 0.36, 0.68));
  const M = { none: { w: 0.16, bat: false, flow: 0 }, forward: { w: 0.05, bat: true, rev: false, flow: 1 }, reverse: { w: 0.42, bat: true, rev: true, flow: 0 } };
  let mode = 'none', t = 0;
  const place = () => {
    const m = M[mode], half = m.w / 2;
    for (let i = 0; i < N; i++) {
      let u = hs[i][0];
      if (m.flow) u = (u + t * 0.15) % 1;
      const xh = -W / 2 + 0.03 + u * (W / 2 - half - 0.06);
      o.position.set(xh, Y - H / 2 + 0.03 + hs[i][1] * (H - 0.06), -Dp / 2 + 0.03 + hs[i][2] * (Dp - 0.06)); o.updateMatrix(); holes.setMatrixAt(i, o.matrix);
      let v = es[i][0];
      if (m.flow) v = (v + t * 0.15) % 1;
      const xe = W / 2 - 0.03 - v * (W / 2 - half - 0.06);
      o.position.set(xe, Y - H / 2 + 0.03 + es[i][1] * (H - 0.06), -Dp / 2 + 0.03 + es[i][2] * (Dp - 0.06)); o.updateMatrix(); elec.setMatrixAt(i, o.matrix);
    }
    holes.instanceMatrix.needsUpdate = elec.instanceMatrix.needsUpdate = true;
  };
  const show = () => {
    const m = M[mode];
    dep.scale.x = m.w;
    batt.visible = capP.visible = bl.visible = m.bat;
    arr.visible = shaft.visible = !!m.flow;
    capP.position.x = m.rev ? -0.165 : 0.165;
    bl.draw((g, Wd, Hd) => { g.fillStyle = hx(0x2a2c30); g.fillRect(0, 0, Wd, Hd); g.fillStyle = hx(0xffffff); fitText(g, Wd * 0.3, m.rev ? '−' : '+', 0.8, Hd, true, Hd * 0.75, Wd * 0.12, 'center'); fitText(g, Wd * 0.3, m.rev ? '+' : '−', 0.8, Hd, true, Hd * 0.75, Wd * 0.88, 'center'); fitText(g, Wd * 0.5, 'DC source', 0.4, Hd, true, Hd * 0.66, Wd / 2, 'center'); });
    lD.setText(mode === 'none' ? 'depletion region, barrier about 0.7 V' : mode === 'forward' ? 'depletion region narrows' : 'depletion region widens');
    lS.setText(mode === 'none' ? '' : mode === 'forward' ? 'forward bias: + on P, current flows' : 'reverse bias: + on N, leakage only');
    place();
  };
  const SC = {
    camera: { pos: [0.15, 1.25, 2.05], target: [0, 0.32, 0.1], fov: 42 },
    floorY: 0, minDistance: 0.5,
    modes: [{ id: 'none', label: 'No bias' }, { id: 'forward', label: 'Forward bias' }, { id: 'reverse', label: 'Reverse bias' }],
    setMode(id) { mode = id; show(); },
    settle() {}, update(dt) { if (M[mode].flow) { t += dt; place(); } }, info: {},
  };
  show();
  return SC;
}
