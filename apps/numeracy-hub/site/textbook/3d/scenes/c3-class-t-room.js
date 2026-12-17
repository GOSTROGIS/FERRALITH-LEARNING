// Machinery room for ammonia (formerly Class T), Level 2 C3. A cutaway room with the front wall and roof left off:
// compressor skids and a receiver on steel piping, pipes leaving through sealed wall penetrations, a refrigerant
// detector with a live ppm display and a strobe, an exhaust fan high in the outside wall, a self-closing door straight
// to the outdoors, a second door that reaches the building only through a vestibule, and a no-flame sign. Outside,
// beside the door, are the emergency stop for the machinery and the fan switch on its own circuit.
// The slider sets the detector reading. At the 300 ppm alarm point (the figure the text quotes from provincial
// summaries of B52) the detector starts the fan and the strobe flashes. The leak cloud and the readings are an
// illustration, not a model of a real release.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const W = 4.4, D = 3.2, H = 3.0, T = 0.16, ALARM = 300;
  const wallM = new THREE.MeshStandardMaterial({ color: 0xd9d4cc, roughness: 0.9 });
  const floorM = new THREE.MeshStandardMaterial({ color: 0xa9a59e, roughness: 0.95 });
  const outM = new THREE.MeshStandardMaterial({ color: 0x8f9a86, roughness: 1 });
  const steelM = new THREE.MeshStandardMaterial({ color: 0x5b6168, metalness: 0.6, roughness: 0.45 });
  const skidM = new THREE.MeshStandardMaterial({ color: 0x2f5f9e, metalness: 0.3, roughness: 0.5 });
  const doorM = new THREE.MeshStandardMaterial({ color: 0x9e1217, metalness: 0.3, roughness: 0.5 });
  const box = (w, h, d, mat, x, y, z) => { const b = P.box(w, h, d, mat, 0.008); b.position.set(x, y, z); scene.add(b); return b; };
  const flat = (mesh) => { mesh.material = new THREE.MeshBasicMaterial({ map: mesh.material.map, toneMapped: false, transparent: true }); return mesh; };
  const sign = (lines, w, h, bg, fg, ry, x, y, z) => {
    const d = flat(P.decal(w, h, (g, Wp, Hp) => {
      g.fillStyle = bg; g.fillRect(0, 0, Wp, Hp); g.strokeStyle = fg; g.lineWidth = Hp * 0.04; g.strokeRect(4, 4, Wp - 8, Hp - 8);
      g.fillStyle = fg; g.textAlign = 'center'; const fs = Hp / (lines.length + 1.2);
      lines.forEach((t, i) => { let px = Math.round(fs * (i ? 0.8 : 1)); const f = () => (i ? '' : 'bold ') + px + 'px Arial'; g.font = f(); while (g.measureText(t).width > Wp * 0.9 && px > 6) { px--; g.font = f(); } g.fillText(t, Wp / 2, fs * (i + 1.15)); });
    }, 700));
    d.rotation.y = ry; d.position.set(x, y, z); scene.add(d); return d;
  };

  // ---------------------------------------------------------------- envelope
  box(W + 2.6, 0.06, D + 1.0, outM, 1.3, -0.03, 0);                       // ground outside
  box(W, 0.08, D, floorM, 0, 0.01, 0);                                     // room floor
  box(W + T, H, T, wallM, 0, H / 2, -D / 2);                               // back wall
  const DZ0 = 0.35, DZ1 = 1.3, DH = 2.15;                                  // outdoor door opening (right wall)
  const ghostM = new THREE.MeshStandardMaterial({ color: 0xd9d4cc, roughness: 0.9, transparent: true, opacity: 0.22, depthWrite: false });
  box(T, H, DZ0 + D / 2, ghostM, W / 2, H / 2, (-D / 2 + DZ0) / 2);
  box(T, H, D / 2 - DZ1, ghostM, W / 2, H / 2, (DZ1 + D / 2) / 2);
  box(T, H - DH, DZ1 - DZ0, ghostM, W / 2, DH + (H - DH) / 2, (DZ0 + DZ1) / 2);
  box(0.06, DH - 0.02, DZ1 - DZ0 - 0.04, doorM, W / 2 + 0.05, DH / 2, (DZ0 + DZ1) / 2);
  box(0.05, 0.05, 0.35, m.charcoal, W / 2 + 0.1, DH - 0.12, DZ1 - 0.3);   // door closer
  box(T, H, D, wallM, -W / 2, H / 2, 0);                                   // left wall, building side
  box(0.06, 2.05, 0.85, doorM, -W / 2 + 0.11, 1.03, 0.6);                  // door to the vestibule
  box(1.0, 2.5, 1.3, new THREE.MeshStandardMaterial({ color: 0xc4bfb6, roughness: 0.9, transparent: true, opacity: 0.45, depthWrite: false }), -W / 2 - 0.58, 1.25, 0.6);
  sign(['EXIT TO OUTDOORS'], 0.8, 0.18, hx(0x166342), hx(0xffffff), -Math.PI / 2, W / 2 - 0.1, DH + 0.2, (DZ0 + DZ1) / 2);
  sign(['VESTIBULE', 'to building'], 0.7, 0.26, hx(0xf4f5f6), hx(0x1a1a1a), Math.PI / 2, -W / 2 + 0.1, 2.3, 0.6);
  sign(['NO OPEN FLAME', 'no hot surfaces'], 0.44, 0.28, hx(0xfff8e6), hx(0x9e1217), Math.PI / 2, -W / 2 + 0.1, 1.5, 1.35);

  // ---------------------------------------------------------------- machinery
  const skid = (x, z) => {
    box(1.5, 0.14, 0.8, skidM, x, 0.12, z);
    const body = P.cyl(0.22, 0.75, new THREE.MeshStandardMaterial({ color: 0x3c6fb3, metalness: 0.35, roughness: 0.45 }), 32);
    body.rotation.z = Math.PI / 2; body.position.set(x - 0.3, 0.48, z); scene.add(body);
    const mot = P.fanMotor(0.2, 0.55); mot.rotation.y = Math.PI / 2; mot.position.set(x + 0.42, 0.45, z); scene.add(mot);
    return V(x - 0.3, 0.7, z);
  };
  const c1 = skid(-0.9, -0.85), c2 = skid(-0.9, 0.45);
  const rcv = P.receiver(1.6, 0.26); rcv.position.set(1.0, 0.55, -1.05); scene.add(rcv);
  [-0.55, 0.55].forEach(dx => box(0.1, 0.3, 0.5, steelM, 1.0 + dx, 0.17, -1.05));
  const run = (pts, r) => { const t = P.tube(pts, r, steelM, { bend: 0.12 }); scene.add(t); return t; };
  run([c1, V(c1.x, 2.45, c1.z), V(c1.x, 2.45, -D / 2 + 0.05)], 0.05);
  run([c2, V(c2.x, 2.25, c2.z), V(0.2, 2.25, c2.z), V(0.2, 2.25, -D / 2 + 0.05)], 0.05);
  run([V(1.0, 0.82, -1.05), V(1.0, 2.05, -1.05), V(1.0, 2.05, -D / 2 + 0.05)], 0.035);
  // sealed penetrations: collars where the pipes pass through the back wall
  const sealM = new THREE.MeshStandardMaterial({ color: 0xd2181f, roughness: 0.6 });
  [[c1.x, 2.45, 0.05], [0.2, 2.25, 0.05], [1.0, 2.05, 0.035]].forEach(([x, y, r]) => {
    const c = new THREE.Mesh(new THREE.TorusGeometry(r + 0.03, 0.022, 12, 32), sealM); c.position.set(x, y, -D / 2 + T / 2 + 0.01); scene.add(c);
  });
  const leakP = V(1.62, 0.82, -1.05);
  const valve = P.serviceValve(0.03); valve.scale.setScalar(2.5); valve.position.copy(leakP); scene.add(valve);

  // ---------------------------------------------------------------- detector, strobe, fan
  box(0.34, 0.42, 0.12, new THREE.MeshStandardMaterial({ color: 0xf4f5f6, roughness: 0.5 }), 1.75, 1.7, -D / 2 + T / 2 + 0.06);
  const disp = P.decal(0.26, 0.16, () => {}, 900);
  disp.material = new THREE.MeshBasicMaterial({ map: disp.material.map, toneMapped: false });
  disp.position.set(1.75, 1.76, -D / 2 + T / 2 + 0.125); scene.add(disp);
  const strobeM = new THREE.MeshStandardMaterial({ color: 0xd2181f, emissive: 0xd2181f, emissiveIntensity: 0, transparent: true, opacity: 0.9 });
  const strobe = new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), strobeM);
  strobe.position.set(1.75, 1.92, -D / 2 + T / 2 + 0.06); scene.add(strobe);
  const FY = 2.4, FZ = -0.9;
  const fan = P.propFan({ r: 0.32 }); const fanG = new THREE.Group(); fanG.add(fan); fanG.rotation.y = Math.PI / 2;
  fanG.position.set(W / 2 - 0.02, FY, FZ); scene.add(fanG);
  const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, T + 0.12, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0x4a4e54, metalness: 0.5, roughness: 0.4, side: THREE.DoubleSide }));
  shroud.rotation.z = Math.PI / 2; shroud.position.set(W / 2, FY, FZ); scene.add(shroud);
  const guard = P.fanGuard(0.36); guard.rotation.y = Math.PI / 2; guard.position.set(W / 2 - 0.1, FY, FZ); scene.add(guard);
  box(0.35, 0.06, 0.9, m.galv, W / 2 + 0.25, FY + 0.45, FZ);              // weather hood outside

  // ---------------------------------------------------------------- emergency station outside the door
  const ex = W / 2 + T / 2 + 0.03, EZ = DZ1 + 0.45;
  box(0.06, 0.6, 0.42, new THREE.MeshStandardMaterial({ color: 0xffbc00, roughness: 0.5 }), ex, 1.45, EZ);
  const btn = new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xd2181f, roughness: 0.35 }));
  btn.rotation.z = -Math.PI / 2; btn.position.set(ex + 0.03, 1.5, EZ); scene.add(btn);
  sign(['EMERGENCY STOP', 'refrigeration machinery'], 0.4, 0.16, hx(0xd2181f), hx(0xffffff), Math.PI / 2, ex + 0.035, 1.27, EZ);
  box(0.06, 0.36, 0.3, new THREE.MeshStandardMaterial({ color: 0xe8e6e1, roughness: 0.5 }), ex, 1.45, EZ + 0.55);
  box(0.05, 0.1, 0.03, m.charcoal, ex + 0.05, 1.47, EZ + 0.55);            // fan switch toggle
  sign(['VENT FAN', 'own circuit'], 0.28, 0.13, hx(0xf4f5f6), hx(0x1a1a1a), Math.PI / 2, ex + 0.035, 1.21, EZ + 0.55);

  // ---------------------------------------------------------------- leak cloud
  const NC = 140, cloudM = new THREE.MeshBasicMaterial({ color: 0xb9d6e8, transparent: true, opacity: 0.0, depthWrite: false });
  const cloud = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), cloudM, NC); scene.add(cloud);
  const rnd = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
  const dummy = new THREE.Object3D();

  // ---------------------------------------------------------------- labels
  const Lb = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  Lb('tight, fire-resistive room', V(-0.6, H + 0.25, -D / 2), 'lo');
  Lb('compressors and vessels', V(-0.9, 1.05, 0.45));
  Lb('pipe holes sealed', V(0.2, 2.62, -D / 2 + 0.1));
  Lb('detector: starts fan, alarms', V(1.75, 2.15, -D / 2 + 0.2));
  Lb('exhaust fan to outdoors', V(W / 2 + 0.2, FY + 0.75, FZ));
  Lb('self-closing door to outside', V(W / 2 + 0.3, DH + 0.1, DZ1));
  Lb('switches just outside the room', V(ex + 0.2, 1.95, EZ + 0.28), 'lo');
  Lb('other exits via a vestibule', V(-W / 2 - 0.58, 2.75, 0.6));
  const state = Lb('', V(0.4, H + 0.85, 0), 'hi');

  let ppm = 0, t = 0;
  const PRESET = { normal: 0, leak: 350 };
  const show = () => {
    const alarm = ppm >= ALARM;
    const g = disp.material.map.image.getContext('2d'), w = g.canvas.width, h = g.canvas.height;
    g.fillStyle = alarm ? hx(0x9e1217) : hx(0x1a1a1a); g.fillRect(0, 0, w, h);
    g.fillStyle = alarm ? hx(0xffffff) : hx(0xffebb2); g.textAlign = 'center';
    g.font = 'bold ' + Math.round(h * 0.42) + 'px Arial'; g.fillText(Math.round(ppm) + ' ppm', w / 2, h * 0.5);
    g.font = Math.round(h * 0.2) + 'px Arial'; g.fillText(alarm ? 'NH3 ALARM: FAN ON' : 'NH3 normal', w / 2, h * 0.82);
    disp.material.map.needsUpdate = true;
    cloudM.opacity = Math.min(0.32, ppm / 500 * 0.32);
    state.setText(alarm ? 'At or above the 300 ppm alarm point: the detector starts the exhaust fan and sounds the alarm'
      : ppm > 0 ? 'Ammonia detected, still below the 300 ppm alarm point' : 'No ammonia detected: no alarm');
  };
  const S = {
    camera: { pos: [5.6, 4.6, 6.6], target: [0.5, 1.2, -0.2], fov: 40 },
    floorY: -0.06,
    minDistance: 1,
    modes: [{ id: 'normal', label: 'Normal' }, { id: 'leak', label: 'Leak: alarm' }],
    sliders: [{ id: 'ppm', label: 'Detector reading', min: 0, max: 500, step: 5, value: 0, unit: ' ppm' }],
    setMode(id) { ppm = PRESET[id]; show(); S.sliders[0].sync && S.sliders[0].sync(ppm); },
    setSlider(id, v) { ppm = v; show(); },
    settle() { t = 0.3; show(); },
    update(dt) {
      t += dt;
      const alarm = ppm >= ALARM;
      if (alarm) fan.userData.spin(dt, 600);
      strobeM.emissiveIntensity = alarm ? (Math.sin(t * 12) > 0 ? 2.2 : 0.2) : 0;
      const spread = 0.25 + 0.9 * ppm / 500;
      for (let i = 0; i < NC; i++) {
        const a = (rnd(i, 1) + t * 0.05 * (0.5 + rnd(i, 2))) % 1;
        dummy.position.set(leakP.x - 0.1 - a * spread * (0.4 + rnd(i, 3)), leakP.y + a * spread * 1.4 * rnd(i, 4), leakP.z + (rnd(i, 5) - 0.5) * spread * 1.2);
        dummy.scale.setScalar(ppm > 0 ? 0.05 + a * 0.16 : 0.0001); dummy.updateMatrix(); cloud.setMatrixAt(i, dummy.matrix);
      }
      cloud.instanceMatrix.needsUpdate = true;
    },
    info: {},
  };
  show(); S.update(0);
  return S;
}
