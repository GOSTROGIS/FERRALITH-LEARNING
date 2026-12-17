// Shared pieces for the Mechanical Aptitude models: force arrows, dimension lines, slotted weights,
// and a link to the page's calculator glow, so the parts a key sequence is about light up in 3D too.
import * as THREE from 'three';
import * as P from './parts.js';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
export const RED = 0xd2181f, GOLD = 0xffbc00, INK = 0x1a1a1a, BLUE = 0x16338c;

// a force arrow, tail at the origin, pointing along +y. set(len) changes its length, keeping the head size.
export function arrow(color = RED, r = 0.009) {
  const mat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, clearcoat: 0.8, emissive: color, emissiveIntensity: 0.12 });
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 20), mat); shaft.castShadow = true; g.add(shaft);
  const head = new THREE.Mesh(new THREE.ConeGeometry(r * 2.6, r * 7, 24), mat); head.castShadow = true; g.add(head);
  g.userData.set = len => {
    const hl = r * 7, sl = Math.max(0.001, len - hl);
    shaft.scale.y = sl; shaft.position.y = sl / 2; head.position.y = sl + hl / 2;
    g.visible = len > 0.002;
  };
  g.userData.mat = mat;
  g.userData.set(0.2);
  return g;
}

// a curved arrow round the z axis, for moments and directions of turn. dir +1 counterclockwise, -1 clockwise.
export function turnArrow(radius, sweep = 4.4, color = RED, r = 0.006) {
  const mat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, clearcoat: 0.8, emissive: color, emissiveIntensity: 0.15 });
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, r, 10, 64, sweep), mat); g.add(ring);
  const head = new THREE.Mesh(new THREE.ConeGeometry(r * 2.8, r * 8, 20), mat);
  head.position.set(radius * Math.cos(sweep), radius * Math.sin(sweep), 0); head.rotation.z = sweep; g.add(head);
  g.userData.dir = d => { g.scale.x = d >= 0 ? 1 : -1; };
  g.userData.mat = mat;
  return g;
}

// a dimension line between two points on the xy plane, with end ticks. Text goes on a page label.
export function dimension(color = INK) {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.6, emissive: 0x000000 });
  const g = new THREE.Group();
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 1, 8), mat); bar.rotation.z = Math.PI / 2; g.add(bar);
  const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.03, 0.003), mat), t2 = t1.clone(); g.add(t1, t2);
  g.userData.set = (x1, x2, y) => {
    const a = Math.min(x1, x2), b = Math.max(x1, x2), w = Math.max(0.001, b - a);
    bar.scale.y = w; bar.position.set((a + b) / 2, y, 0); t1.position.set(a, y, 0); t2.position.set(b, y, 0);
    g.visible = w > 0.004;
  };
  g.userData.mat = mat;
  return g;
}

// slotted cast iron weights on a hanger: one plate per 100 N, the top plate shows the remainder
export function weightStack(maxPlates = 20) {
  const m = P.mats();
  const iron = new THREE.MeshPhysicalMaterial({ color: 0x3b3f45, metalness: 0.6, roughness: 0.45, clearcoat: 0.3 });
  const g = new THREE.Group();
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.003, 8, 24, Math.PI * 1.4), m.steel); hook.rotation.z = -0.3; g.add(hook);
  const rod = P.cyl(0.0035, 1, m.steel, 12); g.add(rod);
  const plates = [];
  for (let i = 0; i < maxPlates; i++) {
    const p = P.cyl(0.04, 0.011, iron, 40); p.visible = false; g.add(p); plates.push(p);
  }
  const base = P.cyl(0.042, 0.008, m.brass, 40); g.add(base);
  g.userData.mats = [iron];
  // newtons: weight shown. top: hang point (0), plates hang below.
  g.userData.set = N => {
    const k = Math.max(1, Math.min(maxPlates, Math.round(N / 100)));
    const drop = 0.05, h = 0.012;
    rod.scale.y = drop + k * h; rod.position.y = -(drop + k * h) / 2;
    hook.position.y = 0;
    base.position.y = -drop - k * h - 0.004;
    plates.forEach((p, i) => { p.visible = i < k; p.position.y = -drop - (i + 0.5) * h; });
    g.userData.bottom = base.position.y - 0.004;
  };
  g.userData.set(400);
  return g;
}

// glow: the page's calculator lights SVG parts by name. glow.add(name, materials). glow.update(names, t)
export function glowLink() {
  const parts = {};
  const base = new Map();
  return {
    add(name, mats) {
      (parts[name] ||= []).push(...mats);
      mats.forEach(m => { if (!base.has(m)) base.set(m, { e: m.emissive ? m.emissive.clone() : null, i: m.emissiveIntensity }); });
    },
    update(names, t) {
      const lit = new Set(names || []);
      const pulse = 0.55 + 0.45 * Math.sin(t * 6);
      Object.entries(parts).forEach(([n, mats]) => mats.forEach(m => {
        const b = base.get(m); if (!m.emissive) return;
        if ([...lit].some(x => x === n || x.startsWith(n + '-') || n.startsWith(x))) { m.emissive.setHex(GOLD); m.emissiveIntensity = 0.5 * pulse; }
        else { m.emissive.copy(b.e); m.emissiveIntensity = b.i; }
      }));
    },
  };
}

