// An air handler mixing box. Outdoor air at -5°C and return air at 22°C meet behind their dampers and leave as mixed air.
// 25 % mode: 500 L/s outdoor in 2000 L/s, mixed air about 15.3°C. 10 % mode: dampers toward minimum, mixed air about 19.3°C.
// All flows and temperatures are illustrative. 1 unit = 1 m.

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();

  const box = P.box(1.2, 1.0, 0.9, new THREE.MeshPhysicalMaterial({ color: 0xd9d4ce, roughness: 0.6, transparent: true, opacity: 0.35 }), 0.02);
  box.position.set(0, 0.5, 0); scene.add(box);
  const duct = (x, y, w, h, col) => { const d = P.box(w, h, 0.6, new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.5, transparent: true, opacity: 0.3 }), 0.01); d.position.set(x, y, 0); scene.add(d); };
  duct(-0.95, 0.8, 0.7, 0.35, 0x9fb4e6); duct(-0.95, 0.25, 0.7, 0.35, 0xe6a5a5); duct(0.95, 0.5, 0.7, 0.5, 0xb5d6b5);
  const blades = [];
  for (const [y, list] of [[0.8, 'oa'], [0.25, 'ra']]) for (let i = 0; i < 3; i++) {
    const b = P.box(0.02, 0.1, 0.55, m.alu, 0.003); b.position.set(-0.6, y - 0.1 + i * 0.1, 0); b.userData.k = list; scene.add(b); blades.push(b);
  }
  ctx.label('Outdoor air, −5°C', V(-1.2, 1.1, 0.3));
  ctx.label('Return air, 22°C', V(-1.2, -0.05, 0.3));
  const mixLab = ctx.label('', V(1.0, 0.95, 0.3), { cls: 'lo' });
  const pctLab = ctx.label('', V(0, -0.2, 0.4), { cls: 'hi' });

  const mk = c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.4 });
  const blue = mk(0x16338c), red = mk(0xd2181f), mix = mk(0x2e8a4a);
  const parts = [];
  for (let i = 0; i < 40; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), red); scene.add(p); parts.push({ p, s: i / 40, oa: false }); }

  let mode = '25', t = 0;
  const draw = () => {
    const oa = mode === '25' ? 0.25 : 0.10;
    const mat = oa * -5 + (1 - oa) * 22;
    blades.forEach(b => { b.rotation.y = b.userData.k === 'oa' ? (mode === '25' ? 0.6 : 1.25) : (mode === '25' ? 0.9 : 0.4); });
    parts.forEach((o, i) => { o.oa = (i % 100) / 100 < oa; });
    mixLab.setText(`Mixed air about ${mat.toFixed(1)}°C`);
    pctLab.setText(mode === '25' ? '25 % outdoor air: 500 of 2000 L/s' : '10 % outdoor air: dampers toward minimum');
  };
  draw();

  return {
    camera: { pos: [0.2, 1.4, 3.4], target: [0, 0.5, 0], fov: 42 },
    noFloor: true,
    modes: [{ id: '25', label: '25 % outdoor air' }, { id: '10', label: '10 % outdoor air' }],
    setMode(id) { mode = id; draw(); },
    update(dt) {
      t += dt;
      parts.forEach((o, i) => {
        const s = (o.s + t * 0.15) % 1;
        const y0 = o.oa ? 0.8 : 0.25;
        const z = ((i * 37) % 10) / 10 * 0.4 - 0.2;
        if (s < 0.45) { o.p.position.set(-1.3 + s / 0.45 * 0.9, y0, z); o.p.material = o.oa ? blue : red; }
        else { const u = (s - 0.45) / 0.55; o.p.position.set(-0.4 + u * 1.7, y0 + (0.5 - y0) * Math.min(1, u * 2), z); o.p.material = u > 0.35 ? mix : (o.oa ? blue : red); }
      });
    },
    settle() {},
    info: {},
  };
}
