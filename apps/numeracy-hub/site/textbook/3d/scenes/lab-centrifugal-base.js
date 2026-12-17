// Centrifugal machine for the HVAC/R Lab, shared by the chiller compressor and the hydronic pump.
// The front half of the volute is cut away (cutaway-trainer yellow inside) so the impeller shows.
// phase(t, r) comes from the lab page: t is 0 to 1 per cycle, r is the 2D model's readout.
import * as L from '../lab.js';

export default function centrifugal(ctx, kind) {
  const { THREE, P, scene, renderer } = ctx;
  const m = P.mats();
  const pump = kind === 'pump';
  renderer.localClippingEnabled = true;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const Y = 0.46;                                     // shaft height
  const cut = [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.004)];   // keep z <= 0.004

  const root = new THREE.Group(); root.position.y = Y; scene.add(root);

  // ---------------------------------------------------------------- volute: a spiral passage that grows as it collects flow
  const R0 = pump ? 0.235 : 0.255, TH0 = Math.PI / 2 - 0.25, EXIT = pump ? 0.22 : 0.26;
  const rt = a => 0.022 + (pump ? 0.05 : 0.046) * Math.min(1, a / (Math.PI * 2));
  const centre = s => {                               // s in [0, 2 pi] around the spiral, beyond that the straight discharge leg
    if (s <= Math.PI * 2) { const th = TH0 - s, rc = R0 + rt(s); return [V(rc * Math.cos(th), rc * Math.sin(th)), V(Math.cos(th), Math.sin(th))]; }
    const end = centre(Math.PI * 2)[0], d = s - Math.PI * 2;
    const dir = V(Math.cos(TH0 - Math.PI / 2), Math.sin(TH0 - Math.PI / 2));       // tangent at the end of the spiral
    return [end.clone().addScaledVector(dir, d), V(Math.cos(TH0), Math.sin(TH0))];
  };
  const NU = 220, NV = 40, SMAX = Math.PI * 2 + EXIT;
  // two skins: steel outside, cutaway yellow a hair inside it. Both double sided, so winding does not matter.
  const sweep = k => {
    const pos = [], idx = [];
    for (let i = 0; i <= NU; i++) {
      const s = SMAX * i / NU, [c, rad] = centre(s), r = rt(Math.min(s, Math.PI * 2)) * k;
      for (let j = 0; j <= NV; j++) {
        const v = j / NV * Math.PI * 2;
        pos.push(c.x + r * Math.cos(v) * rad.x, c.y + r * Math.cos(v) * rad.y, r * Math.sin(v));
      }
    }
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  const shellOut = m.steel.clone(); shellOut.clippingPlanes = cut; shellOut.side = THREE.DoubleSide;
  const shellIn = new THREE.MeshStandardMaterial({ color: 0xf0b400, roughness: 0.55, metalness: 0.05, side: THREE.DoubleSide, clippingPlanes: cut });
  const vOut = new THREE.Mesh(sweep(1), shellOut), vIn = new THREE.Mesh(sweep(0.93), shellIn);
  vOut.castShadow = true; root.add(vOut, vIn);
  // back wall of the casing and the tongue that splits the spiral from its exit
  const back = L.extrude(L.disc(R0 + 0.02, 0.05), 0.014, m.steel); back.position.z = -0.075; root.add(back);
  const exitC = centre(SMAX)[0];
  const flange = P.cyl(rt(Math.PI * 2) + 0.018, 0.018, m.steel, 40); flange.rotation.z = Math.PI / 2;
  const dirEx = V(Math.cos(TH0 - Math.PI / 2), Math.sin(TH0 - Math.PI / 2));
  flange.quaternion.setFromUnitVectors(V(0, 1, 0), dirEx); flange.position.copy(exitC); root.add(flange);
  const disPipe = L.pipeRun([exitC.clone().addScaledVector(dirEx, 0.01), exitC.clone().addScaledVector(dirEx, 0.34)], true, rt(Math.PI * 2) * 0.82);
  root.add(disPipe);
  const cap = P.cyl(rt(Math.PI * 2) * 0.82 + 0.004, 0.012, m.redPaint, 32); cap.quaternion.copy(flange.quaternion); cap.position.copy(exitC).addScaledVector(dirEx, 0.34); root.add(cap);

  // ---------------------------------------------------------------- impeller: hub plate, backward-curved blades, clear shroud
  const imp = new THREE.Group(); root.add(imp);
  const r1 = 0.065, r2 = pump ? 0.19 : 0.2, NB = pump ? 6 : 9;
  const hub = L.extrude(L.disc(r2 + 0.004, 0.02), 0.012, m.brass); hub.position.z = -0.042; imp.add(hub);
  const nose = P.lathe([[0, 0.04], [0.02, 0.036], [0.04, 0.014], [0.05, -0.036], [0, -0.036]], m.brass, 48); nose.rotation.x = Math.PI / 2; imp.add(nose);
  for (let b = 0; b < NB; b++) {
    const s = new THREE.Shape(), th = 0.0055, phi0 = b * Math.PI * 2 / NB;
    const ang = r => phi0 + 0.95 * (r - r1) / (r2 - r1);
    const side = sgn => { const out = []; for (let k = 0; k <= 16; k++) { const r = r1 + (r2 - r1) * k / 16, a = ang(r) + sgn * th / r; out.push([r * Math.cos(a), r * Math.sin(a)]); } return out; };
    const A = side(1), B = side(-1).reverse();
    s.moveTo(...A[0]); A.slice(1).forEach(p => s.lineTo(...p)); B.forEach(p => s.lineTo(...p)); s.closePath();
    const blade = L.extrude(s, 0.05, m.brass); blade.position.z = -0.011; imp.add(blade);
  }
  const shroud = P.lathe([[r1 + 0.01, 0.03], [r2 * 0.6, 0.022], [r2 + 0.004, 0.016], [r2 + 0.004, 0.012], [r2 * 0.6, 0.017], [r1 + 0.01, 0.025]], L.glass(0.22), 64);
  shroud.rotation.x = Math.PI / 2; imp.add(shroud);
  const shaft = P.cyl(0.022, 0.5, m.steel, 24); shaft.rotation.x = Math.PI / 2; shaft.position.z = -0.29; root.add(shaft);

  // diffuser ring (compressor) or wear ring (pump)
  if (!pump) {
    for (let k = 0; k < 15; k++) {
      const a = k / 15 * Math.PI * 2, vane = P.box(0.034, 0.004, 0.034, m.steel, 0.001);
      vane.position.set(Math.cos(a) * 0.228, Math.sin(a) * 0.228, -0.012); vane.rotation.z = a - 1.1; root.add(vane);
    }
  }

  // ---------------------------------------------------------------- suction: bell mouth on the axis, fed from the left
  const bell = P.lathe([[0.075, 0.03], [0.07, 0.07], [0.06, 0.12], [0.058, 0.3], [0.064, 0.3], [0.066, 0.12], [0.08, 0.07], [0.09, 0.03]], L.glass(0.18), 64);
  bell.rotation.x = Math.PI / 2; root.add(bell);
  const sucPipe = L.pipeRun([V(-0.62, 0.0, 0.42), V(0, 0, 0.42), V(0, 0, 0.3)], false, 0.052); root.add(sucPipe);
  if (!pump) {   // inlet guide vanes: pre-swirl the gas and set capacity
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2, igv = P.box(0.05, 0.003, 0.03, m.steel, 0.001);
      igv.position.set(Math.cos(a) * 0.03, Math.sin(a) * 0.03, 0.2); igv.rotation.z = a; igv.rotation.x = 0.5; root.add(igv);
    }
  }

  // ---------------------------------------------------------------- drive behind the casing
  const drv = L.motor(pump ? 0.26 : 0.42, pump ? 0.1 : 0.15, pump ? ['CIRCULATOR', '115 V 1 PH'] : ['HERMETIC MOTOR', '575 V 3 PH']);
  drv.rotation.y = Math.PI / 2; drv.position.z = pump ? -0.27 : -0.37; root.add(drv);
  const ped = P.box(0.5, Y - (pump ? 0.12 : 0.17), 0.36, m.charcoal, 0.01); ped.position.set(0, -(Y + (pump ? 0.12 : 0.17)) / 2 + 0.0, -0.22); root.add(ped);
  ped.position.y = -Y + (Y - (pump ? 0.12 : 0.17)) / 2;

  // ---------------------------------------------------------------- flow: in through the eye, out along the blades, round the volute
  const streams = [];
  for (let k = 0; k < 3; k++) {
    const b = Math.PI / 2 + k * Math.PI * 2 / 3, pts = [], fs = [];
    const add = (p, f) => { pts.push(p); fs.push(f); };
    [V(-0.62, 0.012 * k - 0.012, 0.42), V(-0.25, 0.01 * k, 0.42), V(-0.02, 0, 0.36), V(0.02 * Math.cos(b), 0.02 * Math.sin(b), 0.2), V(0.045 * Math.cos(b), 0.045 * Math.sin(b), 0.03)].forEach(p => add(p, 0));
    for (let q = 0; q <= 8; q++) { const r = r1 + (r2 + 0.02 - r1) * q / 8, a = b - 1.3 * q / 8; add(V(r * Math.cos(a), r * Math.sin(a), 0.0), 0.3 * q / 8); }
    const aEnd = b - 1.3, sIn = ((TH0 - aEnd) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    for (let q = 1; q <= 14; q++) { const s = sIn + (Math.PI * 2 - sIn) * q / 14; add(centre(s)[0], 0.3 + 0.6 * q / 14); }
    add(centre(SMAX)[0], 0.95); add(exitC.clone().addScaledVector(dirEx, 0.32), 1);
    const st = L.stream(pts, { fs, n: 46, size: pump ? 0.009 : 0.008, speed: 0.5 });
    root.add(st); streams.push(st);
  }

  ctx.label(pump ? 'Inlet (suction)' : 'Suction gas (low)', V(-0.3, Y + 0.08, 0.42), { cls: 'lo' });
  ctx.label(pump ? 'Discharge (outlet)' : 'Discharge gas (high)', V(exitC.x + 0.3, Y + exitC.y + 0.07, 0), { cls: 'hi' });
  ctx.label('Impeller', V(0.12, Y - 0.1, 0.04));
  ctx.label('Volute', V(-0.34, Y - 0.24, 0));
  if (!pump) { ctx.label('Diffuser', V(0.2, Y + 0.14, 0)); ctx.label('Guide vanes', V(0.06, Y + 0.07, 0.22)); }
  ctx.label(pump ? 'Motor' : 'Hermetic motor', V(0.0, Y + (pump ? 0.12 : 0.17), pump ? -0.3 : -0.4));

  let spin = 0;
  return {
    camera: { pos: [1.02, 0.84, 0.92], target: [0.06, 0.44, -0.12], fov: 36 },
    phase(t) { imp.rotation.z = -t * Math.PI * 2 * 3; },
    update(dt) { streams.forEach(s => s.userData.update(dt, true)); spin += dt; },
    settle() { imp.rotation.z = -0.4; },
    info: {},
  };
}
