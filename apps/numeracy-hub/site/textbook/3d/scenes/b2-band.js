// Band saw blade loop, Level 1 B2. After the Millwright Level 1 Powersaws module.
// Two 14 in pulleys at 30 in centres (illustrative, 0.05 units per inch) carry a running blade loop.
// Modes: length (labels D, C and pi x D + 2 x C = 103.98 in) and weld (the butt weld marker
// travels round the loop, sitting at the bottom of a gullet).
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const K = 0.05, R = 7 * K, C = 30 * K, Y = 1.0;
  const grp = new THREE.Group(); scene.add(grp);
  [-C / 2, C / 2].forEach(x => {
    const w = P.cyl(R - 0.02, 0.12, m.steel, 48); w.rotation.x = Math.PI / 2; w.position.set(x, Y, 0); grp.add(w);
    const hub = P.cyl(0.05, 0.16, m.charcoal, 24); hub.rotation.x = Math.PI / 2; hub.position.set(x, Y, 0); grp.add(hub);
  });
  const pts = [];
  for (let i = 0; i <= 24; i++) { const a = Math.PI / 2 + i * Math.PI / 24; pts.push(V(-C / 2 + R * Math.cos(a), Y + R * Math.sin(a))); }
  for (let i = 0; i <= 24; i++) { const a = -Math.PI / 2 + i * Math.PI / 24; pts.push(V(C / 2 + R * Math.cos(a), Y + R * Math.sin(a))); }
  const curve = new THREE.CatmullRomCurve3(pts, true);
  const band = new THREE.Mesh(new THREE.TubeGeometry(curve, 200, 0.02, 8, true), m.redPaint);
  grp.add(band);
  const weld = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), m.yellowPaint);
  grp.add(weld);
  const notes = [];
  const note = (t, p, cls) => { const l = ctx.label(t, p, { cls }); notes.push(l); return l; };
  const dLab = note('D = 14 in pulley', V(-C / 2, Y - R - 0.1), 'lo');
  const cLab = note('C = 30 in between centres', V(0, Y + 0.05), 'lo');
  const res = note('', V(0, Y + R + 0.35), 'hi');
  let mode = 'length', u = 0;
  const set = (id) => {
    mode = id;
    const len = id === 'length';
    dLab.visible = len; cLab.visible = len; weld.visible = !len;
    res.setText(len ? 'length = π x 14 + 2 x 30 = 103.98 in' : 'butt weld at the bottom of a gullet, annealed until blue');
  };
  set('length');
  return {
    camera: { pos: [0, 1.4, 3.4], target: [0, 1.0, 0], fov: 40 },
    modes: [{ id: 'length', label: 'Length' }, { id: 'weld', label: 'Weld' }],
    setMode(id) { set(id); },
    update(dt) { u = (u + (dt || 0.016) * 0.12) % 1; weld.position.copy(curve.getPointAt(u)); },
    settle() { u = 0.1; weld.position.copy(curve.getPointAt(u)); },
    info: {},
  };
}
