// Worked example 19 happening: 1 kg of ice at -10°C heated to steam, with the heating curve drawn as the heat goes in.
// The ice warms (20.9 kJ), melts at 0°C (334 kJ), the water warms to 100°C (419 kJ) and boils at 100°C (2257 kJ):
// 3030.9 kJ in all. The graph is to scale on both axes, so the two flat latent lines are as long as they really are.
// The clock does not run at a constant rate of heat: each stage gets enough time to be seen.
import * as L from '../lab.js';

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const plate = P.box(1.55, 0.04, 0.5, m.charcoal, 0.008); plate.position.y = 0.02; scene.add(plate);

  // ---------- the stages: [kJ at end, temperature at end, seconds on screen, name]
  const STAGES = [[20.9, 0, 2.2, 'Ice warms: 1 × 2.09 × 10 = 20.9 kJ'], [354.9, 0, 4, 'Melting at 0°C: 334 kJ latent'], [773.9, 100, 3.2, 'Water warms: 1 × 4.19 × 100 = 419 kJ'], [3030.9, 100, 6.5, 'Boiling at 100°C: 2257 kJ latent']];
  const HOLD = 2, CYCLE = STAGES.reduce((s, x) => s + x[2], 0) + HOLD;
  const at = t => {               // heat, temperature, stage index and fraction through it at time t
    let c = t % CYCLE, q0 = 0, T0 = -10;
    for (let i = 0; i < STAGES.length; i++) { const [q1, T1, d] = STAGES[i]; if (c < d) { const f = c / d; return { q: q0 + (q1 - q0) * f, T: T0 + (T1 - T0) * f, i, f }; } c -= d; q0 = q1; T0 = T1; }
    return { q: 3030.9, T: 100, i: 4, f: 1 };
  };

  // ---------- the beaker on a burner
  const BX = -0.48, BR = 0.085, BH = 0.24, BY = 0.1;
  const stand = P.cyl(0.07, 0.06, m.steel, 32); stand.position.set(BX, 0.07, 0); scene.add(stand);
  const flames = []; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, f = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.03, 12), new THREE.MeshStandardMaterial({ color: 0x3d7bff, emissive: 0x3d7bff, emissiveIntensity: 1.2, transparent: true, opacity: 0.85 })); f.position.set(BX + Math.cos(a) * 0.03, 0.105, Math.sin(a) * 0.03); scene.add(f); flames.push(f); }
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(BR, BR * 0.96, BH, 64, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, transmission: 0.92, thickness: 0.003, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false }));
  glass.position.set(BX, BY + BH / 2, 0); scene.add(glass);
  const base = new THREE.Mesh(new THREE.CircleGeometry(BR * 0.96, 48), glass.material); base.rotation.x = -Math.PI / 2; base.position.set(BX, BY + 0.001, 0); scene.add(base);
  const waterMat = new THREE.MeshPhysicalMaterial({ color: 0x7fb7e6, roughness: 0.08, transparent: true, opacity: 0.55, clearcoat: 1, depthWrite: false });
  const water = new THREE.Mesh(new THREE.CylinderGeometry(BR * 0.93, BR * 0.91, 1, 48), waterMat); scene.add(water);
  const iceMat = new THREE.MeshPhysicalMaterial({ color: 0xe8f4ff, roughness: 0.12, transmission: 0.55, thickness: 0.02, transparent: true, opacity: 0.92 });
  const cubes = [[-0.035, 0, -0.02], [0.03, 0, 0.025], [0.02, 0, -0.035], [-0.03, 0, 0.03], [0, 0.04, 0], [0.035, 0.035, -0.01], [-0.03, 0.04, -0.015]].map(([x, y, z], i) => {
    const c = P.box(0.042, 0.042, 0.042, iceMat, 0.007); c.position.set(BX + x, BY + 0.024 + y, z); c.rotation.set(i * 0.4, i * 0.9, i * 0.25); scene.add(c); return c;
  });
  const LEVEL = 0.13;                                    // 1 kg of water, to the beaker's scale
  const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.006, 10, 8), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.6 }), 40);
  const bseed = Array.from({ length: 40 }, () => [Math.random() * 2 * Math.PI, Math.random() * 0.8, Math.random()]); scene.add(bubbles);
  const steam = new THREE.InstancedMesh(new THREE.SphereGeometry(0.014, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false }), 30);
  const sseed = Array.from({ length: 30 }, () => [Math.random() * 2 * Math.PI, Math.random() * 0.06, Math.random()]); scene.add(steam);
  // thermometer
  const thX = BX + 0.12;
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 24), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, transmission: 0.9, transparent: true, opacity: 0.4, depthWrite: false })); tube.position.set(thX, 0.24, 0.05); scene.add(tube);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.012, 20, 14), new THREE.MeshStandardMaterial({ color: 0xd2181f, emissive: 0xd2181f, emissiveIntensity: 0.25 })); bulb.position.set(thX, 0.065, 0.05); scene.add(bulb);
  const col = P.cyl(0.0035, 1, bulb.material, 12); scene.add(col);
  const TY = T => 0.09 + (T + 10) / 120 * 0.3;             // −10°C at the bottom of the scale, 110°C at the top
  [-10, 0, 50, 100].forEach(T => { const tk = P.box(0.012, 0.0015, 0.002, new THREE.MeshStandardMaterial({ color: 0x1a1512 }), 0); tk.position.set(thX + 0.012, TY(T), 0.05); scene.add(tk); ctx.label(T + '°C', V(thX + 0.04, TY(T), 0.05)); });

  // ---------- the graph, to scale: 3031 kJ across 0.9, 120°C up 0.42
  const GX = -0.2, GY = 0.1, GW = 0.9, GHt = 0.42, gx = q => GX + q / 3031 * GW, gy = T => GY + (T + 10) / 120 * GHt;
  const board = P.box(GW + 0.12, GHt + 0.12, 0.012, new THREE.MeshStandardMaterial({ color: 0xfbfbf8, roughness: 0.9 }), 0.004); board.position.set(GX + GW / 2, GY + GHt / 2, -0.03); scene.add(board);
  const ink = new THREE.MeshStandardMaterial({ color: 0x1a1512 }), faint = new THREE.MeshStandardMaterial({ color: 0xd8d2c8 });
  const hline = (y, mat, w = 0.0012) => { const b = P.box(GW, w, 0.001, mat, 0); b.position.set(GX + GW / 2, y, -0.022); scene.add(b); };
  const vline = (x, mat, w = 0.0012) => { const b = P.box(w, GHt, 0.001, mat, 0); b.position.set(x, GY + GHt / 2, -0.022); scene.add(b); };
  [0, 50, 100].forEach(T => { hline(gy(T), faint); ctx.label(T + '°C', V(GX - 0.04, gy(T), -0.02)); });
  [1000, 2000, 3000].forEach(q => { vline(gx(q), faint); ctx.label(q + ' kJ', V(gx(q), GY - 0.03, -0.02)); });
  hline(GY, ink, 0.0025); vline(GX, ink, 0.0025);
  const pts = [[0, -10], [20.9, 0], [354.9, 0], [773.9, 100], [3030.9, 100]].map(([q, T]) => V(gx(q), gy(T), -0.015));
  const path = new THREE.CurvePath(); for (let i = 1; i < pts.length; i++) path.add(new THREE.LineCurve3(pts[i - 1], pts[i]));
  const TS = 600, RS = 10, curveGeo = new THREE.TubeGeometry(path, TS, 0.004, RS, false);
  const curve = new THREE.Mesh(curveGeo, new THREE.MeshStandardMaterial({ color: 0xd2181f, emissive: 0xd2181f, emissiveIntensity: 0.25, roughness: 0.4 })); scene.add(curve);
  const segLen = []; for (let i = 1; i < pts.length; i++) segLen.push(pts[i].distanceTo(pts[i - 1]));
  const total = segLen.reduce((a, b) => a + b, 0);
  const uOf = (i, f) => { let s = 0; for (let k = 0; k < Math.min(i, 4); k++) s += segLen[k]; if (i < 4) s += segLen[i] * f; return s / total; };
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.011, 20, 14), new THREE.MeshStandardMaterial({ color: 0x1a1512 })); scene.add(dot);
  const stageLab = ctx.label('', V(GX + GW / 2, GY + GHt + 0.09, -0.02), { cls: 'hi' });
  const readLab = ctx.label('', V(BX, BY + BH + 0.06, 0));
  ctx.label('Latent: flat', V(gx(190), gy(0) + 0.035, -0.02), { cls: 'lo' });
  ctx.label('Latent: flat', V(gx(1900), gy(100) + 0.035, -0.02), { cls: 'lo' });
  ctx.label('Sensible: sloped', V(gx(560) + 0.07, gy(50), -0.02));

  const dummy = new THREE.Object3D(), cold = new THREE.Color(0x7fb7e6), warm = new THREE.Color(0xb6d6ea);
  let tt = 0, lastStage = -1;
  const pose = t => {
    const s = at(t);
    // the curve and the dot
    const u = uOf(s.i, s.f); curveGeo.setDrawRange(0, Math.max(0, Math.floor(u * TS)) * RS * 6); dot.position.copy(path.getPointAt(Math.min(0.9999, u)));
    // ice: whole while warming, shrinking while it melts, gone after
    const melt = s.i === 0 ? 0 : s.i === 1 ? s.f : 1;
    cubes.forEach((c, k) => { const sc = Math.max(0, 1 - melt * (1 + k * 0.08)); c.scale.setScalar(Math.max(0.001, sc)); c.visible = sc > 0.02; });
    // water: appears as the ice melts, boils down while boiling
    const boil = s.i === 3 ? s.f : s.i === 4 ? 1 : 0, lvl = LEVEL * Math.max(0.02, melt * (1 - 0.85 * boil));
    water.visible = melt > 0.01; water.scale.y = lvl; water.position.set(BX, BY + lvl / 2 + 0.002, 0);
    waterMat.color.copy(cold).lerp(warm, Math.max(0, s.T) / 100);
    // bubbles and steam while boiling
    const on = s.i >= 3 && s.i < 4;
    for (let k = 0; k < 40; k++) { const [a, r, p] = bseed[k], y = ((p + t * 0.6) % 1) * lvl; dummy.position.set(BX + Math.cos(a) * r * BR * 0.8, BY + 0.004 + y, Math.sin(a) * r * BR * 0.8); dummy.scale.setScalar(on ? 0.6 + 0.6 * (y / Math.max(lvl, 0.01)) : 0.0001); dummy.updateMatrix(); bubbles.setMatrixAt(k, dummy.matrix); }
    for (let k = 0; k < 30; k++) { const [a, r, p] = sseed[k], y = ((p + t * 0.35) % 1); dummy.position.set(BX + Math.cos(a) * r + Math.sin(t + k) * 0.01, BY + lvl + 0.02 + y * 0.22, Math.sin(a) * r); dummy.scale.setScalar(on ? 0.6 + 1.6 * y : 0.0001); dummy.updateMatrix(); steam.setMatrixAt(k, dummy.matrix); }
    bubbles.instanceMatrix.needsUpdate = true; steam.instanceMatrix.needsUpdate = true;
    // thermometer and flames
    const top = TY(s.T); col.scale.y = top - 0.07; col.position.set(thX, 0.07 + (top - 0.07) / 2, 0.05);
    flames.forEach((f, k) => { f.scale.y = 0.85 + 0.25 * Math.sin(t * 15 + k * 1.7); });
    readLab.setText(s.q.toFixed(s.q < 100 ? 1 : 0) + ' kJ added · ' + s.T.toFixed(0) + '°C');
    if (s.i !== lastStage) { stageLab.setText(s.i < 4 ? STAGES[s.i][3] : 'Total 3030.9 kJ: over 85 percent of it latent'); lastStage = s.i; }
  };
  return {
    camera: { pos: [0.02, 0.44, 1.32], target: [0.0, 0.29, 0], fov: 36 },
    minDistance: 0.25,
    modes: [{ id: 'run', label: 'Heat it from the start' }, { id: 'full', label: 'Finished curve' }],
    setMode(id) { tt = id === 'full' ? CYCLE - HOLD - 0.2 : 0; pose(tt); },
    phase(t) { tt = t; pose(t); },
    update(dt) { tt += dt; pose(tt); },
    info: {},
  };
}
