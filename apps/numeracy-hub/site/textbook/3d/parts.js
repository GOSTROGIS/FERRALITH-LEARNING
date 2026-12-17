// Ferralith Learning textbook: procedural HVAC/R parts with physically based materials.
// Units are metres. Every builder returns a THREE.Group, plus named anchor points where useful.
// Texture colours are numbers (0xRRGGBB) turned into canvas colours by css(), since they paint
// metal and paint surfaces inside the 3D scene, not page UI.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const css = (n, a = 1) => { const c = new THREE.Color(n); return `${'rgb'}a(${c.r * 255 | 0},${c.g * 255 | 0},${c.b * 255 | 0},${a})`; };
const grey = (v, a) => css((v << 16) | (v << 8) | v, a);
export const INK = { paper: 0xfbfbf8, ink: 0x1b1b1b, mid: 0x555555, plate: 0xd9dcdf, label: 0xf3f1ea, blue: 0x173c8f, red: 0xb3171d, green: 0x1d5e2c };

// ---------------------------------------------------------------- textures
function canvasTex(w, h, draw, srgb = false, repeat = [1, 1]) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

const TEX = {};
function brushed() {   // fine streaks: roughness variation for drawn tube and sheet metal
  return TEX.brushed ||= canvasTex(512, 64, (g, w, h) => {
    g.fillStyle = grey(138, 1); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      const y = rnd() * h, v = 110 + rnd() * 70 | 0;
      g.strokeStyle = grey(v, 0.25 + rnd() * 0.35);
      g.lineWidth = 0.4 + rnd();
      g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + (rnd() - 0.5) * 2); g.stroke();
    }
  }, false, [6, 1]);
}
function speckle() {   // paint orange peel and foam pores: bump map
  return TEX.speckle ||= canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = grey(128, 1); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) {
      g.fillStyle = grey(90 + rnd() * 80 | 0, 0.5);
      g.beginPath(); g.arc(rnd() * w, rnd() * h, 0.5 + rnd() * 1.8, 0, 7); g.fill();
    }
  }, false, [4, 4]);
}

// ---------------------------------------------------------------- materials
export const M = {};
function phys(o) { return new THREE.MeshPhysicalMaterial(o); }
export function mats() {
  if (M.copper) return M;
  M.copper = phys({ color: 0xc9804f, metalness: 1, roughness: 0.3, roughnessMap: brushed(), clearcoat: 0.15, clearcoatRoughness: 0.4 });
  M.copperWarm = phys({ color: 0xb06a3e, metalness: 1, roughness: 0.38, roughnessMap: brushed() });
  M.braze = phys({ color: 0xd8c08a, metalness: 1, roughness: 0.45 });
  M.brass = phys({ color: 0xd3a84f, metalness: 1, roughness: 0.28, clearcoat: 0.2 });
  M.chrome = phys({ color: 0xe8ecef, metalness: 1, roughness: 0.12 });
  M.steel = phys({ color: 0xb9bec4, metalness: 1, roughness: 0.32, roughnessMap: brushed() });
  M.galv = phys({ color: 0xc3c8cc, metalness: 0.85, roughness: 0.42, roughnessMap: brushed() });
  M.alu = phys({ color: 0xd4d8dc, metalness: 0.95, roughness: 0.3 });
  M.fin = new THREE.MeshStandardMaterial({ color: 0xc8ccd0, metalness: 0.9, roughness: 0.38, side: THREE.DoubleSide });
  M.compPaint = phys({ color: 0x23262b, metalness: 0.25, roughness: 0.42, bumpMap: speckle(), bumpScale: 0.6, clearcoat: 0.6, clearcoatRoughness: 0.3 });
  M.cabinet = phys({ color: 0xe4e1da, metalness: 0.1, roughness: 0.5, bumpMap: speckle(), bumpScale: 0.3, clearcoat: 0.4 });
  M.charcoal = phys({ color: 0x3b3f45, metalness: 0.2, roughness: 0.55, bumpMap: speckle(), bumpScale: 0.3 });
  M.blueCan = phys({ color: 0x1f4f9a, metalness: 0.35, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.15 });
  M.redPaint = phys({ color: 0xb3171d, metalness: 0.2, roughness: 0.4, clearcoat: 0.7 });
  M.bluePaint = phys({ color: 0x173c8f, metalness: 0.2, roughness: 0.4, clearcoat: 0.7 });
  M.greenPaint = phys({ color: 0x2f6b3a, metalness: 0.2, roughness: 0.45, clearcoat: 0.5 });
  M.yellowPaint = phys({ color: 0xf0b400, metalness: 0.15, roughness: 0.45, clearcoat: 0.5 });
  M.rubber = new THREE.MeshStandardMaterial({ color: 0x18191b, roughness: 0.85, metalness: 0 });
  M.foam = new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: 0.95, metalness: 0, bumpMap: speckle(), bumpScale: 1.5 });
  M.plastic = phys({ color: 0x2a2c30, roughness: 0.5, metalness: 0, clearcoat: 0.3 });
  M.whitePlastic = phys({ color: 0xf1f0ec, roughness: 0.45, metalness: 0, clearcoat: 0.3 });
  M.board = phys({ color: 0x5b4636, roughness: 0.7, metalness: 0 });
  M.glass = phys({ color: 0xffffff, metalness: 0, roughness: 0.05, transmission: 0.95, thickness: 0.004, ior: 1.5, transparent: true });
  M.pipeGlass = phys({ color: 0xd99a6c, metalness: 0.2, roughness: 0.15, transmission: 0.7, thickness: 0.002, ior: 1.4, transparent: true, opacity: 0.42, depthWrite: false, clearcoat: 1 });
  M.wire = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 1, roughness: 0.35 });
  return M;
}

