// A control service call in order, Level 2 L4. A small machine room, about full scale: a condensing unit, a control
// panel on the wall with its disconnect, and eight numbered floor tiles laid in a loop around them, one per step from
// the figure. Steps 3 (lock out, tag out) and 5 (get approval) are gold, the two the chapter singles out. A service
// tech stands on the tile for the chosen step. Views: verify the complaint with the site contact, lock and tag the
// disconnect, get the customer's approval before any repair, and return to service with the lock removed.
import { worker } from '../worker.js';
export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.6 }, o));
  const RED = 0xd2181f, GOLD = 0xffbc00, INK = 0x1a1512;

  // ---------------------------------------------------------------- room, unit and panel
  const floor = P.box(7, 0.04, 5, std(0x9a9ea3, { roughness: 0.95 }), 0.005); floor.position.set(0, -0.02, 0); scene.add(floor);
  const wall = P.box(7, 2.6, 0.08, std(0xe5e0da, { roughness: 0.9 }), 0.005); wall.position.set(0, 1.3, -2.5); scene.add(wall);
  const unit = P.box(1.4, 0.9, 0.8, std(0x4a6a5a, { roughness: 0.5 }), 0.03); unit.position.set(0.3, 0.5, -1.4); scene.add(unit);
  const grille = P.cyl(0.32, 0.02, std(0x2a2c30), 32); grille.position.set(0.3, 0.96, -1.4); scene.add(grille);
  const plinth = P.box(1.5, 0.05, 0.9, std(0x6c7075), 0.005); plinth.position.set(0.3, 0.025, -1.4); scene.add(plinth);
  const panel = P.box(0.7, 0.9, 0.22, std(0xd8dadc), 0.02); panel.position.set(-1.8, 1.4, -2.34); scene.add(panel);
  const disc = P.box(0.32, 0.42, 0.18, std(0x8a9096, { metalness: 0.4 }), 0.015); disc.position.set(-2.5, 1.35, -2.37); scene.add(disc);
  const handle = P.box(0.05, 0.2, 0.05, std(RED), 0.01); handle.position.set(-2.37, 1.28, -2.25); handle.rotation.z = -0.5; scene.add(handle);
  const lock = new THREE.Group(); scene.add(lock);
  const lbody = P.box(0.06, 0.07, 0.03, std(RED, { roughness: 0.3 }), 0.008); lbody.position.set(-2.33, 1.15, -2.24); lock.add(lbody);
  const shack = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 8, 20, Math.PI), std(0xc0c4c8, { metalness: 0.9, roughness: 0.2 })); shack.position.set(-2.33, 1.185, -2.24); lock.add(shack);
  const tag = P.decal(0.09, 0.14, (g, W, H) => {
    g.fillStyle = hx(RED); g.fillRect(0, 0, W, H); g.fillStyle = hx(0xffffff); g.textAlign = 'center';
    g.font = 'bold ' + Math.round(W * 0.2) + 'px Arial'; g.fillText('DANGER', W / 2, H * 0.22);
    g.font = 'bold ' + Math.round(W * 0.13) + 'px Arial'; g.fillText('DO NOT', W / 2, H * 0.48); g.fillText('OPERATE', W / 2, H * 0.62);
    g.font = Math.round(W * 0.1) + 'px Arial'; g.fillText('locked by tech', W / 2, H * 0.85);
  }, 2400);
  tag.position.set(-2.33, 1.04, -2.23); lock.add(tag);

  // ---------------------------------------------------------------- the eight tiles
  const STEPS = [
    ['1 Verify the complaint', 'talk to site staff, look before touching'],
    ['2 Test the sequence', 'normal, clock, defrost, pump down, safeties'],
    ['3 Lock out, tag out', 'before opening panels or isolating parts'],
    ['4 Isolate the fault', 'readings, data, mechanical, electrical'],
    ['5 Get approval', 'repair or replace: customer agrees first'],
    ['6 Repair or replace', 'manufacturer specs, codes, correct part'],
    ['7 Return to service', 'remove locks, cycle every mode, recheck'],
    ['8 Close out', 'check back with customer, service report'],
  ];
  const POS = [[-2.6, 1.6], [-1.3, 1.6], [-2.3, -1.2], [-0.9, -0.4], [0.5, 1.6], [1.6, -0.4], [2.8, 0.6], [2.6, 1.8]];
  STEPS.forEach(([h, sub], i) => {
    const gold = i === 2 || i === 4;
    const t = P.decal(0.9, 0.55, (g, W, H) => {
      g.fillStyle = gold ? hx(0xfff8e6) : hx(0xffffff); g.fillRect(0, 0, W, H);
      g.strokeStyle = gold ? hx(GOLD) : hx(0xcfc8c1); g.lineWidth = W * 0.03; g.strokeRect(0, 0, W, H);
      g.fillStyle = hx(INK); g.textAlign = 'center';
      let fs = Math.round(H * 0.2); g.font = 'bold ' + fs + 'px Arial'; while (g.measureText(h).width > W * 0.92 && fs > 8) { fs--; g.font = 'bold ' + fs + 'px Arial'; }
      g.fillText(h, W / 2, H * 0.42);
      fs = Math.round(H * 0.13); g.font = fs + 'px Arial'; while (g.measureText(sub).width > W * 0.92 && fs > 8) { fs--; g.font = fs + 'px Arial'; }
      g.fillStyle = hx(0x1a1512); g.fillText(sub, W / 2, H * 0.72);
    }, 900);
    t.rotation.x = -Math.PI / 2; t.position.set(POS[i][0], 0.005, POS[i][1]); scene.add(t);
  });
  // dashed path joining the tiles in order
  for (let i = 0; i < POS.length - 1; i++) {
    const a = V(POS[i][0], 0.01, POS[i][1]), b = V(POS[i + 1][0], 0.01, POS[i + 1][1]);
    const n = Math.floor(a.distanceTo(b) / 0.16);
    for (let k = 1; k < n; k += 2) { const p = a.clone().lerp(b, k / n); const d = P.cyl(0.025, 0.005, std(GOLD), 10); d.position.copy(p); scene.add(d); }
  }

  // ---------------------------------------------------------------- people
  const tech = worker(P, { hatColor: GOLD }); scene.add(tech);
  const cust = worker(P, { hardhat: false, vest: false, glasses: false, gloves: false }); scene.add(cust);
  const Lb = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  const state = Lb('', V(0, 2.3, -2.4), 'hi');
  const lLock = Lb('lock and tag on the disconnect', V(-2.33, 1.62, -2.2));
  const MODES = {
    verify: { tech: { hip: V(-2.6, 0.95, 1.5), turn: 2.14 }, cust: [-1.75, 0.95, -1.0], locked: false, cam: [[-0.2, 2.0, 4.4], [-2.0, 0.9, 1.0]], text: 'Step 1: verify the complaint with the site contact before you touch anything' },
    loto: { tech: { hip: V(-2.4, 0.95, -1.75), turn: Math.PI }, cust: null, locked: true, cam: [[-0.6, 1.9, 1.6], [-2.2, 1.1, -2.0]], text: 'Step 3: lock and tag the disconnect before you open the panel' },
    approve: { tech: { hip: V(0.3, 0.95, 1.6), turn: 2.08 }, cust: [1.1, 1.15, -1.06], locked: true, cam: [[2.6, 2.0, 4.6], [0.7, 0.9, 1.2]], text: 'Step 5: the customer approves the repair or replacement before you start' },
    ret: { tech: { hip: V(2.8, 0.95, 0.6), turn: -2.24 }, cust: null, locked: false, cam: [[3.6, 2.6, 4.2], [1.0, 0.7, -0.8]], text: 'Step 7: locks off, cycle every mode and recheck the readings' },
  };
  let mode = 'verify';
  const stand = (w, hip, turn) => {
    w.position.set(hip.x, 0, hip.z); w.rotation.y = turn;
    w.userData.pose({ hip: V(0, 0.95, 0), turn: 0, lean: 0, hands: { L: V(-0.26, 0.84, 0.1), R: V(0.26, 0.84, 0.1) }, feet: { L: V(-0.11, 0, 0), R: V(0.11, 0, 0) } });
  };
  const show = () => {
    const m = MODES[mode];
    stand(tech, m.tech.hip, m.tech.turn);
    if (mode === 'loto') { tech.position.set(0, 0, 0); tech.rotation.y = 0; tech.userData.pose({ hip: m.tech.hip, turn: Math.PI, lean: 0.1, hands: { L: V(-2.5, 1.2, -2.2), R: V(-2.33, 1.17, -2.2) }, feet: { L: V(-2.28, 0, -1.75), R: V(-2.52, 0, -1.75) } }); }
    cust.visible = !!m.cust;
    if (m.cust) stand(cust, V(m.cust[0], 0.95, m.cust[1]), m.cust[2]);
    lock.visible = m.locked;
    lLock.setText(mode === 'loto' ? 'lock and tag on the disconnect' : mode === 'ret' ? 'lock removed before restart' : '');
    state.setText(m.text)
    state.position.set(m.cam[1][0], m.cam[1][1] + 1.25, Math.max(-2.4, m.cam[1][2] - 0.5))
    camera.position.set(...m.cam[0]); controls.target.set(...m.cam[1]); controls.update && controls.update();
  };
  const S = {
    camera: { pos: MODES.verify.cam[0], target: MODES.verify.cam[1], fov: 45 },
    floorY: 0,
    minDistance: 0.6,
    modes: [{ id: 'verify', label: '1 Verify' }, { id: 'loto', label: '3 Lock out' }, { id: 'approve', label: '5 Approval' }, { id: 'ret', label: '7 Return to service' }],
    setMode(id) { mode = id; show(); },
    settle() {},
    update() {},
    info: {},
  };
  show();
  return S;
}
