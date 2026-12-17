// Liquid suction heat exchanger, Level 3 C8, worked example 4 (R-134a, condensing 40 C, evaporating -10 C). A
// tube-in-tube exchanger cut open along its length. Warm liquid (red) flows through the inner tube from 40 C to 35 C.
// Cold suction gas (blue) flows the other way in the outer annulus from -5 C to 3.7 C. 7.4 kJ/kg passes from the liquid
// to the vapour, and the refrigerating effect rises from 140.5 to 147.9 kJ/kg. Example values. Properties from CoolProp.
export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55 }, o));
  const add = (o, x, y, z, parent = scene) => { o.position.set(x, y, z); parent.add(o); return o; };
  const Lb = (t, p, cls) => { const l = ctx.label(t, p, cls ? { cls } : {}); const st = l.setText; l.setText = s => { st(s); l.visible = !!s; }; return l; };
  const flat = m => { m.material = new THREE.MeshBasicMaterial({ map: m.material.map, toneMapped: false, transparent: true }); return m; };
  const fitText = (g, W, t, f, H, bold, y, x, anc) => { let fs = Math.round(H * f); g.font = (bold ? 'bold ' : '') + fs + 'px Arial'; while (g.measureText(t).width > W * 0.9 && fs > 8) { fs--; g.font = (bold ? 'bold ' : '') + fs + 'px Arial'; } g.textAlign = anc || 'left'; g.fillText(t, x, y); };
  const L = 2.0;
  const half = new THREE.CylinderGeometry(0.16, 0.16, L, 48, 1, true, 0, Math.PI);
  const outer = new THREE.Mesh(half, new THREE.MeshPhysicalMaterial({ color: 0xc27a45, metalness: 0.8, roughness: 0.3, side: THREE.DoubleSide }));
  outer.rotation.order = 'XZY'; outer.rotation.z = Math.PI / 2; outer.rotation.x = -Math.PI / 2; add(outer, 0, 0.6, 0);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, L + 0.3, 32, 1, true, 0, Math.PI), new THREE.MeshPhysicalMaterial({ color: 0xd99a6c, metalness: 0.8, roughness: 0.25, side: THREE.DoubleSide }));
  inner.rotation.order = 'XZY'; inner.rotation.z = Math.PI / 2; inner.rotation.x = -Math.PI / 2; add(inner, 0, 0.6, 0);
  const liq = P.airStream({ from: V(-1.15, 0.6, 0), to: V(1.15, 0.6, 0), spread: [0.035, 0.035], n: 120, color: 0xd2181f, size: 0.012, speed: 0.5 });
  const gas = P.airStream({ from: V(0.95, 0.6, 0), to: V(-0.95, 0.6, 0), spread: [0.2, 0.2], n: 220, color: 0x16338c, size: 0.011, speed: 0.6 });
  scene.add(liq); scene.add(gas);
  scene.add(P.tube([V(0.85, 0.76, 0), V(0.85, 1.0, 0), V(1.2, 1.0, 0)], 0.035, std(0xc27a45, { metalness: 0.8 })));
  scene.add(P.tube([V(-0.85, 0.76, 0), V(-0.85, 1.0, 0), V(-1.2, 1.0, 0)], 0.035, std(0xc27a45, { metalness: 0.8 })));
  add(P.box(2.8, 0.04, 1.0, std(0x9a9ea3, { roughness: 0.95 }), 0.005), 0, 0.36, 0);
  Lb('liquid in 40 C', V(-1.25, 0.55, 0.05), 'hi'); Lb('liquid out 35 C', V(1.25, 0.55, 0.05), 'hi');
  Lb('suction in -5 C', V(1.2, 1.1, 0), 'lo'); Lb('suction out 3.7 C', V(-1.2, 1.1, 0), 'lo');
  Lb('7.4 kJ/kg from liquid to vapour', V(0, 0.95, 0.1));
  Lb('refrigerating effect 140.5 to 147.9 kJ/kg, about 5% more. Example values', V(0, 0.4, 0.4), 'hi');
  const tick = dt => { liq.userData.update(dt); gas.userData.update(dt); };
  const SC = {
    camera: { pos: [0.2, 1.3, 2.6], target: [0, 0.65, 0], fov: 42 },
    floorY: 0, minDistance: 0.3, modes: [],
    setMode() {}, settle() { for (let i = 0; i < 60; i++) tick(0.05); }, update: tick, info: {},
  };
  return SC;
}