// refrigerant state colours shared with the 2D figures
export const STATE = {
  hg: { color: 0xff4a2e, label: 'High pressure vapour (hot gas)' },
  hc: { color: 0xe8342a, label: 'Condensing: high pressure vapour and liquid' },
  hl: { color: 0xc0101c, label: 'High pressure liquid' },
  mix: { color: 0x2a5ee8, label: 'Low pressure liquid and flash gas' },
  lv: { color: 0x2fb2ff, label: 'Low pressure vapour' },
};

// ---------------------------------------------------------------- pipe work
// A path through corner points with real bend radii, the way tube is bent on site.
export function bentPath(points, radius = 0.06) {
  const pts = points.map(p => (p.isVector3 ? p : V(...p)));
  const path = new THREE.CurvePath();
  let cur = pts[0].clone();
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i], next = pts[i + 1];
    if (!next) { path.add(new THREE.LineCurve3(cur, a)); break; }
    const din = a.clone().sub(pts[i - 1]).normalize();
    const dout = next.clone().sub(a).normalize();
    const lin = a.distanceTo(pts[i - 1]), lout = next.distanceTo(a);
    const r = Math.min(radius, lin * 0.45, lout * 0.45);
    const p1 = a.clone().addScaledVector(din, -r);
    const p2 = a.clone().addScaledVector(dout, r);
    if (cur.distanceTo(p1) > 1e-5) path.add(new THREE.LineCurve3(cur, p1));
    path.add(new THREE.QuadraticBezierCurve3(p1, a.clone(), p2));
    cur = p2;
  }
  return path;
}

export function tube(points, r = 0.011, mat, opts = {}) {
  const m = mats();
  const curve = points.isCurve || points.curves ? points : bentPath(points, opts.bend ?? Math.max(r * 4.5, 0.035));
  const len = curve.getLength();
  const geo = new THREE.TubeGeometry(curve, Math.max(24, Math.ceil(len * 90)), r, opts.radial || 18, false);
  const mesh = new THREE.Mesh(geo, mat || m.copper);
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.userData.curve = curve; mesh.userData.r = r;
  return mesh;
}

// Armaflex style closed cell insulation over a run of tube.
export function insulate(curve, r, from = 0) {
  if (from > 0) curve = new THREE.CatmullRomCurve3(Array.from({ length: 200 }, (_, i) => curve.getPointAt(from + (1 - from) * i / 199)));
  const geo = new THREE.TubeGeometry(curve, Math.ceil(curve.getLength() * 60) + 8, r * 2.3, 20, false);
  const mesh = new THREE.Mesh(geo, mats().foam);
  mesh.castShadow = true;
  return mesh;
}

// A brazed socket joint: the fitting shoulder with a fillet of filler at the face.
export function joint(pos, dir, r = 0.011, mat) {
  const g = new THREE.Group();
  const s = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.28, r * 1.28, r * 2.4, 24), mat || mats().copperWarm);
  const f = new THREE.Mesh(new THREE.TorusGeometry(r * 1.14, r * 0.2, 10, 28), mats().braze);
  f.rotation.x = Math.PI / 2; f.position.y = r * 1.2;
  g.add(s, f);
  g.position.copy(pos);
  g.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());
  s.castShadow = true;
  return g;
}

export function lathe(profile, mat, seg = 48) {
  const mesh = new THREE.Mesh(new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), seg), mat);
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}

export function box(w, h, d, mat, r = 0.004) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat);
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}

export function cyl(r, h, mat, seg = 32) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat);
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}

export function hexNut(r, h, mat) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 6), mat || mats().brass);
  mesh.castShadow = true;
  return mesh;
}

// ---------------------------------------------------------------- labels and decals
export function decal(w, h, draw, pxPerM = 1600) {
  const tex = canvasTex(Math.round(w * pxPerM), Math.round(h * pxPerM), draw, true);
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  const mat = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.5, metalness: 0, clearcoat: 0.4, transparent: true });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
}

export function nameplate(lines, w = 0.11, h = 0.06) {
  return decal(w, h, (g, W, H) => {
    g.fillStyle = css(INK.plate); g.fillRect(0, 0, W, H);
    g.strokeStyle = css(INK.mid); g.lineWidth = 4; g.strokeRect(6, 6, W - 12, H - 12);
    g.fillStyle = css(INK.ink);
    lines.forEach((l, i) => {
      g.font = (i ? '' : 'bold ') + Math.round(H / (lines.length + 1.6)) + 'px Arial';
      g.fillText(l, 16, (i + 1.15) * H / (lines.length + 0.6));
    });
  }, 3200);
}

