// Pressure reducing valve station, Level 1 C10. After PE 4th Class Part A Book 2, chapter 50.
// Main line with an isolating gate valve each side of the PRV, a globe valve bypass loop above,
// a gauge and a relief valve on the low pressure side. Modes: normal (flow through the PRV, bypass
// shut) and bypass (isolating valves shut, flow throttled through the globe valve).
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const grp = new THREE.Group(); scene.add(grp);
  const Y = 0.6, BY = 1.4, R = 0.06;
  const pipeMat = m.steel.clone();
  const mainIn = P.tube([V(-2.2, Y), V(-1.8, Y)], R, pipeMat.clone());
  const mainMid = P.tube([V(-1.8, Y), V(1.6, Y)], R, pipeMat.clone());
  const mainOut = P.tube([V(1.6, Y), V(2.4, Y)], R, pipeMat.clone());
  const bypass = P.tube([V(-1.8, Y), V(-1.8, BY), V(1.6, BY), V(1.6, Y)], R, pipeMat.clone(), { bend: 0.15 });
  [mainIn, mainMid, mainOut, bypass].forEach(t => grp.add(t));
  const flowCol = 0x16338c, idle = 0x9aa0a6;
  const valve = (x, y, mat, h) => {
    const b = P.box(0.26, 0.26, 0.26, mat, 0.03); b.position.set(x, y, 0); grp.add(b);
    const st = P.cyl(0.02, h, m.charcoal); st.position.set(x, y + 0.13 + h / 2, 0); grp.add(st);
    const hw = P.cyl(0.11, 0.03, m.redPaint, 24); hw.position.set(x, y + 0.13 + h, 0); grp.add(hw);
    return hw;
  };
  const gIn = valve(-1.2, Y, m.charcoal.clone(), 0.25);
  const gOut = valve(1.2, Y, m.charcoal.clone(), 0.25);
  const glob = valve(-0.1, BY, m.bluePaint.clone(), 0.2);
  const prv = P.box(0.42, 0.34, 0.34, m.yellowPaint, 0.05); prv.position.set(0.2, Y, 0); grp.add(prv);
  const bon = P.cyl(0.16, 0.36, m.yellowPaint, 32); bon.position.set(0.2, Y + 0.35, 0); grp.add(bon);
  const gStem = P.cyl(0.02, 0.35, m.charcoal); gStem.position.set(2.0, Y + 0.17, 0); grp.add(gStem);
  const gauge = P.cyl(0.13, 0.05, m.steel, 32); gauge.rotation.x = Math.PI / 2; gauge.position.set(2.0, Y + 0.48, 0); grp.add(gauge);
  const rStem = P.cyl(0.03, 0.3, m.charcoal); rStem.position.set(2.25, Y - 0.15, 0); grp.add(rStem);
  const relief = P.box(0.16, 0.24, 0.16, m.redPaint, 0.03); relief.position.set(2.25, Y - 0.42, 0); grp.add(relief);
  const note = (t, p, cls) => ctx.label(t, p, { cls });
  note('isolating gate', V(-1.2, Y - 0.35), 'lo');
  note('PRV', V(0.2, Y - 0.38), 'hi');
  note('isolating gate', V(1.2, Y - 0.35), 'lo');
  note('globe bypass', V(-0.1, BY + 0.55), 'lo');
  note('gauge', V(2.0, Y + 0.75), 'lo');
  note('relief valve', V(2.25, Y - 0.75), 'hi');
  note('high pressure in', V(-2.1, Y - 0.3), 'lo');
  const state = note('', V(0, -0.35), 'hi');
  let mode = 'normal';
  const set = (id) => {
    mode = id;
    const normal = id === 'normal';
    mainMid.material.color.set(normal ? flowCol : idle);
    bypass.material.color.set(normal ? idle : flowCol);
    mainIn.material.color.set(flowCol); mainOut.material.color.set(flowCol);
    state.setText(normal ? 'normal: gates open, flow through the PRV, bypass globe shut'
      : 'bypass: gates shut for PRV repair, globe throttled by hand');
  };
  set('normal');
  let t = 0;
  return {
    camera: { pos: [0.2, 1.8, 4.6], target: [0.1, 0.8, 0], fov: 45 },
    modes: [{ id: 'normal', label: 'Normal' }, { id: 'bypass', label: 'Bypass' }],
    setMode(id) { set(id); },
    update(dt) {
      t += dt || 0.016;
      const spin = (mode === 'normal' ? glob : gIn);
      spin.rotation.y = Math.sin(t) * 0.3;
    },
    settle() { gIn.rotation.y = 0; glob.rotation.y = 0; },
    info: {},
  };
}
