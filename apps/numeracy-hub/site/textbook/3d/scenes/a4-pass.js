// PASS with a multipurpose extinguisher on a small wastebasket fire, with the exit at the mechanic's back. Pull
// the pin (the tamper seal breaks), Aim low at the base of the fire, Squeeze the handle so dry chemical
// discharges, and Sweep side to side across the base until the fire is out, then back away watching for flare
// up. Each step runs 3 s. Each button jumps to its step.
import { worker } from '../worker.js';

export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const css = hex => new THREE.Color(hex).getStyle();
  const ease = x => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));

  const floor = P.box(5, 0.04, 6, new THREE.MeshStandardMaterial({ color: 0x8e9196, roughness: 0.9 }), 0.005); floor.position.set(0, -0.02, 0.5); scene.add(floor);
  const back = P.box(5, 2.6, 0.08, new THREE.MeshStandardMaterial({ color: 0xd9d4cc, roughness: 0.95 }), 0.005); back.position.set(0, 1.3, -1.6); scene.add(back);
  const door = P.box(0.9, 2.05, 0.04, new THREE.MeshPhysicalMaterial({ color: 0x8d949b, roughness: 0.5 }), 0.006); door.position.set(-0.3, 1.025, -1.54); scene.add(door);
  const bar = P.box(0.7, 0.04, 0.05, m.steel, 0.008); bar.position.set(-0.3, 1.0, -1.5); scene.add(bar);
  const exit = P.decal(0.4, 0.15, (g, W, H) => { g.fillStyle = css(0x1d8a3c); g.fillRect(0, 0, W, H); g.fillStyle = css(0xffffff); g.font = 'bold ' + (H * 0.6 | 0) + 'px Arial'; g.textAlign = 'center'; g.fillText('EXIT', W / 2, H * 0.74); }, 1600);
  exit.position.set(-0.3, 2.25, -1.55); scene.add(exit);

  // ---------------------------------------------------------------- the wastebasket fire
  const F = V(0.1, 0, 1.75);
  const basket = P.lathe([[0.12, 0], [0.13, 0], [0.16, 0.32], [0.15, 0.32], [0.12, 0.01]], new THREE.MeshPhysicalMaterial({ color: 0x4a4e54, metalness: 0.5, roughness: 0.5, side: THREE.DoubleSide }), 40); basket.position.copy(F); scene.add(basket);
  const tear = (r, h) => new THREE.LatheGeometry([[0, 0], [r * 0.7, h * 0.05], [r, h * 0.2], [r * 0.85, h * 0.45], [r * 0.45, h * 0.75], [0, h]].map(([x, y]) => new THREE.Vector2(x, y)), 32);
  const flame = new THREE.Group(); flame.position.copy(F).add(V(0, 0.26, 0)); scene.add(flame);
  const fl = [];
  [[-0.05, 0.02], [0.05, -0.02], [0, 0.05]].forEach(([dx, dz], k) => [[0.09, 0.5, 0xff6a10, 0.45], [0.065, 0.37, 0xffa21a, 0.6], [0.04, 0.22, 0xfff0a0, 0.85]].forEach(([r, h, c, o], i) => {
    const f = new THREE.Mesh(tear(r, h * (1 - k * 0.15)), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    f.position.set(dx, 0, dz); f.userData = { i, k }; flame.add(f); fl.push(f);
  }));
  const glow = new THREE.PointLight(0xff9a3a, 3, 3, 1.5); glow.position.copy(F).add(V(0, 0.5, 0)); scene.add(glow);

  // ---------------------------------------------------------------- the mechanic and the extinguisher
  const mech = worker(P, { hatColor: 0xffffff }); scene.add(mech);
  const ext = new THREE.Group(); scene.add(ext);
  const bodyM = new THREE.MeshPhysicalMaterial({ color: 0xd2181f, roughness: 0.35, clearcoat: 0.8 });
  const body = P.lathe([[0, -0.5], [0.075, -0.5], [0.08, -0.48], [0.08, -0.08], [0.06, -0.02], [0.025, 0], [0, 0]], bodyM, 40); ext.add(body);
  const head = P.box(0.03, 0.06, 0.04, m.chrome, 0.004); head.position.y = 0.03; ext.add(head);
  const carry = P.box(0.13, 0.012, 0.03, m.chrome, 0.003); carry.position.set(0.05, 0.035, 0); ext.add(carry);
  const lever = new THREE.Group(); lever.position.set(-0.01, 0.065, 0); ext.add(lever);
  const lv = P.box(0.13, 0.012, 0.028, m.chrome, 0.003); lv.position.x = 0.06; lever.add(lv);
  const gauge = P.cyl(0.016, 0.01, m.chrome, 16); gauge.rotation.x = Math.PI / 2; gauge.position.set(-0.02, 0.02, 0.022); ext.add(gauge);
  const pin = new THREE.Group(); ext.add(pin);
  const pinRod = P.cyl(0.003, 0.05, m.chrome, 8); pinRod.rotation.x = Math.PI / 2; pin.add(pinRod);
  const pinRing = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0025, 8, 24), m.chrome); pinRing.position.z = 0.035; pin.add(pinRing);
  const seal = P.box(0.004, 0.012, 0.004, new THREE.MeshBasicMaterial({ color: 0xffbc00 }), 0.001); seal.position.set(0, 0.05, 0.022); ext.add(seal);
  const pinHome = V(0.02, 0.05, 0);
  const nozzle = new THREE.Group(); scene.add(nozzle);
  const nz = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.08, 16), new THREE.MeshStandardMaterial({ color: 0x1b1c1f })); nz.rotation.x = Math.PI / 2; nz.position.z = 0.04; nozzle.add(nz);
  let hose = null;
  const hoseM = new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.6 });

  // discharge: dry chemical particles from the nozzle to the aim point, spreading
  const puffs = [];
  for (let i = 0; i < 110; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.012 + Math.random() * 0.018, 8, 6), new THREE.MeshStandardMaterial({ color: 0xf4f1ea, transparent: true, opacity: 0.55, depthWrite: false })); p.userData = { u: Math.random(), s: (Math.random() - 0.5), t: (Math.random() - 0.5) }; scene.add(p); puffs.push(p); }

  // ---------------------------------------------------------------- labels
  const Lb = (t, p, cls) => ctx.label(t, p, cls ? { cls } : {});
  const head1 = Lb('', V(-0.1, 1.85, 0.3), 'hi');
  const exitL = Lb('Exit at your back', V(-0.3, 1.75, -1.4), 'lo');
  const STEPS = [['Pull', 'Pull the pin: the tamper seal breaks'], ['Aim', 'Aim low, at the base of the fire, not the flames'], ['Squeeze', 'Squeeze the handle to discharge the agent'], ['Sweep', 'Sweep side to side across the base until it is out']];

  // ---------------------------------------------------------------- the 14 s cycle: four steps of 3 s, then back away and relight
  let tt = 6.5, size = 1;
  const pose = (t, dt) => {
    const s = Math.min(4, Math.floor(t / 3)), f = (t % 3) / 3;
    head1.setText(s < 4 ? `${STEPS[s][0].toUpperCase()}: ${STEPS[s][1]}` : 'Back away facing the fire and watch for flare up');
    // stance: standing a safe distance off, stepping back at the end
    const back = s === 4 ? ease(f * 1.5) * 0.6 : 0;
    const at = V(-0.05, 0, 0.0 - back);
    const hip = at.clone().add(V(0, 0.93, 0));
    // extinguisher in the right hand, nozzle in the left
    const R = hip.clone().add(V(0.18, 0.05, 0.25));
    ext.position.copy(R).add(V(0, -0.02, 0)); ext.rotation.set(0, -Math.PI / 2, 0);
    const squeeze = s === 2 ? ease(f * 3) : s === 3 ? 1 : 0;
    lever.rotation.z = -0.35 + squeeze * 0.33;
    // pin: pulled out by the left hand in step 1
    const pulled = s === 0 ? ease((f - 0.25) * 2.5) : 1;
    pin.position.copy(pinHome).add(V(0, 0, 0.12 * pulled)); pin.visible = s === 0; seal.visible = pulled < 0.3;
    const aimBase = F.clone().add(V(0, 0.12, 0));
    const sweep = s === 3 ? Math.sin(f * Math.PI * 4) * 0.22 : 0;
    const aim = aimBase.clone().add(V(sweep, 0, 0));
    let L;
    if (s === 0) L = ext.localToWorld(pin.position.clone().add(V(0, 0, 0.02))).lerp(hip.clone().add(V(-0.15, 0.1, 0.3)), pulled * 0.6);
    else L = hip.clone().add(V(-0.12, 0.08, 0.32));
    // the nozzle points from the left hand at the aim point, low
    nozzle.position.copy(L);
    nozzle.lookAt(s === 0 ? L.clone().add(V(0, -1, 0.3)) : aim);
    mech.userData.pose({ hip, turn: 0, lean: 0.08, hands: { R: R.clone().add(V(0, 0.02, 0)), L }, feet: { L: at.clone().add(V(-0.14, 0, -0.05)), R: at.clone().add(V(0.14, 0, 0.12)) } });
    ext.updateMatrixWorld(true);
    if (hose) { scene.remove(hose); hose.geometry.dispose(); }
    const hs = ext.localToWorld(V(-0.02, 0.0, 0.03)), ne = nozzle.localToWorld(V(0, 0, -0.01));
    hose = P.tube([hs, hs.clone().add(V(-0.05, -0.18, 0.03)), ne.clone().add(V(0, -0.15, -0.05)), ne], 0.009, hoseM, { radial: 8 }); scene.add(hose);
    // discharge
    const on = s === 3 || (s === 2 && f > 0.35);
    const tip = nozzle.localToWorld(V(0, 0, 0.08));
    puffs.forEach(p => {
      p.visible = on; p.userData.u = (p.userData.u + dt * 1.3) % 1; const u = p.userData.u;
      const sp = 0.03 + u * 0.22;
      p.position.copy(tip).lerp(aim, Math.min(1, u * 1.15)).add(V(p.userData.s * sp, Math.abs(p.userData.t) * sp * 0.6, p.userData.t * sp));
      p.material.opacity = 0.55 * (1 - u * 0.6);
    });
    // the fire dies during the sweep and comes back for the next cycle
    const want = s < 3 ? 1 : s === 3 ? 1 - ease(f * 1.2) : 0;
    size += (want - size) * Math.min(1, dt * 3);
    flame.scale.setScalar(Math.max(0.001, size)); flame.visible = size > 0.02; glow.intensity = 3 * size;
  };
  const step = (dt) => { fl.forEach(f => { const { i, k } = f.userData; f.rotation.y = tt * (1 + i) + k; f.rotation.z = 0.07 * Math.sin(tt * (7 + 3 * i) + k); f.scale.set(1, 1 + 0.08 * Math.sin(tt * (17 + 5 * i) + k * 1.7), 1); }); };

  // ---------------------------------------------------------------- modes
  const VIEW = [V(3.4, 1.9, 2.9), V(0.0, 0.8, 0.6)];
  pose(tt, 0.033); step(0);
  return {
    camera: { pos: VIEW[0].toArray(), target: VIEW[1].toArray(), fov: 34 },
    minDistance: 0.5,
    modes: [{ id: 'pull', label: 'Pull' }, { id: 'aim', label: 'Aim' }, { id: 'squeeze', label: 'Squeeze' }, { id: 'sweep', label: 'Sweep' }],
    setMode(id) { tt = { pull: 1.2, aim: 3.2, squeeze: 6.3, sweep: 9.0 }[id]; size = id === 'sweep' ? 1 : size; },
    update(dt) { tt = (tt + dt) % 14; if (tt < dt) size = 1; pose(tt, dt); step(dt); },
    info: {},
  };
}
