// Mechanical Aptitude, module 2: a lever on a steel fulcrum. The page's own model (VIZ.API.m2.state())
// sets the class, the arms, the forces and the tilt, so the 3D beam tips exactly as the 2D drawing does.
// Scale: 1 m of beam = 0.5 scene units. The beam is 2 m long with a ruler printed on its face.
import * as M from '../mech.js';

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const m = P.mats();
  const V = M.V, S = 0.5, H = 0.3;
  const X = x => (x - 1) * S;
  const hex = n => '#' + n.toString(16).padStart(6, '0');      // canvas colour from a number                     // beam position (m from the left end) to scene x
  const state = ctx.opts && ctx.opts.state ? ctx.opts.state : () => ({ cls: 1, tilt: 8, L: 400, E: 200, aL: 0.5, aE: 1.3, net: 60 });
  const glowNames = ctx.opts && ctx.opts.glow ? ctx.opts.glow : () => [];
  const glow = M.glowLink();

  // bench and fulcrum
  const wood = new THREE.MeshPhysicalMaterial({ color: 0x9a6a3c, roughness: 0.7, clearcoat: 0.25 });
  const bench = P.box(1.12, 0.05, 0.24, wood, 0.01); bench.position.y = 0.025; scene.add(bench);
  const fulcrum = new THREE.Group(); scene.add(fulcrum);
  const tri = new THREE.Shape(); tri.moveTo(-0.05, 0); tri.lineTo(0.05, 0); tri.lineTo(0.008, H - 0.05 - 0.012); tri.lineTo(-0.008, H - 0.05 - 0.012); tri.closePath();
  const wedgeG = new THREE.ExtrudeGeometry(tri, { depth: 0.1, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2 }); wedgeG.translate(0, 0, -0.05);
  const fulMat = new THREE.MeshPhysicalMaterial({ color: 0x3b3f45, metalness: 0.6, roughness: 0.4, clearcoat: 0.4 });
  const wedge = new THREE.Mesh(wedgeG, fulMat); wedge.position.y = 0.05; wedge.castShadow = true; fulcrum.add(wedge);
  const pin = P.cyl(0.012, 0.14, m.chrome, 24); pin.rotation.x = Math.PI / 2; pin.position.y = H - 0.012; fulcrum.add(pin);
  glow.add('fulcrum', [fulMat]);

  // the beam: painted steel with a printed ruler, pivoting on the fulcrum pin
  const pivot = new THREE.Group(); pivot.position.y = H; scene.add(pivot);
  const beam = new THREE.Group(); pivot.add(beam);
  const beamMat = new THREE.MeshPhysicalMaterial({ color: 0xe8b400, metalness: 0.2, roughness: 0.4, clearcoat: 0.7 });
  const bar = P.box(2 * S, 0.034, 0.05, beamMat, 0.004); bar.castShadow = true; beam.add(bar);
  const ruler = P.decal(2 * S, 0.026, (c, W, Ht) => {
    c.fillStyle = hex(0xffd766); c.fillRect(0, 0, W, Ht);
    c.fillStyle = hex(0x1a1a1a); c.strokeStyle = hex(0x1a1a1a);
    for (let i = 0; i <= 40; i++) {
      const x = i / 40 * W, big = i % 4 === 0;
      c.lineWidth = big ? 4 : 2; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, Ht * (big ? 0.5 : 0.28)); c.stroke();
      if (big && i > 0 && i < 40) { c.font = 'bold ' + Math.round(Ht * 0.42) + 'px Arial'; c.textAlign = 'center'; c.fillText((i / 20).toFixed(1), x, Ht * 0.93); }
    }
  }, 2400);
  ruler.position.z = 0.0255; beam.add(ruler);

  // load: slotted weights on a hanger. effort: a red force arrow.
  const stack = M.weightStack(10); scene.add(stack);
  glow.add('load', stack.userData.mats);
  const effort = M.arrow(M.RED, 0.01); scene.add(effort);
  glow.add('effort', [effort.userData.mat]);
  const dimL = M.dimension(0x4a4e54), dimE = M.dimension(M.RED); beam.add(dimL, dimE);
  glow.add('arm-l', [dimL.userData.mat]); glow.add('arm-e', [dimE.userData.mat]);
  const momL = M.turnArrow(0.075, 1.5, 0x4a4e54, 0.005), momE = M.turnArrow(0.105, 1.5, M.RED, 0.005);
  glow.add('arm-l', [momL.userData.mat]); glow.add('arm-e', [momE.userData.mat]);
  momL.position.set(0, H, 0.07); momE.position.set(0, H, 0.07); scene.add(momL, momE);

  const lLoad = ctx.label('', V(0, 0, 0)), lEff = ctx.label('', V(0, 0, 0), { cls: 'hi' });
  const lArmL = ctx.label('', V(0, 0, 0)), lArmE = ctx.label('', V(0, 0, 0));
  const lFul = ctx.label('Fulcrum', V(0, 0.16, 0.06));
  const tLoad = M.liveText(lLoad), tEff = M.liveText(lEff), tArmL = M.liveText(lArmL), tArmE = M.liveText(lArmE);

  const tmp = new THREE.Vector3();
  const onBeam = (x, y = 0) => { tmp.set(X(x) - pivot.position.x, y, 0); return beam.localToWorld(tmp.clone()); };
  let tt = 0;
  const pose = () => {
    const s = state();
    const cls = s.cls;
    // where everything sits on the beam, in metres from its left end (same layout as the page)
    const xF = cls === 1 ? 0.1 + s.aL : 0.1;
    const xL = cls === 1 ? 0.1 : cls === 2 ? 0.1 + s.aL : 1.9;
    const xE = cls === 1 ? 1.9 : cls === 2 ? 1.9 : 0.1 + s.aE;
    pivot.position.x = X(xF); fulcrum.position.x = X(xF); lFul.position.x = X(xF) + 0.05;
    bar.position.x = X(1) - X(xF); ruler.position.x = bar.position.x;
    pivot.rotation.z = -s.tilt * Math.PI / 180;
    pivot.updateMatrixWorld(true);
    // load hangs straight down from its point on the beam
    const pl = onBeam(xL, -0.017);
    stack.userData.set(s.L); stack.position.copy(pl);
    // effort: class 1 pushes down on the far end, classes 2 and 3 lift
    const pe = onBeam(xE, cls === 1 ? 0.017 : -0.017);
    const len = 0.04 + 0.26 * Math.min(1, s.E / 1000);
    effort.userData.set(len);
    if (cls === 1) { effort.rotation.z = Math.PI; effort.position.set(pe.x, pe.y + len, 0); }
    else { effort.rotation.z = 0; effort.position.set(pe.x, pe.y - len, 0); }
    // arms measured from the fulcrum, drawn under the beam and tipping with it
    dimL.userData.set(X(xL) - X(xF), 0, -0.05); dimE.userData.set(X(xE) - X(xF), 0, cls === 1 ? -0.05 : -0.085);
    lArmL.position.copy(onBeam((xL + xF) / 2, -0.07)); lArmE.position.copy(onBeam((xE + xF) / 2, cls === 1 ? -0.07 : -0.105));
    tArmL('Load arm ' + (+s.aL.toFixed(2)) + ' m'); tArmE('Effort arm ' + (+s.aE.toFixed(2)) + ' m');
    lLoad.position.set(pl.x + 0.05, pl.y + stack.userData.bottom - 0.01, 0); tLoad('Load ' + s.L + ' N');
    lEff.position.set(pe.x + 0.03, cls === 1 ? pe.y + len : pe.y - len, 0); tEff('Effort ' + (+s.E.toFixed(1)) + ' N');
    // moments about the fulcrum: the bigger one wins
    const mL = s.L * s.aL, mE = s.E * s.aE;
    // torque sign about the fulcrum: offset × vertical force (counterclockwise is +)
    const dL = Math.sign(X(xL) - X(xF)) || 1, dE = Math.sign(X(xE) - X(xF)) || 1;
    const sL = -dL, sE = dE * (cls === 1 ? -1 : 1);
    const k = Math.max(mL, mE, 1);
    [[momL, sL, mL], [momE, sE, mE]].forEach(([a, sg, mm]) => {
      const sc = 0.55 + 0.6 * mm / k;
      a.scale.set(sg >= 0 ? sc : -sc, sc, sc); a.rotation.z = sg >= 0 ? Math.PI / 2 - 0.75 : -(Math.PI / 2 - 0.75);
    });
  };
  pose();
  return {
    camera: { pos: [0.12, 0.5, 1.12], target: [0, 0.29, 0], fov: 36 },
    minDistance: 0.25,
    update(dt) { tt += dt; pose(); glow.update(glowNames(), tt); },
    info: {},
  };
}
