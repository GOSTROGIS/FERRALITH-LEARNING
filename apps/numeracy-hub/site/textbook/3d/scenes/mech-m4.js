// Mechanical Aptitude, module 4: gears and belt drives, from the page's own model (VIZ.API.m4.state()).
// Gears: the same tooth profile, module and meshing phase as the page drawing, cut from steel plate and mounted on
// shafts in a gearbox wall. Every gear turns by the tooth ratio, so the teeth stay in mesh at any speed.
// Belt: two grooved pulleys and a belt that follows the true open or crossed path, with its print moving at belt speed.
// Drawing units from the page (480 wide, y down) map to metres: 1 unit = 1.6 mm.
import * as M from '../mech.js';

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const m = P.mats();
  const V = M.V, S = 0.0016, BASE = 0.12;
  const state = ctx.opts && ctx.opts.state ? ctx.opts.state : () => ({ tab: 'gear', Na: 16, Nb: 32, idl: 0, NI: 20, D1: 100, D2: 200, crossed: false, rpm: 20, cw: 1, t: 0.4, s: 0 });
  const glowNames = ctx.opts && ctx.opts.glow ? ctx.opts.glow : () => [];
  const glow = M.glowLink();
  const hex = n => '#' + n.toString(16).padStart(6, '0');
  const iron = new THREE.MeshPhysicalMaterial({ color: 0x4a5058, metalness: 0.55, roughness: 0.55, clearcoat: 0.2 });

  // gearbox wall and base
  const wall = P.box(0.86, 0.5, 0.03, iron, 0.01); wall.position.set(0, BASE + 0.25, -0.05); scene.add(wall);
  const base = P.box(0.92, 0.03, 0.26, iron, 0.008); base.position.set(0, BASE - 0.015 + 0.0, 0.03); scene.add(base);
  const plinth = P.box(0.92, BASE - 0.03, 0.26, new THREE.MeshPhysicalMaterial({ color: 0x2a2c30, roughness: 0.7 }), 0.01); plinth.position.set(0, (BASE - 0.03) / 2, 0.03); scene.add(plinth);

  const rig = new THREE.Group(); scene.add(rig);
  let sig = '', B = null;
  const clear = () => {
    if (B) B.labels.forEach(l => l.removeFromParent());
    rig.children.slice().forEach(o => { rig.remove(o); o.traverse(x => { if (x.geometry) x.geometry.dispose(); }); });
  };

  // ---------------------------------------------------------------- gears: same profile, module and phase as the page (mech.js)
  const buildGears = st => {
    const Ns = st.idl ? [st.Na, st.NI, st.Nb] : [st.Na, st.Nb], letters = st.idl ? 'AIB' : 'AB';
    const { mod, row, W } = M.gearRow(Ns);
    const cyS = BASE + 0.25;
    const gears = row.map((g, i) => {
      const { grp, body, mat } = M.spurGear(g, mod, S, i === 0); grp.position.set((g.cx - W / 2) * S, cyS, 0); rig.add(grp);
      glow.add('g-' + letters[i], [mat]);
      // direction of turn, the driver in red
      const arr = M.turnArrow((g.R + mod + 10) * S, 2.0, i === 0 ? M.RED : 0x4a4e54, 0.0042);
      arr.position.set(0, 0, 0.03); grp.add(arr);
      glow.add('dir-' + letters[i], [arr.userData.mat]);
      return { g, grp, body, arr, letter: letters[i] };
    });
    const labels = gears.map(G => ctx.label('', V(G.grp.position.x, cyS - (G.g.R + mod) * S - 0.04, 0.03), { cls: G.letter === 'A' ? 'hi' : '' }));
    return { kind: 'gear', gears, labels, mod };
  };

  // ---------------------------------------------------------------- belt drive
  const pulley = (r, gold) => {
    const g = new THREE.Group();
    const w = 0.034, ri = r - 0.014, prof = [[ri, -w / 2], [r + 0.006, -w / 2], [r + 0.006, -w / 2 + 0.004], [r - 0.006, 0], [r + 0.006, w / 2 - 0.004], [r + 0.006, w / 2], [ri, w / 2], [ri, -w / 2]];
    const mat = new THREE.MeshPhysicalMaterial({ color: gold ? 0xf0b400 : 0xc8ccd2, metalness: gold ? 0.55 : 0.95, roughness: 0.3, clearcoat: 0.4, emissive: 0x000000 });
    const rim = P.lathe(prof, mat, 64); rim.rotation.x = Math.PI / 2; g.add(rim);
    const web = P.cyl(ri, 0.008, mat, 64); web.rotation.x = Math.PI / 2; g.add(web);          // thin web between hub and rim
    for (let i = 0; i < 4; i++) { const a = (i + 0.5) * Math.PI / 2, hole = P.cyl(ri * 0.22, 0.01, m.charcoal, 24); hole.rotation.x = Math.PI / 2; hole.position.set(Math.cos(a) * ri * 0.58, Math.sin(a) * ri * 0.58, 0); g.add(hole); }
    const mark = P.cyl(0.005, 0.004, m.redPaint, 16); mark.rotation.x = Math.PI / 2; mark.position.set(ri - 0.012, 0, 0.006); g.add(mark);
    const hub = P.cyl(0.016, 0.04, m.steel, 24); hub.rotation.x = Math.PI / 2; g.add(hub);
    g.userData.mat = mat;
    return g;
  };
  const beltTex = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 32; const x = c.getContext('2d');
    x.fillStyle = hex(0x23262b); x.fillRect(0, 0, 256, 32);
    x.fillStyle = hex(0xffbc00); x.fillRect(0, 0, 40, 32);
    x.fillStyle = hex(0x3b3f45); for (let i = 60; i < 256; i += 24) x.fillRect(i, 0, 6, 32);
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const buildBelt = st => {
    const big = Math.max(st.D1, st.D2), k = 74 / big, ra = Math.max(18, st.D1 * k), rb = Math.max(18, st.D2 * k), W = 480;
    const c1 = { x: 128, y: 116 }, c2 = { x: W - 128, y: 116 }, d = c2.x - c1.x;
    const cyS = BASE + 0.25, toS = (x, y) => [(x - W / 2) * S, cyS - (y - 116) * S];
    // the belt path as (x, y, side) samples, in page units
    const pts = [];
    const arc = (c, r, a0, a1, n, z) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([c.x + r * Math.cos(a), c.y + r * Math.sin(a), z]); } };
    if (!st.crossed) {
      const s = (ra - rb) / d, ph = Math.acos(s);
      arc(c2, rb, -ph, ph, 48, 0);                          // round the driven pulley
      arc(c1, ra, ph, 2 * Math.PI - ph, 64, 0);             // round the driver
      pts.push(pts[0]);
    } else {
      const s2 = (ra + rb) / d, be = Math.asin(s2);
      arc(c2, rb, Math.PI / 2 + be, -(Math.PI / 2 + be), 64, 0);
      arc(c1, ra, Math.PI / 2 - be, 3 * Math.PI / 2 + be, 64, 0);
      pts.push(pts[0]);
    }
    // the belt as a swept rectangle: 8 mm thick in the plane of the drive, 20 mm wide across it. The printed
    // face is the one toward the viewer, so the lay moving at belt speed reads from the front.
    const pos = [], uv = [], idx = [];
    let len = 0; const L = [0];
    for (let i = 1; i < pts.length; i++) { len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(len); }
    const T = 0.008, Wd = 0.02, N = pts.length;
    const ring = pts.map(([x, y], i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N - 1, i + 1)];
      let tx = b[0] - a[0], ty = b[1] - a[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      const [sx, sy] = toS(x, y); const nx = ty, ny = tx;            // in scene axes (page y flips)
      let zc = 0;
      if (st.crossed) { const inSpan = x > c1.x + 4 && x < c2.x - 4; zc = inSpan ? (i < N / 2 ? 0.014 : -0.014) * Math.sin(Math.PI * (x - c1.x) / d) : 0; }
      return { sx, sy, nx, ny, zc, u: L[i] / 40 };
    });
    // four faces: front (printed), back, outer, inner. Each face is a strip of two rows.
    const face = (fa, fb) => {
      const base = pos.length / 3;
      ring.forEach(r => { const A = fa(r), B = fb(r); pos.push(...A, ...B); uv.push(r.u, 0, r.u, 1); });
      for (let i = 1; i < N; i++) { const a = base + (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    };
    const P3 = (r, k, z) => [r.sx + r.nx * k * T / 2, r.sy + r.ny * k * T / 2, r.zc + z];
    face(r => P3(r, -1, Wd / 2), r => P3(r, 1, Wd / 2));
    face(r => P3(r, 1, -Wd / 2), r => P3(r, -1, -Wd / 2));
    face(r => P3(r, 1, Wd / 2), r => P3(r, 1, -Wd / 2));
    face(r => P3(r, -1, -Wd / 2), r => P3(r, -1, Wd / 2));
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const tex = beltTex.clone(); tex.needsUpdate = true;
    const bmat = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.75, side: THREE.DoubleSide, emissive: 0x000000 });
    const beltMesh = new THREE.Mesh(geo, bmat); beltMesh.castShadow = true; rig.add(beltMesh);
    glow.add('belt', [bmat]);
    const p1 = pulley(ra * S, true), p2 = pulley(rb * S, false);
    const [x1, y1] = toS(c1.x, c1.y), [x2, y2] = toS(c2.x, c2.y);
    p1.position.set(x1, y1, 0); p2.position.set(x2, y2, 0); rig.add(p1, p2);
    glow.add('p1', [p1.userData.mat]); glow.add('p2', [p2.userData.mat]);
    [[x1, ra], [x2, rb]].forEach(([x, r]) => { const sh = P.cyl(0.012, 0.1, m.chrome, 20); sh.rotation.x = Math.PI / 2; sh.position.set(x, y1, -0.04); rig.add(sh); });
    const a1 = M.turnArrow(ra * S + 0.03, 2.0, M.RED, 0.0042), a2 = M.turnArrow(rb * S + 0.03, 2.0, 0x4a4e54, 0.0042);
    a1.position.set(x1, y1, 0.03); a2.position.set(x2, y2, 0.03); rig.add(a1, a2);
    glow.add('dir-1', [a1.userData.mat]); glow.add('dir-2', [a2.userData.mat]);
    const labels = [ctx.label('', V(x1, y1 - ra * S - 0.05, 0.03), { cls: 'hi' }), ctx.label('', V(x2, y2 - rb * S - 0.05, 0.03))];
    return { kind: 'belt', p1, p2, a1, a2, tex, ra, rb, labels, len };
  };

  // the turn arrows sit over the top of each wheel and point the way it turns
  const aim = (arr, cw) => { arr.scale.x = cw ? -1 : 1; arr.rotation.z = Math.PI / 2 + (cw ? 1 : -1) * 1.0; };
  let texts = [];
  const pose = () => {
    const st = state();
    const key = st.tab === 'gear' ? ['g', st.Na, st.Nb, st.idl, st.NI].join() : ['b', st.D1, st.D2, st.crossed].join();
    if (key !== sig) { clear(); B = st.tab === 'gear' ? buildGears(st) : buildBelt(st); sig = key; texts = B.labels.map(l => M.liveText(l)); }
    const dir = c => (c ? 'clockwise' : 'counterclockwise');
    if (B.kind === 'gear') {
      // the page's gearAngles: each mesh turns the next gear the other way by the tooth ratio (clockwise +)
      let turn = st.t;
      B.gears.forEach((G, i) => {
        if (i) turn = -turn * B.gears[i - 1].g.N / G.g.N;
        G.body.rotation.z = -(G.g.th0 + turn);
        const cw = (i % 2 === 0) === !!st.cw;
        aim(G.arr, cw);
        const rpm = st.rpm * st.Na / G.g.N;
        texts[i](G.letter + ': ' + G.g.N + ' teeth · ' + (+rpm.toFixed(2)) + ' rpm ' + dir(cw));
      });
    } else {
      B.p1.rotation.z = -(st.s / B.ra);
      B.p2.rotation.z = -((st.crossed ? -1 : 1) * st.s / B.rb);
      B.tex.offset.x = -st.s / 40;
      aim(B.a1, !!st.cw); aim(B.a2, st.crossed ? !st.cw : !!st.cw);
      const n2 = st.rpm * st.D1 / st.D2;
      texts[0]('Driver ' + st.D1 + ' mm · ' + st.rpm + ' rpm'); texts[1]('Driven ' + st.D2 + ' mm · ' + (+n2.toFixed(2)) + ' rpm');
    }
  };
  pose();
  let tt = 0;
  return {
    camera: { pos: [0.08, 0.5, 1.32], target: [0, 0.33, 0], fov: 38 },
    minDistance: 0.25,
    update(dt) { tt += dt; pose(); glow.update(glowNames(), tt); },
    info: {},
  };
}
