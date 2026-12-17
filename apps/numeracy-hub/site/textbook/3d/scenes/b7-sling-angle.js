// A two leg wire rope sling lifting a 1,000 kg condensing unit, at full scale in metres. Each leg runs from a shackle
// on a lifting lug up to a master link that hangs in the crane hook. The lugs stay 1.12 m apart, so a shorter sling
// makes a flatter angle and a longer one a steeper angle. The leg load is W / (n x sin theta), worked out here from the
// same angle that sets the geometry, so the labels and the picture always agree. The rope glows hotter as the leg load
// rises. Each run takes up the slack, makes a trial lift a few centimetres off the blocking, holds, then sets it down.
import * as L from '../lab.js';
import * as M from '../mech.js';

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const css = hex => new THREE.Color(hex).getStyle();
  const ease = x => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
  const W = 1000, N = 2, HALF = 0.56;                                // load in kg, legs, half the lug spacing

  // ---------------------------------------------------------------- ground and blocking
  const pad = P.box(6, 0.1, 5, new THREE.MeshStandardMaterial({ color: 0xa9a59d, roughness: 0.95 }), 0.02); pad.position.set(0, -0.05, 0); scene.add(pad);
  const timber = new THREE.MeshStandardMaterial({ color: 0x9c7a4f, roughness: 0.9 });
  [-0.4, 0.4].forEach(x => { const b = P.box(0.1, 0.1, 1.1, timber, 0.008); b.position.set(x, 0.05, 0); scene.add(b); });

  // ---------------------------------------------------------------- the condensing unit, sitting on the blocking
  const UNIT = new THREE.Group(); scene.add(UNIT);
  const Y0 = 0.1;                                                    // top of the blocking
  const paint = new THREE.MeshPhysicalMaterial({ color: 0xd9d6cf, roughness: 0.5, clearcoat: 0.6 });
  [-0.33, 0.33].forEach(z => { const r = P.box(1.3, 0.1, 0.08, m.galv, 0.006); r.position.set(0, Y0 + 0.05, z); UNIT.add(r); });
  const pan = P.box(1.2, 0.03, 0.8, paint, 0.006); pan.position.set(0, Y0 + 0.115, 0); UNIT.add(pan);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const p = P.box(0.04, 0.84, 0.04, paint, 0.006); p.position.set(x * 0.58, Y0 + 0.55, z * 0.38); UNIT.add(p); }
  const coilF = P.finCoil({ w: 1.08, h: 0.8, d: 0.05, rows: 2, passes: 16 }); coilF.position.set(0, Y0 + 0.13, 0.355); UNIT.add(coilF);
  const coilB = P.finCoil({ w: 1.08, h: 0.8, d: 0.05, rows: 2, passes: 16 }); coilB.position.set(0, Y0 + 0.13, -0.355); coilB.rotation.y = Math.PI; UNIT.add(coilB);
  [-1, 1].forEach(s => { const c = P.finCoil({ w: 0.68, h: 0.8, d: 0.05, rows: 2, passes: 16 }); c.position.set(s * 0.545, Y0 + 0.13, 0); c.rotation.y = s * Math.PI / 2; UNIT.add(c); });
  // top deck with the fan opening, venturi, fan and guard
  const deck = new THREE.Shape(); deck.moveTo(-0.6, -0.4); deck.lineTo(0.6, -0.4); deck.lineTo(0.6, 0.4); deck.lineTo(-0.6, 0.4); deck.closePath();
  const hole = new THREE.Path(); hole.absarc(0, 0, 0.31, 0, Math.PI * 2, true); deck.holes.push(hole);
  const top = L.extrude(deck, 0.03, paint, { bevel: 0.004 }); top.rotation.x = -Math.PI / 2; top.position.y = Y0 + 0.955; UNIT.add(top);
  const venturi = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.14, 64, 1, true), new THREE.MeshStandardMaterial({ color: 0x2a2b2e, roughness: 0.7, side: THREE.DoubleSide })); venturi.position.y = Y0 + 0.9; UNIT.add(venturi);
  const fanDeck = P.cyl(0.31, 0.01, new THREE.MeshStandardMaterial({ color: 0x1c1d20, roughness: 0.9 }), 48); fanDeck.position.y = Y0 + 0.83; UNIT.add(fanDeck);
  const fan = P.propFan({ r: 0.28, blades: 3 }); fan.rotation.x = -Math.PI / 2; fan.position.y = Y0 + 0.9; UNIT.add(fan);
  const motor = P.cyl(0.07, 0.1, m.charcoal, 32); motor.position.y = Y0 + 0.86; UNIT.add(motor);
  const guard = P.fanGuard(0.31); guard.rotation.x = -Math.PI / 2; guard.position.y = Y0 + 0.985; UNIT.add(guard);
  // lifting beams across the ends with welded lugs
  const LUG_Y = Y0 + 1.07;                                           // centre of the lug hole, unit at rest
  const lugS = new THREE.Shape(); lugS.moveTo(-0.06, -0.06); lugS.lineTo(0.06, -0.06); lugS.lineTo(0.06, 0); lugS.absarc(0, 0, 0.06, 0, Math.PI, false); lugS.closePath();
  const lugH = new THREE.Path(); lugH.absarc(0, 0, 0.022, 0, Math.PI * 2, true); lugS.holes.push(lugH);
  const lugs = [-1, 1].map(s => {
    const beam = P.box(0.07, 0.06, 0.8, m.galv, 0.006); beam.position.set(s * HALF, Y0 + 0.98, 0); UNIT.add(beam);
    const lug = L.extrude(lugS, 0.018, m.galv, { bevel: 0.002 }); lug.position.set(s * HALF, LUG_Y, 0); UNIT.add(lug);
    return lug;
  });
  const plate = P.decal(0.42, 0.06, (g, w, h) => {
    g.fillStyle = css(0xffbc00); g.fillRect(0, 0, w, h);
    g.fillStyle = css(0x1a1a1a); g.font = 'bold ' + Math.round(h * 0.55) + 'px Arial'; g.fillText('LIFT WEIGHT 1,000 kg', w * 0.05, h * 0.72);
  }, 2400);
  plate.position.set(0, Y0 + 0.05, 0.371); UNIT.add(plate);

  // ---------------------------------------------------------------- wire rope with a stranded lay
  const lay = document.createElement('canvas'); lay.width = 64; lay.height = 64;
  { const g = lay.getContext('2d'); g.fillStyle = css(0x8d9399); g.fillRect(0, 0, 64, 64);
    for (let i = -64; i < 128; i += 16) { g.strokeStyle = css(0xd4d8dc); g.lineWidth = 6; g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 40, 64); g.stroke();
      g.strokeStyle = css(0x50555b); g.lineWidth = 2; g.beginPath(); g.moveTo(i + 7, 0); g.lineTo(i + 47, 64); g.stroke(); } }
  const layTex = new THREE.CanvasTexture(lay); layTex.wrapS = layTex.wrapT = THREE.RepeatWrapping; layTex.colorSpace = THREE.SRGBColorSpace;
  const ropeMat = () => new THREE.MeshPhysicalMaterial({ map: layTex.clone(), metalness: 0.75, roughness: 0.38, emissive: 0x000000 });
  const fall = new THREE.MeshPhysicalMaterial({ map: layTex, metalness: 0.75, roughness: 0.38 });

  // ---------------------------------------------------------------- rigging for one leg, built along its own direction
  const forged = new THREE.MeshPhysicalMaterial({ color: 0xd2181f, roughness: 0.4, clearcoat: 0.6 });
  const shackle = () => {
    const g = new THREE.Group();
    const pin = P.cyl(0.012, 0.1, m.chrome, 20); pin.rotation.x = Math.PI / 2; g.add(pin);
    const head = P.cyl(0.02, 0.012, m.chrome, 20); head.rotation.x = Math.PI / 2; head.position.z = 0.05; g.add(head);
    const nut = P.hexNut(0.017, 0.012, m.chrome); nut.rotation.x = Math.PI / 2; nut.position.z = -0.05; g.add(nut);
    [-0.03, 0.03].forEach(z => { const e = P.cyl(0.013, 0.07, forged, 20); e.position.set(0, 0.035, z); g.add(e);
      const boss = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.008, 10, 24), forged); boss.position.z = z; g.add(boss); });
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.013, 14, 32, Math.PI), forged); crown.rotation.y = Math.PI / 2; crown.position.y = 0.07; g.add(crown);
    return g;
  };
  const thimbleEye = () => {
    const g = new THREE.Group();
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.008, 12, 40), m.chrome); g.add(t);
    const groove = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.0105, 10, 40), new THREE.MeshPhysicalMaterial({ map: layTex, metalness: 0.75, roughness: 0.4 })); groove.scale.z = 0.6; g.add(groove);
    return g;
  };
  const ferrule = () => { const f = P.cyl(0.016, 0.08, m.alu, 24); return f; };
  const tag = P.decal(0.05, 0.07, (g, w, h) => {
    g.fillStyle = css(0xd2181f); g.fillRect(0, 0, w, h); g.fillStyle = css(0xffffff);
    g.font = 'bold ' + Math.round(h * 0.2) + 'px Arial'; g.fillText('WLL', w * 0.18, h * 0.3);
    g.font = Math.round(h * 0.12) + 'px Arial'; ['vertical', 'choker', 'basket'].forEach((s, i) => g.fillText(s, w * 0.12, h * (0.5 + i * 0.16)));
  }, 3200);

  const cool = new THREE.Color(0xffbc00), hot = new THREE.Color(0xd2181f);
  const legs = [-1, 1].map(s => {
    const lo = new THREE.Group(), hi = new THREE.Group(); scene.add(lo, hi);
    lo.add(shackle()); const e1 = thimbleEye(); e1.position.y = 0.153; lo.add(e1); const f1 = ferrule(); f1.position.y = 0.23; lo.add(f1);
    const e2 = thimbleEye(); e2.position.y = -0.054; hi.add(e2); const f2 = ferrule(); f2.position.y = -0.13; hi.add(f2);
    const tg = tag.clone(); tg.material = tag.material; tg.position.set(0.03, -0.22, 0.02); hi.add(tg);
    const mat = ropeMat();
    const rope = new THREE.Mesh(new THREE.BufferGeometry(), mat); scene.add(rope);
    return { s, lo, hi, rope, mat };
  });

  // ---------------------------------------------------------------- master link, hook, swivel and block
  const linkC = new THREE.CurvePath();
  { const R = 0.055, Hh = 0.2 - 2 * R; const pts = [];
    for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2; const y = Math.sin(a) * R + (Math.sin(a) > 0 ? Hh / 2 : -Hh / 2); pts.push(V(0, y, Math.cos(a) * R)); }
    linkC.add(new THREE.CatmullRomCurve3(pts, true)); }
  const link = new THREE.Mesh(new THREE.TubeGeometry(linkC.curves[0], 96, 0.014, 14, true), forged); scene.add(link);
  const hookS = new THREE.Shape();
  hookS.moveTo(-0.032, 0.27); hookS.lineTo(0.032, 0.27); hookS.lineTo(0.032, 0.11);
  hookS.absarc(0, -0.02, 0.108, 1.27, -2.79, true);
  hookS.quadraticCurveTo(-0.112, 0.02, -0.08, 0.025); hookS.lineTo(-0.06, 0.0);
  hookS.absarc(0, -0.02, 0.056, 3.5, 7.62, false);
  hookS.quadraticCurveTo(-0.03, 0.06, -0.032, 0.11); hookS.closePath();
  const HOOK = new THREE.Group(); scene.add(HOOK);
  const hook = L.extrude(hookS, 0.045, new THREE.MeshPhysicalMaterial({ color: 0xffbc00, roughness: 0.35, clearcoat: 0.7 }), { bevel: 0.008 }); HOOK.add(hook);
  const latch = P.box(0.06, 0.006, 0.03, m.chrome, 0.002); latch.position.set(-0.052, 0.058, 0); latch.rotation.z = 0.95; HOOK.add(latch);
  const swivel = P.cyl(0.03, 0.06, m.charcoal, 24); swivel.position.y = 0.3; HOOK.add(swivel);
  const nutTop = P.hexNut(0.038, 0.03, m.charcoal); nutTop.position.y = 0.345; HOOK.add(nutTop);
  const block = new THREE.Group(); block.position.y = 0.52; HOOK.add(block);
  const blockPaint = new THREE.MeshPhysicalMaterial({ color: 0xffbc00, roughness: 0.4, clearcoat: 0.6 });
  [-1, 1].forEach(s => { const sp = L.extrude(L.disc(0.16), 0.02, blockPaint, { bevel: 0.004 }); sp.position.z = s * 0.06; block.add(sp); });
  const sheave = L.extrude(L.disc(0.12, 0.03), 0.06, m.steel, { bevel: 0.003 }); block.add(sheave);
  const axle = P.cyl(0.025, 0.17, m.chrome, 20); axle.rotation.x = Math.PI / 2; block.add(axle);
  const blockPlate = P.decal(0.12, 0.05, (g, w, h) => { g.fillStyle = css(0x1a1a1a); g.fillRect(0, 0, w, h); g.fillStyle = css(0xffbc00); g.font = 'bold ' + Math.round(h * 0.45) + 'px Arial'; g.fillText('HOOK BLOCK', w * 0.06, h * 0.66); }, 3200);
  blockPlate.position.set(0, -0.04, 0.072); block.add(blockPlate);
  [-1, 1].forEach(s => { const f = P.cyl(0.009, 4, fall, 12); f.material = fall; f.position.set(s * 0.12, 2.0, 0); block.add(f);
    f.geometry.attributes.uv.array.forEach((v, i, a) => { if (i % 2) a[i] = v * 80; }); });

  // ---------------------------------------------------------------- tag line from a bottom corner to a hand on the ground
  const tagLine = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0xe6c36a, roughness: 0.9 })); scene.add(tagLine);

  // ---------------------------------------------------------------- overlay: angle arc, horizontal, weight arrow
  const gold = new THREE.MeshBasicMaterial({ color: 0xffbc00, depthTest: false });
  const arc = new THREE.Mesh(new THREE.BufferGeometry(), gold); arc.renderOrder = 10; scene.add(arc);
  const horiz = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 1, 8), gold); horiz.renderOrder = 10; scene.add(horiz);
  const wArrow = M.arrow(0xd2181f, 0.014); scene.add(wArrow); wArrow.rotation.z = Math.PI;

  // ---------------------------------------------------------------- labels
  const Lb = (t, cls) => ctx.label(t, V(0, 0, 0), cls ? { cls } : {});
  const state = Lb('', 'hi'); state.position.set(-1.15, 2.45, 0.3);
  const legLab = [Lb('', 'hi'), Lb('', 'hi')];
  const angLab = Lb('', 'lo');
  const wLab = Lb('1,000 kg condensing unit');
  const names = {
    hook: Lb('hook with safety latch'), link: Lb('master link'), shackle: Lb('shackle on a lifting lug'),
    tag: Lb('sling tag shows the WLL'), tagline: Lb('tag line', 'lo'), block: Lb('blocking', 'lo'),
  };

  // ---------------------------------------------------------------- pose
  const MODES = { a60: 60, a45: 45, a30: 30 };
  const OFF = { a60: 3.2, a45: 3.2, a30: 3.2 };
  let mode = 'a60', tt = 0, t0 = 0;
  const C = 9;
  const pose = () => {
    const c = (tt - t0 + OFF[mode]) % C;
    const th = MODES[mode] * Math.PI / 180;
    const take = c < 1.6 ? ease(c / 1.6) : c < 8 ? 1 : 1 - ease(c - 8);
    const lift = 0.06 * (c < 1.6 ? 0 : c < 3.2 ? ease((c - 1.6) / 1.6) : c < 8 ? 1 : 1 - ease(c - 8));
    const taut = c >= 1.5 && c < 8.1;
    UNIT.position.y = lift;
    const rise = HALF * Math.tan(th);
    const Hs = V(0, LUG_Y + lift + rise - 0.14 * (1 - take), 0);    // where the leg eyes meet the master link
    const legLen = HALF / Math.cos(th);
    legs.forEach((g, i) => {
      const lug = V(g.s * HALF, LUG_Y + lift, 0);
      const d = Hs.clone().sub(lug).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d);
      g.lo.position.copy(lug); g.lo.quaternion.copy(q);
      g.hi.position.copy(Hs); g.hi.quaternion.copy(q);
      const p1 = lug.clone().addScaledVector(d, 0.27), p2 = Hs.clone().addScaledVector(d, -0.17);
      const span = p1.distanceTo(p2), ropeLen = legLen - 0.44;
      const sag = Math.sqrt(Math.max(0, ropeLen * ropeLen - span * span)) * 0.5;
      const mid = p1.clone().lerp(p2, 0.5).add(V(-g.s * sag * 0.35, -sag, 0.0));
      const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
      g.rope.geometry.dispose(); g.rope.geometry = new THREE.TubeGeometry(curve, 40, 0.011, 12, false);
      g.mat.map.repeat.set(Math.max(1, ropeLen / 0.03), 1);
      const load = W / (N * Math.sin(th));
      const heat = taut ? Math.min(1, (load - 500) / 500) : 0;
      g.mat.emissive.copy(cool).lerp(hot, heat); g.mat.emissiveIntensity = taut ? 0.7 : 0;
      legLab[i].position.copy(p1.clone().lerp(p2, 0.5)).add(V(g.s * 0.3, -0.1, 0.08));
      legLab[i].setText(`${load.toLocaleString('en-US', { maximumFractionDigits: 0 })} kg in this leg`);
      legLab[i].visible = taut && c > 2.4;
      if (i === 0) {
        names.shackle.position.copy(lug).add(V(-0.38, -0.02, 0.1));
        names.tag.position.copy(Hs).add(V(-0.62, 0.16, 0.05));
        // angle arc from the horizontal up to the leg, centred on the left lug hole
        const pts = []; for (let k = 0; k <= 32; k++) { const a = th * k / 32; pts.push(lug.clone().add(V(Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.03))); }
        arc.geometry.dispose(); arc.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.006, 8, false);
        horiz.scale.y = 0.42; horiz.rotation.z = Math.PI / 2; horiz.position.copy(lug).add(V(0.21, 0, 0.03));
        angLab.position.copy(lug).add(V(0.42, -0.08, 0.34));
        angLab.setText(`${MODES[mode]} degrees from horizontal`);
      }
    });
    // master link centred so its bottom sits on the eyes, hook bowl in its top
    link.position.copy(Hs).add(V(0, 0.022 + 0.1, 0));
    HOOK.position.copy(Hs).add(V(0, 0.022 + 0.2 - 0.028 + 0.076, 0));
    names.hook.position.copy(HOOK.position).add(V(0.36, 0.0, 0.04));
    names.link.position.copy(link.position).add(V(0.3, -0.03, 0.04));
    // tag line hangs from the front right corner of the skid down to the slab
    const a = V(0.64, Y0 + 0.08 + lift, 0.36), b = V(1.55, 0.02, 0.75);
    tagLine.geometry.dispose(); tagLine.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, V(0.95, 0.3 + lift * 0.5, 0.6), V(1.3, 0.06, 0.7), b]), 40, 0.007, 8, false);
    names.tagline.position.set(1.4, 0.25, 0.7);
    names.block.position.set(-0.4, 0.08, 0.7);
    wArrow.position.set(-0.8, Y0 + 0.95 + lift, 0.45); wArrow.userData.set(0.55);
    wLab.position.set(-1.0, Y0 + 0.7 + lift, 0.45);
    const f = 1 / Math.sin(th), each = W / (N * Math.sin(th));
    state.setText(c < 1.6 ? 'Take up the slack slowly, hands clear of the rigging'
      : c < 3.2 ? 'Trial lift a few centimetres off the blocking, check the balance'
        : `${MODES[mode]} degrees: factor ${f.toFixed(3)}, each leg about ${Math.round(each).toLocaleString('en-US')} kg`);
  };
  const S = {
    camera: { pos: [3.0, 2.5, 5.3], target: [0, 1.55, 0], fov: 34 },
    minDistance: 0.6,
    modes: [{ id: 'a60', label: '60 degrees' }, { id: 'a45', label: '45 degrees' }, { id: 'a30', label: '30 degrees' }],
    setMode(id) { mode = id; t0 = tt; pose(); },
    phase(t) { tt = t; pose(); },
    update(dt) { tt += dt; pose(); },
    info: {},
  };
  pose();
  return S;
}
