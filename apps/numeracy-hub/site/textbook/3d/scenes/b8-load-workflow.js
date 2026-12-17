// Software load calculation workflow, Level 2 B8. A desk with a model of the house, a laptop running a load program
// (generic, not a real product) and a clipboard with the manual check. Above, the five steps of the workflow, with the
// manual check lit. The west wall of the model glows with its heat loss. Worked example 6 from the text: a 20 m2 wall,
// U 0.30 W/(m2 K), 21 C inside and -20 C outside, so q = 0.30 x 20 x 41 = 246 W by hand against 250 W from the program.
// The error view shows the data entry mistake the text warns about: the wall's 215 sq ft typed into a metric field as
// 215 m2. The program then shows 0.30 x 215 x 41 = 2644.5 W, about ten times the hand check. All values are examples.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const css = hex => new THREE.Color(hex).getStyle();
  const U = 0.3, TI = 21, TO = -20, DT = TI - TO;

  // ---------------------------------------------------------------- desk
  const top = P.box(2.0, 0.05, 0.95, new THREE.MeshStandardMaterial({ color: 0xa47a52, roughness: 0.55 }), 0.01); top.position.set(0, 0.74, 0); scene.add(top);
  [[-0.92, -0.4], [0.92, -0.4], [-0.92, 0.4], [0.92, 0.4]].forEach(([x, z]) => { const l = P.box(0.05, 0.72, 0.05, new THREE.MeshStandardMaterial({ color: 0x3a3d42 }), 0.006); l.position.set(x, 0.36, z); scene.add(l); });
  const TY = 0.765;

  // ---------------------------------------------------------------- model house
  const H = new THREE.Group(); H.position.set(-0.55, TY, 0.05); H.rotation.y = 0.75; scene.add(H);
  const wallM = new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.7 });
  const base = P.box(0.6, 0.02, 0.45, new THREE.MeshStandardMaterial({ color: 0x6f8f4e, roughness: 0.9 }), 0.004); base.position.y = 0.01; H.add(base);
  const westM = new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.7, emissive: 0x000000 });
  const wall = (w, h, d, x, z, m = wallM) => { const b = P.box(w, h, d, m, 0.003); b.position.set(x, 0.02 + h / 2, z); H.add(b); return b; };
  const west = wall(0.012, 0.18, 0.36, -0.24, 0, westM);
  wall(0.012, 0.18, 0.36, 0.24, 0); wall(0.48, 0.18, 0.012, 0, -0.18);
  const front = wall(0.48, 0.18, 0.012, 0, 0.18); front.material = wallM.clone(); front.material.transparent = true; front.material.opacity = 0.25;
  const roofM = new THREE.MeshStandardMaterial({ color: 0x5a3a2a, roughness: 0.6 });
  [-1, 1].forEach(s => { const r = P.box(0.52, 0.012, 0.25, roofM, 0.002); r.position.set(0, 0.25, s * 0.09); r.rotation.x = s * 0.6; H.add(r); });
  [[0.1, -0.1], [-0.05, 0.08]].forEach(([x, z]) => { const d = P.box(0.012, 0.12, 0.012, wallM, 0.002); d.position.set(x, 0.08, z); H.add(d); });
  const win = P.box(0.004, 0.06, 0.1, new THREE.MeshStandardMaterial({ color: 0x8fc8ff, emissive: 0x1a3a5a, emissiveIntensity: 0.4 }), 0.001); win.position.set(-0.247, 0.12, 0.08); H.add(win);
  // heat arrows leaving the west wall
  const arrowM = new THREE.MeshStandardMaterial({ color: 0xff6a2a, emissive: 0xc23a10, emissiveIntensity: 0.6, transparent: true, opacity: 0.9 });
  const arrows = [];
  for (let i = 0; i < 9; i++) { const g = new THREE.Group(); const sh = P.cyl(0.004, 0.06, arrowM, 8); sh.rotation.z = Math.PI / 2; sh.position.x = -0.03; g.add(sh);
    const hd = new THREE.Mesh(new THREE.ConeGeometry(0.01, 0.022, 10), arrowM); hd.rotation.z = Math.PI / 2; hd.position.x = -0.07; g.add(hd);
    g.position.set(-0.26, 0.05 + (i % 3) * 0.055, -0.12 + Math.floor(i / 3) * 0.12); H.add(g); arrows.push(g); }

  // ---------------------------------------------------------------- laptop with the load program
  const L = new THREE.Group(); L.position.set(0.18, TY, -0.05); L.rotation.y = -0.2; scene.add(L);
  const dark = new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.45, metalness: 0.4 });
  const kb = P.box(0.46, 0.018, 0.32, dark, 0.006); kb.position.set(0, 0.009, 0.06); L.add(kb);
  const lid = new THREE.Group(); lid.position.set(0, 0.018, -0.1); lid.rotation.x = -0.22; L.add(lid);
  const lidB = P.box(0.46, 0.3, 0.012, dark, 0.006); lidB.position.set(0, 0.15, 0); lid.add(lidB);
  const scr = P.decal(0.42, 0.26, (g, W, Hh) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, Hh); }, 3200);
  scr.material = new THREE.MeshBasicMaterial({ map: scr.material.map, toneMapped: false }); scr.position.set(0, 0.15, 0.0065); lid.add(scr);
  const drawScreen = (area, q, bad) => {
    const c = scr.material.map.image, g = c.getContext('2d'), W = c.width, Hh = c.height;
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, Hh);
    g.fillStyle = css(0x16338c); g.fillRect(0, 0, W, Hh * 0.12); g.fillStyle = '#ffffff'; g.font = 'bold ' + Math.round(Hh * 0.07) + 'px Arial'; g.fillText('LOAD PROGRAM   heat loss by surface', W * 0.03, Hh * 0.085);
    const rows = [['Surface', 'Area m²', 'U', 'ΔT K', 'Loss W'], ['Wall W1 (west)', area.toFixed(1), '0.30', '41', String(q)], ['Window W1', '1.2', '1.60', '41', '79'], ['Wall N1', '14.0', '0.30', '41', '172'], ['Roof', '60.0', '0.15', '41', '369']];
    const xs = [0.03, 0.4, 0.58, 0.72, 0.86];
    rows.forEach((r, i) => { const y = Hh * (0.25 + i * 0.13);
      if (i === 1) { g.fillStyle = bad ? '#F8EDE6' : '#fff8e6'; g.fillRect(0, y - Hh * 0.09, W, Hh * 0.12); }
      g.fillStyle = i === 0 ? '#625d58' : (i === 1 && bad ? '#9A4524' : '#1a1512'); g.font = (i === 0 ? '' : 'bold ') + Math.round(Hh * 0.062) + 'px Arial';
      r.forEach((v, j) => g.fillText(v, W * xs[j], y)); });
    g.fillStyle = '#625d58'; g.font = Math.round(Hh * 0.05) + 'px Arial'; g.fillText('example values', W * 0.03, Hh * 0.95);
    scr.material.map.needsUpdate = true;
  };

  // ---------------------------------------------------------------- clipboard with the hand check
  const C = new THREE.Group(); C.position.set(0.72, TY + 0.2, 0.12); C.rotation.set(-0.35, -0.3, 0); scene.add(C);
  const prop = P.box(0.02, 0.22, 0.02, new THREE.MeshStandardMaterial({ color: 0x3a3d42 }), 0.004); prop.position.set(0.72, TY + 0.1, 0.02); prop.rotation.x = 0.4; scene.add(prop);
  C.add(P.box(0.3, 0.4, 0.006, new THREE.MeshStandardMaterial({ color: 0x8a6a42, roughness: 0.6 }), 0.004));
  const paper = P.decal(0.28, 0.36, (g, W, Hh) => { g.fillStyle = '#fffdf6'; g.fillRect(0, 0, W, Hh); }, 3200);
  paper.material = new THREE.MeshBasicMaterial({ map: paper.material.map, toneMapped: false }); paper.position.z = 0.0035; C.add(paper);
  const clip = P.box(0.08, 0.03, 0.012, new THREE.MeshStandardMaterial({ color: 0xc9ced3, metalness: 0.8, roughness: 0.3 }), 0.003); clip.position.set(0, 0.19, 0.006); C.add(clip);
  const drawPaper = (prog, bad) => {
    const c = paper.material.map.image, g = c.getContext('2d'), W = c.width, Hh = c.height;
    g.fillStyle = '#fffdf6'; g.fillRect(0, 0, W, Hh); g.strokeStyle = '#b8d4ee'; g.lineWidth = 3;
    for (let y = Hh * 0.16; y < Hh; y += Hh * 0.075) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.fillStyle = '#1f3a8a'; g.font = 'italic ' + Math.round(Hh * 0.045) + 'px Georgia';
    const lines = ['Manual check, wall W1', 'A = 20 m²  (from drawings)', 'U = 0.30 W/(m²·K)', 'ΔT = 21 − (−20) = 41 K', 'q = 0.30 × 20 × 41', '   = 246 W', 'program says ' + prog + ' W'];
    lines.forEach((t, i) => g.fillText(t, W * 0.06, Hh * (0.14 + i * 0.075)));
    g.font = 'bold ' + Math.round(Hh * 0.06) + 'px Arial'; g.fillStyle = bad ? '#9A4524' : '#166342';
    g.fillText(bad ? '✗ 10× too big' : '✓ right range', W * 0.06, Hh * 0.82);
    paper.material.map.needsUpdate = true;
  };

  // ---------------------------------------------------------------- the workflow steps
  const STEPS = ['Gather data', 'Enter inputs', 'Run and read', 'Manual check', 'Schedule out'];
  const tiles = STEPS.map((s, i) => {
    const x = -0.84 + i * 0.42;
    const t = P.decal(0.34, 0.12, (g, W, Hh) => { g.fillStyle = i === 3 ? css(0xffbc00) : css(0x16338c); g.fillRect(0, 0, W, Hh); g.fillStyle = i === 3 ? '#1a1512' : '#ffffff'; g.font = 'bold ' + Math.round(Hh * 0.34) + 'px Arial'; g.textAlign = 'center'; g.fillText((i + 1) + '. ' + s, W / 2, Hh * 0.62); }, 2000);
    t.material = new THREE.MeshBasicMaterial({ map: t.material.map, toneMapped: false }); t.position.set(x, 1.48, -0.3); scene.add(t);
    if (i < 4) { const a = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.04, 3), new THREE.MeshBasicMaterial({ color: 0x625d58 })); a.rotation.z = -Math.PI / 2; a.position.set(x + 0.21, 1.48, -0.3); scene.add(a); }
    return t;
  });

  // ---------------------------------------------------------------- labels
  const Lb = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  const lab = {
    wall: Lb('west wall: 20 m², U 0.30, 21°C in, −20°C out', V(-0.75, TY + 0.36, 0.05)),
    prog: Lb('', V(0.18, TY + 0.42, 0.05)),
    hand: Lb('', V(0.62, TY + 0.48, 0.2)),
  };
  const state = Lb('', V(0, 1.68, -0.3), 'hi');

  let mode = 'check', t = 0;
  const pose = () => {
    const bad = mode === 'error';
    const area = bad ? 215 : 20, q = bad ? Math.round(U * 215 * DT) : 250;
    drawScreen(area, q, bad); drawPaper(q, bad);
    westM.emissive.setHex(bad ? 0x7a0a0a : 0x6a2a00);
    lab.prog.setText(bad ? 'program: 215 typed in a m² field, ' + q + ' W' : 'program: 250 W for wall W1');
    lab.hand.setText(bad ? 'hand check 246 W: about ten times less, find the entry error' : 'hand check: 0.30 × 20 × 41 = 246 W, agrees with 250 W');
    state.setText(bad ? 'A data entry error: the wall was entered as 215 m² (its size in square feet). The manual check catches it'
      : 'Worked example 6: the manual check confirms the program is in the right range (example values)');
  };
  const S = {
    camera: { pos: [0.05, 1.55, 1.95], target: [0.05, 1.0, 0], fov: 40 },
    floorY: 0,
    minDistance: 0.3,
    modes: [{ id: 'check', label: 'Manual check agrees' }, { id: 'error', label: 'Data entry error' }],
    setMode(id) { mode = id; pose(); },
    settle() { pose(); },
    update(dt) { t += dt; const k = mode === 'error' ? 2.5 : 1; arrows.forEach((a, i) => { const f = (t * 0.6 + i * 0.13) % 1; a.position.x = -0.26 - f * 0.08 * k; a.children.forEach(c => c.material.opacity = 0.9 * (1 - f)); a.scale.setScalar(mode === 'error' ? 1.6 : 1); }); },
    info: {},
  };
  pose(); S.update(0);
  return S;
}