// ---------------------------------------------------------------- compressor
// Hermetic reciprocating compressor: welded shell, terminal box, suction and discharge stubs,
// process tube and rubber grommeted feet. Anchors in local space: suction, discharge.
export function hermeticCompressor({ h = 0.36, r = 0.14 } = {}) {
  const m = mats();
  const g = new THREE.Group();
  const k = r;
  const prof = [[0, 0.02], [k * 0.7, 0.025], [k * 0.95, 0.05], [k, 0.09], [k, h * 0.52], [k * 1.03, h * 0.53], [k * 1.03, h * 0.55], [k, h * 0.56],
    [k, h * 0.78], [k * 0.93, h * 0.9], [k * 0.72, h * 0.97], [k * 0.38, h * 1.0], [0, h * 1.01]];
  g.add(lathe(prof, m.compPaint, 64));
  const plate = box(r * 2.5, 0.012, r * 2.3, m.charcoal, 0.004); plate.position.y = 0.03; g.add(plate);
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const grom = cyl(0.018, 0.02, m.rubber, 20); grom.position.set(x * r * 1.05, 0.012, z * r * 0.95); g.add(grom);
    const bolt = cyl(0.007, 0.05, m.steel, 12); bolt.position.set(x * r * 1.05, 0.03, z * r * 0.95); g.add(bolt);
  }
  const tb = box(0.08, 0.07, 0.05, m.charcoal, 0.006); tb.position.set(0, h * 0.62, r + 0.012); g.add(tb);
  const lid = box(0.084, 0.074, 0.008, m.plastic, 0.003); lid.position.set(0, h * 0.62, r + 0.04); g.add(lid);
  g.add(tube([[0.02, h * 0.6, r + 0.045], [0.06, h * 0.55, r + 0.08], [0.1, h * 0.2, r + 0.1], [0.14, 0.04, r + 0.16]], 0.006, m.plastic));
  const sStub = cyl(0.014, 0.06, m.copper, 24); sStub.rotation.z = Math.PI / 2; sStub.position.set(-r - 0.02, h * 0.42, 0); g.add(sStub);
  const dStub = cyl(0.009, 0.05, m.copper, 20); dStub.position.set(r * 0.4, h * 1.0, -r * 0.3); g.add(dStub);
  const proc = cyl(0.006, 0.05, m.copper, 16); proc.position.set(-r * 0.35, h * 1.0, r * 0.35); g.add(proc);
  const crimp = box(0.014, 0.012, 0.004, m.copper, 0.002); crimp.position.set(-r * 0.35, h * 1.03, r * 0.35); g.add(crimp);
  const np = nameplate(['HERMETIC COMPRESSOR', 'R-134a  208-230 V 1 Ph', 'RLA 6.8  LRA 38'], 0.1, 0.05);
  np.position.set(-r * 0.7, h * 0.33, r * 0.72); np.rotation.y = -0.77; g.add(np);
  g.userData.anchors = { suction: V(-r - 0.05, h * 0.42, 0), discharge: V(r * 0.4, h * 1.025, -r * 0.3) };
  return g;
}

// ---------------------------------------------------------------- coils
// Plate fin coil: aluminium fins on copper hairpins with return bends, galvanized end plates.
// Faces +z, sits on y = 0, centred on x. userData.circuit lists the refrigerant path in local space.
export function finCoil({ w = 0.8, h = 0.5, d = 0.07, rows = 2, passes = 10, fpi = 12, tubeR = 0.0048 } = {}) {
  const m = mats();
  const g = new THREE.Group();
  const pitch = 0.0254 / fpi;
  const n = Math.floor(w / pitch);
  const fins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.00025, h, d), m.fin, n);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < n; i++) { dummy.position.set(-w / 2 + (i + 0.5) * pitch, h / 2, 0); dummy.updateMatrix(); fins.setMatrixAt(i, dummy.matrix); }
  fins.castShadow = true; fins.receiveShadow = true;
  g.add(fins);
  const faceMat = new THREE.MeshStandardMaterial({ color: 0xb8bec4, metalness: 0.8, roughness: 0.45, transparent: true, opacity: 0.3 });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), faceMat);
  face.position.set(0, h / 2, d / 2 + 0.0005); g.add(face);
  const back = face.clone(); back.position.z = -d / 2 - 0.0005; back.rotation.y = Math.PI; g.add(back);
  for (const s of [-1, 1]) {
    const p = box(0.0025, h + 0.02, d + 0.016, m.galv, 0.001); p.position.set(s * (w / 2 + 0.008), h / 2, 0); g.add(p);
    const fl = box(0.018, h + 0.02, 0.0025, m.galv, 0.001); fl.position.set(s * (w / 2 + 0.016), h / 2, d / 2 + 0.007); g.add(fl);
  }
  const top = box(w + 0.04, 0.0025, d + 0.016, m.galv, 0.001); top.position.set(0, h + 0.012, 0); g.add(top);
  const bot = top.clone(); bot.position.y = -0.008; g.add(bot);
  const span = h / passes;
  const zr = rows === 1 ? [0] : Array.from({ length: rows }, (_, i) => -d / 2 + d * (i + 0.5) / rows);
  const ys = Array.from({ length: passes }, (_, i) => span * (i + 0.5));
  const L = w + 0.05;
  const circuit = [];
  let dir = -1;                                  // first pass runs from the right end to the left end
  zr.forEach((z, zi) => {
    const order = zi % 2 ? [...ys] : [...ys].reverse();   // row 1 top to bottom, row 2 bottom to top
    order.forEach((y, i) => {
      const t = cyl(tubeR, L, m.copper, 14); t.rotation.z = Math.PI / 2; t.position.set(0, y, z); g.add(t);
      const xa = -dir * L / 2, xb = dir * L / 2;
      circuit.push(V(xa, y, z), V(xb, y, z));
      if (i < order.length - 1) {
        const y2 = order[i + 1];
        const bend = new THREE.Mesh(new THREE.TorusGeometry(Math.abs(y2 - y) / 2, tubeR, 10, 20, Math.PI), m.copperWarm);
        bend.position.set(xb, (y + y2) / 2, z);
        bend.rotation.z = xb > 0 ? -Math.PI / 2 : Math.PI / 2;
        bend.castShadow = true;
        g.add(bend);
      }
      dir = -dir;
    });
    if (zi < zr.length - 1) {                    // crossover to the next row at the same end
      const last = circuit[circuit.length - 1];
      const z2 = zr[zi + 1];
      const s = Math.sign(last.x), e = Math.abs(z2 - z) / 2;
      g.add(tube([[last.x, last.y, z], [last.x + s * e, last.y, z], [last.x + s * e, last.y, z2], [last.x, last.y, z2]], tubeR, m.copperWarm, { bend: e * 0.95 }));
    }
  });
  g.userData.circuit = circuit;
  g.userData.inlet = circuit[0].clone();
  g.userData.outlet = circuit[circuit.length - 1].clone();
  g.userData.size = { w, h, d };
  return g;
}

