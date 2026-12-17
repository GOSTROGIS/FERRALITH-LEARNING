// Mechanical Aptitude, module 3: block and tackle. Same rig as the page drawing (VIZ.API.m3.state()):
// n supporting rope segments, sheaves set out side by side so every segment can be seen and counted.
// The rope's lay moves at the true speed of each segment (k × rise up, (k − 1) × rise down, n × rise on the
// hauling part), the sheaves turn with it, and the lower block rises pulled ÷ n.
// Drawing units from the page (480 × 326, y down) map to metres in the scene: 1 unit = 2 mm.
import * as M from '../mech.js';

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const m = P.mats();
  const V = M.V, S = 0.002, PX = 0.1;
  const X = x => (x - 190) * S, Y = y => (326 - y) * S;
  const state = ctx.opts && ctx.opts.state ? ctx.opts.state : () => ({ n: 4, W: 800, eff: 1, pulled: 600, rise: 150 });
  const glowNames = ctx.opts && ctx.opts.glow ? ctx.opts.glow : () => [];
  const glow = M.glowLink();
  const hex = n => '#' + n.toString(16).padStart(6, '0');
  const R = 15 * S;

  // overhead beam and the gauges' stand
  const iron = new THREE.MeshPhysicalMaterial({ color: 0x3b3f45, metalness: 0.6, roughness: 0.4, clearcoat: 0.3 });
  const beam = new THREE.Group(); scene.add(beam);
  const flange1 = P.box(0.62, 0.012, 0.12, iron, 0.002); flange1.position.y = Y(10); beam.add(flange1);
  const flange2 = P.box(0.62, 0.012, 0.12, iron, 0.002); flange2.position.y = Y(10) - 0.07; beam.add(flange2);
  const web = P.box(0.62, 0.07, 0.01, iron, 0.002); web.position.y = Y(10) - 0.035; beam.add(web);
  const floor = P.box(0.9, 0.012, 0.34, new THREE.MeshPhysicalMaterial({ color: 0x9aa0a6, roughness: 0.8 }), 0.004); floor.position.set(0.1, 0.0, 0); scene.add(floor);
  [-0.28, 0.28].forEach(x => { const post = P.box(0.03, Y(10) - 0.07, 0.03, iron, 0.004); post.position.set(x, (Y(10) - 0.07) / 2, -0.07); scene.add(post); });

  // rope: a twisted-lay texture so its movement shows, one material per segment so each can run at its own speed
  const ropeTex = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d');
    g.fillStyle = hex(0xc9a46a); g.fillRect(0, 0, 64, 256);
    g.strokeStyle = hex(0x8a6a3a); g.lineWidth = 10;
    for (let y = -64; y < 320; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(64, y + 32); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const LAY = 30;                                       // lay repeats per metre of rope
  const ropeMat = (tint = 0xffffff) => { const t = ropeTex.clone(); t.needsUpdate = true; return new THREE.MeshPhysicalMaterial({ map: t, color: tint, roughness: 0.85, emissive: 0x000000 }); };
  const ropeR = 0.0045;

  // a grooved sheave: steel wheel with a V groove, three spokes and a red mark so its turning shows
  const sheave = () => {
    const g = new THREE.Group();
    const prof = [[0.006, -0.009], [R + 0.004, -0.009], [R + 0.004, -0.006], [R - 0.003, 0], [R + 0.004, 0.006], [R + 0.004, 0.009], [0.006, 0.009]];
    const wheel = P.lathe(prof, m.steel, 48); wheel.rotation.x = Math.PI / 2; g.add(wheel);
    const mark = P.box(0.006, 0.01, 0.02, m.redPaint, 0.001); mark.position.set(R - 0.01, 0, 0); g.add(mark);
    const hub = P.cyl(0.007, 0.03, m.chrome, 20); hub.rotation.x = Math.PI / 2; g.add(hub);
    return g;
  };

  const rig = new THREE.Group(); scene.add(rig);
  let built = -1, B = null;
  const build = n => {
    if (B) B.nums.forEach(l => l.removeFromParent());     // old segment numbers leave with the old rig
    rig.children.slice().forEach(o => { rig.remove(o); o.traverse(x => { if (x.geometry) x.geometry.dispose(); }); });
    const r = 15, d = 2 * r, cyT = 58, cyB0 = 214, top = n % 2 === 0;
    const count = n + 1, x0 = 190 - (count - 1) * d / 2, xs = [];
    for (let i = 0; i < count; i++) xs.push(x0 + i * d);
    const segs = [], sheaves = [];
    if (n === 1) { sheaves.push({ top: true, cx: (xs[0] + xs[1]) / 2, k: 1 }); segs.push({ k: 1, x: xs[0], up: true }); }
    else for (let k = 1; k <= n; k++) {
      const up = top ? k % 2 === 0 : k % 2 === 1;
      segs.push({ k, x: xs[k - 1], up });
      if (up) sheaves.push({ top: true, cx: (xs[k - 1] + xs[k]) / 2, k });
      else if (k < n) sheaves.push({ top: false, cx: (xs[k - 1] + xs[k]) / 2, k });
    }
    const tops = sheaves.filter(s => s.top), bots = sheaves.filter(s => !s.top);
    // top block: back strap, shackle to the beam
    const tl = Math.min(...tops.map(s => s.cx - r), top ? xs[0] - 8 : 1e9) - 6, tr = Math.max(...tops.map(s => s.cx + r)) + 6;
    const topBlock = new THREE.Group(); rig.add(topBlock);
    const strapT = P.box((tr - tl) * S, (2 * r + 12) * S, 0.008, iron, 0.004); strapT.position.set(X((tl + tr) / 2), Y(cyT), -0.016); topBlock.add(strapT);
    const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.004, 10, 28), m.steel); shackle.position.set(X((tl + tr) / 2), Y(cyT - r - 14), 0); topBlock.add(shackle);
    const hanger = P.cyl(0.005, (cyT - r - 6 - 26) * S, m.steel, 12); hanger.position.set(X((tl + tr) / 2), Y((26 + cyT - r - 6) / 2), 0); topBlock.add(hanger);
    const topS = tops.map(s => { const w = sheave(); w.position.set(X(s.cx), Y(cyT), 0); topBlock.add(w); return { s, w }; });
    if (top) { const eye = new THREE.Mesh(new THREE.TorusGeometry(0.008, 0.003, 8, 20), m.steel); eye.position.set(X(xs[0]), Y(cyT) - R, 0); topBlock.add(eye); }
    // moving block, its sheaves, hook and the load
    const lower = new THREE.Group(); rig.add(lower);
    const botS = [];
    let bl = xs[0] - 14, br = xs[0] + 14;
    if (n > 1) {
      bl = Math.min(...bots.map(s => s.cx - r), xs[0]) - 8; br = Math.max(...bots.map(s => s.cx + r), xs[n - 1]) + 8;
      const strapB = P.box((br - bl) * S, (2 * r + 12) * S, 0.008, iron, 0.004); strapB.position.set(X((bl + br) / 2), Y(cyB0), -0.016); lower.add(strapB);
      bots.forEach(s => { const w = sheave(); w.position.set(X(s.cx), Y(cyB0), 0); lower.add(w); botS.push({ s, w }); });
      if (!top) { const eye = new THREE.Mesh(new THREE.TorusGeometry(0.008, 0.003, 8, 20), m.steel); eye.position.set(X(xs[0]), Y(cyB0) + R, 0); lower.add(eye); }
    }
    const mid = n === 1 ? xs[0] : (bl + br) / 2, hookY = n === 1 ? cyB0 - 8 : cyB0 + r + 6;
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.01, 0.0035, 10, 24, Math.PI * 1.5), m.chrome); hook.position.set(X(mid), Y(hookY) - 0.012, 0); hook.rotation.z = Math.PI * 0.75; lower.add(hook);
    const stack = M.weightStack(20); stack.position.set(X(mid), Y(hookY) - 0.022, 0); lower.add(stack);
    // rope segments
    const segMeshes = segs.map(sg => {
      const mat = ropeMat(); const mesh = new THREE.Mesh(new THREE.CylinderGeometry(ropeR, ropeR, 1, 12), mat); mesh.castShadow = true; rig.add(mesh);
      glow.add('seg', [mat]); return { sg, mesh, mat };
    });
    // rope over each top sheave and under each bottom sheave
    topS.forEach(({ s }) => { const a = new THREE.Mesh(new THREE.TorusGeometry(R - 0.0015, ropeR, 10, 32, Math.PI), ropeMat()); a.position.set(X(s.cx), Y(cyT), 0); topBlock.add(a); });
    botS.forEach(({ s }) => { const a = new THREE.Mesh(new THREE.TorusGeometry(R - 0.0015, ropeR, 10, 32, Math.PI), ropeMat()); a.rotation.z = Math.PI; a.position.set(X(s.cx), Y(cyB0), 0); lower.add(a); });
    // hauling part and the hand pulling it
    const haulMat = ropeMat(0xffb0b0); glow.add('haul', [haulMat]);
    const haul = new THREE.Mesh(new THREE.CylinderGeometry(ropeR, ropeR, 1, 12), haulMat); rig.add(haul);
    const grip = P.box(0.03, 0.03, 0.03, m.redPaint, 0.008); rig.add(grip);
    const pull = M.arrow(M.RED, 0.007); pull.rotation.z = Math.PI; rig.add(pull); glow.add('haul', [pull.userData.mat]);
    glow.add('load', stack.userData.mats);
    // count labels for the supporting segments
    const nums = segs.map(sg => ctx.label(String(sg.k), V(0, 0, 0), { cls: 'hi' }));
    B = { n, r, cyT, cyB0, xs, segs, segMeshes, topS, botS, lower, haul, grip, pull, stack, nums, haulX: xs[count - 1], mid };
    built = n;
  };

  // gauges: rope pulled against load raised, as two clear tubes with a scale
  const gauge = new THREE.Group(); gauge.position.set(0.37, 0, 0); scene.add(gauge);
  const GH = 0.52, scale = GH / 1200;
  const tubeMat = L => new THREE.MeshPhysicalMaterial({ color: L, roughness: 0.2, clearcoat: 1, emissive: L, emissiveIntensity: 0.15 });
  const colP = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 24), tubeMat(M.RED)), colR = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 24), tubeMat(0xf0b400));
  colP.position.x = -0.03; colR.position.x = 0.03; gauge.add(colP, colR);
  glow.add('pulled', [colP.material]); glow.add('raised', [colR.material]);
  [-0.03, 0.03].forEach(x => { const glassT = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, GH, 24, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, roughness: 0.05, depthWrite: false })); glassT.position.set(x, GH / 2 + 0.006, 0); gauge.add(glassT); });
  for (let k = 0; k <= 12; k++) { const tk = P.box(k % 2 ? 0.012 : 0.022, 0.002, 0.002, m.charcoal, 0.0005); tk.position.set(0, 0.006 + k * 100 * scale, 0.02); gauge.add(tk); }
    const lP = ctx.label('', V(0, 0, 0), { cls: 'hi' }), lR = ctx.label('', V(0, 0, 0));
  const tP = M.liveText(lP), tR = M.liveText(lR);
  const lLoad = ctx.label('', V(0, 0, 0)), lPull = ctx.label('', V(0, 0, 0), { cls: 'hi' });
  const tLoad = M.liveText(lLoad), tPull = M.liveText(lPull);

  const setRope = (mesh, mat, x, y1, y2, flowU) => {
    const len = Math.max(0.002, Math.abs(y1 - y2));
    mesh.scale.y = len; mesh.position.set(x, (y1 + y2) / 2, 0);
    mat.map.repeat.set(1, len * LAY); mat.map.offset.y = -flowU * S * LAY;
  };
  let tt = 0;
  const pose = () => {
    const s = state();
    if (s.n !== built) build(s.n);
    const rise = s.rise * PX;                           // drawing units, as the page uses
    const cyB = B.cyB0 - rise;
    B.lower.position.y = rise * S;
    B.segMeshes.forEach(({ sg, mesh, mat }, i) => {
      const y2 = B.n === 1 ? cyB - 8 : cyB;
      const flow = sg.up ? sg.k * rise : -(sg.k - 1) * rise;
      setRope(mesh, mat, X(sg.x), Y(B.cyT), Y(y2), flow);
      B.nums[i].position.set(X(sg.x) + 0.012, (Y(B.cyT) + Y(y2)) / 2 + (sg.k % 2 ? 0.02 : -0.02), 0.01);
    });
    B.topS.forEach(({ s: sh, w }) => { w.rotation.z = -(sh.k * rise / 15); });
    B.botS.forEach(({ s: sh, w }) => { w.rotation.z = (sh.k * rise / 15); });
    setRope(B.haul, B.haul.material, X(B.haulX), Y(B.cyT), Y(300), -B.n * rise);
    B.grip.position.set(X(B.haulX), Y(300) - 0.012, 0);
    const pullN = s.W / (s.n * s.eff);
    B.pull.userData.set(0.04 + 0.1 * Math.min(1, pullN / 2000)); B.pull.position.set(X(B.haulX) + 0.03, Y(300) + 0.06, 0);
    B.stack.userData.set(s.W);
    tLoad('Load ' + s.W + ' N'); lLoad.position.set(X(B.mid) + 0.06, B.lower.position.y + Y(B.cyB0) - 0.09, 0);
    tPull('Pull ' + (+pullN.toFixed(1)) + ' N'); lPull.position.set(X(B.haulX) + 0.05, Y(300) + 0.03, 0);
    // gauges
    const hp = Math.max(0.001, s.pulled * scale), hr = Math.max(0.001, s.rise * scale);
    colP.scale.y = hp; colP.position.y = 0.006 + hp / 2; colR.scale.y = hr; colR.position.y = 0.006 + hr / 2;
    tP('Pulled ' + Math.round(s.pulled) + ' mm'); lP.position.set(0.25, 0.006 + hp + 0.02, 0.02);
    tR('Raised ' + (+s.rise.toFixed(1)) + ' mm'); lR.position.set(0.5, 0.006 + hr - 0.02, 0.02);
  };
  pose();
  return {
    camera: { pos: [0.06, 0.42, 1.42], target: [0.04, 0.29, 0], fov: 38 },
    minDistance: 0.25,
    update(dt) { tt += dt; pose(); glow.update(glowNames(), tt); },
    info: {},
  };
}
