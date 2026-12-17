// A workplace label on a spray bottle of coil cleaner decanted from a 20 L supplier pail. The label artwork is the
// 2D figure's label, cropped and wrapped round the bottle, so the wording is identical, including its note that the
// hazard and precaution wording is a teaching example. In the decanting view the cleaner runs from the pail's tap
// through a funnel into the bottle: the moment the product leaves the supplier container it needs a workplace label.

export default async function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const css = hex => new THREE.Color(hex).getStyle();

  // ---------------------------------------------------------------- artwork from the 2D figure
  const loadSvg = async (path, strip) => {
    let s = '';
    try { s = await (await fetch(new URL(path, import.meta.url))).text(); } catch (e) { s = ''; }
    if (!s) return null;
    if (strip) s = strip(s);
    return new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = URL.createObjectURL(new Blob([s], { type: 'image/svg+xml' })); });
  };
  const fig = await loadSvg('../../level1/figs/a1-whmis-workplace-label.svg');
  const full = document.createElement('canvas'); full.width = 2400; full.height = 1120;
  const fg = full.getContext('2d'); fg.fillStyle = css(0xffffff); fg.fillRect(0, 0, 2400, 1120);
  if (fig) fg.drawImage(fig, 0, 0, 2400, 1120);
  const LX = 470, LY = 60, LW = 680, LH = 440;
  const lab = document.createElement('canvas'); lab.width = LW * 2; lab.height = LH * 2;
  lab.getContext('2d').drawImage(full, LX * 2, LY * 2, LW * 2, LH * 2, 0, 0, LW * 2, LH * 2);
  const tex = new THREE.CanvasTexture(lab); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const corr = await loadSvg('../../level1/figs/whmis/corrosion.svg');

  // ---------------------------------------------------------------- a bench
  const floor = P.box(3, 0.04, 2, new THREE.MeshStandardMaterial({ color: 0x8e9196, roughness: 0.9 }), 0.005); floor.position.y = -0.02; scene.add(floor);
  const back = P.box(3, 1.6, 0.05, new THREE.MeshStandardMaterial({ color: 0xd9d4cc, roughness: 0.95 }), 0.005); back.position.set(0, 0.8, -0.55); scene.add(back);
  const top = P.box(1.6, 0.04, 0.7, new THREE.MeshStandardMaterial({ color: 0x9a7a56, roughness: 0.8 }), 0.004); top.position.set(0, 0.82, -0.15); scene.add(top);
  [[-0.75, -0.45], [0.75, -0.45], [-0.75, 0.15], [0.75, 0.15]].forEach(([x, z]) => { const l = P.box(0.05, 0.8, 0.05, m.charcoal, 0.004); l.position.set(x, 0.4, z); scene.add(l); });
  const BY = 0.84;

  // ---------------------------------------------------------------- the 20 L supplier pail with a tap near the bottom
  const pailM = new THREE.MeshPhysicalMaterial({ color: 0xf2f1ec, roughness: 0.5, clearcoat: 0.3 });
  const pail = new THREE.Group(); pail.position.set(-0.32, BY + 0.34, -0.2); scene.add(pail);
  const block = P.box(0.32, 0.34, 0.32, m.charcoal, 0.006); block.position.set(-0.32, BY + 0.17, -0.2); scene.add(block);
  pail.add(P.lathe([[0, 0], [0.13, 0], [0.145, 0.36], [0.152, 0.36], [0.152, 0.38], [0, 0.38]], pailM, 64));
  [0.08, 0.2, 0.3].forEach(y => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.133 + y * 0.042, 0.004, 8, 64), pailM); r.rotation.x = Math.PI / 2; r.position.y = y; pail.add(r); });
  const lid = P.lathe([[0, 0], [0.156, 0], [0.156, 0.025], [0.14, 0.03], [0, 0.03]], new THREE.MeshPhysicalMaterial({ color: 0x2c5ea8, roughness: 0.5 }), 64); lid.position.y = 0.37; pail.add(lid);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.004, 8, 48, Math.PI), m.steel); handle.position.y = 0.4; handle.rotation.y = Math.PI / 2; pail.add(handle);
  const tap = P.box(0.03, 0.03, 0.05, new THREE.MeshPhysicalMaterial({ color: 0x2c5ea8, roughness: 0.5 }), 0.004); tap.position.set(0, 0.05, 0.145); pail.add(tap);
  const spout = P.cyl(0.006, 0.03, m.charcoal, 12); spout.position.set(0, 0.03, 0.165); pail.add(spout);
  // the supplier label on the pail: shown as a panel with its pictogram, the wording belongs to the real supplier
  const supp = new THREE.Mesh(new THREE.CylinderGeometry(0.146, 0.146, 0.16, 64, 1, true, -0.9, 1.8), new THREE.MeshStandardMaterial({ roughness: 0.6, map: (() => {
    const c = document.createElement('canvas'); c.width = 1200; c.height = 700; const g = c.getContext('2d');
    g.fillStyle = css(0xffffff); g.fillRect(0, 0, 1200, 700); g.strokeStyle = css(0x1a1512); g.lineWidth = 10; g.strokeRect(20, 20, 1160, 660);
    if (corr) g.drawImage(corr, 60, 150, 400, 400);
    g.fillStyle = css(0x1a1512); g.font = 'bold 80px Arial'; g.fillText('SUPPLIER LABEL', 500, 300); g.font = '56px Arial'; g.fillText('bilingual, all 7 elements', 500, 390);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })() }));
  supp.position.y = 0.2; pail.add(supp);

  // ---------------------------------------------------------------- the spray bottle and its workplace label
  // a flat sided spray bottle, so the label lies flat on the front panel
  const bottle = new THREE.Group(); bottle.position.set(-0.32, BY, 0.035); scene.add(bottle);
  const btlM = new THREE.MeshPhysicalMaterial({ color: 0xe6eef6, roughness: 0.15, transmission: 0.35, thickness: 0.01, transparent: true, opacity: 0.92 });
  const BW = 0.11, BD = 0.06, BH = 0.19;
  const body = P.box(BW, BH, BD, btlM, 0.016); body.position.y = BH / 2; bottle.add(body);
  const shoulder = P.lathe([[0.05, 0], [0.045, 0.02], [0.02, 0.035], [0.016, 0.05], [0, 0.05]], btlM, 48); shoulder.scale.set(1, 1, 0.6); shoulder.position.y = BH - 0.004; bottle.add(shoulder);
  const liquid = P.box(BW - 0.012, 0.08, BD - 0.012, new THREE.MeshPhysicalMaterial({ color: 0x5fb3d8, roughness: 0.1, transparent: true, opacity: 0.6 }), 0.01); liquid.position.y = 0.046; bottle.add(liquid);
  const head = new THREE.Group(); head.position.y = BH + 0.045; bottle.add(head);
  const collar = P.cyl(0.02, 0.022, m.charcoal, 24); collar.position.y = 0.011; head.add(collar);
  const hb = P.box(0.035, 0.04, 0.075, new THREE.MeshPhysicalMaterial({ color: 0xf0f0ee, roughness: 0.4 }), 0.006); hb.position.set(0, 0.04, 0.015); head.add(hb);
  const trig = P.box(0.012, 0.045, 0.012, new THREE.MeshPhysicalMaterial({ color: 0xf0f0ee, roughness: 0.4 }), 0.003); trig.position.set(0, 0.012, 0.04); trig.rotation.x = 0.25; head.add(trig);
  const nz = P.box(0.016, 0.016, 0.01, m.charcoal, 0.002); nz.position.set(0, 0.045, 0.056); head.add(nz);
  const LBW = BW - 0.012, LBH = LBW * LH / LW, LY0 = 0.1;
  const wl = new THREE.Mesh(new THREE.PlaneGeometry(LBW, LBH), new THREE.MeshBasicMaterial({ map: tex }));
  wl.position.set(0, LY0, BD / 2 + 0.0012); bottle.add(wl);
  const onLabel = (x, y) => V(-LBW / 2 + (x - LX) / LW * LBW, LY0 + (0.5 - (y - LY) / LH) * LBH, BD / 2 + 0.003).add(bottle.position);

  // ---------------------------------------------------------------- funnel and the stream, for the decanting view
  const funnel = new THREE.Group(); funnel.position.set(-0.32, BY + BH + 0.03, 0.035); scene.add(funnel);
  funnel.add(P.lathe([[0.006, 0], [0.008, 0], [0.008, 0.03], [0.05, 0.08], [0.052, 0.08], [0.01, 0.031], [0.006, 0.031]], new THREE.MeshPhysicalMaterial({ color: 0xffbc00, roughness: 0.5, side: THREE.DoubleSide }), 40));
  const spoutTip = V(-0.32, BY + 0.34 + 0.015, -0.035);
  const funnelTop = V(-0.32, BY + BH + 0.1, 0.035);
  const drops = [];
  for (let i = 0; i < 40; i++) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.004, 8, 6), new THREE.MeshPhysicalMaterial({ color: 0x5fb3d8, roughness: 0.05, transparent: true, opacity: 0.85 }));
    d.userData.u = i / 40; scene.add(d); drops.push(d);
  }
  // the bottle is lifted under the spout while decanting
  const pathAt = u => {   // out of the spout, falling in a short arc into the funnel
    const p = spoutTip.clone().lerp(funnelTop, u);
    p.y = spoutTip.y - (spoutTip.y - funnelTop.y) * u * u; return p;
  };

  // ---------------------------------------------------------------- labels
  const Lb = (t, p, cls) => ctx.label(t, p, cls ? { cls } : {});
  const EL = [['Product identifier', 1075, 100, 100], ['Safe handling information', 567, 300, 230], ['Reference to the SDS', 500, 382, 382]];
  const LAB = EL.map(([t, x, y, ly]) => Lb(t, onLabel(LX + LW, ly).add(V(0.02, 0, 0)), 'lo'));
  const NUM = EL.map(([t, x, y], i) => {
    const d = P.decal(0.008, 0.008, (c, W, H) => {
      c.fillStyle = css(0xd2181f); c.beginPath(); c.arc(W / 2, H / 2, W / 2, 0, Math.PI * 2); c.fill();
      c.fillStyle = css(0xffffff); c.font = 'bold ' + (H * 0.62 | 0) + 'px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(i + 1), W / 2, H * 0.54);
    }, 8000);
    d.position.copy(onLabel(x, y).sub(bottle.position)); bottle.add(d); return d;
  });
  const DEC = [
    Lb('Supplier label stays on the pail', V(-0.15, BY + 0.62, -0.1)),
    Lb('Decanted into another container: it needs a workplace label', V(-0.24, BY + 0.2, 0.06), 'hi'),
  ];
  const note = Lb('Teaching example: copy the real wording from the supplier label and the SDS', V(-0.1, BY - 0.04, 0.12));
  const state = Lb('', V(-0.37, BY + 0.165, 0.07), 'hi');

  // ---------------------------------------------------------------- modes
  const VIEWS = { label: [V(-0.22, BY + 0.16, 0.5), V(-0.25, BY + 0.11, 0.035)], decant: [V(0.45, BY + 0.6, 1.6), V(-0.2, BY + 0.3, -0.08)] };
  let mode = 'label', want = VIEWS.label, moveT = 0, tt = 0;
  const show = () => {
    const dec = mode === 'decant';
    LAB.forEach(l => { l.visible = !dec; }); NUM.forEach(d => { d.visible = !dec; }); state.visible = !dec;
    DEC.forEach(l => { l.visible = dec; });
    funnel.visible = dec; head.visible = !dec; drops.forEach(d => { d.visible = dec; });
    note.position.copy(dec ? V(-0.4, BY - 0.06, 0.2) : V(-0.36, BY + 0.02, 0.07));
    state.setText('Three things on a workplace label');
  };
  show();
  return {
    camera: { pos: VIEWS.label[0].toArray(), target: VIEWS.label[1].toArray(), fov: 34 },
    minDistance: 0.15,
    modes: [{ id: 'label', label: 'The workplace label' }, { id: 'decant', label: 'Decanting from the pail' }],
    setMode(id) { mode = id; want = VIEWS[id]; moveT = 1.2; show(); },
    settle() { camera.position.copy(want[0]); controls.target.copy(want[1]); },
    update(dt) {
      tt += dt;
      drops.forEach(d => { d.userData.u = (d.userData.u + dt * 0.9) % 1; d.position.copy(pathAt(d.userData.u)); });
      if (moveT > 0) { const k = 1 - Math.pow(0.002, dt); camera.position.lerp(want[0], k); controls.target.lerp(want[1], k); moveT -= dt * 0.8; }
    },
    info: {},
  };
}