// ---------------------------------------------------------------- fans
export function propFan({ r = 0.2, blades = 4, pitch = 0.42, mat } = {}) {
  const m = mats();
  const g = new THREE.Group();
  const hub = lathe([[0, -0.03], [0.045, -0.03], [0.05, -0.02], [0.05, 0.02], [0.03, 0.035], [0, 0.04]], m.alu, 32);
  hub.rotation.x = Math.PI / 2; g.add(hub);
  const shape = new THREE.Shape();
  shape.moveTo(0.04, -0.03);
  shape.bezierCurveTo(r * 0.45, -r * 0.32, r * 0.9, -r * 0.28, r, -0.02);
  shape.bezierCurveTo(r * 1.02, r * 0.16, r * 0.7, r * 0.3, r * 0.42, r * 0.22);
  shape.bezierCurveTo(r * 0.25, r * 0.16, 0.06, 0.06, 0.04, 0.03);
  const bgeo = new THREE.ExtrudeGeometry(shape, { depth: 0.0025, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.0015, bevelSegments: 2, curveSegments: 24 });
  for (let i = 0; i < blades; i++) {
    const b = new THREE.Mesh(bgeo, mat || m.alu);
    const holder = new THREE.Group();
    b.rotation.x = pitch;
    holder.add(b);
    holder.rotation.z = i * Math.PI * 2 / blades;
    b.castShadow = true;
    g.add(holder);
  }
  g.userData.spin = (dt, rpm = 900) => { g.rotation.z -= dt * rpm / 60 * Math.PI * 2; };
  return g;
}

export function fanGuard(r = 0.24) {
  const m = mats();
  const g = new THREE.Group();
  for (let i = 1; i <= 7; i++) g.add(new THREE.Mesh(new THREE.TorusGeometry(r * i / 7, 0.0018, 6, 72), m.wire));
  for (let i = 0; i < 8; i++) { const s = cyl(0.002, r * 2, m.wire, 6); s.rotation.z = i * Math.PI / 8; g.add(s); }
  return g;
}

export function fanMotor(r = 0.06, len = 0.11) {
  const m = mats();
  const g = new THREE.Group();
  const body = cyl(r, len, m.charcoal, 32); body.rotation.x = Math.PI / 2; g.add(body);
  for (let i = 0; i < 12; i++) {
    const rib = box(0.004, 0.006, len * 0.7, m.charcoal, 0.001);
    const a = i / 12 * Math.PI * 2; rib.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); rib.rotation.z = a; g.add(rib);
  }
  const shaft = cyl(0.006, len * 0.5, m.steel, 12); shaft.rotation.x = Math.PI / 2; shaft.position.z = len * 0.7; g.add(shaft);
  return g;
}

// ---------------------------------------------------------------- line components (axis along y unless noted)
export function filterDrier(len = 0.17, r = 0.032) {
  const m = mats();
  const g = new THREE.Group();
  g.add(lathe([[0.0, -len / 2 - 0.03], [0.008, -len / 2 - 0.03], [0.008, -len / 2 - 0.01], [r * 0.6, -len / 2 + 0.004], [r, -len / 2 + 0.02], [r, len / 2 - 0.02], [r * 0.6, len / 2 - 0.004], [0.008, len / 2 + 0.01], [0.008, len / 2 + 0.03], [0, len / 2 + 0.03]], m.blueCan, 40));
  const lab = decal(0.11, 0.05, (gg, W, H) => {
    gg.fillStyle = css(INK.label); gg.fillRect(0, 0, W, H);
    gg.fillStyle = css(INK.blue); gg.font = 'bold ' + (H * 0.3 | 0) + 'px Arial'; gg.fillText('FILTER DRIER', W * 0.06, H * 0.42);
    gg.fillStyle = css(INK.mid); gg.font = (H * 0.2 | 0) + 'px Arial'; gg.fillText('FLOW  →   3/8 ODF', W * 0.06, H * 0.78);
  }, 3000);
  const lw = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.0006, r + 0.0006, 0.1, 40, 1, true, -0.9, 1.8), lab.material);
  g.add(lw);
  return g;
}

export function sightGlass(r = 0.0095) {   // axis along x, window up
  const m = mats();
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.05, 6), m.brass); body.rotation.z = Math.PI / 2; body.castShadow = true; g.add(body);
  const port = cyl(0.016, 0.018, m.brass, 32); port.position.y = 0.03; g.add(port);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.013, 0.003, 10, 32), m.chrome); ring.rotation.x = Math.PI / 2; ring.position.y = 0.04; g.add(ring);
  const win = new THREE.Mesh(new THREE.CircleGeometry(0.011, 32), new THREE.MeshPhysicalMaterial({ color: 0x2f9e57, emissive: 0x0a3a1a, roughness: 0.05, metalness: 0, clearcoat: 1 }));
  win.rotation.x = -Math.PI / 2; win.position.y = 0.0395; g.add(win);
  for (const s of [-1, 1]) { const st = cyl(r, 0.03, m.copper, 16); st.rotation.z = Math.PI / 2; st.position.x = s * 0.038; g.add(st); }
  g.userData.indicator = win;
  return g;
}

