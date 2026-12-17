// A dual element time delay fuse, cut away, Level 1 E3. Content from Herman, Industrial Motor Control, 7th ed., chapter 4.
// Left: the short circuit section, a thin link with narrow necks. Right: the overload section, a link held to a
// solder joint against a spring. Modes: normal running (both intact), sustained overload (the solder glows and melts,
// the spring pulls the link apart) and short circuit (the necks flash and burn open at once).
import * as E from '../eparts.js';

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const phys = o => new THREE.MeshPhysicalMaterial(o);
  const m = P.mats();

  const brd = E.board(1.2, 0.5, ['DUAL ELEMENT TIME DELAY FUSE', 'Cut away to show both sections']); brd.position.y = 0.32; scene.add(brd);
  const g = new THREE.Group(); g.position.set(0, 0.3, 0.07); scene.add(g);

  // cartridge: clear tube and brass end caps
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 48, 1, true), phys({ color: 0xf4efe2, roughness: 0.1, transmission: 0.7, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }));
  tube.rotation.z = Math.PI / 2; g.add(tube);
  for (const sx of [-1, 1]) { const cap = P.cyl(0.066, 0.07, m.brass, 48); cap.rotation.z = Math.PI / 2; cap.position.x = sx * 0.435; g.add(cap); }

  // short circuit section: three link pieces joined by thin necks
  const linkMat = phys({ color: 0xc9804f, metalness: 0.9, roughness: 0.3, emissive: 0xff5a00, emissiveIntensity: 0 });
  const fast = new THREE.Group(); g.add(fast);
  const pieces = [];
  for (const [x, w] of [[-0.35, 0.1], [-0.22, 0.1], [-0.09, 0.1]]) { const b = P.box(w, 0.035, 0.004, linkMat, 0.001); b.position.x = x; fast.add(b); pieces.push(b); }
  const necks = [];
  for (const x of [-0.285, -0.155]) { const n = P.box(0.03, 0.008, 0.004, linkMat, 0.001); n.position.x = x; fast.add(n); necks.push(n); }
  ctx.label('short circuit section', V(-0.22, 0.43, 0.1));

  // overload section: a bar from the fast link to the solder, then the moving link and the spring to the right cap
  const bar = P.box(0.14, 0.012, 0.012, m.copper, 0.002); bar.position.x = 0.0; g.add(bar);
  const solderMat = phys({ color: 0x8c9096, metalness: 0.7, roughness: 0.4, emissive: 0xff4a00, emissiveIntensity: 0 });
  const solder = new THREE.Mesh(new THREE.SphereGeometry(0.022, 24, 16), solderMat); solder.position.x = 0.085; g.add(solder);
  const mover = new THREE.Group(); g.add(mover);
  const rod = P.box(0.07, 0.012, 0.012, m.copper, 0.002); rod.position.x = 0.135; mover.add(rod);
  let spring = null;
  const makeSpring = (x0) => {
    if (spring) g.remove(spring);
    const x1 = 0.4, pts = [];
    for (let i = 0; i <= 240; i++) { const a = i / 240; pts.push(V(x0 + (x1 - x0) * a, 0.018 * Math.cos(a * Math.PI * 24), 0.018 * Math.sin(a * Math.PI * 24))); }
    spring = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.0028, 8), m.steel); g.add(spring);
  };
  ctx.label('solder joint', V(0.085, 0.37, 0.1), { cls: 'lo' });
  ctx.label('spring', V(0.3, 0.37, 0.1), { cls: 'lo' });
  ctx.label('overload section', V(0.22, 0.43, 0.1));
  const lM = ctx.label('', V(0, 0.12, 0.1));

  let mode = 'normal', k = 0;
  const pose = () => {
    const ov = mode === 'overload', sc = mode === 'short';
    // overload: solder glows then shrinks, the mover and spring end jump right
    solderMat.emissiveIntensity = ov ? Math.min(1, k * 1.5) * 1.6 : 0;
    const melt = ov ? Math.max(0, (k - 0.5) * 2) : 0;
    solder.scale.setScalar(1 - 0.6 * melt);
    solder.position.y = -0.015 * melt;
    mover.position.x = 0.07 * melt;
    makeSpring(0.17 + 0.07 * melt);
    // short: the necks glow and vanish
    linkMat.emissiveIntensity = sc ? (k < 0.4 ? k * 6 : 0.3) : 0;
    necks.forEach(n => { n.visible = !(sc && k > 0.4); });
    lM.setText(mode === 'normal' ? 'Normal running: both sections carry the motor current and the fuse holds'
      : ov ? 'Sustained overload: the solder heats, melts, and the spring pulls the link apart'
        : 'Short circuit: the thin necks flash and burn open almost at once');
  };
  pose();

  return {
    camera: { pos: [0.0, 0.38, 0.82], target: [0.0, 0.3, 0], fov: 42 },
    noFloor: true,
    modes: [{ id: 'normal', label: 'Normal running' }, { id: 'overload', label: 'Sustained overload' }, { id: 'short', label: 'Short circuit' }],
    setMode(id) { mode = id; k = 0; pose(); },
    update(dt) { if (mode === 'normal') return; k = Math.min(1, k + dt * (mode === 'short' ? 1.2 : 0.25)); pose(); },
    settle() { k = mode === 'normal' ? 0 : 1; pose(); },
    info: {},
  };
}
