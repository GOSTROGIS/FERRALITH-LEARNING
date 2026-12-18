/*
 * Embed and deep-link modes.
 *   ?embed=1&playlist=CNC-221,CNC-246   runs the listed projects in turn, machine view only, looping
 *   ?project=CNC-305                     opens the app with that project in the teaching view
 * An embedded run pauses whenever it is scrolled out of view or its tab is hidden. With reduced motion
 * requested, it shows each finished part instead of animating the cut.
 */
(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  const T = window.Trainer, projects = window.CNC_PROJECTS || [];
  const byId = id => projects.find(p => p.id === id);

  if (params.get('embed') !== '1') {
    const p = byId(params.get('project') || '');
    const picker = document.getElementById('training-projects');
    if (p && picker) { picker.value = p.id; picker.dispatchEvent(new Event('change')); }
    return;
  }

  const list = (params.get('playlist') || params.get('project') || '').split(',').map(s => byId(s.trim())).filter(Boolean);
  if (!list.length || !T) return;
  document.body.classList.add('embed');
  document.querySelectorAll('dialog[open]').forEach(d => d.close());

  const cap = document.createElement('div');
  cap.className = 'embed-cap';
  cap.innerHTML = '<p class="embed-machine"></p><p class="embed-title"></p><p class="embed-op"></p>' +
    '<a class="embed-open" target="_blank" rel="noopener">Open in the CNC workshop</a>';
  document.body.append(cap);
  const $ = s => cap.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let k = -1, p = null, speed = 1, hold = 0, visible = true, last = 0, opKey = '';
  function next() {
    k = (k + 1) % list.length; p = list[k];
    T.loadTrainingProject(Object.assign({}, p, { showToolpath: false }));
    T.manualPlayback(true);
    const s = T.trainingSnapshot();
    speed = Math.min(150, Math.max(4, (s.total || 60) / 35));
    hold = 0; opKey = '';
    $('.embed-machine').textContent = (p.machine === 'mill' ? 'Mill' : 'Lathe') + ' · ' + p.id;
    $('.embed-title').textContent = p.title;
    $('.embed-op').textContent = '';
    $('.embed-open').href = 'index.html?project=' + encodeURIComponent(p.id);
    if (reduce) { finishNow(); }
    else T.trainingView(p.operations && p.operations[0] && p.operations[0].view !== 'iso' ? p.operations[0].view : 'part');
  }
  function finishNow() {
    let s = T.trainingSnapshot(), guard = 0;
    while (!s.finished && !s.alarm && guard++ < 400) s = T.advanceTraining(3600, 0);
    T.trainingView('finished');
    $('.embed-op').textContent = 'Finished part';
  }
  function showOperation(s) {
    const m = /^\s*N\s*(\d+)\b/i.exec(s.activeBlock || '');
    if (!m || !p.operations) return;
    const n = +m[1], op = p.operations.find(o => n >= o.startN && n <= o.endN);
    if (!op || op.id === opKey) return;
    opKey = op.id;
    $('.embed-op').textContent = op.title;
    if (op.view && op.view !== 'iso') T.trainingView(op.view);
  }
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.25, (now - last) / 1000); last = now;
    if (!visible || document.hidden || !p) return;
    if (reduce) { hold += dt; if (hold > 8) next(); return; }
    const s = T.trainingSnapshot();
    if (s.finished || s.alarm) {
      if (hold === 0) { T.trainingView('finished'); $('.embed-op').textContent = 'Finished part'; }
      hold += dt;
      if (hold > 4) next();
      return;
    }
    showOperation(T.advanceTraining(Math.min(3600, dt * speed), dt));
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(e => { visible = e.some(x => x.isIntersecting); }).observe(document.getElementById('viewport'));
  }
  window.dispatchEvent(new Event('resize'));
  next();
  requestAnimationFrame(t => { last = t; requestAnimationFrame(frame); });
})();