// sawn timber: long grain lines with a few knots, drawn once and shared
let woodMap = null;
export function wood(tint = 0xffffff) {
  if (!woodMap) {
    const hex = n => '#' + n.toString(16).padStart(6, '0');
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
    g.fillStyle = hex(0xc08a52); g.fillRect(0, 0, 512, 128);
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 46; i++) {
      g.strokeStyle = hex(rnd() < 0.5 ? 0x9c6b3a : 0xd09a62); g.lineWidth = 1 + rnd() * 2.5; g.globalAlpha = 0.55;
      const y0 = rnd() * 128; g.beginPath(); g.moveTo(0, y0);
      for (let x = 0; x <= 512; x += 32) g.lineTo(x, y0 + Math.sin(x / 70 + i) * 3 + (rnd() - 0.5) * 2);
      g.stroke();
    }
    g.globalAlpha = 0.7;
    for (let k = 0; k < 3; k++) { const x = 60 + rnd() * 400, y = 20 + rnd() * 88; g.fillStyle = hex(0x6e4523); g.beginPath(); g.ellipse(x, y, 9, 4, 0, 0, Math.PI * 2); g.fill(); }
    woodMap = new THREE.CanvasTexture(c); woodMap.wrapS = woodMap.wrapT = THREE.RepeatWrapping; woodMap.colorSpace = THREE.SRGBColorSpace;
  }
  return new THREE.MeshPhysicalMaterial({ map: woodMap, color: tint, roughness: 0.72, clearcoat: 0.2, emissive: 0x000000 });
}

// a row of spur gears laid out and phased exactly as the page's gearRow: module from the row's total teeth in a 480-unit
// drawing, centres touching at the pitch circles, and each gear's start angle putting a gap where its neighbour has a tooth
export function gearRow(Ns, W = 480) {
  const tot = Ns.reduce((a, b) => a + b, 0), mod = Math.min(5.4, (W - 40) / (tot + 2));
  const maxR = Math.max(...Ns) * mod / 2, cy = 34 + maxR + mod + 26, row = [];
  let x = 0;
  Ns.forEach((N, i) => { const R = mod * N / 2; if (i === 0) x = (W - (tot + 2) * mod) / 2 + R + mod; else x += row[i - 1].R + R; row.push({ N, R, cx: x, cy, th0: 0 }); });
  for (let j = 1; j < row.length; j++) {
    const a = row[j - 1], b = row[j], alA = 2 * Math.PI / a.N, alB = 2 * Math.PI / b.N;
    let f = ((0 - a.th0) / alA) % 1; if (f < 0) f += 1;
    b.th0 = Math.PI - (0.5 - f) * alB;
  }
  return { mod, row, W };
}

// one spur gear from the page's tooth profile, cut from plate and mounted on a shaft: S is metres per drawing unit.
// Returns { grp, body, mat }. body turns, grp stays put. The driver is gold, the rest steel.
export function spurGear(g, mod, S, driver = false) {
  const m = P.mats();
  const R = g.R, Ra = R + mod, Rr = R - 1.25 * mod, al = 2 * Math.PI / g.N, s = new THREE.Shape();
  const pt = (r, a) => [r * Math.cos(a) * S, -r * Math.sin(a) * S];         // y flips: the page draws y down
  for (let k = 0; k < g.N; k++) {
    const c = k * al;
    [[Rr, c - 0.5 * al], [Rr, c - 0.25 * al], [Ra, c - 0.11 * al], [Ra, c + 0.11 * al], [Rr, c + 0.25 * al]].forEach(([r, a], i) => { const [x, y] = pt(r, a); if (k === 0 && i === 0) s.moveTo(x, y); else s.lineTo(x, y); });
  }
  s.closePath();
  const hubR = Math.max(5, Math.min(11, R * 0.18)) * S;
  const h = new THREE.Path(); h.absarc(0, 0, hubR, 0, Math.PI * 2, true); s.holes.push(h);
  if (R > 40) for (let i = 0; i < 4; i++) { const a = (i * 90 + 45) * Math.PI / 180, p = new THREE.Path(); p.absarc(R * 0.5 * Math.cos(a) * S, -R * 0.5 * Math.sin(a) * S, R * 0.13 * S, 0, Math.PI * 2, true); s.holes.push(p); }
  const mat = new THREE.MeshPhysicalMaterial({ color: driver ? 0xf0b400 : 0xc8ccd2, metalness: driver ? 0.55 : 0.95, roughness: 0.28, clearcoat: 0.4, emissive: 0x000000 });
  const grp = new THREE.Group(), body = new THREE.Group(); grp.add(body);
  const plate = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.024, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0012, bevelSegments: 2, curveSegments: 24 }), mat);
  plate.geometry.translate(0, 0, -0.012); plate.castShadow = true; body.add(plate);
  const mark = P.cyl(3.6 * S, 0.004, m.redPaint, 16); mark.rotation.x = Math.PI / 2; mark.position.set((R - 1.25 * mod - 7) * S, 0, 0.0145); body.add(mark);
  const boss = P.cyl(hubR * 1.6, 0.034, m.steel, 32); boss.rotation.x = Math.PI / 2; body.add(boss);
  const shaft = P.cyl(hubR, 0.1, m.chrome, 24); shaft.rotation.x = Math.PI / 2; shaft.position.z = -0.03; grp.add(shaft);
  const nut = P.hexNut(hubR * 1.5, 0.008, m.brass); nut.rotation.x = Math.PI / 2; nut.position.z = 0.022; grp.add(nut);
  const bearing = P.cyl(R * S * 0.35, 0.02, m.charcoal, 32); bearing.rotation.x = Math.PI / 2; bearing.position.z = -0.032; grp.add(bearing);
  return { grp, body, mat };
}

// a page label that keeps its text in step, without touching the DOM every frame
export function liveText(label) {
  let last = null;
  return s => { if (s !== last) { label.setText(s); last = s; } };
}

export { V };
