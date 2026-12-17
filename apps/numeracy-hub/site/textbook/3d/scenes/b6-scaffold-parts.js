// An end frame scaffold, full scale in metres, erected in order so each part can be seen going on.
// Base plates on mudsills with screw jacks to level it, welded end frames, cross braces held on their studs by gravity
// clips, coupling pins joining the second lift to the first, planks for the working platform, then the guardrail, midrail
// and toe boards, outriggers to widen the base, a tie back to the building, and an inspection tag at the access point.
// Sizes are a typical 1.52 m (5 ft) frame on a 2.13 m (7 ft) bay, with the top rail at 1.07 m and midrail at 0.53 m.
import * as M from '../mech.js';

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const ease = x => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));

  const ground = P.box(9, 0.1, 7, new THREE.MeshStandardMaterial({ color: 0x8a8378, roughness: 1 }), 0.02); ground.position.set(1, -0.05, 0.8); scene.add(ground);
  const L = 2.13, W = 1.52, H = 1.52, TR = 0.024;                     // bay length, frame width, frame height, tube radius
  const WALL = W + 0.4;
  const bld = P.box(9, 6, 0.3, new THREE.MeshStandardMaterial({ color: 0xc9b9a0, roughness: 0.9 }), 0.01); bld.position.set(1, 3, WALL + 0.15); scene.add(bld);
  for (let i = 0; i < 26; i++) { const ln = P.box(9, 0.01, 0.005, new THREE.MeshStandardMaterial({ color: 0xa8967c }), 0.001); ln.position.set(1, 0.2 + i * 0.22, WALL - 0.003); scene.add(ln); }

  const frameRed = new THREE.MeshPhysicalMaterial({ color: 0xd2181f, metalness: 0.3, roughness: 0.42, clearcoat: 0.5 });
  const galv = new THREE.MeshPhysicalMaterial({ color: 0xb8bec4, metalness: 0.85, roughness: 0.38 });
  const yellow = new THREE.MeshPhysicalMaterial({ color: 0xffbc00, roughness: 0.45, clearcoat: 0.4 });
  const wood = M.wood();
  const tube = (a, b, r = TR, mat = frameRed) => { const d = b.clone().sub(a), t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 16), mat); t.position.copy(a).add(b).multiplyScalar(0.5); t.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); t.castShadow = true; return t; };
  const steps = [];                                                  // erection order: [start time, objects, name]
  const step = (t, name, ...objs) => { objs.forEach(o => { o.userData.home = o.position.clone(); scene.add(o); }); steps.push({ t, name, objs }); };

  // ---------------------------------------------------------------- base: mudsills, plates, screw jacks
  const JY = 0.22;                                                   // jack height to the frame foot
  const legs = []; for (const x of [0, L]) for (const z of [0, W]) legs.push([x, z]);
  const sills = [0, W].map(z => { const s = P.box(L + 0.7, 0.05, 0.25, wood, 0.004); s.position.set(L / 2, 0.025, z); return s; });
  const jacks = legs.map(([x, z]) => {
    const g = new THREE.Group(); g.position.set(x, 0.05, z);
    const plate = P.box(0.15, 0.008, 0.15, galv, 0.002); plate.position.y = 0.004; g.add(plate);
    const rod = P.cyl(0.017, JY - 0.01, galv, 16); rod.position.y = (JY - 0.01) / 2 + 0.008; g.add(rod);
    for (let i = 0; i < 12; i++) { const th = new THREE.Mesh(new THREE.TorusGeometry(0.0172, 0.0025, 6, 20), galv); th.rotation.x = Math.PI / 2; th.position.y = 0.02 + i * 0.013; g.add(th); }
    const nut = new THREE.Group(); nut.position.y = JY - 0.05; g.add(nut);
    nut.add(P.cyl(0.035, 0.025, galv, 6));
    [-1, 1].forEach(s => { const h = P.box(0.12, 0.012, 0.012, galv, 0.002); h.position.x = s * 0.06; h.rotation.y = s * 0.5; nut.add(h); });
    return g;
  });
  step(0, 'screw jack and base plate on mudsills', ...sills, ...jacks);

  // ---------------------------------------------------------------- end frames, braces, pins
  const endFrame = (x, y0) => {
    const g = new THREE.Group(); g.position.set(x, y0, 0);
    [0, W].forEach(z => g.add(tube(V(0, 0, z), V(0, H, z))));
    [0.04, 0.42, 0.8, 1.18].forEach(y => g.add(tube(V(0, y, 0.0), V(0, y, W), 0.016)));
    g.add(tube(V(0, H - 0.04, 0), V(0, H - 0.04, W)));
    [0, W].forEach((z, i) => g.add(tube(V(0, H - 0.04, z), V(0, H - 0.32, i ? W - 0.28 : 0.28), 0.013)));   // corner gussets
    [0.2, 1.3].forEach(y => [0, W].forEach(z => { const stud = P.cyl(0.008, 0.06, galv, 10); stud.rotation.x = Math.PI / 2; stud.position.set(0, y, z + (z ? 0.035 : -0.035)); g.add(stud); }));
    return g;
  };
  const braces = (y0, side) => {
    const g = new THREE.Group(); const z = side ? W + 0.06 : -0.06;
    g.add(tube(V(0, y0 + 0.2, z), V(L, y0 + 1.3, z), 0.014, galv), tube(V(0, y0 + 1.3, z + (side ? 0.01 : -0.01)), V(L, y0 + 0.2, z + (side ? 0.01 : -0.01)), 0.014, galv));
    const pivot = P.cyl(0.012, 0.03, galv, 10); pivot.rotation.x = Math.PI / 2; pivot.position.set(L / 2, y0 + 0.75, z); g.add(pivot);
    [[0, 0.2], [0, 1.3], [L, 0.2], [L, 1.3]].forEach(([x, y]) => { const clip = P.box(0.04, 0.05, 0.02, yellow, 0.004); clip.position.set(x, y0 + y + 0.03, z + (side ? 0.02 : -0.02)); clip.rotation.z = 0.5; g.add(clip); });
    return g;
  };
  const y1 = JY + 0.05, y2 = y1 + H;
  step(1.0, 'end frames', endFrame(0, y1), endFrame(L, y1));
  step(2.0, 'cross braces with clips', braces(y1, 0), braces(y1, 1));
  const pins = legs.map(([x, z]) => { const g = new THREE.Group(); g.position.set(x, y2, z); g.add(P.cyl(TR * 0.8, 0.22, galv, 16)); const col = new THREE.Mesh(new THREE.TorusGeometry(TR + 0.002, 0.006, 8, 20), galv); col.rotation.x = Math.PI / 2; g.add(col); return g; });
  step(3.0, 'coupling pins join the frames', ...pins);
  step(3.6, 'second lift', endFrame(0, y2), endFrame(L, y2));
  step(4.4, 'cross braces with clips', braces(y2, 0), braces(y2, 1));

  // ---------------------------------------------------------------- platform and edge protection
  const top = y2 + H;
  const planks = [0.08, 0.36, 0.64, 0.92, 1.2].map(z => { const p = P.box(L + 0.3, 0.05, 0.25, wood, 0.006); p.position.set(L / 2, top + 0.025, z + 0.12); return p; });
  step(5.2, 'platform or planks', ...planks);
  const posts = legs.map(([x, z]) => { const g = new THREE.Group(); g.position.set(x, top, z); g.add(tube(V(0, 0, 0), V(0, 1.1, 0), TR * 0.9, galv)); return g; });
  const rails = [];
  [1.07, 0.53].forEach(h => {
    [0, W].forEach(z => rails.push(tube(V(0, top + h, z), V(L, top + h, z), 0.02, galv)));
    [0, L].forEach(x => rails.push(tube(V(x, top + h, 0), V(x, top + h, W), 0.02, galv)));
  });
  step(6.0, 'guardrail and midrail', ...posts, ...rails);
  const toes = [];
  [0, W].forEach(z => { const t = P.box(L, 0.1, 0.025, wood, 0.003); t.position.set(L / 2, top + 0.1, z + (z ? -0.03 : 0.03)); toes.push(t); });
  [0, L].forEach(x => { const t = P.box(0.025, 0.1, W, wood, 0.003); t.position.set(x + (x ? -0.03 : 0.03), top + 0.1, W / 2); toes.push(t); });
  step(6.8, 'toe board', ...toes);

  // ---------------------------------------------------------------- outriggers, tie back, tag
  const outs = [0, L].map(x => {
    const g = new THREE.Group(); g.position.set(x, 0, 0);
    g.add(tube(V(0, y1 + 0.55, -0.02), V(0, JY + 0.05, -1.0), 0.02, galv));
    g.add(tube(V(0, y1 + 0.05, -0.02), V(0, JY + 0.05, -1.0), 0.018, galv));
    const j = P.cyl(0.017, JY, galv, 12); j.position.set(0, 0.05 + JY / 2, -1.0); g.add(j);
    const pl = P.box(0.15, 0.008, 0.15, galv, 0.002); pl.position.set(0, 0.054, -1.0); g.add(pl);
    const s = P.box(0.3, 0.05, 0.25, wood, 0.004); s.position.set(0, 0.025, -1.0); g.add(s);
    return g;
  });
  step(7.6, 'outrigger', ...outs);
  const tie = new THREE.Group();
  tie.add(tube(V(L / 2, y2 + 1.1, W), V(L / 2, y2 + 1.1, WALL), 0.02, galv));
  tie.add(tube(V(0, y2 + 1.1, W), V(L, y2 + 1.1, W), 0.02, galv));
  const anchor = P.box(0.12, 0.12, 0.02, galv, 0.003); anchor.position.set(L / 2, y2 + 1.1, WALL - 0.01); tie.add(anchor);
  step(8.4, 'tie back to the structure', tie);
  const tagG = new THREE.Group(); tagG.position.set(0, y1 + 1.3, -0.04);
  const tagC = document.createElement('canvas'); tagC.width = 256; tagC.height = 384; { const g = tagC.getContext('2d'); const css = h => new THREE.Color(h).getStyle(); g.fillStyle = css(0x1d5e2c); g.fillRect(0, 0, 256, 384); g.fillStyle = css(0xffffff); g.font = 'bold 54px Archivo, Arial, sans-serif'; g.textAlign = 'center'; g.fillText('SAFE', 128, 130); g.fillText('FOR USE', 128, 200); g.font = 'bold 28px Archivo, Arial, sans-serif'; g.fillText('inspected', 128, 290); }
  const tagT = new THREE.CanvasTexture(tagC); tagT.colorSpace = THREE.SRGBColorSpace;
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.18), new THREE.MeshStandardMaterial({ map: tagT, roughness: 0.6, side: THREE.DoubleSide })); tag.rotation.y = -Math.PI / 2; tag.position.x = -0.04; tagG.add(tag);
  step(9.0, 'inspection tag at the access point', tagG);

  // ---------------------------------------------------------------- labels that light up as each part goes on
  const Lb = (t, p, cls) => ctx.label(t, V(...p), cls ? { cls } : {});
  const labs = [
    [0, Lb('screw jack and base plate', [L + 0.12, 0.2, W - 0.1])],
    [1.0, Lb('end frame', [L + 0.05, y1 + 0.9, -0.05])],
    [2.0, Lb('cross braces with clips', [L / 2, y1 + 0.3, -0.1])],
    [3.0, Lb('coupling pins join frames', [L + 0.1, y2 + 0.05, W])],
    [5.2, Lb('platform or planks', [L / 2 + 0.5, top + 0.1, 0.3])],
    [6.0, Lb('guardrail and midrail', [L / 2, top + 1.07, -0.02])],
    [6.8, Lb('toe board', [0.4, top + 0.12, -0.04])],
    [7.6, Lb('outrigger', [L, 0.5, -0.8])],
    [8.4, Lb('tie back', [L / 2, y2 + 1.2, W + 0.25])],
    [9.0, Lb('inspection tag', [-0.1, y1 + 1.45, -0.05])],
  ];
  const now = Lb('', [-1.2, top + 1.6, 0], 'hi');

  let tt = 0;
  const pose = () => {
    const c = (tt + 7.2) % 13;                                       // a still lands with the scaffold complete
    let cur = steps[0].name;
    for (const s of steps) {
      const k = ease((c - s.t) / 0.7);
      s.objs.forEach(o => { o.visible = c >= s.t; o.position.copy(o.userData.home).add(V(0, 0.8 * (1 - k), 0)); });
      if (c >= s.t) cur = s.name;
    }
    labs.forEach(([t, l]) => (l.visible = c >= t + 0.4));
    now.setText(c < 10 ? `Now: ${cur}` : 'Complete: inspected and tagged before use');
  };
  return {
    camera: { pos: [-5.8, 5.0, -8.0], target: [1.0, 2.5, 0.6], fov: 34 },
    minDistance: 1,
    phase(t) { tt = t; pose(); },
    update(dt) { tt += dt; pose(); },
    info: {},
  };
}
