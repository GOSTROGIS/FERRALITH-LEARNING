// A building automation network on a mechanical room wall, at full scale in metres. The operator workstation and the
// controllers talk BACnet/IP over Ethernet through a switch, with RJ45 plugs on every patch cable. Below them, a DDC
// controller runs a slower twisted pair field bus (MS/TP or Modbus RTU), daisy chained to a VFD, a duct sensor and a
// damper actuator. A gateway passes data to older LON equipment, and a technician's laptop sits on the controller's USB
// service port. Packets ride each cable at a pace that shows how fast that network is: dense on Ethernet, sparse on the
// twisted pair, one hop at a time down the daisy chain.
import * as L from '../lab.js';

export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const css = hex => new THREE.Color(hex).getStyle();

  // ---------------------------------------------------------------- room
  const floor = P.box(7, 0.1, 4, new THREE.MeshStandardMaterial({ color: 0x9a978f, roughness: 0.95 }), 0.02); floor.position.set(0.3, -0.05, 1.6); scene.add(floor);
  const wall = P.box(7, 3.2, 0.12, new THREE.MeshStandardMaterial({ color: 0xe4e0d8, roughness: 0.9 }), 0.01); wall.position.set(0.3, 1.6, -0.06); scene.add(wall);
  const ply = P.box(3.6, 1.6, 0.02, new THREE.MeshStandardMaterial({ color: 0xc9a774, roughness: 0.85 }), 0.004); ply.position.set(0.35, 1.45, 0.01); scene.add(ply);

  // ---------------------------------------------------------------- shared materials and parts
  const plasticG = new THREE.MeshPhysicalMaterial({ color: 0xd7dadd, roughness: 0.45, clearcoat: 0.3 });
  const plasticD = new THREE.MeshPhysicalMaterial({ color: 0x2b2d31, roughness: 0.5, clearcoat: 0.3 });
  const encl = new THREE.MeshPhysicalMaterial({ color: 0xc7cacd, roughness: 0.5, metalness: 0.2, clearcoat: 0.4 });
  const backplate = new THREE.MeshStandardMaterial({ color: 0xf0eee8, roughness: 0.8 });
  const blueJ = new THREE.MeshPhysicalMaterial({ color: 0x2e6fd8, roughness: 0.5, clearcoat: 0.3 });
  const greyJ = new THREE.MeshPhysicalMaterial({ color: 0x8b8f95, roughness: 0.6 });
  const lonJ = new THREE.MeshPhysicalMaterial({ color: 0x2f7a5e, roughness: 0.55 });
  const usbJ = new THREE.MeshPhysicalMaterial({ color: 0x1b1c1f, roughness: 0.5 });
  const clearP = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.1, transmission: 0.7, transparent: true, opacity: 0.6 });
  const ledMat = c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.2 });
  const leds = [];
  const led = (parent, x, y, z, c) => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.0035, 10, 8), ledMat(c)); l.position.set(x, y, z); parent.add(l); leds.push(l); return l; };
  const rj45 = () => { const g = new THREE.Group(); const b = P.box(0.012, 0.009, 0.022, clearP, 0.001); g.add(b);
    for (let i = 0; i < 8; i++) { const c = P.box(0.0007, 0.002, 0.008, m.brass, 0.0002); c.position.set(-0.0045 + i * 0.0013, -0.004, -0.006); g.add(c); }
    const boot = P.box(0.011, 0.008, 0.012, blueJ, 0.002); boot.position.z = 0.015; g.add(boot); return g; };
  const screen = (w, h, draw) => P.decal(w, h, draw, 1400);
  const label = (txt, w, h, bg = 0xffffff, fg = 0x1a1a1a) => P.decal(w, h, (g, W, H) => { g.fillStyle = css(bg); g.fillRect(0, 0, W, H); g.fillStyle = css(fg); g.font = 'bold ' + Math.round(H * 0.55) + 'px Arial'; g.fillText(txt, W * 0.06, H * 0.72); }, 3200);
  const dinRail = (len) => { const r = P.box(len, 0.035, 0.008, m.galv, 0.001); return r; };
  const terminals = (n) => { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const t = P.box(0.0052, 0.012, 0.012, plasticG, 0.0008); t.position.x = (i - (n - 1) / 2) * 0.0055; g.add(t);
    const s = P.cyl(0.0016, 0.002, m.chrome, 10); s.rotation.x = Math.PI / 2; s.position.set(t.position.x, 0.001, 0.0065); g.add(s); } return g; };

  // ---------------------------------------------------------------- operator workstation
  const desk = new THREE.Group(); desk.position.set(-2.0, 0, 0.55); scene.add(desk);
  const wood = new THREE.MeshPhysicalMaterial({ color: 0x7a5c40, roughness: 0.6, clearcoat: 0.3 });
  const top = P.box(1.1, 0.03, 0.65, wood, 0.006); top.position.y = 0.74; desk.add(top);
  for (const x of [-0.52, 0.52]) for (const z of [-0.29, 0.29]) { const l = P.box(0.04, 0.72, 0.04, m.charcoal, 0.004); l.position.set(x, 0.36, z); desk.add(l); }
  const stand = P.box(0.06, 0.18, 0.04, plasticD, 0.006); stand.position.set(0, 0.85, -0.15); desk.add(stand);
  const mon = P.box(0.62, 0.38, 0.03, plasticD, 0.01); mon.position.set(0, 1.12, -0.15); desk.add(mon);
  const gfx = screen(0.58, 0.34, (g, W, H) => {
    g.fillStyle = css(0x13233c); g.fillRect(0, 0, W, H);
    g.fillStyle = css(0x2e6fd8); g.fillRect(0, 0, W, H * 0.1); g.fillStyle = css(0xffffff); g.font = 'bold ' + Math.round(H * 0.06) + 'px Arial'; g.fillText('BUILDING AUTOMATION   AHU-1', W * 0.03, H * 0.07);
    g.strokeStyle = css(0x99c8ee); g.lineWidth = H * 0.012; g.strokeRect(W * 0.08, H * 0.3, W * 0.62, H * 0.28);
    g.fillStyle = css(0xffbc00); g.beginPath(); g.arc(W * 0.6, H * 0.44, H * 0.08, 0, Math.PI * 2); g.fill();
    g.fillStyle = css(0xd2181f); g.fillRect(W * 0.2, H * 0.31, W * 0.02, H * 0.26);
    g.fillStyle = css(0xffffff); g.font = Math.round(H * 0.055) + 'px Arial';
    ['supply fan   ON', 'damper   40 %', 'supply air   13 °C', 'alarms   0'].forEach((s, i) => g.fillText(s, W * 0.08, H * (0.7 + i * 0.075)));
  }); gfx.position.set(0, 1.12, -0.134); gfx.material.emissive = new THREE.Color(0xffffff); gfx.material.emissiveMap = gfx.material.map; gfx.material.emissiveIntensity = 0.55; desk.add(gfx);
  const kb = P.box(0.42, 0.015, 0.14, plasticD, 0.004); kb.position.set(0, 0.76, 0.12); desk.add(kb);
  const tower = P.box(0.2, 0.42, 0.42, plasticD, 0.008); tower.position.set(0.35, 0.21, 0.0); desk.add(tower);
  led(tower, 0.0, 0.18, 0.212, 0x2e6fd8);

  // ---------------------------------------------------------------- Ethernet switch on a wall bracket
  const SW = new THREE.Group(); SW.position.set(-0.85, 1.92, 0.16); scene.add(SW);
  const swBody = P.box(0.44, 0.045, 0.26, new THREE.MeshPhysicalMaterial({ color: 0x3a3d42, metalness: 0.4, roughness: 0.4 }), 0.004); SW.add(swBody);
  const brk = P.box(0.48, 0.008, 0.28, m.galv, 0.002); brk.position.y = -0.027; SW.add(brk);
  const swPorts = [];
  for (let i = 0; i < 8; i++) { const x = -0.16 + i * 0.03; const p = P.box(0.014, 0.012, 0.004, new THREE.MeshStandardMaterial({ color: 0x0b0b0c }), 0.001); p.position.set(x, 0.002, 0.131); SW.add(p); swPorts.push(V(x, 0.002, 0.131)); led(SW, x - 0.004, 0.016, 0.131, 0x34d058); }
  const swTag = label('ETHERNET SWITCH', 0.12, 0.016, 0x3a3d42, 0xffffff); swTag.position.set(0.12, 0.0, 0.1312); SW.add(swTag);

  // ---------------------------------------------------------------- a control panel with its door open
  const panel = (x, y, title) => {
    const g = new THREE.Group(); g.position.set(x, y, 0.02); scene.add(g);
    const W = 0.6, H = 0.8, D = 0.2;
    const back = P.box(W, H, 0.01, encl, 0.004); back.position.z = 0.005; g.add(back);
    [[-1, 0], [1, 0]].forEach(([s]) => { const side = P.box(0.012, H, D, encl, 0.003); side.position.set(s * (W / 2 - 0.006), 0, D / 2); g.add(side); });
    [[0, -1], [0, 1]].forEach(([, s]) => { const tb = P.box(W, 0.012, D, encl, 0.003); tb.position.set(0, s * (H / 2 - 0.006), D / 2); g.add(tb); });
    const bp = P.box(W - 0.06, H - 0.06, 0.006, backplate, 0.002); bp.position.z = 0.014; g.add(bp);
    const hinge = new THREE.Group(); hinge.position.set(-W / 2, 0, D); g.add(hinge);
    const door = P.box(W, H, 0.015, encl, 0.004); door.position.x = W / 2; hinge.add(door);
    const handle = P.box(0.02, 0.08, 0.02, m.charcoal, 0.004); handle.position.set(W - 0.05, 0, 0.012); hinge.add(handle);
    const tag = label(title, 0.22, 0.03, 0xffffff, 0x1a1a1a); tag.position.set(W / 2, 0.3, 0.008); hinge.add(tag);
    hinge.rotation.y = -1.9;
    const duct = P.box(W - 0.1, 0.04, 0.04, new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.7 }), 0.003); duct.position.set(0, -0.3, 0.04); g.add(duct);
    return g;
  };

  // DDC controller panel
  const DDC = panel(-0.05, 1.3, 'DDC PANEL');
  { const rail = dinRail(0.5); rail.position.set(0, 0.12, 0.022); DDC.add(rail);
    const ctl = P.box(0.22, 0.13, 0.06, plasticG, 0.006); ctl.position.set(-0.06, 0.12, 0.055); DDC.add(ctl);
    const face = screen(0.12, 0.05, (g, W, H) => { g.fillStyle = css(0x2b2d31); g.fillRect(0, 0, W, H); g.fillStyle = css(0xffffff); g.font = 'bold ' + Math.round(H * 0.3) + 'px Arial'; g.fillText('DDC CONTROLLER', W * 0.05, H * 0.42); g.font = Math.round(H * 0.22) + 'px Arial'; g.fillText('BACnet', W * 0.05, H * 0.78); });
    face.position.set(-0.06, 0.13, 0.0855); DDC.add(face);
    const t1 = terminals(10); t1.position.set(-0.06, 0.2, 0.08); DDC.add(t1);
    const t2 = terminals(10); t2.position.set(-0.06, 0.045, 0.08); DDC.add(t2);
    const jack = P.box(0.016, 0.014, 0.012, new THREE.MeshStandardMaterial({ color: 0x0b0b0c }), 0.001); jack.position.set(0.03, 0.15, 0.08); DDC.add(jack);
    const usb = P.box(0.012, 0.005, 0.01, m.chrome, 0.001); usb.position.set(0.03, 0.1, 0.085); DDC.add(usb);
    led(DDC, -0.15, 0.17, 0.086, 0x34d058); led(DDC, -0.15, 0.155, 0.086, 0xffbc00);
    const xf = P.box(0.1, 0.09, 0.08, new THREE.MeshPhysicalMaterial({ color: 0x2b2d31, metalness: 0.3, roughness: 0.5 }), 0.004); xf.position.set(0.16, -0.12, 0.055); DDC.add(xf);
    const xl = label('24 VAC', 0.05, 0.016, 0xffbc00); xl.position.set(0.16, -0.11, 0.0955); DDC.add(xl);
    const relays = new THREE.Group(); for (let i = 0; i < 4; i++) { const r = P.box(0.016, 0.05, 0.04, plasticG, 0.002); r.position.x = i * 0.019; relays.add(r); } relays.position.set(-0.16, -0.12, 0.045); DDC.add(relays); }
  const DDCw = (x, y, z) => DDC.localToWorld(V(x, y, z));

  // PLC panel
  const PLC = panel(0.95, 1.3, 'PLC PANEL');
  { const rail = dinRail(0.5); rail.position.set(0, 0.12, 0.022); PLC.add(rail);
    const ps = P.box(0.06, 0.13, 0.08, plasticD, 0.004); ps.position.set(-0.18, 0.12, 0.06); PLC.add(ps);
    const cpu = P.box(0.07, 0.13, 0.08, plasticD, 0.004); cpu.position.set(-0.11, 0.12, 0.06); PLC.add(cpu);
    const cpuL = label('PLC CPU', 0.05, 0.012, 0x2b2d31, 0xffffff); cpuL.position.set(-0.11, 0.17, 0.1005); PLC.add(cpuL);
    led(PLC, -0.13, 0.14, 0.101, 0x34d058); led(PLC, -0.13, 0.13, 0.101, 0x34d058);
    for (let i = 0; i < 4; i++) { const io = P.box(0.035, 0.13, 0.075, plasticD, 0.003); io.position.set(-0.055 + i * 0.038, 0.12, 0.058); PLC.add(io);
      for (let k = 0; k < 6; k++) led(PLC, -0.055 + i * 0.038 - 0.008, 0.17 - k * 0.008, 0.096, 0xffbc00); }
    const jack = P.box(0.016, 0.014, 0.012, new THREE.MeshStandardMaterial({ color: 0x0b0b0c }), 0.001); jack.position.set(-0.11, 0.09, 0.102); PLC.add(jack); }
  const PLCw = (x, y, z) => PLC.localToWorld(V(x, y, z));

  // router or gateway, on its own DIN rail
  const GW = new THREE.Group(); GW.position.set(1.75, 1.6, 0.03); scene.add(GW);
  { const rail = dinRail(0.2); GW.add(rail); const b = P.box(0.09, 0.11, 0.06, plasticG, 0.006); b.position.z = 0.03; GW.add(b);
    const f = screen(0.07, 0.03, (g, W, H) => { g.fillStyle = css(0x2b2d31); g.fillRect(0, 0, W, H); g.fillStyle = css(0xffffff); g.font = 'bold ' + Math.round(H * 0.42) + 'px Arial'; g.fillText('GATEWAY', W * 0.06, H * 0.62); });
    f.position.set(0, 0.03, 0.0605); GW.add(f); led(GW, -0.025, -0.01, 0.061, 0x34d058); led(GW, -0.012, -0.01, 0.061, 0x2e6fd8); led(GW, 0.001, -0.01, 0.061, 0x2f7a5e);
    const t = terminals(4); t.position.set(0.015, -0.045, 0.055); GW.add(t); }

  // older equipment on LON: a packaged unit's control section
  const OLD = new THREE.Group(); OLD.position.set(2.55, 0, 0.45); scene.add(OLD);
  { const beige = new THREE.MeshPhysicalMaterial({ color: 0xcfc3a8, roughness: 0.7 });
    const body = P.box(0.75, 1.25, 0.8, beige, 0.01); body.position.y = 0.66; OLD.add(body);
    for (let i = 0; i < 9; i++) { const lv = P.box(0.6, 0.012, 0.03, beige, 0.003); lv.position.set(0, 0.25 + i * 0.05, 0.41); lv.rotation.x = 0.5; OLD.add(lv); }
    const cp = P.box(0.3, 0.32, 0.01, new THREE.MeshPhysicalMaterial({ color: 0xbfb398, roughness: 0.6 }), 0.004); cp.position.set(0, 0.98, 0.405); OLD.add(cp);
    const np = P.nameplate(['PACKAGED UNIT', 'LON controller', 'older equipment'], 0.16, 0.07); np.position.set(0, 1.05, 0.412); OLD.add(np);
    const rust = P.box(0.75, 0.08, 0.8, new THREE.MeshStandardMaterial({ color: 0x5d5a55, roughness: 0.9 }), 0.006); rust.position.y = 0.04; OLD.add(rust); }

  // ---------------------------------------------------------------- field devices on the twisted pair bus
  const VFD = new THREE.Group(); VFD.position.set(-0.05, 0.5, 0.02); scene.add(VFD);
  { const b = P.box(0.22, 0.36, 0.17, new THREE.MeshPhysicalMaterial({ color: 0x3a3d42, roughness: 0.45, clearcoat: 0.4 }), 0.01); b.position.z = 0.085; VFD.add(b);
    const fins = new THREE.Group(); for (let i = 0; i < 8; i++) { const f = P.box(0.004, 0.3, 0.02, m.alu, 0.001); f.position.set(-0.08 + i * 0.023, 0, 0.0); fins.add(f); } fins.position.z = 0.012; VFD.add(fins);
    const kp = screen(0.1, 0.06, (g, W, H) => { g.fillStyle = css(0x1b1c1f); g.fillRect(0, 0, W, H); g.fillStyle = css(0x99c8ee); g.fillRect(W * 0.08, H * 0.1, W * 0.84, H * 0.45); g.fillStyle = css(0x13233c); g.font = 'bold ' + Math.round(H * 0.28) + 'px Arial'; g.fillText('45.0 Hz', W * 0.16, H * 0.44); g.fillStyle = css(0xffffff); g.font = Math.round(H * 0.2) + 'px Arial'; g.fillText('RUN', W * 0.12, H * 0.85); });
    kp.position.set(0, 0.07, 0.171); VFD.add(kp);
    const vl = label('VFD', 0.05, 0.02, 0xffbc00); vl.position.set(0, -0.06, 0.171); VFD.add(vl);
    const tb = terminals(6); tb.position.set(0, -0.15, 0.17); VFD.add(tb); led(VFD, 0.07, 0.12, 0.171, 0x34d058); }
  // overhead duct with a temperature sensor and a damper actuator
  const ductMat = new THREE.MeshPhysicalMaterial({ color: 0xb9bec4, metalness: 0.7, roughness: 0.35 });
  const duct = P.box(2.6, 0.35, 0.4, ductMat, 0.004); duct.position.set(0.6, 2.62, 0.26); scene.add(duct);
  for (let x = -0.6; x <= 1.8; x += 0.6) { const seam = P.box(0.02, 0.37, 0.42, ductMat, 0.003); seam.position.set(x, 2.62, 0.26); scene.add(seam); }
  const SENS = new THREE.Group(); SENS.position.set(0.45, 2.445, 0.42); scene.add(SENS);
  { const hb = P.box(0.08, 0.06, 0.05, plasticG, 0.006); hb.position.y = -0.03; SENS.add(hb); const probe = P.cyl(0.004, 0.2, m.chrome, 12); probe.position.y = 0.1; SENS.add(probe);
    const sl = label('TEMP', 0.04, 0.012); sl.position.set(0, -0.03, 0.0255); SENS.add(sl); led(SENS, 0.028, -0.012, 0.026, 0x34d058); }
  const ACT = new THREE.Group(); ACT.position.set(1.15, 2.5, 0.465); scene.add(ACT);
  { const ab = P.box(0.16, 0.1, 0.07, plasticD, 0.01); ab.position.z = 0.035; ACT.add(ab); const sh = P.cyl(0.008, 0.06, m.chrome, 12); sh.rotation.x = Math.PI / 2; sh.position.set(-0.05, 0.0, -0.005); ACT.add(sh);
    const al = label('DAMPER ACTUATOR', 0.11, 0.014, 0x2b2d31, 0xffffff); al.position.set(0.01, 0.025, 0.0705); ACT.add(al);
    const ind = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.006, 24), new THREE.MeshStandardMaterial({ color: 0xffbc00 })); ind.rotation.x = Math.PI / 2; ind.position.set(-0.05, -0.02, 0.072); ACT.add(ind); ACT.userData.ind = ind;
    led(ACT, 0.06, -0.03, 0.071, 0x34d058); }

  // ---------------------------------------------------------------- technician laptop on a cart
  const LAP = new THREE.Group(); LAP.position.set(-0.8, 0, 0.8); LAP.rotation.y = 0.45; scene.add(LAP);
  { const cartTop = P.box(0.5, 0.03, 0.4, m.charcoal, 0.005); cartTop.position.y = 0.9; LAP.add(cartTop);
    const post = P.cyl(0.02, 0.88, m.chrome, 16); post.position.y = 0.45; LAP.add(post); const baseC = P.box(0.5, 0.03, 0.45, m.charcoal, 0.005); baseC.position.y = 0.06; LAP.add(baseC);
    const lb = P.box(0.34, 0.018, 0.24, new THREE.MeshPhysicalMaterial({ color: 0x5a5f66, metalness: 0.6, roughness: 0.35 }), 0.006); lb.position.y = 0.925; LAP.add(lb);
    const lid = new THREE.Group(); lid.position.set(0, 0.934, -0.12); lid.rotation.x = -0.28; LAP.add(lid);
    const ls = P.box(0.34, 0.24, 0.01, new THREE.MeshPhysicalMaterial({ color: 0x5a5f66, metalness: 0.6, roughness: 0.35 }), 0.006); ls.position.y = 0.12; lid.add(ls);
    const scr = screen(0.31, 0.2, (g, W, H) => { g.fillStyle = css(0x0d1117); g.fillRect(0, 0, W, H); g.fillStyle = css(0x34d058); g.font = Math.round(H * 0.07) + 'px monospace';
      ['> connected: USB service port', '> device: DDC controller', '> inputs   OK', '> outputs  OK', '> alarms   none', '> trend log 24 h'].forEach((s, i) => g.fillText(s, W * 0.04, H * (0.14 + i * 0.13))); });
    scr.position.set(0, 0.12, 0.0055); lid.add(scr); scr.material.emissive = new THREE.Color(0xffffff); scr.material.emissiveMap = scr.material.map; scr.material.emissiveIntensity = 0.6; }
  LAP.updateMatrixWorld(true);

  // ---------------------------------------------------------------- cables
  scene.updateMatrixWorld(true);
  const swW = i => SW.localToWorld(swPorts[i].clone().add(V(0, 0, 0.012)));
  const cables = [];
  const cable = (pts, r, mat, kind) => { const t = P.tube(pts, r, mat, { bend: 0.05, radial: 10 }); scene.add(t); cables.push({ t, kind }); return t; };
  const plug = (pos, dirZ = 1) => { const p = rj45(); p.position.copy(pos); if (dirZ < 0) p.rotation.y = Math.PI; scene.add(p); };
  // Ethernet: workstation, DDC, PLC, gateway, all into the switch
  const deskPort = desk.localToWorld(V(0.35, 0.3, -0.215));
  const e1 = cable([deskPort, deskPort.clone().add(V(0, 0, -0.08)), V(deskPort.x, 0.05, 0.05), V(-1.3, 0.05, 0.05), V(-1.3, 1.9, 0.05), V(swW(0).x, 1.9, 0.05), swW(0)], 0.004, blueJ, 'eth');
  const ddcJack = DDCw(0.03, 0.15, 0.09), plcJack = PLCw(-0.11, 0.09, 0.11), gwPort = GW.localToWorld(V(-0.03, -0.055, 0.04));
  const e2 = cable([swW(2), V(swW(2).x, 1.9, 0.33), V(-0.2, 1.85, 0.33), V(ddcJack.x, ddcJack.y + 0.05, 0.2), ddcJack.clone().add(V(0, 0.02, 0.02)), ddcJack], 0.004, blueJ, 'eth');
  const e3 = cable([swW(4), V(swW(4).x, 1.95, 0.3), V(0.5, 1.95, 0.3), V(0.6, 1.95, 0.3), V(plcJack.x, 1.85, 0.2), plcJack.clone().add(V(0, 0.03, 0.03)), plcJack], 0.004, blueJ, 'eth');
  const e4 = cable([swW(6), V(swW(6).x, 2.0, 0.28), V(1.6, 2.0, 0.28), V(gwPort.x, 1.8, 0.1), gwPort.clone().add(V(0, -0.02, 0.02)), gwPort], 0.004, blueJ, 'eth');
  [0, 2, 4, 6].forEach(i => plug(swW(i).add(V(0, 0, -0.004))));
  // twisted pair field bus: DDC terminals, down to the VFD, up to the duct sensor, along to the actuator
  const ddcBus = DDCw(0.03, 0.045, 0.09), vfdT = VFD.localToWorld(V(0.03, -0.15, 0.18)), sensT = SENS.localToWorld(V(0, -0.06, 0.0)), actT = ACT.localToWorld(V(0.06, -0.05, 0.04));
  const b1 = cable([ddcBus, V(ddcBus.x, ddcBus.y, 0.12), V(ddcBus.x, 1.02, 0.12), V(vfdT.x + 0.15, 0.85, 0.22), V(vfdT.x + 0.15, vfdT.y - 0.05, 0.22), V(vfdT.x + 0.03, vfdT.y - 0.05, 0.2), vfdT], 0.005, greyJ, 'bus');
  const b2 = cable([vfdT.clone().add(V(0.02, 0, 0)), V(vfdT.x + 0.2, 0.3, 0.2), V(0.4, 0.3, 0.06), V(0.4, 2.3, 0.06), V(sensT.x, 2.3, 0.42), sensT], 0.005, greyJ, 'bus');
  const b3 = cable([sensT.clone().add(V(0.02, 0, 0)), V(sensT.x + 0.06, 2.42, 0.47), V(actT.x - 0.1, 2.42, 0.5), V(actT.x, actT.y - 0.03, actT.z), actT], 0.005, greyJ, 'bus');
  // LON from the gateway to the older unit
  const gwL = GW.localToWorld(V(0.015, -0.05, 0.06)), oldC = OLD.localToWorld(V(-0.1, 0.9, 0.41));
  const l1 = cable([gwL, V(gwL.x, 1.4, 0.1), V(2.1, 1.35, 0.1), V(2.25, 1.2, 0.5), V(oldC.x, oldC.y, oldC.z + 0.06), oldC], 0.0045, lonJ, 'lon');
  // USB from the laptop to the controller service port
  const lapP = LAP.localToWorld(V(0.17, 0.93, 0.03)), usbP = DDCw(0.03, 0.1, 0.09);
  const u1 = cable([lapP, lapP.clone().add(V(0.06, -0.02, 0)), V(lapP.x + 0.08, 0.86, lapP.z - 0.05), V(-0.4, 0.95, 0.45), V(usbP.x - 0.05, usbP.y - 0.06, 0.25), usbP.clone().add(V(0, 0, 0.03)), usbP], 0.0035, usbJ, 'usb');

  // ---------------------------------------------------------------- packets
  const packetSets = [];
  const packets = (tube, { color, n, size, speed, dir = 1, gap = 0 }) => {
    const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(size, 10, 8), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.9 }), n);
    mesh.renderOrder = 5; scene.add(mesh);
    const u = Array.from({ length: n }, (_, i) => i / n), d = new THREE.Object3D(), curve = tube.userData.curve;
    const set = { mesh, kind: tube.userData.kind, update(dt, on) {
      for (let i = 0; i < n; i++) { u[i] = (u[i] + dir * dt * speed / curve.getLength() + 1) % 1; d.position.copy(curve.getPointAt(u[i])); d.scale.setScalar(on ? 1 : 0.001); d.updateMatrix(); mesh.setMatrixAt(i, d.matrix); }
      mesh.instanceMatrix.needsUpdate = true; } };
    packetSets.push(set); return set;
  };
  cables.forEach(c => { c.t.userData.kind = c.kind; });
  [e1, e2, e3, e4].forEach((t, i) => { packets(t, { color: 0x7fb2ff, n: 14, size: 0.009, speed: 0.9, dir: 1 }); packets(t, { color: 0xbcd8ff, n: 10, size: 0.007, speed: 0.75, dir: -1 }); });
  // the field bus carries one frame at a time, hop by hop down the daisy chain
  const hop = new THREE.Mesh(new THREE.SphereGeometry(0.013, 14, 10), new THREE.MeshStandardMaterial({ color: 0xffbc00, emissive: 0xffbc00, emissiveIntensity: 1 })); hop.renderOrder = 5; scene.add(hop);
  const busChain = [b1, b2, b3];
  packets(l1, { color: 0x5fd3a6, n: 4, size: 0.01, speed: 0.22, dir: 1 });
  packets(u1, { color: 0xffffff, n: 6, size: 0.008, speed: 0.35, dir: 1 });

  // ---------------------------------------------------------------- labels
  const Lb = (t, p, cls) => ctx.label(t, V(...p), cls ? { cls } : {});
  const titles = {
    ws: Lb('operator workstation', [-2.0, 1.42, 0.45]),
    sw: Lb('Ethernet switch: BACnet/IP over RJ45 patch cables', [-0.85, 2.08, 0.3], 'lo'),
    ddc: Lb('DDC controller', [-0.18, 1.62, 0.3]),
    plc: Lb('PLC', [0.85, 1.62, 0.3]),
    gw: Lb('router or gateway', [1.75, 1.78, 0.1]),
    lon: Lb('LON network to older equipment', [2.55, 1.45, 0.5]),
    bus: Lb('MS/TP or Modbus RTU: one twisted pair, daisy chained', [0.95, 0.42, 0.25], 'hi'),
    vfd: Lb('VFD', [-0.05, 0.78, 0.25]),
    sens: Lb('sensor', [0.3, 2.36, 0.5]),
    act: Lb('actuator', [1.4, 2.42, 0.55]),
    usb: Lb('laptop on the service port: USB', [-1.05, 1.3, 0.85], 'lo'),
  };
  const state = Lb('', [-1.6, 2.75, 0.3], 'hi');
  const STATE = {
    all: 'Fast Ethernet on top, slower twisted pair field bus below, a gateway to older equipment',
    ip: 'BACnet/IP: every controller and the workstation share the Ethernet through the switch',
    bus: 'The field bus is slower: one pair of wires runs device to device, each one in turn',
    service: 'Set-up and diagnostics: a laptop on the controller service port reads inputs, outputs, alarms and trends',
  };

  // ---------------------------------------------------------------- views
  const VIEWS = {
    all: { pos: V(0.6, 2.2, 6.6), target: V(0.3, 1.35, 0.2) },
    ip: { pos: V(0.0, 2.6, 4.7), target: V(-0.2, 1.6, 0.1) },
    bus: { pos: V(2.4, 1.8, 4.0), target: V(0.45, 1.55, 0.2) },
    service: { pos: V(0.7, 1.65, 2.5), target: V(-0.35, 1.1, 0.4) },
  };
  let mode = 'all', tt = 0, t0 = 0, want = null, moveT = 0;
  const show = () => {
    const vis = { all: Object.keys(titles), ip: ['ws', 'sw', 'ddc', 'plc', 'gw'], bus: ['ddc', 'bus', 'vfd', 'sens', 'act'], service: ['ddc', 'usb', 'vfd'] }[mode];
    Object.entries(titles).forEach(([k, l]) => { l.visible = vis.includes(k); });
    state.setText(STATE[mode]); state.position.copy({ all: V(-1.6, 2.75, 0.3), ip: V(-1.5, 2.55, 0.3), bus: V(-0.75, 2.15, 0.4), service: V(-0.85, 1.8, 0.5) }[mode]);
  };
  const step = (dt) => {
    const on = k => mode === 'all' || (mode === 'ip' && k === 'eth') || (mode === 'bus' && k === 'bus') || (mode === 'service' && k === 'usb') || (mode === 'ip' && k === 'lon');
    packetSets.forEach(s => s.update(dt, on(s.kind)));
    // hop: 1.4 s per segment, pause briefly at each device while its LED answers
    const c = ((tt - t0) % 6.0) / 2.0, seg = Math.floor(c), f = Math.min(1, (c - seg) / 0.8);
    const busOn = mode === 'all' || mode === 'bus';
    hop.visible = busOn;
    if (busOn) hop.position.copy(busChain[seg].userData.curve.getPointAt(f));
    // switch port and device LEDs blink with traffic
    leds.forEach((l, i) => { l.material.emissiveIntensity = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(tt * (6 + (i % 5) * 3.1) + i)); });
    ACT.userData.ind.rotation.y = 0.6 * Math.sin(tt * 0.4);
    if (moveT > 0 && want) { const k = 1 - Math.pow(0.0015, dt); camera.position.lerp(want.pos, k); controls.target.lerp(want.target, k); moveT -= dt * 0.8; }
  };
  const S = {
    camera: { pos: [0.6, 2.2, 6.6], target: [0.3, 1.35, 0.2], fov: 34 },
    minDistance: 0.4,
    modes: [{ id: 'all', label: 'Whole network' }, { id: 'ip', label: 'BACnet/IP' }, { id: 'bus', label: 'Field bus' }, { id: 'service', label: 'Service port' }],
    setMode(id) { mode = id; t0 = tt; want = VIEWS[id]; moveT = 1.2; show(); },
    phase(t) { const d = t - tt; tt = t; step(Math.max(0, Math.min(0.1, d))); },
    update(dt) { tt += dt; step(dt); },
    settle() { if (want) { camera.position.copy(want.pos); controls.target.copy(want.target); } },
    info: {},
  };
  show(); for (let i = 0; i < 30; i++) step(0.05);
  return S;
}
