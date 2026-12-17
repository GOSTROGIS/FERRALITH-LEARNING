// HVAC/R Lab: live A/C control panel. The same circuit as the 2D trainer, built from real parts on a board.
// The page's netlist solver decides what is live, and this scene only shows it. paint(s) recolours every wire
// by its potential and moves the parts. Test points are clickable: onPick hands the point to the page.
import * as E from '../eparts.js';

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const m = P.mats();
  const V = (x, y, z = 0.012) => new THREE.Vector3(x, y, z);
  const root = new THREE.Group(); root.position.y = 0.56; scene.add(root);
  const brd = E.board(1.42, 0.92, ['SPLIT A/C TRAINER']); root.add(brd);
  const put = (o, x, y, z = 0) => { o.position.set(x, y, z); root.add(o); return o; };
  const plate = (txt, x, y, w = 0.1) => { const n = P.nameplate([txt], Math.max(w, 0.02 + txt.length * 0.0098), 0.022); n.position.set(x, y, 0.004); root.add(n); return n; };

  // ---------------------------------------------------------------- parts
  const term = (x, y) => put(E.terminal(), x, y, 0.004);
  [[-0.6, 0.33], [-0.6, 0.25]].forEach(([x, y]) => term(x, y));
  plate('L1', -0.65, 0.36, 0.04); plate('L2', -0.65, 0.22, 0.04); plate('240 V SUPPLY', -0.6, 0.4, 0.12);

  // fuse in a holder on the transformer primary
  const fuse = new THREE.Group(); put(fuse, -0.5, 0.12, 0.02);
  const glassF = P.cyl(0.009, 0.075, new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, roughness: 0.05, depthWrite: false }), 24); fuse.add(glassF);
  [-0.04, 0.04].forEach(y => { const cap = P.cyl(0.0105, 0.016, m.brass, 24); cap.position.y = y; fuse.add(cap); });
  const elemA = P.cyl(0.0015, 0.034, m.wire, 8); elemA.position.y = 0.017; fuse.add(elemA);
  const elemB = P.cyl(0.0015, 0.034, m.wire, 8); elemB.position.y = -0.017; fuse.add(elemB);
  const scorch = new THREE.Mesh(new THREE.SphereGeometry(0.008, 12, 8), new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 1 })); fuse.add(scorch);
  plate('FUSE', -0.45, 0.12, 0.045);

  // transformer: laminated core with primary and secondary windings
  const xf = new THREE.Group(); put(xf, -0.5, -0.05, 0);
  const core = P.box(0.12, 0.1, 0.05, m.charcoal, 0.003); core.position.z = 0.03; xf.add(core);
  [-0.028, 0.028].forEach(x => { const w = P.cyl(0.024, 0.07, m.copper, 32); w.rotation.set(Math.PI / 2, 0, 0); w.position.set(x, 0, 0.055); xf.add(w); });
  const np = P.nameplate(['TRANSFORMER', '240 V / 24 V  40 VA'], 0.11, 0.035); np.position.set(0, -0.075, 0.004); xf.add(np);
  [[-0.03, 0.08], [0.03, 0.08], [-0.03, -0.08], [0.03, -0.08]].forEach(([x, y]) => term(-0.5 + x, -0.05 + y));

  // contactor, upright: line in on top, load out the bottom, coil terminals A1 and A2 on the top corners
  const cc = put(E.contactor('24 V coil'), -0.2, 0.3, 0);
  const burn = new THREE.Mesh(new THREE.CircleGeometry(0.012, 20), new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.85 })); burn.position.set(-0.22, 0.24, 0.0805); root.add(burn);

  // compressor on a shelf, condenser fan, run lights
  const comp = P.hermeticCompressor({ h: 0.2, r: 0.075 }); comp.position.set(0.2, 0.17, 0.1); root.add(comp);
  const shelf = P.box(0.22, 0.012, 0.18, m.steel, 0.003); shelf.position.set(0.2, 0.164, 0.09); root.add(shelf);
  const fan = put(E.motorFan(), 0.5, 0.28, 0);
  plate('COMPRESSOR', 0.2, 0.42, 0.11); plate('CONDENSER FAN', 0.5, 0.42, 0.13);
  const lampMat = c => new THREE.MeshStandardMaterial({ color: 0x222222, emissive: c, emissiveIntensity: 0 });
  const pilotComp = put(new THREE.Mesh(new THREE.SphereGeometry(0.009, 16, 12), lampMat(0x39ff6a)), 0.29, 0.42, 0.012);
  const pilotFan = put(new THREE.Mesh(new THREE.SphereGeometry(0.009, 16, 12), lampMat(0x39ff6a)), 0.6, 0.42, 0.012);

  // thermostat sub-base with its Y and G contacts
  const ts = P.box(0.14, 0.27, 0.012, m.whitePlastic, 0.02); ts.position.set(-0.33, -0.21, 0.006); root.add(ts);
  plate('THERMOSTAT', -0.33, -0.37, 0.11);
  const swY = put(E.contact(false), -0.33, -0.13, 0.012), swG = put(E.contact(false), -0.33, -0.29, 0.012);
  plate('Y  cool', -0.33, -0.095, 0.06); plate('G  fan', -0.33, -0.255, 0.06);

  // condensing unit safeties: high and low pressure switches with their bellows
  const unit = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.22), new THREE.MeshBasicMaterial({ color: 0x16338c, transparent: true, opacity: 0.06 })); unit.position.set(0.05, -0.14, 0.002); root.add(unit);
  plate('CONDENSING UNIT, 24 V SIDE', 0.05, -0.045, 0.2);
  const pswitch = (x, txt) => {
    const c = put(E.contact(true), x, -0.13, 0.012);
    const can = P.cyl(0.018, 0.03, m.brass, 24); can.rotation.x = Math.PI / 2; can.position.set(x, -0.185, 0.02); root.add(can);
    plate(txt, x, -0.225, 0.05); return c;
  };
  const hps = pswitch(0, 'HPS'), lps = pswitch(0.16, 'LPS');
  put(E.terminal(), -0.1, -0.13, 0.004); plate('Y  unit', -0.1, -0.095, 0.05);
  const brk = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.003, 8, 24), new THREE.MeshBasicMaterial({ color: 0xd2181f })); brk.position.set(-0.19, -0.13, 0.014); root.add(brk);

  // indoor fan relay and blower
  const ifr = new THREE.Group(); put(ifr, 0.4, -0.29, 0);
  const ifrBase = P.box(0.08, 0.05, 0.03, m.plastic, 0.005); ifrBase.position.z = 0.015; ifr.add(ifrBase);
  const ifrCoil = E.coil(0.014, 0.02); ifrCoil.position.z = 0.04; ifr.add(ifrCoil);
  [-0.028, 0.028].forEach(x => term(0.4 + x, -0.29));
  plate('INDOOR FAN RELAY', 0.4, -0.335, 0.12);
  const blower = put(E.motorFan(), 0.58, -0.24, 0); blower.scale.setScalar(0.7);
  plate('BLOWER', 0.58, -0.36, 0.07);

  // ---------------------------------------------------------------- wiring, one list per electrical node
  const COL = { L1: 0xd2181f, L2: 0x8e1015, R: 0xffbc00, C: 0xb88600, dead: 0xb8bdc2 };
  const wires = {};
  const run = (node, pts, z = 0.012) => {
    const mat = new THREE.MeshPhysicalMaterial({ color: COL.dead, roughness: 0.4, clearcoat: 0.6, emissive: 0x000000 });
    const w = P.tube(pts.map(([x, y, zz]) => V(x, y, zz ?? z)), 0.0042, mat, { bend: 0.012 });
    root.add(w); (wires[node] ||= []).push(mat);
  };
  run('L1', [[-0.6, 0.33], [-0.4, 0.33], [-0.4, 0.42], [-0.22, 0.42], [-0.22, 0.385, 0.08]]);
  run('L1', [[-0.5, 0.33], [-0.5, 0.165, 0.02]]);
  run('P1', [[-0.5, 0.075, 0.02], [-0.5, 0.05], [-0.53, 0.05], [-0.53, 0.03]]);
  run('L2', [[-0.6, 0.25], [-0.44, 0.25], [-0.44, 0.44], [-0.18, 0.44], [-0.18, 0.385, 0.08]], 0.02);
  run('L2', [[-0.44, 0.25], [-0.44, 0.05], [-0.47, 0.05], [-0.47, 0.03]], 0.02);
  run('T1', [[-0.22, 0.215, 0.08], [-0.22, 0.16], [0.15, 0.16], [0.15, 0.2, 0.1]]);
  run('T1', [[0.15, 0.16], [0.47, 0.16], [0.47, 0.2]]);
  run('T2', [[-0.18, 0.215, 0.08], [-0.18, 0.19], [0.25, 0.19], [0.25, 0.22, 0.1]], 0.02);
  run('T2', [[0.25, 0.19], [0.53, 0.19], [0.53, 0.2]], 0.02);
  run('R', [[-0.53, -0.13], [-0.53, -0.2], [-0.42, -0.2], [-0.42, -0.13], [-0.358, -0.13, 0.026]]);
  run('R', [[-0.42, -0.2], [-0.42, -0.29], [-0.358, -0.29, 0.026]]);
  run('C', [[-0.47, -0.13], [-0.47, -0.4], [0.64, -0.4], [0.64, 0.06], [-0.05, 0.06], [-0.05, 0.43], [-0.135, 0.43], [-0.135, 0.385, 0.08]]);
  run('C', [[0.5, -0.4], [0.5, -0.29], [0.428, -0.29]]);
  run('Yt', [[-0.302, -0.13, 0.026], [-0.19, -0.13]]);
  run('Yu', [[-0.19, -0.13], [-0.028, -0.13, 0.026]]);
  run('A', [[0.028, -0.13, 0.026], [0.132, -0.13, 0.026]]);
  run('B', [[0.188, -0.13, 0.026], [0.26, -0.13], [0.26, 0.02], [-0.3, 0.02], [-0.3, 0.43, 0.03], [-0.265, 0.43], [-0.265, 0.385, 0.08]]);
  run('Gt', [[-0.302, -0.29, 0.026], [0.372, -0.29]]);

  // ---------------------------------------------------------------- test points
  const TP = { L1: [-0.6, 0.33], L2: [-0.6, 0.25], T1: [-0.22, 0.215], T2: [-0.18, 0.215], R: [-0.53, -0.13], C: [-0.47, -0.13], Yt: [-0.25, -0.13], Yu: [-0.1, -0.13], A: [0.08, -0.13], B: [0.23, -0.13], Gt: [-0.25, -0.29] };
  const tpMesh = {};
  Object.entries(TP).forEach(([k, [x, y]]) => {
    const z = ['T1', 'T2'].includes(k) ? 0.09 : 0.03;
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.012, 20, 14), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x333333, roughness: 0.3 }));
    s.position.set(x, y, z); root.add(s); ctx.pickable(s, k); tpMesh[k] = s;
    ctx.label(k, new THREE.Vector3(x, y + 0.56 + 0.026, z));
  });

  let onProbe = null, spin = false, ifrOn = false;
  const paint = ({ st, fault, call, reveal, lead }) => {
    Object.entries(wires).forEach(([n, mats]) => {
      const p = st.v[n] || null, c = p ? COL[p] : COL.dead;
      mats.forEach(mt => { mt.color.setHex(c); mt.emissive.setHex(p ? c : 0x000000); mt.emissiveIntensity = p ? 0.35 : 0; });
    });
    cc.userData.set(st.contactor);
    swY.userData.set(call === 'cool'); swG.userData.set(call !== 'off');
    hps.userData.set(fault !== 'hps'); lps.userData.set(fault !== 'lps');
    elemB.visible = fault !== 'pfuse';
    scorch.visible = fault === 'pfuse' && reveal;
    brk.visible = fault === 'ywire' && reveal;
    burn.visible = fault === 'pole' && reveal;
    ifrCoil.userData.set(st.ifr); ifrOn = st.ifr; spin = st.fan;
    pilotComp.material.emissiveIntensity = st.comp ? 2 : 0; pilotFan.material.emissiveIntensity = st.fan ? 2 : 0;
    Object.entries(tpMesh).forEach(([k, s]) => s.material.color.setHex(lead[0] === k ? 0xd2181f : lead[1] === k ? 0x1a1512 : 0xffffff));
  };
  paint({ st: { v: { L1: 'L1', L2: 'L2', P1: 'L1', R: 'R', C: 'C', Yt: 'R', Yu: 'R', A: 'R', B: 'R', Gt: 'R', T1: 'L1', T2: 'L2' }, contactor: true, comp: true, fan: true, ifr: true }, fault: 'none', call: 'cool', reveal: false, lead: [] });
  let tt = 0;
  return {
    camera: { pos: [0.1, 0.64, 1.66], target: [0, 0.55, 0], fov: 34 },
    noFloor: true,
    paint,
    bind(fn) { onProbe = fn; },
    onPick(id) { if (onProbe) onProbe(id); },
    update(dt) {
      tt += dt;
      if (spin) fan.userData.fan.rotation.z -= dt * 18;
      if (ifrOn) blower.userData.fan.rotation.z -= dt * 14;
      comp.position.x = 0.2 + (spin ? Math.sin(tt * 90) * 0.0006 : 0);
    },
    info: {},
  };
}
