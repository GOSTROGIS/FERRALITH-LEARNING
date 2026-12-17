// Line velocity windows, Level 2 H2. A close-up section of copper line, drawn enlarged and cut open, with a velocity
// gauge underneath. Each line type has the typical guide window from the 2D figure: suction riser 1000 to 4000 fpm,
// horizontal suction 500 to 4000, discharge 500 to 3500 and liquid 100 to 300 (divide fpm by 197 for m/s). These are
// guide values only, and real lines are sized from the manufacturer tables. Blue vapour streams through the pipe at a
// speed scaled to the velocity. In a riser, oil (amber) climbs the wall only when the gas is fast enough and drains back
// into a pool at the foot when it is not. In horizontal suction and discharge lines, oil along the bottom is carried
// along above the minimum and lies still below it. Above the discharge maximum, rings show the line becoming noisy.
// In the liquid line, velocity above the window brings flash gas bubbles and the risk of hammer.
export default function (ctx) {
  const { THREE, P, scene, renderer } = ctx;
  renderer.localClippingEnabled = true;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const css = hex => new THREE.Color(hex).getStyle();
  const R = 0.075, LEN = 1.4, VMAX = 4500, FPM_MS = 197;
  const LINES = {
    riser: { lo: 1000, hi: 4000, name: 'Suction riser', vert: true, oil: 'lift' },
    horizontal: { lo: 500, hi: 4000, name: 'Horizontal suction', oil: 'carry' },
    discharge: { lo: 500, hi: 3500, name: 'Discharge line', oil: 'carry', hot: true },
    liquid: { lo: 100, hi: 300, name: 'Liquid line', liquid: true },
  };
  const PRESET = { riser: ['riser', 2500], 'riser-slow': ['riser', 700], horizontal: ['horizontal', 1500], discharge: ['discharge', 2000], 'discharge-fast': ['discharge', 4200], liquid: ['liquid', 200] };

  // ---------------------------------------------------------------- the cut-open pipe section
  const cut = [new THREE.Plane(V(0, 0, -1), 0)];
  const pipeG = new THREE.Group(); scene.add(pipeG);
  const copper = new THREE.MeshPhysicalMaterial({ color: 0xc8754a, metalness: 0.85, roughness: 0.28, clearcoat: 0.4, side: THREE.DoubleSide, clippingPlanes: cut });
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.006, R + 0.006, LEN, 64, 1, true), copper); pipeG.add(shell);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(R, R, LEN, 64, 1, true), new THREE.MeshStandardMaterial({ color: 0x8a4a2a, roughness: 0.5, side: THREE.BackSide, clippingPlanes: cut })); pipeG.add(inner);
  const lips = new THREE.MeshStandardMaterial({ color: 0xe39a6c, metalness: 0.7, roughness: 0.3 });
  [-1, 1].forEach(sx => { const e = new THREE.Mesh(new THREE.BoxGeometry(0.006, LEN, 0.002), lips); e.position.set(sx * (R + 0.003), 0, 0); pipeG.add(e); });
  const liquidFill = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.98, R * 0.98, LEN, 48, 1, true, Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: 0x3f86e0, emissive: 0x1a4f9a, emissiveIntensity: 0.35, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false })); pipeG.add(liquidFill);

  // particles live in pipe coordinates: s along the axis from -LEN/2 to LEN/2
  const NV = 170, NO = 30, NB = 40;
  const dummy = new THREE.Object3D();
  const vap = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0075, 10, 8), new THREE.MeshStandardMaterial({ color: 0x2fb2ff, emissive: 0x2fb2ff, emissiveIntensity: 0.6 }), NV); pipeG.add(vap);
  const oil = new THREE.InstancedMesh(new THREE.SphereGeometry(0.011, 12, 10), new THREE.MeshStandardMaterial({ color: 0xd69a1c, emissive: 0x6a4205, emissiveIntensity: 0.5, roughness: 0.25 }), NO); pipeG.add(oil);
  const bub = new THREE.InstancedMesh(new THREE.SphereGeometry(0.01, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xdfe9ff, emissiveIntensity: 0.4, transparent: true, opacity: 0.9 }), NB); pipeG.add(bub);
  const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  const vp = Array.from({ length: NV }, (_, i) => ({ s: (rnd(i, 1) - 0.5) * LEN, r: Math.sqrt(rnd(i, 2)) * R * 0.85, a: -Math.PI * rnd(i, 3) }));
  const op = Array.from({ length: NO }, (_, i) => ({ s: (rnd(i, 4) - 0.5) * LEN, a: -Math.PI / 2 + (rnd(i, 5) - 0.5) * 0.9 }));
  const bp = Array.from({ length: NB }, (_, i) => ({ s: (rnd(i, 6) - 0.5) * LEN, r: Math.sqrt(rnd(i, 7)) * R * 0.8, a: -Math.PI * rnd(i, 8), on: rnd(i, 9) }));

  // noise rings for a discharge line above its maximum
  const rings = [0, 1, 2].map(i => { const t = new THREE.Mesh(new THREE.TorusGeometry(R + 0.03, 0.004, 8, 64), new THREE.MeshBasicMaterial({ color: 0xd2181f, transparent: true, opacity: 0.6 })); t.rotation.x = Math.PI / 2; pipeG.add(t); return t; });

  // ---------------------------------------------------------------- the velocity gauge
  const GW = 2.0, GH = 0.28, GY = -0.2;
  const gx = v => -GW / 2 + 0.08 + (GW - 0.16) * v / VMAX;
  let gauge = null;
  const drawGauge = L => {
    if (gauge) { scene.remove(gauge); gauge.material.map.dispose(); }
    gauge = P.decal(GW, GH, (g, Wd, Hd) => {
      const X = v => Wd * (0.04 + 0.92 * v / VMAX);
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, Wd, Hd);
      g.fillStyle = css(0xfae8e9); g.fillRect(X(0), Hd * 0.12, X(VMAX) - X(0), Hd * 0.36);
      g.fillStyle = css(0x2e9e57); g.fillRect(X(L.lo), Hd * 0.12, Math.max(4, X(L.hi) - X(L.lo)), Hd * 0.36);
      g.strokeStyle = css(0x1a1512); g.lineWidth = 3; g.strokeRect(X(0), Hd * 0.12, X(VMAX) - X(0), Hd * 0.36);
      g.fillStyle = css(0x1a1512); g.font = Math.round(Hd * 0.16) + 'px Arial'; g.textAlign = 'center';
      for (let v = 0; v <= VMAX; v += 500) { g.fillRect(X(v) - 1, Hd * 0.48, 2, Hd * 0.08); g.fillText(String(v), X(v), Hd * 0.72); }
      g.font = 'bold ' + Math.round(Hd * 0.14) + 'px Arial';
      g.fillText('feet per minute (divide by 197 for m/s). Green: typical guide window for the ' + L.name.toLowerCase() + ', ' + L.lo + ' to ' + L.hi + ' fpm', Wd / 2, Hd * 0.93);
    }, 1600);
    gauge.material = new THREE.MeshBasicMaterial({ map: gauge.material.map, transparent: true, toneMapped: false });
    gauge.position.set(0, GY, 0.05); gauge.rotation.x = -0.35; scene.add(gauge);
  };
  const marker = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.07, 3), new THREE.MeshStandardMaterial({ color: 0x1a1512 })); marker.rotation.x = Math.PI; scene.add(marker);

  // ---------------------------------------------------------------- labels
  const lab = { title: ctx.label('', V(-0.95, 1.5, 0), { cls: 'lo' }), val: ctx.label('', V(0.5, 1.32, 0)), note: ctx.label('', V(0.5, 1.2, 0)), what: ctx.label('', V(0.5, 1.08, 0)) };
  const state = ctx.label('', V(-0.95, 1.63, 0), { cls: 'hi' });

  let line = 'riser', v = 2500, t = 0, mode = 'riser';
  const L = () => LINES[line];
  const place = () => {
    const vert = !!L().vert;
    pipeG.rotation.set(0, 0, vert ? 0 : Math.PI / 2);
    pipeG.position.set(vert ? -0.45 : -0.1, vert ? 0.72 : 0.6, 0);
    liquidFill.visible = !!L().liquid;
    drawGauge(L());
  };
  const verdict = () => {
    const l = L();
    if (v < l.lo) return l.oil === 'lift' ? 'below the minimum: too slow to lift oil, so oil drains back and pools at the foot' : l.liquid ? 'below the usual range: the line is bigger than it needs to be' : 'below the minimum: oil is no longer carried along and lies in the line';
    if (v > l.hi) return l.liquid ? 'above the maximum: pressure drop flashes liquid to gas, and fast liquid risks hammer' : l.hot ? 'above the maximum: high pressure drop and a noisy line' : 'above the maximum: high pressure drop costs capacity and makes noise';
    return l.oil === 'lift' ? 'inside the window: the gas carries oil up the riser' : l.liquid ? 'inside the window: solid liquid reaches the metering device' : 'inside the window: oil is carried along with low pressure drop';
  };
  const step = dt => {
    t += dt;
    const l = L(), sp = 0.55 * v / 1000 * (l.liquid ? 3 : 1);
    const toW = (s, r, a) => V(Math.cos(a) * r, s, Math.sin(a) * r);
    vp.forEach((p, i) => { p.s += sp * dt; if (p.s > LEN / 2) p.s -= LEN; dummy.position.copy(toW(p.s, p.r, p.a)); dummy.scale.setScalar(l.liquid ? 0.6 : 1); dummy.updateMatrix(); vap.setMatrixAt(i, dummy.matrix); });
    vap.instanceMatrix.needsUpdate = true;
    op.forEach((p, i) => {
      let os = 0;
      if (l.oil === 'lift') os = 0.35 * (v - l.lo) / 1000;
      else if (l.oil === 'carry') os = Math.max(0, 0.3 * (v - l.lo) / 1000);
      p.s += os * dt;
      if (p.s > LEN / 2) p.s -= LEN;
      const floor = -LEN / 2 + 0.012 + 0.016 * (i % 4);
      if (p.s < floor) p.s = floor;
      const pos = l.oil === 'lift' ? toW(p.s, R * 0.88, -Math.PI / 2 + (p.a + Math.PI / 2) * 1.6) : toW(p.s, R * 0.88, Math.PI + (p.a + Math.PI / 2) * 0.6);
      dummy.position.copy(pos); dummy.scale.setScalar(l.liquid ? 0.001 : 1); dummy.updateMatrix(); oil.setMatrixAt(i, dummy.matrix);
    });
    oil.instanceMatrix.needsUpdate = true;
    const flash = l.liquid ? Math.min(1, Math.max(0, (v - l.hi) / 400)) : 0;
    bp.forEach((p, i) => { p.s += sp * 1.1 * dt; if (p.s > LEN / 2) p.s -= LEN; dummy.position.copy(toW(p.s, p.r, p.a)); dummy.scale.setScalar(p.on < flash ? 1 + 0.3 * Math.sin(t * 6 + i) : 0.001); dummy.updateMatrix(); bub.setMatrixAt(i, dummy.matrix); });
    bub.instanceMatrix.needsUpdate = true;
    const loud = l.hot || !l.liquid ? Math.min(1, Math.max(0, (v - l.hi) / 500)) : 0;
    rings.forEach((r, i) => { const f = (t * 0.8 + i / 3) % 1; r.visible = loud > 0; r.position.y = -LEN / 2 + f * LEN; r.scale.setScalar(1 + f * 1.2); r.material.opacity = 0.7 * loud * (1 - f); });
  };
  const show = () => {
    marker.position.set(gx(v), GY + 0.08, 0.1);
    const ms = v / FPM_MS;
    lab.title.setText(L().name.toUpperCase());
    lab.val.setText(v + ' fpm = ' + ms.toFixed(1) + ' m/s');
    lab.note.setText('typical window ' + L().lo + ' to ' + L().hi + ' fpm (guide values, size from the tables)');
    lab.what.setText(verdict());
    state.setText(v < L().lo || v > L().hi ? 'Outside the design window' : 'Inside the design window');
    state.setClass ? state.setClass('hi') : 0;
  };
  const S = {
    camera: { pos: [0, 0.75, 2.95], target: [0, 0.62, 0], fov: 40 },
    floorY: -0.75,
    minDistance: 0.3,
    modes: [{ id: 'riser', label: 'Riser' }, { id: 'riser-slow', label: 'Riser too slow' }, { id: 'horizontal', label: 'Horizontal suction' }, { id: 'discharge', label: 'Discharge' }, { id: 'discharge-fast', label: 'Discharge too fast' }, { id: 'liquid', label: 'Liquid' }],
    sliders: [{ id: 'v', label: 'Velocity', min: 0, max: VMAX, step: 10, value: 2500, unit: ' fpm' }],
    setMode(id) { mode = id; [line, v] = PRESET[id]; place(); show(); S.sliders[0].sync && S.sliders[0].sync(v); },
    setSlider(id, val) { v = val; show(); },
    settle() { for (let i = 0; i < 240; i++) step(1 / 30); show(); },
    update(dt) { step(dt); },
    info: {},
  };
  place(); show(); step(0);
  return S;
}
