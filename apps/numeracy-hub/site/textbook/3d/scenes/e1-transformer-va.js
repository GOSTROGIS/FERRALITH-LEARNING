// Sizing a control transformer, following worked example 1 in Level 2 E1.
// A 40 VA transformer, 120 V primary and 24 V secondary, feeds four loads in parallel on the R and C rails:
// contactor coil 8 VA (holding), liquid line solenoid 10 VA, fan relay 5 VA and electronic thermostat 3 VA
// (example coil values from the worked example). A stacked bar adds the VA of the loads that are on against the 40 VA
// rating. Readings: total 26 VA, so 26 / 24 = 1.08 A on the secondary. At full rating 40 / 24 = 1.67 A secondary and
// 40 / 120 = 0.33 A primary. The switches turn loads off to show the total change.
import * as E from '../eparts.js';

export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const V = (x, y, z = 0.012) => new THREE.Vector3(x, y, z);
  const phys = o => new THREE.MeshPhysicalMaterial(o);
  const m = P.mats();

  const brd = E.board(1.74, 0.86); scene.add(brd);
  const segs = {};
  const w = (pts, color, key, r = 0.0038) => { const mesh = E.wire(pts.map(p => V(...p)), color, r); scene.add(mesh); (segs[key] ||= []).push({ curve: mesh.userData.curve, amps: 0 }); return mesh; };
  const term = (x, y, n, dy = 0.035) => { const t = E.terminal(); t.position.set(x, y, 0.004); scene.add(t); ctx.label(n, V(x, y + dy, 0.02)); };

  // ---------------------------------------------------------------- transformer
  const tx = -0.6, ty = 0.04;
  const tr = new THREE.Group(); tr.position.set(tx, ty, 0); scene.add(tr);
  const lam = phys({ color: 0x5f646b, metalness: 0.75, roughness: 0.45 });
  for (let i = 0; i < 8; i++) { const s = P.box(0.18, 0.15, 0.0085, lam, 0.001); s.position.z = 0.006 + i * 0.0095; tr.add(s); }
  const coilM = phys({ color: 0x1d2a3a, roughness: 0.45, clearcoat: 0.4 });
  const bob = P.box(0.1, 0.17, 0.11, coilM, 0.012); bob.position.z = 0.045; tr.add(bob);
  const frame = P.box(0.22, 0.02, 0.1, m.galv, 0.004); frame.position.set(0, -0.09, 0.05); tr.add(frame);
  const np = P.nameplate(['40 VA', '120 : 24 V'], 0.09, 0.05); np.position.set(0, 0.0, 0.101); tr.add(np);
  term(tx - 0.2, 0.3, 'L1 120 V'); term(tx - 0.08, 0.3, 'N');
  w([[tx - 0.2, 0.3], [tx - 0.2, 0.12], [tx - 0.04, 0.12, 0.06]], E.WIRE.black, 'pri', 0.0045);
  w([[tx - 0.08, 0.3], [tx - 0.08, 0.2], [tx - 0.02, 0.2], [tx - 0.02, 0.12, 0.06]], E.WIRE.white, 'pri', 0.0045);
  // secondary leads to the R and C rails
  const xR = 0.4, yR = 0.24, yC = -0.24;
  w([[tx + 0.04, 0.12, 0.06], [tx + 0.14, 0.12], [tx + 0.14, yR], [xR, yR]], E.WIRE.red, 'sec');
  w([[tx + 0.04, -0.04, 0.06], [tx + 0.14, -0.04], [tx + 0.14, yC], [xR, yC]], E.WIRE.blue, 'sec');
  ctx.label('R (24 V)', V(tx + 0.2, yR + 0.035, 0.02)); ctx.label('C (common)', V(tx + 0.2, yC - 0.04, 0.02));

  // ---------------------------------------------------------------- four loads in parallel
  const loads = [
    { id: 'contactor', name: 'Contactor coil 8 VA', va: 8, x: -0.24, color: 0xd2181f },
    { id: 'lls', name: 'Liquid line solenoid 10 VA', va: 10, x: -0.04, color: 0xffbc00 },
    { id: 'relay', name: 'Fan relay 5 VA', va: 5, x: 0.15, color: 0x16338c },
    { id: 'tstat', name: 'Electronic thermostat 3 VA', va: 3, x: 0.31, color: 0x286864 },
  ];
  loads.forEach(L => {
    const g = new THREE.Group(); g.position.set(L.x, 0, 0); scene.add(g);
    if (L.id === 'contactor') { const c = E.contactor('24 V coil'); c.scale.setScalar(0.6); g.add(c); L.set = on => c.userData.set(on); }
    if (L.id === 'lls') { const v = P.solenoidValve(); v.scale.setScalar(1.3); v.rotation.x = Math.PI / 2; v.position.z = 0.04; g.add(v); const c = E.coil(0.016, 0.02); c.position.set(0, 0, 0.11); g.add(c); L.set = on => c.userData.set(on); }
    if (L.id === 'relay') { const base = P.box(0.08, 0.12, 0.012, m.plastic, 0.004); base.position.z = 0.006; g.add(base); const body = P.box(0.07, 0.09, 0.05, new THREE.MeshPhysicalMaterial({ color: 0xdfeaf5, transparent: true, opacity: 0.28, roughness: 0.1, depthWrite: false }), 0.006); body.position.z = 0.037; g.add(body); const c = E.coil(0.018, 0.03); c.position.z = 0.03; g.add(c); const rnp = P.nameplate(['FAN RELAY'], 0.06, 0.016); rnp.position.set(0, -0.05, 0.0125); g.add(rnp); L.set = on => c.userData.set(on); }
    if (L.id === 'tstat') {
      const body = P.box(0.08, 0.1, 0.022, phys({ color: 0xf2f1ec, roughness: 0.4, clearcoat: 0.5 }), 0.01); body.position.z = 0.011; g.add(body);
      const lcdM = new THREE.MeshStandardMaterial({ color: 0x9fb39a, emissive: 0x000000, roughness: 0.35 });
      const lcd = P.box(0.05, 0.03, 0.003, lcdM, 0.002); lcd.position.set(0, 0.015, 0.023); g.add(lcd);
      L.set = on => lcdM.emissive.setHex(on ? 0x2a6a2a : 0x000000);
    }
    w([[L.x, yR], [L.x, 0.065, 0.03]], E.WIRE.red, L.id);
    w([[L.x, -0.065, 0.03], [L.x, yC]], E.WIRE.blue, L.id);
    ctx.label(L.name, V(L.x, -0.15, 0.08));
  });

  // ---------------------------------------------------------------- VA stack against the 40 VA rating
  const K = 0.011, bx = 0.66, by = -0.26;
  const cap = P.box(0.12, 40 * K, 0.12, new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, roughness: 0.1, depthWrite: false }), 0.004);
  cap.position.set(bx, by + 20 * K, 0.07); scene.add(cap);
  const capEdge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.12, 40 * K, 0.12)), new THREE.LineBasicMaterial({ color: 0x4a4e54 })); capEdge.position.copy(cap.position); scene.add(capEdge);
  ctx.label('Rating 40 VA', V(bx, by + 40 * K + 0.03, 0.1), { cls: 'hi' });
  loads.forEach(L => { L.block = P.box(0.1, L.va * K - 0.002, 0.1, phys({ color: L.color, roughness: 0.4, clearcoat: 0.5 }), 0.004); scene.add(L.block); });
  const total = ctx.label('', V(bx - 0.02, by - 0.06, 0.1));
  const read = ctx.label('', V(-0.05, 0.38, 0.02), { cls: 'hi' });
  ctx.label('At full rating: secondary 40 ÷ 24 = 1.67 A, primary 40 ÷ 120 = 0.33 A', V(-0.05, -0.36, 0.02));

  const flow = E.current(Object.values(segs).flat(), { k: 0.2 }); scene.add(flow);
  const on = { contactor: true, lls: true, relay: true, tstat: true };
  const apply = () => {
    let y = by, sum = 0;
    loads.forEach(L => {
      L.set(on[L.id]); L.block.visible = on[L.id];
      if (on[L.id]) { L.block.position.set(bx, y + L.va * K / 2, 0.07); y += L.va * K; sum += L.va; }
      segs[L.id].forEach(s => { s.amps = on[L.id] ? L.va / 24 * 1.2 : 0; });
    });
    segs.sec.forEach(s => { s.amps = sum / 24 * 1.2; });
    segs.pri.forEach(s => { s.amps = sum / 120 * 1.2; });
    total.setText(`Total ${sum} VA`);
    read.setText(`Loads on: ${sum} VA of 40 VA. Secondary current ${sum} ÷ 24 = ${(sum / 24).toFixed(2)} A`);
  };
  apply();

  const VIEWS = { all: [V(0.02, 0.04, 1.95), V(0.02, 0.02, 0)], stack: [V(0.5, 0.05, 1.0), V(0.55, -0.05, 0)] };
  let want = VIEWS.all, moveT = 0;
  return {
    camera: { pos: VIEWS.all[0].toArray(), target: VIEWS.all[1].toArray(), fov: 34 },
    minDistance: 0.3,
    modes: [{ id: 'all', label: 'Whole circuit' }, { id: 'stack', label: 'VA total' }],
    setMode(id) { want = VIEWS[id]; moveT = 1.2; },
    toggles: loads.map(L => ({ id: L.id, label: L.name, on: true })),
    setToggle(id, v) { on[id] = v; apply(); },
    settle() { camera.position.copy(want[0]); controls.target.copy(want[1]); flow.userData.update(0.6); },
    update(dt) { if (moveT > 0) { const k = 1 - Math.pow(0.002, dt); camera.position.lerp(want[0], k); controls.target.lerp(want[1], k); moveT -= dt * 0.8; } flow.userData.update(dt); },
    info: {},
  };
}
