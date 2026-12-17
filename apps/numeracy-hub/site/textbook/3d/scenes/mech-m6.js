// Mechanical Aptitude, module 6: torque on a wrench, and a crank winch, from the page's own model (VIZ.API.m6.state()).
// Wrench: a combination wrench on a flange bolt, at the length the page shows, with the pull at right angles to the handle
// sized to the force needed for the torque. Winch: an A-frame with a crank and drum turning together, rope winding on and
// the load rising as the page's drawing rises.
import * as M from '../mech.js';

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const m = P.mats();
  const V = M.V, MM = 0.001;
  const state = ctx.opts && ctx.opts.state ? ctx.opts.state : () => ({ tab: 'wrench', len: 250, shownLen: 250, T: 90, R: 300, r: 60, F: 100, rot: 120 });
  const glowNames = ctx.opts && ctx.opts.glow ? ctx.opts.glow : () => [];
  const glow = M.glowLink();
  const iron = new THREE.MeshPhysicalMaterial({ color: 0x4a5058, metalness: 0.55, roughness: 0.5, clearcoat: 0.2 });
  const bench = P.box(1.1, 0.04, 0.5, M.wood(0xe8cfa8), 0.008); bench.position.y = -0.02; scene.add(bench);
  const groups = { wrench: new THREE.Group(), winch: new THREE.Group() };
  Object.values(groups).forEach(g => scene.add(g));
  const labs = { wrench: [], winch: [] };
  const L = (tab, cls) => { const l = ctx.label('', V(0, 0, 0), cls ? { cls } : {}); labs[tab].push(l); return { l, t: M.liveText(l) }; };

  // ---------------------------------------------------------------- wrench, lying on the bench, bolt axis vertical
  const Wg = groups.wrench, BX = -0.27;
  const flange = P.cyl(0.07, 0.025, iron, 48); flange.position.set(BX, 0.0125, 0); Wg.add(flange);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6, b = P.hexNut(0.009, 0.008, m.steel); b.position.set(BX + Math.cos(a) * 0.052, 0.029, Math.sin(a) * 0.052); Wg.add(b); }
  const bolt = P.hexNut(0.022, 0.022, m.steel); bolt.position.set(BX, 0.036, 0); Wg.add(bolt);
  const wrench = new THREE.Group(); wrench.position.set(BX, 0.04, 0); Wg.add(wrench);
  const chrome = new THREE.MeshPhysicalMaterial({ color: 0xdfe3e7, metalness: 1, roughness: 0.16, clearcoat: 0.4, emissive: 0x000000 }); glow.add('arm', [chrome]);
  const grip = new THREE.MeshPhysicalMaterial({ color: 0xb3171d, roughness: 0.55, clearcoat: 0.3, emissive: 0x000000 }); glow.add('arm', [grip]);
  // box end: a ring with a twelve-point opening around the bolt
  const ring = (() => {
    const s = new THREE.Shape(); s.absarc(0, 0, 0.036, 0, Math.PI * 2, false);
    const h = new THREE.Path(); for (let k = 0; k <= 12; k++) { const a = k * Math.PI / 6, rr = k % 2 ? 0.0235 : 0.0262; const x = rr * Math.cos(a), y = rr * Math.sin(a); if (k) h.lineTo(x, y); else h.moveTo(x, y); } s.holes.push(h);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 3, curveSegments: 40 });
    g.rotateX(-Math.PI / 2); g.translate(0, -0.006, 0); return new THREE.Mesh(g, chrome);
  })();
  ring.castShadow = true; wrench.add(ring);
  let handle = null, cap = null, gripMesh = null, hKey = '';
  const buildHandle = Lm => {
    [handle, cap, gripMesh].forEach(o => { if (o) { wrench.remove(o); o.geometry.dispose(); } });
    const s = new THREE.Shape(); s.moveTo(0.03, -0.011); s.lineTo(Lm, -0.009); s.absarc(Lm, 0, 0.009, -Math.PI / 2, Math.PI / 2, false); s.lineTo(0.03, 0.011); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 3, curveSegments: 20 });
    g.rotateX(-Math.PI / 2); g.translate(0, -0.004, 0);
    handle = new THREE.Mesh(g, chrome); handle.castShadow = true; wrench.add(handle);
    const gl = Math.min(0.12, Lm * 0.35);
    gripMesh = P.box(gl, 0.016, 0.026, grip, 0.007); gripMesh.position.set(Lm - gl / 2 - 0.004, 0, 0); wrench.add(gripMesh);
    cap = new THREE.Mesh(new THREE.SphereGeometry(0.001, 4, 4), chrome); wrench.add(cap);
  };
  const force = M.arrow(M.RED, 0.006); Wg.add(force); glow.add('force', [force.userData.mat]);
  const torqueG = new THREE.Group(); torqueG.position.set(BX, 0.07, 0); torqueG.rotation.y = 0.5; Wg.add(torqueG);
  const torque = M.turnArrow(0.075, 1.9, 0x4a4e54, 0.0045); torque.rotation.x = -Math.PI / 2; torque.userData.dir(-1); torqueG.add(torque); glow.add('torque', [torque.userData.mat]);   // clockwise seen from above: tightening
  const dist = M.dimension(); dist.rotation.x = -Math.PI / 2; Wg.add(dist); glow.add('dist', [dist.userData.mat]);
  const wF = L('wrench', 'hi'), wT = L('wrench'), wD = L('wrench');
  const MAXF = 200 / 0.15;
  const poseWrench = st => {
    const Lm = st.shownLen * MM, key = Lm.toFixed(4);
    if (key !== hKey) { buildHandle(Lm); hKey = key; }
    const f = st.T / (st.shownLen / 1000), fl = 0.07 + 0.13 * Math.min(1, f / MAXF);
    // pull toward the viewer at the handle end, at right angles to the handle, turning the bolt counterclockwise seen from above
    force.userData.set(fl); force.position.set(BX + Lm - 0.004, 0.05, -0.018 - fl);
    force.rotation.set(Math.PI / 2, 0, 0);
    wF.t('Pull ' + (+f.toFixed(1)) + ' N'); wF.l.position.set(BX + Lm + 0.04, 0.05, -0.02 - fl * 0.6);
    wT.t('Torque ' + st.T + ' N·m'); wT.l.position.set(BX + 0.09, 0.08, 0.1);
    dist.userData.set(BX, BX + Lm - 0.004, 0); dist.position.set(0, 0.03, -0.07);
    wD.t('Length ' + Math.round(st.shownLen) + ' mm'); wD.l.position.set(BX + Lm * 0.4, 0.05, -0.12);
  };

  // ---------------------------------------------------------------- winch
  const Hg = groups.winch, CY = 0.42, CX = -0.12;
  const frameMat = new THREE.MeshPhysicalMaterial({ color: 0x23262b, metalness: 0.4, roughness: 0.45, clearcoat: 0.5 });
  [-1, 1].forEach(sz => {
    [-1, 1].forEach(sx => { const leg = P.box(0.03, 0.46, 0.03, frameMat, 0.005); leg.position.set(CX + sx * 0.1, CY / 2 - 0.01, sz * 0.09); leg.rotation.z = sx * 0.22; Hg.add(leg); });
    const brg = P.cyl(0.03, 0.03, m.steel, 32); brg.rotation.x = Math.PI / 2; brg.position.set(CX, CY, sz * 0.09); Hg.add(brg);
  });
  const foot = P.box(0.34, 0.02, 0.24, frameMat, 0.005); foot.position.set(CX, 0.01, 0); Hg.add(foot);
  const axle = P.cyl(0.012, 0.32, m.chrome, 24); axle.rotation.x = Math.PI / 2; axle.position.set(CX, CY, 0.04); Hg.add(axle);
  const spin = new THREE.Group(); spin.position.set(CX, CY, 0); Hg.add(spin);
  const drumMat = new THREE.MeshPhysicalMaterial({ color: 0xf0b400, metalness: 0.3, roughness: 0.4, clearcoat: 0.6, emissive: 0x000000 }); glow.add('drum', [drumMat]);
  let drum = null, rWound = null, dKey = '';
  const crank = new THREE.Group(); crank.position.z = 0.17; spin.add(crank);
  const crankMat = new THREE.MeshPhysicalMaterial({ color: 0xb9bec4, metalness: 1, roughness: 0.3, emissive: 0x000000 }); glow.add('crank', [crankMat]);
  const arm = P.box(1, 0.02, 0.014, crankMat, 0.004); crank.add(arm);
  const knobMat = new THREE.MeshPhysicalMaterial({ color: 0xb3171d, roughness: 0.45, clearcoat: 0.6, emissive: 0x000000 }); glow.add('crank', [knobMat]);
  const knob = P.cyl(0.013, 0.06, knobMat, 20); knob.rotation.x = Math.PI / 2; knob.position.z = 0.035; crank.add(knob);
  const ropeMat = new THREE.MeshPhysicalMaterial({ color: 0xc9a46a, roughness: 0.85, emissive: 0x000000 }); glow.add('rope', [ropeMat]);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1, 10), ropeMat); Hg.add(rope);
  const loadG = new THREE.Group(); Hg.add(loadG);
  const loadMat = new THREE.MeshPhysicalMaterial({ color: 0x3b3f45, metalness: 0.6, roughness: 0.45, clearcoat: 0.3, emissive: 0x000000 }); glow.add('load', [loadMat]);
  const block = P.box(0.12, 0.1, 0.1, loadMat, 0.01); block.position.y = 0.05; loadG.add(block);
  const eye = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0035, 10, 24), m.steel); eye.position.y = 0.112; loadG.add(eye);
  let push = null, pKey = '';
  const hR = L('winch'), hr = L('winch'), hF = L('winch', 'hi'), hW = L('winch');
  const poseWinch = st => {
    const Rm = st.R * 0.0008, rm = st.r * 0.0008;
    const key = rm.toFixed(4);
    if (key !== dKey) {
      [drum, rWound].forEach(o => { if (o) { spin.remove(o); o.geometry.dispose(); } });
      const prof = [[0.014, -0.075], [rm + 0.014, -0.075], [rm + 0.014, -0.066], [rm, -0.062], [rm, 0.062], [rm + 0.014, 0.066], [rm + 0.014, 0.075], [0.014, 0.075]];
      drum = P.lathe(prof, drumMat, 64); drum.rotation.x = Math.PI / 2; spin.add(drum);
      rWound = new THREE.Mesh(new THREE.CylinderGeometry(rm + 0.004, rm + 0.004, 0.06, 48, 1, true), ropeMat); rWound.rotation.x = Math.PI / 2; spin.add(rWound);
      dKey = key;
    }
    const a = st.rot * Math.PI / 180;
    spin.rotation.z = -a;                                          // clockwise seen from the crank side, as the page draws it
    arm.scale.x = Rm; arm.position.x = Rm / 2; knob.position.x = Rm;
    const risePage = Math.max(0, Math.min(150, ((st.rot + 30) * Math.PI / 180 * st.r) * 0.12));
    const rise = risePage / 150 * 0.24;
    const ropeX = CX - rm - 0.004;                            // rope leaves the drum on the side that winds in as it turns clockwise
    loadG.position.set(ropeX, 0.02 + rise, 0.02);
    const top = CY, bot = 0.02 + rise + 0.112;
    rope.scale.y = Math.max(0.002, top - bot); rope.position.set(ropeX, (top + bot) / 2, 0.02);
    // the push on the crank handle, along its path
    if (pKey !== Rm.toFixed(4)) { if (push) Hg.remove(push); push = M.turnArrow(Rm, 1.1, M.RED, 0.005); Hg.add(push); glow.add('crank', [push.userData.mat]); pKey = Rm.toFixed(4); }
    push.position.set(CX, CY, 0.215); push.scale.x = 1; push.rotation.set(Math.PI, 0, a + 0.15);   // ahead of the handle, the way it turns
    hR.t('Crank ' + st.R + ' mm'); hR.l.position.set(CX + Math.cos(-a) * Rm * 0.5, CY + Math.sin(-a) * Rm * 0.5 + 0.03, 0.2);
    hr.t('Drum radius ' + st.r + ' mm'); hr.l.position.set(CX + rm + 0.09, CY - 0.03, 0.1);
    hF.t('Push ' + st.F + ' N'); hF.l.position.set(CX + Math.cos(-a) * Rm + 0.03, CY + Math.sin(-a) * Rm + 0.03, 0.22);
    hW.t('Load ' + (+(st.F * st.R / st.r).toFixed(0)) + ' N'); hW.l.position.set(ropeX - 0.2, 0.07 + rise, 0.08);
  };

  const VIEWS = { wrench: { pos: [-0.06, 0.6, 0.56], target: [-0.06, 0.02, 0] }, winch: { pos: [0.3, 0.5, 1.15], target: [-0.06, 0.25, 0] } };
  let shown = '';
  const pose = () => {
    const st = state();
    if (st.tab !== shown) {
      Object.entries(groups).forEach(([k, g]) => { g.visible = k === st.tab; });
      Object.entries(labs).forEach(([k, ls]) => ls.forEach(x => { x.visible = k === st.tab; }));
      if (shown) { const v = VIEWS[st.tab]; ctx.camera.position.set(...v.pos); ctx.controls.target.set(...v.target); ctx.controls.update(); }
      shown = st.tab;
    }
    if (st.tab === 'wrench') poseWrench(st); else poseWinch(st);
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
