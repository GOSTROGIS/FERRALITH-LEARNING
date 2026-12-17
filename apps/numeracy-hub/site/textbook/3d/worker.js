// A posable trade worker for the safety scenes, about 1.75 m tall, standing with feet on y = 0 and facing +z.
// Hands and feet are placed by two-bone IK: give a target for each and the elbow or knee bends toward a hint.
// PPE pieces are switched on by options so one rig serves the PPE, elevation, lockout and fire scenes.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const phys = o => new THREE.MeshPhysicalMaterial(o);

export function worker(P, opts = {}) {
  const o = { hardhat: true, vest: true, glasses: true, gloves: true, boots: true, harness: false, earmuffs: false, respirator: false, hatColor: 0xffffff, ...opts };
  const M = {
    skin: phys({ color: 0x8a5a3c, roughness: 0.6 }),
    shirt: phys({ color: 0x3d5a80, roughness: 0.8 }),
    pants: phys({ color: 0x2f3a46, roughness: 0.85 }),
    vest: phys({ color: 0xd8ff2a, roughness: 0.6, emissive: 0x4a5a00, emissiveIntensity: 0.25 }),
    strip: phys({ color: 0xdfe3e6, roughness: 0.2, metalness: 0.6 }),
    hat: phys({ color: o.hatColor, roughness: 0.35, clearcoat: 0.8 }),
    glove: phys({ color: 0xc89a4a, roughness: 0.8 }),
    boot: phys({ color: 0x3a2618, roughness: 0.6 }),
    harness: phys({ color: 0xff7a1a, roughness: 0.7 }),
    dark: phys({ color: 0x1b1c1f, roughness: 0.5 }),
    lens: phys({ color: 0x9fd3ff, roughness: 0.05, transparent: true, opacity: 0.5, metalness: 0.2 }),
  };
  const g = new THREE.Group();
  const cyl = new THREE.CylinderGeometry(1, 1, 1, 16);
  const ball = new THREE.SphereGeometry(1, 18, 12);
  const seg = (r, mat) => { const m = new THREE.Mesh(cyl, mat); m.userData.r = r; m.castShadow = true; g.add(m); return m; };
  const joint = (r, mat) => { const m = new THREE.Mesh(ball, mat); m.scale.setScalar(r); g.add(m); return m; };
  const place = (m, a, b) => { const d = b.clone().sub(a); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); m.scale.set(m.userData.r, d.length(), m.userData.r); };

  // body parts
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.36, 8, 20), o.vest ? M.vest : M.shirt); torso.scale.z = 0.62; g.add(torso);
  const strips = [];
  if (o.vest) for (const y of [-0.08, 0.08]) { const s = new THREE.Mesh(new THREE.TorusGeometry(0.152, 0.012, 6, 40), M.strip); s.rotation.x = Math.PI / 2; s.scale.y = 0.62; torso.add(s); s.position.y = y; strips.push(s); }
  const pelvis = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.08, 8, 16), M.pants); pelvis.scale.z = 0.65; g.add(pelvis);
  const neckM = seg(0.05, M.skin);
  const head = new THREE.Group(); g.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 18), M.skin); skull.scale.set(0.92, 1.1, 1); head.add(skull);
  if (o.hardhat) {
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.118, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), M.hat); shell.position.y = 0.04; shell.scale.set(1, 0.85, 1.12); head.add(shell);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.135, 0.012, 32), M.hat); brim.position.set(0, 0.04, 0.02); brim.scale.z = 1.18; head.add(brim);
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.2), M.hat); ridge.position.y = 0.14; head.add(ridge);
  }
  if (o.glasses) { const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.035, 24, 1, true, -0.9, 1.8), M.lens); gl.position.set(0, 0.015, 0.0); head.add(gl); }
  if (o.earmuffs) [-1, 1].forEach(s => { const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.035, 20), phys({ color: 0xd2181f, roughness: 0.5 })); cup.rotation.z = Math.PI / 2; cup.position.set(s * 0.105, 0, 0); head.add(cup); });
  if (o.respirator) { const r = new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.dark); r.rotation.x = Math.PI / 2; r.position.set(0, -0.045, 0.085); head.add(r);
    [-1, 1].forEach(s => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.025, 20), phys({ color: 0xd8a51a, roughness: 0.5 })); c.rotation.x = Math.PI / 2; c.rotation.z = s * 0.5; c.position.set(s * 0.055, -0.06, 0.1); head.add(c); }); }
  const limbs = {};
  for (const s of ['L', 'R']) {
    limbs['upArm' + s] = seg(0.045, o.vest ? M.shirt : M.shirt); limbs['loArm' + s] = seg(0.038, M.shirt);
    limbs['thigh' + s] = seg(0.065, M.pants); limbs['shin' + s] = seg(0.052, M.pants);
    limbs['sh' + s] = joint(0.052, M.shirt); limbs['el' + s] = joint(0.042, M.shirt); limbs['kn' + s] = joint(0.056, M.pants);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), o.gloves ? M.glove : M.skin); hand.scale.set(0.8, 1.15, 0.6); g.add(hand); limbs['hand' + s] = hand;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.27), o.boots ? M.boot : M.dark); g.add(foot); limbs['foot' + s] = foot;
  }
  const harness = new THREE.Group(); g.add(harness);
  if (o.harness) {
    const strap = (a, b) => { const m = new THREE.Mesh(cyl, M.harness); m.userData.r = 0.016; harness.add(m); return [m, a, b]; };
    harness.userData.straps = [strap(V(-0.09, 0.2, 0.095), V(-0.09, -0.2, 0.095)), strap(V(0.09, 0.2, 0.095), V(0.09, -0.2, 0.095)), strap(V(-0.09, 0.05, 0.096), V(0.09, 0.05, 0.096)),
      strap(V(-0.09, 0.2, -0.095), V(0.06, -0.15, -0.095)), strap(V(0.09, 0.2, -0.095), V(-0.06, -0.15, -0.095))];
    const dring = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.005, 8, 24), P.mats().chrome); harness.add(dring); harness.userData.dring = dring;
  }

  // two-bone IK: root, target, lengths, bend hint
  const ik = (a, t, l1, l2, hint) => {
    const d = t.clone().sub(a); let len = d.length(); len = Math.min(len, (l1 + l2) * 0.999); const dir = d.normalize();
    const x = (l1 * l1 - l2 * l2 + len * len) / (2 * len), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const side = hint.clone().sub(dir.clone().multiplyScalar(hint.dot(dir))).normalize();
    return { mid: a.clone().addScaledVector(dir, x).addScaledVector(side, h), end: a.clone().addScaledVector(dir, len) };
  };
  const state = { hip: V(0, 0.95, 0), lean: 0, turn: 0, hands: { L: V(-0.22, 0.85, 0.05), R: V(0.22, 0.85, 0.05) }, feet: { L: V(-0.1, 0, 0), R: V(0.1, 0, 0) }, look: V(0, 1.6, 1) };
  g.userData.pose = (p = {}) => {
    Object.assign(state, p); if (p.hands) state.hands = { ...state.hands, ...p.hands }; if (p.feet) state.feet = { ...state.feet, ...p.feet };
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(state.lean, state.turn, 0));
    const body = (v) => v.clone().applyQuaternion(q).add(state.hip);
    const chest = body(V(0, 0.35, 0)), neck = body(V(0, 0.55, 0));
    torso.position.copy(body(V(0, 0.3, 0))); torso.quaternion.copy(q);
    pelvis.position.copy(state.hip); pelvis.quaternion.copy(q);
    head.position.copy(body(V(0, 0.68, 0))); head.quaternion.copy(q);
    place(neckM, body(V(0, 0.5, 0)), head.position.clone().add(V(0, -0.06, 0)));
    harness.position.copy(body(V(0, 0.3, 0))); harness.quaternion.copy(q);
    if (harness.userData.straps) { harness.userData.straps.forEach(([m, a, b]) => { const d = b.clone().sub(a); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); m.scale.set(0.016, d.length(), 0.008); }); harness.userData.dring.position.set(0, 0.22, -0.1); }
    for (const s of ['L', 'R']) {
      const sx = s === 'L' ? -1 : 1;
      const sh = body(V(sx * 0.175, 0.47, 0)), hp = body(V(sx * 0.1, -0.02, 0));
      const a = ik(sh, state.hands[s], 0.3, 0.28, V(sx * 0.4, -1, -0.6).applyQuaternion(q));
      place(limbs['upArm' + s], sh, a.mid); place(limbs['loArm' + s], a.mid, a.end);
      limbs['sh' + s].position.copy(sh); limbs['el' + s].position.copy(a.mid);
      limbs['hand' + s].position.copy(a.end); limbs['hand' + s].quaternion.setFromUnitVectors(V(0, -1, 0), a.end.clone().sub(a.mid).normalize());
      const ft = state.feet[s].clone().add(V(0, 0.09, 0));
      const l = ik(hp, ft, 0.45, 0.45, V(0, 0.2, 1).applyQuaternion(q));
      place(limbs['thigh' + s], hp, l.mid); place(limbs['shin' + s], l.mid, l.end);
      limbs['kn' + s].position.copy(l.mid);
      limbs['foot' + s].position.copy(l.end).add(V(0, -0.045, 0.05).applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, state.turn, 0)))); limbs['foot' + s].rotation.set(0, state.turn, 0);
    }
  };
  g.userData.pose();
  g.userData.handPos = s => limbs['hand' + s].position.clone();
  g.userData.dring = () => harness.userData.dring ? harness.userData.dring.getWorldPosition(new THREE.Vector3()) : null;
  return g;
}
