// The supplier label from the 2D figure, wrapped round an R-410A cylinder at full size. The label artwork is the
// 2D figure itself, cropped to the label, so the wording cannot drift from it. The seven required elements are
// numbered on the curved label in the same order as the 2D figure. The supplier name and address are the same
// teaching example as in the 2D figure.

export default async function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const css = hex => new THREE.Color(hex).getStyle();

  // ---------------------------------------------------------------- the label artwork: the 2D figure, cropped to the label
  // the numbered leader lines and their dots are drawn in 3D instead, so they are taken out of the artwork first
  let svg = '';
  try { svg = await (await fetch(new URL('../../level1/figs/a1-whmis-supplier-label.svg', import.meta.url))).text(); } catch (e) { svg = ''; }
  svg = svg.replace(/<path[^>]*stroke="#C25A2C"[^>]*\/>/g, '').replace(/<circle[^>]*r="6" fill="#C25A2C"\/>/g, '');
  const im = !svg ? null : await new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); });
  const full = document.createElement('canvas'); full.width = 2400; full.height = 1640;
  const fg = full.getContext('2d'); fg.fillStyle = css(0xffffff); fg.fillRect(0, 0, 2400, 1640);
  if (im) fg.drawImage(im, 0, 0, 2400, 1640);
  const LX = 40, LY = 40, LW = 700, LH = 740;   // the label's box in the figure's own units
  const lab = document.createElement('canvas'); lab.width = 1400; lab.height = 1480;
  lab.getContext('2d').drawImage(full, LX * 2, LY * 2, LW * 2, LH * 2, 0, 0, 1400, 1480);
  const tex = new THREE.CanvasTexture(lab); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;

  // ---------------------------------------------------------------- floor and a bench edge behind
  const floor = P.box(3, 0.04, 2, new THREE.MeshStandardMaterial({ color: 0x8e9196, roughness: 0.9 }), 0.005); floor.position.y = -0.02; scene.add(floor);
  const back = P.box(3, 1.4, 0.05, new THREE.MeshStandardMaterial({ color: 0xd9d4cc, roughness: 0.95 }), 0.005); back.position.set(0, 0.7, -0.5); scene.add(back);

  // ---------------------------------------------------------------- the cylinder
  const R = 0.15, H = 0.46;
  const paint = new THREE.MeshPhysicalMaterial({ color: 0xd98aa6, metalness: 0.3, roughness: 0.4, clearcoat: 0.6 });
  const g = new THREE.Group(); scene.add(g);
  g.add(P.lathe([[0, 0], [R * 0.92, 0], [R, 0.03], [R, H - 0.06], [R * 0.8, H], [0.03, H + 0.01], [0, H + 0.01]], paint, 72));
  const foot = P.lathe([[R * 0.75, 0], [R * 0.95, 0], [R * 0.95, 0.04], [R * 0.75, 0.04]], paint, 64); foot.position.y = -0.035; g.add(foot);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.012, 12, 48), paint); guard.rotation.x = Math.PI / 2; guard.position.y = H + 0.11; g.add(guard);
  [0.5, 2.6, 4.7].forEach(a => { const s = P.cyl(0.009, 0.11, paint, 8); s.position.set(Math.cos(a) * 0.07, H + 0.055, Math.sin(a) * 0.07); g.add(s); });
  const valve = P.cyl(0.018, 0.06, m.brass, 20); valve.position.y = H + 0.04; g.add(valve);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.006, 8, 32), m.charcoal); wheel.rotation.x = Math.PI / 2; wheel.position.y = H + 0.075; g.add(wheel);

  // the label: a curved patch on the body, artwork mapped across the arc
  const LBH = 0.27, LBW = LBH * LW / LH, ARC = LBW / R, Y0 = H * 0.5;
  const label = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.0015, R + 0.0015, LBH, 96, 1, true, -ARC / 2, ARC), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 }));
  label.position.y = Y0; g.add(label);
  const onLabel = (x, y) => {   // a point given in the 2D figure's units, on the curved label
    const a = -ARC / 2 + (x - LX) / LW * ARC, v = (y - LY) / LH;
    return V(Math.sin(a) * (R + 0.003), Y0 + (0.5 - v) * LBH, Math.cos(a) * (R + 0.003));
  };

  // ---------------------------------------------------------------- the seven elements, numbered as in the 2D figure
  const EL = [   // name, where its number sits on the label, where its name sits beside the label
    ['Product identifier', 430, 118, 118], ['Pictogram', 236, 330, 235], ['Signal word', 545, 250, 300],
    ['Hazard statements', 590, 425, 425], ['Precautionary statements', 590, 545, 535], ['Supplemental information', 630, 600, 610],
    ['Initial supplier identifier', 390, 690, 700],
  ];
  const Lb = (t, p, cls) => ctx.label(t, p, cls ? { cls } : {});
  const LAB = EL.map(([t, x, y, ly], i) => Lb(`${i + 1}  ${t}`, onLabel(LX + LW, ly).add(V(0.045, 0, 0)), 'lo'));
  const NUM = EL.map(([t, x, y], i) => {   // a red numbered disc printed over the element, as in the 2D figure
    const d = new THREE.Mesh(new THREE.CircleGeometry(0.0085, 32), new THREE.MeshBasicMaterial({ map: P.decal(0.02, 0.02, (c, W, H) => {
      c.fillStyle = css(0xd2181f); c.beginPath(); c.arc(W / 2, H / 2, W / 2, 0, Math.PI * 2); c.fill();
      c.fillStyle = css(0xffffff); c.font = 'bold ' + (H * 0.62 | 0) + 'px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(i + 1), W / 2, H * 0.54);
    }, 6000).material.map, transparent: true }));
    const pt = onLabel(x, y); d.position.copy(pt).multiplyScalar(1); d.position.y = pt.y;
    const a = Math.atan2(pt.x, pt.z); d.position.x = Math.sin(a) * (R + 0.004); d.position.z = Math.cos(a) * (R + 0.004); d.rotation.y = a; g.add(d);
    return d;
  });
  const note = Lb('Supplier name and address: teaching example, fictional', V(0.12, 0.04, 0.2));
  const state = Lb('', V(0.05, 0.47, 0.1), 'hi');

  // ---------------------------------------------------------------- modes
  const VIEWS = { elements: [V(0.12, 0.3, 1.0), V(0.15, 0.25, 0)], whole: [V(0.5, 0.75, 1.35), V(0, 0.28, 0)] };
  let mode = 'elements', want = VIEWS.elements, moveT = 0;
  const show = () => {
    LAB.forEach(l => { l.visible = mode === 'elements'; }); NUM.forEach(o => { o.visible = mode === 'elements'; });
    state.setText(mode === 'elements' ? 'Seven elements on every supplier label, in English and French' : 'The label sits on the cylinder before it reaches your shop');
  };
  show();
  return {
    camera: { pos: VIEWS.elements[0].toArray(), target: VIEWS.elements[1].toArray(), fov: 34 },
    minDistance: 0.3,
    modes: [{ id: 'elements', label: 'The seven elements' }, { id: 'whole', label: 'Whole cylinder' }],
    setMode(id) { mode = id; want = VIEWS[id]; moveT = 1.2; show(); },
    settle() { camera.position.copy(want[0]); controls.target.copy(want[1]); },
    update(dt) { if (moveT > 0) { const k = 1 - Math.pow(0.002, dt); camera.position.lerp(want[0], k); controls.target.lerp(want[1], k); moveT -= dt * 0.8; } },
    info: {},
  };
}
