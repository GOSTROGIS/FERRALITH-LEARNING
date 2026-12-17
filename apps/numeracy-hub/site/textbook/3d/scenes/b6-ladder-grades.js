// Ladder duty rating, Level 1 B6 worked example 2. Load ratings from CSA Z11-18 (as published by CCOHS).
// The 92 kg technician, 4 kg PPE and 9 kg tools are illustrative. A 1.8 m (6 ft) stepladder carries the
// technician on its third step. A meter beside it compares the 105 kg load with the rating on the label.
// Modes: g1a (Grade 1A, 136 kg, carries it) and g2 (Grade 2, 102 kg, overloaded).
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const m = P.mats();
  const at = (o, x, y, z, parent = scene) => { o.position.set(x, y, z); parent.add(o); return o; };

  at(P.box(2.4, 0.04, 1.6, m.cabinet, 0.01), 0.2, -0.02, 0.2);

  // stepladder: front section with steps, rear legs, top cap, spreaders. Pivot at the top cap.
  const H = 1.8, A = 0.2;
  const front = new THREE.Group(); front.position.set(0, H, 0); front.rotation.x = -A; scene.add(front);
  const rear = new THREE.Group(); rear.position.set(0, H, 0); rear.rotation.x = A; scene.add(rear);
  const rail = m.yellowPaint;
  [-1, 1].forEach(s => {
    at(P.box(0.03, H / Math.cos(A), 0.075, rail, 0.004), s * 0.24, -H / Math.cos(A) / 2, 0, front);
    at(P.box(0.03, H / Math.cos(A), 0.05, rail, 0.004), s * 0.24, -H / Math.cos(A) / 2, 0, rear);
    const foot = P.box(0.05, 0.03, 0.09, m.rubber, 0.004); at(foot, s * 0.24, -H / Math.cos(A) + 0.015, 0, front);
    const foot2 = P.box(0.05, 0.03, 0.07, m.rubber, 0.004); at(foot2, s * 0.24, -H / Math.cos(A) + 0.015, 0, rear);
  });
  const STEP = 0.3;
  for (let k = 1; k <= 5; k++) at(P.box(0.46, 0.025, 0.085, m.alu, 0.003), 0, -k * STEP, 0.0, front);
  for (let k = 1; k <= 3; k++) at(P.box(0.46, 0.02, 0.02, m.alu, 0.002), 0, -k * 0.45, 0, rear);
  at(P.box(0.56, 0.05, 0.16, m.charcoal, 0.008), 0, 0.02, 0.0);
  scene.children[scene.children.length - 1].position.set(0, H + 0.02, 0);
  // spreader bars
  [-1, 1].forEach(s => {
    const y = H - 0.95, zf = 0.95 * Math.tan(A), pts = [V(s * 0.26, y, zf), V(s * 0.26, y + 0.02, 0), V(s * 0.26, y, -zf)];
    scene.add(P.tube(pts, 0.006, m.steel, { bend: 0.002 }));
  });

  // grade label on the right front rail
  const lab = P.decal(0.07, 0.3, () => {}, 2400);
  lab.material = new THREE.MeshBasicMaterial({ map: lab.material.map, toneMapped: false });
  lab.rotation.y = Math.PI / 2; at(lab, 0.257, -0.55, 0, front);

  // technician on step 3, facing the ladder
  const d = 3 * STEP, sy = H - d * Math.cos(A) + 0.013, sz = d * Math.sin(A);
  const man = new THREE.Group(); man.position.set(0, sy, sz + 0.03); scene.add(man);
  const cloth = new THREE.MeshStandardMaterial({ color: 0x2b3f63, roughness: 0.8 });
  const vest = new THREE.MeshStandardMaterial({ color: 0xf2b400, roughness: 0.6 });
  const skin = new THREE.MeshStandardMaterial({ color: 0x8a5a3c, roughness: 0.7 });
  [-1, 1].forEach(s => { const leg = P.cyl(0.055, 0.82, cloth); at(leg, s * 0.09, 0.41, 0, man); at(P.box(0.11, 0.07, 0.24, m.rubber, 0.01), s * 0.09, 0.035, -0.02, man); });
  at(P.box(0.36, 0.56, 0.22, vest, 0.04), 0, 1.1, 0, man);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 32, 20), skin); at(head, 0, 1.5, 0, man);
  const hat = new THREE.Mesh(new THREE.SphereGeometry(0.115, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), m.whitePlastic); at(hat, 0, 1.53, 0, man);
  [-1, 1].forEach(s => { const arm = P.cyl(0.04, 0.55, cloth); arm.rotation.x = 0.9; at(arm, s * 0.21, 1.2, -0.2, man); });
  // tool belt and meter pouch
  at(P.box(0.4, 0.07, 0.25, new THREE.MeshStandardMaterial({ color: 0x5a3a20, roughness: 0.8 }), 0.01), 0, 0.84, 0, man);
  at(P.box(0.12, 0.16, 0.08, new THREE.MeshStandardMaterial({ color: 0x6b4426, roughness: 0.8 }), 0.01), 0.2, 0.74, 0.06, man);
  at(P.box(0.08, 0.13, 0.04, m.redPaint, 0.008), -0.2, 0.76, 0.08, man);

  // load meter: 0 to 180 kg over 1.44 m
  const MX = 0.95, MY = 0.1, PER = 0.008;
  at(P.box(0.14, 180 * PER + 0.04, 0.04, m.charcoal, 0.006), MX, MY + 90 * PER, -0.2);
  const fillMat = new THREE.MeshStandardMaterial({ color: 0x16338c, roughness: 0.4 });
  const fill = at(P.box(0.1, 105 * PER, 0.05, fillMat, 0.004), MX, MY + 105 * PER / 2, -0.19);
  const lineMat = new THREE.MeshBasicMaterial({ color: 0x1a1512 });
  const rateBar = at(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.012, 0.06), lineMat), MX, MY, -0.18);
  for (let kg = 0; kg <= 180; kg += 20) at(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.004, 0.05), lineMat), MX - 0.085, MY + kg * PER, -0.19);
  ctx.label('0 kg', V(MX + 0.12, MY, -0.19));
  ctx.label('180 kg', V(MX + 0.12, MY + 180 * PER, -0.19));
  const lLoad = ctx.label('load 105 kg: 92 + 4 + 9', V(MX + 0.12, MY + 105 * PER, -0.19), { cls: 'lo' });
  const lRate = ctx.label('', V(MX - 0.12, MY, -0.19), { cls: 'hi' });
  const lTitle = ctx.label('', V(0.3, 2.25, 0));

  const G = { g1a: { g: '1A', kg: 136, duty: 'EXTRA HEAVY DUTY' }, g2: { g: '2', kg: 102, duty: 'MEDIUM DUTY' } };
  let mode = 'g1a';
  const drawLabel = c => {
    const cv = lab.material.map.image, g = cv.getContext('2d'), w = cv.width, h = cv.height;
    g.fillStyle = hx(0xffffff); g.fillRect(0, 0, w, h);
    g.fillStyle = hx(0x1a1512); g.fillRect(0, 0, w, h * 0.16);
    g.save(); g.translate(w / 2, h / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center';
    g.fillStyle = hx(0x1a1512); g.font = 'bold ' + Math.round(w * 0.2) + 'px Arial'; g.fillText('CSA Z11 GRADE ' + c.g, 0, -w * 0.08);
    g.font = 'bold ' + Math.round(w * 0.17) + 'px Arial'; g.fillStyle = hx(0xd2181f); g.fillText(c.kg + ' kg  ' + c.duty, 0, w * 0.22);
    g.restore();
    lab.material.map.needsUpdate = true;
  };
  const pose = () => {
    const c = G[mode], over = 105 > c.kg;
    drawLabel(c);
    rateBar.position.y = MY + c.kg * PER;
    lRate.position.copy(V(MX + 0.12, MY + c.kg * PER - (Math.abs(c.kg - 105) < 15 ? 0.1 : 0), -0.19));
    lRate.setText('rating ' + c.kg + ' kg (Grade ' + c.g + ')');
    fillMat.color.setHex(over ? 0xd2181f : 0x16338c);
    lLoad.setText(over ? 'load 105 kg: OVER the rating' : 'load 105 kg: 92 + 4 + 9');
    lTitle.setText(over ? 'Grade 2 ladder: 105 kg is over its 102 kg rating' : 'Grade 1A ladder: 105 kg is inside its 136 kg rating');
  };
  pose();

  return {
    camera: { pos: [2.9, 1.9, 3.7], target: [0.4, 1.15, 0.05], fov: 42 },
    modes: [{ id: 'g1a', label: 'Grade 1A' }, { id: 'g2', label: 'Grade 2' }],
    setMode(id) { mode = id; pose(); },
    update() {},
    settle() { pose(); },
    info: {},
  };
}
