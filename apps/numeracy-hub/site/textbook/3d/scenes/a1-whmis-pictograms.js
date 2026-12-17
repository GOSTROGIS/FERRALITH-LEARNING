// The nine WHMIS 2015 pictograms as enamel placards on a shop wall, each drawn from the same pictogram files the 2D
// chart uses, with the hazard classes that use it on a plate below. Eight are diamonds. Biohazardous infectious
// materials is the round one. A slow pointer steps through the nine. The second view walks over to four cylinders
// chained to the same wall and shows the pictograms each one carries: a refrigerant and nitrogen carry the gas
// cylinder alone, oxygen adds the flame over circle for an oxidizing gas, and acetylene adds the flame for a
// flammable gas.

export default async function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const m = P.mats();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const css = hex => new THREE.Color(hex).getStyle();

  // ---------------------------------------------------------------- pictogram images, the same files as the 2D chart
  const NAMES = ['flame', 'flame-over-circle', 'gas-cylinder', 'corrosion', 'exploding-bomb', 'skull-crossbones', 'health-hazard', 'exclamation-mark', 'biohazard'];
  const load = n => new Promise(res => {
    const im = new Image();
    im.onload = () => res(im); im.onerror = () => res(null);
    im.src = new URL(`../../level1/figs/whmis/${n}.svg`, import.meta.url).href;
  });
  const IMG = Object.fromEntries(await Promise.all(NAMES.map(async n => [n, await load(n)])));
  const picTex = n => {
    const c = document.createElement('canvas'); c.width = c.height = 1024;
    const g = c.getContext('2d');
    g.fillStyle = css(0xffffff); g.fillRect(0, 0, 1024, 1024);
    if (IMG[n]) g.drawImage(IMG[n], 0, 0, 1024, 1024);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  };

  // ---------------------------------------------------------------- the wall
  const wall = P.box(6.4, 3.2, 0.1, new THREE.MeshStandardMaterial({ color: 0xd9d4cc, roughness: 0.95 }), 0.01); wall.position.set(0.9, 1.6, -0.05); scene.add(wall);
  const floor = P.box(6.4, 0.06, 3.0, new THREE.MeshStandardMaterial({ color: 0x8e9196, roughness: 0.9 }), 0.01); floor.position.set(0.9, -0.03, 1.45); scene.add(floor);
  const board = P.box(2.15, 2.6, 0.03, new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.7 }), 0.01); board.position.set(0, 1.43, 0.015); scene.add(board);
  const head = P.decal(2.0, 0.16, (g, W, H) => { g.fillStyle = css(0x2a2c30); g.fillRect(0, 0, W, H); g.fillStyle = css(0xffffff); g.font = 'bold ' + (H * 0.55 | 0) + 'px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('WHMIS 2015 HAZARD PICTOGRAMS', W / 2, H / 2); }, 1600);
  head.position.set(0, 2.62, 0.032); scene.add(head);

  // ---------------------------------------------------------------- placards: diamond or round, enamel on steel
  const S = 0.2;   // centre to point of a diamond
  const dia = new THREE.Shape([new THREE.Vector2(0, S), new THREE.Vector2(S, 0), new THREE.Vector2(0, -S), new THREE.Vector2(-S, 0)]);
  const diaGeo = new THREE.ExtrudeGeometry(dia, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2 });
  const edgeM = new THREE.MeshPhysicalMaterial({ color: 0xc9ccd0, metalness: 0.8, roughness: 0.35 });
  const placard = n => {
    const t = picTex(n);
    const face = new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 });
    let mesh;
    if (n === 'biohazard') {
      mesh = new THREE.Mesh(new THREE.CylinderGeometry(S * 0.78, S * 0.78, 0.015, 64), [edgeM, face, edgeM]);
      mesh.rotation.x = Math.PI / 2;
      t.center.set(0.5, 0.5); t.rotation = Math.PI;
    } else {
      t.repeat.set(1 / (2 * S), 1 / (2 * S)); t.offset.set(0.5, 0.5);
      mesh = new THREE.Mesh(diaGeo, [face, edgeM]);
    }
    mesh.castShadow = true;
    const g = new THREE.Group(); g.add(mesh); return g;
  };
  const CLASSES = {
    'flame': ['Flame', 'Flammable gases, aerosols, liquids and solids', 'Pyrophoric and self-heating', 'Water-reactive (flammable gas)', 'Self-reactive, organic peroxides'],
    'flame-over-circle': ['Flame over circle', 'Oxidizing gases', 'Oxidizing liquids', 'Oxidizing solids'],
    'gas-cylinder': ['Gas cylinder', 'Gases under pressure: compressed, liquefied,', 'refrigerated liquefied, dissolved', 'Chemicals under pressure'],
    'corrosion': ['Corrosion', 'Corrosive to metals', 'Skin corrosion', 'Serious eye damage'],
    'exploding-bomb': ['Exploding bomb', 'Self-reactive substances and mixtures (Types A, B)', 'Organic peroxides (Types A, B)'],
    'skull-crossbones': ['Skull and crossbones', 'Acute toxicity, oral, dermal or inhalation', '(Categories 1 to 3)'],
    'health-hazard': ['Health hazard', 'Respiratory sensitizer', 'Mutagen, carcinogen, reproductive toxicity', 'Target organ toxicity, aspiration hazard'],
    'exclamation-mark': ['Exclamation mark', 'Acute toxicity (Category 4)', 'Skin and eye irritation, skin sensitizer', 'Target organ toxicity (Category 3)'],
    'biohazard': ['Biohazardous infectious materials', 'Organisms and toxins that cause', 'disease in people or animals'],
  };
  const plate = n => P.decal(0.64, 0.2, (g, W, H) => {
    g.fillStyle = css(0xf4f1ea); g.fillRect(0, 0, W, H);
    const L = CLASSES[n]; g.textAlign = 'center'; g.fillStyle = css(0x1a1512);
    g.font = 'bold ' + (H * (L[0].length > 22 ? 0.15 : 0.2) | 0) + 'px Arial'; g.fillText(L[0], W / 2, H * 0.22);
    g.font = 'bold ' + (H * 0.12 | 0) + 'px Arial'; g.fillStyle = css(0x3a3530); L.slice(1).forEach((s, i) => g.fillText(s, W / 2, H * (0.44 + i * 0.165)));
  }, 2000);
  const CELLS = [];
  NAMES.forEach((n, i) => {
    const cx = (i % 3 - 1) * 0.69, cy = 2.13 - Math.floor(i / 3) * 0.72;
    const pl = placard(n); pl.position.set(cx, cy, 0.035); scene.add(pl);
    const pt = plate(n); pt.position.set(cx, cy - 0.31, 0.032); scene.add(pt);
    CELLS.push({ n, pl, base: pl.position.clone() });
  });

  // ---------------------------------------------------------------- four cylinders chained to the wall, each with its label band
  const cylPaint = new THREE.MeshPhysicalMaterial({ color: 0x5a6068, metalness: 0.4, roughness: 0.45, clearcoat: 0.5 });
  const CYL = [
    { name: 'R-410A', note: 'refrigerant', pics: ['gas-cylinder'], r: 0.15, h: 0.46, paint: new THREE.MeshPhysicalMaterial({ color: 0xd98aa6, metalness: 0.3, roughness: 0.4, clearcoat: 0.6 }), squat: true },
    { name: 'NITROGEN', note: 'compressed gas', pics: ['gas-cylinder'], r: 0.11, h: 1.25, paint: cylPaint },
    { name: 'OXYGEN', note: 'oxidizing gas', pics: ['flame-over-circle', 'gas-cylinder'], r: 0.1, h: 1.2, paint: cylPaint },
    { name: 'ACETYLENE', note: 'flammable gas', pics: ['flame', 'gas-cylinder'], r: 0.13, h: 0.98, paint: cylPaint },
  ];
  const cylGroup = new THREE.Group(); cylGroup.position.set(2.45, 0, 0.32); scene.add(cylGroup);
  const band = (c) => {
    const W = 1600, Hh = 1000, cv = document.createElement('canvas'); cv.width = W; cv.height = Hh;
    const g = cv.getContext('2d');
    g.fillStyle = css(0xf6f4ee); g.fillRect(0, 0, W, Hh);
    g.fillStyle = css(0x1a1512); g.textAlign = 'center'; g.font = 'bold 150px Arial'; g.fillText(c.name, W / 2, 165);
    g.font = 'bold 84px Arial'; g.fillText(c.note, W / 2, 270);
    const sz = 620, gap = 20, tot = c.pics.length * sz + (c.pics.length - 1) * gap;
    c.pics.forEach((p, i) => { if (IMG[p]) g.drawImage(IMG[p], W / 2 - tot / 2 + i * (sz + gap), 330, sz, sz); });
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  let x = 0;
  CYL.forEach(c => {
    x += c.r + 0.06;
    const g = new THREE.Group(); g.position.x = x; cylGroup.add(g); x += c.r + 0.06;
    if (c.squat) {   // a refrigerant jug: body, shoulders and a guard ring round the valve
      const body = P.lathe([[0, 0], [c.r * 0.92, 0], [c.r, 0.03], [c.r, c.h - 0.06], [c.r * 0.8, c.h], [0.03, c.h + 0.01], [0, c.h + 0.01]], c.paint, 64); g.add(body);
      const guard = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.012, 12, 40), c.paint); guard.rotation.x = Math.PI / 2; guard.position.y = c.h + 0.1; g.add(guard);
      [0, 2.1, 4.2].forEach(a => { const s = P.cyl(0.008, 0.1, c.paint, 8); s.position.set(Math.cos(a) * 0.065, c.h + 0.05, Math.sin(a) * 0.065); g.add(s); });
    } else {
      const body = P.cyl(c.r, c.h, c.paint, 48); body.position.y = c.h / 2; g.add(body);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(c.r, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2), c.paint); dome.position.y = c.h; g.add(dome);
      const cap = P.lathe([[0, 0], [c.r * 0.55, 0], [c.r * 0.55, 0.12], [c.r * 0.3, 0.17], [0, 0.17]], m.steel, 32); cap.position.y = c.h + c.r * 0.8; g.add(cap);
      const chain = new THREE.Mesh(new THREE.TorusGeometry(c.r + 0.006, 0.004, 6, 48), m.steel); chain.rotation.x = Math.PI / 2; chain.position.y = c.h * 0.75; g.add(chain);
    }
    const valve = P.cyl(0.02, 0.05, m.brass, 16); valve.position.y = c.h + (c.squat ? 0.035 : c.r + 0.02); if (!c.squat) valve.visible = false; g.add(valve);
    // the label band wraps the front of the cylinder
    const arc = c.pics.length > 1 ? 2.4 : 1.8, bh = c.r * arc * (c.pics.length > 1 ? 1000 / 1600 * 1.2 : 1000 / 1600 * 1.6);
    const lb = new THREE.Mesh(new THREE.CylinderGeometry(c.r + 0.002, c.r + 0.002, bh, 48, 1, true, -arc / 2, arc), new THREE.MeshStandardMaterial({ map: band(c), roughness: 0.6 }));
    lb.position.y = c.squat ? c.h * 0.5 : c.h * 0.5; g.add(lb);
    c.g = g; c.top = c.h + (c.squat ? 0.15 : c.r + 0.2);
  });
  const rail = P.box(x + 0.05, 0.04, 0.03, m.steel, 0.004); rail.position.set(x / 2, 0.95, -0.3); cylGroup.add(rail);

  // ---------------------------------------------------------------- labels
  const Lb = (t, p, cls) => ctx.label(t, p.isVector3 ? p : V(...p), cls ? { cls } : {});
  const pointer = Lb('', V(0, 0, 0), 'hi');
  const CYLLAB = CYL.map(c => Lb(c.pics.length > 1 ? (c.name === 'OXYGEN' ? 'flame over circle and gas cylinder' : 'flame and gas cylinder') : 'gas cylinder only', V(cylGroup.position.x + c.g.position.x, c.top + 0.05, cylGroup.position.z)));
  const note1 = Lb('Eight GHS diamonds: black symbol, white background, red border', V(-1.05, 0.08, 0.05), 'lo');
  const note2 = Lb('Biohazard: the Canadian one, with a round black border', V(0.2, -0.06, 0.05), 'lo');
  const state = Lb('', V(0.9, 3.05, 0.1), 'hi');

  // ---------------------------------------------------------------- modes
  const VIEWS = { chart: [V(0.65, 1.55, 5.3), V(0.15, 1.38, 0)], cylinders: [V(3.6, 1.55, 3.6), V(3.05, 0.75, 0.3)] };
  let mode = 'chart', tt = 0, want = VIEWS.chart, moveT = 0;
  const show = () => {
    CYLLAB.forEach(l => { l.visible = mode === 'cylinders'; });
    note1.visible = note2.visible = pointer.visible = mode === 'chart';
    state.setText(mode === 'chart'
      ? 'Nine pictograms. Each hazard class a product falls into adds its own.'
      : 'Every cylinder carries the gas cylinder. Oxygen and acetylene add a second pictogram for what the gas does.');
  };
  const step = dt => {
    const k = Math.floor(tt / 2.2) % 9;
    CELLS.forEach((c, i) => {
      const on = mode === 'chart' && i === k;
      const z = c.base.z + (on ? 0.05 : 0), s = on ? 1.1 : 1;
      c.pl.position.z += (z - c.pl.position.z) * Math.min(1, dt * 8);
      const cs = c.pl.scale.x + (s - c.pl.scale.x) * Math.min(1, dt * 8); c.pl.scale.setScalar(cs);
    });
    pointer.position.copy(CELLS[k].base).add(V(0, 0.25, 0.08)); pointer.setText(CLASSES[CELLS[k].n][0]);
    if (moveT > 0 && want) { const kk = 1 - Math.pow(0.002, dt); camera.position.lerp(want[0], kk); controls.target.lerp(want[1], kk); moveT -= dt * 0.8; }
  };
  show(); step(0);
  return {
    camera: { pos: VIEWS.chart[0].toArray(), target: VIEWS.chart[1].toArray(), fov: 34 },
    minDistance: 0.6,
    modes: [{ id: 'chart', label: 'The nine pictograms' }, { id: 'cylinders', label: 'On shop cylinders' }],
    setMode(id) { mode = id; want = VIEWS[id]; moveT = 1.2; show(); },
    settle() { camera.position.copy(want[0]); controls.target.copy(want[1]); },
    update(dt) { tt += dt; step(dt); },
    info: {},
  };
}
