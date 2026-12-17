// Beyond routine maintenance, Level 2 L1. A belt drive condensing unit on a rooftop frame, about full scale, with the
// ten conditions from the figure built into it. Each one carries a marker: red for the three that can quickly lead to
// a failure or a hazard (improper lubrication, loose connections, failed controls), gold for the rest. The conditions
// are shown as you would find them on an inspection: a cracked bracket and rubbed tubing, a failed isolator, a low
// oil level in the sight glass, a belt and pulley out of line, a burnt lug on the contactor, a jumper bypassing the
// high pressure control, a dirty condenser coil and an old nameplate. The second view walks round to the electrical
// side.
export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.6 }, o));
  const mk = (w, h, d, mat, x, y, z, parent = scene, r = 0.006) => { const b = P.box(w, h, d, mat, r); b.position.set(x, y, z); parent.add(b); return b; };
  const steel = new THREE.MeshPhysicalMaterial({ color: 0x8a9096, metalness: 0.6, roughness: 0.4 });
  const paint = new THREE.MeshPhysicalMaterial({ color: 0x4a6a5a, roughness: 0.5, clearcoat: 0.3 });
  const copper = m.copper || std(0xc27a45, { metalness: 0.8, roughness: 0.3 });

  // ---------------------------------------------------------------- roof deck, frame and isolators
  mk(4, 0.06, 3, std(0x55585e, { roughness: 0.9 }), 0, -0.03, 0);
  [-0.7, 0.7].forEach(z => mk(2.2, 0.1, 0.1, steel, 0, 0.12, z));
  const isoM = std(0x1a1a1a, { roughness: 0.9 });
  [[-0.9, -0.7], [0.9, -0.7], [-0.9, 0.7]].forEach(([x, z]) => { const p = P.cyl(0.06, 0.07, isoM, 18); p.position.set(x, 0.035, z); scene.add(p); });
  const bad = P.cyl(0.07, 0.025, isoM, 18); bad.position.set(0.9, 0.012, 0.7); bad.scale.set(1.15, 1, 0.85); scene.add(bad);   // squashed, split isolator
  const base = mk(2.0, 0.05, 1.5, paint, 0, 0.2, 0);

  // ---------------------------------------------------------------- compressor with oil sight glass
  const comp = P.hermeticCompressor({ h: 0.55, r: 0.17 }); comp.position.set(-0.45, 0.22, 0.15); scene.add(comp);
  const glass = P.decal(0.07, 0.07, (g, W, H) => {
    g.fillStyle = hx(0x1a1a1a); g.beginPath(); g.arc(W / 2, H / 2, W / 2, 0, Math.PI * 2); g.fill();
    g.fillStyle = hx(0xdde8ff); g.beginPath(); g.arc(W / 2, H / 2, W * 0.4, 0, Math.PI * 2); g.fill();
    g.save(); g.beginPath(); g.arc(W / 2, H / 2, W * 0.4, 0, Math.PI * 2); g.clip(); g.fillStyle = hx(0xbf8d00); g.fillRect(0, H * 0.82, W, H); g.restore();
    g.strokeStyle = hx(0x1a1a1a); g.lineWidth = 3; g.beginPath(); g.moveTo(W * 0.15, H / 2); g.lineTo(W * 0.85, H / 2); g.stroke();
  }, 3000);
  glass.position.set(-0.45, 0.32, 0.33); scene.add(glass);
  // cracked bracket holding the discharge line
  const br = mk(0.05, 0.3, 0.04, steel, 0.05, 0.37, 0.55);
  const crack = P.decal(0.05, 0.3, (g, W, H) => { g.strokeStyle = hx(0x1a1a1a); g.lineWidth = 6; g.beginPath(); g.moveTo(0, H * 0.45); g.lineTo(W * 0.4, H * 0.5); g.lineTo(W * 0.6, H * 0.42); g.lineTo(W, H * 0.48); g.stroke(); }, 2000);
  crack.position.set(0.05, 0.37, 0.571); scene.add(crack);
  // tubing: two lines crossing and rubbing, with a bright worn spot
  scene.add(P.tube([V(-0.45, 0.78, 0.15), V(-0.45, 0.95, 0.15), V(0.05, 0.95, 0.55), V(0.5, 0.95, 0.55)], 0.012, copper, { bend: 0.08 }));
  scene.add(P.tube([V(0.6, 0.3, 0.3), V(0.2, 0.3, 0.55), V(0.2, 0.95, 0.56), V(-0.2, 1.05, 0.56)], 0.009, copper, { bend: 0.06 }));
  const worn = new THREE.Mesh(new THREE.SphereGeometry(0.016, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffe0b0 })); worn.position.set(0.2, 0.95, 0.56); scene.add(worn);

  // ---------------------------------------------------------------- condenser coil, dirty, and belt drive fan
  const coil = P.finCoil({ w: 1.3, h: 0.9, d: 0.08, rows: 2, passes: 8 }); coil.position.set(0.25, 0.7, -0.6); scene.add(coil);
  const dirt = P.decal(1.25, 0.86, (g, W, H) => { g.clearRect(0, 0, W, H); for (let i = 0; i < 220; i++) { const x = Math.random() * W, y = Math.random() * H, r = 10 + Math.random() * 40; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(90,70,45,0.65)'); gr.addColorStop(1, 'rgba(90,70,45,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); } }, 900);
  dirt.material.transparent = true; dirt.material.depthWrite = false; dirt.position.set(0.25, 1.15, -0.55); scene.add(dirt);
  const motor = P.cyl(0.1, 0.25, std(0x2f3a46, { metalness: 0.3 }), 24); motor.rotation.z = Math.PI / 2; motor.position.set(0.75, 0.42, 0.05); scene.add(motor);
  const pul1 = P.cyl(0.06, 0.03, steel, 24); pul1.rotation.z = Math.PI / 2; pul1.position.set(0.9, 0.42, 0.05); scene.add(pul1);
  const pul2 = P.cyl(0.13, 0.03, steel, 30); pul2.rotation.z = Math.PI / 2; pul2.position.set(0.95, 1.15, -0.25); scene.add(pul2);   // offset: out of line with the motor pulley
  const beltM = std(0x1a1a1a, { roughness: 0.8 });
  scene.add(P.tube([V(0.9, 0.48, 0.05), V(0.95, 1.28, -0.25)], 0.01, beltM)); scene.add(P.tube([V(0.9, 0.36, 0.05), V(0.95, 1.02, -0.25)], 0.01, beltM));
  const fan = P.propFan({ r: 0.32 }); fan.rotation.y = Math.PI / 2; fan.rotation.x = Math.PI / 2; fan.position.set(0.25, 1.15, -0.8); scene.add(fan);

  // ---------------------------------------------------------------- electrical panel with a burnt lug and a bypassed control
  const panel = mk(0.06, 0.6, 0.5, std(0xd9dcdf, { metalness: 0.3 }), -0.98, 0.65, -0.1);
  const back = mk(0.02, 0.5, 0.42, std(0xeef0f2), -1.02, 0.65, -0.1);
  const cont = mk(0.08, 0.14, 0.12, std(0x2f3a46), -1.06, 0.7, -0.18);
  [-0.035, 0, 0.035].forEach((dz, i) => { const lug = mk(0.02, 0.025, 0.02, i === 1 ? std(0x3a2010, { emissive: 0x200800 }) : std(0xc9a04a, { metalness: 0.7, roughness: 0.3 }), -1.11, 0.78, -0.18 + dz, scene, 0.002); });
  const scorch = P.decal(0.06, 0.06, (g, W, H) => { const gr = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2); gr.addColorStop(0, 'rgba(30,15,5,0.9)'); gr.addColorStop(1, 'rgba(30,15,5,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }, 2000);
  scorch.material.transparent = true; scorch.rotation.y = -Math.PI / 2; scorch.position.set(-1.101, 0.8, -0.18); scene.add(scorch);
  const hpc = mk(0.06, 0.1, 0.08, std(0x16338c), -1.06, 0.55, 0.0);
  const jumper = P.tube([V(-1.09, 0.57, -0.025), V(-1.18, 0.63, 0.0), V(-1.09, 0.57, 0.025)], 0.008, std(0xd2181f), { bend: 0.02 }); scene.add(jumper);
  const plate = P.decal(0.22, 0.12, (g, W, H) => { g.fillStyle = hx(0xc9ced3); g.fillRect(0, 0, W, H); g.fillStyle = hx(0x4a4e54); for (let i = 0; i < 5; i++) g.fillRect(W * 0.08, H * (0.18 + i * 0.15), W * (0.5 + 0.3 * Math.random()), H * 0.06); g.fillStyle = 'rgba(120,70,30,0.5)'; g.fillRect(W * 0.6, H * 0.5, W * 0.4, H * 0.5); }, 2500);
  plate.position.set(-0.45, 0.5, 0.33); plate.rotation.y = 0; scene.add(plate);

  // ---------------------------------------------------------------- markers and labels
  const RED = 0xd2181f, GOLD = 0xffbc00;
  const ITEMS = [
    ['Metal fatigue: cracked bracket, rubbed tubing', V(0.08, 0.6, 0.6), GOLD],
    ['Vibration: failed isolator', V(0.9, 0.08, 0.75), GOLD],
    ['Improper lubrication: low oil in the sight glass', V(-0.38, 0.27, 0.36), RED],
    ['Misalignment: pulleys out of line', V(0.95, 0.95, -0.12), GOLD],
    ['Incorrect adjustment: belt tension, set points', V(0.92, 0.6, 0.0), GOLD],
    ['Loose connection: heat mark on a lug', V(-1.13, 0.86, -0.24), RED],
    ['Failed control: high pressure control jumpered out', V(-1.2, 0.5, 0.06), RED],
    ['Incorrect operation: short cycling, long run times', V(-0.45, 0.85, 0.15), GOLD],
    ['System cleanliness: dirty condenser coil', V(-0.15, 1.35, -0.5), GOLD],
    ['Equipment lifecycle: age and repair history on the nameplate', V(-0.45, 0.5, 0.34), GOLD],
  ];
  const mk2 = [];
  ITEMS.forEach(([t, p, c]) => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.015, 16, 12), new THREE.MeshBasicMaterial({ color: c })); s.position.copy(p); scene.add(s); mk2.push(s); });
  const Lb = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  const labs = ITEMS.map(([t, p, c]) => Lb(t, p, c === RED ? 'hi' : undefined));
  const state = Lb('', V(0, 1.6, 0), 'hi');
  const stateE = Lb('', V(-1.15, 1.12, 0.0), 'hi');
  const ELEC = [5, 6];
  let mode = 'front';
  const VIEWS = { front: { pos: [2.1, 1.6, 2.6], target: [0, 0.6, 0] }, elec: { pos: [-2.6, 1.25, 1.1], target: [-0.8, 0.7, -0.05] } };
  const show = () => {
    const v = VIEWS[mode]; camera.position.set(...v.pos); controls.target.set(...v.target); controls.update && controls.update();
    state.setText(mode === 'front' ? 'Red markers: conditions that can quickly lead to a failure or a hazard. Report them, do not just note them' : '');
    stateE.setText(mode === 'elec' ? 'The electrical side: a burnt lug and a jumpered safety control' : '');
    labs.forEach((l, i) => { const on = mode === 'front' || ELEC.includes(i); l.visible = on; mk2[i].visible = on; });
  };
  const S = {
    camera: { pos: VIEWS.front.pos, target: VIEWS.front.target, fov: 40 },
    floorY: -0.06,
    minDistance: 0.4,
    modes: [{ id: 'front', label: 'Walk round' }, { id: 'elec', label: 'Electrical side' }],
    setMode(id) { mode = id; show(); },
    settle() {},
    update(dt) { fan.userData.spin(dt, 300); },
    info: {},
  };
  show();
  return S;
}
