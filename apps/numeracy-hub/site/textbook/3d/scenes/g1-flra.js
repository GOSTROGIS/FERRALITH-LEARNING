// Field level risk assessment, Level 2 G1. The job from the FLRA card in Figure G1: replace the condensing unit for a
// walk-in freezer on a flat roof, at full scale in metres. The old unit has its charge recovered into a rated cylinder
// on a scale, a crane lifts the new unit in with tag lines inside a taped exclusion zone under an overhead power line,
// a guardrail runs along the roof edge, a brazing outfit waits with an extinguisher and a fire watch, and the
// disconnect is locked and tagged. A card in front is the FLRA itself. Each button steps through one task row and
// marks its hazards in red and its controls in blue, the same way the crew works through the card.
import { worker } from '../worker.js';

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const bx = (w, h, d, mat, x, y, z, r = 0.01) => { const b = P.box(w, h, d, mat, r); b.position.set(x, y, z); scene.add(b); return b; };
  const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.7 }, o));

  // ---------------------------------------------------------------- roof and building
  const RX = 10, RZ = 7.5, FRONT = 3.2;
  bx(RX, 0.3, RZ, std(0x55585e, { roughness: 0.9 }), 0, -0.15, FRONT - RZ / 2);
  bx(RX - 0.1, 3.2, RZ - 0.1, std(0xc9b8a0, { roughness: 0.9 }), 0, -1.9, FRONT - RZ / 2);
  bx(RX + 0.12, 0.12, 0.12, std(0x8a9096, { metalness: 0.5, roughness: 0.4 }), 0, 0.03, FRONT);
  // guardrail along the open roof edge: posts, top rail and mid rail
  const railM = std(0xffbc00, { roughness: 0.45, metalness: 0.2 });
  for (let x = -4.8; x <= 4.81; x += 1.6) bx(0.05, 1.07, 0.05, railM, x, 0.535, FRONT - 0.15);
  bx(9.7, 0.05, 0.05, railM, 0, 1.07, FRONT - 0.15); bx(9.7, 0.05, 0.05, railM, 0, 0.55, FRONT - 0.15);
  bx(9.7, 0.1, 0.02, railM, 0, 0.05, FRONT - 0.15);

  // ---------------------------------------------------------------- old condensing unit, disconnect, recovery
  const cabM = new THREE.MeshPhysicalMaterial({ color: 0xd9dcdf, roughness: 0.5, metalness: 0.2, clearcoat: 0.4 });
  const OX = -2.3, OZ = -1.2;
  bx(1.1, 0.9, 0.8, cabM, OX, 0.47, OZ);
  const fan = P.propFan({ r: 0.3 }); fan.rotation.x = -Math.PI / 2; fan.position.set(OX, 0.94, OZ); scene.add(fan);
  const guard = P.fanGuard(0.32); guard.rotation.x = -Math.PI / 2; guard.position.set(OX, 0.95, OZ); scene.add(guard);
  bx(0.06, 1.1, 0.06, std(0x4a4e54), OX + 1.0, 0.55, OZ - 0.3);
  bx(0.26, 0.36, 0.14, std(0x8a9096, { metalness: 0.4, roughness: 0.4 }), OX + 1.0, 0.9, OZ - 0.2);
  bx(0.03, 0.14, 0.05, std(0x1a1a1a), OX + 1.15, 0.9, OZ - 0.18);
  const lock = bx(0.07, 0.08, 0.03, std(0xd2181f, { roughness: 0.4 }), OX + 1.18, 0.8, OZ - 0.14, 0.006);
  const tag = P.decal(0.09, 0.15, (g, W, H) => { g.fillStyle = hx(0xd2181f); g.fillRect(0, 0, W, H); g.fillStyle = hx(0xffffff); g.font = 'bold ' + Math.round(H * 0.2) + 'px Arial'; g.textAlign = 'center'; g.fillText('DANGER', W / 2, H * 0.3); g.font = Math.round(H * 0.13) + 'px Arial'; g.fillText('DO NOT', W / 2, H * 0.55); g.fillText('OPERATE', W / 2, H * 0.72); }, 3000);
  tag.position.set(OX + 1.18, 0.66, OZ - 0.11); scene.add(tag);
  const rmX = -3.6, rmZ = 0.0;
  bx(0.45, 0.32, 0.3, std(0x2f3a46, { roughness: 0.5 }), rmX, 0.16, rmZ);
  bx(0.45, 0.06, 0.45, std(0x4a4e54), rmX - 0.65, 0.03, rmZ + 0.3);
  const cyl = P.cyl(0.15, 0.55, std(0x8a9096, { metalness: 0.4, roughness: 0.45 }), 28); cyl.position.set(rmX - 0.65, 0.335, rmZ + 0.3); scene.add(cyl);
  const cylTop = P.cyl(0.152, 0.16, std(0xffbc00, { roughness: 0.4 }), 28); cylTop.position.set(rmX - 0.65, 0.54, rmZ + 0.3); scene.add(cylTop);
  const hoseB = std(0x16338c, { roughness: 0.5 }), hoseR = std(0xd2181f, { roughness: 0.5 });
  scene.add(P.tube([V(OX - 0.55, 0.3, OZ + 0.2), V(-3.1, 0.05, -0.6), V(rmX + 0.1, 0.05, rmZ - 0.15), V(rmX + 0.1, 0.3, rmZ - 0.15)], 0.012, hoseB, { bend: 0.25 }));
  scene.add(P.tube([V(rmX - 0.15, 0.3, rmZ + 0.15), V(rmX - 0.35, 0.05, rmZ + 0.3), V(rmX - 0.55, 0.62, rmZ + 0.3)], 0.012, hoseR, { bend: 0.15 }));
  const tech = worker(P, { hatColor: 0xffffff }); tech.position.set(-3.4, 0, 0.75); scene.add(tech);
  tech.userData.pose({ turn: Math.PI, lean: 0.25, hip: V(0, 0.9, 0), hands: { L: V(-0.1, 0.42, -0.6), R: V(-0.25, 0.45, -0.55) } });

  // ---------------------------------------------------------------- crane lift with tag lines and an exclusion zone
  const NX = 1.6, NZ = -1.0, NY = 2.25;
  const newU = new THREE.Group(); newU.position.set(NX, NY, NZ); scene.add(newU);
  const nb = P.box(1.1, 0.9, 0.8, cabM, 0.01); newU.add(nb);
  const nf = P.fanGuard(0.32); nf.rotation.x = -Math.PI / 2; nf.position.y = 0.46; newU.add(nf);
  const steelM = std(0x1a1a1a, { metalness: 0.6, roughness: 0.4 });
  const hook = V(NX, NY + 1.4, NZ);
  [[-0.5, -0.35], [0.5, -0.35], [-0.5, 0.35], [0.5, 0.35]].forEach(([x, z]) => scene.add(P.tube([hook, V(NX + x, NY + 0.45, NZ + z)], 0.008, steelM)));
  const hk = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.02, 10, 24, Math.PI * 1.5), steelM); hk.position.copy(hook); scene.add(hk);
  const tip = V(3.6, 7.2, -2.4);
  scene.add(P.tube([hook.clone().add(V(0, 0.08, 0)), tip], 0.01, steelM));
  const boomM = std(0xffbc00, { roughness: 0.5, metalness: 0.3 });
  const boomDir = V(7.5, 10.5, -4.5).sub(tip); const boomLen = boomDir.length();
  const boom = P.box(0.35, boomLen, 0.35, boomM, 0.02); boom.position.copy(tip).addScaledVector(boomDir, 0.5); boom.quaternion.setFromUnitVectors(V(0, 1, 0), boomDir.clone().normalize()); scene.add(boom);
  const ropeM = std(0xff7a1a, { roughness: 0.8 });
  const tl = worker(P, { hatColor: 0xffbc00 }); tl.position.set(3.7, 0, 1.2); scene.add(tl);
  tl.userData.pose({ turn: -2.3, hands: { L: V(-0.25, 1.05, -0.35), R: V(0.05, 1.0, -0.45) } });
  scene.add(P.tube([V(NX + 0.55, NY - 0.4, NZ + 0.35), tl.localToWorld(V(-0.25, 1.05, -0.35))], 0.009, ropeM, { bend: 0.1 }));
  const tl2 = worker(P, { hatColor: 0xffbc00 }); tl2.position.set(-0.4, 0, 1.5); scene.add(tl2);
  tl2.userData.pose({ turn: 2.5, hands: { L: V(0.1, 1.0, -0.4), R: V(0.3, 1.05, -0.3) } });
  scene.add(P.tube([V(NX - 0.55, NY - 0.4, NZ + 0.35), tl2.localToWorld(V(0.3, 1.05, -0.3))], 0.009, ropeM, { bend: 0.1 }));
  const tapeR = std(0xd2181f, { roughness: 0.5 }), postM = std(0xfbfaf6);
  const zone = [[0.2, -2.4], [3.0, -2.4], [3.0, 0.4], [0.2, 0.4]];
  zone.forEach(([x, z]) => bx(0.05, 1.0, 0.05, postM, x, 0.5, z));
  zone.forEach(([x, z], i) => { const [x2, z2] = zone[(i + 1) % 4]; const len = Math.hypot(x2 - x, z2 - z); const t = P.box(len, 0.06, 0.008, tapeR, 0.003); t.position.set((x + x2) / 2, 0.92, (z + z2) / 2); t.rotation.y = -Math.atan2(z2 - z, x2 - x); scene.add(t); });
  // overhead power line on poles behind the building
  const poleM = std(0x6b4a2e, { roughness: 0.9 });
  [-6.5, 6.5].forEach(x => { bx(0.25, 8.6, 0.25, poleM, x, 0.9, -5.6); bx(1.6, 0.12, 0.12, poleM, x, 5.1, -5.6); });
  [-0.6, 0, 0.6].forEach(dz => scene.add(P.tube([V(-6.5, 5.15, -5.6 + dz), V(0, 4.85, -5.6 + dz), V(6.5, 5.15, -5.6 + dz)], 0.015, steelM, { bend: 3 })));

  // ---------------------------------------------------------------- brazing outfit, extinguisher and fire watch
  const cartX = -0.2, cartZ = 0.3;
  bx(0.5, 0.06, 0.35, std(0x4a4e54), cartX, 0.12, cartZ);
  const oxy = P.cyl(0.11, 1.1, std(0x1d5e2c, { metalness: 0.3, roughness: 0.4 }), 24); oxy.position.set(cartX - 0.12, 0.7, cartZ); scene.add(oxy);
  const ace = P.cyl(0.13, 0.95, std(0x9e1217, { metalness: 0.3, roughness: 0.4 }), 24); ace.position.set(cartX + 0.13, 0.62, cartZ); scene.add(ace);
  const brazer = worker(P, { hatColor: 0xffffff }); brazer.position.set(-1.25, 0, -0.35); scene.add(brazer);
  brazer.userData.pose({ turn: -2.2, lean: 0.2, hip: V(0, 0.9, 0), hands: { L: V(-0.35, 0.55, -0.3), R: V(-0.15, 0.6, -0.45) } });
  scene.add(P.tube([V(cartX, 1.2, cartZ), V(-0.8, 0.15, 0.0), brazer.localToWorld(V(-0.15, 0.6, -0.45))], 0.01, std(0x1d5e2c), { bend: 0.3 }));
  const fw = worker(P, { hatColor: 0xffffff }); fw.position.set(-1.0, 0, 1.6); scene.add(fw);
  fw.userData.pose({ turn: Math.PI - 0.4, hands: { L: V(-0.2, 0.7, 0.05), R: V(0.2, 0.85, 0.15) } });
  const ext = P.cyl(0.08, 0.45, std(0xd2181f, { roughness: 0.35 }), 20); ext.position.copy(fw.localToWorld(V(-0.2, 0.45, 0.05))); scene.add(ext);

  // ---------------------------------------------------------------- the FLRA card on a stand
  const ROWS = [
    ['Recover charge', 'pressurized refrigerant, cold burns', 'gloves, glasses, rated cylinder, scale'],
    ['Lift unit to roof', 'falling load, struck by, overhead lines', 'crane plan, tag lines, exclusion zone'],
    ['Work at roof edge', 'fall from height', 'guardrail or fall protection plan'],
    ['Braze new lines', 'fire, fumes, burns', 'hot work permit, extinguisher, fire watch'],
    ['Wire disconnect', 'electrical shock, arc', 'lock-out and tag-out, test before touch'],
  ];
  const STEPS = ['recover', 'lift', 'edge', 'braze', 'wire'];
  let mode = 'all';
  const card = P.decal(2.9, 1.95, () => {}, 520);
  card.material = new THREE.MeshBasicMaterial({ map: card.material.map, toneMapped: false });
  card.position.set(-5.0, 2.2, 4.4); card.rotation.y = 0.3; card.scale.setScalar(1.25); scene.add(card);
  const back = P.box(3.0, 2.05, 0.04, std(0x6b4a2e), 0.01); back.position.set(0, 0, -0.03); card.add(back);
  const leg = P.box(0.06, 1.2, 0.06, std(0x4a4e54), 0.01); leg.position.set(0, -1.55, -0.05); card.add(leg);
  const draw = () => {
    const g = card.material.map.image.getContext('2d'), W = g.canvas.width, H = g.canvas.height;
    g.fillStyle = hx(0xffffff); g.fillRect(0, 0, W, H);
    g.fillStyle = hx(0xd2181f); g.fillRect(0, 0, W, H * 0.11);
    g.fillStyle = hx(0xffffff); g.font = 'bold ' + Math.round(H * 0.065) + 'px Arial'; g.textAlign = 'left'; g.fillText('Field level risk assessment (FLRA)', W * 0.03, H * 0.078);
    g.fillStyle = hx(0x1a1a1a); g.font = Math.round(H * 0.04) + 'px Arial';
    g.fillText('Job: replace condensing unit on roof, walk-in freezer', W * 0.03, H * 0.17);
    g.fillText('Permits: hot work, roof access    Site hazards briefing received', W * 0.03, H * 0.225);
    const cx = [0.03, 0.24, 0.58], top = H * 0.27, rh = H * 0.11;
    g.fillStyle = hx(0x1a1a1a); g.fillRect(W * 0.02, top, W * 0.96, rh * 0.7);
    g.fillStyle = hx(0xffffff); g.font = 'bold ' + Math.round(H * 0.042) + 'px Arial';
    ['Task step', 'Hazards', 'Controls'].forEach((t, i) => g.fillText(t, W * cx[i] + W * 0.01, top + rh * 0.5));
    ROWS.forEach((r, i) => {
      const y = top + rh * 0.7 + i * rh, on = STEPS[i] === mode;
      g.fillStyle = on ? hx(0xffebb2) : (i % 2 ? hx(0xfafafa) : hx(0xffffff)); g.fillRect(W * 0.02, y, W * 0.96, rh);
      if (on) { g.strokeStyle = hx(0xffbc00); g.lineWidth = 6; g.strokeRect(W * 0.02 + 3, y + 3, W * 0.96 - 6, rh - 6); }
      g.font = (on ? 'bold ' : '') + Math.round(H * 0.037) + 'px Arial';
      const ends = [cx[1], cx[2], 0.98], cols = [0x1a1a1a, 0xb5141b, 0x16338c];
      r.forEach((t, j) => { const maxW = W * (ends[j] - cx[j] - 0.02); let fs = Math.round(H * 0.037); g.font = (on ? 'bold ' : '') + fs + 'px Arial'; while (g.measureText(t).width > maxW && fs > 8) { fs--; g.font = (on ? 'bold ' : '') + fs + 'px Arial'; } g.fillStyle = hx(cols[j]); g.fillText(t, W * cx[j] + W * 0.01, y + rh * 0.62); });
    });
    g.strokeStyle = hx(0xcfc8c1); g.lineWidth = 2;
    [0.23, 0.57].forEach(f => { g.beginPath(); g.moveTo(W * f, top); g.lineTo(W * f, top + rh * 5.7); g.stroke(); });
    const sy = top + rh * 5.7 + H * 0.06;
    g.fillStyle = hx(0x1a1a1a); g.font = Math.round(H * 0.037) + 'px Arial';
    g.fillText('Crew signatures:', W * 0.03, sy);
    ['J. Thomas', 'R. Singh', 'M. Paul', 'K. Lee'].forEach((n, i) => { g.font = 'italic ' + Math.round(H * 0.04) + 'px Georgia'; g.fillText(n, W * (0.25 + i * 0.18), sy); });
    g.font = Math.round(H * 0.032) + 'px Arial'; g.fillStyle = hx(0x625d58);
    g.fillText('Redo it when the job, the crew or the conditions change.', W * 0.03, sy + H * 0.06);
    card.material.map.needsUpdate = true;
  };

  // ---------------------------------------------------------------- labels and step highlights
  const Lb = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  const ringM = new THREE.MeshBasicMaterial({ color: 0xffbc00, transparent: true, opacity: 0, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.12, 64), ringM); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; scene.add(ring);
  const AT = { recover: [-3.4, 0.4], lift: [1.6, -1.0], edge: [3.0, 2.4], braze: [-0.7, 0.4], wire: [-1.3, -1.4] };
  const SIZE = { recover: 1.1, lift: 1.9, edge: 1.3, braze: 1.4, wire: 0.6 };
  const names = {
    recover: Lb('1 Recover charge', V(-3.0, 2.1, -0.6)), lift: Lb('2 Lift unit to roof', V(1.6, 4.2, -1.0)),
    edge: Lb('3 Roof edge', V(3.5, 1.5, 2.9)), braze: Lb('4 Braze', V(-0.3, 1.9, 0.3)), wire: Lb('5 Disconnect', V(-1.3, 1.5, -1.4)),
  };
  const LAB = {
    recover: [['pressurized refrigerant, cold burns', [-2.6, 1.1, -0.9], 'hi'], ['gloves and glasses', [-3.4, 1.9, 0.9], 'lo'], ['rated cylinder on a scale', [-4.4, 0.9, 0.5], 'lo']],
    lift: [['falling load', [0.4, 3.0, -1.0], 'hi'], ['overhead power line', [-2.5, 5.4, -5.6], 'hi'], ['tag lines', [3.4, 1.9, 0.6], 'lo'], ['exclusion zone', [1.6, 1.15, 0.5], 'lo'], ['crane lift plan', [3.9, 6.0, -2.2], 'lo']],
    edge: [['fall from height', [1.8, 0.6, 3.6], 'hi'], ['guardrail, 1.07 m with mid rail', [3.2, 1.45, 3.1], 'lo']],
    braze: [['fire, fumes, burns', [-1.4, 1.4, -0.8], 'hi'], ['hot work permit and fire watch', [-1.0, 2.2, 1.7], 'lo'], ['extinguisher at hand', [-0.4, 0.7, 2.2], 'lo']],
    wire: [['electrical shock, arc', [-0.9, 1.4, -1.6], 'hi'], ['locked and tagged, test before touch', [-0.4, 0.75, -0.9], 'lo']],
  };
  const labs = {};
  Object.entries(LAB).forEach(([k, arr]) => { labs[k] = arr.map(([t, p, c]) => Lb(t, V(...p), c)); });
  const state = Lb('', V(-0.5, 6.4, -1), 'hi');
  const MSG = {
    all: 'One task, five steps: each row of the card names the hazards and the controls for that step',
    recover: 'Step 1: recover the charge into a rated cylinder on a scale, with gloves and glasses',
    lift: 'Step 2: the lift follows a crane plan, with tag lines, an exclusion zone and clearance from the power line',
    edge: 'Step 3: the open roof edge is guarded before anyone works near it',
    braze: 'Step 4: brazing needs a hot work permit, an extinguisher at hand and a fire watch',
    wire: 'Step 5: the disconnect is locked and tagged, and tested before anyone touches the wiring',
  };
  const show = () => {
    Object.entries(names).forEach(([k, l]) => l.visible = mode === 'all');
    Object.entries(labs).forEach(([k, arr]) => arr.forEach(l => l.visible = mode === k));
    if (mode === 'all') ringM.opacity = 0;
    else { ringM.opacity = 0.85; ring.position.set(AT[mode][0], 0.02, AT[mode][1]); ring.scale.setScalar(SIZE[mode]); }
    state.setText(MSG[mode]);
    draw();
  };
  const S = {
    camera: { pos: [-0.9, 6.4, 13.4], target: [-0.9, 2.6, -0.5], fov: 44 },
    floorY: -3.5,
    minDistance: 1.5,
    modes: [{ id: 'all', label: 'Whole job' }, { id: 'recover', label: '1 Recover' }, { id: 'lift', label: '2 Lift' }, { id: 'edge', label: '3 Roof edge' }, { id: 'braze', label: '4 Braze' }, { id: 'wire', label: '5 Disconnect' }],
    setMode(id) { mode = id; show(); },
    settle() { show(); },
    update(dt) { if (mode !== 'all') ringM.opacity = 0.55 + 0.3 * Math.sin(performance.now() / 300); },
    info: {},
  };
  show();
  return S;
}
