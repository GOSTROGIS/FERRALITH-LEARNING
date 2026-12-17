// Direct fired, indirect fired and direct vent, Level 2 J9. Three gas heaters cut open side by side, about full scale.
// Left, a direct fired make-up air heater: the burner sits across the duct, and the products of combustion leave with
// the heated air into a well ventilated space. Middle, an indirect fired furnace: the blower pushes room air over a
// heat exchanger, the burner fires inside it, and the products stay separate and leave by the vent. Right, a direct
// vent appliance on an outside wall: combustion air comes from outdoors through one pipe and the products go back
// outdoors through another, so it uses no room air and is not affected by house pressure. Blue dots are air for
// heating or for combustion, red dots are heated air, grey dots are products of combustion.
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.6 }, o));
  const ghost = new THREE.MeshPhysicalMaterial({ color: 0xd9dcdf, roughness: 0.4, metalness: 0.2, transparent: true, opacity: 0.22, depthWrite: false });
  const steel = new THREE.MeshPhysicalMaterial({ color: 0x8a9096, metalness: 0.6, roughness: 0.4 });
  const glow = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false });
  const box = (w, h, d, mat, x, y, z) => { const b = P.box(w, h, d, mat, 0.01); b.position.set(x, y, z); scene.add(b); return b; };
  const streams = [];
  const air = o => { const s = P.airStream(Object.assign({ size: 0.018, n: 60, speed: 0.5 }, o)); scene.add(s); streams.push(s); return s; };
  const BLUE = 0x16338c, RED = 0xd2181f, GREY = 0x4a4e54;
  box(9, 0.06, 3, std(0xeef0f2), 0, -0.03, 0);

  // ---------------------------------------------------------------- direct fired make-up air heater
  const DX = -3.1;
  box(1.8, 0.7, 0.7, ghost, DX, 1.4, 0);
  const bar = P.cyl(0.03, 0.6, steel, 16); bar.rotation.x = Math.PI / 2; bar.position.set(DX + 0.1, 1.25, 0); scene.add(bar);
  for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.22, 16, 1, true), glow(0x3f6bff, 0.7)); f.position.set(DX + 0.1, 1.38, -0.25 + i * 0.1); scene.add(f); }
  [-0.25, 0.25].forEach(z => box(0.04, 0.5, 0.02, steel, DX + 0.1, 1.35, z * 1.3));
  air({ from: V(DX - 1.3, 1.4, 0), to: V(DX + 0.05, 1.4, 0), spread: [0.5, 0.45], color: BLUE });
  air({ from: V(DX + 0.15, 1.4, 0), to: V(DX + 1.4, 1.4, 0), spread: [0.5, 0.45], color: RED });
  air({ from: V(DX + 0.15, 1.45, 0), to: V(DX + 1.4, 1.45, 0), spread: [0.4, 0.4], color: GREY, n: 40 });
  box(0.3, 1.05, 0.3, std(0x4a4e54), DX, 0.52, 0);

  // ---------------------------------------------------------------- indirect fired furnace
  const FX = 0;
  box(0.75, 1.6, 0.7, ghost, FX, 0.8, 0);
  const bl = P.blower({ r: 0.16, w: 0.3 }); bl.rotation.y = Math.PI / 2; bl.position.set(FX, 0.3, 0); scene.add(bl);
  const hxg = new THREE.Group(); hxg.position.set(FX, 1.0, 0); scene.add(hxg);
  for (let i = 0; i < 3; i++) { const c = P.box(0.12, 0.55, 0.5, steel, 0.04); c.position.x = -0.2 + i * 0.2; hxg.add(c); }
  for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.2, 16, 1, true), glow(0x3f6bff, 0.75)); f.position.set(FX - 0.2 + i * 0.2, 0.78, 0); scene.add(f); }
  const vent = P.cyl(0.07, 1.2, steel, 20); vent.position.set(FX - 0.15, 2.2, -0.15); scene.add(vent);
  const plen = box(0.75, 0.4, 0.7, ghost, FX, 1.8, 0);
  air({ from: V(FX + 0.9, 0.3, 0), to: V(FX + 0.15, 0.3, 0), spread: [0.3, 0.4], color: BLUE });
  air({ from: V(FX + 0.25, 0.55, 0), to: V(FX + 0.25, 2.3, 0.05), spread: [0.15, 0.4], color: RED });
  air({ from: V(FX - 0.2, 0.8, 0), to: V(FX - 0.15, 2.9, -0.15), spread: [0.08, 0.08], color: GREY, n: 50 });

  // ---------------------------------------------------------------- direct vent on an outside wall
  const VX = 3.0;
  box(0.18, 2.6, 2.2, std(0xc9b8a0, { roughness: 0.9 }), VX + 0.75, 1.3, 0);
  box(0.75, 1.3, 0.6, ghost, VX, 0.75, 0);
  const seal = P.box(0.6, 0.6, 0.4, new THREE.MeshPhysicalMaterial({ color: 0x8a9096, metalness: 0.5, roughness: 0.4, transparent: true, opacity: 0.55 }), 0.02); seal.position.set(VX, 0.85, 0); scene.add(seal);
  const fl = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 16, 1, true), glow(0x3f6bff, 0.8)); fl.position.set(VX, 0.75, 0); scene.add(fl);
  const pipeM = std(0xfbfaf6, { roughness: 0.4 });
  const pIn = P.tube([V(VX, 1.15, 0.12), V(VX, 1.6, 0.12), V(VX + 1.3, 1.6, 0.12)], 0.05, pipeM, { bend: 0.12 }); scene.add(pIn);
  const pOut = P.tube([V(VX, 1.15, -0.12), V(VX, 1.85, -0.12), V(VX + 1.3, 1.85, -0.12)], 0.05, pipeM, { bend: 0.12 }); scene.add(pOut);
  air({ from: V(VX + 1.6, 1.6, 0.12), to: V(VX + 0.05, 1.3, 0.12), spread: [0.06, 0.06], color: BLUE, n: 40 });
  air({ from: V(VX - 0.02, 1.2, -0.12), to: V(VX + 1.7, 1.9, -0.12), spread: [0.06, 0.06], color: GREY, n: 40 });
  air({ from: V(VX - 1.0, 0.35, 0.2), to: V(VX - 0.3, 0.4, 0.2), spread: [0.2, 0.2], color: BLUE, n: 40 });
  air({ from: V(VX - 0.3, 1.25, 0.2), to: V(VX - 1.1, 1.5, 0.2), spread: [0.2, 0.2], color: RED, n: 40 });

  const Lb = (t, p, cls) => ctx.label(t, p, cls ? { cls } : {});
  Lb('Direct fired', V(DX, 2.35, 0), 'hi'); Lb('Indirect fired', V(FX, 3.15, 0), 'lo'); Lb('Direct vent', V(VX + 0.3, 2.5, 0), 'lo');
  Lb('burner in the airstream', V(DX + 0.1, 0.95, 0.4));
  Lb('air and products together into a ventilated space', V(DX + 0.9, 1.9, 0.2), 'hi');
  Lb('heat exchanger keeps products separate', V(FX + 0.6, 1.15, 0.4));
  Lb('products to the vent', V(FX - 0.6, 2.6, -0.1));
  Lb('blower', V(FX + 0.6, 0.15, 0.3));
  Lb('combustion air from outdoors', V(VX + 1.4, 1.35, 0.4));
  Lb('products to outdoors', V(VX + 1.5, 2.15, -0.2));
  Lb('sealed combustion: no room air used', V(VX - 0.6, 0.15, 0.5));
  return {
    camera: { pos: [0.4, 2.5, 8.2], target: [0.4, 1.3, 0], fov: 46 },
    floorY: -0.06,
    minDistance: 0.8,
    update(dt) { streams.forEach(s => s.userData.update(dt)); bl.userData.spin && bl.userData.spin(dt, 900); },
    info: {},
  };
}