export function solenoidValve() {           // axis along x, coil up
  const m = mats();
  const g = new THREE.Group();
  g.add(box(0.06, 0.04, 0.04, m.brass, 0.004));
  const tubeS = cyl(0.011, 0.04, m.steel, 24); tubeS.position.y = 0.04; g.add(tubeS);
  const coil = box(0.055, 0.06, 0.05, m.plastic, 0.006); coil.position.y = 0.07; g.add(coil);
  const nut = hexNut(0.012, 0.01, m.steel); nut.position.y = 0.106; g.add(nut);
  const cond = cyl(0.008, 0.03, m.plastic, 16); cond.rotation.x = Math.PI / 2; cond.position.set(0, 0.07, 0.04); g.add(cond);
  for (const s of [-1, 1]) { const st = cyl(0.0095, 0.03, m.copper, 16); st.rotation.z = Math.PI / 2; st.position.x = s * 0.045; g.add(st); }
  g.userData.coil = coil;
  return g;
}

// Thermostatic expansion valve: inlet from -x, outlet down -y, power head on top.
export function txv() {
  const m = mats();
  const g = new THREE.Group();
  g.add(box(0.05, 0.045, 0.04, m.brass, 0.005));
  const inlet = cyl(0.009, 0.035, m.brass, 20); inlet.rotation.z = Math.PI / 2; inlet.position.x = -0.04; g.add(inlet);
  const nIn = hexNut(0.016, 0.018, m.brass); nIn.rotation.z = Math.PI / 2; nIn.position.x = -0.05; g.add(nIn);
  const outlet = cyl(0.009, 0.035, m.brass, 20); outlet.position.y = -0.04; g.add(outlet);
  const nOut = hexNut(0.016, 0.018, m.brass); nOut.position.y = -0.05; g.add(nOut);
  const neck = cyl(0.013, 0.02, m.brass, 24); neck.position.y = 0.032; g.add(neck);
  const head = lathe([[0, 0.04], [0.03, 0.04], [0.034, 0.046], [0.034, 0.052], [0.026, 0.062], [0.01, 0.066], [0, 0.066]], m.steel, 48);
  g.add(head);
  const adj = box(0.016, 0.016, 0.02, m.brass, 0.002); adj.position.set(0.035, -0.005, 0); adj.rotation.z = Math.PI / 2; g.add(adj);
  const cap = hexNut(0.011, 0.016, m.brass); cap.rotation.z = Math.PI / 2; cap.position.set(0.05, -0.005, 0); g.add(cap);
  const eq = cyl(0.003, 0.03, m.copper, 12); eq.rotation.x = Math.PI / 2; eq.position.set(0, 0, -0.035); g.add(eq);
  g.userData.anchors = { capStart: V(0, 0.066, 0), inlet: V(-0.06, 0, 0), outlet: V(0, -0.06, 0), equalizer: V(0, 0, -0.05) };
  return g;
}

export function bulb() {                    // axis along x
  const m = mats();
  const g = new THREE.Group();
  const b = cyl(0.009, 0.08, m.copperWarm, 20); b.rotation.z = Math.PI / 2; g.add(b);
  for (const s of [-1, 1]) {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.0025, 6, 32), m.steel);
    strap.rotation.y = Math.PI / 2; strap.position.x = s * 0.025; g.add(strap);
  }
  return g;
}

export function receiver(len = 0.36, r = 0.06) {   // horizontal along x
  const m = mats();
  const g = new THREE.Group();
  const prof = [[0, -len / 2 - 0.02], [r * 0.6, -len / 2 - 0.016], [r * 0.92, -len / 2 - 0.004], [r, -len / 2 + 0.02], [r, len / 2 - 0.02], [r * 0.92, len / 2 + 0.004], [r * 0.6, len / 2 + 0.016], [0, len / 2 + 0.02]];
  const shell = lathe(prof, m.charcoal, 48); shell.rotation.z = Math.PI / 2; g.add(shell);
  for (const s of [-1, 1]) { const saddle = box(0.03, 0.05, r * 2.2, m.charcoal, 0.003); saddle.position.set(s * len * 0.3, -r - 0.01, 0); g.add(saddle); }
  const np = nameplate(['RECEIVER', 'MWP 3100 kPa'], 0.08, 0.035);
  np.position.set(0, 0, r + 0.001); g.add(np);
  const kv = box(0.04, 0.035, 0.035, m.brass, 0.004); kv.position.set(len * 0.3, r + 0.03, 0); g.add(kv);
  const stem = cyl(0.008, 0.03, m.brass, 16); stem.position.set(len * 0.3, r + 0.06, 0); g.add(stem);
  const capk = hexNut(0.012, 0.016, m.brass); capk.position.set(len * 0.3, r + 0.08, 0); g.add(capk);
  const inl = cyl(0.009, 0.04, m.copper, 16); inl.position.set(-len * 0.3, r + 0.02, 0); g.add(inl);
  g.userData.anchors = { inlet: V(-len * 0.3, r + 0.04, 0), outlet: V(len * 0.3 + 0.02, r + 0.03, 0) };
  return g;
}

export function servicePort(capMat) {       // points +y
  const m = mats();
  const g = new THREE.Group();
  const body = cyl(0.007, 0.03, m.brass, 16); body.position.y = 0.015; g.add(body);
  const cap = hexNut(0.009, 0.014, capMat || m.brass); cap.position.y = 0.035; g.add(cap);
  return g;
}

