// Millivolt circuits from Level 2 E1: two standing pilot burners on one base.
// Left: a thermocouple, two dissimilar metals joined at a hot junction in the pilot flame, makes a few tens of
// millivolts DC and powers the small electromagnet in the gas valve that holds the pilot safety valve open.
// Right: a thermopile (many junctions in series) makes several hundred millivolts, enough to run a millivolt gas valve
// through a millivolt thermostat, with no outside power. Modes: pilots lit, pilot out (no voltage, the magnet releases
// and the valve closes), and a call for heat on the thermopile system that opens the main burner.
// Output figures follow the chapter wording only. Exact values come from the manufacturer's literature.
import * as E from '../eparts.js';

export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const phys = o => new THREE.MeshPhysicalMaterial(o);
  const m = P.mats();

  const base = P.box(1.5, 0.03, 0.6, m.galv, 0.006); base.position.set(0, -0.015, 0); scene.add(base);
  const wall = P.box(1.5, 0.7, 0.02, new THREE.MeshStandardMaterial({ color: 0xd9d4cc, roughness: 0.95 }), 0.004); wall.position.set(0, 0.35, -0.3); scene.add(wall);

  const glow = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false });
  const shell = (len, r, mat) => { const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push(new THREE.Vector2(Math.max(0.0003, r * (u < 0.3 ? Math.pow(u / 0.3, 0.4) : Math.pow(1 - (u - 0.3) / 0.7, 0.9))), u * len)); } return new THREE.Mesh(new THREE.LatheGeometry(pts, 28), mat); };
  const flameAt = (x, y, z, len = 0.07, r = 0.012, tilt = 0.55) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.z = -tilt; scene.add(g);
    g.add(shell(len * 0.45, r * 0.5, glow(0x1f45d8, 0.9)), shell(len, r, glow(0x4f86ff, 0.55)), shell(len * 1.12, r * 0.55, glow(0xffa62b, 0.35)));
    return g;
  };
  const pilot = (x) => {
    const g = new THREE.Group(); g.position.set(x, 0, 0.05); scene.add(g);
    const bracket = P.box(0.07, 0.012, 0.05, m.steel, 0.002); bracket.position.set(0, 0.1, 0); g.add(bracket);
    const post = P.box(0.012, 0.1, 0.012, m.steel, 0.002); post.position.set(-0.02, 0.05, 0); g.add(post);
    const hood = P.cyl(0.009, 0.035, m.steel, 20); hood.position.set(0, 0.125, 0); g.add(hood);
    const tube = P.tube([V(x, 0.11, 0.05), V(x, 0.03, 0.05), V(x + 0.06, 0.03, 0.12), V(x + 0.24, 0.03, 0.12)], 0.003, m.alu, { bend: 0.02 }); scene.add(tube);
    return g;
  };
  const gasValve = (x, title) => {
    const g = new THREE.Group(); g.position.set(x, 0.07, 0.1); scene.add(g);
    const body = P.box(0.16, 0.12, 0.1, phys({ color: 0x3c4046, roughness: 0.4, metalness: 0.4, clearcoat: 0.3 }), 0.01); g.add(body);
    const knob = P.cyl(0.024, 0.02, phys({ color: 0xc21a1a, roughness: 0.4 }), 32); knob.rotation.x = Math.PI / 2; knob.position.set(0.02, 0.02, 0.06); g.add(knob);
    const np = P.nameplate([title], 0.1, 0.022); np.position.set(-0.01, -0.04, 0.0505); g.add(np);
    const inlet = P.cyl(0.015, 0.06, m.blackIron || m.steel, 20); inlet.rotation.z = Math.PI / 2; inlet.position.set(0.11, 0, 0); g.add(inlet);
    // see-through window on the magnet
    const coil = E.coil(0.014, 0.02); coil.position.set(-0.05, 0.03, 0.052); g.add(coil);
    return { g, coil };
  };

  // ---------------------------------------------------------------- left: thermocouple and pilot safety magnet
  const xl = -0.42;
  pilot(xl);
  const tcFlame = flameAt(xl, 0.142, 0.05);
  const tc = P.cyl(0.004, 0.06, m.chrome, 16); tc.rotation.z = 0.9; tc.position.set(xl + 0.03, 0.14, 0.05); scene.add(tc);
  const tcLead = P.tube([V(xl + 0.055, 0.12, 0.05), V(xl + 0.07, 0.07, 0.06), V(xl + 0.14, 0.05, 0.12), V(xl + 0.22, 0.07, 0.11)], 0.0028, m.copper, { bend: 0.03 }); scene.add(tcLead);
  const vL = gasValve(xl + 0.3, 'GAS VALVE');
  ctx.label('Pilot flame on the hot junction', V(xl - 0.02, 0.22, 0.06));
  ctx.label('Thermocouple: a few tens of mV DC', V(xl + 0.06, 0.04, 0.2));
  ctx.label('Magnet holds the pilot safety valve open', V(xl + 0.25, 0.16, 0.16));

  // ---------------------------------------------------------------- right: thermopile, millivolt valve, thermostat
  const xr = 0.2;
  pilot(xr);
  const tpFlame = flameAt(xr, 0.142, 0.05);
  const pile = new THREE.Group(); pile.position.set(xr + 0.035, 0.14, 0.05); pile.rotation.z = 0.9; scene.add(pile);
  const pb = P.cyl(0.009, 0.07, m.chrome, 20); pile.add(pb);
  for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.0095, 0.0016, 6, 20), m.steel); r.rotation.x = Math.PI / 2; r.position.y = -0.028 + i * 0.011; pile.add(r); }
  const vR = gasValve(xr + 0.3, 'MILLIVOLT VALVE');
  const tp1 = E.wire([V(xr + 0.06, 0.12, 0.05), V(xr + 0.1, 0.06, 0.1), V(xr + 0.22, 0.09, 0.16)], E.WIRE.red, 0.0028); scene.add(tp1);
  const tp2 = E.wire([V(xr + 0.065, 0.115, 0.045), V(xr + 0.12, 0.05, 0.09), V(xr + 0.24, 0.08, 0.16)], E.WIRE.white, 0.0028); scene.add(tp2);
  // millivolt thermostat on the wall, in series with the valve operator
  const ts = new THREE.Group(); ts.position.set(xr + 0.45, 0.4, -0.285); scene.add(ts);
  const tsb = P.box(0.08, 0.11, 0.025, phys({ color: 0xf2f1ec, roughness: 0.4, clearcoat: 0.5 }), 0.012); tsb.position.z = 0.0125; ts.add(tsb);
  const dial = P.cyl(0.026, 0.008, phys({ color: 0xd9d6cf, roughness: 0.3, clearcoat: 0.6 }), 32); dial.rotation.x = Math.PI / 2; dial.position.z = 0.028; ts.add(dial);
  const tw1 = E.wire([V(xr + 0.32, 0.13, 0.13), V(xr + 0.36, 0.25, -0.1), V(xr + 0.43, 0.38, -0.27)], E.WIRE.yellow, 0.0024); scene.add(tw1);
  const tw2 = E.wire([V(xr + 0.34, 0.13, 0.13), V(xr + 0.39, 0.24, -0.1), V(xr + 0.47, 0.38, -0.27)], E.WIRE.yellow, 0.0024); scene.add(tw2);
  ctx.label('Thermopile: many junctions in series, several hundred mV', V(xr + 0.02, 0.24, 0.06));
  ctx.label('Millivolt thermostat', V(xr + 0.45, 0.5, -0.27));
  ctx.label('Polarity matters: DC leads the right way round', V(xr + 0.2, 0.02, 0.2));
  // main burner, lit on a call for heat
  const burner = P.cyl(0.014, 0.34, m.steel, 20); burner.rotation.z = Math.PI / 2; burner.position.set(0.5, 0.03, -0.18); scene.add(burner);
  const mains = []; for (let i = 0; i < 7; i++) mains.push(flameAt(0.36 + i * 0.045, 0.045, -0.18, 0.09, 0.012, 0));
  const feed = P.tube([V(0.6, 0.07, 0.05), V(0.68, 0.07, 0.0), V(0.68, 0.03, -0.18), V(0.67, 0.03, -0.18)], 0.008, m.steel, { bend: 0.03 }); scene.add(feed);
  ctx.label('Main burner', V(0.47, 0.17, -0.18));

  const head = ctx.label('', V(0, 0.62, -0.25), { cls: 'hi' });
  const TEXT = {
    lit: 'Pilots lit: each junction makes DC millivolts, the valve magnets hold the pilot safety valves open',
    out: 'Pilot out: no millivolts, the magnet releases and the valve closes. A failed thermocouple is a safety doing its job',
    call: 'Call for heat: the thermostat closes and the thermopile powers the millivolt valve open. No outside electricity',
  };
  let mode = 'lit', t = 0;
  const apply = () => {
    const lit = mode !== 'out';
    [tcFlame, tpFlame].forEach(f => { f.visible = lit; });
    vL.coil.userData.set(lit); vR.coil.userData.set(lit);
    mains.forEach(f => { f.visible = mode === 'call'; });
    head.setText(TEXT[mode]);
  };
  apply();
  const VIEWS = { lit: [V(0.02, 0.5, 1.5), V(0.02, 0.18, 0)] };
  return {
    camera: { pos: VIEWS.lit[0].toArray(), target: VIEWS.lit[1].toArray(), fov: 36 },
    minDistance: 0.25,
    modes: [{ id: 'lit', label: 'Pilots lit' }, { id: 'out', label: 'Pilot out' }, { id: 'call', label: 'Call for heat' }],
    setMode(id) { mode = id; apply(); },
    settle() { camera.position.copy(VIEWS.lit[0]); controls.target.copy(VIEWS.lit[1]); },
    update(dt) {
      t += dt;
      [tcFlame, tpFlame, ...mains].forEach((f, i) => f.scale.set(1 + 0.05 * Math.sin(t * 29 + i), 1 + 0.06 * Math.sin(t * 21 + i * 1.7), 1 + 0.05 * Math.cos(t * 17 + i)));
    },
    info: {},
  };
}
