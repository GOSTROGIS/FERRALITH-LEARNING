// Temperature sensors from Level 2 E1: an NTC thermistor, a PTC thermistor and a Pt100 RTD in one water bath.
// The bath temperature (slider or the three presets) moves a marker along each sensor's resistance curve.
//   RTD Pt100   R = 100 x (1 + 0.00385 T): 100 ohms at 0 C, about 0.385 ohm per C (chapter values).
//   NTC         example 10 kohm at 25 C, beta 3950: R = 10000 x exp(3950 x (1/(T+273.15) - 1/298.15)).
//   PTC         example switching type: about 100 ohms when cool, rising steeply above an example 45 C.
// The NTC and PTC numbers are examples only. The chapter says to read the actual sensor's table.
export default function (ctx) {
  const { THREE, P, scene, camera, controls } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const phys = o => new THREE.MeshPhysicalMaterial(o);
  const m = P.mats();

  const R = {
    ntc: T => 10000 * Math.exp(3950 * (1 / (T + 273.15) - 1 / 298.15)),
    ptc: T => 100 * Math.pow(10, Math.max(0, T - 45) / 5),
    rtd: T => 100 * (1 + 0.00385 * T),
  };
  const fmt = r => r >= 10000 ? (r / 1000).toFixed(1) + ' kΩ' : r >= 1000 ? (r / 1000).toFixed(2) + ' kΩ' : r.toFixed(1) + ' Ω';

  // ---------------------------------------------------------------- bench, water bath, heater and thermometer
  const bench = P.box(1.7, 0.04, 0.7, phys({ color: 0x8a6a4a, roughness: 0.7 }), 0.006); bench.position.set(0, -0.02, 0.1); scene.add(bench);
  const back = P.box(1.7, 0.9, 0.02, new THREE.MeshStandardMaterial({ color: 0xf7f4f1, roughness: 0.9 }), 0.004); back.position.set(0, 0.45, -0.26); scene.add(back);
  const glassM = phys({ color: 0xe8f2ff, transparent: true, opacity: 0.25, roughness: 0.05, transmission: 0.6, thickness: 0.01, depthWrite: false });
  const beaker = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.15, 0.24, 48, 1, true), glassM); beaker.position.set(-0.5, 0.12, 0.12); scene.add(beaker);
  const waterM = phys({ color: 0x6fa8dc, transparent: true, opacity: 0.45, roughness: 0.1 });
  const water = P.cyl(0.148, 0.17, waterM, 48); water.position.set(-0.5, 0.09, 0.12); scene.add(water);
  const hot = P.box(0.36, 0.03, 0.36, phys({ color: 0xe8e4da, roughness: 0.5 }), 0.01); hot.position.set(-0.5, 0.0, 0.12); scene.add(hot);
  const plateM = new THREE.MeshStandardMaterial({ color: 0x333333, emissive: 0x000000, roughness: 0.5 });
  const plate = P.cyl(0.13, 0.008, plateM, 40); plate.position.set(-0.5, 0.018, 0.12); scene.add(plate);
  const therm = P.cyl(0.004, 0.36, phys({ color: 0xffffff, transparent: true, opacity: 0.7 }), 12); therm.position.set(-0.4, 0.22, 0.04); therm.rotation.z = -0.12; scene.add(therm);
  // three probes into the bath, leads to the charts
  const probes = [
    { k: 'ntc', name: 'NTC thermistor', color: 0x16338c, x: -0.56, chartX: -0.05 },
    { k: 'ptc', name: 'PTC thermistor', color: 0xd2181f, x: -0.5, chartX: 0.33 },
    { k: 'rtd', name: 'RTD (Pt100)', color: 0x286864, x: -0.44, chartX: 0.71 },
  ];
  probes.forEach((p, i) => {
    const sheath = P.cyl(0.006, 0.3, p.k === 'rtd' ? m.chrome : phys({ color: 0x222222, roughness: 0.5 }), 16); sheath.position.set(p.x, 0.18, 0.15 + (i - 1) * 0.02); scene.add(sheath);
    const tip = p.k === 'ptc' ? P.cyl(0.016, 0.006, phys({ color: 0x8a5a3c, roughness: 0.5 }), 24) : new THREE.Mesh(new THREE.SphereGeometry(0.01, 16, 12), phys({ color: p.color, roughness: 0.4 }));
    tip.position.set(p.x, 0.035, 0.15 + (i - 1) * 0.02); if (p.k === 'ptc') tip.rotation.x = Math.PI / 2; scene.add(tip);
    const lead = P.tube([V(p.x, 0.33, 0.15 + (i - 1) * 0.02), V(p.x + 0.06, 0.36, 0.08), V(p.x + 0.2, 0.17 - i * 0.015, -0.12), V(p.chartX - 0.14, 0.17 - i * 0.015, -0.2), V(p.chartX - 0.14, 0.215, -0.24)], 0.003, new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.5 }), { bend: 0.05 }); scene.add(lead);
  });
  ctx.label('Water bath on a hot plate', V(-0.5, -0.02, 0.32));

  // ---------------------------------------------------------------- three chart panels on the back wall
  const T0 = -20, T1 = 60, W = 0.3, H = 0.4, Y0 = 0.25;
  probes.forEach(p => {
    const g = new THREE.Group(); g.position.set(p.chartX, Y0, -0.245); scene.add(g);
    const card = P.box(W + 0.06, H + 0.1, 0.006, phys({ color: 0xffffff, roughness: 0.6 }), 0.004); card.position.set(0, H / 2 - 0.01, 0); g.add(card);
    const axM = new THREE.MeshBasicMaterial({ color: 0x4a4e54 });
    const ax1 = P.box(W, 0.003, 0.004, axM, 0.0005); ax1.position.set(0, 0, 0.006); g.add(ax1);
    const ax2 = P.box(0.003, H, 0.004, axM, 0.0005); ax2.position.set(-W / 2, H / 2, 0.006); g.add(ax2);
    // curve on a scale chosen per sensor: log for the thermistors, linear for the RTD
    const f = p.k === 'rtd' ? T => (R.rtd(T) - 90) / (125 - 90) : p.k === 'ntc' ? T => (Math.log10(R.ntc(T)) - 3.3) / (5.0 - 3.3) : T => (Math.log10(R.ptc(T)) - 1.8) / (4.4 - 1.8);
    const pt = T => V(-W / 2 + (T - T0) / (T1 - T0) * W, Math.min(1, Math.max(0, f(T))) * H, 0.009);
    const pts = []; for (let T = T0; T <= T1; T += 1) pts.push(pt(T));
    const curve = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.004, 8), new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.4 })); g.add(curve);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.014, 18, 14), new THREE.MeshStandardMaterial({ color: 0xffbc00, emissive: 0x6a4a00, roughness: 0.3 })); g.add(dot);
    p.pt = pt; p.dot = dot;
    ctx.label(p.name, V(p.chartX, Y0 + H + 0.03, -0.23), { cls: 'hi' });
    p.read = ctx.label('', V(p.chartX + 0.04, Y0 - 0.05, -0.22));
  });
  ctx.label('Resistance against temperature, −20 to 60°C. NTC and PTC on a log scale. Example values: read the maker’s table', V(0.33, Y0 - 0.12, -0.22));
  const head = ctx.label('', V(-0.5, 0.42, 0.12), { cls: 'hi' });

  let T = 25;
  const apply = () => {
    probes.forEach(p => { p.dot.position.copy(p.pt(T)); p.read.setText(fmt(R[p.k](T))); });
    head.setText(`Bath ${T.toFixed(0)}°C`);
    plateM.emissive.setRGB(Math.max(0, (T - 25) / 35) * 0.6, Math.max(0, (T - 25) / 35) * 0.08, 0);
    waterM.color.setHex(T < 2 ? 0xcfe3f5 : 0x6fa8dc);
  };
  apply();
  const PRE = { cold: 0, room: 25, warm: 55 };
  return {
    camera: { pos: [0.1, 0.55, 1.6], target: [0.08, 0.28, -0.05], fov: 36 },
    minDistance: 0.3,
    modes: [{ id: 'cold', label: '0°C' }, { id: 'room', label: '25°C' }, { id: 'warm', label: '55°C' }],
    setMode(id) { T = PRE[id]; apply(); },
    sliders: [{ id: 't', label: 'Bath', min: -20, max: 60, step: 1, value: 25, unit: '°C' }],
    setSlider(id, v) { T = v; apply(); },
    settle() { camera.position.set(0.1, 0.55, 1.6); controls.target.set(0.08, 0.28, -0.05); },
    update() {},
    info: {},
  };
}
