// Pumping down, Level 1 H2. After Audel HVAC Fundamentals ch 9. A simple system laid out on a frame:
// evaporator, suction line, compressor, discharge line, condenser, receiver, liquid line valve and liquid line
// back to the evaporator. Mode running: refrigerant (dots) circulates the whole loop. Mode pumpdown: the liquid
// line valve closes, the low side dots are drawn into the compressor and collect in the receiver, and the
// suction reading falls until it holds at about 2 to 5 psig. No operating pressures are given, only the holding range.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const grp = new THREE.Group(); scene.add(grp);
  const notes = [];
  const note = (t, p, cls) => { const l = ctx.label(t, p, { cls }); notes.push(l); return l; };
  const lowMat = new THREE.MeshStandardMaterial({ color: 0x16338c, roughness: 0.5 });
  const highMat = new THREE.MeshStandardMaterial({ color: 0xd2181f, roughness: 0.5 });
  const copper = new THREE.MeshStandardMaterial({ color: 0xb87333, metalness: 0.6, roughness: 0.35 });
  const dotMat = new THREE.MeshStandardMaterial({ color: 0xffbc00, emissive: 0x664400 });

  // components
  const evap = P.box(1.6, 0.7, 0.4, lowMat, 0.04); evap.position.set(-2.0, 1.6, 0); grp.add(evap);
  const cond = P.box(1.6, 0.7, 0.4, highMat, 0.04); cond.position.set(2.0, 1.6, 0); grp.add(cond);
  const comp = P.cyl(0.4, 0.8, m.charcoal, 32); comp.position.set(2.0, -1.1, 0); grp.add(comp);
  const recMat = m.steel.clone(); recMat.transparent = true;
  const rec = P.cyl(0.25, 1.0, recMat, 32); rec.rotation.z = Math.PI / 2; rec.position.set(2.0, 0.3, 0); grp.add(rec);
  const valve = P.box(0.22, 0.22, 0.22, m.yellowPaint, 0.03); valve.position.set(0.9, 0.3, 0); grp.add(valve);
  const stem = P.cyl(0.03, 0.25, m.steel, 8); stem.position.set(0.9, 0.52, 0); grp.add(stem);

  // piping and the flow path: compressor, condenser, receiver, valve, evaporator, back to the compressor
  const pts = {
    disc: [V(2.4, -1.1), V(3.1, -1.1), V(3.1, 1.6), V(2.8, 1.6)],
    cr: [V(2.0, 1.25), V(2.0, 0.55)],
    liq: [V(1.5, 0.3), V(-0.4, 0.3), V(-0.4, 1.6), V(-1.2, 1.6)],
    suc: [V(-2.8, 1.6), V(-3.1, 1.6), V(-3.1, -1.1), V(1.6, -1.1)],
  };
  Object.values(pts).forEach(p => grp.add(P.tube(p, 0.04, copper, { bend: 0.0 })));
  const seg = arr => { const c = new THREE.CurvePath(); for (let i = 0; i < arr.length - 1; i++) c.add(new THREE.LineCurve3(arr[i], arr[i + 1])); return c; };
  const high = seg([V(2.0, -1.1), ...pts.disc, V(2.0, 1.6), ...pts.cr, V(2.0, 0.3)]);
  const liq = seg([V(2.0, 0.3), ...pts.liq, V(-2.0, 1.6)]);
  const low = seg([V(-2.0, 1.6), ...pts.suc, V(2.0, -1.1)]);
  const L = [high.getLength(), liq.getLength(), low.getLength()], LT = L[0] + L[1] + L[2];
  const VALVE = L[0] + 1.1;                       // path distance from the compressor to the closed valve
  const at = s => {
    s = ((s % LT) + LT) % LT;
    if (s < L[0]) return high.getPointAt(s / L[0]);
    if (s < L[0] + L[1]) return liq.getPointAt((s - L[0]) / L[1]);
    return low.getPointAt((s - L[0] - L[1]) / L[2]);
  };
  const N = 36;
  const dots = Array.from({ length: N }, (_, i) => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), dotMat); grp.add(d);
    return { d, s: i * LT / N };
  });
  const inReceiver = dots.filter(o => o.s >= VALVE || o.s < L[0]).length;

  let mode = 'running', t = 0, reading = null;
  const show = () => {
    notes.forEach(l => { l.visible = false; }); notes.length = 0;
    note('evaporator', V(-2.0, 2.15), 'lo');
    note('condenser', V(2.0, 2.15), 'lo');
    note('compressor', V(2.0, -1.75), 'lo');
    note(mode === 'running' ? 'receiver' : 'receiver, holding the charge', V(2.9, 0.3), 'lo');
    note(mode === 'running' ? 'liquid line valve open' : 'liquid line valve closed', V(0.9, 0.85), mode === 'running' ? 'lo' : 'hi');
    reading = note('', V(-1.6, -0.6), 'hi');
    valve.material = mode === 'running' ? m.yellowPaint : m.redPaint;
    recMat.opacity = mode === 'running' ? 1 : 0.4;
  };
  const place = () => {
    const f = mode === 'pumpdown' ? Math.min(1, t / 8) : 0;
    let k = 0;
    dots.forEach(o => {
      let s;
      if (mode === 'running') s = o.s + t * 0.9;
      else if (o.s >= L[0] && o.s < VALVE) s = o.s;            // liquid held behind the closed valve stays put
      else {
        const j = k++;
        const home = L[0] - 0.02;                                // the end of the drop leg, at the receiver
        const target = o.s <= home ? home : home + LT;           // low side dots go round through the compressor
        const g = Math.max(0, (f - 0.75) / 0.25);                // then they settle into the receiver
        const slot = V(1.62 + (j % 9) * 0.095, 0.16 + Math.floor(j / 9) * 0.1, 0.04);
        o.d.position.copy(at(o.s + (target - o.s) * Math.min(1, f / 0.75))).setZ(0.12).lerp(slot, g);
        return;
      }
      o.d.position.copy(at(s)).setZ(0.12);
    });
    if (reading) reading.setText(mode === 'running' ? 'running normally' : (f < 1 ? 'suction pressure falling' : 'suction holding at about 2 to 5 psig, stop'));
  };
  show();
  return {
    camera: { pos: [0, 0.4, 7.4], target: [0, 0.3, 0], fov: 42 },
    modes: [{ id: 'running', label: 'Running' }, { id: 'pumpdown', label: 'Pump down' }],
    setMode(id) { mode = id; t = 0; show(); place(); },
    update(dt) { t += dt || 0.016; place(); },
    settle() { if (mode === 'pumpdown') t = 9; place(); },
    info: {},
  };
}
