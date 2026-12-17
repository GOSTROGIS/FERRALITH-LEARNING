// Evaporator and condenser temperature differences on an air cooled walk-in cooler, Level 1 F2.
// Normal values are the example in Power Engineering 4th Class, Part B, Book 4, chapter 118: box 2 C, evaporating -6 C,
// outdoor air 24 C, condensing 40 C. The dirty condenser and iced evaporator values are illustrative only, to show the
// direction of the change: a dirty condenser widens the condenser difference and raises the condensing temperature,
// an iced coil widens the evaporator difference and lowers the evaporating temperature.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const phys = o => new THREE.MeshPhysicalMaterial(o);
  const m = P.mats();
  const spin = [];

  const base = P.box(2.2, 0.04, 0.9, m.charcoal, 0.01); base.position.set(0, 0.02, 0); scene.add(base);

  // ---------------------------------------------------------------- condensing unit, left
  const comp = P.hermeticCompressor({ h: 0.3, r: 0.12 }); comp.position.set(-0.85, 0.04, 0.15); scene.add(comp);
  const cond = P.finCoil({ w: 0.5, h: 0.38, d: 0.06, rows: 2, passes: 8, fpi: 14 }); cond.position.set(-0.6, 0.12, -0.25); scene.add(cond);
  const dirt = P.box(0.52, 0.4, 0.004, phys({ color: 0x5a4632, roughness: 1, transparent: true, opacity: 0 }), 0.002); dirt.position.set(-0.6, 0.31, -0.215); scene.add(dirt);
  const cfan = P.propFan({ r: 0.16, blades: 4 }); cfan.position.set(-0.6, 0.31, -0.33); scene.add(cfan); spin.push(cfan);
  ctx.label('condensing unit outdoors', V(-0.7, 0.62, 0));

  // ---------------------------------------------------------------- walk-in box, right, clear walls
  const glass = phys({ color: 0xdfe9f2, roughness: 0.1, transmission: 0.6, transparent: true, opacity: 0.22, depthWrite: false });
  const box = P.box(0.9, 0.62, 0.7, glass, 0.01); box.position.set(0.55, 0.35, 0); scene.add(box);
  const evap = P.finCoil({ w: 0.42, h: 0.22, d: 0.05, rows: 2, passes: 6, fpi: 8 }); evap.position.set(0.55, 0.42, -0.25); scene.add(evap);
  const ice = P.box(0.44, 0.24, 0.07, phys({ color: 0xffffff, roughness: 0.9, transparent: true, opacity: 0 }), 0.01); ice.position.set(0.55, 0.53, -0.25); scene.add(ice);
  const efan = P.propFan({ r: 0.07, blades: 5 }); efan.position.set(0.55, 0.53, -0.18); scene.add(efan); spin.push(efan);
  ctx.label('walk-in cooler', V(0.55, 0.72, 0));
  scene.add(P.tube([V(-0.75, 0.3, -0.25), V(-0.3, 0.3, -0.25), V(-0.3, 0.5, -0.3), V(0.3, 0.5, -0.3)], 0.006, m.copper));
  scene.add(P.tube([V(-0.8, 0.25, 0.15), V(-0.8, 0.25, -0.05), V(-0.2, 0.25, -0.05), V(-0.2, 0.42, -0.35), V(0.33, 0.42, -0.35)], 0.008, m.copper));

  // ---------------------------------------------------------------- temperature ladder screen
  const scr = P.decal(0.5, 0.36, () => {}, 1600); scr.material = new THREE.MeshBasicMaterial({ map: scr.material.map, toneMapped: false }); scr.position.set(0.0, 0.32, 0.43); scene.add(scr);
  const draw = (cnd, air, bx, evp) => {
    const c = scr.material.map.image, g = c.getContext('2d'), W = c.width, H = c.height;
    g.fillStyle = hx(0x16181c); g.fillRect(0, 0, W, H);
    const y = t => H * 0.9 - (t + 20) / 80 * H * 0.8, x0 = W * 0.42;
    g.strokeStyle = hx(0x9aa0a6); g.lineWidth = 4; g.beginPath(); g.moveTo(x0, y(-20)); g.lineTo(x0, y(60)); g.stroke();
    g.font = Math.round(H * 0.045) + 'px Arial'; g.fillStyle = hx(0x9aa0a6); g.textAlign = 'right';
    for (let t = -20; t <= 60; t += 20) g.fillText(t + ' °C', x0 - 12, y(t) + 6);
    const dot = (t, col, txt) => { g.fillStyle = col; g.beginPath(); g.arc(x0, y(t), 10, 0, 7); g.fill(); g.textAlign = 'left'; g.font = 'bold ' + Math.round(H * 0.05) + 'px Arial'; g.fillText(txt, x0 + 22, y(t) + 8); };
    dot(cnd, hx(0xff6b5a), 'condensing ' + cnd + ' °C'); dot(air, hx(0xffbc00), 'outdoor air ' + air + ' °C');
    dot(bx, hx(0x7cc4ff), 'box ' + bx + ' °C'); dot(evp, hx(0x7cc4ff), 'evaporating ' + evp + ' °C');
    const br = (a, b, col, txt) => { const xb = W * 0.93; g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.moveTo(xb - 14, y(a)); g.lineTo(xb, y(a)); g.lineTo(xb, y(b)); g.lineTo(xb - 14, y(b)); g.stroke(); g.fillStyle = col; g.textAlign = 'right'; g.font = 'bold ' + Math.round(H * 0.06) + 'px Arial'; g.fillText(txt, xb - 22, (y(a) + y(b)) / 2 + 10); };
    br(cnd, air, hx(0xff6b5a), (cnd - air) + ' K'); br(bx, evp, hx(0x7cc4ff), (bx - evp) + ' K');
    scr.material.map.needsUpdate = true;
  };
  const lM = ctx.label('', V(0, 0.92, 0));

  const states = {
    normal: { c: 40, e: -6, t: 'Normal: 16 K above the outdoor air, 8 K below the box (the text\'s example)' },
    dirty: { c: 52, e: -6, t: 'Dirty condenser (illustrative): the condenser gap and the head pressure rise' },
    iced: { c: 40, e: -14, t: 'Iced evaporator (illustrative): the evaporator gap grows and the suction pressure falls' },
  };
  let mode = 'normal';
  const pose = () => {
    const s = states[mode];
    dirt.material.opacity = mode === 'dirty' ? 0.75 : 0; ice.material.opacity = mode === 'iced' ? 0.8 : 0;
    draw(s.c, 24, 2, s.e); lM.setText(s.t);
  };
  pose();

  return {
    camera: { pos: [0.05, 0.85, 2.3], target: [0.05, 0.33, 0], fov: 42 },
    modes: [{ id: 'normal', label: 'Normal' }, { id: 'dirty', label: 'Dirty condenser' }, { id: 'iced', label: 'Iced evaporator' }],
    setMode(id) { mode = id; pose(); },
    update(dt) { spin.forEach((f, i) => { f.rotation.z += dt * (i ? 12 : 18); }); },
    settle() { pose(); },
    info: {},
  };
}
