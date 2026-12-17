// A plug-in timing relay on an 11 pin socket with a live timing chart, Level 1 E4.
// Content from Herman, Industrial Motor Control, 7th ed., chapter 7. The timer is generic and its dial is illustrative.
// A 30 s timeline loops. The coil is energized at 4 s and de-energized at 18 s, and the timer is set to 10 s.
// On-delay mode: the normally open timed contact closes 10 s after the coil is energized (14 s) and opens at once
// when the coil drops out (18 s). Off-delay mode: it closes at once (4 s) and opens 10 s after the coil drops out (28 s).
// The timed contact switches a lamp, so the lamp shows the contact state.
import * as E from '../eparts.js';

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const phys = o => new THREE.MeshPhysicalMaterial(o);
  const m = P.mats();
  const ON = 4, OFF = 18, DELAY = 10, T = 30;

  // ---------------------------------------------------------------- trainer board and a rig scaled 1.5 times
  const brd = E.board(1.12, 0.34, ['TIMING RELAY', 'Coil button, timer, timed contact and load']); brd.position.y = 0.29; scene.add(brd);
  const S = 1.5, rig = new THREE.Group(); rig.position.set(0, 0.27, 0); rig.scale.setScalar(S); scene.add(rig);
  const W = (x, y, z) => V(x * S, 0.27 + y * S, z * S);

  // ---------------------------------------------------------------- the timer: socket, body, dial and two LEDs
  const tmr = new THREE.Group(); tmr.position.set(-0.04, 0, 0); rig.add(tmr);
  const sock = P.box(0.075, 0.075, 0.03, m.plastic, 0.006); sock.position.z = 0.015; tmr.add(sock);
  for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2; const t = E.terminal(); t.position.set(Math.cos(a) * 0.05, Math.sin(a) * 0.05 - 0.002, 0.02); t.scale.setScalar(0.7); tmr.add(t); }
  const body = P.box(0.06, 0.08, 0.07, phys({ color: 0x3e4a57, roughness: 0.45, clearcoat: 0.5 }), 0.006); body.position.z = 0.066; tmr.add(body);
  const face = P.box(0.052, 0.07, 0.004, phys({ color: 0xe9e6de, roughness: 0.5 }), 0.003); face.position.z = 0.102; tmr.add(face);
  const dial = P.cyl(0.016, 0.006, phys({ color: 0x1f4fb4, roughness: 0.35, clearcoat: 0.6 }), 32); dial.rotation.x = Math.PI / 2; dial.position.set(0, -0.006, 0.106); tmr.add(dial);
  const ptr = P.box(0.003, 0.014, 0.002, m.whitePlastic, 0.001); ptr.position.set(0, 0.001, 0.11); tmr.add(ptr);
  const ledMat = c => new THREE.MeshStandardMaterial({ color: 0x202020, emissive: c, emissiveIntensity: 0 });
  const ledCoil = ledMat(0x30d158), ledOut = ledMat(0xffb000);
  const ledA = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 16, 12), ledCoil); ledA.position.set(-0.014, 0.026, 0.105); tmr.add(ledA);
  const ledB = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 16, 12), ledOut); ledB.position.set(0.014, 0.026, 0.105); tmr.add(ledB);
  const plate = P.decal(0.05, 0.018, () => {}, 2400); plate.position.set(0, -0.03, 0.1045); tmr.add(plate);
  const drawPlate = txt => {
    const c = plate.material.map.image, g = c.getContext('2d');
    g.fillStyle = hx(0xe9e6de); g.fillRect(0, 0, c.width, c.height); g.fillStyle = hx(0x1a1512);
    g.font = 'bold ' + Math.round(c.height * 0.42) + 'px Arial'; g.textAlign = 'center'; g.fillText(txt, c.width / 2, c.height * 0.45);
    g.font = Math.round(c.height * 0.32) + 'px Arial'; g.fillText('set 10 s', c.width / 2, c.height * 0.88);
    plate.material.map.needsUpdate = true;
  };
  ctx.label('Timing relay on an 11 pin socket', W(-0.04, 0.075, 0.08));
  ctx.label('coil LED', W(-0.105, 0.04, 0.11), { cls: 'lo' });
  ctx.label('output LED', W(0.03, 0.045, 0.11), { cls: 'lo' });

  // ---------------------------------------------------------------- coil push button, timed contact, lamp, wires
  const pb = E.pushbutton('green', 'COIL'); pb.position.set(-0.25, 0, 0); rig.add(pb);
  ctx.label('energize the coil', W(-0.25, 0.06, 0.05), { cls: 'lo' });
  const k = E.contact(false); k.position.set(0.13, 0, 0); rig.add(k);
  ctx.label('timed n.o. contact', W(0.13, 0.05, 0.05), { cls: 'lo' });
  const lamp = E.lamp(); lamp.position.set(0.245, 0, 0); rig.add(lamp);
  ctx.label('load', W(0.245, 0.075, 0.05), { cls: 'lo' });
  for (const pts of [[V(-0.205, 0, 0.03), V(-0.11, 0, 0.03), V(-0.08, -0.02, 0.03)], [V(0.0, -0.02, 0.03), V(0.05, 0, 0.02), V(0.102, 0, 0.014)], [V(0.158, 0, 0.014), V(0.215, 0, 0.02)]]) rig.add(E.wire(pts, E.WIRE.red));

  // ---------------------------------------------------------------- chart: coil and contact against time
  const panel = P.box(0.86, 0.34, 0.02, phys({ color: 0x16181c, roughness: 0.6 }), 0.01); panel.position.set(0.03, 0.66, -0.03); scene.add(panel);
  const X0 = -0.33, X1 = 0.39, xs = s => X0 + (X1 - X0) * s / T;
  const lanes = { coil: 0.74, out: 0.56 }, H = 0.07;
  const gm = new THREE.LineBasicMaterial({ color: 0x2f3640 });
  for (let s = 0; s <= T; s += 5) scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(xs(s), 0.52, -0.018), V(xs(s), 0.84, -0.018)]), gm));
  for (const s of [0, 10, 20, 30]) ctx.label(s + ' s', V(xs(s), 0.5, -0.01), { cls: 'lo' });
  ctx.label('coil', V(X0 - 0.05, lanes.coil + H / 2, -0.01));
  ctx.label('contact', V(X0 - 0.06, lanes.out + H / 2, -0.01));
  const N = 301;
  const mkLine = (col, op) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: op })); l.position.z = -0.017; scene.add(l); return l; };
  const ghostC = mkLine(0xffffff, 0.1), ghostO = mkLine(0x7cc4ff, 0.1), liveC = mkLine(0xffffff, 1), liveO = mkLine(0x7cc4ff, 1);
  const cursor = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(0, 0.52), V(0, 0.84)]), new THREE.LineBasicMaterial({ color: 0xffbc00 })); cursor.position.z = -0.016; scene.add(cursor);
  const delayL = ctx.label('', V(0, 0, 0), { cls: 'hi' });

  let mode = 'on', t = 0, frozen = false;
  const coilAt = s => s >= ON && s < OFF;
  const outAt = s => mode === 'on' ? (s >= ON + DELAY && s < OFF) : (s >= ON && s < OFF + DELAY);
  const fill = (line, lane, f) => { const a = line.geometry.attributes.position.array; for (let i = 0; i < N; i++) { const s = T * i / (N - 1); a[i * 3] = xs(s); a[i * 3 + 1] = lane + (f(s) ? H : 0); a[i * 3 + 2] = 0; } line.geometry.attributes.position.needsUpdate = true; };
  const redraw = () => {
    fill(ghostC, lanes.coil, coilAt); fill(ghostO, lanes.out, outAt); fill(liveC, lanes.coil, coilAt); fill(liveO, lanes.out, outAt);
    drawPlate(mode === 'on' ? 'ON-DELAY' : 'OFF-DELAY');
    if (mode === 'on') { delayL.position.set(xs(ON + DELAY / 2), lanes.out + H + 0.03, -0.01); delayL.setText('10 s wait after the coil turns on'); }
    else { delayL.position.set(xs(OFF + DELAY / 2), lanes.out + H + 0.03, -0.01); delayL.setText('10 s wait after the coil turns off'); }
  };
  const pose = () => {
    const c = coilAt(t), o = outAt(t);
    const n = Math.max(2, Math.round(t / T * (N - 1)) + 1);
    liveC.geometry.setDrawRange(0, n); liveO.geometry.setDrawRange(0, n);
    cursor.position.x = xs(t);
    pb.userData.set(c); ledCoil.emissiveIntensity = c ? 5 : 0; ledOut.emissiveIntensity = o ? 5 : 0;
    k.userData.set(o); lamp.userData.set(o ? 1 : 0);
  };
  redraw(); pose();

  return {
    camera: { pos: [0.03, 0.5, 1.12], target: [0.03, 0.47, 0], fov: 42 },
    noFloor: true,
    modes: [{ id: 'on', label: 'On-delay' }, { id: 'off', label: 'Off-delay' }],
    setMode(id) { mode = id; t = 0; frozen = false; redraw(); pose(); },
    legend: [[0xffffff, 'Coil'], [0x7cc4ff, 'Timed contact'], [0xffbc00, 'Now']],
    update(dt) { if (frozen) return; t += dt * 2.5; if (t > T) t = 0; pose(); },
    settle() { t = mode === 'on' ? 16 : 24; frozen = true; pose(); },
    info: {},
  };
}
