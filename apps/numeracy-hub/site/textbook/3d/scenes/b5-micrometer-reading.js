// A 0 to 1 inch outside micrometer measuring a pin. Turning the thimble drives the spindle on a 40 thread per inch screw,
// so one turn moves it 0.025 in. As the gap opens, the thimble edge uncovers the sleeve: numbered lines every 0.100 in
// and small lines every 0.025 in. The thimble's bevel carries 25 lines, 0.001 in each, read against the datum line.
// The spindle closes on the pin, the ratchet slips so the pressure is the same every time, and the three parts of the
// reading are added. The graduations are printed from the same numbers that move the spindle, so what shows is the
// true reading. Modes: the worked example (0.337 in) and the practice question (0.257 in).
import * as L from '../lab.js';

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const ease = x => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
  const css = hex => new THREE.Color(hex).getStyle();               // texture colours for the printed scales
  const S = 0.09;                                                    // scene units per inch
  const G = 0.025 * S;                                               // spindle travel per thimble turn
  const RS = 0.0105, RT = 0.0148;                                    // sleeve and thimble radius
  const X0 = 0.12;                                                   // thimble edge when the faces touch

  const bench = P.box(0.5, 0.03, 0.26, m.charcoal, 0.006); bench.position.y = 0.015; scene.add(bench);
  const MIC = new THREE.Group(); MIC.position.set(0, 0.16, 0); scene.add(MIC);

  // ---------------------------------------------------------------- frame, anvil, insulating pads, lock
  const enamel = new THREE.MeshPhysicalMaterial({ color: 0x3c4148, metalness: 0.35, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.3 });
  const fs = new THREE.Shape();
  fs.moveTo(-0.05, 0.016); fs.lineTo(-0.024, 0.016); fs.lineTo(-0.024, -0.05); fs.quadraticCurveTo(-0.024, -0.072, 0.0, -0.072); fs.lineTo(0.06, -0.072);
  fs.quadraticCurveTo(0.085, -0.072, 0.088, -0.045); fs.lineTo(0.09, -0.016); fs.lineTo(0.108, -0.016); fs.lineTo(0.108, 0.018); fs.lineTo(0.082, 0.018);
  fs.lineTo(0.075, -0.012); fs.quadraticCurveTo(0.07, -0.05, 0.05, -0.052); fs.lineTo(0.004, -0.052); fs.quadraticCurveTo(-0.008, -0.052, -0.008, -0.04);
  fs.lineTo(-0.008, 0.012); fs.quadraticCurveTo(-0.008, 0.024, -0.02, 0.024); fs.lineTo(-0.042, 0.024); fs.quadraticCurveTo(-0.05, 0.024, -0.05, 0.016);
  const frame = L.extrude(fs, 0.014, enamel, { bevel: 0.0015 }); MIC.add(frame);
  const padM = new THREE.MeshPhysicalMaterial({ color: 0x1b1c1f, roughness: 0.75 });
  const padShape = new THREE.Shape(); padShape.moveTo(0.0, -0.066); padShape.lineTo(0.055, -0.066); padShape.quadraticCurveTo(0.074, -0.066, 0.076, -0.05); padShape.lineTo(0.064, -0.05);
  padShape.quadraticCurveTo(0.06, -0.058, 0.05, -0.058); padShape.lineTo(-0.002, -0.058); padShape.closePath();
  [-1, 1].forEach(s => { const pad = new THREE.Mesh(new THREE.ExtrudeGeometry(padShape, { depth: 0.0012, bevelEnabled: false }), padM); pad.position.z = s > 0 ? 0.0087 : -0.0099; MIC.add(pad); });
  const carbide = new THREE.MeshPhysicalMaterial({ color: 0x9aa0a6, metalness: 1, roughness: 0.18 });
  const anvil = P.cyl(0.0063, 0.02, m.chrome, 32); anvil.rotation.z = Math.PI / 2; anvil.position.x = -0.01; MIC.add(anvil);
  const anvilTip = P.cyl(0.0063, 0.0012, carbide, 32); anvilTip.rotation.z = Math.PI / 2; anvilTip.position.x = -0.0006; MIC.add(anvilTip);
  const lock = new THREE.Group(); lock.position.set(0.1, 0.019, 0); MIC.add(lock);
  lock.add(P.cyl(0.004, 0.006, m.chrome, 20));
  const lockArm = P.box(0.003, 0.012, 0.003, m.chrome, 0.001); lockArm.position.set(0.004, 0.005, 0); lockArm.rotation.z = -0.6; lock.add(lockArm);

  // ---------------------------------------------------------------- sleeve with its scale
  const SL0 = 0.104, SL1 = X0 + 1.02 * S;                           // sleeve from the frame to past the 1 inch mark
  const texCyl = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const INK = css(0x141210);
  const sleeveTex = texCyl(2048, 2048, (g, W, H) => {
    g.fillStyle = css(0xd6dade); g.fillRect(0, 0, W, H);
    g.fillStyle = css(0xffffff);
    for (let i = 0; i < 700; i++) { g.globalAlpha = 0.05 + Math.random() * 0.06; g.fillRect(0, Math.random() * H, W, 1); }   // satin finish
    g.globalAlpha = 1;
    const yOf = x => (1 - (x - SL0) / (SL1 - SL0)) * H;            // canvas y for a position along the sleeve
    const cx = W / 2;                                                // the front of the sleeve, where the datum line runs
    g.fillStyle = INK; g.fillRect(cx - 3, 0, 6, H);
    for (let k = 0; k <= 40; k++) {
      const y = yOf(X0 + k * 0.025 * S), big = k % 4 === 0;
      g.fillRect(cx - (big ? 70 : 44), y - 3, big ? 70 : 44, 6);  // above the datum line
      if (big) { g.save(); g.translate(cx - 130, y); g.rotate(-Math.PI / 2); g.font = 'bold 92px Archivo, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(k === 40 ? 1 : k / 4), 0, 0); g.restore(); }
    }
  });
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(RS, RS, SL1 - SL0, 96, 1, false, -Math.PI, Math.PI * 2), new THREE.MeshPhysicalMaterial({ map: sleeveTex, metalness: 0.7, roughness: 0.32, clearcoat: 0.3 }));
  sleeve.rotation.z = -Math.PI / 2; sleeve.position.x = (SL0 + SL1) / 2; MIC.add(sleeve);

  // ---------------------------------------------------------------- spindle and thimble (they move together)
  const spindle = P.cyl(0.0063, 0.14, m.chrome, 32); spindle.rotation.z = Math.PI / 2; MIC.add(spindle);
  const spindleTip = P.cyl(0.0063, 0.0012, carbide, 32); spindleTip.rotation.z = Math.PI / 2; MIC.add(spindleTip);
  const thimble = new THREE.Group(); MIC.add(thimble);                // origin at the thimble's bevel edge
  const spin = new THREE.Group(); spin.rotation.z = -Math.PI / 2; thimble.add(spin);   // spin's y is the axis
  const turner = new THREE.Group(); spin.add(turner);
  const BEV = 0.009, TL = S + 0.006;                                // the thimble skirt covers the whole sleeve scale
  const bevelTex = texCyl(2048, 256, (g, W, H) => {
    g.fillStyle = css(0xdee2e6); g.fillRect(0, 0, W, H);
    g.fillStyle = INK;
    for (let k = 0; k < 25; k++) {
      const x = (((k / 25) + 0.5) % 1) * W, big = k % 5 === 0;     // line k sits k/25 of a turn round from the front
      g.fillRect(x - 3, H - (big ? 150 : 100), 6, big ? 150 : 100);
      if (big) { g.font = 'bold 104px Archivo, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText(String(k), x, 8); }
    }
  });
  const bevel = new THREE.Mesh(new THREE.CylinderGeometry(RT, RS + 0.0006, BEV, 96, 1, true, -Math.PI, Math.PI * 2), new THREE.MeshPhysicalMaterial({ map: bevelTex, metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide }));
  bevel.position.y = BEV / 2; turner.add(bevel);
  const knurlTex = texCyl(1024, 512, (g, W, H) => { g.fillStyle = css(0x969ca2); g.fillRect(0, 0, W, H); for (let i = 0; i < 160; i++) { g.fillStyle = i % 2 ? css(0x464a50) : css(0xbec3c8); g.fillRect((i * W) / 160, 0, W / 320, H); } });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(RT, RT, TL, 96), new THREE.MeshPhysicalMaterial({ color: 0xd8dce0, metalness: 0.75, roughness: 0.3 })); body.position.y = BEV + TL / 2; turner.add(body);
  const knurl = new THREE.Mesh(new THREE.CylinderGeometry(RT + 0.0003, RT + 0.0003, 0.016, 96, 1, true), new THREE.MeshPhysicalMaterial({ map: knurlTex, metalness: 0.7, roughness: 0.45 })); knurl.position.y = BEV + TL - 0.012; turner.add(knurl);
  const cap = P.cyl(RT * 0.82, 0.006, m.chrome, 48); cap.position.y = BEV + TL + 0.003; turner.add(cap);
  const ratchet = new THREE.Group(); ratchet.position.y = BEV + TL + 0.006; spin.add(ratchet);
  const rBody = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.018, 48), new THREE.MeshPhysicalMaterial({ map: knurlTex, metalness: 0.7, roughness: 0.4 })); rBody.position.y = 0.009; ratchet.add(rBody);
  const rCap = P.cyl(0.0075, 0.003, m.chrome, 32); rCap.position.y = 0.0195; ratchet.add(rCap);

  // the pin being measured, held upright in a small vise
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.05, 64), m.brass); MIC.add(pin);
  const stand = P.box(0.07, 0.07, 0.05, m.charcoal, 0.004); stand.position.set(0.03, 0.065, 0); scene.add(stand);
  const jaw = P.box(0.05, 0.02, 0.03, padM, 0.003); jaw.position.set(0.03, 0.105, 0); scene.add(jaw);

  // ---------------------------------------------------------------- the readings
  const CASES = {
    ex: { inch: 0.337, lines: 'Sleeve: 0.300 shows, plus 1 small line = 0.325 in', thim: 'Thimble line at the datum: 12 = 0.012 in' },
    q1: { inch: 0.257, lines: 'Sleeve: 0.200 shows, plus 2 small lines = 0.250 in', thim: 'Thimble line at the datum: 7 = 0.007 in' },
  };
  const Lb = (t, p, cls) => ctx.label(t, V(...p), cls ? { cls } : {});
  const labSleeve = Lb('', [0.1, 0.16 + 0.026, 0.01]);
  const labThim = Lb('', [0.15, 0.16 - 0.024, 0.01]);
  const labRead = Lb('', [0.06, 0.16 + 0.045, 0], 'hi');
  Lb('datum line', [0.128, 0.16 - 0.0035, RS], 'lo');
  const labRatchet = Lb('ratchet stop: same light pressure every time', [0.2, 0.16 + 0.022, 0.0]);
  Lb('anvil', [-0.012, 0.16 + 0.016, 0.006]);

  let mode = 'ex', tt = 0, t0 = 0;
  const setGap = g => {
    const gx = g * S;                                               // the spindle face sits the gap away from the anvil
    spindle.position.x = gx + 0.07; spindleTip.position.x = gx + 0.0006;
    thimble.position.x = X0 + gx;
    turner.rotation.y = -2 * Math.PI * (gx / G);                    // one turn for every 0.025 in
  };
  const pose = () => {
    const c = (tt - t0 + 4.6) % 9, cs = CASES[mode];
    const close = ease(c / 3.2);
    setGap(cs.inch + 0.09 * (1 - close));
    ratchet.rotation.y = c > 3.2 && c < 3.9 ? Math.floor((c - 3.2) * 18) * 0.35 : 0;    // slipping clicks once it touches
    pin.scale.set((cs.inch * S) / 2, 1, (cs.inch * S) / 2); pin.position.set((cs.inch * S) / 2, -0.022, 0);
    const show = c > 3.9;
    labSleeve.visible = labThim.visible = labRead.visible = show;
    labSleeve.setText(cs.lines); labThim.setText(cs.thim); labRead.setText(`Reading: ${cs.inch.toFixed(3)} in`);
    labRatchet.visible = c > 2.6 && c < 4.4;
  };
  const SC = {
    camera: { pos: [0.14, 0.205, 0.2], target: [0.115, 0.158, 0], fov: 32 },
    minDistance: 0.05,
    modes: [{ id: 'ex', label: 'Worked example: 0.337 in' }, { id: 'q1', label: 'Practice: 0.257 in' }],
    setMode(id) { mode = id; t0 = tt; pose(); },
    phase(t) { tt = t; pose(); },
    update(dt) { tt += dt; pose(); },
    info: {},
  };
  pose();
  return SC;
}
