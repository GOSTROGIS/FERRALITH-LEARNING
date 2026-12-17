// Pipe supports hung from a concrete slab, each one doing its job. A clevis hanger on threaded rod with its nut turning
// to set the height. A split ring that swings open on its hinge and closes round the pipe. A strut trapeze carrying a
// steel pipe in a U-bolt and two copper lines in cushion clamps, which come apart to show the rubber insert that keeps
// copper off the steel. A tear drop hanger on light pipe. A riser clamp gripping a vertical pipe, its ears resting on
// the floor slab to carry the riser's weight.
import * as M from '../mech.js';

export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const concrete = new THREE.MeshStandardMaterial({ color: 0xaaa69f, roughness: 0.92, metalness: 0 });
  const blackPipe = new THREE.MeshPhysicalMaterial({ color: 0x2c2e31, metalness: 0.6, roughness: 0.45, clearcoat: 0.3 });
  const TOP = 1.0;                                     // underside of the ceiling slab
  const XS = { clevis: -0.92, split: -0.5, trapeze: 0.02, tear: 0.52, riser: 0.92 };

  // ---------- structure
  const ceil = P.box(2.5, 0.1, 0.7, concrete, 0.004); ceil.position.y = TOP + 0.05; scene.add(ceil);
  const floor = P.box(2.5, 0.06, 0.7, concrete, 0.004); floor.position.y = 0.03; scene.add(floor);

  // ---------- helpers
  const rod = (len, r = 0.0055) => {                  // threaded rod: a zig-zag lathe gives the thread
    const prof = [[0, 0]]; const pitch = 0.0032;
    for (let y = 0; y <= len; y += pitch / 2) prof.push([((y / (pitch / 2)) | 0) % 2 ? r : r * 0.86, y]);
    prof.push([0, len]);
    return P.lathe(prof, m.galv, 14);
  };
  const flatBar = (pts, w = 0.02, t = 0.0035, mat = m.galv) => {
    const s = new THREE.Shape(); s.moveTo(-w / 2, -t / 2); s.lineTo(w / 2, -t / 2); s.lineTo(w / 2, t / 2); s.lineTo(-w / 2, t / 2); s.closePath();   // the frame puts shape x across the curve's plane
    const g = new THREE.ExtrudeGeometry(s, { steps: 120, bevelEnabled: false, extrudePath: new THREE.CatmullRomCurve3(pts.map(p => V(...p))) });
    const mesh = new THREE.Mesh(g, mat); mesh.castShadow = true; mesh.receiveShadow = true; return mesh;
  };
  const arc = (cx, cy, r, a0, a1, n = 40, z = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, z]; });
  const pipe = (r, len, mat, axis = 'z') => { const p = P.cyl(r, len, mat, 40); if (axis === 'z') p.rotation.x = Math.PI / 2; return p; };
  const nut = (y, r = 0.009) => { const n = P.hexNut(r, 0.007, m.galv); n.position.y = y; return n; };
  const anchor = (g) => { const a = P.cyl(0.012, 0.012, m.steel, 20); a.position.y = TOP - 0.006; g.add(a); };
  const station = k => { const g = new THREE.Group(); g.position.x = XS[k]; scene.add(g); return g; };

  // ---------- CLEVIS
  const clevis = station('clevis');
  anchor(clevis);
  const cvR = 0.034, cvY = 0.55;
  clevis.add(rod(TOP - cvY - 0.06).translateY(cvY + 0.06));
  const cv = new THREE.Group(); clevis.add(cv);         // the hanger and pipe ride up and down together
  const strap = flatBar([[-cvR - 0.006, cvY + 0.05, 0], [-cvR - 0.006, cvY, 0], ...arc(0, cvY, cvR + 0.006, Math.PI, 2 * Math.PI, 30).slice(1, -1), [cvR + 0.006, cvY, 0], [cvR + 0.006, cvY + 0.05, 0]]);
  cv.add(strap);
  const yoke = flatBar([[-cvR - 0.011, cvY + 0.045, 0], [-cvR - 0.011, cvY + 0.065, 0], [-0.012, cvY + 0.078, 0], [0.012, cvY + 0.078, 0], [cvR + 0.011, cvY + 0.065, 0], [cvR + 0.011, cvY + 0.045, 0]], 0.022);
  cv.add(yoke);
  const bolt = P.cyl(0.0045, 2 * cvR + 0.04, m.steel, 12); bolt.rotation.z = Math.PI / 2; bolt.position.y = cvY + 0.05; cv.add(bolt);
  [-1, 1].forEach(s => { const n = P.hexNut(0.008, 0.006, m.galv); n.rotation.z = Math.PI / 2; n.position.set(s * (cvR + 0.022), cvY + 0.05, 0); cv.add(n); });
  const cvPipe = pipe(cvR, 0.6, blackPipe); cvPipe.position.y = cvY; cv.add(cvPipe);
  const cvNut = nut(cvY + 0.085); cv.add(cvNut);

  // ---------- SPLIT RING
  const split = station('split');
  anchor(split);
  const srR = 0.022, srY = 0.6;
  split.add(rod(TOP - srY - srR - 0.03).translateY(srY + srR + 0.03));
  const swivel = P.cyl(0.009, 0.018, m.galv, 16); swivel.position.y = srY + srR + 0.024; split.add(swivel);
  const fixedHalf = flatBar(arc(0, srY, srR + 0.004, Math.PI / 2, Math.PI * 1.5, 30), 0.016, 0.003);
  split.add(fixedHalf);
  const hinge = new THREE.Group(); hinge.position.set(0, srY - srR - 0.004, 0); split.add(hinge);   // the ring hinges at the bottom
  const swing = flatBar(arc(0, srR + 0.004, srR + 0.004, -Math.PI / 2, Math.PI / 2, 30), 0.016, 0.003); hinge.add(swing);
  const pin = P.cyl(0.003, 0.02, m.steel, 10); pin.rotation.x = Math.PI / 2; hinge.add(pin);
  const ear = P.box(0.012, 0.006, 0.016, m.galv, 0.001); ear.position.set(0, srY + srR + 0.007, 0); split.add(ear);
  const srPipe = pipe(srR, 0.6, m.copper); srPipe.position.y = srY; split.add(srPipe);

  // ---------- TRAPEZE: strut, U-bolt on steel pipe, cushion clamps on copper
  const trap = station('trapeze');
  const stY = 0.46, stW = 0.52;
  [-1, 1].forEach(s => { const g = new THREE.Group(); g.position.x = s * (stW / 2 - 0.03); trap.add(g); anchor(g); g.add(rod(TOP - stY + 0.04).translateY(stY - 0.04)); g.add(nut(stY - 0.035)); g.add(nut(stY + 0.025)); });
  const sh = new THREE.Shape(); const W = 0.041, H = 0.041, t = 0.0026, lip = 0.009;
  sh.moveTo(-W / 2, H); sh.lineTo(-W / 2, 0); sh.lineTo(W / 2, 0); sh.lineTo(W / 2, H); sh.lineTo(W / 2 - lip, H); sh.lineTo(W / 2 - lip, H - t); sh.lineTo(W / 2 - t, H - t);
  sh.lineTo(W / 2 - t, t); sh.lineTo(-W / 2 + t, t); sh.lineTo(-W / 2 + t, H - t); sh.lineTo(-W / 2 + lip, H - t); sh.lineTo(-W / 2 + lip, H); sh.closePath();
  const strutGeo = new THREE.ExtrudeGeometry(sh, { depth: stW, bevelEnabled: false }); strutGeo.translate(0, -H, -stW / 2);
  const strut = new THREE.Mesh(strutGeo, m.galv); strut.rotation.y = Math.PI / 2; strut.position.y = stY; strut.castShadow = true; strut.receiveShadow = true; trap.add(strut);
  for (let i = 0; i < 12; i++) { const slot = P.box(0.022, 0.0012, 0.009, m.charcoal, 0.0005); slot.position.set(-stW / 2 + 0.03 + i * 0.042, stY - H - 0.0003, 0); trap.add(slot); }
  // steel pipe in a U-bolt
  const ubR = 0.03, ubX = -0.14;
  const ubPipe = pipe(ubR, 0.6, blackPipe); ubPipe.position.set(ubX, stY + ubR, 0); trap.add(ubPipe);
  trap.add(P.tube([[ubX - ubR - 0.004, stY - H - 0.012, 0], [ubX - ubR - 0.004, stY + ubR, 0], ...arc(ubX, stY + ubR, ubR + 0.004, Math.PI, 0, 24).slice(1, -1), [ubX + ubR + 0.004, stY + ubR, 0], [ubX + ubR + 0.004, stY - H - 0.012, 0]], 0.004, m.steel, { bend: 0.0001 }));
  [-1, 1].forEach(s => { const n = nut(stY - H - 0.006, 0.008); n.position.x = ubX + s * (ubR + 0.004); trap.add(n); });
  // two copper lines in cushion clamps
  const ccR = 0.016, cushions = [];
  [0.06, 0.16].forEach(x => {
    const tube = pipe(ccR, 0.6, m.copper); tube.position.set(x, stY + ccR + 0.006, 0); trap.add(tube);
    const c = { x, steel: new THREE.Group(), insert: new THREE.Group() }; trap.add(c.steel, c.insert);
    const ins = new THREE.Mesh(new THREE.TorusGeometry(ccR + 0.003, 0.0035, 10, 40), m.rubber); ins.position.set(x, stY + ccR + 0.006, 0); ins.scale.z = 2.6; c.insert.add(ins);
    c.steel.add(flatBar([[x - ccR - 0.017, stY + 0.002, 0], [x - ccR - 0.007, stY + 0.002, 0], ...arc(x, stY + ccR + 0.006, ccR + 0.0075, Math.PI, 0, 26).slice(1, -1), [x + ccR + 0.007, stY + 0.002, 0], [x + ccR + 0.017, stY + 0.002, 0]], 0.02, 0.0025));
    [-1, 1].forEach(s => { const b = P.hexNut(0.005, 0.006, m.steel); b.position.set(x + s * (ccR + 0.012), stY + 0.006, 0); c.steel.add(b); });
    cushions.push(c);
  });

  // ---------- TEAR DROP
  const tear = station('tear');
  anchor(tear);
  const tdR = 0.013, tdY = 0.62;
  tear.add(rod(TOP - tdY - 0.05).translateY(tdY + 0.05));
  const loop = []; for (let i = 0; i <= 40; i++) { const a = -Math.PI / 2 + (i / 40) * 2 * Math.PI; const r = tdR + 0.003; const k = Math.sin(a) > 0 ? 1 + 1.6 * Math.sin(a) * Math.sin(a) : 1; loop.push([Math.cos(a) * r / k, tdY + Math.sin(a) * r * (Math.sin(a) > 0 ? 2.2 : 1), 0]); }
  tear.add(flatBar(loop, 0.012, 0.0025));
  tear.add(nut(tdY + 0.05));
  const tdPipe = pipe(tdR, 0.6, m.copper); tdPipe.position.y = tdY; tear.add(tdPipe);

  // ---------- RISER CLAMP on a vertical pipe through the floor
  const riser = station('riser');
  const rsR = 0.03;
  const rsPipe = P.cyl(rsR, TOP + 0.06, blackPipe, 40); rsPipe.position.y = (TOP + 0.06) / 2; riser.add(rsPipe);
  const sleeve = P.cyl(rsR + 0.008, 0.07, m.galv, 40); sleeve.position.y = 0.03; riser.add(sleeve);
  const clamp = new THREE.Group(); riser.add(clamp);
  [-1, 1].forEach(s => {                               // two halves, each a half ring with ears out to the sides
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(rsR + 0.006, rsR + 0.006, 0.026, 32, 1, true, s > 0 ? 0 : Math.PI, Math.PI), m.galv);
    ring.material = m.galv.clone(); ring.material.side = THREE.DoubleSide; ring.position.y = 0.075; ring.castShadow = true; clamp.add(ring);
    [-1, 1].forEach(e => { const bar = P.box(0.11 - rsR, 0.026, 0.006, m.galv, 0.0015); bar.position.set(e * (rsR + (0.11 - rsR) / 2), 0.075, s * (rsR + 0.009)); clamp.add(bar); });
  });
  [-1, 1].forEach(s => { const b = P.cyl(0.005, 2 * rsR + 0.04, m.steel, 12); b.rotation.x = Math.PI / 2; b.position.set(s * (rsR + 0.022), 0.075, 0); clamp.add(b); });
  const weight = M.arrow(0xd2181f, 0.007); weight.rotation.x = Math.PI; weight.position.set(0, 0.55, 0); weight.userData.set(0.22); riser.add(weight);
  const bearing = [-1, 1].map(s => { const a = M.arrow(0x16338c, 0.005); a.rotation.x = Math.PI; a.position.set(s * 0.085, 0.16, 0); a.userData.set(0.07); riser.add(a); return a; });

  // ---------- labels, modes, info
  const Lb = (t, p, cls) => ctx.label(t, V(...p), cls ? { cls } : {});
  const names = { clevis: 'Clevis', split: 'Split ring', trapeze: 'Strut trapeze', tear: 'Tear drop', riser: 'Riser clamp' };
  const ny = { clevis: 0.4, split: 0.5, trapeze: 0.3, tear: 0.53, riser: 0.28 };
  Object.entries(names).forEach(([k, t]) => Lb(t, [XS[k], ny[k], 0.2]));
  const detail = {
    clevis: [Lb('Turn the nut to set the height', [XS.clevis + 0.06, cvY + 0.14, 0.04], 'hi'), Lb('Threaded rod', [XS.clevis + 0.04, 0.82, 0.03])],
    split: [Lb('Hinged ring closes round the pipe', [XS.split + 0.02, srY - 0.07, 0.05], 'hi')],
    trapeze: [Lb('U-bolt on steel pipe', [XS.trapeze + ubX, stY + 0.1, 0.05]), Lb('Cushion clamp: rubber keeps copper off the steel', [XS.trapeze + 0.11, stY + 0.08, 0.06], 'hi'), Lb('U-channel strut', [XS.trapeze - 0.2, stY - 0.07, 0.05])],
    tear: [Lb('Light pipe on a single rod', [XS.tear, tdY - 0.06, 0.04])],
    riser: [Lb('Riser weight', [XS.riser + 0.05, 0.66, 0.04], 'hi'), Lb('Ears rest on the slab', [XS.riser, 0.21, 0.07], 'lo')],
  };
  const showDetail = k => Object.entries(detail).forEach(([kk, arr]) => arr.forEach(o => { o.visible = k === 'all' || kk === k; }));
  const views = { all: { pos: V(0.05, 0.5, 2.35), target: V(0, 0.55, 0) } };
  const focusY = { clevis: cvY, split: srY, trapeze: stY + 0.02, tear: tdY, riser: 0.2 };
  Object.keys(XS).forEach(k => { views[k] = { pos: V(XS[k] + 0.18, focusY[k] + 0.05, 0.62), target: V(XS[k], focusY[k], 0) }; });
  let want = null, moveT = 0, tt = 0;
  const setMode = id => { want = views[id]; moveT = 1; showDetail(id); };

  const pose = t => {
    // clevis: nut turns, hanger and pipe rise and fall a little
    const h = 0.012 * Math.sin(t * 0.7); cv.position.y = h; cvNut.rotation.y = h * 400;
    // split ring: open, hold, close, hold (6 s)
    const s = (t % 6) / 6, open = s < 0.25 ? s / 0.25 : s < 0.5 ? 1 : s < 0.75 ? 1 - (s - 0.5) / 0.25 : 0;
    hinge.rotation.z = -1.6 * (0.5 - 0.5 * Math.cos(open * Math.PI));
    // cushion clamps: lift apart to show the insert, then close (7 s)
    const c = (t % 7) / 7, e = c < 0.3 ? 0 : c < 0.45 ? (c - 0.3) / 0.15 : c < 0.8 ? 1 : 1 - (c - 0.8) / 0.2, ee = 0.5 - 0.5 * Math.cos(e * Math.PI);
    cushions.forEach(k => { k.steel.position.y = 0.05 * ee; k.insert.position.z = 0.06 * ee; });
    // riser weight arrow pulses down into the clamp, the ears press on the slab
    const w = 0.5 + 0.5 * Math.sin(t * 2); weight.userData.set(0.18 + 0.05 * w); bearing.forEach(a => a.userData.set(0.05 + 0.03 * w));
  };
  const S = {
    camera: { pos: [0.05, 0.5, 2.35], target: [0, 0.55, 0], fov: 34 },
    minDistance: 0.25,
    modes: [{ id: 'all', label: 'All' }, ...Object.entries(names).map(([id, label]) => ({ id, label }))],
    setMode,
    phase(t) { tt = t; pose(t); },
    update(dt) {
      tt += dt; pose(tt);
      if (moveT > 0 && want) { const k = 1 - Math.pow(0.0015, dt); camera.position.lerp(want.pos, k); controls.target.lerp(want.target, k); moveT -= dt * 0.8; }
    },
    settle() { if (want) { camera.position.copy(want.pos); controls.target.copy(want.target); } },
    info: {
      clevis: ['Clevis hanger', 'A U shaped hanger on threaded rod, adjustable for height, for horizontal pipe. The strap passes under the pipe and the yoke bolts across the top.'],
      split: ['Split ring hanger', 'A hinged ring that closes round the pipe, common on smaller pipe. It hangs from threaded rod by a swivel.'],
      trapeze: ['Strut trapeze', 'Slotted U-channel strut on two rods carries several pipes together. A U-bolt clamps the steel pipe. Cushion clamps hold the copper lines: their rubber insert damps vibration and keeps copper from touching steel, which prevents galvanic corrosion.'],
      tear: ['Tear drop hanger', 'A loop hanger shaped like a tear drop that carries light horizontal pipe from a single rod.'],
      riser: ['Riser clamp', 'Grips a vertical pipe and rests on the floor or a structural member at each level, so each level carries its share of the riser\'s weight.'],
    },
  };
  Object.keys(XS).forEach(k => ctx.pickable({ clevis, split, trapeze: trap, tear, riser }[k], k));
  setMode('all');
  return S;
}
