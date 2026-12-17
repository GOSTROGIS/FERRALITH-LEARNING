// HVAC/R Lab: twin screw compressor. Housing cut open down the middle so both helical rotors show.
// Gas enters at the suction end (left), is trapped between the lobes and squeezed toward the discharge end (right).
// phase(t): t turns the male rotor once. The female (6 flutes) turns 4/6 of a turn the other way.
import * as L from '../lab.js';

export default function (ctx) {
  const { THREE, P, scene, renderer } = ctx;
  renderer.localClippingEnabled = true;
  const m = P.mats(), iron = L.castIron();
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const LEN = 0.56, AY = 0.42, CD = 0.084, WRAP = Math.PI * 1.65;

  const lobed = (n, rIn, rOut, concave) => {
    const s = new THREE.Shape();
    for (let i = 0; i <= 240; i++) {
      const a = i / 240 * Math.PI * 2, w = 0.5 + 0.5 * Math.cos(a * n);
      const r = concave ? rOut - (rOut - rIn) * Math.pow(w, 3) : rIn + (rOut - rIn) * Math.pow(w, 0.7);
      const x = r * Math.cos(a), y = r * Math.sin(a); i ? s.lineTo(x, y) : s.moveTo(x, y);
    }
    return s;
  };
  const twisted = (shape, turn, mat) => {
    const g = new THREE.ExtrudeGeometry(shape, { depth: LEN, steps: 90, bevelEnabled: false, curveSegments: 4 });
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i), a = turn * z / LEN, x = p.getX(i), y = p.getY(i);
      p.setXYZ(i, x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z - LEN / 2);
    }
    g.computeVertexNormals();
    g.rotateY(Math.PI / 2);                    // rotor axis along x
    const mesh = new THREE.Mesh(g, mat); mesh.castShadow = true;
    const grp = new THREE.Group(); grp.add(mesh);
    return grp;
  };
  const male = twisted(lobed(4, 0.048, 0.078, false), WRAP, new THREE.MeshPhysicalMaterial({ color: 0xc8ccd2, metalness: 0.95, roughness: 0.22, clearcoat: 0.3 }));
  male.position.set(0, AY + CD / 2 + 0.002, 0); scene.add(male);
  const female = twisted(lobed(6, 0.044, 0.07, true), -WRAP * 4 / 6, new THREE.MeshPhysicalMaterial({ color: 0xd9a400, metalness: 0.75, roughness: 0.28, clearcoat: 0.3 }));
  female.position.set(0, AY - CD / 2 - 0.002, 0); scene.add(female);
  [male, female].forEach(r => { const sh = P.cyl(0.016, LEN + 0.24, m.chrome, 20); sh.rotation.z = Math.PI / 2; sh.position.copy(r.position); scene.add(sh); });

  // housing: two overlapping bores in a block, cut open at the front
  const hs = new THREE.Shape(); hs.moveTo(-0.13, -0.17); hs.lineTo(0.13, -0.17); hs.lineTo(0.13, 0.17); hs.lineTo(-0.13, 0.17); hs.closePath();
  const bore = new THREE.Path(); bore.absarc(0, CD / 2, 0.082, Math.PI * 1.25, Math.PI * 1.75 + Math.PI * 2, false);
  hs.holes.push((() => { const h = new THREE.Path(); const pts = []; for (let i = 0; i <= 120; i++) { const a = i / 120 * Math.PI * 2; pts.push([0.083 * Math.cos(a), 0.083 * Math.sin(a) + CD / 2 + 0.002]); }
    // a figure 8 made of two circles joined at the cusps
    const top = [], bot = [];
    for (let i = 0; i <= 90; i++) { const a = -0.55 + (Math.PI + 1.1) * i / 90; top.push([0.083 * Math.cos(a), CD / 2 + 0.002 + 0.083 * Math.sin(a)]); }
    for (let i = 0; i <= 90; i++) { const a = Math.PI - 0.6 + (Math.PI + 1.2) * i / 90; bot.push([0.076 * Math.cos(a), -CD / 2 - 0.002 + 0.076 * Math.sin(a)]); }
    h.moveTo(...top[0]); top.slice(1).forEach(q => h.lineTo(...q)); bot.forEach(q => h.lineTo(...q)); h.closePath(); return h; })());
  const hg = new THREE.ExtrudeGeometry(hs, { depth: LEN, bevelEnabled: false, curveSegments: 8 }); hg.translate(0, 0, -LEN / 2); hg.rotateY(Math.PI / 2); hg.translate(0, AY, 0);
  scene.add(L.cutaway(hg, iron));
  [-1, 1].forEach(sd => { const capG = new THREE.BoxGeometry(0.03, 0.36, 0.28); capG.translate(sd * (LEN / 2 + 0.015), AY, 0); scene.add(L.cutaway(capG, iron)); });
  const footG = new THREE.BoxGeometry(LEN + 0.1, 0.06, 0.3); footG.translate(0, 0.2, 0); scene.add(L.cutaway(footG, iron));
  const slide = P.box(0.2, 0.026, 0.06, new THREE.MeshStandardMaterial({ color: 0xffbc00, metalness: 0.5, roughness: 0.35 }), 0.004); slide.position.set(0.14, AY - 0.003, -0.07); scene.add(slide);
  const drv = L.motor(0.3, 0.13, ['MOTOR', '460 V 3 PH']); drv.position.set(-LEN / 2 - 0.26, AY + CD / 2, -0.05); scene.add(drv);

  scene.add(L.pipeRun([V(-0.2, 0.86, -0.05), V(-0.2, AY + 0.17, -0.05)], false, 0.04));
  scene.add(L.pipeRun([V(0.2, AY - 0.17, -0.05), V(0.2, 0.12, -0.05), V(0.62, 0.12, -0.05)], true, 0.034));

  // gas riding the lobes: blue at the suction end, red at the discharge end
  const streams = [];
  [[male, 0.07, 1], [female, 0.064, -4 / 6]].forEach(([rot, rad, dir]) => {
    for (let k = 0; k < 4; k++) {
      const pts = [], fs = [];
      for (let i = 0; i <= 24; i++) {
        const x = -LEN / 2 + LEN * i / 24, a = k * Math.PI / 2 + dir * WRAP * (i / 24) + Math.PI / 2;
        pts.push(V(x, rot.position.y + rad * Math.sin(a), rad * Math.cos(a) * 0.4 + 0.02)); fs.push(i < 8 ? 0 : (i - 8) / 16);
      }
      const st = L.stream(pts, { fs, n: 14, size: 0.008, speed: 0.12 }); scene.add(st); streams.push(st);
    }
  });

  ctx.label('Suction (low)', V(-0.2, 0.86, 0), { cls: 'lo' });
  ctx.label('Discharge (high)', V(0.5, 0.18, 0), { cls: 'hi' });
  ctx.label('Male rotor (4 lobes)', V(-0.1, AY + 0.13, 0.05));
  ctx.label('Female rotor (6 flutes)', V(-0.12, AY - 0.13, 0.05));
  ctx.label('Slide valve (capacity)', V(0.2, AY - 0.01, -0.02));
  ctx.label('Motor', V(-LEN / 2 - 0.26, AY + 0.2, 0));

  const phase = t => { male.rotation.x = -t * Math.PI * 2; female.rotation.x = t * Math.PI * 2 * 4 / 6; };
  phase(0.1);
  return {
    camera: { pos: [0.55, 0.85, 1.35], target: [-0.04, 0.42, 0], fov: 38 },
    phase,
    update(dt) { streams.forEach(s => s.userData.update(dt, true)); },
    info: {},
  };
}
