// PPE from head to toe on two mechanics. The first wears the basic set from the 2D figure: hard hat, safety glasses,
// earmuffs, a high visibility vest over long sleeves, gloves and CSA safety boots with the green triangle patch. The
// second shows what a task adds on top: a full body harness for work at height and a half face respirator. The
// views label each item with the same wording as the 2D figure.
import { worker } from '../worker.js';

export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const css = hex => new THREE.Color(hex).getStyle();

  const floor = P.box(4, 0.04, 3, new THREE.MeshStandardMaterial({ color: 0x8e9196, roughness: 0.9 }), 0.005); floor.position.y = -0.02; scene.add(floor);
  const back = P.box(4, 2.6, 0.05, new THREE.MeshStandardMaterial({ color: 0xd9d4cc, roughness: 0.95 }), 0.005); back.position.set(0, 1.3, -0.8); scene.add(back);

  // the green triangle patch: Grade 1 protective toe with a puncture resistant sole (CSA Z195)
  const patch = () => P.decal(0.05, 0.05, (g, W, H) => {
    g.fillStyle = css(0xffffff); g.fillRect(0, 0, W, H);
    g.fillStyle = css(0x1d8a3c); g.beginPath(); g.moveTo(W / 2, H * 0.1); g.lineTo(W * 0.92, H * 0.88); g.lineTo(W * 0.08, H * 0.88); g.closePath(); g.fill();
  }, 3000);

  const pose = (w, x) => w.userData.pose({ hip: V(x, 0.95, 0), hands: { L: V(x - 0.22, 0.74, 0.04), R: V(x + 0.22, 0.74, 0.04) }, feet: { L: V(x - 0.11, 0, 0), R: V(x + 0.11, 0, 0) } });
  const A = worker(P, { earmuffs: true, hatColor: 0xffbc00 }); scene.add(A); pose(A, -0.55);
  const B = worker(P, { earmuffs: false, harness: true, respirator: true, hatColor: 0xffbc00 }); scene.add(B); pose(B, 0.55);
  [-0.55, 0.55].forEach(x => [-1, 1].forEach(s => { const p = patch(); p.position.set(x + s * 0.11 + s * 0.0505, 0.05, 0.08); p.rotation.y = s * Math.PI / 2; scene.add(p); }));

  // ---------------------------------------------------------------- labels, worded as in the 2D figure
  const Lb = (t, p, cls) => ctx.label(t, p, cls ? { cls } : {});
  const a = -0.55, b = 0.55;
  const BASIC = [
    Lb('Hard hat: falling objects, bumps', V(a + 0.05, 1.79, 0.05)),
    Lb('Safety glasses or goggles, face shield', V(a + 0.08, 1.645, 0.1)),
    Lb('Hearing protection: plugs or muffs', V(a + 0.12, 1.62, 0)),
    Lb('High visibility vest or shirt', V(a + 0.1, 1.3, 0.1)),
    Lb('Sun protection: SPF, long sleeves', V(a + 0.21, 1.02, 0.05)),
    Lb('Gloves matched to the task', A.userData.handPos('R').add(V(0.03, 0, 0.03))),
    Lb('CSA safety footwear, green patch', V(a + 0.17, 0.06, 0.08)),
  ];
  const TASK = [
    Lb('Fall harness for work at height', V(b + 0.1, 1.38, 0.1)),
    Lb('Respirator, fit tested', V(b + 0.07, 1.57, 0.12)),
  ];
  const state = Lb('', V(-0.2, 2.2, 0), 'hi');

  // ---------------------------------------------------------------- modes
  const VIEWS = { basic: [V(-0.1, 1.2, 3.8), V(-0.3, 0.92, 0)], task: [V(1.0, 1.25, 3.6), V(0.6, 0.92, 0)] };
  let mode = 'basic', want = VIEWS.basic, moveT = 0;
  const show = () => {
    BASIC.forEach(l => { l.visible = mode === 'basic'; }); TASK.forEach(l => { l.visible = mode === 'task'; });
    state.setText(mode === 'basic' ? 'The basic set, every day on site' : 'Add for the task: arc flash suit, respirator, fall harness, chemical apron');
    state.position.copy(mode === 'basic' ? V(-0.95, 1.95, 0) : V(0.05, 1.95, 0));
  };
  show();
  return {
    camera: { pos: VIEWS.basic[0].toArray(), target: VIEWS.basic[1].toArray(), fov: 34 },
    minDistance: 0.6,
    modes: [{ id: 'basic', label: 'Basic set' }, { id: 'task', label: 'Added for the task' }],
    setMode(id) { mode = id; want = VIEWS[id]; moveT = 1.2; show(); },
    settle() { camera.position.copy(want[0]); controls.target.copy(want[1]); },
    update(dt) { if (moveT > 0) { const k = 1 - Math.pow(0.002, dt); camera.position.lerp(want[0], k); controls.target.lerp(want[1], k); moveT -= dt * 0.8; } },
    info: {},
  };
}
