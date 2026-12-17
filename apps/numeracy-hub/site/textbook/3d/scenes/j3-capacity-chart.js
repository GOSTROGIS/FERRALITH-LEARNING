// Gas pipe capacity, Level 2 J3. The example capacity table from the text built as a 3D bar chart: four sizes of
// schedule 40 steel pipe across, six lengths from 10 to 60 ft going back, and each bar as tall as the pipe's capacity
// in cubic feet per hour of natural gas. The values were computed from the low pressure gas flow formula published in
// US fuel gas codes, for specific gravity 0.60 and a 0.5 in. w.c. drop, and match the table in the text. A gold plane
// sits at the height of the load. In the chosen length row, bars that reach the plane are big enough and the smallest
// of them is the size to use. In front, the pipe ends are drawn ten times life size with their real inside diameters.
// On the job, use the B149.1 table for the gas, pressure and drop.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.6 }, o));
  const SIZES = ['1/2 in', '3/4 in', '1 in', '1-1/4 in'];
  const ID = [0.622, 0.824, 1.049, 1.380], OD = [0.840, 1.050, 1.315, 1.660];
  const LENS = [10, 20, 30, 40, 50, 60];
  const cap = (d, L) => Math.round(2313 * Math.pow(d, 2.623) * Math.pow(0.5 / (0.6094 * L), 0.541));
  const TAB = LENS.map(L => ID.map(d => cap(d, L)));
  const HS = 2.6 / 1392, XS = 1.05, ZS = 0.62, BW = 0.42;
  const xOf = i => (i - 1.5) * XS, zOf = j => -j * ZS;
  let L = 40, load = 205;

  // ---------------------------------------------------------------- base and bars
  const base = P.box(4.8, 0.06, 4.4, std(0xeef0f2), 0.01); base.position.set(0, -0.03, -1.55); scene.add(base);
  const bars = [];
  TAB.forEach((row, j) => row.forEach((c, i) => {
    const mat = new THREE.MeshPhysicalMaterial({ color: 0xcfc8c1, roughness: 0.4, clearcoat: 0.4, transparent: true, opacity: 0.35 });
    const b = P.box(BW, c * HS, BW, mat, 0.01); b.position.set(xOf(i), c * HS / 2, zOf(j)); scene.add(b);
    bars.push({ b, mat, i, j, c });
  }));
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.2), new THREE.MeshBasicMaterial({ color: 0xffbc00, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }));
  plane.rotation.x = -Math.PI / 2; plane.position.set(0, 0, -1.55); scene.add(plane);
  const planeEdge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(4.6, 4.2)), new THREE.LineBasicMaterial({ color: 0xbf8d00 }));
  planeEdge.rotation.x = -Math.PI / 2; planeEdge.position.copy(plane.position); scene.add(planeEdge);
  const rowMark = P.box(4.4, 0.012, BW + 0.12, std(0xffbc00, { emissive: 0x6a4a00 }), 0.003); scene.add(rowMark);

  // ---------------------------------------------------------------- pipe ends, ten times life size
  const IN = 0.0254 * 10;
  const pipeM = new THREE.MeshPhysicalMaterial({ color: 0x4a4e54, metalness: 0.6, roughness: 0.4 });
  const pipes = OD.map((od, i) => {
    const g = new THREE.Group(); g.position.set(xOf(i), od * IN / 2 + 0.02, 1.05); scene.add(g);
    const shape = new THREE.Shape(); shape.absarc(0, 0, od * IN / 2, 0, Math.PI * 2);
    const hole = new THREE.Path(); hole.absarc(0, 0, ID[i] * IN / 2, 0, Math.PI * 2, true); shape.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.5, bevelEnabled: false, curveSegments: 40 });
    const mesh = new THREE.Mesh(geo, pipeM); mesh.position.z = -0.5; g.add(mesh);
    const gas = new THREE.Mesh(new THREE.CircleGeometry(ID[i] * IN / 2, 40), new THREE.MeshBasicMaterial({ color: 0x99c8ee })); gas.position.z = 0.001; g.add(gas);
    return g;
  });

  // ---------------------------------------------------------------- readout
  const panel = P.decal(4.2, 0.7, () => {}, 400);
  panel.material = new THREE.MeshBasicMaterial({ map: panel.material.map, toneMapped: false }); panel.position.set(-0.4, 2.7, -1.6); panel.lookAt(5.2, 4.4, 6.4); scene.add(panel);
  const Lb = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  SIZES.forEach((s, i) => Lb(s + ' (ID ' + ID[i] + ' in)', V(xOf(i), -0.05, 1.5)));
  LENS.forEach((l, j) => Lb(l + ' ft', V(2.55, 0.05, zOf(j))));
  const vals = SIZES.map((s, i) => Lb('', V(0, 0, 0)));
  const lLoad = Lb('', V(-2.6, 0, -1.5), 'hi');
  const show = () => {
    const j = LENS.indexOf(L), row = TAB[j];
    const pick = row.findIndex(c => c >= load);
    bars.forEach(({ mat, i, j: jj, c }) => {
      if (jj !== j) { mat.color.set(0xcfc8c1); mat.opacity = 0.3; return; }
      mat.opacity = 0.95;
      mat.color.set(i === pick ? 0x16338c : c >= load ? 0x1d5e2c : 0xd2181f);
    });
    vals.forEach((l, i) => { l.position.set(xOf(i), row[i] * HS + 0.2, zOf(j)); l.setText(row[i] + (i === pick ? '  use this' : '')); });
    plane.position.y = planeEdge.position.y = load * HS;
    rowMark.position.set(0, 0.006, zOf(j));
    lLoad.position.set(-2.6, load * HS + 0.1, -1.5); lLoad.setText('load ' + load + ' ft3/h');
    const g = panel.material.map.image.getContext('2d'), W = g.canvas.width, H = g.canvas.height;
    g.fillStyle = hx(0x1a1a1a); g.fillRect(0, 0, W, H); g.textAlign = 'center';
    const fit = (t, f, bold, y) => { let fs = Math.round(H * f); g.font = (bold ? 'bold ' : '') + fs + 'px Arial'; while (g.measureText(t).width > W * 0.94 && fs > 8) { fs--; g.font = (bold ? 'bold ' : '') + fs + 'px Arial'; } g.fillText(t, W / 2, y); };
    g.fillStyle = hx(0xffebb2);
    fit(pick < 0 ? 'Load ' + load + ' ft3/h at ' + L + ' ft: larger than 1-1/4 in' : 'Load ' + load + ' ft3/h at ' + L + ' ft: use ' + SIZES[pick] + ' (carries ' + row[pick] + ')', 0.34, true, H * 0.48);
    g.fillStyle = hx(0xffffff);
    fit('Example table, schedule 40 steel, natural gas SG 0.60, 0.5 in. w.c. drop. On the job use B149.1.', 0.2, false, H * 0.82);
    panel.material.map.needsUpdate = true;
  };
  const S = {
    camera: { pos: [5.2, 4.4, 6.4], target: [0, 0.9, -1.0], fov: 42 },
    floorY: -0.06,
    minDistance: 1.0,
    modes: [{ id: 'a', label: 'Section A: 205 ft3/h' }, { id: 'b', label: 'Section B: 100 ft3/h' }, { id: 'e', label: 'Section E: 65 ft3/h' }],
    sliders: [
      { id: 'load', label: 'Load', min: 20, max: 1200, step: 5, value: 205, unit: ' ft3/h' },
      { id: 'len', label: 'Longest length', min: 10, max: 60, step: 10, value: 40, unit: ' ft' },
    ],
    setMode(id) { load = { a: 205, b: 100, e: 65 }[id]; L = 40; S.sliders[0].sync && S.sliders[0].sync(load); S.sliders[1].sync && S.sliders[1].sync(L); show(); },
    setSlider(id, v) { if (id === 'load') load = Math.round(v); else L = Math.round(v / 10) * 10; show(); },
    settle() { show(); },
    update() {},
    info: {},
  };
  show();
  return S;
}
