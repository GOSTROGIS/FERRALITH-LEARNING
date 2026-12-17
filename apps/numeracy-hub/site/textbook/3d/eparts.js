// Electrical trainer parts: board, wires, lamps, switches, meters, coils, contacts and current flow.
// Every part is built at real scale in metres and faces +z (mounted on a vertical board).
import * as THREE from 'three';
import * as P from './parts.js';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const phys = o => new THREE.MeshPhysicalMaterial(o);
const grey = v => `${'rgb'}(${v},${v},${v})`;

export const WIRE = { black: 0x1c1c1e, white: 0xeeeeea, red: 0xc21a1a, blue: 0x1f4fb4, green: 0x23803a, yellow: 0xe8b400, orange: 0xe36a12 };
const wireMats = {};
export function wireMat(c) { return wireMats[c] ||= phys({ color: c, roughness: 0.38, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.25 }); }

// conventional current colour (gold dots)
export const AMP = 0xffc21a;

// ---------------------------------------------------------------- board
export function board(w, h, title) {
  const m = P.mats();
  const g = new THREE.Group();
  const panel = P.box(w, h, 0.018, phys({ color: 0xdedbd2, roughness: 0.62, metalness: 0, clearcoat: 0.2 }), 0.006);
  panel.position.z = -0.009; panel.receiveShadow = true; g.add(panel);
  const frame = P.box(w + 0.04, h + 0.04, 0.012, m.alu, 0.008); frame.position.z = -0.022; g.add(frame);
  // pegboard holes as a bump texture
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w);
  const x = c.getContext('2d');
  x.fillStyle = grey(128); x.fillRect(0, 0, c.width, c.height);
  const step = 512 / (w / 0.025);
  x.fillStyle = grey(40);
  for (let i = step / 2; i < c.width; i += step) for (let j = step / 2; j < c.height; j += step) { x.beginPath(); x.arc(i, j, step * 0.14, 0, 7); x.fill(); }
  panel.material.bumpMap = new THREE.CanvasTexture(c); panel.material.bumpScale = 1.2;
  if (title) {
    const pw = Math.min(0.5, w * 0.4);
    const plate = P.nameplate(title, pw, 0.05);
    plate.position.set(-w / 2 + pw / 2 + 0.03, h / 2 - 0.045, 0.003); g.add(plate);
  }
  return g;
}

// ---------------------------------------------------------------- wire
// A routed wire through corner points, a little proud of the board.
export function wire(points, color = WIRE.black, r = 0.0042) {
  const pts = points.map(p => (p.isVector3 ? p : V(p[0], p[1], p[2] ?? 0.012)));
  const mesh = P.tube(pts, r, wireMat(color), { bend: 0.018 });
  mesh.userData.curve = P.bentPath(pts, 0.018);
  return mesh;
}
export function terminal() {
  const g = new THREE.Group();
  const base = P.cyl(0.009, 0.006, P.mats().plastic); base.rotation.x = Math.PI / 2; g.add(base);
  const s = P.hexNut(0.0065, 0.006, P.mats().brass); s.rotation.x = Math.PI / 2; s.position.z = 0.006; g.add(s);
  return g;
}

// ---------------------------------------------------------------- current flow
// segs: [{ curve, amps }]. Dot speed follows the current, so a branch with half the current moves half as fast.
export function current(segs, { size = 0.0042, spacing = 0.03, k = 0.28 } = {}) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: AMP, emissive: AMP, emissiveIntensity: 1.1, roughness: 0.3 });
  const G = segs.map(s => {
    const len = s.curve.getLength();
    const n = Math.max(3, Math.floor(len / spacing));
    const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(size, 10, 8), mat, n);
    mesh.frustumCulled = false; g.add(mesh);
    return { s, len, mesh, offs: Array.from({ length: n }, (_, i) => i / n), shown: s.amps };
  });
  const d = new THREE.Object3D();
  g.userData.update = dt => {
    G.forEach(x => {
      x.shown += (x.s.amps - x.shown) * Math.min(1, dt * 5);
      const on = Math.abs(x.shown) > 0.004;
      x.mesh.visible = on;
      if (!on) return;
      for (let i = 0; i < x.offs.length; i++) {
        x.offs[i] = (x.offs[i] + dt * k * x.shown / x.len + 1) % 1;
        x.s.curve.getPointAt(x.offs[i], d.position);
        d.position.z += 0.005;   // ride on the front of the wire so the dots stay visible
        d.scale.setScalar(0.7 + Math.min(1, Math.abs(x.shown)) * 0.6);
        d.updateMatrix(); x.mesh.setMatrixAt(i, d.matrix);
      }
      x.mesh.instanceMatrix.needsUpdate = true;
    });
  };
  g.userData.update(0);
  return g;
}

