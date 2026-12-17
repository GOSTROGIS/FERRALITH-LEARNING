// Ohmmeter tests on a single phase hermetic compressor, power off and locked out.
// Inside the shell: the internal overload in the common lead, then the run winding to R and the start
// winding to S. Readings follow worked example 2 in E3: C to R 2.4 ohms (run), C to S 5.0 ohms (start),
// R to S 7.4 ohms (both in series). Faults: an open start winding, or an internal overload that is open
// because the compressor is still hot.
import * as E from '../eparts.js';

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const phys = o => new THREE.MeshPhysicalMaterial(o);
  const m = P.mats();
  const h = 0.4, r = 0.15;

  // ---------------------------------------------------------------- shell (see-through) and base
  const shellMat = m.compPaint.clone(); shellMat.transparent = true; shellMat.opacity = 0.13; shellMat.color.setHex(0x30343a); shellMat.clearcoat = 0; shellMat.roughness = 0.7; shellMat.envMapIntensity = 0.15; shellMat.bumpMap = null; shellMat.depthWrite = false;
  const k = r;
  const prof = [[0, 0.02], [k * 0.7, 0.025], [k * 0.95, 0.05], [k, 0.09], [k, h * 0.52], [k * 1.03, h * 0.53], [k * 1.03, h * 0.55], [k, h * 0.56], [k, h * 0.78], [k * 0.93, h * 0.9], [k * 0.72, h * 0.97], [k * 0.38, h * 1.0], [0, h * 1.01]];
  const shell = P.lathe(prof, shellMat, 64); shell.castShadow = false; scene.add(shell);
  const plate = P.box(r * 2.5, 0.012, r * 2.3, m.charcoal, 0.004); plate.position.y = 0.03; scene.add(plate);

  // ---------------------------------------------------------------- motor inside: stator, run and start windings
  const stator = P.cyl(r * 0.82, 0.12, m.galv, 48); stator.position.y = h * 0.45; scene.add(stator);
  const rotorM = P.cyl(r * 0.45, 0.13, phys({ color: 0x8a8f96, metalness: 0.8, roughness: 0.4 }), 40); rotorM.position.y = h * 0.45; scene.add(rotorM);
  const runMat = phys({ color: 0x9a4a22, metalness: 0.85, roughness: 0.3, emissive: 0x000000 });
  const startMat = phys({ color: 0xd08a48, metalness: 0.85, roughness: 0.3, emissive: 0x000000 });
  const winding = (mat, tubeR, a0, y) => {
    const g = new THREE.Group();
    for (const a of [a0, a0 + Math.PI]) {
      const t = new THREE.Mesh(new THREE.TorusGeometry(0.045, tubeR, 12, 40), mat);
      t.position.set(Math.cos(a) * r * 0.62, y, Math.sin(a) * r * 0.62); t.rotation.y = -a; t.scale.set(1, 1.5, 1); g.add(t);
    }
    scene.add(g); return g;
  };
  winding(runMat, 0.013, 0, h * 0.45);
  winding(startMat, 0.007, Math.PI / 2, h * 0.45);

  // fusite terminal plate with three pins, terminal box with the cover off
  const ty = h * 0.66, tz = r + 0.005;
  const tb = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.006, 8, 4), m.charcoal); tb.rotation.z = Math.PI / 4; tb.position.set(0, ty, tz + 0.012); tb.scale.set(1.1, 1, 1); scene.add(tb);   // open terminal box rim
  const fus = P.cyl(0.032, 0.008, m.steel, 40); fus.rotation.x = Math.PI / 2; fus.position.set(0, ty, tz + 0.02); scene.add(fus);
  const pins = { C: V(0, ty + 0.014, tz + 0.034), S: V(-0.014, ty - 0.01, tz + 0.034), R: V(0.014, ty - 0.01, tz + 0.034) };
  Object.entries(pins).forEach(([n, p]) => {
    const pin = P.cyl(0.0035, 0.022, m.chrome, 12); pin.rotation.x = Math.PI / 2; pin.position.copy(p).add(V(0, 0, -0.006)); scene.add(pin);
    const glass = P.cyl(0.007, 0.006, phys({ color: 0x3a5a3a, roughness: 0.2, transparent: true, opacity: 0.85 }), 16); glass.rotation.x = Math.PI / 2; glass.position.copy(p).add(V(0, 0, -0.014)); scene.add(glass);
  });
  ctx.label('C', pins.C.clone().add(V(0, 0.03, 0.02)), { cls: 'hi' });
  ctx.label('S', pins.S.clone().add(V(-0.03, -0.01, 0.02)));
  ctx.label('R', pins.R.clone().add(V(0.03, -0.01, 0.02)));

  // internal leads: C to the overload, then to both windings. R and S leads from the windings.
  const olm = phys({ color: 0xd8d4c8, roughness: 0.4, clearcoat: 0.4 });
  const ol = P.cyl(0.018, 0.01, olm, 24); ol.position.set(0.0, h * 0.62, r * 0.55); ol.rotation.x = Math.PI / 2; scene.add(ol);
  const leadMat = (c) => new THREE.MeshStandardMaterial({ color: c, emissive: 0x000000, roughness: 0.5 });
  const lC = P.tube([V(0, ty + 0.014, tz + 0.012), V(0, ty + 0.014, r * 0.7), V(0, h * 0.62, r * 0.6)], 0.003, leadMat(0x333333), { bend: 0.01 }); scene.add(lC);
  const lRun = P.tube([V(0, h * 0.62, r * 0.5), V(0.05, h * 0.58, r * 0.4), V(r * 0.62, h * 0.52, 0)], 0.003, leadMat(0x333333), { bend: 0.02 }); scene.add(lRun);
  const lStart = P.tube([V(0, h * 0.62, r * 0.5), V(-0.02, h * 0.55, r * 0.55), V(0, h * 0.52, r * 0.62)], 0.003, leadMat(0x333333), { bend: 0.02 }); scene.add(lStart);
  const lR = P.tube([V(-r * 0.62, h * 0.52, 0), V(-0.04, h * 0.6, r * 0.4), V(0.014, ty - 0.01, r * 0.75), V(0.014, ty - 0.01, tz + 0.012)], 0.003, leadMat(0x333333), { bend: 0.02 }); scene.add(lR);
  const lS = P.tube([V(0, h * 0.52, -r * 0.62), V(-0.08, h * 0.55, 0.0), V(-0.014, ty - 0.01, r * 0.75), V(-0.014, ty - 0.01, tz + 0.012)], 0.003, leadMat(0x333333), { bend: 0.02 }); scene.add(lS);
  ctx.label('Internal overload', V(0.08, h * 0.62, r * 0.6));
  ctx.label('Run winding (heavy wire)', V(r * 0.95, h * 0.42, 0.02));
  ctx.label('Start winding (finer wire)', V(-r * 0.2, h * 0.3, r * 0.75));

  // ---------------------------------------------------------------- the meter
  const kit = E.meterKit(scene, V(0.3, 0.13, 0.16), { scale: 0.9 });
  kit.meter.rotation.y = -0.4;
  const reading = ctx.label('', V(0.12, 0.44, 0.2), { cls: 'hi' });

  let pair = 'RS', openStart = false, olOpen = false;
  const glowOn = (mat, on) => mat.emissive.setHex(on ? 0x6a3a00 : 0x000000);
  const solve = () => {
    const shellPt = V(r * 0.85, h * 0.3, r * 0.55);
    const pts = { CR: [pins.C, pins.R], CS: [pins.C, pins.S], RS: [pins.R, pins.S], CG: [pins.C, shellPt] };
    const [a, b] = pts[pair];
    kit.place(a.toArray(), b.toArray(), 1.75, pair === 'CG' ? 1.3 : 1.75);
    let ohms, text;
    if (pair === 'CR') ohms = olOpen ? null : 2.4;
    if (pair === 'CS') ohms = olOpen || openStart ? null : 5.0;
    if (pair === 'RS') ohms = openStart ? null : 7.4;
    if (pair === 'CG') ohms = null;
    text = ohms === null ? 'OL (open, infinite)' : ohms.toFixed(1) + ' Ω';
    const name = { CR: 'C to R (run winding)', CS: 'C to S (start winding)', RS: 'R to S (both windings in series)', CG: 'C to the shell (ground)' }[pair];
    reading.setText(name + ': ' + text);
    glowOn(runMat, (pair === 'CR' || pair === 'RS') && ohms !== null);
    glowOn(startMat, (pair === 'CS' || pair === 'RS') && ohms !== null);
    olm.color.setHex(olOpen ? 0xc21a1a : 0xd8d4c8);
    startMat.color.setHex(openStart ? 0x5a3a2a : 0xd08a48);
  };
  solve();

  return {
    camera: { pos: [0.48, 0.36, 0.68], target: [0.07, 0.17, 0.05], fov: 33 },
    modes: [{ id: 'CR', label: 'C to R' }, { id: 'CS', label: 'C to S' }, { id: 'RS', label: 'R to S' }, { id: 'CG', label: 'C to shell' }],
    setMode(id) { pair = id; solve(); },
    toggles: [{ id: 'start', label: 'Open start winding', on: false }, { id: 'ol', label: 'Hot: overload open', on: false }, { id: 'see', label: 'See inside', on: true }],
    setToggle(id, on) {
      if (id === 'start') openStart = on;
      if (id === 'ol') olOpen = on;
      if (id === 'see') { shellMat.opacity = on ? 0.13 : 1; shellMat.depthWrite = !on; }
      solve();
    },
    update() {},
    info: {},
  };
}
