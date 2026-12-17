// Equipment placement, Level 2 G2. Two halves at full scale in metres. On the left, an outdoor condensing unit sits on
// a level concrete pad with steel rails and rubber vibration isolators, with clear air in behind and out in front,
// room on the panel side for service, and a disconnect within sight. The clearances are drawn as zones because their
// sizes come from the installation manual, not from this picture. On the right, a walk-in freezer shown in section
// sits on a level insulated floor, with the vapour barrier on the warm side, which for a floor is underneath, and
// frost protection in the base below the slab. The second view shows the same two jobs placed badly.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.7 }, o));
  const mk = (w, h, d, mat, x, y, z, parent = scene, r = 0.006) => { const b = P.box(w, h, d, mat, r); b.position.set(x, y, z); parent.add(b); return b; };
  const ghost = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.16, depthWrite: false });
  const edgeBox = (w, h, d, c, x, y, z) => {
    const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
    g.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), ghost(c)));
    g.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)), new THREE.LineBasicMaterial({ color: c })));
    return g;
  };
  let mode = 'good';

  // ---------------------------------------------------------------- ground and building wall
  mk(13, 0.1, 7, std(0x9aa08f, { roughness: 1 }), 0, -0.05, 0.3);
  const wallM = std(0xc9b8a0, { roughness: 0.9 });
  mk(5.2, 3.0, 0.3, wallM, -2.6, 1.5, -1.6);
  const sideWall = mk(0.3, 3.0, 2.2, wallM, -5.05, 1.5, -0.6);
  const win = mk(1.0, 0.9, 0.05, new THREE.MeshPhysicalMaterial({ color: 0x9fc3df, roughness: 0.05, metalness: 0.3 }), -0.9, 1.6, -1.43);

  // ---------------------------------------------------------------- condensing unit on pad, rails and isolators
  const cu = new THREE.Group(); scene.add(cu);
  const padM = std(0xb6b1a7, { roughness: 0.95 });
  mk(1.7, 0.15, 1.1, padM, 0, 0.075, 0, cu);
  [-0.4, 0.4].forEach(x => mk(0.08, 0.08, 1.0, std(0x4a4e54, { metalness: 0.6, roughness: 0.4 }), x, 0.19, 0, cu));
  [[-0.4, -0.38], [-0.4, 0.38], [0.4, -0.38], [0.4, 0.38]].forEach(([x, z]) => { const p = P.cyl(0.05, 0.05, std(0x1a1a1a, { roughness: 0.9 }), 16); p.position.set(x, 0.255, z); cu.add(p); });
  const cabM = new THREE.MeshPhysicalMaterial({ color: 0xd9dcdf, roughness: 0.5, metalness: 0.2, clearcoat: 0.4 });
  mk(1.25, 0.9, 0.12, cabM, 0, 0.73, 0.3, cu); mk(1.25, 0.08, 0.7, cabM, 0, 1.14, 0, cu); mk(0.08, 0.9, 0.7, cabM, -0.59, 0.73, 0, cu);
  const coil = P.finCoil({ w: 1.15, h: 0.8, d: 0.05, rows: 2, passes: 8 }); coil.position.set(0, 0.73, -0.32); cu.add(coil);
  const fan = P.propFan({ r: 0.3 }); fan.rotation.x = Math.PI / 2; fan.position.set(-0.05, 0.73, 0.38); cu.add(fan);
  const fg = P.fanGuard(0.33); fg.rotation.x = Math.PI / 2; fg.position.set(-0.05, 0.73, 0.4); cu.add(fg);
  const panel = mk(0.06, 0.8, 0.6, std(0x8a9096, { metalness: 0.4, roughness: 0.4 }), 0.6, 0.73, 0, cu);
  const comp = P.hermeticCompressor({ h: 0.4, r: 0.12 }); comp.position.set(0.25, 0.28, 0); cu.add(comp);
  const npl = P.decal(0.25, 0.14, (g, W, H) => { g.fillStyle = hx(0xffffff); g.fillRect(0, 0, W, H); g.fillStyle = hx(0x1a1a1a); g.font = 'bold ' + Math.round(H * 0.22) + 'px Arial'; g.textAlign = 'center'; g.fillText('SERVICE', W / 2, H * 0.4); g.fillText('PANEL', W / 2, H * 0.75); }, 2000);
  npl.rotation.y = Math.PI / 2; npl.position.set(0.635, 0.95, 0); cu.add(npl);
  // disconnect on a post, within sight of the unit
  const disc = new THREE.Group(); scene.add(disc);
  mk(0.06, 1.2, 0.06, std(0x4a4e54), 0, 0.6, 0, disc);
  mk(0.26, 0.34, 0.14, std(0x8a9096, { metalness: 0.4, roughness: 0.4 }), 0, 1.15, 0.06, disc);
  mk(0.03, 0.14, 0.05, std(0xd2181f), 0.14, 1.15, 0.08, disc);
  // clearance zones and air
  const zAir1 = edgeBox(1.4, 1.0, 0.75, 0x16338c, 0, 0.7, -0.75), zAir2 = edgeBox(1.4, 1.0, 1.1, 0x16338c, 0, 0.7, 1.0), zSvc = edgeBox(0.9, 1.1, 0.9, 0xffbc00, 1.15, 0.75, 0);
  [zAir1, zAir2, zSvc].forEach(z => cu.add(z));
  const airIn = P.airStream({ from: V(0, 0.75, -1.05), to: V(0, 0.75, -0.4), spread: [1.0, 0.7], n: 80, color: 0x99c8ee, size: 0.014, speed: 0.4 });
  const airOut = P.airStream({ from: V(0, 0.75, 0.45), to: V(0, 0.95, 1.6), spread: [0.5, 0.5], n: 90, color: 0xd2181f, size: 0.016, speed: 0.6 });
  cu.add(airIn); cu.add(airOut);
  const recirc = P.airStream({ from: V(0.2, 1.4, 0.5), to: V(0.2, 1.2, -0.5), spread: [0.6, 0.25], n: 70, color: 0xd2181f, size: 0.016, speed: 0.5 });
  cu.add(recirc);

  // ---------------------------------------------------------------- freezer floor in section
  const fr = new THREE.Group(); fr.position.set(3.2, 0, 0.1); scene.add(fr);
  const FW = 3.0, FD = 2.0;
  mk(FW + 0.4, 0.5, FD + 0.2, std(0x6b4a2e, { roughness: 1 }), 0, -0.25, 0, scene).position.set(3.2, -0.26, 0.1);
  const base = std(0x9a9488, { roughness: 1 });
  mk(FW + 0.2, 0.25, FD, base, 0, 0.125, 0, fr);
  const pipeM = std(0xd2181f, { roughness: 0.4, emissive: 0x400000 });
  [-1.2, -0.6, 0, 0.6, 1.2].forEach(x => { const t = P.cyl(0.035, FD + 0.12, pipeM, 16); t.rotation.x = Math.PI / 2; t.position.set(x, 0.12, 0); fr.add(t); });
  mk(FW + 0.2, 0.15, FD, std(0xb6b1a7, { roughness: 0.95 }), 0, 0.325, 0, fr);
  mk(FW, 0.012, FD - 0.05, std(0x1a1a1a, { roughness: 0.4 }), 0, 0.406, 0, fr);
  mk(FW, 0.13, FD - 0.05, std(0xf2d27a, { roughness: 0.95 }), 0, 0.477, 0, fr);
  mk(FW, 0.012, FD - 0.05, std(0xeef0f2, { metalness: 0.2, roughness: 0.5 }), 0, 0.548, 0, fr);
  const box = new THREE.Group(); fr.add(box);
  const skin = std(0xeef0f2, { metalness: 0.2, roughness: 0.5 }), foam = std(0xf2d27a, { roughness: 0.95 });
  mk(FW, 1.9, 0.1, skin, 0, 0.555 + 0.95, -FD / 2 + 0.05, box);
  mk(0.1, 1.9, FD - 0.1, skin, -FW / 2 + 0.05, 0.555 + 0.95, 0, box);
  mk(0.1, 1.9, FD - 0.1, skin, FW / 2 - 0.05, 0.555 + 0.95, 0, box);
  [-FW / 2 + 0.05, FW / 2 - 0.05].forEach(x => mk(0.06, 1.9, 0.02, foam, x, 0.555 + 0.95, FD / 2 - 0.04, box));
  const door = mk(0.05, 1.7, 0.75, std(0xd9dcdf, { metalness: 0.2, roughness: 0.5 }), FW / 2 + 0.01, 0.555 + 0.85, -0.1, box);
  // spirit level on the floor
  const lvl = new THREE.Group(); lvl.position.set(-0.3, 0.6, 0.3); box.add(lvl);
  mk(1.2, 0.07, 0.06, std(0xffbc00, { roughness: 0.4 }), 0, 0, 0, lvl);
  const vial = P.decal(0.2, 0.05, () => {}, 3000); vial.material = new THREE.MeshBasicMaterial({ map: vial.material.map, toneMapped: false }); vial.position.set(0, 0.0, 0.031); lvl.add(vial);
  const drawVial = off => { const g = vial.material.map.image.getContext('2d'), W = g.canvas.width, H = g.canvas.height; g.fillStyle = hx(0xc8e66a); g.fillRect(0, 0, W, H); g.strokeStyle = hx(0x1a1a1a); g.lineWidth = 4; [0.4, 0.6].forEach(f => { g.beginPath(); g.moveTo(W * f, 0); g.lineTo(W * f, H); g.stroke(); }); g.fillStyle = hx(0xfffbe6); g.beginPath(); g.ellipse(W * (0.5 + off), H / 2, W * 0.08, H * 0.3, 0, 0, Math.PI * 2); g.fill(); vial.material.map.needsUpdate = true; };
  // drain with a trap outside the box
  const drainM = std(0xeef0f2, { roughness: 0.4 });
  const drain = P.tube([V(FW / 2 - 0.2, 2.1, -0.6), V(FW / 2 + 0.15, 2.1, -0.6), V(FW / 2 + 0.15, 0.9, -0.6), V(FW / 2 + 0.15, 0.75, -0.6), V(FW / 2 + 0.3, 0.75, -0.6), V(FW / 2 + 0.3, 0.9, -0.6), V(FW / 2 + 0.45, 0.9, -0.6), V(FW / 2 + 0.45, 0.6, -0.6)], 0.02, drainM, { bend: 0.06 });
  box.add(drain);

  // ---------------------------------------------------------------- labels
  const Lb = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  const good = [
    Lb('clear air in behind the coil', V(-2.2, 1.55, -0.9), 'lo'), Lb('warm air out, nothing in its way', V(-2.2, 1.6, 1.4), 'lo'),
    Lb('service side clear', V(-0.9, 1.55, 0.2), 'lo'), Lb('level pad, rails, isolators', V(-2.2, 0.35, 0.9)),
    Lb('disconnect within sight', V(-0.9, 1.7, 1.6)),
    Lb('vapour barrier on the warm side (underneath)', V(1.3, 0.42, 1.2)), Lb('insulated floor panels', V(1.3, 0.62, 1.2)),
    Lb('slab', V(1.3, 0.3, 1.2)), Lb('heated or vented base: frost protection below the slab', V(2.4, -0.15, 1.3), 'hi'),
    Lb('level floor: doors seal, condensate drains', V(2.9, 1.0, 0.5), 'lo'), Lb('drain trapped outside the box', V(5.2, 0.9, -0.5)),
  ];
  const bad = [
    Lb('jammed into a corner: hot air recirculates to the coil', V(-4.0, 2.0, -0.3), 'hi'),
    Lb('no room to open the service panel', V(-3.1, 1.55, 0.2), 'hi'),
    Lb('disconnect out of sight', V(-0.2, 1.7, 2.0), 'hi'),
    Lb('out of level: door will not seal, condensate will not drain', V(3.2, 2.7, 0.3), 'hi'),
  ];
  const state = Lb('', V(0.5, 3.6, 0), 'hi');
  const show = () => {
    const g = mode === 'good';
    good.forEach(l => l.visible = g); bad.forEach(l => l.visible = !g);
    if (g) { cu.position.set(-2.2, 0, 0.1); cu.rotation.y = 0; disc.position.set(-0.9, 0, 1.5); box.rotation.z = 0; door.rotation.y = 0; drawVial(0); }
    else { cu.position.set(-4.15, 0, -0.75); cu.rotation.y = 0; disc.position.set(0.3, 0, 2.3); box.rotation.z = 0.07; door.rotation.y = 0.18; drawVial(0.27); }
    sideWall.visible = true;
    recirc.visible = !g; airIn.visible = g; zAir1.visible = g; zAir2.visible = g; zSvc.visible = g;
    state.setText(g ? 'Placed right: clearances from the manual, a level base, and the vapour barrier on the warm side'
      : 'Placed wrong: the problems are built in before the system ever runs');
  };
  const S = {
    camera: { pos: [0.6, 3.4, 7.6], target: [0.6, 0.8, 0], fov: 44 },
    floorY: -0.6,
    minDistance: 1.0,
    modes: [{ id: 'good', label: 'Placed right' }, { id: 'bad', label: 'Placed wrong' }],
    setMode(id) { mode = id; show(); },
    settle() { show(); },
    update(dt) { fan.userData.spin(dt, 900); [airIn, airOut, recirc].forEach(s => s.userData.update(dt)); },
    info: {},
  };
  show();
  return S;
}