let GLOW;
function glowTex() {
  if (GLOW) return GLOW;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, grey(255)); gr.addColorStop(0.25, grey(200)); gr.addColorStop(1, grey(0));
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  return (GLOW = new THREE.CanvasTexture(c));
}

// ---------------------------------------------------------------- lamp in a porcelain keyless socket
export function lamp() {
  const g = new THREE.Group();
  const porcelain = phys({ color: 0xf4f1ea, roughness: 0.25, metalness: 0, clearcoat: 0.8 });
  const base = P.lathe([[0, 0], [0.04, 0], [0.042, 0.006], [0.038, 0.02], [0.022, 0.03], [0.018, 0.046], [0, 0.046]], porcelain);
  base.rotation.x = Math.PI / 2; g.add(base);
  for (const sx of [-1, 1]) { const s = P.hexNut(0.0055, 0.006, P.mats().brass); s.rotation.x = Math.PI / 2; s.position.set(sx * 0.028, 0, 0.022); g.add(s); }
  const bulb = new THREE.Group(); g.add(bulb);
  const screw = P.lathe([[0, 0], [0.013, 0], [0.013, 0.022], [0.011, 0.026], [0, 0.026]], P.mats().alu);
  screw.rotation.x = Math.PI / 2; screw.position.z = 0.046; bulb.add(screw);
  const glassMat = phys({ color: 0xf6f2ea, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.22, depthWrite: false, clearcoat: 1, emissive: 0xffb347, emissiveIntensity: 0 });
  const glass = P.lathe([[0, 0], [0.014, 0], [0.018, 0.012], [0.03, 0.038], [0.032, 0.056], [0.026, 0.074], [0.012, 0.084], [0, 0.086]], glassMat, 40);
  glass.rotation.x = Math.PI / 2; glass.position.z = 0.07; bulb.add(glass);
  glass.castShadow = false; glass.receiveShadow = false;
  // additive halo so a lit lamp reads as light, not as a tinted ball
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffb04a, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
  halo.position.z = 0.115; bulb.add(halo);
  const filMat = new THREE.MeshStandardMaterial({ color: 0x553311, emissive: 0xffa030, emissiveIntensity: 0, roughness: 0.6 });
  const pts = []; for (let i = 0; i <= 80; i++) { const a = i / 80; pts.push(V(-0.01 + a * 0.02, Math.sin(a * Math.PI * 10) * 0.002, 0.118 + Math.sin(a * Math.PI) * 0.006)); }
  bulb.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.0007, 6), filMat));
  for (const sx of [-1, 1]) bulb.add(P.tube([[sx * 0.01, 0, 0.118], [sx * 0.006, 0, 0.09], [sx * 0.004, 0, 0.076]], 0.0006, P.mats().wire));
  const light = new THREE.PointLight(0xffb45a, 0, 0.9, 2); light.position.z = 0.12; bulb.add(light);
  // level is the fraction of rated power, the glow follows it
  g.userData.set = level => {
    const l = Math.max(0, Math.min(1.2, level));
    filMat.emissiveIntensity = l > 0.005 ? 0.6 + l * 9 : 0;
    filMat.emissive.setHSL(0.06 + l * 0.05, 1, 0.4 + l * 0.2);
    glassMat.emissiveIntensity = l * 2.2;
    glassMat.opacity = 0.22 + Math.min(1, l) * 0.5;
    halo.material.opacity = Math.min(0.85, l * 1.2);
    halo.scale.setScalar(0.03 + Math.sqrt(l) * 0.11);
    light.intensity = l * 0.35;
  };
  g.userData.bulb = bulb;
  g.userData.set(0);
  return g;
}