// ---------------------------------------------------------------- gauges
// Refrigeration gauge, face toward +z. setValue(kPa gauge) moves the needle.
export function gauge({ kind = 'low', max = kind === 'low' ? 1000 : 3500, r = 0.05, refrigerant = 'R-134a' } = {}) {
  const m = mats();
  const g = new THREE.Group();
  const housing = lathe([[0, -0.018], [r * 1.1, -0.018], [r * 1.12, -0.012], [r * 1.12, 0.008], [r * 1.06, 0.012], [0, 0.012]], kind === 'low' ? m.bluePaint : m.redPaint, 64);
  housing.rotation.x = Math.PI / 2; g.add(housing);
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(r * 1.06, 0.004, 12, 64), m.chrome); bezel.position.z = 0.012; g.add(bezel);
  const a0 = -Math.PI * 0.75, a1 = Math.PI * 0.75;
  const min = kind === 'low' ? -100 : 0;
  const face = decal(r * 2, r * 2, (c, W, H) => {
    const cx = W / 2, cy = H / 2, R = W * 0.46;
    c.fillStyle = css(INK.paper); c.beginPath(); c.arc(cx, cy, W / 2, 0, 7); c.fill();
    c.strokeStyle = css(INK.ink); c.fillStyle = css(INK.ink);
    const steps = kind === 'low' ? 22 : 35;
    for (let i = 0; i <= steps; i++) {
      const v = min + (max - min) * i / steps;
      const a = a0 + (a1 - a0) * i / steps - Math.PI / 2;
      const big = kind === 'low' ? Math.round(v) % 200 === 0 : i % 5 === 0;
      c.lineWidth = big ? 5 : 2;
      c.beginPath(); c.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); c.lineTo(cx + Math.cos(a) * R * (big ? 0.84 : 0.9), cy + Math.sin(a) * R * (big ? 0.84 : 0.9)); c.stroke();
      if (big) { c.font = 'bold ' + (W * 0.055 | 0) + 'px Arial'; c.textAlign = 'center'; c.fillText(String(Math.round(v)), cx + Math.cos(a) * R * 0.7, cy + Math.sin(a) * R * 0.7 + W * 0.02); }
    }
    c.font = 'bold ' + (W * 0.07 | 0) + 'px Arial'; c.textAlign = 'center';
    c.fillStyle = css(kind === 'low' ? INK.blue : INK.red);
    c.fillText(kind === 'low' ? 'LOW  kPa' : 'HIGH  kPa', cx, cy + R * 0.45);
    c.fillStyle = css(INK.mid); c.font = (W * 0.05 | 0) + 'px Arial'; c.fillText(refrigerant, cx, cy + R * 0.62);
  }, 4000);
  face.position.z = 0.0125; g.add(face);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(r * 1.04, 48), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, metalness: 0, transparent: true, opacity: 0.12, clearcoat: 1 })); lens.position.z = 0.016; g.add(lens);
  const needle = new THREE.Group();
  const nd = box(0.0025, r * 0.85, 0.0015, m.redPaint, 0.0006); nd.position.y = r * 0.38; needle.add(nd);
  const pin = cyl(0.004, 0.004, m.charcoal, 16); pin.rotation.x = Math.PI / 2; needle.add(pin);
  needle.position.z = 0.014; g.add(needle);
  g.userData.setValue = v => {
    const f = Math.max(0, Math.min(1, (v - min) / (max - min)));
    needle.rotation.z = -(a0 + (a1 - a0) * f);
  };
  g.userData.setValue(0);
  return g;
}

// ---------------------------------------------------------------- refrigerant flow
// Particles that travel along curves. segs: [{ curve, state, r }]. update(dt) moves them.
export function flow(segs, { speed = 0.35, size = 0.006 } = {}) {
  const g = new THREE.Group();
  const groups = [];
  segs.forEach(sg => {
    const len = sg.curve.getLength();
    const st = STATE[sg.state];
    const liquid = sg.state === 'hl';
    const vapour = sg.state === 'hg' || sg.state === 'lv';
    const twoPhase = sg.state === 'hc' || sg.state === 'mix';
    const spacing = liquid ? 0.011 : vapour ? 0.04 : 0.02;
    const n = Math.max(4, Math.floor(len / spacing));
    const rad = (sg.size || size) * (vapour ? 1.15 : liquid ? 0.85 : 1);
    const mat = new THREE.MeshStandardMaterial({ color: st.color, emissive: st.color, emissiveIntensity: vapour ? 0.9 : 0.55, roughness: 0.4, transparent: vapour, opacity: vapour ? 0.8 : 1 });
    const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(rad, 10, 8), mat, n);
    mesh.frustumCulled = false;
    const offs = Array.from({ length: n }, (_, i) => (i + rnd() * 0.5) / n);
    const jit = Array.from({ length: n }, () => [rnd() - 0.5, rnd() - 0.5]);
    groups.push({ mesh, offs, jit, len, curve: sg.curve, sp: (sg.speed || speed) * (liquid ? 0.45 : vapour ? 1.4 : 0.9), r: sg.r || 0.008 });
    g.add(mesh);
  });
  const d = new THREE.Object3D();
  const tan = new THREE.Vector3(), nrm = new THREE.Vector3(), bin = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(1, 0, 0);
  g.userData.update = dt => {
    groups.forEach(G => {
      for (let i = 0; i < G.offs.length; i++) {
        G.offs[i] = (G.offs[i] + dt * G.sp / G.len) % 1;
        const u = G.offs[i];
        G.curve.getPointAt(u, d.position);
        G.curve.getTangentAt(u, tan);
        nrm.crossVectors(tan, Math.abs(tan.y) > 0.9 ? side : up).normalize();
        bin.crossVectors(tan, nrm);
        d.position.addScaledVector(nrm, G.jit[i][0] * G.r * 0.9).addScaledVector(bin, G.jit[i][1] * G.r * 0.9);
        d.updateMatrix();
        G.mesh.setMatrixAt(i, d.matrix);
      }
      G.mesh.instanceMatrix.needsUpdate = true;
    });
  };
  g.userData.update(0);
  return g;
}

