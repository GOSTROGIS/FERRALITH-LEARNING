// Ferralith Learning textbook: 3D figure engine.
// mount(el, name) loads 3d/scenes/<name>.js and builds a lit, orbitable, animated scene.
// A scene module exports default function (ctx) and returns an object:
//   { camera: {pos:[x,y,z], target:[x,y,z], fov}, update(dt, t), modes: [{id,label}], setMode(id),
//     info: {partName: 'text'} }
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import * as P from './parts.js';

const BASE = new URL('.', import.meta.url).href;

export async function mount(el, name, opts = {}) {
  const render = !!opts.render;
  const mod = await import(BASE + 'scenes/' + name + '.js');
  el.classList.add('tb3d');
  el.innerHTML = '';
  const stage = document.createElement('div');
  stage.className = 'tb3d-stage';
  el.appendChild(stage);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: render });
  renderer.setPixelRatio(render ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  stage.appendChild(renderer.domElement);

  const labelR = new CSS2DRenderer();
  labelR.domElement.className = 'tb3d-labels';
  stage.appendChild(labelR.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.85;

  // lights: warm key with soft shadows, cool fill from the sky
  const key = new THREE.DirectionalLight(0xfff3e2, 2.4);
  key.position.set(6, 11, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -9; key.shadow.camera.right = 9;
  key.shadow.camera.top = 9; key.shadow.camera.bottom = -9;
  key.shadow.camera.near = 1; key.shadow.camera.far = 40;
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
  scene.add(key);
  scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x3a3027, 0.55));

  const camera = new THREE.PerspectiveCamera(35, 1.6, 0.05, 200);
  const controls = new OrbitControls(camera, labelR.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.minDistance = 1.2;
  controls.maxDistance = 40;

  const labels = [];
  const picks = [];
  const ctx = {
    THREE, P, scene, camera, renderer, controls, render, opts,
    label(text, pos, opts2 = {}) {
      const d = document.createElement('div');
      d.className = 'tb3d-label' + (opts2.cls ? ' ' + opts2.cls : '');
      d.innerHTML = '<span class="dot"></span><span class="txt">' + text + '</span>';
      const o = new CSS2DObject(d);
      o.position.copy(pos instanceof THREE.Vector3 ? pos : new THREE.Vector3(...pos));
      (opts2.parent || scene).add(o);
      labels.push(o);
      o.setText = tx => { d.querySelector('.txt').textContent = tx; };
      o.setClass = c => { d.className = 'tb3d-label' + (c ? ' ' + c : ''); };
      return o;
    },
    pickable(obj, id) { obj.traverse(m => { if (m.isMesh) { m.userData.pick = id; picks.push(m); } }); },
  };

  const S = await mod.default(ctx);
  if (S.minDistance != null) controls.minDistance = S.minDistance;     // bench-scale models need to come closer than the default
  const cam = S.camera || { pos: [8, 6, 10], target: [0, 1, 0], fov: 35 };
  const home = () => {
    camera.fov = cam.fov || 35;
    camera.position.set(...cam.pos);
    controls.target.set(...cam.target);
    camera.updateProjectionMatrix();
    controls.update();
  };
  home();

  // floor: soft contact shadow only, the page shows through
  if (!S.noFloor) {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.22 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = S.floorY || 0;
    floor.receiveShadow = true;
    scene.add(floor);
  }

  // UI: toolbar with modes, labels toggle, play, reset
  const ui = document.createElement('div');
  ui.className = 'tb3d-ui';
  el.appendChild(ui);
  let playing = !render;
  let showLabels = S.labels !== false;
  const btn = (txt, title, fn) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = txt; b.title = title;
    b.addEventListener('click', fn); ui.appendChild(b); return b;
  };
  const modeBtns = [];
  (S.modes || []).forEach((m, i) => {
    const b = btn(m.label, m.title || m.label, () => { S.setMode(m.id); modeBtns.forEach(x => x.classList.toggle('on', x === b)); });
    b.classList.add('mode'); b.dataset.id = m.id; if (i === 0) b.classList.add('on'); modeBtns.push(b);
  });
  if (opts.mode && !render && S.setMode) { S.setMode(opts.mode); modeBtns.forEach(x => x.classList.toggle('on', x.dataset.id === opts.mode)); }
  (S.toggles || []).forEach(tg => {
    const b = btn(tg.label, tg.title || tg.label, () => { tg.on = !tg.on; b.classList.toggle('on', tg.on); S.setToggle(tg.id, tg.on); });
    b.classList.toggle('on', !!tg.on);
  });
  (S.sliders || []).forEach(sl => {
    const w = document.createElement('label');
    w.className = 'tb3d-slider';
    w.innerHTML = '<span>' + sl.label + '</span><input type="range" min="' + sl.min + '" max="' + sl.max + '" step="' + (sl.step || 1) + '" value="' + sl.value + '"><b></b>';
    const inp = w.querySelector('input'), out = w.querySelector('b');
    const show = () => { out.textContent = (sl.fmt ? sl.fmt(+inp.value) : inp.value + (sl.unit || '')); };
    inp.addEventListener('input', () => { S.setSlider(sl.id, +inp.value); show(); });
    show();
    sl.sync = v => { inp.value = v; show(); };   // lets a scene move its own slider, for presets
    (S.sliderBox ||= (() => { const d = document.createElement('div'); d.className = 'tb3d-sliders'; el.appendChild(d); return d; })()).appendChild(w);
  });
  if (!opts.noPlay) { const pb = btn('❚❚', 'Pause or play the animation', () => { playing = !playing; pb.textContent = playing ? '❚❚' : '▶'; }); }   // pages with their own transport hide this
  const lb = btn('Labels', 'Show or hide labels', () => {
    showLabels = !showLabels; lb.classList.toggle('on', showLabels);
    labels.forEach(o => { o.visible = showLabels; });
  });
  lb.classList.toggle('on', showLabels);
  btn('⟲', 'Reset the view', home);
  const hint = document.createElement('p');
  hint.className = 'tb3d-hint';
  hint.textContent = 'Drag to turn · scroll or pinch to zoom · tap a part';
  el.appendChild(hint);
  if (S.legend) {
    const lg = document.createElement('div');
    lg.className = 'tb3d-legend';
    lg.innerHTML = S.legend.map(([k, t]) => '<span><i style="background:#' + new THREE.Color(P.STATE[k] ? P.STATE[k].color : k).getHexString() + '"></i>' + t + '</span>').join('');
    el.appendChild(lg);
    S.legendEl = lg;
  }
  const info = document.createElement('div');
  info.className = 'tb3d-info';
  info.hidden = true;
  el.appendChild(info);

  // picking: tap a part to read about it
  const ray = new THREE.Raycaster();
  const ptr = new THREE.Vector2();
  let downAt = null;
  labelR.domElement.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; });
  labelR.domElement.addEventListener('pointerup', e => {
    if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return;
    const r = labelR.domElement.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(picks, false)[0];
    const id = hit && hit.object.userData.pick;
    if (S.onPick) { if (id) S.onPick(id); return; }   // scenes that own their clicks (test points, buttons)
    if (id && opts.onPick) opts.onPick(id);          // pages can follow taps too (the info card still shows)
    if (id && S.info && S.info[id]) {
      info.innerHTML = '<button type="button" class="x" aria-label="Close">×</button><h4>' + S.info[id][0] + '</h4><p>' + S.info[id][1] + '</p>';
      info.hidden = false;
      info.querySelector('.x').onclick = () => { info.hidden = true; };
      if (S.highlight) S.highlight(id);
    } else { info.hidden = true; if (S.highlight) S.highlight(null); }
  });

  const size = () => {
    const w = stage.clientWidth || 800;
    const h = stage.clientHeight || 500;
    renderer.setSize(w, h, false);
    labelR.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  size();
  new ResizeObserver(size).observe(stage);

  let visible = true;
  if ('IntersectionObserver' in window && !render) {
    new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { rootMargin: '120px' }).observe(el);
  }

  const clock = new THREE.Clock();
  let t = 0, alive = true;
  const frame = () => {
    const dt = Math.min(clock.getDelta(), 0.05);
    if (visible) {
      if (playing) { t += dt; if (S.update) S.update(dt, t); }
      controls.update();
      renderer.render(scene, camera);
      labelR.render(scene, camera);
    }
    if (!render && alive) requestAnimationFrame(frame);
  };
  if (render) {
    // advance the animation to a representative moment, then draw once
    const steps = opts.steps || 90;
    for (let i = 0; i < steps; i++) { t += 1 / 30; if (S.update) S.update(1 / 30, t); }
    if (opts.mode && S.setMode) S.setMode(opts.mode);
    if (S.settle) S.settle();
    for (let i = 0; i < 30; i++) { t += 1 / 30; if (S.update) S.update(1 / 30, t); }
    controls.update();
    renderer.render(scene, camera);
    labelR.render(scene, camera);
  } else {
    requestAnimationFrame(frame);
  }
  // destroy: stop the loop and give the WebGL context back, for pages that swap scenes in one box
  const destroy = () => {
    alive = false;
    scene.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    renderer.dispose(); renderer.forceContextLoss();
    el.innerHTML = '';
  };
  // page-driven mode change that keeps the toolbar in step
  const setMode = id => { if (S.setMode) S.setMode(id); modeBtns.forEach(x => x.classList.toggle('on', x.dataset.id === id)); };
  return { scene, camera, renderer, S, destroy, setMode };
}

// Page hook: every <img data-scene="name"> becomes a live 3D figure when WebGL works.
export function upgradePage(root = document) {
  const ok = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } })();
  if (!ok) return;
  root.querySelectorAll('img[data-scene]').forEach(img => {
    const box = document.createElement('div');
    box.className = 'tb3d-host';
    box.style.setProperty('--poster', 'url("' + img.getAttribute('src') + '")');
    img.replaceWith(box);
    const go = () => mount(box, img.dataset.scene, { mode: img.dataset.mode }).catch(err => { console.error(err); box.replaceWith(img); });
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); go(); } }, { rootMargin: '400px' });
      io.observe(box);
    } else go();
  });
}