// ---------------------------------------------------------------- single pole toggle switch on a plate
export function toggle() {
  const g = new THREE.Group();
  const plate = P.box(0.07, 0.11, 0.012, phys({ color: 0xf2efe8, roughness: 0.3, clearcoat: 0.6 }), 0.006); plate.position.z = 0.006; g.add(plate);
  const boss = P.box(0.024, 0.04, 0.01, P.mats().whitePlastic, 0.004); boss.position.z = 0.016; g.add(boss);
  const lever = new THREE.Group(); lever.position.z = 0.02; g.add(lever);
  const l = P.box(0.012, 0.03, 0.01, P.mats().whitePlastic, 0.004); l.position.set(0, 0.012, 0.004); lever.add(l);
  g.userData.set = on => { lever.rotation.x = on ? -0.45 : 0.45; };
  g.userData.set(true);
  return g;
}

// ---------------------------------------------------------------- source: a labelled supply box with a pilot light
export function supply(text = '120 V AC') {
  const g = new THREE.Group();
  const body = P.box(0.16, 0.2, 0.07, P.mats().charcoal, 0.008); body.position.z = 0.035; g.add(body);
  const np = P.nameplate([text, 'SUPPLY'], 0.12, 0.05); np.position.set(0, 0.05, 0.071); g.add(np);
  const pilotMat = new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff2a1a, emissiveIntensity: 1.2 });
  const pilot = new THREE.Mesh(new THREE.SphereGeometry(0.008, 16, 12), pilotMat); pilot.position.set(0, -0.02, 0.072); g.add(pilot);
  g.userData.pilot = pilotMat;
  for (const [x, c] of [[-0.035, WIRE.black], [0.035, WIRE.white]]) {
    const t = terminal(); t.position.set(x, -0.07, 0.07); g.add(t);
    const cap = P.cyl(0.006, 0.004, wireMat(c)); cap.rotation.x = Math.PI / 2; cap.position.set(x, -0.07, 0.079); g.add(cap);
  }
  return g;
}

// ---------------------------------------------------------------- clamp meter body (reading shown by a label)
export function clampMeter() {
  const g = new THREE.Group();
  const body = P.box(0.06, 0.13, 0.03, P.mats().yellowPaint, 0.008); g.add(body);
  const screen = P.box(0.044, 0.03, 0.004, new THREE.MeshStandardMaterial({ color: 0x9fb39a, roughness: 0.4 }), 0.002); screen.position.set(0, 0.015, 0.016); g.add(screen);
  const jaw = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.007, 12, 40, Math.PI * 1.75), P.mats().plastic); jaw.position.y = 0.095; jaw.rotation.z = -Math.PI * 0.38; g.add(jaw);
  return g;
}

// ---------------------------------------------------------------- resistor
export function resistor(len = 0.06) {
  const g = new THREE.Group();
  const body = P.lathe([[0, 0], [0.006, 0], [0.008, 0.006], [0.008, len - 0.006], [0.006, len], [0, len]], phys({ color: 0xd9c49a, roughness: 0.5, clearcoat: 0.4 }), 24);
  body.rotation.z = -Math.PI / 2; body.position.x = -len / 2; g.add(body);
  [0xa0522d, 0x111111, 0xa0522d, 0xd4af37].forEach((c, i) => { const b = P.cyl(0.0083, 0.004, new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 }), 24); b.rotation.z = Math.PI / 2; b.position.x = -len / 2 + 0.012 + i * 0.01; g.add(b); });
  return g;
}

// ---------------------------------------------------------------- coil (relay or contactor) that glows when energized
export function coil(r = 0.018, h = 0.03) {
  const g = new THREE.Group();
  const bob = P.cyl(r, h, P.mats().plastic); bob.rotation.x = Math.PI / 2; g.add(bob);
  const windMat = phys({ color: 0xb4622c, metalness: 0.9, roughness: 0.35, emissive: 0x000000 });
  const wind = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r * 0.92, h * 0.8, 32), windMat);
  wind.rotation.x = Math.PI / 2; wind.position.z = 0.0005; g.add(wind);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(r * 1.2, 0.002, 8, 40), new THREE.MeshBasicMaterial({ color: AMP, transparent: true, opacity: 0 }));
  halo.position.z = h / 2; g.add(halo);
  g.userData.set = on => { halo.material.opacity = on ? 0.9 : 0; windMat.emissive.setHex(on ? 0x552200 : 0x000000); };
  return g;
}

