// Time clock defrost, Level 2 L3. A 24 hour defrost time clock on a panel, about twice life size, with four trippers
// set at 02:00, 08:00, 14:00 and 20:00 and a 40 minute fail safe. The dial face carries the day as a ring: gold for
// refrigeration and red for defrost. A solid red arc is the defrost the termination thermostat ended, about 22 minutes
// in this example. The dashed red outline is the 40 minute fail safe. Beside the clock a unit cooler shows the
// termination sensor clipped to the coil. The second view is the worst case from Example 4: termination has failed,
// every defrost runs the full 40 minutes, 4 x 40 = 160 min off, which leaves 21.3 h a day to refrigerate.
export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55 }, o));
  const RED = 0xd2181f, GOLD = 0xffbc00, INK = 0x1a1512, STEEL = 0x8a9096;
  const STARTS = [2, 8, 14, 20], FS = 40, TERM = 22;

  // ---------------------------------------------------------------- wall, panel and clock body
  const wall = P.box(3.2, 1.8, 0.05, std(0xe5e0da, { roughness: 0.9 }), 0.005); wall.position.set(0.3, 0.9, -0.05); scene.add(wall);
  const panel = P.box(0.95, 0.95, 0.12, std(0xd8dadc), 0.02); panel.position.set(-0.45, 0.95, 0.04); scene.add(panel);
  const body = P.cyl(0.36, 0.08, std(0x2a2c30), 64); body.rotation.x = Math.PI / 2; body.position.set(-0.45, 0.95, 0.14); scene.add(body);
  const R = 0.33;
  let fail = false;
  const face = P.decal(2 * R, 2 * R, () => {}, 1800);
  face.position.set(-0.45, 0.95, 0.182); scene.add(face);
  const ang = h => -Math.PI / 2 + (h / 24) * Math.PI * 2;      // canvas angle, 00:00 at the top, clockwise
  const draw = () => {
    const c = face.material.map.image, g = c.getContext('2d'), W = c.width, H = c.height, cx = W / 2, cy = H / 2, r = W / 2;
    g.clearRect(0, 0, W, H);
    g.fillStyle = hx(0xfbf9f7); g.beginPath(); g.arc(cx, cy, r * 0.99, 0, Math.PI * 2); g.fill();
    // day ring: gold refrigeration, red defrost
    const ring = (a0, a1, col, wdt) => { g.strokeStyle = col; g.lineWidth = wdt; g.beginPath(); g.arc(cx, cy, r * 0.8, a0, a1); g.stroke(); };
    ring(0, Math.PI * 2, hx(GOLD), r * 0.16);
    STARTS.forEach(h => {
      const run = fail ? FS : TERM;
      ring(ang(h), ang(h + run / 60), hx(RED), r * 0.16);
      g.save(); g.setLineDash([r * 0.03, r * 0.02]); g.strokeStyle = hx(0x9e1217); g.lineWidth = r * 0.012;
      g.beginPath(); g.arc(cx, cy, r * 0.9, ang(h), ang(h + FS / 60)); g.stroke();
      g.beginPath(); g.arc(cx, cy, r * 0.7, ang(h), ang(h + FS / 60)); g.stroke(); g.restore();
    });
    // hour ticks and numbers
    g.fillStyle = hx(INK); g.strokeStyle = hx(INK); g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let h = 0; h < 24; h++) {
      const a = ang(h), r0 = r * (h % 3 === 0 ? 0.6 : 0.64), r1 = r * 0.68;
      g.lineWidth = h % 3 === 0 ? r * 0.012 : r * 0.006;
      g.beginPath(); g.moveTo(cx + r0 * Math.cos(a), cy + r0 * Math.sin(a)); g.lineTo(cx + r1 * Math.cos(a), cy + r1 * Math.sin(a)); g.stroke();
      if (h % 3 === 0) { g.font = 'bold ' + Math.round(r * 0.08) + 'px Arial'; g.fillText(String(h).padStart(2, '0'), cx + r * 0.5 * Math.cos(a), cy + r * 0.5 * Math.sin(a)); }
    }
    g.font = 'bold ' + Math.round(r * 0.07) + 'px Arial'; g.fillText('24 h DEFROST TIMER', cx, cy - r * 0.2);
    g.font = Math.round(r * 0.06) + 'px Arial'; g.fillText('fail safe ' + FS + ' min', cx, cy + r * 0.22);
    face.material.map.needsUpdate = true;
  };
  // trippers on the rim and the time pointer
  STARTS.forEach(h => {
    const a = (h / 24) * Math.PI * 2, t = P.box(0.03, 0.05, 0.035, std(RED, { metalness: 0.3 }), 0.004);
    t.position.set(-0.45 + Math.sin(a) * (R + 0.045), 0.95 + Math.cos(a) * (R + 0.045), 0.15); t.rotation.z = -a; scene.add(t);
  });
  const hub = P.cyl(0.03, 0.03, std(STEEL, { metalness: 0.7 }), 24); hub.rotation.x = Math.PI / 2; hub.position.set(-0.45, 0.95, 0.2); scene.add(hub);
  const ptr = P.box(0.012, 0.3, 0.008, std(INK), 0.003); ptr.geometry.translate(0, 0.15, 0); ptr.position.set(-0.45, 0.95, 0.205); scene.add(ptr);
  const clock = 9.5;                                            // pointer shows 09:30 in this example
  ptr.rotation.z = -(clock / 24) * Math.PI * 2;
  const knob = P.cyl(0.035, 0.03, std(0x4a4e54), 20); knob.rotation.x = Math.PI / 2; knob.position.set(-0.15, 0.66, 0.12); scene.add(knob);

  // ---------------------------------------------------------------- unit cooler with termination sensor
  const uc = P.box(1.1, 0.42, 0.5, std(0xe8eaec, { metalness: 0.2 }), 0.02); uc.position.set(1.05, 1.38, 0.25); scene.add(uc);
  const coil = P.finCoil ? P.finCoil({ w: 0.95, h: 0.3, d: 0.08 }) : P.box(0.95, 0.3, 0.08, std(0xb9c0c6, { metalness: 0.6 }), 0.004);
  coil.position.set(1.05, 1.36, 0.52); scene.add(coil);
  const fanG = P.cyl(0.11, 0.02, std(0x2a2c30), 30); fanG.rotation.x = Math.PI / 2;
  [0.8, 1.3].forEach(x => { const f = fanG.clone(); f.position.set(x, 1.38, 0.0); scene.add(f); });
  const sensor = P.cyl(0.014, 0.08, std(0x1a1a1a), 16); sensor.rotation.z = Math.PI / 2; sensor.position.set(1.5, 1.24, 0.58); scene.add(sensor);
  const wire = P.tube([V(1.46, 1.24, 0.58), V(1.3, 1.05, 0.5), V(0.4, 0.9, 0.2), V(-0.03, 0.95, 0.12)], 0.006, std(0x1a1a1a));
  scene.add(wire);

  // ---------------------------------------------------------------- labels
  const Lb = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  const lTrip = Lb('trippers at 02:00, 08:00, 14:00 and 20:00 start defrost', V(-0.45, 1.36, 0.16));
  const lKnob = Lb('fail safe set to 40 min', V(-0.15, 0.6, 0.14));
  const lSens = Lb('', V(1.05, 1.08, 0.6));
  const lCoil = Lb('unit cooler', V(1.05, 1.64, 0.3));
  const state = Lb('', V(0.3, 0.3, 0.3), 'hi');
  let mode = 'normal';
  const show = () => {
    fail = mode === 'fail';
    draw();
    lSens.setText(fail ? 'termination failed: defrost runs to fail safe' : 'termination sensor ends defrost at about 22 min');
    state.setText(fail ? 'Worst case: 4 x 40 = 160 min off, 24 - 2.67 = 21.3 h a day to refrigerate' : 'Normal: four defrosts of about 22 min each, ended by temperature')
  };
  const S = {
    camera: { pos: [0.4, 1.05, 3.0], target: [0.4, 0.98, 0], fov: 42 },
    floorY: 0,
    minDistance: 0.5,
    modes: [{ id: 'normal', label: 'Ended by temperature' }, { id: 'fail', label: 'Termination failed' }],
    setMode(id) { mode = id; show(); },
    settle() {},
    update() {},
    info: {},
  };
  show();
  return S;
}