export function polyCurve(points) {
  const path = new THREE.CurvePath();
  for (let i = 1; i < points.length; i++) path.add(new THREE.LineCurve3(points[i - 1].clone(), points[i].clone()));
  return path;
}

// ---------------------------------------------------------------- more parts for split systems
// A curve run backwards, for flow that reverses with the mode (heat pumps).
export class Reversed extends THREE.Curve {
  constructor(c) { super(); this.c = c; }
  getPoint(u, t = new THREE.Vector3()) { return this.c.getPoint(1 - u, t); }
  getPointAt(u, t = new THREE.Vector3()) { return this.c.getPointAt(1 - u, t); }
  getTangentAt(u, t = new THREE.Vector3()) { return this.c.getTangentAt(1 - u, t).negate(); }
  getLength() { return this.c.getLength(); }
}

// Vertical scroll or rotary compressor: tall shell, domed top, discharge out the top,
// suction into the side. Anchors: suction (side), discharge (top).
export function scrollCompressor({ h = 0.46, r = 0.12 } = {}) {
  const m = mats();
  const g = new THREE.Group();
  const prof = [[0, 0.03], [r * 0.8, 0.03], [r * 0.98, 0.06], [r, 0.1], [r, h * 0.7], [r * 1.03, h * 0.71], [r * 1.03, h * 0.73], [r, h * 0.74], [r, h * 0.86], [r * 0.9, h * 0.95], [r * 0.6, h * 0.995], [0, h * 1.005]];
  g.add(lathe(prof, m.compPaint, 64));
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2 + 0.5;
    const foot = box(0.06, 0.012, 0.04, m.charcoal, 0.003); foot.position.set(Math.cos(a) * r * 1.05, 0.035, Math.sin(a) * r * 1.05); foot.rotation.y = -a; g.add(foot);
    const grom = cyl(0.016, 0.03, m.rubber, 16); grom.position.set(Math.cos(a) * r * 1.25, 0.018, Math.sin(a) * r * 1.25); g.add(grom);
  }
  const tb = box(0.07, 0.075, 0.035, m.plastic, 0.006); tb.position.set(0, h * 0.82, r + 0.01); g.add(tb);
  const sStub = cyl(0.012, 0.05, m.copper, 20); sStub.rotation.z = Math.PI / 2; sStub.position.set(-r - 0.02, h * 0.5, 0); g.add(sStub);
  const dStub = cyl(0.008, 0.05, m.copper, 20); dStub.position.set(0, h * 1.02, 0); g.add(dStub);
  const np = nameplate(['SCROLL COMPRESSOR', 'R-410A  208-230 V 1 Ph', 'RLA 12.8  LRA 64'], 0.09, 0.045);
  np.position.set(r * 0.72, h * 0.42, r * 0.71); np.rotation.y = 0.78; g.add(np);
  g.userData.anchors = { suction: V(-r - 0.045, h * 0.5, 0), discharge: V(0, h * 1.045, 0) };
  return g;
}

// Suction accumulator: vertical can, inlet and outlet in the top.
export function accumulator(h = 0.3, r = 0.055) {
  const m = mats();
  const g = new THREE.Group();
  g.add(lathe([[0, 0.02], [r * 0.7, 0.022], [r, 0.05], [r, h - 0.03], [r * 0.7, h - 0.002], [0, h]], m.charcoal, 40));
  for (const x of [-0.022, 0.022]) { const st = cyl(0.0095, 0.04, m.copper, 16); st.position.set(x, h + 0.015, 0); g.add(st); }
  const strap = new THREE.Mesh(new THREE.TorusGeometry(r + 0.003, 0.004, 8, 40), m.galv); strap.rotation.x = Math.PI / 2; strap.position.y = h * 0.3; g.add(strap);
  g.userData.anchors = { inlet: V(-0.022, h + 0.035, 0), outlet: V(0.022, h + 0.035, 0) };
  return g;
}

// Four way reversing valve: brass body along x, discharge port on top, three ports below
// (left coil, centre suction, right coil), pilot solenoid and capillaries. setSlide(-1..1).
export function reversingValve(len = 0.16, r = 0.022) {
  const m = mats();
  const g = new THREE.Group();
  const body = lathe([[0, -len / 2 - 0.006], [r * 0.85, -len / 2 - 0.004], [r, -len / 2 + 0.008], [r, len / 2 - 0.008], [r * 0.85, len / 2 + 0.004], [0, len / 2 + 0.006]], m.brass, 40);
  body.rotation.z = Math.PI / 2; g.add(body);
  const glassBody = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.01, r * 1.01, len, 40, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xd3a84f, metalness: 0.6, roughness: 0.2, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }));
  glassBody.rotation.z = Math.PI / 2; glassBody.visible = false; g.add(glassBody);
  const slide = box(len * 0.42, r * 0.9, r * 1.3, m.whitePlastic, 0.004); slide.position.y = -r * 0.35; slide.visible = false; g.add(slide);
  const top = cyl(0.009, 0.05, m.copper, 16); top.position.y = r + 0.02; g.add(top);
  const xs = [-len * 0.3, 0, len * 0.3];
  xs.forEach((x, i) => { const st = cyl(i === 1 ? 0.011 : 0.0095, 0.05, m.copper, 16); st.position.set(x, -r - 0.02, 0); g.add(st); });
  const pilot = box(0.05, 0.022, 0.022, m.brass, 0.003); pilot.position.set(0, r + 0.02, -0.05); g.add(pilot);
  const coil = box(0.045, 0.05, 0.04, m.plastic, 0.005); coil.position.set(0, r + 0.055, -0.05); g.add(coil);
  [[-len / 2, 0], [len / 2, 0], [0, 1]].forEach(([x, k]) => {
    g.add(tube([[x * 0.95, k ? r : 0, -r * (k ? 0.3 : 0.9)], [x * 0.95, k ? r + 0.005 : 0, -0.03], [x * 0.3, r + 0.02, -0.035], [x * 0.3, r + 0.02, -0.04]], 0.0016, m.copperWarm, { bend: 0.01 }));
  });
  g.userData.anchors = { discharge: V(0, r + 0.045, 0), left: V(xs[0], -r - 0.045, 0), suction: V(0, -r - 0.045, 0), right: V(xs[2], -r - 0.045, 0) };
  g.userData.setSlide = (s, cut) => { slide.position.x = s * len * 0.15; slide.visible = !!cut; glassBody.visible = !!cut; body.visible = !cut; };
  g.userData.coil = coil;
  return g;
}

