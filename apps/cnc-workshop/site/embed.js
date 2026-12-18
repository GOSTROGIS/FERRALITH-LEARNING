/*
 * Demonstration and deep-link modes.
 *   ?embed=1&playlist=mill        runs every mill project in order, then starts again (also lathe, all)
 *   ?embed=1&playlist=CNC-221,…   runs the listed projects in turn
 *   ?project=CNC-305              opens the app with that project in the teaching view
 * A demonstration is watch-only: the machine view takes no pointer input and nothing can be opened.
 * Where in the sequence it starts depends on the clock, so the sequence moves on over time.
 * It pauses whenever it is scrolled out of view or its tab is hidden. With reduced motion requested,
 * it shows each finished part in turn instead of animating the cut.
 * A demonstration-only copy sets window.CNC_DEMO_ONLY before this script and never shows the app.
 */
(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  const T = window.Trainer, projects = window.CNC_PROJECTS || [];
  const byId = id => projects.find(p => p.id === id);
  const demoOnly = window.CNC_DEMO_ONLY === true;

  if (params.get('embed') !== '1' && !demoOnly) {
    const p = byId(params.get('project') || '');
    const picker = document.getElementById('training-projects');
    if (p && picker) { picker.value = p.id; picker.dispatchEvent(new Event('change')); }
    return;
  }

  const want = (params.get('playlist') || params.get('project') || (demoOnly ? 'all' : '')).trim();
  const ordered = projects.slice().sort((a, b) => a.id.localeCompare(b.id));
  const list = ['mill', 'lathe'].includes(want) ? ordered.filter(p => p.machine === want)
    : want === 'all' ? ordered
    : want.split(',').map(s => byId(s.trim())).filter(Boolean);
  if (!list.length || !T) return;

  document.body.classList.add('embed');
  document.querySelectorAll('dialog[open]').forEach(d => d.close());
  const cap = document.createElement('div');
  cap.className = 'embed-cap';
  cap.innerHTML = '<p class="embed-machine"></p><p class="embed-title"></p><p class="embed-op"></p>';
  document.body.append(cap);
  const $ = s => cap.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SECONDS_PER_PROJECT = 25;

  let k = Math.floor(Date.now() / (SECONDS_PER_PROJECT * 1000)) % list.length - 1;
  let p = null, speed = 1, hold = 0, visible = true, last = 0, opKey = '';
  function next() {
    k = (k + 1) % list.length; p = list[k];
    T.loadTrainingProject(Object.assign({}, p, { showToolpath: false }));
    T.manualPlayback(true);
    const s = T.trainingSnapshot();
    speed = Math.min(200, Math.max(4, (s.total || 60) / SECONDS_PER_PROJECT));
    hold = 0; opKey = '';
    $('.embed-machine').textContent = p.id + ' · ' + (p.machine === 'mill' ? 'Mill' : 'Lathe') + (p.material ? ' · ' + p.material.name : '');
    $('.embed-title').textContent = p.title;
    $('.embed-op').textContent = '';
    if (reduce) finishNow();
    else T.trainingView('demo');
  }
  function finishNow() {
    let s = T.trainingSnapshot(), guard = 0;
    while (!s.finished && !s.alarm && guard++ < 400) s = T.advanceTraining(3600, 0);
    T.trainingView(p.machine === 'lathe' ? 'finished' : 'demo');
    $('.embed-op').textContent = 'Finished part';
  }
  function showOperation(s) {
    const m = /^\s*N\s*(\d+)\b/i.exec(s.activeBlock || '');
    if (!m || !p.operations) return;
    const n = +m[1], op = p.operations.find(o => n >= o.startN && n <= o.endN);
    if (!op || op.id === opKey) return;
    opKey = op.id;
    $('.embed-op').textContent = op.title;
  }
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.25, (now - last) / 1000); last = now;
    if (!visible || document.hidden || !p) return;
    if (reduce) { hold += dt; if (hold > 8) next(); return; }
    const s = T.trainingSnapshot();
    if (s.finished || s.alarm) {
      if (hold === 0) { T.trainingView(p.machine === 'lathe' ? 'finished' : 'demo'); $('.embed-op').textContent = 'Finished part'; }
      hold += dt;
      if (hold > 3.5) next();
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