// ---------------------------------------------------------------- a contact on a base: the blade swings open or lies closed
export function contact(nc = false) {
  const g = new THREE.Group();
  const m = P.mats();
  const base = P.box(0.08, 0.04, 0.014, m.plastic, 0.005); base.position.z = 0.007; g.add(base);
  for (const sx of [-1, 1]) {
    const post = P.box(0.016, 0.016, 0.012, m.brass, 0.003); post.position.set(sx * 0.024, 0, 0.02); g.add(post);
    const t = terminal(); t.position.set(sx * 0.028, 0, 0.014); g.add(t);
  }
  const bar = new THREE.Group(); bar.position.set(-0.024, 0, 0.03); g.add(bar);
  const blade = P.box(0.054, 0.01, 0.005, m.chrome, 0.002); blade.position.x = 0.027; bar.add(blade);
  const np = P.nameplate([nc ? 'NC' : 'NO'], 0.022, 0.012); np.position.set(0, -0.026, 0.0145); g.add(np);
  g.userData.set = closed => { bar.rotation.y = closed ? 0 : -0.6; };
  g.userData.set(nc);
  return g;
}

// ---------------------------------------------------------------- 22 mm pushbutton on a small base, terminals left and right
export function pushbutton(color = 'green', label = 'START') {
  const g = new THREE.Group();
  const m = P.mats();
  const base = P.box(0.09, 0.07, 0.03, m.plastic, 0.006); base.position.z = 0.015; g.add(base);
  const bezel = P.cyl(0.02, 0.008, m.chrome, 40); bezel.rotation.x = Math.PI / 2; bezel.position.z = 0.034; g.add(bezel);
  const capMat = phys({ color: color === 'red' ? 0xc21a1a : 0x1f8a3a, roughness: 0.3, clearcoat: 0.8 });
  const cap = color === 'red'
    ? P.lathe([[0, 0], [0.016, 0], [0.024, 0.008], [0.025, 0.016], [0.018, 0.022], [0, 0.023]], capMat, 40)
    : P.lathe([[0, 0], [0.015, 0], [0.015, 0.012], [0.013, 0.014], [0, 0.014]], capMat, 40);
  cap.rotation.x = Math.PI / 2;
  const plunger = new THREE.Group(); plunger.position.z = 0.036; plunger.add(cap); g.add(plunger);
  const np = P.nameplate([label], 0.05, 0.016); np.position.set(0, -0.026, 0.0305); g.add(np);
  for (const sx of [-1, 1]) { const t = terminal(); t.position.set(sx * 0.04, 0, 0.03); g.add(t); }
  g.userData.set = pressed => { plunger.position.z = pressed ? 0.03 : 0.036; };
  return g;
}

// ---------------------------------------------------------------- contactor: coil terminals A1, A2 on the top corners,
// line terminals on top, load terminals on the bottom. The carrier pulls in when the coil is energized.
export function contactor(coilText = '120 V coil') {
  const g = new THREE.Group();
  const m = P.mats();
  const body = P.box(0.16, 0.2, 0.08, phys({ color: 0x3a3d42, roughness: 0.5, clearcoat: 0.3 }), 0.01); body.position.z = 0.04; g.add(body);
  const face = P.box(0.12, 0.08, 0.01, phys({ color: 0x2a2c30, roughness: 0.6 }), 0.004); face.position.z = 0.082; g.add(face);
  const carrier = P.box(0.07, 0.04, 0.012, phys({ color: 0xe8e4da, roughness: 0.45, clearcoat: 0.4 }), 0.004); carrier.position.z = 0.09; g.add(carrier);
  const flagMat = new THREE.MeshStandardMaterial({ color: 0x202020, emissive: 0x000000, roughness: 0.5 });
  const flag = P.box(0.03, 0.012, 0.004, flagMat, 0.002); flag.position.set(0, 0.0, 0.097); g.add(flag);
  const np = P.nameplate(['M', 'Contactor, ' + coilText], 0.1, 0.03); np.position.set(0, -0.05, 0.081); g.add(np);
  const pts = { A1: [-0.065, 0.085], A2: [0.065, 0.085], L1: [-0.02, 0.085], L2: [0.02, 0.085], T1: [-0.02, -0.085], T2: [0.02, -0.085] };
  Object.values(pts).forEach(([x, y]) => { const t = terminal(); t.position.set(x, y, 0.08); g.add(t); });
  const c = coil(0.016, 0.02); c.position.set(0, 0.04, 0.083); g.add(c);
  g.userData.terminals = pts;
  g.userData.set = on => { carrier.position.z = on ? 0.084 : 0.09; flagMat.color.setHex(on ? 0xd8a800 : 0x202020); flagMat.emissive.setHex(on ? 0x553300 : 0x000000); c.userData.set(on); };
  g.userData.set(false);
  return g;
}

