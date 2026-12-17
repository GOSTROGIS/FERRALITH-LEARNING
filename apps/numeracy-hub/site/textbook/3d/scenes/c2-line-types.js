// The alphabet of lines on a real part. A stepped block with a bored hole turns slowly in front of a drawing sheet. Its
// visible edges are thick solid object lines. The edges behind it are drawn as hidden lines, short dashes, worked out
// live from the depth of the solid, so they change as the block turns. The bore has centre lines (long and short
// dashes). A pipe that will pass through the bore is drawn in phantom lines (long and two short). Extension and
// dimension lines carry the 400 mm width, and the sheet behind is framed by the heaviest line, the border.
export default function (ctx) {
  const { THREE, scene } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const INK = 0x1a1512;

  // ---------- line builder: segments drawn as thin cylinders, optionally dashed, optionally only where hidden
  const unit = new THREE.CylinderGeometry(1, 1, 1, 8);
  const line = (segs, { r = 0.002, pattern = null, color = INK, hidden = false } = {}) => {
    const pieces = [];
    segs.forEach(([a, b]) => {
      const d = b.clone().sub(a), len = d.length(); if (len < 1e-6) return;
      if (!pattern) { pieces.push([a, b]); return; }
      let s = 0, k = 0;
      while (s < len) { const L = pattern[k % pattern.length]; if (k % 2 === 0) pieces.push([a.clone().addScaledVector(d, s / len), a.clone().addScaledVector(d, Math.min(len, s + L) / len)]); s += L; k++; }
    });
    const mat = new THREE.MeshBasicMaterial({ color });
    if (hidden) { mat.depthFunc = THREE.GreaterDepth; mat.depthWrite = false; }
    const mesh = new THREE.InstancedMesh(unit, mat, Math.max(1, pieces.length));
    const q = new THREE.Quaternion(), mtx = new THREE.Matrix4();
    pieces.forEach(([a, b], i) => { const d = b.clone().sub(a), len = d.length(); q.setFromUnitVectors(V(0, 1, 0), d.normalize()); mtx.compose(a.clone().add(b).multiplyScalar(0.5), q, V(r, len, r)); mesh.setMatrixAt(i, mtx); });
    mesh.count = pieces.length; if (hidden) mesh.renderOrder = 2;
    return mesh;
  };
  const segsFromGeo = g => { const p = g.attributes.position, out = []; for (let i = 0; i < p.count; i += 2) out.push([V(p.getX(i), p.getY(i), p.getZ(i)), V(p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1))]); return out; };

  // ---------- the sheet behind, with its border and title block
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.95), new THREE.MeshStandardMaterial({ color: 0xfbfbf8, roughness: 0.95 })); sheet.position.set(0, 0.5, -0.42); scene.add(sheet);
  const bz = -0.415, bx = 0.7, by0 = 0.07, by1 = 0.93;
  scene.add(line([[V(-bx, by0, bz), V(bx, by0, bz)], [V(bx, by0, bz), V(bx, by1, bz)], [V(bx, by1, bz), V(-bx, by1, bz)], [V(-bx, by1, bz), V(-bx, by0, bz)]], { r: 0.0045 }));
  scene.add(line([[V(0.32, by0, bz), V(0.32, 0.2, bz)], [V(0.32, 0.2, bz), V(bx, 0.2, bz)], [V(0.32, 0.135, bz), V(bx, 0.135, bz)], [V(0.5, by0, bz), V(0.5, 0.135, bz)]], { r: 0.0016 }));

  // ---------- the part: an L-shaped block with a bore, extruded 160 mm deep
  const sh = new THREE.Shape(); [[-0.2, 0], [0.2, 0], [0.2, 0.12], [0.05, 0.12], [0.05, 0.22], [-0.2, 0.22]].forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); sh.closePath();
  const HX = -0.08, HY = 0.11, HR = 0.045, DEP = 0.16;
  const hole = new THREE.Path(); hole.absarc(HX, HY, HR, 0, Math.PI * 2, true); sh.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: DEP, bevelEnabled: false, curveSegments: 48 }); geo.translate(0, 0, -DEP / 2);
  const part = new THREE.Group(); part.position.set(-0.06, 0.33, 0); part.scale.setScalar(1.45); scene.add(part);
  const solid = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xe3e6e9, roughness: 0.55, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 }));
  solid.castShadow = true; part.add(solid);
  const edges = segsFromGeo(new THREE.EdgesGeometry(geo, 25));
  part.add(line(edges, { r: 0.0032 }));                                                   // object lines
  part.add(line(edges, { r: 0.0019, pattern: [0.012, 0.007], hidden: true }));              // hidden lines
  // centre lines: the bore's axis and a cross on the front face, long and short dashes
  const CL = [0.045, 0.008, 0.01, 0.008], red = 0x9e1217;
  part.add(line([[V(HX, HY, -DEP / 2 - 0.05), V(HX, HY, DEP / 2 + 0.05)]], { r: 0.0013, pattern: CL, color: red }));
  part.add(line([[V(HX - HR - 0.03, HY, DEP / 2 + 0.002), V(HX + HR + 0.03, HY, DEP / 2 + 0.002)], [V(HX, HY - HR - 0.03, DEP / 2 + 0.002), V(HX, HY + HR + 0.03, DEP / 2 + 0.002)]], { r: 0.0013, pattern: CL, color: red }));
  // phantom: a pipe that will run through the bore, long and two short dashes
  const PR = 0.036, PL = 0.2, PH = [0.05, 0.007, 0.008, 0.007, 0.008, 0.007], ph = [];
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, y = HY + PR * Math.sin(a), x = HX + PR * Math.cos(a); ph.push([V(x, y, -DEP / 2 - PL), V(x, y, DEP / 2 + PL)]); }
  [-1, 1].forEach(s => { for (let i = 0; i < 36; i++) { const a0 = i / 36 * 2 * Math.PI, a1 = (i + 1) / 36 * 2 * Math.PI, z = s * (DEP / 2 + PL); ph.push([V(HX + PR * Math.cos(a0), HY + PR * Math.sin(a0), z), V(HX + PR * Math.cos(a1), HY + PR * Math.sin(a1), z)]); } });
  part.add(line(ph, { r: 0.0013, pattern: PH, color: 0x625d58 }));
  // extension and dimension lines for the 400 mm width, on the front face
  const fz = DEP / 2 + 0.001, gap = 0.012, dy = -0.07;
  part.add(line([[V(-0.2, -gap, fz), V(-0.2, dy - 0.015, fz)], [V(0.2, -gap, fz), V(0.2, dy - 0.015, fz)]], { r: 0.0011 }));
  part.add(line([[V(-0.2 + 0.018, dy, fz), V(0.2 - 0.018, dy, fz)]], { r: 0.0011 }));
  const head = new THREE.MeshBasicMaterial({ color: INK });
  [-1, 1].forEach(s => { const c = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.02, 12), head); c.rotation.z = s * Math.PI / 2; c.position.set(s * (0.2 - 0.01), dy, fz); part.add(c); });

  // labels: the alphabet, pinned to the part so they turn with it
  const note = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); part.add(l); return l; };
  note('Object line: visible edges', V(0.2, 0.17, DEP / 2), 'hi');
  note('Hidden line: edges you cannot see', V(-0.2, 0.05, -DEP / 2));
  note('Centre line', V(HX, HY + HR + 0.05, DEP / 2 + 0.01));
  note('Phantom line: a nearby part', V(HX, HY - PR - 0.02, DEP / 2 + PL));
  note('400', V(0, dy + 0.02, fz), 'hi');
  note('Extension and dimension lines', V(0.12, dy - 0.04, fz));
  ctx.label('Border line: heaviest, frames the sheet', V(-0.42, by1 - 0.03, bz + 0.01));

  let tt = 0;
  const pose = t => { part.rotation.y = -0.55 + 0.45 * Math.sin(t * 0.35); };
  return {
    camera: { pos: [0.12, 0.6, 1.95], target: [0, 0.47, 0], fov: 36 },
    minDistance: 0.3,
    phase(t) { tt = t; pose(t); },
    update(dt) { tt += dt; pose(tt); },
    info: {},
  };
}
