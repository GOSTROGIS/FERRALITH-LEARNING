// Mechanical Aptitude, module 8: picture puzzles, from the page's own model (VIZ.API.m8.state()).
// Gear row: 2 to 6 gears with the page's tooth counts, meshed and phased as the page draws them. Gear A turns clockwise.
// The last gear carries a question mark until the page shows every direction. Two ropes: a beam hung from two ropes with a
// load slid along it. Each rope's share is an upward arrow sized to its force.
import * as M from '../mech.js';

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const m = P.mats();
  const V = M.V;
  const state = ctx.opts && ctx.opts.state ? ctx.opts.state : () => ({ tab: 'gears', k: 4, show: false, t: 0.3, a: 0.9, W: 600, L: 3 });
  const glowNames = ctx.opts && ctx.opts.glow ? ctx.opts.glow : () => [];
  const glow = M.glowLink();
  const TEETH = [18, 24, 14, 20, 16, 22];
  const iron = new THREE.MeshPhysicalMaterial({ color: 0x4a5058, metalness: 0.55, roughness: 0.55, clearcoat: 0.2 });
  const groups = { gears: new THREE.Group(), ropes: new THREE.Group() };
  Object.values(groups).forEach(g => scene.add(g));
  const labs = { gears: [], ropes: [] };

  // ---------------------------------------------------------------- gear row on a gearbox wall
  const G = groups.gears, S = 0.0016, CY = 0.3;
  const wall = P.box(0.86, 0.42, 0.03, iron, 0.01); wall.position.set(0, CY, -0.05); G.add(wall);
  const plinth = P.box(0.92, 0.09, 0.24, new THREE.MeshPhysicalMaterial({ color: 0x2a2c30, roughness: 0.7 }), 0.01); plinth.position.set(0, 0.045, 0.02); G.add(plinth);
  const rig = new THREE.Group(); G.add(rig);
  let builtK = 0, R = null;
  const buildRow = k => {
    if (R) { rig.clear(); R.labels.forEach(l => l.removeFromParent()); labs.gears = labs.gears.filter(l => !R.labels.includes(l)); }
    const Ns = TEETH.slice(0, k), letters = 'ABCDEF'.slice(0, k);
    const { mod, row, W } = M.gearRow(Ns);
    const gears = row.map((g, i) => {
      const { grp, body, mat } = M.spurGear(g, mod, S, i === 0);
      grp.position.set((g.cx - W / 2) * S, CY, 0); rig.add(grp);
      glow.add('g-' + letters[i], [mat]); glow.add('gear-' + letters[i], [mat]);
      const arr = M.turnArrow((g.R + mod + 10) * S, 2.0, i === 0 ? M.RED : 0x4a4e54, 0.0042);
      arr.position.z = 0.03; grp.add(arr); glow.add('dir-' + letters[i], [arr.userData.mat]);
      return { g, grp, body, arr, letter: letters[i] };
    });
    // labels alternate below and above the row so neighbours never overlap
    const labels = gears.map((Gr, i) => { const off = (Gr.g.R + mod) * S + 0.035; const l = ctx.label('', V(Gr.grp.position.x, CY + (i % 2 ? off + 0.01 : -off), 0.03), i === 0 || i === k - 1 ? { cls: 'hi' } : {}); labs.gears.push(l); return l; });
    R = { gears, labels, texts: labels.map(l => M.liveText(l)) };
    builtK = k;
  };
  // each gear's arrow sits over its top and points the way it turns
  const aim = (arr, cw) => { arr.scale.x = cw ? -1 : 1; arr.rotation.z = Math.PI / 2 + (cw ? 1 : -1) * 1.0; };
  const poseGears = st => {
    if (st.k !== builtK) buildRow(st.k);
    let turn = st.t;
    R.gears.forEach((Gr, i) => {
      if (i) turn = -turn * R.gears[i - 1].g.N / Gr.g.N;          // the page's gearAngles: each mesh turns the next gear back
      Gr.body.rotation.z = -(Gr.g.th0 + turn);
      const cw = i % 2 === 0;
      aim(Gr.arr, cw); Gr.arr.visible = i === 0 || st.show;
      const known = i === 0 || st.show, last = i === R.gears.length - 1;
      R.texts[i](Gr.letter + ' · ' + (known ? (cw ? 'clockwise' : 'counterclockwise') : last ? 'which way?' : Gr.g.N + ' teeth'));
    });
  };

  // ---------------------------------------------------------------- beam on two ropes
  const Rg = groups.ropes, BL = 0.72, BY = 0.26, TOPY = 0.6;
  const ceiling = P.box(0.9, 0.04, 0.16, iron, 0.006); ceiling.position.y = TOPY + 0.02; Rg.add(ceiling);
  const floor = P.box(0.9, 0.02, 0.3, M.wood(0xe8cfa8), 0.004); floor.position.y = -0.01; Rg.add(floor);
  const beamMat = new THREE.MeshPhysicalMaterial({ color: 0xf0b400, roughness: 0.4, clearcoat: 0.6, emissive: 0x000000 }); glow.add('beam', [beamMat]);
  const beam = P.box(BL, 0.03, 0.06, beamMat, 0.006); beam.position.y = BY; Rg.add(beam);
  const ropeMat = () => { const mt = new THREE.MeshPhysicalMaterial({ color: 0xc9a46a, roughness: 0.85, emissive: 0x000000 }); return mt; };
  const rA = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, TOPY - BY - 0.015, 12), ropeMat()), rB = rA.clone(); rB.material = ropeMat();
  rA.position.set(-BL / 2 + 0.015, (TOPY + BY + 0.015) / 2, 0); rB.position.set(BL / 2 - 0.015, (TOPY + BY + 0.015) / 2, 0); Rg.add(rA, rB);
  glow.add('ropeA', [rA.material]); glow.add('ropeB', [rB.material]);
  [rA, rB].forEach(r => { const eye = new THREE.Mesh(new THREE.TorusGeometry(0.01, 0.003, 8, 20), m.steel); eye.position.set(r.position.x, BY + 0.025, 0); Rg.add(eye); });
  const load = new THREE.Group(); Rg.add(load);
  const loadMat = new THREE.MeshPhysicalMaterial({ color: 0x3b3f45, metalness: 0.6, roughness: 0.45, clearcoat: 0.3, emissive: 0x000000 }); glow.add('load', [loadMat]);
  const hang = P.cyl(0.003, 0.05, m.steel, 10); hang.position.y = BY - 0.04; load.add(hang);
  const box = P.box(0.1, 0.08, 0.08, loadMat, 0.008); box.position.y = BY - 0.105; load.add(box);
  const fA = M.arrow(M.RED, 0.007), fB = M.arrow(M.RED, 0.007); Rg.add(fA, fB); glow.add('ropeA-f', [fA.userData.mat]); glow.add('ropeB-f', [fB.userData.mat]);
  const dA = M.dimension(), dL = M.dimension(); Rg.add(dA, dL); glow.add('dA', [dA.userData.mat]);
  const note = strong => { const l = ctx.label('', V(0, 0, 0), strong ? { cls: 'hi' } : {}); labs.ropes.push(l); return { l, t: M.liveText(l) }; };
  const nA = note(true), nB = note(true), nW = note(false), nDa = note(false), nL = note(false);
  const nRA = note(false), nRB = note(false);
  const poseRopes = st => {
    const sc = BL / st.L, ax = Math.max(0.05, Math.min(st.L - 0.05, st.a));
    const TB = st.W * st.a / st.L, TA = st.W - TB;
    const x = -BL / 2 + ax * sc;
    load.position.x = x;
    const k = 0.2 / Math.max(st.W, 1), lo = 0.065;
    fA.userData.set(Math.max(lo, TA * k)); fA.position.set(-BL / 2 + 0.06, BY + 0.03, 0.05);
    fB.userData.set(Math.max(lo, TB * k)); fB.position.set(BL / 2 - 0.06, BY + 0.03, 0.05);
    nA.t((+TA.toFixed(1)) + ' N'); nA.l.position.set(-BL / 2 + 0.1, BY + 0.05 + Math.max(lo, TA * k) * 0.7, 0.05);
    nB.t((+TB.toFixed(1)) + ' N'); nB.l.position.set(BL / 2 - 0.1, BY + 0.05 + Math.max(lo, TB * k) * 0.7, 0.05);
    nRA.t('Rope A'); nRA.l.position.set(-BL / 2 - 0.06, TOPY - 0.08, 0);
    nRB.t('Rope B'); nRB.l.position.set(BL / 2 + 0.06, TOPY - 0.08, 0);
    nW.t('Load ' + st.W + ' N'); nW.l.position.set(x + 0.1, BY - 0.1, 0.05);
    dA.userData.set(-BL / 2, x, 0); dA.position.set(0, 0.06, 0.08);
    nDa.t((+st.a.toFixed(1)) + ' m from rope A'); nDa.l.position.set((-BL / 2 + x) / 2, 0.035, 0.08);
    dL.userData.set(-BL / 2, BL / 2, 0); dL.position.set(0, 0.012, 0.12);
    nL.t('Beam ' + st.L + ' m'); nL.l.position.set(BL / 2 - 0.08, -0.012, 0.12);
  };

  const VIEWS = { gears: { pos: [0.06, 0.42, 1.25], target: [0, 0.27, 0] }, ropes: { pos: [0.08, 0.46, 1.2], target: [0, 0.3, 0] } };
  let shown = '';
  const pose = () => {
    const st = state();
    if (st.tab !== shown) {
      Object.entries(groups).forEach(([k, g]) => { g.visible = k === st.tab; });
      Object.entries(labs).forEach(([k, ls]) => ls.forEach(x => { x.visible = k === st.tab; }));
      if (shown) { const v = VIEWS[st.tab]; ctx.camera.position.set(...v.pos); ctx.controls.target.set(...v.target); ctx.controls.update(); }
      shown = st.tab;
    }
    if (st.tab === 'gears') poseGears(st); else poseRopes(st);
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
