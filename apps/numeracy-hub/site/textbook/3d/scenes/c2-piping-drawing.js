// From installation to drawing, Level 2 C2. A walk-in cooler and its condensing unit, with the suction and liquid lines,
// pipe supports, the solenoid valve and the TXV, built in 3D with equipment tags. The plan view flattens the same model
// onto a drawing sheet, so the pipes become the lines of the plan and the sheet adds what a drawing needs: symbols for
// supports (S) and the solenoid valve (SV), the 4.5 m dimension of the run, a legend, a scale bar and a title block
// (DWG M-1 rev B), as in the 2D figure. Line sizes are not given in the text, so the drawing notes that every run is
// sized from the sizing table rather than showing invented sizes.
export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const css = hex => new THREE.Color(hex).getStyle();
  const m = P.mats();

  // ---------------------------------------------------------------- the drawing sheet (always on the ground)
  const SW = 10.5, SD = 6.4;
  const sheet = P.decal(SW, SD, (g, W, H) => {
    const s = W / SW, X = x => (x + SW / 2) * s, Y = z => (z + SD / 2) * s;
    g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#1a1512'; g.lineWidth = 0.05 * s; g.strokeRect(0.15 * s, 0.15 * s, W - 0.3 * s, H - 0.3 * s);
    // title block
    g.lineWidth = 0.025 * s; g.strokeRect(X(1.75), Y(2.05), 3.35 * s, 1.0 * s);
    g.lineWidth = 0.05 * s; g.strokeRect(X(-3.5), Y(-2.1), 3.0 * s, 2.4 * s); g.font = Math.round(0.22 * s) + 'px Arial'; g.fillStyle = '#1a1512'; g.fillText('WALK-IN COOLER', X(-3.3), Y(0.1));
    g.fillStyle = '#1a1512'; g.font = 'bold ' + Math.round(0.22 * s) + 'px Arial'; g.fillText('PIPING: WALK-IN COOLER', X(1.87), Y(2.4));
    g.font = Math.round(0.2 * s) + 'px Arial'; g.fillText('DWG M-1   rev B', X(1.87), Y(2.72)); g.fillText('drawn / checked / date', X(1.87), Y(2.95));
    // legend
    g.font = 'bold ' + Math.round(0.22 * s) + 'px Arial'; g.fillText('LEGEND', X(-5.0), Y(1.55));
    g.lineWidth = 0.07 * s; g.strokeStyle = css(0x16338c); g.beginPath(); g.moveTo(X(-5.0), Y(1.85)); g.lineTo(X(-4.3), Y(1.85)); g.stroke();
    g.lineWidth = 0.04 * s; g.strokeStyle = css(0xd2181f); g.beginPath(); g.moveTo(X(-5.0), Y(2.15)); g.lineTo(X(-4.3), Y(2.15)); g.stroke();
    g.fillStyle = '#1a1512'; g.font = Math.round(0.18 * s) + 'px Arial';
    g.fillText('Suction line', X(-4.15), Y(1.91)); g.fillText('Liquid line', X(-4.15), Y(2.21));
    g.strokeStyle = '#1a1512'; g.lineWidth = 0.02 * s; g.strokeRect(X(-4.9), Y(2.33), 0.22 * s, 0.22 * s); g.fillText('S', X(-4.86), Y(2.5)); g.fillText('Pipe support', X(-4.15), Y(2.51));
    g.beginPath(); g.moveTo(X(-4.95), Y(2.62)); g.lineTo(X(-4.65), Y(2.84)); g.lineTo(X(-4.65), Y(2.62)); g.lineTo(X(-4.95), Y(2.84)); g.closePath(); g.stroke(); g.fillText('Solenoid valve (SV)', X(-4.15), Y(2.8));
    g.fillText('Every run sized from the sizing table', X(-2.2), Y(2.5));
    g.fillText('Suction sloped to the CU, traps as required', X(-2.2), Y(2.8));
    // scale bar 0 to 5 m
    g.lineWidth = 0.03 * s; for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#fbfaf6' : '#1a1512'; g.fillRect(X(-2.2 + i), Y(1.75), 1 * s, 0.12 * s); g.strokeRect(X(-2.2 + i), Y(1.75), 1 * s, 0.12 * s); }
    g.fillStyle = '#1a1512'; g.fillText('0', X(-2.25), Y(1.68)); g.fillText('5 m', X(2.7), Y(1.68)); g.fillText('SCALE BAR', X(-2.2), Y(2.12));
  }, 400);
  sheet.material = new THREE.MeshBasicMaterial({ map: sheet.material.map, toneMapped: false });
  sheet.rotation.x = -Math.PI / 2; sheet.position.y = 0.002; scene.add(sheet);

  // ---------------------------------------------------------------- the installation, in a group that flattens
  const M = new THREE.Group(); scene.add(M);
  const OX = -2.0, OZ = -0.9;                                   // cooler origin on the sheet
  const CW = 3.0, CD = 2.4, CH = 2.4;
  const panelM = new THREE.MeshPhysicalMaterial({ color: 0xdfe6ee, roughness: 0.5, clearcoat: 0.3, transparent: true, opacity: 0.75, depthWrite: false });
  const box = (w, h, d, mat, x, y, z) => { const b = P.box(w, h, d, mat, 0.01); b.position.set(x, y, z); M.add(b); return b; };
  box(CW, CH, 0.1, panelM, OX, CH / 2, OZ - CD / 2);
  box(0.1, CH, CD, panelM, OX - CW / 2, CH / 2, OZ);
  box(0.1, CH, CD, panelM, OX + CW / 2, CH / 2, OZ);
  box(CW, 0.1, CD, panelM, OX, CH, OZ);
  // evaporator on the back wall, high
  const evapM = new THREE.MeshPhysicalMaterial({ color: 0xe8e6e1, roughness: 0.45, clearcoat: 0.5 });
  const EV = box(1.1, 0.36, 0.42, evapM, OX + 0.2, CH - 0.35, OZ - CD / 2 + 0.3);
  // condensing unit on the roof, outside the box footprint
  const CUX = OX + CW / 2 + 4.5, CUZ = OZ - 0.6, ROOF = 3.2;
  const deck = box(1.8, 0.08, 1.4, m.galv, CUX + 0.3, ROOF - 0.04, CUZ);
  const CU = box(1.3, 0.8, 0.9, new THREE.MeshPhysicalMaterial({ color: 0x8a9096, roughness: 0.45, metalness: 0.3, clearcoat: 0.4 }), CUX + 0.45, ROOF + 0.4, CUZ);
  const legM = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.5, roughness: 0.4 });
  [[-0.55, -0.65], [1.15, -0.65], [-0.55, 0.65], [1.15, 0.65]].forEach(([dx, dz]) => box(0.08, ROOF - 0.08, 0.08, legM, CUX + dx, (ROOF - 0.08) / 2, CUZ + dz));
  // lines: suction and liquid from the CU connections to the evaporator, along a common route
  const sucM = new THREE.MeshStandardMaterial({ color: 0x16338c, metalness: 0.3, roughness: 0.4 });
  const liqM = new THREE.MeshStandardMaterial({ color: 0xd2181f, metalness: 0.3, roughness: 0.4 });
  const YR = CH - 0.2;
  const evS = V(OX + 0.75, CH - 0.4, OZ - CD / 2 + 0.3), evL = V(OX + 0.75, CH - 0.25, OZ - CD / 2 + 0.42);
  const cuS = V(CUX - 0.2, ROOF + 0.3, CUZ - 0.15), cuL = V(CUX - 0.2, ROOF + 0.2, CUZ + 0.15);
  const run = (a, b, z, y, mat, r) => P.tube([a, V(a.x + 0.25, a.y, a.z), V(a.x + 0.25, y, z), V(b.x - 0.3, y, z), V(b.x - 0.3, b.y, b.z), b], r, mat, { bend: 0.15 });
  const suct = run(evS, cuS, OZ - 0.55, YR, sucM, 0.03); M.add(suct);
  const liq = run(evL, cuL, OZ - 0.3, YR + 0.05, liqM, 0.02); M.add(liq);
  // supports along the run
  const supX = [OX + CW / 2 + 0.9, OX + CW / 2 + 2.3, OX + CW / 2 + 3.7];
  const supM = new THREE.MeshStandardMaterial({ color: 0x3a3d42, metalness: 0.5, roughness: 0.4 });
  supX.forEach(x => { box(0.06, YR - 0.05, 0.06, supM, x, (YR - 0.05) / 2, OZ - 0.75); box(0.06, 0.05, 0.6, supM, x, YR - 0.05, OZ - 0.45); });
  // solenoid valve and TXV
  const svP = V(OX + CW / 2 + 0.45, YR + 0.05, OZ - 0.3);
  const sv = P.solenoidValve(); sv.scale.setScalar(2.2); sv.position.copy(svP); M.add(sv);
  const txv = P.txv(); txv.scale.setScalar(2.2); txv.position.copy(evL).add(V(0.12, 0, 0)); M.add(txv);
  // dimension of the run, 4.5 m from the cooler wall to the CU connection, drawn on the sheet
  const dimY = 0.02, dimZ = OZ + CD / 2 + 0.55, xa = OX + CW / 2, xb = xa + 4.5;
  const dimM = new THREE.MeshBasicMaterial({ color: 0x1a1512 });
  const dline = P.cyl(0.012, xb - xa, dimM, 6); dline.rotation.z = Math.PI / 2; dline.position.set((xa + xb) / 2, dimY, dimZ); scene.add(dline);
  [xa, xb].forEach((x, i) => { const t = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 8), dimM); t.rotation.z = i ? -Math.PI / 2 : Math.PI / 2; t.position.set(x + (i ? -0.09 : 0.09), dimY, dimZ); scene.add(t);
    const e = P.cyl(0.008, 0.9, dimM, 6); e.rotation.x = Math.PI / 2; e.position.set(x, dimY, dimZ - 0.4); scene.add(e); });
  // plan symbols on the sheet, shown in plan view
  const sym = new THREE.Group(); scene.add(sym);
  const tag = (txt, x, z, w = 0.5) => { const d = P.decal(w, 0.3, (g, W, H) => { g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, W, H); g.strokeStyle = '#1a1512'; g.lineWidth = H * 0.08; g.strokeRect(2, 2, W - 4, H - 4); g.fillStyle = '#1a1512'; g.font = 'bold ' + Math.round(H * 0.6) + 'px Arial'; g.textAlign = 'center'; g.fillText(txt, W / 2, H * 0.74); }, 600);
    d.material = new THREE.MeshBasicMaterial({ map: d.material.map, toneMapped: false, transparent: true }); d.rotation.x = -Math.PI / 2; d.position.set(x, 0.03, z); sym.add(d); return d; };
  supX.forEach(x => tag('S', x, OZ - 0.95, 0.32));
  tag('SV', svP.x, OZ - 0.0, 0.42);
  tag('EVAP-1', OX + 0.2, OZ - CD / 2 + 0.95, 0.9);
  tag('CU-1', CUX + 0.45, CUZ + 0.75, 0.7);
  tag('TXV', OX + 0.95, OZ - CD / 2 + 0.95, 0.5);

  // ---------------------------------------------------------------- labels
  const Lb = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  const lab = {
    box: Lb('', V(OX, CH + 0.5, OZ), 'lo'),
    cu: Lb('', V(CUX + 0.45, ROOF + 1.15, CUZ), 'lo'),
    evap: Lb('', V(OX + 0.2, CH - 0.75, OZ - CD / 2 + 0.6)),
    sv: Lb('', V(svP.x, YR + 0.45, OZ - 0.3)),
    sup: Lb('', V(supX[1], YR + 0.4, OZ - 0.75)),
    dim: Lb('4.5 m (14 ft 9 in)', V((xa + xb) / 2, 0.3, dimZ + 0.2)),
  };
  const state = Lb('', V(0, 4.9, -1.0), 'hi');

  let mode = 'model', f = 1, target = 1;                         // f = 1 built, f = 0 flat plan
  const apply = () => {
    M.scale.y = Math.max(0.004, f);
    const plan = f < 0.5;
    sym.visible = plan;
    panelM.opacity = 0.6 * f + 0.15;
    lab.box.setText(plan ? '' : 'WALK-IN COOLER'); lab.cu.setText(plan ? '' : 'CU-1 condensing unit (roof)');
    lab.evap.setText(plan ? '' : 'EVAP-1, TXV at the inlet'); lab.sv.setText(plan ? '' : 'SV solenoid valve');
    lab.sup.setText(plan ? '' : 'pipe supports S');
    state.setText(plan ? 'The same job as a plan view: symbols, legend, dimension, scale bar and title block'
      : 'The installation as built: tags on the equipment match the tags on the drawing and the schedules');
  };
  const S = {
    camera: { pos: [0.6, 8.2, 8.6], target: [0.4, 0.8, -0.3], fov: 40 },
    floorY: 0,
    minDistance: 1,
    modes: [{ id: 'model', label: 'Installation (3D)' }, { id: 'plan', label: 'Plan drawing' }],
    setMode(id) { mode = id; target = id === 'plan' ? 0 : 1;
      const c = id === 'plan' ? [[0.4, 11.5, 2.2], [0.4, 0, -0.1]] : [[0.6, 8.2, 8.6], [0.4, 0.8, -0.3]];
      camera.position.set(...c[0]); if (controls) { controls.target.set(...c[1]); controls.update(); } else camera.lookAt(...c[1]); },
    settle() { f = target; apply(); },
    update(dt) { if (f !== target) { f += Math.sign(target - f) * Math.min(Math.abs(target - f), dt * 0.8); apply(); } },
    info: {},
  };
  apply();
  return S;
}
