// Mechanical Aptitude, module 5: ramp, wedge and screw, from the page's own model (VIZ.API.m5.state()).
// Ramp: a timber incline with a crate pushed up it. Like the page drawing, the angle drawn stays between 10° and 35°
// so the parts read. Wedge: a steel wedge driven between two timber halves, which open by its thickness at the depth reached.
// Screw: a real helical thread (one or two starts) turning through a fixed nut, advancing one lead per turn.
import * as M from '../mech.js';

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const m = P.mats();
  const V = M.V;
  const state = ctx.opts && ctx.opts.state ? ctx.opts.state : () => ({ tab: 'ramp', L: 4, h: 1, W: 600, pos: 0.35, wl: 150, wt: 30, wF: 200, depth: 0.6, pitch: 2, starts: 1, turns: 2 });
  const glowNames = ctx.opts && ctx.opts.glow ? ctx.opts.glow : () => [];
  const glow = M.glowLink();
  const iron = new THREE.MeshPhysicalMaterial({ color: 0x4a5058, metalness: 0.55, roughness: 0.5, clearcoat: 0.2 });
  const floor = P.box(1.2, 0.02, 0.4, new THREE.MeshPhysicalMaterial({ color: 0xa7acb1, roughness: 0.85 }), 0.004); floor.position.y = -0.01; scene.add(floor);
  const groups = { ramp: new THREE.Group(), wedge: new THREE.Group(), screw: new THREE.Group() };
  Object.values(groups).forEach(g => scene.add(g));
  const labs = { ramp: [], wedge: [], screw: [] };
  const L = (tab, cls) => { const l = ctx.label('', V(0, 0, 0), cls ? { cls } : {}); labs[tab].push(l); return { l, t: M.liveText(l) }; };

  // ---------------------------------------------------------------- ramp
  const R = groups.ramp, RS = 0.0024;                    // page units to metres
  const slopeMat = M.wood(0xf2e2c8); glow.add('slope', [slopeMat]);
  let slope = null, slopeKey = '';
  const crate = new THREE.Group(); R.add(crate);
  const crateMat = M.wood(0xa8743f);
  const cbox = P.box(40 * RS, 34 * RS, 0.07, crateMat, 0.004); cbox.position.set(20 * RS, 17 * RS, 0); crate.add(cbox);
  [-1, 1].forEach(s => { const band = P.box(40 * RS + 0.002, 0.006, 0.072, iron, 0.001); band.position.set(20 * RS, 17 * RS + s * 0.018, 0); crate.add(band); });
  const wArrow = M.arrow(M.INK, 0.006); wArrow.rotation.z = Math.PI; R.add(wArrow); glow.add('weight', [wArrow.userData.mat, crateMat]);
  const pArrow = M.arrow(M.RED, 0.007); R.add(pArrow); glow.add('push', [pArrow.userData.mat]);
  const hDim = M.dimension(); hDim.rotation.z = Math.PI / 2; R.add(hDim); glow.add('height', [hDim.userData.mat]);
  const lDim = M.dimension(); R.add(lDim); glow.add('len', [lDim.userData.mat]);
  const rW = L('ramp'), rF = L('ramp', 'hi'), rL = L('ramp'), rH = L('ramp');
  const rampGeo = (Lm, h) => {
    const run = Math.sqrt(Math.max(Lm * Lm - h * h, 0)), ang = Math.max(10, Math.min(35, Math.atan2(h, run) * 180 / Math.PI)) * Math.PI / 180;
    const Lp = Math.min(330 / Math.cos(ang), 150 / Math.sin(ang)), x0 = 50, y0 = 200;
    return { x0, y0, ang, Lp, xr: x0 + Lp * Math.cos(ang), yt: y0 - Lp * Math.sin(ang), at: pos => { const s = 70 + pos * (Lp - 116); return { x: x0 + Math.cos(ang) * (s + 6), y: y0 - Math.sin(ang) * (s + 6) }; } };
  };
  const X = x => (x - 240) * RS, Y = y => (200 - y) * RS;
  const poseRamp = st => {
    const g = rampGeo(st.L, st.h), key = g.ang.toFixed(4);
    if (key !== slopeKey) {
      if (slope) { R.remove(slope); slope.geometry.dispose(); }
      const sh = new THREE.Shape(); sh.moveTo(X(g.x0), 0); sh.lineTo(X(g.xr), 0); sh.lineTo(X(g.xr), Y(g.yt)); sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2 }); geo.translate(0, 0, -0.08);
      slope = new THREE.Mesh(geo, slopeMat); slope.castShadow = slope.receiveShadow = true; R.add(slope); slopeKey = key;
    }
    const b = g.at(st.pos || 0), ca = Math.cos(g.ang), sa = Math.sin(g.ang);
    crate.position.set(X(b.x), Y(b.y), 0); crate.rotation.z = g.ang;
    const cx = X(b.x) + (20 * ca - 17 * sa) * RS, cy = Y(b.y) + (20 * sa + 17 * ca) * RS;
    const wl = 0.08 + 0.08 * Math.min(1, st.W / 2000);
    wArrow.userData.set(wl); wArrow.position.set(cx, cy, 0.1);
    rW.t('Load ' + st.W + ' N'); rW.l.position.set(cx + 0.03, cy - wl * 0.7, 0.1);
    const push = st.W * st.h / st.L, pl = (34 + 40 * Math.min(1, st.h / st.L * 2)) * RS;
    pArrow.rotation.z = g.ang - Math.PI / 2;
    const sx = X(b.x) + (-2 * ca - 17 * sa) * RS, sy = Y(b.y) + (-2 * sa + 17 * ca) * RS;   // back face of the crate, mid-height
    pArrow.userData.set(pl); pArrow.position.set(sx - pl * ca, sy - pl * sa, 0.1);
    rF.t('Push ' + (+push.toFixed(1)) + ' N'); rF.l.position.set(sx - pl * ca - 0.03, sy - pl * sa + 0.03, 0.1);
    hDim.userData.set(0, Y(g.yt), 0); hDim.position.set(X(g.xr) + 0.03, 0, 0.09);
    rH.t('Height ' + st.h + ' m'); rH.l.position.set(X(g.xr) + 0.05, Y(g.yt) * 0.3, 0.09);
    const off = 0.1, lx0 = X(g.x0) - off * sa, ly0 = off * ca;
    lDim.rotation.z = g.ang; lDim.position.set(lx0, ly0, 0.09); lDim.userData.set(0, g.Lp * RS, 0);
    rL.t('Length ' + st.L + ' m'); rL.l.position.set(lx0 + g.Lp * RS * 0.3 * ca - 0.02 * sa, ly0 + g.Lp * RS * 0.3 * sa + 0.02 * ca, 0.09);
  };

  // ---------------------------------------------------------------- wedge
  const W = groups.wedge, WS = 0.0012;                   // page units to metres for the timber, so 200 page units of wedge = 0.24 m
  const logMat = M.wood(0xf5dcb4); glow.add('split', [logMat]);
  const halfL = P.box(0.2, 0.22, 0.16, logMat, 0.01), halfR = halfL.clone(); W.add(halfL, halfR);
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xb9bec4, metalness: 0.95, roughness: 0.3, clearcoat: 0.3, emissive: 0x000000 }); glow.add('wedge', [steel]);
  let wedge = null, wedgeKey = '';
  const blow = M.arrow(M.RED, 0.008); blow.rotation.z = Math.PI; W.add(blow); glow.add('blow', [blow.userData.mat]);
  const sL = M.arrow(0x4a4e54, 0.006), sR = M.arrow(0x4a4e54, 0.006); sL.rotation.z = Math.PI / 2; sR.rotation.z = -Math.PI / 2; W.add(sL, sR); glow.add('split', [sL.userData.mat, sR.userData.mat]);
  const wlDim = M.dimension(); wlDim.rotation.z = Math.PI / 2; W.add(wlDim); glow.add('wlen', [wlDim.userData.mat]);
  const wtDim = M.dimension(); W.add(wtDim); glow.add('wthick', [wtDim.userData.mat]);
  const wB = L('wedge', 'hi'), wLb = L('wedge'), wTb = L('wedge'), wSp = L('wedge');
  const poseWedge = st => {
    const sc = 200 / st.wl, Lp = 200 * WS, Tp = Math.max(14, st.wt * sc) * WS, dp = st.depth || 0;
    const key = Lp.toFixed(4) + Tp.toFixed(4);
    if (key !== wedgeKey) {
      if (wedge) { W.remove(wedge); wedge.geometry.dispose(); }
      const sh = new THREE.Shape(); sh.moveTo(-Tp / 2, 0); sh.lineTo(Tp / 2, 0); sh.lineTo(0, -Lp); sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: true, bevelSize: 0.0015, bevelThickness: 0.0015, bevelSegments: 2 }); geo.translate(0, 0, -0.06);
      wedge = new THREE.Mesh(geo, steel); wedge.castShadow = true; W.add(wedge); wedgeKey = key;
    }
    const topOfLog = 0.22, tipY = topOfLog - Lp * dp, topY = tipY + Lp, gap = Tp * dp;
    halfL.position.set(-0.1 - gap / 2, 0.11, 0); halfR.position.set(0.1 + gap / 2, 0.11, 0);
    halfL.rotation.z = gap * 0.6; halfR.rotation.z = -gap * 0.6;       // the split opens from the top
    wedge.position.set(0, topY, 0);
    blow.userData.set(0.07); blow.position.set(0, topY + 0.14, 0.12);
    wB.t('Blow ' + st.wF + ' N'); wB.l.position.set(0.03, topY + 0.11, 0.12);
    const split = st.wF * st.wl / st.wt, al = 0.06 + 0.05 * Math.min(1, split / 30000);
    sL.userData.set(al); sR.userData.set(al);
    sL.position.set(-0.2 - gap / 2 - 0.01, 0.11, 0.1); sR.position.set(0.2 + gap / 2 + 0.01, 0.11, 0.1);
    wSp.t('Splits ' + (+split.toFixed(1)) + ' N each way'); wSp.l.position.set(0, -0.04, 0.1);
    wlDim.userData.set(topY - Lp, topY, 0); wlDim.position.set(Tp / 2 + 0.04, 0, 0.12);
    wLb.t('Length ' + st.wl + ' mm'); wLb.l.position.set(Tp / 2 + 0.06, topY - Lp / 2, 0.12);
    wtDim.userData.set(-Tp / 2, Tp / 2, topY + 0.03); wtDim.position.set(0, 0, 0.12);
    wTb.t('Thick ' + st.wt + ' mm'); wTb.l.position.set(-Tp / 2 - 0.09, topY + 0.035, 0.12);
  };

  // ---------------------------------------------------------------- screw
  const Sg = groups.screw, MM = 0.008;                   // 1 mm of thread = 8 mm in the scene, so the pitch reads
  const rodR = 0.034, rodLen = 0.5, nutX = 0.1;
  const rod = new THREE.Group(); Sg.add(rod);
  const rodMat = new THREE.MeshPhysicalMaterial({ color: 0xc8ccd2, metalness: 1, roughness: 0.26, clearcoat: 0.3, emissive: 0x000000 }); glow.add('rod', [rodMat]);
  const core = P.cyl(rodR * 0.7, rodLen, rodMat, 40); core.rotation.z = Math.PI / 2; core.position.x = rodLen / 2; rod.add(core);
  let thread = null, threadKey = '';
  // the threaded length as one surface: radius r(x, θ) = root + depth × a triangle wave of (starts × (x / lead − θ / 2π)).
  // A single-start thread has one ridge per lead, a double-start two, so the crests sit one pitch apart either way.
  const threadGeo = (pitchS, starts) => {
    const lead = pitchS * starts, depth = Math.min(rodR * 0.28, pitchS * 0.6), root = rodR - depth;
    const nx = Math.ceil((rodLen - 0.012) / pitchS * 10), nt = 72, pos = [], idx = [];
    for (let i = 0; i <= nx; i++) {
      const x = 0.006 + (rodLen - 0.012) * i / nx;
      for (let j = 0; j <= nt; j++) {
        const th = 2 * Math.PI * j / nt; let f = starts * (x / lead - th / (2 * Math.PI)); f -= Math.floor(f);
        const r = root + depth * (1 - Math.abs(2 * f - 1));
        pos.push(x, r * Math.cos(th), r * Math.sin(th));
        if (i && j) { const a = (i - 1) * (nt + 1) + j - 1, b = a + nt + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  const handleMat = new THREE.MeshPhysicalMaterial({ color: 0xb3171d, metalness: 0.2, roughness: 0.4, clearcoat: 0.7, emissive: 0x000000 }); glow.add('handle', [handleMat]);
  const handle = new THREE.Group(); rod.add(handle);
  const stem = P.cyl(0.008, 0.05, m.steel, 16); stem.rotation.z = Math.PI / 2; stem.position.x = -0.025; handle.add(stem);
  const bar = P.cyl(0.009, 0.16, handleMat, 20); bar.position.x = -0.05; handle.add(bar);
  [-1, 1].forEach(s => { const knob = new THREE.Mesh(new THREE.SphereGeometry(0.014, 20, 14), handleMat); knob.position.set(-0.05, s * 0.08, 0); handle.add(knob); });
  // fixed nut on a post
  const nut = P.hexNut(0.075, 0.07, m.brass); nut.rotation.z = Math.PI / 2; nut.position.set(nutX + 0.035, 0.18, 0); Sg.add(nut);
  const post = P.box(0.05, 0.13, 0.1, iron, 0.006); post.position.set(nutX + 0.035, 0.065, 0); Sg.add(post);
  const startLine = P.box(0.003, 0.14, 0.003, new THREE.MeshStandardMaterial({ color: 0x625d58 }), 0.0005); Sg.add(startLine);
  const advDim = M.dimension(M.RED); Sg.add(advDim); glow.add('advance', [advDim.userData.mat]);
  const pitchDim = M.dimension(); Sg.add(pitchDim); glow.add('pitch', [pitchDim.userData.mat]);
  const sP = L('screw'), sA = L('screw', 'hi');
  const X0 = -0.34;
  const poseScrew = st => {
    const lead = st.pitch * st.starts, key = st.pitch + '/' + st.starts;
    if (key !== threadKey) {
      if (thread) { rod.remove(thread); thread.geometry.dispose(); }
      thread = new THREE.Mesh(threadGeo(st.pitch * MM, st.starts), rodMat); thread.castShadow = true;
      rod.add(thread); threadKey = key;
    }
    const adv = st.turns * lead * MM;
    rod.position.set(X0 + adv, 0.18, 0); rod.rotation.x = -st.turns * 2 * Math.PI;
    startLine.position.set(X0 - 0.075, 0.18, 0); startLine.visible = adv > 0.001;
    advDim.userData.set(X0 - 0.075, X0 - 0.075 + adv, 0.06); advDim.position.set(0, 0, 0.09);
    sA.t('Moved ' + (+(st.turns * lead).toFixed(2)) + ' mm'); sA.l.visible = adv > 0.001; sA.l.position.set(X0 - 0.075 + adv / 2, 0.03, 0.09);
    const px = nutX + 0.09 + st.pitch * MM;
    pitchDim.userData.set(px, px + st.pitch * MM, 0.18 + rodR + 0.02); pitchDim.position.set(0, 0, 0.04);
    sP.t('Pitch ' + st.pitch + ' mm' + (st.starts === 2 ? ' · lead ' + lead + ' mm' : '')); sP.l.position.set(px + 0.02, 0.18 + rodR + 0.05, 0.04);
  };

  const VIEWS = { ramp: { pos: [-0.05, 0.322, 0.985], target: [-0.05, 0.15, 0] }, wedge: { pos: [0.0, 0.327, 1.143], target: [0, 0.2, 0] }, screw: { pos: [-0.02, 0.287, 0.992], target: [-0.02, 0.16, 0] } };
  let shown = '';
  const pose = () => {
    const st = state();
    if (st.tab !== shown) {
      Object.entries(groups).forEach(([k, g]) => { g.visible = k === st.tab; });
      Object.entries(labs).forEach(([k, ls]) => ls.forEach(x => { x.visible = k === st.tab; }));
      // each machine gets its own framing when the tab changes
      if (shown) { const v = VIEWS[st.tab]; ctx.camera.position.set(...v.pos); ctx.controls.target.set(...v.target); ctx.controls.update(); }
      shown = st.tab;
    }
    if (st.tab === 'ramp') poseRamp(st); else if (st.tab === 'wedge') poseWedge(st); else poseScrew(st);
  };
  pose();
  let tt = 0;
  return {
    camera: { ...VIEWS[state().tab], fov: 38 },
    minDistance: 0.25,
    update(dt) { tt += dt; pose(); glow.update(glowNames(), tt); },
    info: {},
  };
}
