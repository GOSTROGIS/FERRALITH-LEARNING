// Ferralith Learning circuit drill: the generated series or parallel problem, built on a trainer board.
// setProblem(p) rebuilds it for each new circuit: supply, power resistors with real colour bands, wiring.
// No current is shown, so the board does not give the answer away.
import * as E from '../eparts.js';

const BAND = [0x111111, 0x8b4513, 0xc21a1a, 0xe36a12, 0xf2c200, 0x1f8a3a, 0x1f4fb4, 0x7a3fb0, 0x8a8a8a, 0xf2f2ee];
const GOLD = 0xd4af37;

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0.012) => new THREE.Vector3(x, y, z);
  const root = new THREE.Group(); root.position.y = 0.42; scene.add(root);
  root.add(E.board(0.98, 0.56, ['CIRCUIT DRILL']));
  const parts = new THREE.Group(); root.add(parts);
  const tags = [0, 1, 2].map(() => ctx.label('', V(0, 0, 0)));
  const vTag = ctx.label('', V(0, 0, 0), { cls: 'hi' });

  // a wire-wound power resistor with its colour code: two digits, a multiplier, gold tolerance
  const power = (ohms, vertical) => {
    const g = new THREE.Group();
    const len = 0.13;
    const body = P.lathe([[0, 0], [0.012, 0], [0.016, 0.01], [0.016, len - 0.01], [0.012, len], [0, len]], new THREE.MeshPhysicalMaterial({ color: 0xd9c49a, roughness: 0.5, clearcoat: 0.4 }), 32);
    body.rotation.z = -Math.PI / 2; body.position.x = -len / 2; g.add(body);
    const mult = ohms < 10 ? -1 : Math.floor(Math.log10(ohms)) - 1;
    const sig = Math.round(ohms / 10 ** mult);
    const cols = [BAND[Math.floor(sig / 10)], BAND[sig % 10], mult < 0 ? GOLD : BAND[mult], GOLD];
    cols.forEach((c, i) => { const b = P.cyl(0.0163, 0.008, new THREE.MeshStandardMaterial({ color: c, roughness: c === GOLD ? 0.25 : 0.45, metalness: c === GOLD ? 1 : 0 }), 32); b.rotation.z = Math.PI / 2; b.position.x = -len / 2 + 0.024 + i * 0.022 + (i === 3 ? 0.012 : 0); g.add(b); });
    [-1, 1].forEach(s => { const lead = P.cyl(0.0022, 0.03, P.mats().wire, 8); lead.rotation.z = Math.PI / 2; lead.position.x = s * (len / 2 + 0.014); g.add(lead); });
    g.position.z = 0.03;
    if (vertical) g.rotation.z = Math.PI / 2;
    return g;
  };
  const run = pts => parts.add(E.wire(pts.map(([x, y, z]) => V(x, y, z ?? 0.012)), E.WIRE.black));

  const setProblem = p => {
    parts.children.slice().forEach(o => { parts.remove(o); o.traverse(x => { if (x.geometry) x.geometry.dispose(); }); });
    const sup = E.supply(p.V + ' V'); sup.position.set(-0.36, 0.0, 0); parts.add(sup);
    const T = 0.17, B = -0.17, L = -0.36, R = 0.4;
    const plus = [L - 0.035, -0.07], minus = [L + 0.035, -0.07];
    tags.forEach(t => { t.visible = false; });
    if (p.kind === 'series') {
      const xs = p.Rs.length === 2 ? [-0.06, 0.2] : [-0.12, 0.06, 0.24];
      p.Rs.forEach((r, i) => { const g = power(r, false); g.position.set(xs[i], T, 0.03); parts.add(g); tags[i].visible = true; tags[i].setText('R' + (i + 1) + ' = ' + r + ' Ω'); tags[i].position.set(xs[i], T + 0.42 + 0.05, 0.05); });
      const ends = xs.map(x => [x - 0.08, x + 0.08]);
      run([[plus[0], plus[1], 0.07], [plus[0], -0.12], [-0.46, -0.12], [-0.46, T], [ends[0][0], T, 0.03]]);
      for (let i = 0; i < xs.length - 1; i++) run([[ends[i][1], T, 0.03], [ends[i + 1][0], T, 0.03]]);
      run([[ends[xs.length - 1][1], T, 0.03], [R, T], [R, B], [minus[0], B], [minus[0], minus[1], 0.07]]);
    } else {
      const xs = p.Rs.length === 2 ? [0.02, 0.24] : [-0.06, 0.12, 0.3];
      p.Rs.forEach((r, i) => { const g = power(r, true); g.position.set(xs[i], 0, 0.03); parts.add(g); tags[i].visible = true; tags[i].setText('R' + (i + 1) + ' = ' + r + ' Ω'); tags[i].position.set(xs[i] + 0.035, 0.42, 0.05); });
      run([[plus[0], plus[1], 0.07], [plus[0], -0.12], [-0.46, -0.12], [-0.46, T], [xs[xs.length - 1], T]]);
      run([[minus[0], minus[1], 0.07], [minus[0], B], [xs[xs.length - 1], B]]);
      xs.forEach(x => { run([[x, T], [x, 0.08, 0.03]]); run([[x, B], [x, -0.08, 0.03]]); });
    }
    vTag.setText(p.V + ' V supply'); vTag.position.set(-0.36, 0.42 + 0.14, 0.08);
  };
  setProblem({ kind: 'parallel', Rs: [12, 24, 40], V: 24 });
  return {
    camera: { pos: [0.1, 0.62, 1.15], target: [0.02, 0.42, 0], fov: 36 },
    noFloor: true,
    setProblem,
    info: {},
  };
}