// Piston (fixed orifice) metering device in its housing, a flare nut at each end, axis along x.
export function pistonMeter() {
  const m = mats();
  const g = new THREE.Group();
  const b = cyl(0.016, 0.06, m.brass, 6); b.rotation.z = Math.PI / 2; g.add(b);
  for (const s of [-1, 1]) { const n = hexNut(0.019, 0.02, m.brass); n.rotation.z = Math.PI / 2; n.position.x = s * 0.04; g.add(n); }
  return g;
}

// Squirrel cage blower wheel (axis along x) in a scroll housing.
export function blower({ r = 0.12, w = 0.2 } = {}) {
  const m = mats();
  const g = new THREE.Group();
  const wheel = new THREE.Group();
  const n = 48;
  const blade = new THREE.InstancedMesh(new THREE.BoxGeometry(w, 0.022, 0.0015), m.galv, n);
  const d = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2;
    d.position.set(0, Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9);
    d.rotation.set(-a + 0.6, 0, 0);
    d.updateMatrix(); blade.setMatrixAt(i, d.matrix);
  }
  blade.castShadow = true; wheel.add(blade);
  for (const s of [-1, 1]) { const disc = new THREE.Mesh(new THREE.RingGeometry(r * 0.78, r, 48), m.galv); disc.rotation.y = Math.PI / 2; disc.position.x = s * w / 2; wheel.add(disc); }
  const back = new THREE.Mesh(new THREE.CircleGeometry(r * 0.8, 32), m.galv); back.rotation.y = Math.PI / 2; wheel.add(back);
  g.add(wheel);
  const sh = new THREE.Shape();
  const pts = [];
  for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 1.75; const rr = r * (1.15 + 0.45 * i / 60); pts.push(new THREE.Vector2(Math.cos(a + 1.2) * rr, Math.sin(a + 1.2) * rr)); }
  const outer = pts.map(p => p.clone().multiplyScalar(1.04)).reverse();
  sh.setFromPoints([...pts, ...outer]);
  const housing = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: w + 0.04, bevelEnabled: false, curveSegments: 4 }), m.galv);
  housing.rotation.y = Math.PI / 2; housing.position.x = -(w + 0.04) / 2; housing.castShadow = true;
  g.add(housing);
  const motor = fanMotor(0.05, 0.08); motor.rotation.y = Math.PI / 2; motor.position.x = w / 2 + 0.06; g.add(motor);
  g.userData.spin = (dt, rpm = 1000) => { wheel.rotation.x -= dt * rpm / 60 * Math.PI * 2; };
  g.userData.housing = housing;
  return g;
}

// Service valve on the outdoor unit: brass body with stem cap and Schrader port, stub along +x.
export function serviceValve(r = 0.011) {
  const m = mats();
  const g = new THREE.Group();
  g.add(box(0.045, 0.05, 0.04, m.brass, 0.005));
  const cap = hexNut(0.013, 0.02, m.brass); cap.position.y = 0.035; g.add(cap);
  const port = servicePort(); port.rotation.set(Math.PI / 2, 0, 0); port.position.set(0, 0, 0.02); g.add(port);
  const stub = cyl(r, 0.05, m.copper, 18); stub.rotation.z = Math.PI / 2; stub.position.x = 0.045; g.add(stub);
  const nut = hexNut(r * 1.6, 0.018, m.brass); nut.rotation.z = Math.PI / 2; nut.position.x = 0.03; g.add(nut);
  g.userData.anchors = { out: V(0.07, 0, 0), back: V(-0.025, 0, 0) };
  return g;
}

// Moving air: soft particles drifting through a volume from one point toward another.
export function airStream({ from, to, spread = [0.2, 0.2], n = 120, color = 0x9fd3ff, size = 0.008, speed = 0.4 }) {
  const a = from.clone(), b = to.clone();
  const dir = b.clone().sub(a); const len = dir.length(); dir.normalize();
  const side1 = new THREE.Vector3().crossVectors(dir, Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize();
  const side2 = new THREE.Vector3().crossVectors(dir, side1).normalize();
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthWrite: false });
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(size, 8, 6), mat, n);
  mesh.frustumCulled = false;
  const st = Array.from({ length: n }, () => [rnd(), rnd() - 0.5, rnd() - 0.5]);
  const d = new THREE.Object3D();
  mesh.userData.update = dt => {
    for (let i = 0; i < n; i++) {
      st[i][0] = (st[i][0] + dt * speed / len) % 1;
      const u = st[i][0];
      d.position.copy(a).addScaledVector(dir, u * len).addScaledVector(side1, st[i][1] * spread[0]).addScaledVector(side2, st[i][2] * spread[1]);
      d.scale.setScalar(0.4 + Math.sin(u * Math.PI));
      d.updateMatrix(); mesh.setMatrixAt(i, d.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  mesh.userData.setColor = c => mat.color.set(c);
  mesh.userData.update(0);
  return mesh;
}
