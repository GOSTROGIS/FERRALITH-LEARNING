// Interactive R-134a pressure-enthalpy chart with a live refrigeration cycle.
// Property data from CoolProp (3d/data/r134a.js, made by src-gen/ph_data.py). Pressures are absolute, kPa.
// Point 1: compressor inlet (Te + superheat). Point 2: compressor outlet, ideal (constant entropy) compression.
// Point 3: condenser outlet (Tc - subcooling, taken as saturated liquid at that temperature).
// Point 4: evaporator inlet, same enthalpy as point 3. RE = h1 - h4, HOC = h2 - h1, COP = RE / HOC.
import D from '../data/r134a.js';

export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const phys = o => new THREE.MeshPhysicalMaterial(o);

  // ---------------------------------------------------------------- chart mapping
  const H0 = 150, H1 = 480, LP0 = Math.log10(60), LP1 = Math.log10(4500);
  const X0 = -0.75, X1 = 0.75, Y0 = 0.05, Y1 = 0.95;
  const cx = h => X0 + (X1 - X0) * (h - H0) / (H1 - H0);
  const cy = p => Y0 + (Y1 - Y0) * (Math.log10(p) - LP0) / (LP1 - LP0);
  const pt = (h, p, z = 0) => V(cx(h), cy(p), z);

  const panel = P.box(1.66, 1.0, 0.02, phys({ color: 0xfbfaf6, roughness: 0.8 }), 0.01); panel.position.set(0, 0.5, -0.012); scene.add(panel);
  const line = (pts, color, w = 1) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color, linewidth: w })); scene.add(l); return l; };
  const gridC = 0xd8d4cc;
  [100, 200, 300, 500, 1000, 2000, 3000].forEach(p => { line([pt(H0, p, 0.001), pt(H1, p, 0.001)], gridC); ctx.label(p + '', V(X0 - 0.04, cy(p), 0.01)); });
  for (let h = 150; h <= 480; h += 50) { line([pt(h, 60, 0.001), pt(h, 4500, 0.001)], gridC); ctx.label(h + '', V(cx(h), Y0 - 0.035, 0.01)); }
  ctx.label('Enthalpy, kJ/kg', V(0, Y0 - 0.08, 0.01));
  ctx.label('Pressure, kPa absolute (log scale)', V(X0 + 0.15, Y1 + 0.04, 0.01));

  // saturation dome as a tube, with liquid and vapour sides
  const sat = D.sat, crit = D.crit;
  const liq = sat.map(s => pt(s[2], s[1], 0.004)), vap = sat.map(s => pt(s[3], s[1], 0.004));
  const dome = [...liq, pt(crit[2], crit[1], 0.004), ...vap.reverse()];
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(dome), 600, 0.004, 8), new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.5 })));
  ctx.label('Saturated liquid', pt(205, 700, 0.02)); ctx.label('Saturated vapour', pt(430, 250, 0.02));
  ctx.label('Subcooled liquid', pt(175, 2600, 0.02)); ctx.label('Liquid and vapour', pt(300, 150, 0.02)); ctx.label('Superheated vapour', pt(460, 1300, 0.02));
  Object.entries(D.iso).forEach(([t, pts]) => {
    if (pts.length < 2) return;
    line(pts.map(([h, p]) => pt(Math.min(h, H1), p, 0.002)), 0xb8a98e);
    const first = pts[0]; if (first[0] < H1 - 10) ctx.label(t + '°C', pt(first[0] + 9, first[1] * 0.97, 0.02));
  });

  // ---------------------------------------------------------------- property lookups
  const satAt = t => { const i = Math.max(0, Math.min(sat.length - 2, t + 40)); const k = Math.floor(i), f = i - k; const a = sat[k], b = sat[k + 1]; return [a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, a[3] + (b[3] - a[3]) * f]; };
  const G = D.grid;
  const idx = (arr, v) => { const s = arr[1] - arr[0]; const i = Math.max(0, Math.min(arr.length - 1.0001, (v - arr[0]) / s)); return [Math.floor(i), i - Math.floor(i)]; };
  const lerp = (a, b, f) => a + (b - a) * f;
  const look = (te, sh, tc) => {
    const [i, fi] = idx(G.te, te), [j, fj] = idx(G.sh, sh), [k, fk] = idx(G.tc, tc);
    const h1 = lerp(lerp(G.h1[i][j], G.h1[i][j + 1], fj), lerp(G.h1[i + 1][j], G.h1[i + 1][j + 1], fj), fi);
    const tri = A => {
      const c = (ii, jj) => lerp(A[ii][jj][k], A[ii][jj][k + 1], fk);
      return lerp(lerp(c(i, j), c(i, j + 1), fj), lerp(c(i + 1, j), c(i + 1, j + 1), fj), fi);
    };
    return { h1, h2: tri(G.h2), t2: tri(G.t2) };
  };

  // ---------------------------------------------------------------- the cycle
  const cyc = new THREE.Group(); scene.add(cyc);
  const lab = {}; ['1', '2', '3', '4'].forEach(k => { lab[k] = ctx.label(k, V(0, 0, 0.03), { cls: 'hi' }); });
  const out = ctx.label('', V(0.32, 0.86, 0.03));
  let te = -10, tc = 40, sh = 0, sc = 0, flowG = null;
  const S = (k) => P.STATE[k].color;
  const segMat = c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.25, roughness: 0.4 });
  const build = () => {
    cyc.children.slice().forEach(o => { cyc.remove(o); o.traverse(x => { if (x.geometry) x.geometry.dispose(); }); });
    const [pe, , hgE] = satAt(te), [pk, hfK, hgK] = satAt(tc);
    const { h1, h2, t2 } = look(te, sh, tc);
    const h3 = satAt(tc - sc)[1], h4 = h3;
    const z = 0.012;
    const P1 = pt(h1, pe, z), P2 = pt(h2, pk, z), P2s = pt(hgK, pk, z), P3s = pt(hfK, pk, z), P3 = pt(h3, pk, z), P4 = pt(h4, pe, z), P1s = pt(hgE, pe, z);
    const segs = [
      { a: [P1, P2], s: 'hg' }, { a: [P2, P2s], s: 'hg' }, { a: [P2s, P3s], s: 'hc' }, { a: [P3s, P3], s: 'hl' },
      { a: [P3, P4], s: 'mix' }, { a: [P4, P1s], s: 'mix' }, { a: [P1s, P1], s: 'lv' },
    ].filter(sg => sg.a[0].distanceTo(sg.a[1]) > 0.002);
    const flows = [];
    segs.forEach(sg => {
      const curve = new THREE.LineCurve3(sg.a[0], sg.a[1]);
      cyc.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.0075, 12), segMat(S(sg.s))));
      flows.push({ curve, state: sg.s, r: 0.004, size: 0.0065 });
    });
    [P1, P2, P3, P4].forEach(p => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.013, 16, 12), new THREE.MeshStandardMaterial({ color: 0x1a1512 })); d.position.copy(p); cyc.add(d); });
    flowG = P.flow(flows, { speed: 0.12, size: 0.006 }); cyc.add(flowG);
    lab['1'].position.copy(P1).add(V(0.03, -0.035, 0.02)); lab['2'].position.copy(P2).add(V(0.03, 0.03, 0.02));
    lab['3'].position.copy(P3).add(V(-0.03, 0.03, 0.02)); lab['4'].position.copy(P4).add(V(-0.03, -0.035, 0.02));
    const RE = h1 - h4, HOC = h2 - h1;
    out.setText('Suction ' + pe.toFixed(1) + ' kPa, discharge ' + pk.toFixed(1) + ' kPa abs. RE ' + RE.toFixed(1) + ' kJ/kg, HOC ' + HOC.toFixed(1) + ' kJ/kg, COP ' + (RE / HOC).toFixed(2) + ', CR ' + (pk / pe).toFixed(2) + ', discharge ' + t2.toFixed(1) + '°C');
  };
  build();

  const sliders = [
    { id: 'te', label: 'Evaporating', min: -30, max: 14, step: 1, value: te, unit: '°C' },
    { id: 'tc', label: 'Condensing', min: 20, max: 60, step: 1, value: tc, unit: '°C' },
    { id: 'sh', label: 'Superheat', min: 0, max: 20, step: 1, value: sh, unit: ' K' },
    { id: 'sc', label: 'Subcooling', min: 0, max: 15, step: 1, value: sc, unit: ' K' },
  ];
  const presets = { base: [-10, 40, 0, 0], sub: [-10, 40, 0, 10], sh: [-10, 40, 10, 0], low: [-20, 40, 0, 0], high: [-10, 50, 0, 0], c6: [-10, 40, 5, 5] };
  return {
    camera: { pos: [0.0, 0.5, 1.5], target: [0, 0.5, 0], fov: 40 },
    noFloor: true,
    sliders,
    setSlider(id, v) { if (id === 'te') te = v; if (id === 'tc') tc = v; if (id === 'sh') sh = v; if (id === 'sc') sc = v; build(); },
    modes: [{ id: 'base', label: 'Saturated' }, { id: 'sub', label: '10 K subcooling' }, { id: 'sh', label: '10 K superheat' }, { id: 'low', label: 'Suction -20°C' }, { id: 'high', label: 'Condensing 50°C' }, { id: 'c6', label: '5 K superheat and subcooling' }],
    setMode(id) { [te, tc, sh, sc] = presets[id]; sliders.forEach((s, i) => { if (s.sync) s.sync([te, tc, sh, sc][i]); }); build(); },
    legend: [['hg', 'Hot gas'], ['hc', 'Condensing'], ['hl', 'Liquid'], ['mix', 'Liquid and flash gas'], ['lv', 'Suction vapour']],
    update(dt) { if (flowG) flowG.userData.update(dt); },
    info: {},
  };
}
