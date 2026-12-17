// Voltage imbalance on a three-phase compressor supply, following worked example 1 in Level 2 E3.
// A fused disconnect with the door open, power on, meter on the load lugs. The three pair readings are
// L1-L2 230 V, L2-L3 236 V and L1-L3 224 V. Beside the box, three bars show each reading against the 230 V
// average, so the 6 V largest deviation and the 2.6% imbalance (above the common 2% limit) are visible.
import * as E from '../eparts.js';

export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const phys = o => new THREE.MeshPhysicalMaterial(o);
  const m = P.mats();

  // ---------------------------------------------------------------- wall and disconnect
  const wall = P.box(1.6, 1.0, 0.03, new THREE.MeshStandardMaterial({ color: 0xd9d4cc, roughness: 0.95 }), 0.005); wall.position.set(0.1, 0.25, -0.03); scene.add(wall);
  const grey = phys({ color: 0x9aa1a8, metalness: 0.5, roughness: 0.45, clearcoat: 0.3 });
  const box = new THREE.Group(); box.position.set(-0.28, 0.25, 0); scene.add(box);
  const back = P.box(0.34, 0.5, 0.012, grey, 0.006); back.position.z = 0.006; box.add(back);
  for (const [w, h, x, y] of [[0.34, 0.012, 0, 0.244], [0.34, 0.012, 0, -0.244], [0.012, 0.5, -0.164, 0], [0.012, 0.5, 0.164, 0]]) { const s = P.box(w, h, 0.14, grey, 0.003); s.position.set(x, y, 0.07); box.add(s); }
  const door = P.box(0.34, 0.5, 0.012, grey, 0.006); door.position.set(0.335, 0, 0.18); door.rotation.y = -1.25; box.add(door);
  const handle = P.box(0.03, 0.12, 0.03, phys({ color: 0x202226, roughness: 0.4 }), 0.006); handle.position.set(0.2, 0.05, 0.12); box.add(handle);
  const dnp = P.nameplate(['DISCONNECT', '3 PHASE  ON'], 0.1, 0.04); dnp.position.set(0.0, -0.21, 0.015); box.add(dnp);
  const lugs = {};
  ['L1', 'L2', 'L3'].forEach((n, i) => {
    const x = -0.09 + i * 0.09;
    const fuse = P.cyl(0.016, 0.12, phys({ color: 0xe9e2cf, roughness: 0.5 }), 24); fuse.position.set(x, 0.05, 0.05); box.add(fuse);
    [0.115, -0.015].forEach(y => { const c = P.cyl(0.018, 0.018, m.brass, 24); c.position.set(x, y, 0.05); box.add(c); });
    const lug = P.box(0.03, 0.025, 0.02, m.brass, 0.003); lug.position.set(x, -0.1, 0.04); box.add(lug);
    const w = E.wire([V(x, -0.1, 0.04), V(x, -0.17, 0.05), V(x, -0.26, 0.05)], [E.WIRE.black, E.WIRE.red, E.WIRE.blue][i], 0.006); box.add(w);
    const lin = E.wire([V(x, 0.26, 0.05), V(x, 0.2, 0.05), V(x, 0.13, 0.05)], [E.WIRE.black, E.WIRE.red, E.WIRE.blue][i], 0.006); box.add(lin);
    lugs[n] = V(x - 0.28, 0.25 - 0.1, 0.058);
    ctx.label(n, V(x - 0.28, 0.25 - 0.125, 0.09));
  });
  ctx.label('Load lugs, to the compressor', V(-0.28, 0.06, 0.1));

  // ---------------------------------------------------------------- meter
  const kit = E.meterKit(scene, V(-0.02, 0.02, 0.2), { scale: 0.9 });
  kit.meter.rotation.y = -0.35;
  const reading = ctx.label('', V(-0.02, 0.17, 0.24), { cls: 'hi' });

  // ---------------------------------------------------------------- bar chart: each reading against the average
  const R = { L1L2: 230, L2L3: 236, L1L3: 224 }, AVG = 230, BASE = 215, K = 0.022;   // metres per volt above BASE
  const chart = new THREE.Group(); chart.position.set(0.42, -0.2, 0); scene.add(chart);
  const plinth = P.box(0.5, 0.02, 0.14, m.charcoal, 0.004); plinth.position.y = 0.01; chart.add(plinth);
  const bars = {};
  Object.entries(R).forEach(([k, v], i) => {
    const mat = phys({ color: 0x4a4e54, roughness: 0.4, clearcoat: 0.5, emissive: 0x000000 });
    const h = (v - BASE) * K;
    const b = P.box(0.08, h, 0.08, mat, 0.006); b.position.set(-0.15 + i * 0.15, 0.02 + h / 2, 0); chart.add(b);
    bars[k] = { b, mat };
    ctx.label(`${k.slice(0, 2)}-${k.slice(2)} ${v} V`, V(0.42 - 0.15 + i * 0.15, -0.2 + 0.03 + h + 0.03, 0.06));
  });
  const avgY = 0.02 + (AVG - BASE) * K;
  const avgBar = P.box(0.52, 0.004, 0.1, new THREE.MeshBasicMaterial({ color: 0xd2181f }), 0.001); avgBar.position.set(0, avgY, 0); chart.add(avgBar);
  ctx.label('Average 230 V', V(0.42 + 0.3, -0.2 + avgY, 0.05), { cls: 'hi' });
  const dev = (k, on) => { bars[k].mat.color.setHex(on ? 0xd2181f : 0x4a4e54); bars[k].mat.emissive.setHex(on ? 0x300000 : 0); };
  const sum = ctx.label('', V(0.42, -0.2 + 0.62, 0.05), { cls: 'hi' });

  // ---------------------------------------------------------------- modes
  const PAIRS = { L1L2: ['L1', 'L2'], L2L3: ['L2', 'L3'], L1L3: ['L1', 'L3'] };
  const VIEWS = {
    L1L2: [V(-0.05, 0.25, 0.85), V(-0.22, 0.1, 0.05)], L2L3: [V(-0.05, 0.25, 0.85), V(-0.22, 0.1, 0.05)], L1L3: [V(-0.05, 0.25, 0.85), V(-0.22, 0.1, 0.05)],
    all: [V(0.12, 0.32, 1.8), V(0.1, 0.12, 0)],
  };
  let want = VIEWS.all, moveT = 0;
  const set = id => {
    const pair = id === 'all' ? 'L2L3' : id;
    const [a, b] = PAIRS[pair];
    kit.place(lugs[a].toArray(), lugs[b].toArray(), 1.6, 1.6);
    reading.setText(`${a} to ${b}: ${R[pair]} V`);
    Object.keys(R).forEach(k => dev(k, id === 'all' ? Math.abs(R[k] - AVG) === 6 : k === pair));
    sum.setText(id === 'all' ? 'Largest deviation 6 V. 6 ÷ 230 × 100 = 2.6%, above a 2% limit' : `${R[pair] - AVG >= 0 ? '+' : ''}${R[pair] - AVG} V from the average`);
    want = VIEWS[id];
  };
  set('all');
  return {
    camera: { pos: VIEWS.all[0].toArray(), target: VIEWS.all[1].toArray(), fov: 34 },
    minDistance: 0.3,
    modes: [{ id: 'all', label: 'Imbalance' }, { id: 'L1L2', label: 'L1 to L2' }, { id: 'L2L3', label: 'L2 to L3' }, { id: 'L1L3', label: 'L1 to L3' }],
    setMode(id) { set(id); moveT = 1.2; },
    settle() { camera.position.copy(want[0]); controls.target.copy(want[1]); },
    update(dt) { if (moveT > 0) { const k = 1 - Math.pow(0.002, dt); camera.position.lerp(want[0], k); controls.target.lerp(want[1], k); moveT -= dt * 0.8; } },
    info: {},
  };
}