// ---------------------------------------------------------------- small motor with a fan on the shaft, axis along +z
export function motorFan() {
  const g = new THREE.Group();
  const mot = P.fanMotor(0.055, 0.1); mot.position.z = 0.06; g.add(mot);
  const fan = P.propFan({ r: 0.1, blades: 4 }); fan.position.z = 0.15; g.add(fan);
  const foot = P.box(0.12, 0.012, 0.09, P.mats().steel, 0.003); foot.position.set(0, -0.06, 0.06); g.add(foot);
  const jb = P.box(0.04, 0.03, 0.04, P.mats().charcoal, 0.004); jb.position.set(0, 0.065, 0.06); g.add(jb);
  g.userData.fan = fan;
  return g;
}

// ---------------------------------------------------------------- digital multimeter with two probes and hanging leads.
// kit.place([x,y,z], [x,y,z], dirR, dirB) moves the red and black probe tips. dir is the rotation.x of each probe.
export function meterKit(root, pos, { scale = 1 } = {}) {
  const m = P.mats();
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const meter = new THREE.Group(); meter.position.copy(pos); meter.scale.setScalar(scale); root.add(meter);
  meter.add(P.box(0.11, 0.18, 0.035, phys({ color: 0xf0b400, roughness: 0.45, clearcoat: 0.4 }), 0.012));
  const face = P.box(0.085, 0.15, 0.006, m.charcoal, 0.006); face.position.z = 0.018; meter.add(face);
  const lcd = P.box(0.07, 0.04, 0.004, new THREE.MeshStandardMaterial({ color: 0xa9bba4, roughness: 0.35 }), 0.002); lcd.position.set(0, 0.045, 0.022); meter.add(lcd);
  const dial = P.cyl(0.024, 0.01, m.plastic, 40); dial.rotation.x = Math.PI / 2; dial.position.set(0, -0.015, 0.024); meter.add(dial);
  const jackR = V3(0.025 * scale, -0.06 * scale, 0.03).add(pos), jackB = V3(-0.025 * scale, -0.06 * scale, 0.03).add(pos);
  const probe = col => {
    const g = new THREE.Group(); root.add(g);
    const body = P.cyl(0.006, 0.07, phys({ color: col, roughness: 0.4, clearcoat: 0.4 }), 16); body.position.y = 0.045; g.add(body);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.003, 0.014, 12), m.chrome); tip.rotation.x = Math.PI; tip.position.y = 0.004; g.add(tip);
    return g;
  };
  const pR = probe(0xc21a1a), pB = probe(0x1c1c1e);
  const mats2 = [wireMat(0xc21a1a), wireMat(0x1c1c1e)];
  let leads = [];
  const place = (a, b, dirR = 1.94, dirB = 1.94) => {
    pR.position.set(...a); pB.position.set(...b); pR.rotation.set(dirR, 0, 0); pB.rotation.set(dirB, 0, 0);
    leads.forEach(l => { root.remove(l); l.geometry.dispose(); });
    leads = [[jackR, pR, mats2[0]], [jackB, pB, mats2[1]]].map(([jack, pr, mat]) => {
      pr.updateMatrixWorld();
      const top = pr.localToWorld(V3(0, 0.082, 0)), back = pr.localToWorld(V3(0, 0.13, 0));
      const mid = jack.clone().lerp(top, 0.5).add(V3(0, -0.06, 0.16));
      const curve = new THREE.CatmullRomCurve3([jack, jack.clone().add(V3(0, -0.04, 0.03)), mid, back, top]);
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, 0.0032, 8), mat); mesh.castShadow = true; root.add(mesh); return mesh;
    });
  };
  return { meter, place, pR, pB };
}
