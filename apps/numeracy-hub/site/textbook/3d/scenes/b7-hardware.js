// Rigging hardware, Level 1 B7 worked example 5. After the Millwright Level 1 Rigging Procedures module.
// Modes: blocks (4 parts of line, 2 sheave fixed block and 2 sheave travelling block, dead end on the
// fixed block becket, 5% loss per bronze bushed sheave: 2,500, 2,625, 2,756, 2,894 and 3,039 lb on the
// lead line, 10,000 lb load), clips (U-bolt clip eye on 1/2 in rope: 3 clips, saddles on the live end),
// eyebolt (1/2 in shouldered eyebolts from the module's table: 2,200 lb vertical, 550 lb at 45 degrees).
// Reeving: fixed sheaves at x = 0 and 0.32 m, travelling sheaves at x = -0.16 and 0.16 m, all r = 0.08 m,
// so the four supporting lines fall at x = -0.24, -0.08, 0.08 and 0.24 m, and the lead line at 0.40 m.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const at = (o, x, y, z, parent) => { o.position.set(x, y, z); parent.add(o); return o; };
  const rig = new THREE.Group(); scene.add(rig);
  const notes = [];
  const note = (t, p, cls) => { const l = ctx.label(t, p, { cls }); notes.push(l); return l; };
  const sheave = (x, y, r, parent) => { const s = P.cyl(r, 0.04, m.steel, 40); s.rotation.x = Math.PI / 2; at(s, x, y, 0, parent); const hub = P.cyl(0.02, 0.06, m.charcoal, 16); hub.rotation.x = Math.PI / 2; at(hub, x, y, 0, parent); };
  const arc = (pts, cx, cy, r, a0, a1, n = 16) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push(V(cx + r * Math.cos(a), cy + r * Math.sin(a))); } };

  const build = mode => {
    while (rig.children.length) rig.remove(rig.children[0]);
    notes.forEach(l => { l.visible = false; }); notes.length = 0;
    if (mode === 'blocks') {
      const FY = 3.0, TY = 1.35, R = 0.08;
      at(P.box(1.4, 0.16, 0.2, m.charcoal, 0.01), 0.1, FY + 0.45, 0, rig);
      at(P.box(0.06, 0.3, 0.06, m.yellowPaint, 0.01), 0.16, FY + 0.22, 0, rig);
      [-1, 1].forEach(s => at(P.box(0.62, 0.26, 0.012, m.redPaint, 0.01), 0.16, FY, s * 0.04, rig));
      [-1, 1].forEach(s => at(P.box(0.5, 0.26, 0.012, m.redPaint, 0.01), 0, TY, s * 0.04, rig));
      sheave(0, FY, R, rig); sheave(0.32, FY, R, rig); sheave(-0.16, TY, R, rig); sheave(0.16, TY, R, rig);
      at(P.box(0.05, 0.3, 0.05, m.yellowPaint, 0.01), 0, TY - 0.28, 0, rig);
      at(P.box(0.62, 0.7, 0.6, m.bluePaint, 0.03), 0, TY - 0.8, 0, rig);
      const pts = [V(-0.24, FY - 0.12)];
      arc(pts, -0.16, TY, R, Math.PI, 2 * Math.PI);
      arc(pts, 0, FY, R, Math.PI, 0);
      arc(pts, 0.16, TY, R, Math.PI, 2 * Math.PI);
      arc(pts, 0.32, FY, R, Math.PI, 0);
      pts.push(V(0.40, FY - 0.3), V(0.40, 0.9), V(1.4, 0.35));
      rig.add(P.tube(pts, 0.012, m.steel, { bend: 0.002 }));
      at(P.box(0.03, 0.04, 0.03, m.steel, 0.005), -0.24, FY - 0.12, 0, rig);
      const ys = [2.6, 2.35, 2.1, 1.85];
      [['2,500 lb (becket line)', -0.24], ['2,625 lb', -0.08], ['2,756 lb', 0.08], ['2,894 lb', 0.24]].forEach(([t, x], i) => note(t, V(x, ys[i], 0.05), 'lo'));
      note('lead line 3,039 lb', V(0.45, 1.25, 0.05), 'hi');
      note('load 10,000 lb on 4 parts', V(-0.3, TY - 0.8, 0.35), 'lo');
    } else if (mode === 'clips') {
      const g = new THREE.Group(); g.scale.setScalar(6.5); g.position.set(0, 0.6, 0); rig.add(g);
      const r = 0.006;
      const th = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 12, 40), m.galv); at(th, 0, 0.03, 0, g);
      const live = [], dead = [];
      arc(live, 0, 0.03, 0.03, -Math.PI / 2, -Math.PI * 1.5 + 0.35);
      live.reverse();
      live.push(V(0.012, 0.09), V(0.012, 0.6));
      const lp = [V(-0.012, 0.09)]; lp.unshift(...live.slice(0, 1));
      g.add(P.tube([V(0.012, 0.06), V(0.012, 0.46)], r, m.steel, { bend: 0.002 }));
      g.add(P.tube([V(-0.012, 0.06), V(-0.012, 0.36)], r, m.steel, { bend: 0.002 }));
      const eye = []; arc(eye, 0, 0.03, 0.03, Math.PI * 0.95, Math.PI * 2.05, 30);
      eye.unshift(V(-0.012, 0.06)); eye.push(V(0.012, 0.06));
      g.add(P.tube(eye, r, m.steel, { bend: 0.002 }));
      [0.14, 0.23, 0.32].forEach(y => {
        at(P.box(0.02, 0.022, 0.03, m.bluePaint, 0.003), 0.024, y, 0, g);
        const u = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.0035, 10, 24, Math.PI), m.redPaint); u.rotation.z = Math.PI / 2; at(u, 0.012, y, 0, g);
        [-1, 1].forEach(s => at(P.box(0.03, 0.006, 0.006, m.redPaint, 0.001), 0.024, y + s * 0.0175, 0, g));
      });
      note('saddles (blue) on the live end', V(0.3, 0.6 + 6.5 * 0.27, 0), 'lo');
      note('U-bolts (red) on the dead end', V(0.3, 0.6 + 6.5 * 0.18, 0), 'hi');
      note('1/2 in rope: 3 clips, 9 in turn back, 65 ft lb', V(0.3, 0.6 + 6.5 * 0.44, 0), 'lo');
      note('live end', V(0.15, 0.6 + 6.5 * 0.46, 0), 'lo');
    } else {
      const g = new THREE.Group(); g.scale.setScalar(4); g.position.set(0, 0.3, 0); rig.add(g);
      at(P.box(0.7, 0.05, 0.25, m.bluePaint, 0.004), 0, 0, 0, g);
      [-0.18, 0.18].forEach((x, i) => {
        at(P.cyl(0.012, 0.05, m.steel), x, 0.04, 0, g);
        at(P.cyl(0.022, 0.012, m.steel), x, 0.031, 0, g);
        const eye = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.009, 14, 36), m.steel); at(eye, x, 0.1, 0, g);
        const ang = i === 0 ? Math.PI / 2 : Math.PI / 4;
        const top = V(x + Math.cos(ang) * 0.4 * (i === 0 ? 0 : -1), 0.128 + Math.sin(ang) * 0.4);
        g.add(P.tube([V(x, 0.128), top], 0.007, m.steel, { bend: 0.002 }));
      });
      note('vertical pull: 2,200 lb', V(-0.18 * 4 + 0.05, 0.3 + 4 * 0.42, 0), 'lo');
      note('45 degree pull: 550 lb, a quarter', V(0.18 * 4 - 0.6, 0.3 + 4 * 0.36, 0), 'hi');
      note('1/2 in shouldered eyebolts (module table)', V(-0.7, 0.3 - 0.25, 0.6), 'lo');
    }
  };

  const TITLE = { blocks: 'Four parts of line, 5% loss per sheave', clips: 'U-bolt wire rope clips: never saddle a dead horse', eyebolt: 'Shouldered eyebolt: the rating falls as the pull leans over' };
  const lT = ctx.label('', V(-0.9, 3.85, 0));
  let mode = 'blocks';
  const pose = () => { build(mode); lT.setText(TITLE[mode]); };
  pose();

  return {
    camera: { pos: [1.7, 2.6, 5.4], target: [0.2, 2.05, 0], fov: 44 },
    modes: [{ id: 'blocks', label: 'Blocks' }, { id: 'clips', label: 'Clips' }, { id: 'eyebolt', label: 'Eyebolt' }],
    setMode(id) { mode = id; pose(); },
    update() {},
    settle() { pose(); },
    info: {},
  };
}
