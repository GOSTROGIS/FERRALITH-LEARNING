// Reading the flame, Level 2 I1. Two identical ribbon burners under the bottom plate of a heat exchanger, against a
// dark firebox wall so the flames show. The left burner has its air shutter open and burns with short blue flames,
// each with a sharp inner cone, quiet and stable: complete combustion. The right burner is starved of primary air,
// its shutter almost closed, and burns with tall, lazy, wavering yellow flames that lick the cold plate above, leave
// soot on it and give off carbon monoxide: incomplete combustion. The flames are glowing shells drawn with additive
// light and they flicker. Sizes are about full scale.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.7 }, o));
  const glow = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  // a flame shell pointing +y from its base, length len, widest radius r at fraction w of its length
  const shell = (len, r, w, mat, round = 0.4) => {
    const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24; const prof = u < w ? Math.pow(u / w, round) : Math.pow(Math.max(0, 1 - (u - w) / (1 - w)), 0.8); pts.push(new THREE.Vector2(Math.max(0.0004, r * prof), u * len)); }
    return new THREE.Mesh(new THREE.LatheGeometry(pts, 36), mat);
  };

  // ---------------------------------------------------------------- firebox, heat exchanger plate
  const wall = P.box(1.5, 0.75, 0.03, std(0x1d1f22, { roughness: 0.95 }), 0.004); wall.position.set(0, 0.37, -0.22); scene.add(wall);
  const floor = P.box(1.5, 0.03, 0.55, std(0x2a2c30, { roughness: 0.95 }), 0.004); floor.position.set(0, 0.0, 0.03); scene.add(floor);
  const hxM = new THREE.MeshPhysicalMaterial({ color: 0x8a9096, metalness: 0.6, roughness: 0.45 });
  const plates = [-0.36, 0.36].map(x => { const p = P.box(0.62, 0.02, 0.4, hxM, 0.004); p.position.set(x, 0.34, 0.0); p.rotation.x = -0.45; scene.add(p); return p; });
  // soot on the right plate
  const soot = P.decal(0.5, 0.32, (g, W, H) => {
    g.clearRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) { const x = W * (0.1 + 0.8 * Math.random()), y = H * (0.15 + 0.7 * Math.random()), r = 6 + Math.random() * 26; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(15,12,10,0.55)'); gr.addColorStop(1, 'rgba(15,12,10,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  }, 1200);
  soot.material.transparent = true; soot.material.depthWrite = false; soot.rotation.x = Math.PI / 2; soot.position.set(0, -0.0115, 0.02); plates[1].add(soot);

  // ---------------------------------------------------------------- two ribbon burners
  const NP = 6, LEN = 0.34;
  const burner = (x, open) => {
    const g = new THREE.Group(); g.position.set(x, 0.07, 0); scene.add(g);
    const tube = P.cyl(0.028, LEN, hxM, 28); tube.rotation.x = Math.PI / 2; g.add(tube);
    const venturi = P.cyl(0.036, 0.08, hxM, 28); venturi.rotation.x = Math.PI / 2; venturi.position.z = LEN / 2 + 0.04; g.add(venturi);
    const manifold = P.cyl(0.012, 1.4, m.chrome || hxM, 16); manifold.rotation.z = Math.PI / 2; manifold.position.set(-x, 0, LEN / 2 + 0.2); g.add(manifold);
    const spud = P.cyl(0.008, 0.05, m.brass || std(0xc9a04a), 12); spud.rotation.x = Math.PI / 2; spud.position.z = LEN / 2 + 0.16; g.add(spud);
    // air shutter: a disc with two openings, turned open or nearly shut
    const shut = new THREE.Group(); shut.position.z = LEN / 2 + 0.085; g.add(shut);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.036, 32), std(0x4a4e54, { side: THREE.DoubleSide, metalness: 0.5 })); shut.add(disc);
    const holeM = std(0x0a0a0a, { side: THREE.DoubleSide });
    const ang = open ? 0.95 : 0.12;
    [0, Math.PI].forEach(a => { const h = new THREE.Mesh(new THREE.RingGeometry(0.012, 0.03, 16, 1, a, ang), holeM); h.position.z = 0.001; shut.add(h); });
    // ports and flames
    const fl = [];
    for (let i = 0; i < NP; i++) {
      const z = -LEN / 2 + 0.04 + i * (LEN - 0.08) / (NP - 1);
      const port = P.box(0.03, 0.006, 0.012, std(0x1a1a1a), 0.001); port.position.set(0, 0.028, z); g.add(port);
      const f = new THREE.Group(); f.position.set(0, 0.03, z); g.add(f);
      if (open) {
        const cone = shell(0.022, 0.007, 0.45, glow(0x8fc0ff, 0.85), 0.35); f.add(cone);
        const core = shell(0.02, 0.0045, 0.45, glow(0xe8f1ff, 0.7), 0.35); f.add(core);
        const env = shell(0.07, 0.013, 0.35, glow(0x3f6bff, 0.4), 0.5); f.add(env);
        const halo = shell(0.065, 0.02, 0.35, glow(0x3f6bff, 0.06), 0.5); f.add(halo);
        fl.push({ f, env, halo, cone, lazy: false, i });
      } else {
        const blue = shell(0.012, 0.01, 0.5, glow(0x3f6bff, 0.25), 0.5); f.add(blue);
        const env = shell(0.215, 0.03, 0.4, glow(0xff9a2a, 0.5), 0.6); f.add(env);
        const tipM = shell(0.2, 0.018, 0.5, glow(0xffd766, 0.45), 0.6); env.add(tipM);
        const halo = shell(0.22, 0.05, 0.4, glow(0xff7a1a, 0.08), 0.6); f.add(halo);
        fl.push({ f, env, halo, lazy: true, i });
      }
    }
    const light = new THREE.PointLight(open ? 0x6a8cff : 0xff9a3a, open ? 0.4 : 0.9, 1.2); light.position.set(0, 0.12, 0); g.add(light);
    return fl;
  };
  const flames = [...burner(-0.36, true), ...burner(0.36, false)];
  // carbon monoxide and soot drifting off the lazy flames
  const co = P.airStream({ from: V(0.36, 0.36, 0.0), to: V(0.62, 0.62, -0.1), spread: [0.3, 0.12], n: 90, color: 0x4a4e54, size: 0.01, speed: 0.12 });
  scene.add(co);
  const flue = P.airStream({ from: V(-0.36, 0.36, 0.0), to: V(-0.62, 0.62, -0.1), spread: [0.3, 0.12], n: 60, color: 0x99c8ee, size: 0.008, speed: 0.12 });
  scene.add(flue);

  // ---------------------------------------------------------------- labels
  const Lb = (t, p, cls) => ctx.label(t, p, cls ? { cls } : {});
  Lb('Complete combustion', V(-0.36, 0.6, 0.1), 'lo');
  Lb('Incomplete combustion', V(0.36, 0.6, 0.1), 'hi');
  Lb('short blue flame, sharp inner cone, quiet and stable', V(-0.36, 0.2, 0.25));
  Lb('air shutter open: enough primary air', V(-0.36, 0.0, 0.3));
  Lb('CO2, water vapour, nitrogen, excess oxygen', V(-0.55, 0.5, -0.05));
  Lb('lazy yellow flame touching the cold plate', V(0.36, 0.22, 0.27));
  Lb('air shutter almost closed: too little air', V(0.36, 0.0, 0.3));
  Lb('soot on the underside of the heat exchanger', V(0.5, 0.3, 0.2), 'hi');
  Lb('carbon monoxide (CO), no colour, no smell', V(0.55, 0.5, -0.05), 'hi');

  let tt = 0;
  const pose = t => {
    flames.forEach(({ env, halo, cone, lazy, i }) => {
      if (lazy) {
        const a = 0.12, w = 1 + a * Math.sin(t * 5 + i * 1.7) + 0.06 * Math.sin(t * 9 + i);
        env.scale.set(w, 1 + 0.06 * Math.sin(t * 3 + i * 2.1), 1 + a * Math.cos(t * 4 + i));
        env.rotation.z = 0.15 * Math.sin(t * 2.3 + i); env.rotation.x = 0.12 * Math.cos(t * 1.9 + i * 0.7);
        halo.scale.copy(env.scale); halo.rotation.copy(env.rotation);
      } else {
        const w = 1 + 0.03 * Math.sin(t * 31 + i) + 0.02 * Math.sin(t * 47 + 2 * i);
        env.scale.set(w, 1 + 0.02 * Math.sin(t * 23 + i), w); halo.scale.copy(env.scale);
        cone.scale.y = 1 + 0.01 * Math.sin(t * 40 + i);
      }
    });
  };
  pose(0.7);
  return {
    camera: { pos: [0, 0.2, 1.75], target: [0, 0.3, 0], fov: 40 },
    floorY: -0.02,
    minDistance: 0.2,
    phase(t) { tt = t; pose(t); },
    update(dt) { tt += dt; pose(tt); co.userData.update(dt); flue.userData.update(dt); },
    info: {},
  };
}
