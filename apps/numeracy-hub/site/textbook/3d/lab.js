// Shared pieces for the HVAC/R Lab machines (pumps and compressors).
// Same colour language as the 2D lab: blue is low pressure, red is high pressure, a blend is pressure rising.
import * as THREE from 'three';
import * as P from './parts.js';

export const LO = new THREE.Color(0x16338c), HI = new THREE.Color(0xd2181f);
export const pcol = (f, out = new THREE.Color()) => out.copy(LO).lerp(HI, Math.max(0, Math.min(1, f)));

// gas or liquid held in a pocket: glowing, slightly see-through, recoloured by pressure
export function gasMat(f = 0) {
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.25, metalness: 0, transparent: true, opacity: 0.72, clearcoat: 1, depthWrite: false });
  m.userData.set = v => { pcol(v, m.color); m.emissive.copy(m.color).multiplyScalar(0.55); };
  m.userData.set(f);
  return m;
}

// clear housing cover, so the moving parts read through it
export const glass = (opacity = 0.1) => new THREE.MeshPhysicalMaterial({ color: 0xe8f0f4, roughness: 0.04, metalness: 0, transparent: true, opacity, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide });

export function extrude(shape, depth, mat, opts = {}) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: !!opts.bevel, bevelSize: opts.bevel || 0, bevelThickness: opts.bevel || 0, bevelSegments: 2, curveSegments: opts.seg || 48, steps: 1 });
  g.translate(0, 0, -depth / 2);
  const mesh = new THREE.Mesh(g, mat);
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}

// circle shape with optional hole, for rings, rotors and covers
export function disc(r, hole = 0, seg = 96) {
  const s = new THREE.Shape(); s.absarc(0, 0, r, 0, Math.PI * 2, false);
  if (hole) { const h = new THREE.Path(); h.absarc(0, 0, hole, 0, Math.PI * 2, true); s.holes.push(h); }
  return s;
}

// pipe stub painted by pressure, like the 2D lab
export function pipeRun(points, hi, r = 0.022) {
  const m = P.mats();
  const pts = points.map(p => p.isVector3 ? p : new THREE.Vector3(...p));
  return P.tube(pts, r, hi ? m.redPaint : m.bluePaint);
}

// glowing particles that ride a path. Colour blends from f0 to f1 along it. update(dt, on)
// color: one fixed colour instead of the pressure blend (water, air)
export function stream(points, { f0 = 0, f1 = 0, fs = null, n = 26, size = 0.009, speed = 0.35, closed = false, color = null } = {}) {
  const pts = points.map(p => p.isVector3 ? p : new THREE.Vector3(...p));
  const curve = pts.length > 2 ? new THREE.CatmullRomCurve3(pts, closed, 'centripetal') : new THREE.LineCurve3(pts[0], pts[1]);
  // fs: one pressure fraction per input point, spread along the path by distance
  let fAt = u => f0 + (f1 - f0) * u;
  if (fs) {
    const d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const tot = d[d.length - 1];
    fAt = u => { const x = u * tot; let i = 1; while (i < d.length - 1 && d[i] < x) i++; const k = (x - d[i - 1]) / Math.max(1e-6, d[i] - d[i - 1]); return fs[i - 1] + (fs[i] - fs[i - 1]) * Math.min(1, Math.max(0, k)); };
  }
  const geo = new THREE.SphereGeometry(size, 12, 8);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.3, emissive: 0x222222 });
  const mesh = new THREE.InstancedMesh(geo, mat, n);
  const u = Array.from({ length: n }, (_, i) => i / n);
  const dummy = new THREE.Object3D(), c = new THREE.Color();
  let fade = 1;
  const place = () => {
    for (let i = 0; i < n; i++) {
      dummy.position.copy(curve.getPointAt(u[i]));
      dummy.scale.setScalar(fade);
      dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, color != null ? c.set(color) : pcol(fAt(u[i]), c));
    }
    mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };
  place();
  mesh.userData.update = (dt, on = true) => {
    fade += ((on ? 1 : 0.35) - fade) * Math.min(1, dt * 8);
    if (on) for (let i = 0; i < n; i++) u[i] = (u[i] + dt * speed / Math.max(0.05, curve.getLength())) % 1;
    place();
  };
  return mesh;
}

// spur gear outline, centred on the origin
export function gearShape(teeth, rRoot, rTip, hole = 0) {
  const s = new THREE.Shape();
  const step = Math.PI * 2 / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const pts = [[rRoot, a], [rRoot, a + step * 0.1], [rTip, a + step * 0.22], [rTip, a + step * 0.42], [rRoot, a + step * 0.54]];
    pts.forEach(([r, b], k) => { const x = r * Math.cos(b), y = r * Math.sin(b); if (i === 0 && k === 0) s.moveTo(x, y); else s.lineTo(x, y); });
  }
  s.closePath();
  if (hole) { const h = new THREE.Path(); h.absarc(0, 0, hole, 0, Math.PI * 2, true); s.holes.push(h); }
  return s;
}

// motor can with cooling fins and a nameplate, axis along x
export function motor(len = 0.3, r = 0.11, plate = ['MOTOR', '1 PH 60 Hz']) {
  const m = P.mats();
  const g = new THREE.Group();
  const body = P.cyl(r, len, m.charcoal, 48); body.rotation.z = Math.PI / 2; g.add(body);
  for (let i = 0; i < 18; i++) {
    const f = P.box(len * 0.86, 0.012, 0.006, m.charcoal, 0.002);
    const a = i / 18 * Math.PI * 2; f.position.set(0, Math.cos(a) * (r + 0.004), Math.sin(a) * (r + 0.004)); f.rotation.x = -a; g.add(f);
  }
  [-1, 1].forEach(sd => { const cap = P.cyl(r * 1.04, 0.03, m.steel, 48); cap.rotation.z = Math.PI / 2; cap.position.x = sd * (len / 2 + 0.012); g.add(cap); });
  const np = P.nameplate(plate, 0.1, 0.05); np.position.set(-len * 0.1, r + 0.006, 0); np.rotation.x = -Math.PI / 2; g.add(np);
  return g;
}

// cutaway trainer look: the front (z > cutZ) is sliced off, cast metal outside, yellow paint on the cut inside
export function cutaway(geo, outer, cutZ = 0) {
  const plane = [new THREE.Plane(new THREE.Vector3(0, 0, -1), cutZ)];
  const o = outer.clone(); o.side = THREE.FrontSide; o.clippingPlanes = plane;
  const i = new THREE.MeshStandardMaterial({ color: 0xf0b400, roughness: 0.55, metalness: 0.05, side: THREE.BackSide, clippingPlanes: plane });
  const g = new THREE.Group();
  const a = new THREE.Mesh(geo, o), b = new THREE.Mesh(geo, i);
  a.castShadow = true; a.receiveShadow = true;
  g.add(a, b);
  return g;
}
export const castIron = () => new THREE.MeshPhysicalMaterial({ color: 0x4a5058, roughness: 0.62, metalness: 0.55, clearcoat: 0.2 });

// pressure model shared with the 2D lab: suction 1, head 3 (absolute, arbitrary units)
export const frac = p => (p - 1) / 2;
