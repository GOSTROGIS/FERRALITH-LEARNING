// Thread sealant done right, on a real tapered pipe thread. PTFE tape goes on clockwise as you look at the pipe end, the
// same way the fitting turns on, starting one thread back so the first thread stays bare. Then the fitting screws on in
// that same direction and does not peel the tape. Paste goes on the male threads only, first thread bare. A flare joint
// seals metal to metal, so its faces get no sealant at all.
import * as M from '../mech.js';

export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const XS = { tape: -0.05, paste: -0.62, flare: 0.6 };
  const CY = 0.2;
  const blackPipe = new THREE.MeshPhysicalMaterial({ color: 0x34373b, metalness: 0.75, roughness: 0.38, clearcoat: 0.25 });
  const cutSteel = new THREE.MeshPhysicalMaterial({ color: 0xc9ced3, metalness: 1, roughness: 0.28 });
  const groups = {};
  const station = k => { const g = new THREE.Group(); g.position.x = XS[k]; scene.add(g); groups[k] = g; const pl = P.box(0.5, 0.04, 0.36, m.charcoal, 0.008); pl.position.y = 0.02; g.add(pl); return g; };
  const vise = g => { [-0.12, -0.02].forEach(x => { const b = P.box(0.04, CY - 0.04, 0.05, m.bluePaint, 0.004); b.position.set(x, (CY + 0.04) / 2 - 0.02, 0); g.add(b); }); };

  // tapered right-hand pipe thread along +x: r(x, θ) = root(x) + depth × triangle(x / p − θ / 2π). NPT tapers 1 in 16 on
  // the diameter, so the radius drops by length ÷ 32 toward the end. The pitch is drawn coarse so the threads read.
  const R = 0.04, L = 0.11, PITCH = 0.0085, DEPTH = 0.0032;
  const rootAt = x => R - DEPTH - (x / L) * (L / 32);
  const threadGeo = (lift = 0, x0 = 0) => {
    const nx = Math.ceil(L / PITCH * 12), nt = 72, pos = [], idx = [];
    for (let i = 0; i <= nx; i++) {
      const x = x0 + (L - x0) * i / nx;
      for (let j = 0; j <= nt; j++) {
        const th = 2 * Math.PI * j / nt; let f = x / PITCH - th / (2 * Math.PI); f -= Math.floor(f);
        const r = rootAt(x) + DEPTH * (1 - Math.abs(2 * f - 1)) + lift;
        pos.push(x, r * Math.cos(th), r * Math.sin(th));
        if (i && j) { const a = (i - 1) * (nt + 1) + j - 1, b = a + nt + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    g.userData.rowTris = nt * 6; g.userData.rows = nx; return g;
  };
  const threadedPipe = g => {
    const body = P.cyl(R, 0.3, blackPipe, 48); body.rotation.z = Math.PI / 2; body.position.set(-0.15, CY, 0); g.add(body);
    const th = new THREE.Mesh(threadGeo(), cutSteel); th.position.y = CY; th.castShadow = true; g.add(th);
    const end = new THREE.Mesh(new THREE.RingGeometry(R * 0.82, rootAt(L) + 0.0005, 48), cutSteel); end.rotation.y = Math.PI / 2; end.position.set(L, CY, 0); g.add(end);
    const bore = new THREE.Mesh(new THREE.CircleGeometry(R * 0.82, 48), new THREE.MeshStandardMaterial({ color: 0x111214 })); bore.rotation.y = Math.PI / 2; bore.position.set(L - 0.002, CY, 0); g.add(bore);
    vise(g);
  };

  // ================= TAPE
  const tape = station('tape'); threadedPipe(tape);
  const TW = 0.011, TURNS = 6.5, XS0 = L - PITCH * 1.2 - TW / 2, SPAN = TURNS * TW * 0.55;     // half-lap wraps, starting one thread back
  const tapeMat = new THREE.MeshStandardMaterial({ color: 0xf6f6f2, roughness: 0.75, side: THREE.DoubleSide });
  const NS = 260, tp = [], ti = [];
  const tapeAt = s => { const th = -s * TURNS * 2 * Math.PI, x = XS0 - s * SPAN; return { th, x, r: rootAt(x) + DEPTH + 0.0007 + s * 0.0006 }; };
  for (let i = 0; i <= NS; i++) {
    const { th, x, r } = tapeAt(i / NS);
    [x + TW / 2, x - TW / 2].forEach(xx => tp.push(xx, r * Math.cos(th), r * Math.sin(th)));
    if (i) { const a = (i - 1) * 2; ti.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); tg.setIndex(ti); tg.computeVertexNormals();
  const tapeMesh = new THREE.Mesh(tg, tapeMat); tapeMesh.position.y = CY; tape.add(tapeMesh);
  const roll = new THREE.Group(); tape.add(roll);
  const rollBody = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, TW, 32, 1, true), tapeMat); rollBody.rotation.z = Math.PI / 2; roll.add(rollBody);
  const core = P.cyl(0.012, TW + 0.001, m.whitePlastic, 24); core.rotation.z = Math.PI / 2; roll.add(core);
  const strand = new THREE.Mesh(new THREE.PlaneGeometry(1, TW), tapeMat); tape.add(strand);
  // the fitting: a brass coupling that screws on clockwise, as seen from the pipe end
  const fit = new THREE.Group(); tape.add(fit);
  const shell = P.lathe([[R + 0.002, 0], [R + 0.016, 0], [R + 0.016, 0.07], [R + 0.002, 0.07]], m.brass, 48); shell.rotation.z = -Math.PI / 2; fit.add(shell);
  const hex = P.hexNut(R + 0.022, 0.03, m.brass); hex.rotation.z = Math.PI / 2; hex.position.x = 0.05; fit.add(hex);
  const turn = M.turnArrow(R + 0.035, 4.4, 0xd2181f, 0.004); turn.rotation.y = Math.PI / 2; turn.userData.dir(-1); turn.position.set(L + 0.03, CY, 0); tape.add(turn);

  // ================= PASTE
  const paste = station('paste'); threadedPipe(paste);
  const pasteGeo = threadGeo(0.0011, 0);
  const pasteMat = new THREE.MeshStandardMaterial({ color: 0xd9d2bd, roughness: 0.95 });
  const pasteMesh = new THREE.Mesh(pasteGeo, pasteMat); pasteMesh.position.y = CY; paste.add(pasteMesh);
  const firstRows = Math.round(pasteGeo.userData.rows * (1 - PITCH * 1.1 / L));          // stop one thread short of the end
  const brush = new THREE.Group(); paste.add(brush);
  const bristle = P.box(0.012, 0.03, 0.03, new THREE.MeshStandardMaterial({ color: 0x5b4636, roughness: 0.9 }), 0.002); bristle.position.y = 0.015; brush.add(bristle);
  const ferrule = P.box(0.014, 0.014, 0.034, m.steel, 0.002); ferrule.position.y = 0.037; brush.add(ferrule);
  const handle = P.cyl(0.006, 0.12, M.wood(), 12); handle.position.y = 0.1; brush.add(handle);
  const can = P.cyl(0.035, 0.06, m.redPaint, 32); can.position.set(0.12, 0.07, 0.1); paste.add(can);

  // ================= FLARE
  const flare = station('flare');
  const tr = 0.012;
  const tube = P.cyl(tr, 0.22, m.copper, 32); tube.rotation.z = Math.PI / 2; tube.position.set(0.05, CY, 0); flare.add(tube);
  const cone = P.lathe([[tr - 0.0012, 0], [tr, 0], [tr + 0.012, 0.012], [tr + 0.0105, 0.0125], [tr - 0.0012, 0.0012]], m.copper, 48); cone.rotation.z = Math.PI / 2; cone.position.set(-0.058, CY, 0); flare.add(cone);
  const faceRing = new THREE.Mesh(new THREE.TorusGeometry(tr + 0.006, 0.0022, 10, 48), new THREE.MeshStandardMaterial({ color: 0xd2181f, emissive: 0xd2181f, emissiveIntensity: 0.6 })); faceRing.rotation.y = Math.PI / 2; faceRing.position.set(-0.064, CY, 0); flare.add(faceRing);
  const fnut = P.hexNut(0.026, 0.03, m.brass); fnut.rotation.z = Math.PI / 2; fnut.position.set(-0.03, CY, 0); flare.add(fnut);
  const male = new THREE.Group(); male.position.set(-0.13, CY, 0); flare.add(male);
  const mcone = P.lathe([[0, 0], [tr + 0.01, 0], [tr - 0.001, 0.012], [0, 0.012]], m.brass, 48); mcone.rotation.z = -Math.PI / 2; mcone.position.x = 0.045; male.add(mcone);
  const mbody = P.hexNut(0.024, 0.04, m.brass); mbody.rotation.z = Math.PI / 2; mbody.position.x = 0.02; male.add(mbody);
  const xMat = new THREE.MeshStandardMaterial({ color: 0xd2181f, emissive: 0xd2181f, emissiveIntensity: 0.5 });
  const cross = new THREE.Group(); [1, -1].forEach(s => { const b = P.box(0.07, 0.008, 0.008, xMat, 0.002); b.rotation.z = s * Math.PI / 4; cross.add(b); }); cross.position.set(-0.07, CY + 0.08, 0); flare.add(cross);
  const fx = [-0.025, 0, 0]; flare.add(P.box(0.03, CY - 0.04, 0.04, m.charcoal, 0.004).translateY((CY + 0.04) / 2 - 0.02).translateX(0.12)); void fx;

  // ================= labels, modes, info
  const Lb = (t, p, cls) => ctx.label(t, V(...p), cls ? { cls } : {});
  const names = { tape: 'PTFE tape', paste: 'Pipe thread paste', flare: 'Flare joint' };
  Object.entries(names).forEach(([k, t]) => Lb(t, [XS[k], 0.42, 0]));
  const detail = {
    tape: [Lb('Wrap clockwise looking at the pipe end', [XS.tape + 0.14, CY + 0.09, 0.04], 'hi'), Lb('First thread bare', [XS.tape + L + 0.02, CY - 0.07, 0.05], 'lo')],
    paste: [Lb('Male threads only', [XS.paste + 0.06, CY + 0.08, 0.05], 'hi'), Lb('First thread bare', [XS.paste + L + 0.02, CY - 0.07, 0.05], 'lo')],
    flare: [Lb('Metal to metal: no sealant on the flare faces', [XS.flare - 0.07, CY + 0.13, 0.03], 'hi')],
  };
  const showDetail = k => Object.entries(detail).forEach(([kk, arr]) => arr.forEach(o => { o.visible = k === 'all' || kk === k; }));
  const views = { all: { pos: V(0, 0.62, 1.95), target: V(0, 0.2, 0) } };
  Object.keys(XS).forEach(k => { views[k] = { pos: V(XS[k] + 0.32, 0.3, 0.42), target: V(XS[k] + 0.03, CY, 0) }; });
  let want = null, moveT = 0, tt = 0;
  const setMode = id => { want = views[id]; moveT = 1; showDetail(id); };
  const ease = x => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
  const pose = t => {
    // tape: 0–5 s wrap, 5–9 s fitting screws on, 9–11 s hold, then start again (11 s)
    const c = t % 11, s = Math.min(1, c / 5);
    tg.setDrawRange(0, Math.max(6, Math.floor(s * NS) * 6));
    const at = tapeAt(s), rr = at.r + 0.028, a2 = at.th - 0.35;
    roll.visible = c < 5.2; strand.visible = roll.visible;
    roll.position.set(at.x, CY + rr * Math.cos(a2), rr * Math.sin(a2)); rollBody.rotation.x = -c * 9;
    const p1 = V(at.x, CY + at.r * Math.cos(at.th), at.r * Math.sin(at.th)), p2 = roll.position.clone();
    strand.position.copy(p1).add(p2).multiplyScalar(0.5); strand.scale.x = p1.distanceTo(p2); strand.lookAt(p2); strand.rotateY(Math.PI / 2);
    const k = ease((c - 5) / 4), fxp = L + 0.13 - k * 0.12;
    fit.visible = c > 4.8; fit.position.set(fxp, CY, 0); fit.rotation.x = -(k * 0.12 / PITCH) * 2 * Math.PI;   // one pitch of travel per turn
    // paste: the brush runs along the threads, the coat follows it (6 s)
    const q = (t % 6) / 6, rows = Math.floor(Math.min(1, q / 0.75) * firstRows);
    pasteGeo.setDrawRange(0, rows * pasteGeo.userData.rowTris); pasteMesh.visible = rows > 0;
    const bx = (rows / pasteGeo.userData.rows) * L; brush.position.set(bx, CY + rootAt(bx) + DEPTH + 0.001, 0); brush.visible = q < 0.8;
    // flare: the warning ring and cross pulse
    const w = 0.5 + 0.5 * Math.sin(t * 3); faceRing.material.emissiveIntensity = 0.3 + 0.6 * w; cross.scale.setScalar(0.9 + 0.1 * w);
  };
  const S = {
    camera: { pos: [0, 0.62, 1.95], target: [0, 0.2, 0], fov: 34 },
    minDistance: 0.2,
    modes: [{ id: 'all', label: 'All' }, ...Object.entries(names).map(([id, label]) => ({ id, label }))],
    setMode,
    phase(t) { tt = t; pose(t); },
    update(dt) {
      tt += dt; pose(tt);
      if (moveT > 0 && want) { const kk = 1 - Math.pow(0.0015, dt); camera.position.lerp(want.pos, kk); controls.target.lerp(want.target, kk); moveT -= dt * 0.8; }
    },
    settle() { if (want) { camera.position.copy(want.pos); controls.target.copy(want.target); } },
    info: {
      tape: ['PTFE tape', 'Looking at the pipe end, wrap clockwise, the way the fitting turns on, so it does not unwind when the fitting is tightened. Start one thread back so the first thread stays bare and no tape can get into the system. Use tape rated for the fluid and pressure.'],
      paste: ['Pipe thread paste', 'Paste goes on the male threads only, and not on the first thread, so none is pushed into the pipe. Some thread sealants are made for refrigerant service: use one rated for the fluid and pressure.'],
      flare: ['Flare joint', 'A flare joint and a compression fitting seal metal to metal. Never put thread sealant on flare faces or compression seats. Sealant there causes leaks and can break loose into the system.'],
    },
  };
  Object.entries(groups).forEach(([k, g]) => ctx.pickable(g, k));
  setMode('all');
  return S;
}
