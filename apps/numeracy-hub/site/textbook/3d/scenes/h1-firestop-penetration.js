// A copper line through a fire rated steel stud wall, at full scale in metres. The wall has two layers of gypsum board
// on each side of the studs. A steel sleeve passes through a cored hole between two studs, the pipe runs centred in the
// sleeve, and firestop sealant fills the annular space at each face and the gap around the sleeve. The run shows the
// order of work: the sleeve goes in, the pipe is centred, then a bead of sealant is gunned around the pipe at the face.
// The section view cuts the wall through the pipe so the sleeve, the annular space and the sealant depth show.
import * as L from '../lab.js';

export default function (ctx) {
  const { THREE, P, scene, camera, controls, renderer } = ctx;
  renderer.localClippingEnabled = true;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const ease = x => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
  const css = hex => new THREE.Color(hex).getStyle();
  const sect = [new THREE.Plane(V(-1, 0, 0), 0)];
  const clipMats = [];
  const cm = mat => { const c = mat.clone(); c.side = THREE.DoubleSide; clipMats.push(c); return c; };

  // ---------------------------------------------------------------- dimensions
  const PY = 0.9;                                                      // pipe centre height
  const RP = 0.0143, RSI = 0.0265, RSO = 0.0278, RH = 0.0305;          // pipe OD, sleeve ID and OD, cored hole
  const GB = 0.0159, CAV = 0.0462;                                     // gypsum board, half the stud depth
  const FACE = CAV + 2 * GB;                                           // each finished face
  const WX = 0.55, WH = 1.35;

  // ---------------------------------------------------------------- floor, studs, tracks
  const floor = P.box(2.4, 0.1, 1.8, new THREE.MeshStandardMaterial({ color: 0xa9a59d, roughness: 0.95 }), 0.02); floor.position.set(0, -0.05, 0.3); scene.add(floor);
  const studM = cm(new THREE.MeshPhysicalMaterial({ color: 0xb9bec4, metalness: 0.75, roughness: 0.35 }));
  const studC = new THREE.Shape(); studC.moveTo(-0.0206, -CAV); studC.lineTo(0.0206, -CAV); studC.lineTo(0.0206, -CAV + 0.0008); studC.lineTo(-0.0198, -CAV + 0.0008); studC.lineTo(-0.0198, CAV - 0.0008); studC.lineTo(0.0206, CAV - 0.0008); studC.lineTo(0.0206, CAV); studC.lineTo(-0.0206, CAV); studC.closePath();
  [-0.203, 0.203].forEach(x => { const s = L.extrude(studC, WH, studM); s.rotation.x = -Math.PI / 2; s.position.set(x, WH / 2, 0); scene.add(s); });
  [0.0, WH].forEach(y => { const t = P.box(2 * WX, 0.03, 2 * CAV, studM, 0.002); t.position.set(0, y + (y ? -0.015 : 0.015), 0); scene.add(t); });

  // ---------------------------------------------------------------- gypsum layers with the cored hole
  const gyp = cm(new THREE.MeshStandardMaterial({ color: 0xece9e1, roughness: 0.92 }));
  const gypPaper = cm(new THREE.MeshStandardMaterial({ color: 0xe3e0d6, roughness: 0.95 }));
  const board = () => { const sh = new THREE.Shape(); sh.moveTo(-WX, 0); sh.lineTo(WX, 0); sh.lineTo(WX, WH); sh.lineTo(-WX, WH); sh.closePath(); const h = new THREE.Path(); h.absarc(0, PY, RH, 0, Math.PI * 2, true); sh.holes.push(h); return sh; };
  const layers = [];
  [-1, 1].forEach(s => [0, 1].forEach(k => { const b = L.extrude(board(), GB, k ? gyp : gypPaper); b.position.z = s * (CAV + GB * (k + 0.5)); scene.add(b); layers.push(b); }));
  // the outer layers stop short of one edge so the layering shows
  const tag = P.decal(0.26, 0.07, (g, W, H) => { g.fillStyle = css(0xffffff); g.fillRect(0, 0, W, H); g.strokeStyle = css(0xd2181f); g.lineWidth = H * 0.06; g.strokeRect(H * 0.04, H * 0.04, W - H * 0.08, H * 0.92);
    g.fillStyle = css(0xd2181f); g.font = 'bold ' + Math.round(H * 0.28) + 'px Arial'; g.fillText('FIRE SEPARATION', W * 0.06, H * 0.42);
    g.fillStyle = css(0x1a1512); g.font = Math.round(H * 0.2) + 'px Arial'; g.fillText('protect all openings', W * 0.06, H * 0.78); }, 2400);
  tag.position.set(-0.3, 1.18, FACE + 0.0008); scene.add(tag);

  // ---------------------------------------------------------------- sleeve and pipe
  const sleeveLen = 2 * FACE;
  const sleeveM = cm(new THREE.MeshPhysicalMaterial({ color: 0x9aa1a8, metalness: 0.85, roughness: 0.3 }));
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(RSO, RSO, sleeveLen, 48, 1, true), sleeveM); sleeve.rotation.x = Math.PI / 2; scene.add(sleeve);
  const sleeveIn = new THREE.Mesh(new THREE.CylinderGeometry(RSI, RSI, sleeveLen, 48, 1, true), sleeveM); sleeveIn.rotation.x = Math.PI / 2; scene.add(sleeveIn);
  [-1, 1].forEach(s => { const r = new THREE.Mesh(new THREE.RingGeometry(RSI, RSO, 48), sleeveM); r.position.z = s * sleeveLen / 2; sleeve.add(r); r.rotation.x = -Math.PI / 2; r.position.set(0, s * sleeveLen / 2, 0); });
  const pipeM = m.copper.clone();
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(RP, RP, 1.0, 48, 1, true), pipeM); pipe.rotation.x = Math.PI / 2; scene.add(pipe);
  const pipeI = new THREE.Mesh(new THREE.CylinderGeometry(RP - 0.0012, RP - 0.0012, 1.0, 48, 1, true), pipeM); pipeI.rotation.x = Math.PI / 2; scene.add(pipeI);
  const hanger = new THREE.Mesh(new THREE.TorusGeometry(RP + 0.004, 0.003, 8, 32, Math.PI), m.galv); hanger.rotation.z = Math.PI; scene.add(hanger);
  const rod = P.cyl(0.0048, 0.4, m.galv, 12); scene.add(rod);

  // ---------------------------------------------------------------- firestop sealant at each face
  const sealM = cm(new THREE.MeshPhysicalMaterial({ color: 0xc8202a, roughness: 0.55, clearcoat: 0.3 }));
  const D = 0.016;                                                     // sealant depth into the annular space
  const sealProf = [[RP, -D], [RSI, -D], [RSI, 0], [RSO, 0], [RSO, -D], [RH, -D], [RH, 0], [RH + 0.009, 0], [RH + 0.007, 0.0025], [RH - 0.002, 0.0055], [RP + 0.006, 0.006], [RP, 0.0045]];
  const seals = [-1, 1].map(s => {
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), sealM); mesh.rotation.x = s > 0 ? Math.PI / 2 : -Math.PI / 2; mesh.position.set(0, PY, s * FACE); scene.add(mesh); return mesh;
  });
  const setSeal = (mesh, p) => { mesh.visible = p > 0.01; if (!mesh.visible) return; mesh.geometry.dispose(); mesh.geometry = new THREE.LatheGeometry([...sealProf, sealProf[0]].map(([r, y]) => new THREE.Vector2(r, y)), 64, -Math.PI / 2, Math.PI * 2 * p); };


  // ---------------------------------------------------------------- section caps on the cut plane x = 0, shown in the section view
  const capM = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, side: THREE.DoubleSide, emissive: c, emissiveIntensity: 0.12 });
  const capRect = (z0, z1, y0, y1, mat) => { const g = new THREE.Mesh(new THREE.PlaneGeometry(z1 - z0, y1 - y0), mat); g.rotation.y = Math.PI / 2; g.position.set(0.0003, (y0 + y1) / 2, (z0 + z1) / 2); return g; };
  const CAPS = new THREE.Group(); scene.add(CAPS);
  [-1, 1].forEach(s => [0, 1].forEach(k => { const z0 = s * (CAV + GB * k), z1 = s * (CAV + GB * (k + 1)); const mat = capM(k ? 0xe9dfc8 : 0xd6c9ad);
    CAPS.add(capRect(Math.min(z0, z1), Math.max(z0, z1), 0.0, PY - RH, mat)); CAPS.add(capRect(Math.min(z0, z1), Math.max(z0, z1), PY + RH, WH, mat)); }));
  const sleeveCap = new THREE.Group(); scene.add(sleeveCap);
  [1, -1].forEach(sy => sleeveCap.add(capRect(-sleeveLen / 2, sleeveLen / 2, PY + sy * RSI - (sy < 0 ? RSO - RSI : 0), PY + sy * RSI + (sy > 0 ? RSO - RSI : 0), capM(0x8a9198))));
  const pipeCap = new THREE.Group(); scene.add(pipeCap);
  [1, -1].forEach(sy => pipeCap.add(capRect(-0.5, 0.5, PY + (sy > 0 ? RP - 0.0012 : -RP), PY + (sy > 0 ? RP : -RP + 0.0012), capM(0xb8683c))));
  const sealCaps = [-1, 1].map(sz => { const g = new THREE.Group(); scene.add(g);
    [1, -1].forEach(sy => { const sh = new THREE.Shape(sealProf.map(([r, y]) => new THREE.Vector2(sz * (FACE + y), PY + sy * r)));
      const mesh = new THREE.Mesh(new THREE.ShapeGeometry(sh), capM(0xc8202a)); mesh.rotation.y = -Math.PI / 2; mesh.scale.x = -1; mesh.position.x = 0.0004; g.add(mesh); }); return g; });

  // ---------------------------------------------------------------- caulking gun
  const GUN = new THREE.Group(); scene.add(GUN);
  { const cart = P.cyl(0.024, 0.2, new THREE.MeshPhysicalMaterial({ color: 0xc8202a, roughness: 0.5 }), 32); cart.rotation.x = Math.PI / 2; cart.position.z = 0.15; GUN.add(cart);
    const frame = P.box(0.006, 0.006, 0.26, m.chrome, 0.001); frame.position.set(0, -0.028, 0.16); GUN.add(frame);
    const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.06, 24), new THREE.MeshPhysicalMaterial({ color: 0xf2f1ec, roughness: 0.4 })); nozzle.rotation.x = -Math.PI / 2; nozzle.position.z = 0.025; GUN.add(nozzle);
    const handle = P.box(0.02, 0.12, 0.03, new THREE.MeshPhysicalMaterial({ color: 0x1b1c1f, roughness: 0.6 }), 0.006); handle.position.set(0, -0.09, 0.27); handle.rotation.x = -0.25; GUN.add(handle);
    const trig = P.box(0.012, 0.1, 0.015, m.chrome, 0.003); trig.position.set(0, -0.08, 0.235); trig.rotation.x = -0.3; GUN.add(trig);
    const plunger = P.cyl(0.003, 0.2, m.chrome, 10); plunger.rotation.x = Math.PI / 2; plunger.position.set(0, 0, 0.34); GUN.add(plunger); }

  // ---------------------------------------------------------------- labels
  const Lb = (t, p, cls) => ctx.label(t, V(...p), cls ? { cls } : {});
  const lab = {
    wall: Lb('fire rated wall: two layers of gypsum board each side', [-0.42, 1.42, FACE]),
    seal: Lb('firestop sealant at each face', [0.16, PY + 0.1, FACE + 0.02], 'hi'),
    sleeve: Lb('sleeve sized for the required gap', [0.16, PY - 0.1, FACE + 0.02]),
    pipe: Lb('pipe centred in the sleeve', [0.0, PY + 0.06, FACE + 0.42]),
    depth: Lb('sealant depth into the annular space', [0.0, PY + 0.022, -FACE + 0.008], 'lo'),
  };
  const state = Lb('', [-0.5, 1.6, FACE], 'hi');

  // ---------------------------------------------------------------- pose
  const VIEWS = { installed: [V(1.05, 1.3, 1.25), V(0.0, 0.9, 0.0)], section: [V(0.5, 1.02, 0.28), V(0, PY, 0.0)] };
  const OFF = { installed: 6.2, section: 7.5 };
  let mode = 'installed', tt = 0, t0 = 0;
  const C = 11;
  const pose = () => {
    const c = (tt - t0 + OFF[mode]) % C;
    const sIn = ease(c / 1.8), pIn = ease((c - 2) / 1.8), seal = Math.min(1, Math.max(0, (c - 4.2) / 2.6));
    sleeve.position.set(0, PY, (1 - sIn) * 0.45); sleeveIn.position.copy(sleeve.position);
    sleeve.visible = sleeveIn.visible = sIn > 0.01;
    const pz = (1 - pIn) * 1.4;
    pipe.position.set(0, PY, pz); pipeI.position.copy(pipe.position); pipe.visible = pipeI.visible = pIn > 0.01;
    hanger.position.set(0, PY, 0.4 + pz); rod.position.set(0, PY + RP + 0.2, 0.4 + pz); hanger.visible = rod.visible = pipe.visible;
    setSeal(seals[1], seal); setSeal(seals[0], seal);
    const gunOn = c > 3.9 && c < 7.2;
    GUN.visible = gunOn && mode === 'installed';
    const a = -Math.PI / 2 + Math.PI * 2 * seal, rr = (RP + RSI) / 2;
    GUN.position.set(Math.sin(a) * rr, PY + Math.cos(a) * rr, FACE + 0.02); GUN.rotation.set(-0.35 * Math.cos(a), 0.35 * Math.sin(a), 0);
    const cutting = mode === 'section';
    clipMats.forEach(mm => { mm.clippingPlanes = cutting ? sect : []; });
    tag.visible = !cutting;
    CAPS.visible = cutting; sleeveCap.visible = cutting && sleeve.visible; sleeveCap.position.z = sleeve.position.z;
    pipeCap.visible = false; pipeCap.position.z = pipe.position.z; sealCaps.forEach(g => { g.visible = cutting && seal > 0.99; });
    state.setText(c < 2 ? 'Set the sleeve through the cored hole' : c < 4.2 ? 'Run the pipe through, centred in the sleeve'
      : seal < 1 ? 'Gun the firestop sealant into the annular space at the face' : 'Install exactly as the tested system listing describes');
    lab.depth.visible = cutting; lab.pipe.visible = !cutting; lab.wall.visible = !cutting;
    state.position.copy(cutting ? V(0, PY + 0.13, 0.05) : V(-0.5, 1.6, FACE));
    lab.seal.position.copy(cutting ? V(0, PY + 0.045, FACE + 0.005) : V(0.16, PY + 0.1, FACE + 0.02));
    lab.sleeve.position.copy(cutting ? V(0, PY - 0.05, 0.0) : V(0.16, PY - 0.1, FACE + 0.02));
  };
  const S = {
    camera: { pos: [1.05, 1.3, 1.25], target: [0.0, 0.9, 0], fov: 34 },
    minDistance: 0.08,
    modes: [{ id: 'installed', label: 'Installed' }, { id: 'section', label: 'Section' }],
    setMode(id) { mode = id; t0 = tt; pose(); },
    settle() { const v = VIEWS[mode]; camera.position.copy(v[0]); controls.target.copy(v[1]); },
    phase(t) { tt = t; pose(); },
    update(dt) { tt += dt; pose(); },
    info: {},
  };
  pose();
  return S;
}
