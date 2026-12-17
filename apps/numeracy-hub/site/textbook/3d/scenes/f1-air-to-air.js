// Air-to-air heat exchangers, Level 2 F1: fixed plate, heat wheel and heat pipe. Each type is shown with its two
// air streams as moving particles coloured by temperature. The temperatures follow Worked example 5: outdoor air at
// -10 C, room exhaust at 21 C and a sensible effectiveness that the slider sets (70% in the example). With equal
// flows, the supply reaches To + e (Tr - To) and the exhaust leaves at Tr - e (Tr - To). Using one effectiveness for
// all three types is a simplification for comparison, not a rating of any product.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const TO = -10, TR = 21;
  let eff = 0.7, t = 0, mode = 'plate';
  const tCol = new THREE.Color(), cold = new THREE.Color(0x3d7fd6), warm = new THREE.Color(0xd2181f);
  const colorOf = T => tCol.copy(cold).lerp(warm, Math.min(1, Math.max(0, (T + 10) / 31)));
  const sheet = new THREE.MeshStandardMaterial({ color: 0xb8bdc2, metalness: 0.5, roughness: 0.35 });
  const ghost = new THREE.MeshStandardMaterial({ color: 0xb8bdc2, metalness: 0.4, roughness: 0.4, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide });
  const groups = {};
  const streams = [];
  // a stream of particles along path(s, u, v), with the exchange happening between s = 0.38 and s = 0.62
  const stream = (g, path, fresh, n = 150) => {
    const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshStandardMaterial({ roughness: 0.4 }), n);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    const seed = Array.from({ length: n }, (_, i) => [Math.random(), Math.random() - 0.5, Math.random() - 0.5]);
    g.add(mesh); const s = { mesh, path, fresh, seed, n, g }; streams.push(s); return s;
  };
  const Tat = (s, fresh) => {
    const k = Math.min(1, Math.max(0, (s - 0.38) / 0.24));
    return fresh ? TO + eff * (TR - TO) * k : TR - eff * (TR - TO) * k;
  };
  const dmy = new THREE.Object3D();
  const tickStreams = dt => streams.forEach(st => {
    if (!st.g.visible) return;
    for (let i = 0; i < st.n; i++) {
      const sd = st.seed[i]; sd[0] = (sd[0] + dt * 0.12) % 1;
      dmy.position.copy(st.path(sd[0], sd[1], sd[2])); dmy.updateMatrix(); st.mesh.setMatrixAt(i, dmy.matrix);
      st.mesh.setColorAt(i, colorOf(Tat(sd[0], st.fresh)));
    }
    st.mesh.instanceMatrix.needsUpdate = true; st.mesh.instanceColor.needsUpdate = true;
  });
  const lerp = (a, b, k) => a + (b - a) * k;
  const ductM = new THREE.MeshStandardMaterial({ color: 0xc4c9ce, metalness: 0.4, roughness: 0.4, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide });
  const duct = (g, w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), ductM); b.position.set(x, y, z); g.add(b); const e = new THREE.LineSegments(new THREE.EdgesGeometry(b.geometry), new THREE.LineBasicMaterial({ color: 0x8a9096 })); e.position.copy(b.position); g.add(e); };

  // ---------------------------------------------------------------- fixed plate: cross-flow core
  { const g = new THREE.Group(); scene.add(g); groups.plate = g;
    const C = 0.5;
    for (let i = 0; i < 12; i++) { const pl = P.box(C, 0.003, C, sheet, 0.0005); pl.position.y = -C / 2 + 0.02 + i * (C - 0.04) / 11; g.add(pl); }
    for (let i = 0; i < 11; i++) for (let j = 0; j < 6; j++) {
      const y = -C / 2 + 0.02 + (i + 0.5) * (C - 0.04) / 11;
      const fin = P.box(i % 2 ? C : 0.002, (C - 0.04) / 11 * 0.9, i % 2 ? 0.002 : C, sheet, 0.0003);
      if (i % 2) fin.position.set(0, y, -C / 2 + (j + 0.5) * C / 6); else fin.position.set(-C / 2 + (j + 0.5) * C / 6, y, 0);
      g.add(fin);
    }
    // fresh air along x through odd layers, exhaust along z through even layers
    [-1, 1].forEach(k => { duct(g, 0.72, 0.46, 0.46, k * 0.62, 0, 0); duct(g, 0.46, 0.46, 0.72, 0, 0, k * 0.62); });
    stream(g, (s, u, v) => V(lerp(-0.98, 0.98, s), u * 0.36 + 0.02, v * 0.36), true);
    stream(g, (s, u, v) => V(v * 0.36, u * 0.36 - 0.02, lerp(-0.98, 0.98, s)), false);
  }
  // ---------------------------------------------------------------- heat wheel: top half fresh, bottom half exhaust
  { const g = new THREE.Group(); scene.add(g); groups.wheel = g;
    const wheelMat = new THREE.MeshStandardMaterial({ map: P.decal(1, 1, (c, W, H) => { c.fillStyle = '#' + 'c9a04a'; c.fillRect(0, 0, W, H); c.strokeStyle = '#' + '8a6a2a'; c.lineWidth = 2; for (let y = 0; y < H; y += 14) for (let x = (y / 14) % 2 * 8; x < W; x += 16) { c.beginPath(); c.arc(x, y, 6, 0, Math.PI * 2); c.stroke(); } }, 512).material.map, roughness: 0.6, metalness: 0.3 });
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.16, 64), [new THREE.MeshStandardMaterial({ color: 0x8a6a2a, metalness: 0.5 }), wheelMat, wheelMat]);
    wheel.rotation.z = Math.PI / 2; g.add(wheel); g.userData.wheel = wheel;
    const hub = P.cyl(0.05, 0.22, m.steel, 24); hub.rotation.z = Math.PI / 2; g.add(hub);
    const div = P.box(1.9, 0.02, 0.9, ghost, 0.001); g.add(div);
    [-1, 1].forEach(k => [-1, 1].forEach(j => duct(g, 0.72, 0.4, 0.72, k * 0.62, j * 0.22, 0)));
    stream(g, (s, u, v) => V(lerp(-0.98, 0.98, s), 0.04 + (u + 0.5) * 0.34, v * 0.6), true);
    stream(g, (s, u, v) => V(lerp(0.98, -0.98, s), -0.04 - (u + 0.5) * 0.34, v * 0.6), false);
  }
  // ---------------------------------------------------------------- heat pipe: vertical finned pipes, exhaust below
  { const g = new THREE.Group(); scene.add(g); groups.pipe = g;
    const pipeM = new THREE.MeshPhysicalMaterial({ color: 0xc87533, metalness: 0.7, roughness: 0.3, transparent: true, opacity: 0.55 });
    const finM = new THREE.MeshStandardMaterial({ color: 0xc8ccd0, metalness: 0.6, roughness: 0.3, transparent: true, opacity: 0.35, depthWrite: false });
    const xs = [-0.15, 0, 0.15], zs = [-0.24, -0.08, 0.08, 0.24];
    const bub = [];
    xs.forEach(x => zs.forEach(z => { const p = P.cyl(0.02, 0.9, pipeM, 16); p.position.set(x, 0, z); g.add(p); bub.push([x, z]); }));
    for (let k = 0; k < 16; k++) { const f = P.box(0.5, 0.004, 0.66, finM, 0.0005); f.position.y = -0.42 + k * 0.056; g.add(f); }
    const div = P.box(1.9, 0.02, 0.9, ghost, 0.001); g.add(div);
    [-1, 1].forEach(k => [-1, 1].forEach(j => duct(g, 0.72, 0.42, 0.72, k * 0.62, j * 0.23, 0)));
    // vapour rising from the warm bottom, liquid running back down the wall
    const NB = bub.length * 6, bm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.008, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), NB); g.add(bm);
    g.userData.tick = dt => { for (let i = 0; i < NB; i++) { const [x, z] = bub[i % bub.length]; const k = ((i * 0.137 + t * 0.35) % 1); dmy.position.set(x + (i % 2 ? 0.006 : -0.006), -0.42 + k * 0.84, z); dmy.updateMatrix(); bm.setMatrixAt(i, dmy.matrix); } bm.instanceMatrix.needsUpdate = true; };
    stream(g, (s, u, v) => V(lerp(-0.98, 0.98, s), 0.04 + (u + 0.5) * 0.36, v * 0.6), true);
    stream(g, (s, u, v) => V(lerp(0.98, -0.98, s), -0.04 - (u + 0.5) * 0.36, v * 0.6), false);
  }

  // ---------------------------------------------------------------- labels
  const Lb = (tx, p, cls) => { const l = ctx.label(tx, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  const L = { oa: Lb('', V(0, 0, 0)), sa: Lb('', V(0, 0, 0)), ra: Lb('', V(0, 0, 0)), ea: Lb('', V(0, 0, 0)), name: Lb('', V(0, 0.85, 0), 'hi'), note: Lb('', V(0, -0.72, 0.3), 'lo') };
  const PORTS = {
    plate: { oa: [-1.0, 0.3, 0], sa: [1.0, 0.3, 0], ra: [0, 0.3, -1.0], ea: [0, -0.3, 1.0] },
    wheel: { oa: [-1.0, 0.32, 0], sa: [1.0, 0.32, 0], ra: [1.0, -0.32, 0], ea: [-1.0, -0.32, 0] },
    pipe: { oa: [-1.0, 0.32, 0], sa: [1.0, 0.32, 0], ra: [1.0, -0.32, 0], ea: [-1.0, -0.32, 0] },
  };
  const NAMES = { plate: 'Fixed plate: the streams cross through alternate channels and never mix', wheel: 'Heat wheel: the turning wheel carries heat from the exhaust half to the fresh air half', pipe: 'Heat pipe: refrigerant boils in the warm exhaust below and condenses in the cold fresh air above' };
  const NOTES = { plate: 'no moving parts', wheel: 'high effectiveness, a little leakage between streams', pipe: 'no pump, streams fully separate' };
  const show = () => {
    Object.entries(groups).forEach(([k, g]) => { g.visible = k === mode; });
    const ts = TO + eff * (TR - TO), te = TR - eff * (TR - TO), pp = PORTS[mode];
    const put = (l, k, txt) => { l.position.set(...pp[k]); l.position.y += 0.12; l.setText(txt); };
    put(L.oa, 'oa', 'outdoor air ' + TO + ' C'); put(L.sa, 'sa', 'supply ' + ts.toFixed(1) + ' C');
    put(L.ra, 'ra', 'room exhaust ' + TR + ' C'); put(L.ea, 'ea', 'exhaust out ' + te.toFixed(1) + ' C');
    L.name.setText(NAMES[mode]); L.note.setText(NOTES[mode] + ', effectiveness ' + Math.round(eff * 100) + '%');
  };
  const S = {
    camera: { pos: [1.5, 1.35, 2.6], target: [0, 0.05, 0], fov: 42 },
    floorY: -0.8,
    minDistance: 0.6,
    modes: [{ id: 'plate', label: 'Fixed plate' }, { id: 'wheel', label: 'Heat wheel' }, { id: 'pipe', label: 'Heat pipe' }],
    sliders: [{ id: 'eff', label: 'Effectiveness', min: 0, max: 0.9, step: 0.01, value: 0.7, unit: '' }],
    setMode(id) { mode = id; show(); },
    setSlider(id, v) { eff = v; show(); },
    settle() { show(); },
    update(dt) {
      t += dt;
      if (groups.wheel.visible) groups.wheel.userData.wheel.rotation.x += dt * 0.4;
      groups.pipe.userData.tick(dt);
      tickStreams(dt);
    },
    info: {},
  };
  show(); S.update(0.01);
  return S;
}
