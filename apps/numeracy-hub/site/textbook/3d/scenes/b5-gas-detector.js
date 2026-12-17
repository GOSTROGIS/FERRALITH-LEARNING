// Searching for a gas leak, Level 2 B5. Two rooms, front walls left off, each with an appliance leaking at a union.
// Natural gas (specific gravity about 0.6) rises and layers under the ceiling. Propane (about 1.5) sinks, spreads along
// the floor and runs toward the floor drain. Translucent layers show where the gas collects, and a hand-held detector
// with a gooseneck probe reads in % LEL. The concentrations are an illustration, not a model of a real leak. Correct
// search: probe high for natural gas, low for propane, and both alarm. Wrong search: probe at waist height, where both
// rooms read near zero and look safe when they are not.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const H = 2.4, W = 2.2, D = 1.8;
  const ROOMS = {
    ng: { x: -1.25, name: 'NATURAL GAS (methane)', sg: 'SG about 0.6: rises', peak: 22, c: y => 22 * Math.exp(-(H - y) / 0.35), col: 0xffbc00, up: true },
    lp: { x: 1.25, name: 'PROPANE', sg: 'SG about 1.5: sinks', peak: 30, c: y => 30 * Math.exp(-y / 0.25), col: 0xd2181f, up: false },
  };
  const wallM = new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.85 });
  const floorM = new THREE.MeshStandardMaterial({ color: 0xc9c3b8, roughness: 0.9 });
  const box = (w, h, d, mat, x, y, z) => { const b = P.box(w, h, d, mat, 0.006); b.position.set(x, y, z); scene.add(b); return b; };
  const rnd = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
  const dummy = new THREE.Object3D();
  const sims = [];

  Object.entries(ROOMS).forEach(([k, r]) => {
    const x = r.x;
    box(W, 0.06, D, floorM, x, -0.03, 0);
    box(W, H, 0.08, wallM, x, H / 2, -D / 2);
    box(0.08, H, D, wallM, x - W / 2, H / 2, 0);
    box(0.08, H, D, wallM, x + W / 2, H / 2, 0);
    box(W, 0.08, D * 0.65, wallM, x, H + 0.04, -D * 0.175);
    // appliance and gas piping with a leaking union
    box(0.5, 0.95, 0.5, new THREE.MeshPhysicalMaterial({ color: 0xe8e6e1, roughness: 0.45, clearcoat: 0.4 }), x - 0.55, 0.48, -0.55);
    const pipeM = new THREE.MeshStandardMaterial({ color: 0x2a2c30, metalness: 0.6, roughness: 0.4 });
    const pipe = P.tube([V(x - 0.15, 1.6, -D / 2 + 0.06), V(x - 0.15, 0.7, -D / 2 + 0.06), V(x - 0.15, 0.7, -0.4), V(x - 0.3, 0.7, -0.4)], 0.016, pipeM, { bend: 0.06 }); scene.add(pipe);
    const leak = V(x - 0.15, 0.95, -D / 2 + 0.08);
    const union = P.cyl(0.03, 0.05, new THREE.MeshStandardMaterial({ color: 0xc9a04a, metalness: 0.8, roughness: 0.3 }), 6); union.position.copy(leak); scene.add(union);
    if (!r.up) { const drain = P.cyl(0.09, 0.012, new THREE.MeshStandardMaterial({ color: 0x3a3d42, metalness: 0.6 }), 24); drain.position.set(x + 0.55, 0.006, 0.1); scene.add(drain); }
    // concentration layers
    const N = 10;
    for (let i = 0; i < N; i++) {
      const y = r.up ? H - (i + 0.5) * 0.12 : (i + 0.5) * 0.1;
      const c = r.c(y) / r.peak;
      if (c < 0.03) continue;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(W - 0.12, r.up ? 0.12 : 0.1, D - 0.1), new THREE.MeshBasicMaterial({ color: r.col, transparent: true, opacity: 0.32 * c, depthWrite: false }));
      slab.position.set(x, y, 0); scene.add(slab);
    }
    // gas particles from the leak
    const NP = 90, pm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshBasicMaterial({ color: r.col, transparent: true, opacity: 0.75 }), NP); scene.add(pm);
    const ps = Array.from({ length: NP }, (_, i) => ({ t: rnd(i, 1), a: rnd(i, 2) * Math.PI * 2, s: 0.4 + rnd(i, 3) * 0.8 }));
    sims.push(dt => {
      ps.forEach((p, i) => {
        p.t = (p.t + dt * 0.12 * p.s) % 1;
        const f = p.t, end = r.up ? H - 0.05 : 0.04, rise = Math.min(1, f * 2.2);
        const y = leak.y + (end - leak.y) * (r.up ? Math.pow(rise, 0.8) : Math.pow(rise, 1.2));
        const spread = Math.max(0, f - 0.45) * 2.0;
        const tx = r.up ? Math.cos(p.a) * spread * 0.9 : 0.55 * spread + Math.cos(p.a) * spread * 0.4;
        dummy.position.set(leak.x + tx + Math.sin(f * 9 + p.a) * 0.03, y, leak.z + Math.abs(Math.sin(p.a)) * spread * 0.8);
        dummy.scale.setScalar(1 - 0.5 * f); dummy.updateMatrix(); pm.setMatrixAt(i, dummy.matrix);
      });
      pm.instanceMatrix.needsUpdate = true;
    });
    // detector with gooseneck probe
    const det = new THREE.Group(); scene.add(det);
    det.add(P.box(0.09, 0.16, 0.045, new THREE.MeshPhysicalMaterial({ color: 0xffbc00, roughness: 0.45, clearcoat: 0.5 }), 0.012));
    const disp = P.decal(0.07, 0.05, (g, Wd, Hd) => { g.fillStyle = '#cfd8c4'; g.fillRect(0, 0, Wd, Hd); }, 3000);
    disp.material = new THREE.MeshBasicMaterial({ map: disp.material.map, toneMapped: false }); disp.position.set(0, 0.03, 0.024); det.add(disp);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.008, 12, 8), new THREE.MeshStandardMaterial({ color: 0x34d058, emissive: 0x34d058, emissiveIntensity: 0.9 })); led.position.set(0.03, -0.05, 0.025); det.add(led);
    let neck = null;
    r.det = det; r.disp = disp; r.led = led;
    r.place = py => {
      const hand = V(x + 0.45, 1.05, 0.35);
      det.position.copy(hand);
      if (neck) { scene.remove(neck); neck.geometry.dispose(); }
      const tip = V(x - 0.05, py, -D / 2 + 0.2);
      neck = P.tube([hand.clone().add(V(0, 0.08, 0)), hand.clone().add(V(-0.05, 0.22, -0.05)), V((hand.x + tip.x) / 2, (hand.y + 0.25 + py) / 2, (hand.z + tip.z) / 2), tip], 0.006, new THREE.MeshStandardMaterial({ color: 0x3a3d42, metalness: 0.5, roughness: 0.4 }), { bend: 0.12 });
      scene.add(neck);
      r.tip = tip;
      const v = r.c(py);
      const cv = disp.material.map.image, g = cv.getContext('2d'), Wd = cv.width, Hd = cv.height;
      g.fillStyle = '#cfd8c4'; g.fillRect(0, 0, Wd, Hd); g.fillStyle = '#1a1f16'; g.textAlign = 'right';
      g.font = 'bold ' + Math.round(Hd * 0.5) + 'px monospace'; g.fillText(v < 1 ? '0' : Math.round(v).toString(), Wd * 0.72, Hd * 0.62);
      g.font = Math.round(Hd * 0.2) + 'px Arial'; g.fillText('%LEL', Wd * 0.97, Hd * 0.62);
      const bars = Math.min(10, Math.round(v / 3)); for (let b = 0; b < 10; b++) { g.fillStyle = b < bars ? '#1a1f16' : '#aab4a0'; g.fillRect(Wd * 0.06 + b * Wd * 0.088, Hd * 0.76, Wd * 0.07, Hd * 0.16); }
      disp.material.map.needsUpdate = true;
      const alarm = v >= 10;
      led.material.color.setHex(alarm ? 0xd2181f : 0x34d058); led.material.emissive.setHex(alarm ? 0xd2181f : 0x34d058);
      return v;
    };
  });

  // ---------------------------------------------------------------- labels
  const Lb = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  const lab = {};
  Object.entries(ROOMS).forEach(([k, r]) => {
    lab[k] = {
      name: Lb(r.name, V(r.x, H + 0.38, 0), 'lo'),
      sg: Lb(r.sg, V(r.x, H + 0.22, 0)),
      leak: Lb('leaking union', V(r.x - 0.15, 1.15, -D / 2 + 0.3)),
      read: Lb('', V(r.x + 0.6, 1.32, 0.4)),
      where: Lb('', r.up ? V(r.x + 0.2, H - 0.25, 0.3) : V(r.x + 0.2, 0.3, 0.3)),
    };
  });
  const state = Lb('', V(0, H + 0.62, 0), 'hi');

  let mode = 'correct';
  const pose = () => {
    const ok = mode === 'correct';
    Object.entries(ROOMS).forEach(([k, r]) => {
      const py = ok ? (r.up ? H - 0.12 : 0.08) : 1.0;
      const v = r.place(py);
      lab[k].read.setText((v < 1 ? 0 : Math.round(v)) + '% LEL' + (v >= 10 ? ': ALARM' : ': reads clear'));
      lab[k].where.setText(ok ? (r.up ? 'probe high: under the ceiling' : 'probe low: floor and drain') : (r.up ? 'gas is up here' : 'gas is down here'));
    });
    state.setText(ok ? 'Search where the gas goes: high for natural gas, low for propane (illustrative readings)'
      : 'Wrong height: both rooms read near zero at waist height, a false all clear');
  };
  const S = {
    camera: { pos: [0, 1.45, 5.4], target: [0, 1.2, 0], fov: 40 },
    floorY: -0.06,
    minDistance: 0.4,
    modes: [{ id: 'correct', label: 'Probe at the right height' }, { id: 'wrong', label: 'Probe at waist height' }],
    setMode(id) { mode = id; pose(); },
    settle() { for (let i = 0; i < 90; i++) sims.forEach(f => f(1 / 30)); pose(); },
    update(dt) { sims.forEach(f => f(dt)); },
    info: {},
  };
  sims.forEach(f => f(0)); pose();
  return S;
}
