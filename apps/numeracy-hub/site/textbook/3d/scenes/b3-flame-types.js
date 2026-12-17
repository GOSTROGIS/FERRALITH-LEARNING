// The three oxy-acetylene flames on three torches. Carburizing (reducing): excess acetylene, a whitish feather around the
// inner cone. Neutral: equal gases, a sharp clean inner cone, the flame for brazing. Oxidizing: excess oxygen, a short
// pointed inner cone and a hiss. The flames are glowing shells drawn with additive light, and they flicker.
export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const base = P.box(1.3, 0.04, 0.6, m.charcoal, 0.008); base.position.y = 0.02; scene.add(base);
  const booth = P.box(1.3, 0.7, 0.02, new THREE.MeshStandardMaterial({ color: 0x1d1f22, roughness: 0.9 }), 0.004); booth.position.set(0, 0.36, -0.12); scene.add(booth);   // a dark booth wall so the flames show
  const glow = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  // a flame part: a lathe shell pointing +x from the tip, length len, widest radius r at fraction w of its length
  const shell = (len, r, w, mat, round = 0.4) => {
    const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24, x = u * len; const prof = u < w ? Math.pow(u / w, round) : Math.pow(Math.max(0, 1 - (u - w) / (1 - w)), 0.8); pts.push(new THREE.Vector2(Math.max(0.0004, r * prof), x)); }
    const g = new THREE.LatheGeometry(pts, 40); g.rotateZ(-Math.PI / 2); return new THREE.Mesh(g, mat);
  };
  const SPECS = {
    carb: { cone: [0.028, 0.0042, 0.35], feather: [0.075, 0.008, 0.3], env: [0.24, 0.02, 0.35], envColor: 0xff9a3a, envOp: 0.16 },
    neutral: { cone: [0.03, 0.0045, 0.4], feather: null, env: [0.2, 0.016, 0.35], envColor: 0x6a8cff, envOp: 0.16 },
    oxid: { cone: [0.016, 0.0036, 0.45], feather: null, env: [0.14, 0.013, 0.3], envColor: 0x9a6cff, envOp: 0.2 },
  };
  const ZS = { carb: 0.44, neutral: 0.29, oxid: 0.14 };   // heights: one torch above the other
  const flames = {};
  const torch = (k) => {
    const g = new THREE.Group(); g.position.set(-0.32, ZS[k], 0); scene.add(g);
    const handle = P.cyl(0.014, 0.22, m.brass, 24); handle.rotation.z = Math.PI / 2; handle.position.x = -0.11; g.add(handle);
    [[-0.2, m.greenPaint], [-0.17, m.redPaint]].forEach(([x, mat]) => { const kn = P.cyl(0.011, 0.016, mat, 16); kn.position.set(x, 0.02, 0); g.add(kn); });
    const mixer = P.cyl(0.011, 0.05, m.brass, 20); mixer.rotation.z = Math.PI / 2; mixer.position.x = 0.02; g.add(mixer);
    g.add(P.tube([[0.04, 0, 0], [0.1, 0, 0], [0.15, -0.025, 0]], 0.0045, m.copper, { bend: 0.03 }));
    const tip = P.cyl(0.0055, 0.014, m.copperWarm, 16); tip.rotation.z = Math.PI / 2 + 0.46; tip.position.set(0.155, -0.028, 0); g.add(tip);
    const f = new THREE.Group(); f.position.set(0.162, -0.031, 0); f.rotation.z = -0.46; g.add(f);
    const s = SPECS[k];
    const cone = shell(s.cone[0], s.cone[1], s.cone[2], glow(0xe8f1ff, 0.75), 0.3); f.add(cone);
    const core = shell(s.cone[0] * 0.9, s.cone[1] * 0.6, s.cone[2], glow(0xffffff, 0.9), 0.3); f.add(core);
    const feather = s.feather ? shell(s.feather[0], s.feather[1], s.feather[2], glow(0xf4f0ff, 0.3), 0.35) : null; if (feather) f.add(feather);
    const env = shell(s.env[0], s.env[1], s.env[2], glow(s.envColor, s.envOp), 0.5); f.add(env);
    const halo = shell(s.env[0] * 1.05, s.env[1] * 1.5, s.env[2], glow(s.envColor, 0.04), 0.5); f.add(halo);
    const light = new THREE.PointLight(s.envColor, 0.25, 0.6); light.position.x = 0.04; f.add(light);
    flames[k] = { f, cone, feather, env, halo, k };
  };
  Object.keys(SPECS).forEach(torch);
  // hoses off the back
  Object.values(ZS).forEach(y => { [[0x2f6b3a, 0.008], [0xb3171d, -0.008]].forEach(([c, dz]) => { const cu = new THREE.CatmullRomCurve3([V(-0.43, y, dz), V(-0.5, y - 0.07, dz), V(-0.58, 0.05, dz * 3)]); scene.add(new THREE.Mesh(new THREE.TubeGeometry(cu, 30, 0.006, 10, false), new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.5 }))); }); });

  const Lb = (t, p, cls) => ctx.label(t, V(...p), cls ? { cls } : {});
  Lb('Carburizing (reducing): excess acetylene, a feather round the inner cone', [0.2, ZS.carb + 0.03, 0]);
  Lb('Neutral: equal gases, a sharp clean inner cone. Use for brazing', [0.2, ZS.neutral + 0.03, 0], 'hi');
  Lb('Oxidizing: excess oxygen, short pointed cone, hissing. Avoid', [0.2, ZS.oxid + 0.03, 0], 'lo');
  Lb('inner cone', [-0.15, ZS.neutral - 0.06, 0.02]);
  Lb('feather', [-0.12, ZS.carb - 0.065, 0.02]);

  const views = { all: { pos: V(-0.06, 0.34, 1.02), target: V(-0.08, 0.28, 0) } };
  Object.entries(ZS).forEach(([k, y]) => { views[k] = { pos: V(-0.1, y + 0.02, 0.36), target: V(-0.12, y - 0.04, 0) }; });
  let want = null, moveT = 0, tt = 0;
  const pose = t => {
    Object.values(flames).forEach(({ cone, feather, env, halo, k }, i) => {
      const hiss = k === 'oxid' ? 2.2 : 1, a = 0.04 * hiss;
      const w = 1 + a * Math.sin(t * 31 + i) + a * 0.6 * Math.sin(t * 47 + 2 * i);
      env.scale.set(w, 1 + 0.5 * a * Math.sin(t * 23 + i), 1 + 0.5 * a * Math.cos(t * 19 + i)); halo.scale.copy(env.scale);
      if (feather) feather.scale.set(1 + 0.06 * Math.sin(t * 13 + i), 1 + 0.08 * Math.sin(t * 17), 1 + 0.08 * Math.cos(t * 15));
      cone.scale.x = 1 + 0.015 * Math.sin(t * 40 + i);
    });
  };
  return {
    camera: { pos: [-0.06, 0.34, 1.02], target: [-0.08, 0.28, 0], fov: 36 },
    minDistance: 0.2,
    modes: [{ id: 'all', label: 'All three' }, { id: 'carb', label: 'Carburizing' }, { id: 'neutral', label: 'Neutral' }, { id: 'oxid', label: 'Oxidizing' }],
    setMode(id) { want = views[id]; moveT = 1; },
    phase(t) { tt = t; pose(t); },
    update(dt) {
      tt += dt; pose(tt);
      if (moveT > 0 && want) { const k = 1 - Math.pow(0.0015, dt); camera.position.lerp(want.pos, k); controls.target.lerp(want.target, k); moveT -= dt * 0.8; }
    },
    settle() { if (want) { camera.position.copy(want.pos); controls.target.copy(want.target); } },
    info: {},
  };
}
