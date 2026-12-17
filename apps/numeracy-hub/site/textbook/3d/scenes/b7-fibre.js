// Fibre rope, Level 1 B7. After the Millwright Level 1 Rigging Procedures module.
// Modes: lay (a three strand right lay manila rope, drawn large, unlaid at its right end into three strands,
// with one strand opened into its yarns. The yarns twist the opposite way to the strands) and storage
// (ropes hung in loose coils on wooden pegs well off the floor). Sizes are illustrative.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const manila = new THREE.MeshStandardMaterial({ color: 0xd9b45a, roughness: 0.85 });
  const manila2 = new THREE.MeshStandardMaterial({ color: 0xc89e45, roughness: 0.85 });
  const nylon = new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.6 });
  const wood = new THREE.MeshStandardMaterial({ color: 0xb98a55, roughness: 0.8 });
  const grp = new THREE.Group(); scene.add(grp);
  const notes = [];
  const note = (t, p, cls) => { const l = ctx.label(t, p, { cls }); notes.push(l); return l; };
  const at = (o, x, y, z) => { o.position.set(x, y, z); grp.add(o); return o; };

  const helix = (x0, x1, rad, lay, phase, cy, cz) => {
    const pts = [], n = Math.ceil((x1 - x0) / 0.01);
    for (let i = 0; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n, a = 2 * Math.PI * x / lay + phase;
      pts.push(V(x, cy + rad * Math.cos(a), cz + rad * Math.sin(a)));
    }
    return pts;
  };

  const build = mode => {
    while (grp.children.length) grp.remove(grp.children[0]);
    notes.forEach(l => { l.visible = false; }); notes.length = 0;
    if (mode === 'lay') {
      const RS = 0.12, SR = 0.115, LAY = 1.1, Y = 1.4, XA = -2.4, XB = 0.6;
      for (let k = 0; k < 3; k++) {
        const ph = k * 2 * Math.PI / 3, mat = k === 0 ? manila2 : manila;
        const laid = helix(XA, XB, RS, -LAY, ph, Y, 0);
        const end = laid[laid.length - 1];
        const fan = [end, V(XB + 0.5, Y + (k - 1) * 0.45, (k - 1) * 0.15), V(XB + 1.4, Y + (k - 1) * 0.75, (k - 1) * 0.2)];
        if (k === 0) {
          grp.add(P.tube(laid.concat(fan.slice(1, 2)), SR, mat, { bend: 0.002 }));
          const o = fan[1];
          for (let j = 0; j < 5; j++) {
            const a = j * 2 * Math.PI / 5;
            grp.add(P.tube([o, V(o.x + 0.5, o.y - 0.3 + 0.07 * Math.cos(a), o.z + 0.07 * Math.sin(a)), V(o.x + 1.2, o.y - 0.55 + j * 0.12, o.z + 0.1)], 0.035, manila2, { bend: 0.002 }));
          }
        } else {
          grp.add(P.tube(laid.concat(fan.slice(1)), SR, mat, { bend: 0.002 }));
        }
      }
      note('three strand rope, right hand lay', V(-2.2, Y + 0.55, 0), 'hi');
      note('strands (laid left hand from yarns)', V(XB + 1.5, Y + 0.95, 0.2), 'lo');
      note('yarns (twisted right hand from fibres)', V(XB + 1.3, Y - 1.0, 0.1), 'lo');
    } else {
      at(P.box(6, 3.2, 0.1, new THREE.MeshStandardMaterial({ color: 0xe5e0da, roughness: 0.9 }), 0.01), 0, 1.6, -0.6);
      [-1.4, 1.4].forEach((x, i) => {
        const peg = P.cyl(0.07, 0.7, wood); peg.rotation.x = Math.PI / 2; at(peg, x, 2.5, -0.25);
        const mat = i === 0 ? manila : nylon;
        for (let c = 0; c < 9; c++) {
          const r = 0.55 + 0.02 * Math.sin(c * 1.7), dz = -0.15 + c * 0.035;
          const pts = [];
          for (let t = 0; t <= 48; t++) { const a = t / 48 * 2 * Math.PI; pts.push(V(x + r * Math.sin(a) * 0.9, 2.5 - r + r * Math.cos(a) - 0.02, dz)); }
          grp.add(P.tube(pts, 0.03, mat, { bend: 0.002 }));
        }
        note(i === 0 ? 'manila, loose coil' : 'nylon, loose coil', V(x - 0.4, 1.15, 0.2), 'lo');
      });
      note('wooden pegs well off the floor, dry room, 10 to 20 °C, 40 to 60% humidity', V(-2.6, 3.35, 0), 'hi');
    }
  };

  const TITLE = { lay: 'Fibre rope construction', storage: 'Fibre rope storage' };
  const lT = ctx.label('', V(0, 3.9, 0));
  let mode = 'lay';
  const pose = () => { build(mode); lT.setText(TITLE[mode]); lT.position.set(0, mode === 'lay' ? 3.0 : 3.9, 0); };
  pose();
  return {
    camera: { pos: [0.6, 2.4, 7.2], target: [0.2, 1.7, 0], fov: 45 },
    modes: [{ id: 'lay', label: 'Lay' }, { id: 'storage', label: 'Storage' }],
    setMode(id) { mode = id; pose(); },
    update() {},
    settle() { pose(); },
    info: {},
  };
}
