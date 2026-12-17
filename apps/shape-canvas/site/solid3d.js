// Shape Canvas: a 3D model card for the selected solid.
// The canvas keeps its drafting drawing (dimensions, hidden edges, nets). This card shows the same solid, from the same
// mesh the drawing is made from (Shapes._mesh), as a lit 3D model. It follows the drawing's turn (yaw) and tilt (pitch),
// so a spinning solid spins here too. Dragging the model turns the drawing on the canvas.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function start({ W = window, D = document } = {}) {
  const SC = W.SC, Shapes = W.Shapes;
  if (!SC || !SC.M || !SC.S || !Shapes || !Shapes._mesh) return;
  const wrap = D.getElementById('stage-wrap');
  if (!wrap) return;

  // ---------------------------------------------------------------- the card, styled from the page's own variables
  const css = D.createElement('style');
  css.textContent = [
    '.sc3d{position:absolute;left:14px;bottom:14px;z-index:6;width:min(270px,38%);background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);box-shadow:var(--shadow);overflow:hidden;font-family:var(--font-body)}',
    '.sc3d[hidden],.sc3d-open[hidden]{display:none}',
    '.sc3d header{display:flex;align-items:center;gap:8px;padding:7px 8px 7px 12px;border-bottom:1px solid var(--line);font-size:13px;color:var(--ink)}',
    '.sc3d header b{font-family:var(--font-display);font-size:13px}',
    '.sc3d-name{color:var(--muted);flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.sc3d-x{border:0;background:transparent;color:var(--muted);font-size:20px;line-height:1;width:28px;height:28px;border-radius:var(--radius);cursor:pointer}',
    '.sc3d-x:hover,.sc3d-x:focus-visible{background:var(--surface-2);color:var(--ink)}',
    '.sc3d-view{aspect-ratio:4/3;cursor:grab;touch-action:none;background:radial-gradient(120% 90% at 50% 30%,var(--surface) 0%,var(--surface-2) 100%)}',
    '.sc3d-view:active{cursor:grabbing}',
    '.sc3d-view canvas{display:block;width:100%;height:100%}',
    '.sc3d-tip{margin:0;padding:6px 12px 8px;font-size:12px;color:var(--muted)}',
    '.sc3d-open{position:absolute;left:14px;bottom:14px;z-index:6;font:600 13px var(--font-body);padding:7px 12px;border:1px solid var(--line);border-radius:999px;background:var(--surface);color:var(--ink);box-shadow:var(--shadow);cursor:pointer}',
    '@media (max-width:640px){.sc3d{width:min(220px,55%)}.sc3d-tip{display:none}}',
    '@media print{.sc3d,.sc3d-open{display:none}}',
  ].join('\n');
  D.head.appendChild(css);
  const card = D.createElement('section');
  card.className = 'sc3d'; card.hidden = true; card.setAttribute('aria-label', '3D model of the selected solid');
  card.innerHTML = '<header><b>3D model</b><span class="sc3d-name"></span><button type="button" class="sc3d-x" aria-label="Hide the 3D model">×</button></header>' +
    '<div class="sc3d-view"></div><p class="sc3d-tip">Drag to turn the solid on the canvas too</p>';
  wrap.appendChild(card);
  const view = card.querySelector('.sc3d-view'), nameEl = card.querySelector('.sc3d-name');
  const reopen = D.createElement('button');
  reopen.type = 'button'; reopen.className = 'sc3d-open'; reopen.hidden = true; reopen.textContent = 'Show the 3D model';
  wrap.appendChild(reopen);
  let closed = false;
  try { closed = W.localStorage.getItem('sc3d-closed') === '1'; } catch (e) { /* storage can be off */ }
  card.querySelector('.sc3d-x').addEventListener('click', () => { closed = true; try { W.localStorage.setItem('sc3d-closed', '1'); } catch (e) { /* storage can be off */ } sync(true); });
  reopen.addEventListener('click', () => { closed = false; try { W.localStorage.removeItem('sc3d-closed'); } catch (e) { /* storage can be off */ } sync(true); });

  // ---------------------------------------------------------------- renderer and scene
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, W.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  view.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.3;
  const camera = new THREE.PerspectiveCamera(30, 4 / 3, 0.1, 50);
  camera.position.set(0, 0, 4.6);
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(-3, 2.4, 4.2); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 0.5, far: 12 });
  const rim = new THREE.DirectionalLight(0xfff1d6, 1.1); rim.position.set(3, 1.5, -3);
  scene.add(key, rim, new THREE.HemisphereLight(0xffffff, 0x8a7a60, 0.35));
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: 0.18 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const holder = new THREE.Group(); holder.rotation.order = 'XYZ'; scene.add(holder);
  // the drawing's colours: a gold body and the deep red of its edges
  const body = new THREE.MeshPhysicalMaterial({ color: 0xe39800, metalness: 0.05, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.35, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x9e1217 });

  // ---------------------------------------------------------------- mesh from the drawing's own data
  const newell = pts => { const n = [0, 0, 0]; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); } const l = Math.hypot(...n) || 1; return n.map(x => x / l); };
  const build = m => {
    const pos = [], nor = [];
    m.f.forEach(f => {
      const pts = f.v.map(i => m.v[i]);
      if (pts.length < 3) return;
      const fn = newell(pts);
      // triangles: a fan for small faces, ear clipping for big or concave ones (star and sector caps)
      let tris;
      if (pts.length <= 4) { tris = []; for (let k = 1; k < pts.length - 1; k++) tris.push([0, k, k + 1]); }
      else {
        const ax = Math.abs(fn[0]) > Math.abs(fn[1]) ? (Math.abs(fn[0]) > Math.abs(fn[2]) ? 0 : 2) : (Math.abs(fn[1]) > Math.abs(fn[2]) ? 1 : 2);
        const u = (ax + 1) % 3, v = (ax + 2) % 3;
        tris = THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(p[u], p[v])), []);
        // ear clipping does not promise a winding: turn each triangle to face the way the face does
        tris = tris.map(t => { const n = newell(t.map(k => pts[k])); return n[0] * fn[0] + n[1] * fn[1] + n[2] * fn[2] < 0 ? [t[0], t[2], t[1]] : t; });
      }
      tris.forEach(t => t.forEach(k => {
        const id = f.v[k], p = m.v[id], vn = f.g && m.n[id] ? m.n[id] : fn;     // smooth groups keep their vertex normals
        pos.push(p[0], p[1], p[2]); nor.push(vn[0], vn[1], vn[2]);
      }));
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.computeBoundingSphere();
    return g;
  };
  let mesh = null, lines = null, meshKey = '';
  const setSolid = o => {
    const k = o.shape + '|' + JSON.stringify(o.params);
    if (k === meshKey) return;
    meshKey = k;
    [mesh, lines].forEach(x => { if (x) { holder.remove(x); x.geometry.dispose(); } });
    let m;
    try { m = Shapes._mesh(o.shape, o.params, { seg: 96, lat: 32, sphereSeg: 96, sphereLat: 48 }); } catch (e) { mesh = lines = null; return; }
    const g = build(m), bs = g.boundingSphere;
    g.translate(-bs.center.x, -bs.center.y, -bs.center.z);
    const s = 1 / (bs.radius || 1); g.scale(s, s, s);
    mesh = new THREE.Mesh(g, body); mesh.castShadow = true; holder.add(mesh);
    lines = new THREE.LineSegments(new THREE.EdgesGeometry(g, 28), edgeMat); holder.add(lines);
  };

  // ---------------------------------------------------------------- follow the selection, every frame
  let current = null, shownState = null;
  const pick = () => {
    const sel = SC.S.sel || [];
    if (sel.length !== 1) return null;
    const o = SC.M.obj(sel[0]);
    return o && SC.M.isSolid(o) ? o : null;
  };
  function sync(force) {
    const o = pick(), show = !!o && !closed, state = (o ? o.id : '') + (closed ? 'x' : '');
    if (!force && state === shownState) return o;
    shownState = state;
    card.hidden = !show; reopen.hidden = !(o && closed);
    if (o) nameEl.textContent = o.name || '';
    return o;
  }
  const size = () => {
    const w = view.clientWidth, h = view.clientHeight;
    if (!w || !h) return;
    if (renderer.domElement.width !== Math.round(w * renderer.getPixelRatio())) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  };
  const D2R = Math.PI / 180, box = new THREE.Box3();
  const frame = () => {
    W.requestAnimationFrame(frame);
    current = sync(false);
    if (card.hidden || !current) return;
    setSolid(current);
    if (current.name && nameEl.textContent !== current.name) nameEl.textContent = current.name;
    // the drawing turns the solid by yaw about the vertical, then tilts it by pitch toward the viewer
    holder.rotation.set((current.pitch == null ? 24 : current.pitch) * D2R, (current.yaw == null ? -32 : current.yaw) * D2R, 0);
    box.setFromObject(holder); ground.position.y = box.min.y - 0.01;     // the shadow sits under the solid as it turns
    size();
    renderer.render(scene, camera);
  };
  W.requestAnimationFrame(frame);

  // ---------------------------------------------------------------- drag turns the drawing
  let drag = null;
  view.addEventListener('pointerdown', e => { if (!current) return; drag = { x: e.clientX, y: e.clientY, yaw: current.yaw == null ? -32 : current.yaw, pitch: current.pitch == null ? 24 : current.pitch }; view.setPointerCapture(e.pointerId); delete current.spin; });
  view.addEventListener('pointermove', e => {
    if (!drag || !current) return;
    let y = drag.yaw + (e.clientX - drag.x) * 0.6; y = ((y + 180) % 360 + 360) % 360 - 180;
    current.yaw = Math.round(y);
    current.pitch = Math.round(Math.max(-89, Math.min(89, drag.pitch + (e.clientY - drag.y) * 0.5)));
    SC.V.render();
  });
  const end = () => { if (!drag) return; drag = null; try { SC.I.commit(); } catch (e) { /* the editor recovers on its next change */ } };
  view.addEventListener('pointerup', end); view.addEventListener('pointercancel', end);
}
