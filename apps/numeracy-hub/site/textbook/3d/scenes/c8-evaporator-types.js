// The six evaporator constructions in the outline, each with its fluids moving.
// Refrigerant boiling at low pressure is blue. Air is pale grey, water is teal.
// Finned coil: serpentine tube through aluminium fins with air passing between them. Plate: a channel pressed into a
// plate. Bare tube: plain serpentine with frost on the coldest passes. Shell and tube: refrigerant in the tubes, water
// in the shell, turned by baffles. Coaxial: refrigerant in the inner tube, water the other way in the annulus.
// Brazed plate: refrigerant and water in alternate channels between stamped plates.
import * as L from '../lab.js';

export default function (ctx) {
  const { THREE, P, scene, camera, controls, renderer } = ctx;
  renderer.localClippingEnabled = true;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const WATER = 0x1aa3a3, AIR = 0xd9dee3;
  const pos = { finned: [-0.7, -0.36], plate: [0, -0.36], bare: [0.7, -0.36], shell: [-0.7, 0.36], coax: [0, 0.36], brazed: [0.7, 0.36] };
  const units = {};
  const unit = k => {
    const g = new THREE.Group(); g.position.set(pos[k][0], 0, pos[k][1]); scene.add(g);
    const pl = P.box(0.56, 0.04, 0.5, m.charcoal, 0.008); pl.position.y = 0.02; g.add(pl);
    const streams = []; units[k] = { g, streams };
    return { g, add: s => { g.add(s); streams.push(s); return s; } };
  };
  const serp = (rows, w, y0, dy, z = 0) => { const pts = []; for (let i = 0; i < rows; i++) { const y = y0 + i * dy, a = i % 2 ? w / 2 : -w / 2; pts.push([a, y, z], [-a, y, z]); } return pts; };

  // ================= FINNED TUBE COIL
  {
    const { g, add } = unit('finned');
    const pts = serp(6, 0.36, 0.1, 0.05);
    const frame = P.box(0.012, 0.34, 0.12, m.galv, 0.003); [-1, 1].forEach(s => { const f = frame.clone(); f.position.set(s * 0.19, 0.225, 0); g.add(f); });
    g.add(P.tube(pts, 0.009, m.copper, { bend: 0.024 }));
    const finGeo = new THREE.BoxGeometry(0.0016, 0.31, 0.1);
    const fins = new THREE.InstancedMesh(finGeo, m.fin, 46), d = new THREE.Object3D();
    for (let i = 0; i < 46; i++) { d.position.set(-0.17 + i * 0.34 / 45, 0.225, 0); d.updateMatrix(); fins.setMatrixAt(i, d.matrix); }
    g.add(fins);
    add(L.stream(pts.map(p => V(...p)), { f0: 0, f1: 0.08, n: 60, size: 0.008, speed: 0.3 }));
    // air through the fins, in lanes
    for (let i = 0; i < 5; i++) { const x = -0.14 + i * 0.07; add(L.stream([V(x, 0.12 + (i % 3) * 0.09, 0.26), V(x, 0.12 + (i % 3) * 0.09, -0.26)], { color: AIR, n: 6, size: 0.006, speed: 0.22 })); }
  }

  // ================= PLATE
  {
    const { g, add } = unit('plate');
    const plate = P.box(0.38, 0.3, 0.012, m.alu, 0.006); plate.position.set(0, 0.23, 0); g.add(plate);
    const pts = serp(5, 0.3, 0.12, 0.055, 0.008);
    g.add(P.tube(pts, 0.008, m.alu, { bend: 0.026 }));
    [-1, 1].forEach(s => { const leg = P.box(0.02, 0.08, 0.05, m.charcoal, 0.004); leg.position.set(s * 0.15, 0.08, 0); g.add(leg); });
    add(L.stream(pts.map(p => V(...p)), { f0: 0, f1: 0.08, n: 50, size: 0.007, speed: 0.3 }));
    const box = P.box(0.12, 0.08, 0.1, new THREE.MeshPhysicalMaterial({ color: 0x6f8fb0, roughness: 0.6 }), 0.01); box.position.set(0.08, 0.13, 0.065); g.add(box);   // product held against the plate
  }

  // ================= BARE TUBE, frosting on the lower passes
  {
    const { g, add } = unit('bare');
    const pts = serp(5, 0.36, 0.1, 0.065);
    g.add(P.tube(pts, 0.011, m.copper, { bend: 0.03 }));
    [-1, 1].forEach(s => { const st = P.box(0.012, 0.32, 0.04, m.galv, 0.003); st.position.set(s * 0.2, 0.22, 0); g.add(st); });
    const frostMat = new THREE.MeshPhysicalMaterial({ color: 0xf4f8fb, roughness: 0.95, transparent: true, opacity: 0.85, bumpMap: null });
    const frost = P.tube(pts.slice(0, 4), 0.017, frostMat, { bend: 0.03 }); g.add(frost);
    add(L.stream(pts.map(p => V(...p)), { f0: 0, f1: 0.08, n: 50, size: 0.008, speed: 0.3 }));
    units.bare.frost = frost;
  }

  // ================= SHELL AND TUBE (DX chiller)
  {
    const { g, add } = unit('shell');
    const shell = L.cutaway(new THREE.CylinderGeometry(0.11, 0.11, 0.4, 64, 1, true), m.steel, pos.shell[1]); shell.rotation.z = Math.PI / 2; shell.position.y = 0.22; g.add(shell);
    [-1, 1].forEach(s => { const head = P.cyl(0.115, 0.03, m.charcoal, 64); head.rotation.z = Math.PI / 2; head.position.set(s * 0.215, 0.22, 0); g.add(head); const sad = P.box(0.04, 0.1, 0.2, m.charcoal, 0.006); sad.position.set(s * 0.13, 0.08, 0); g.add(sad); });
    const tubes = [[0, 0], [0.045, 0], [-0.045, 0], [0.022, 0.04], [-0.022, 0.04], [0.022, -0.04], [-0.022, -0.04]];
    tubes.forEach(([y, z]) => { const t = P.cyl(0.008, 0.4, m.copper, 16); t.rotation.z = Math.PI / 2; t.position.set(0, 0.22 + y, z); g.add(t); });
    // baffles turn the water across the bundle
    [-0.1, 0, 0.1].forEach((x, i) => { const b = L.extrude((() => { const s = new THREE.Shape(); s.absarc(0, 0, 0.108, i % 2 ? 0 : Math.PI, i % 2 ? Math.PI : Math.PI * 2, false); s.closePath(); return s; })(), 0.004, m.galv); b.rotation.y = Math.PI / 2; b.position.set(x, 0.22 + (i % 2 ? -0.03 : 0.03), 0); g.add(b); });
    tubes.slice(0, 3).forEach(([y, z]) => add(L.stream([V(-0.2, 0.22 + y, z), V(0.2, 0.22 + y, z)], { f0: 0, f1: 0.08, n: 14, size: 0.007, speed: 0.2 })));
    const nozzle = (x, up) => { const n = P.cyl(0.02, 0.06, m.steel, 20); n.position.set(x, 0.22 + (up ? 0.13 : -0.13), 0); g.add(n); };
    nozzle(-0.16, true); nozzle(0.16, false);
    add(L.stream([V(-0.16, 0.38, 0.06), V(-0.16, 0.26, 0.06), V(-0.12, 0.17, 0.06), V(-0.05, 0.16, 0.06), V(-0.03, 0.27, 0.06), V(0.05, 0.28, 0.06), V(0.07, 0.17, 0.06), V(0.13, 0.16, 0.06), V(0.16, 0.06, 0.06)], { color: WATER, n: 34, size: 0.008, speed: 0.22 }));
  }

  // ================= COAXIAL (tube in tube) coil
  {
    const { g, add } = unit('coax');
    const helix = []; for (let i = 0; i <= 120; i++) { const a = i / 120 * Math.PI * 2 * 3; helix.push(V(Math.cos(a) * 0.14, 0.09 + i / 120 * 0.24, Math.sin(a) * 0.14)); }
    const curve = new THREE.CatmullRomCurve3(helix);
    const outerMat = new THREE.MeshPhysicalMaterial({ color: 0xc9804f, metalness: 0.6, roughness: 0.3, transparent: true, opacity: 0.35, depthWrite: false });
    const outer = new THREE.Mesh(new THREE.TubeGeometry(curve, 360, 0.022, 20, false), outerMat); g.add(outer);
    const innerMat = new THREE.MeshPhysicalMaterial({ color: 0xc9804f, metalness: 0.7, roughness: 0.28, transparent: true, opacity: 0.5, depthWrite: false });
    const inner = new THREE.Mesh(new THREE.TubeGeometry(curve, 360, 0.009, 14, false), innerMat); g.add(inner);
    add(L.stream(helix, { f0: 0, f1: 0.08, n: 70, size: 0.0065, speed: 0.3 }));
    const back = helix.slice().reverse().map(p => p.clone().add(V(0, 0.014, 0)));
    add(L.stream(back, { color: WATER, n: 70, size: 0.006, speed: 0.3 }));
  }

  // ================= BRAZED PLATE
  {
    const { g, add } = unit('brazed');
    const chevron = P.decal(0.2, 0.32, (c, w, h) => {
      c.fillStyle = '#' + (0xc5cad0).toString(16); c.fillRect(0, 0, w, h);
      c.strokeStyle = '#' + (0x8c939b).toString(16); c.lineWidth = 3;
      for (let y = -w; y < h + w; y += 18) { c.beginPath(); c.moveTo(0, y); c.lineTo(w / 2, y + w * 0.35); c.lineTo(w, y); c.stroke(); }
    }, 1000);
    const steelPlate = new THREE.MeshPhysicalMaterial({ map: chevron.material.map, color: 0xffffff, metalness: 0.6, roughness: 0.35, transparent: true, opacity: 0.28, depthWrite: false });   // see-through, so the alternate channels show
    const N = 12, gap = 0.011, z0 = -N * gap / 2;
    for (let i = 0; i <= N; i++) { const p = P.box(0.2, 0.32, 0.002, i === N ? m.steel : steelPlate, 0.004); p.position.set(0, 0.24, z0 + i * gap); if (i === N) { p.material = L.glass(0.18); } g.add(p); }
    const endPlate = P.box(0.21, 0.33, 0.012, m.steel, 0.004); endPlate.position.set(0, 0.24, z0 - 0.008); g.add(endPlate);
    [[-0.07, 0.36, 0x16338c], [0.07, 0.12, 0x16338c], [0.07, 0.36, WATER], [-0.07, 0.12, WATER]].forEach(([x, y]) => { const pt = P.cyl(0.016, 0.06, m.steel, 20); pt.rotation.x = Math.PI / 2; pt.position.set(x, y, z0 + N * gap + 0.03); g.add(pt); });
    for (let i = 0; i < N; i++) {
      const z = z0 + (i + 0.5) * gap, ref = i % 2 === 0;
      const pts = ref ? [V(-0.07, 0.37, z), V(-0.05, 0.3, z), V(0.05, 0.25, z), V(-0.04, 0.18, z), V(0.07, 0.11, z)] : [V(-0.07, 0.11, z), V(0.05, 0.17, z), V(-0.05, 0.24, z), V(0.05, 0.3, z), V(0.07, 0.37, z)];
      add(L.stream(pts, ref ? { f0: 0, f1: 0.08, n: 10, size: 0.0045, speed: 0.12 } : { color: WATER, n: 10, size: 0.0045, speed: 0.12 }));
    }
  }

  // ================= labels, modes, info
  const Lb = (t, p, cls) => ctx.label(t, V(...p), cls ? { cls } : {});
  const names = { finned: 'Finned tube coil', plate: 'Plate', bare: 'Bare tube', shell: 'Shell and tube', coax: 'Coaxial (tube in tube)', brazed: 'Brazed plate' };
  Object.entries(names).forEach(([k, t]) => Lb(t, [pos[k][0], 0.5, pos[k][1]]));
  const detail = {
    finned: [Lb('Air between the fins', [pos.finned[0] + 0.12, 0.42, pos.finned[1] + 0.2]), Lb('Refrigerant boiling in the tube', [pos.finned[0] - 0.1, 0.08, pos.finned[1] + 0.12], 'lo')],
    plate: [Lb('Channel pressed into the plate', [pos.plate[0] - 0.08, 0.4, pos.plate[1] + 0.05], 'lo'), Lb('Product held on the plate', [pos.plate[0] + 0.1, 0.06, pos.plate[1] + 0.15])],
    bare: [Lb('Frost on the coldest passes', [pos.bare[0] + 0.1, 0.12, pos.bare[1] + 0.08]), Lb('Plain tube, easy to clean', [pos.bare[0] - 0.08, 0.42, pos.bare[1]])],
    shell: [Lb('Water in the shell', [pos.shell[0] - 0.12, 0.36, pos.shell[1] + 0.1]), Lb('Refrigerant in the tubes', [pos.shell[0] + 0.12, 0.2, pos.shell[1] + 0.12], 'lo'), Lb('Baffle', [pos.shell[0], 0.08, pos.shell[1] + 0.1])],
    coax: [Lb('Refrigerant in the inner tube', [pos.coax[0] + 0.16, 0.12, pos.coax[1] + 0.1], 'lo'), Lb('Water the other way in the annulus', [pos.coax[0] - 0.14, 0.38, pos.coax[1] + 0.1])],
    brazed: [Lb('Alternate channels', [pos.brazed[0] + 0.12, 0.3, pos.brazed[1] + 0.1]), Lb('Refrigerant ports', [pos.brazed[0] - 0.1, 0.42, pos.brazed[1] + 0.1], 'lo'), Lb('Water ports', [pos.brazed[0] + 0.12, 0.08, pos.brazed[1] + 0.1])],
  };
  const showDetail = k => Object.entries(detail).forEach(([kk, arr]) => arr.forEach(o => { o.visible = kk === k; }));
  const views = { all: { pos: V(0.4, 1.7, 2.3), target: V(0, 0.18, 0) } };
  Object.keys(pos).forEach(k => { views[k] = { pos: V(pos[k][0] + 0.3, 0.55, pos[k][1] + 0.85), target: V(pos[k][0], 0.24, pos[k][1]) }; });
  let want = null, moveT = 0;
  const setMode = id => { want = views[id]; moveT = 1; showDetail(id); };
  const S = {
    camera: { pos: [0.4, 1.7, 2.3], target: [0, 0.18, 0], fov: 34 },
    modes: [{ id: 'all', label: 'All six' }, ...Object.entries(names).map(([id, label]) => ({ id, label: label.replace(' (tube in tube)', '') }))],
    setMode,
    update(dt) {
      Object.values(units).forEach(u => u.streams.forEach(s => s.userData.update(dt, true)));
      if (moveT > 0 && want) { const k = 1 - Math.pow(0.0015, dt); camera.position.lerp(want.pos, k); controls.target.lerp(want.target, k); moveT -= dt * 0.8; }
    },
    settle() { if (want) { camera.position.copy(want.pos); controls.target.copy(want.target); } },
    info: {
      finned: ['Finned tube coil', 'Tubes with thin aluminium fins to add surface area. The standard coil in air handlers and unit coolers. Fin spacing is wider on low temperature coils so frost does not block them quickly.'],
      plate: ['Plate evaporator', 'Tubing bonded to or formed into flat plates. Used in domestic freezers, eutectic plates in truck bodies and contact freezers, where the product touches the plate.'],
      bare: ['Bare tube evaporator', 'Plain tubing with no fins. Easy to clean and slow to frost over. Used in some freezers, ice makers and liquid chilling.'],
      shell: ['Shell and tube evaporator', 'A steel shell with tubes inside. In a DX chiller the refrigerant boils inside the tubes and water flows through the shell, turned back and forth by baffles. In a flooded chiller the refrigerant fills the shell and water flows in the tubes.'],
      coax: ['Coaxial evaporator', 'One tube inside another, with refrigerant in one and water in the other, flowing opposite ways for the best heat transfer. Common in water source heat pumps.'],
      brazed: ['Brazed plate evaporator', 'Stainless steel plates brazed together, with refrigerant and water in alternate channels. Very compact and efficient, but sensitive to freezing and fouling.'],
    },
  };
  Object.entries(units).forEach(([k, u]) => ctx.pickable(u.g, k));
  setMode('all');
  return S;
}
