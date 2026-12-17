// Series-parallel circuits, Level 1 E1. After Direct Current Fundamentals ch 12.
// Mode circuit: worked example 7 on a trainer board. 100 V across two branches, R1 20 + R2 30 = 50 ohms (2 A)
// and R3 20 + R4 60 + R5 120 = 200 ohms (0.5 A). Gold dots show conventional current, their speed following
// the amperes in each path, so the 2 A branch runs four times faster than the 0.5 A branch.
// Mode divider: worked example 8. A 12 V supply across 20 kilohms and 60 kilohms gives 9 V across the 60 kilohm
// resistor. Connecting a 30 kilohm load in parallel with it drops that to 6 V. The load switches in and out.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const notes = [];
  const note = (t, p, cls) => { const l = ctx.label(t, p, { cls }); notes.push(l); return l; };
  const copper = new THREE.MeshStandardMaterial({ color: 0xb87333, metalness: 0.6, roughness: 0.35 });
  const body = new THREE.MeshStandardMaterial({ color: 0xffebb2, roughness: 0.6 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xffbc00, emissive: 0x664400 });

  const board = P.box(7.2, 4.2, 0.1, m.charcoal, 0.02); board.position.set(0, 0.2, -0.12); scene.add(board);

  const wire = (g, pts) => { const t = P.tube(pts, 0.03, copper, { bend: 0.0 }); g.add(t); return t; };
  const resistor = (g, x, y, horiz = true) => {
    const r = P.cyl(0.1, 0.5, body, 24);
    if (horiz) r.rotation.z = Math.PI / 2;
    r.position.set(x, y, 0.05); g.add(r);
    return r;
  };
  const battery = (g, x, y) => {
    const b = P.box(0.5, 0.8, 0.3, m.redPaint, 0.03); b.position.set(x, y, 0.1); g.add(b);
    const cap = P.cyl(0.06, 0.12, m.steel, 12); cap.position.set(x, y + 0.46, 0.1); g.add(cap);
  };

  // circuit mode
  const gC = new THREE.Group(); scene.add(gC);
  const XL = -3.1, XR = 3.1, YT = 1.6, YM = 0.1, YB = -1.3, XN = -2.3, XD = 2.1;
  battery(gC, XL, 0.15);
  wire(gC, [V(XL, 0.65), V(XL, YT), V(XR, YT), V(XR, YB), V(XL, YB), V(XL, -0.25)]);
  wire(gC, [V(XN, YT), V(XN, YM), V(XD, YM), V(XD, YB)]);
  resistor(gC, -0.9, YT); resistor(gC, 1.2, YT);
  resistor(gC, -1.3, YM); resistor(gC, 0.2, YM); resistor(gC, 1.4, YM);
  const poly = pts => { const c = new THREE.CurvePath(); pts.forEach((p, i) => c.add(new THREE.LineCurve3(p, pts[(i + 1) % pts.length]))); return c; };
  const loopAB = poly([V(XL, YB), V(XL, YT), V(XR, YT), V(XR, YB)]);
  const loopCD = poly([V(XL, YB), V(XL, YT), V(XN, YT), V(XN, YM), V(XD, YM), V(XD, YB)]);
  const dots = (curve, n) => Array.from({ length: n }, (_, i) => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), gold); gC.add(d); return { d, u: i / n, curve };
  });
  const dAB = dots(loopAB, 14), dCD = dots(loopCD, 14);

  // divider mode
  const gD = new THREE.Group(); scene.add(gD);
  const DX = -1.6, DXR = 0.4, DT = 1.4, DM = 0.1, DB = -1.2, LX = 2.0;
  battery(gD, DX, 0.15);
  wire(gD, [V(DX, 0.65), V(DX, DT), V(DXR, DT), V(DXR, DB), V(DX, DB), V(DX, -0.25)]);
  resistor(gD, DXR, 0.85, false); resistor(gD, DXR, -0.55, false);
  const loadWire = wire(gD, [V(DXR, DM), V(LX, DM), V(LX, DB), V(DXR, DB)]);
  const radio = P.box(0.7, 0.5, 0.35, m.bluePaint, 0.04); radio.position.set(LX, -0.55, 0.1); gD.add(radio);
  let reading = null;

  let mode = 'circuit', t = 0;
  const show = () => {
    notes.forEach(l => { l.visible = false; }); notes.length = 0;
    gC.visible = mode === 'circuit'; gD.visible = mode === 'divider';
    if (mode === 'circuit') {
      note('100 V', V(XL - 0.5, 0.15), 'lo');
      note('R1 20 Ω, 40 V', V(-0.9, YT + 0.3), 'lo');
      note('R2 30 Ω, 60 V', V(1.2, YT + 0.3), 'lo');
      note('R3 20 Ω, 10 V', V(-1.3, YM - 0.35), 'lo');
      note('R4 60 Ω, 30 V', V(0.2, YM - 0.35), 'lo');
      note('R5 120 Ω, 60 V', V(1.4, YM - 0.35), 'lo');
      note('2 A through R1 and R2', V(0.2, YT + 0.65), 'hi');
      note('0.5 A through R3, R4 and R5', V(0.2, YM + 0.4), 'hi');
      note('IT = 2.5 A, RT = 40 Ω', V(0, YB - 0.4), 'lo');
    } else {
      note('12 V', V(DX - 0.5, 0.15), 'lo');
      note('R1 20 kΩ', V(DXR - 0.6, 0.85), 'lo');
      note('R2 60 kΩ', V(DXR - 0.6, -0.55), 'lo');
      note('load 30 kΩ', V(LX + 0.6, -0.55), 'lo');
      reading = note('', V(1.2, DT + 0.1), 'hi');
    }
  };
  const setLoad = on => {
    loadWire.visible = on; radio.position.x = on ? LX : LX + 0.5;
    if (reading) reading.setText(on ? 'load connected: 20 kΩ in parallel, 6.0 V across R2' : 'no load: 9.0 V across R2');
  };
  show();
  return {
    camera: { pos: [0.3, 0.4, 7.2], target: [0, 0.2, 0], fov: 42 },
    modes: [{ id: 'circuit', label: 'Series-parallel' }, { id: 'divider', label: 'Loaded divider' }],
    setMode(id) { mode = id; t = 0; show(); if (mode === 'divider') setLoad(false); },
    update(dt) {
      const s = dt || 0.016; t += s;
      if (mode === 'circuit') {
        dAB.forEach(o => { o.u = (o.u + s * 0.02 * 2) % 1; o.d.position.copy(o.curve.getPointAt(o.u)).setZ(0.08); });
        dCD.forEach(o => { o.u = (o.u + s * 0.02 * 0.5) % 1; o.d.position.copy(o.curve.getPointAt(o.u)).setZ(0.08); });
      } else {
        setLoad(Math.floor(t / 3) % 2 === 1);
      }
    },
    settle() {
      if (mode === 'circuit') { dAB.forEach(o => o.d.position.copy(o.curve.getPointAt(o.u)).setZ(0.08)); dCD.forEach(o => o.d.position.copy(o.curve.getPointAt(o.u)).setZ(0.08)); }
      else setLoad(true);
    },
    info: {},
  };
}
