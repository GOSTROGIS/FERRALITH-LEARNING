/* Shape Canvas: a watch-only demonstration, for the copy published on ferralith.com. Loaded only in that copy
   (tools/deploy_demo.sh). It runs through every shape in the library, one after another, forever:
   places the shape, changes its sizes, turns and unfolds the solids, and plays one calculation on the calculator,
   with a short caption for each step. It takes no input and keeps nothing between visits. */
(function () {
  'use strict';
  var SC = window.SC, E = window.Shapes;
  if (!SC || !E || !SC.M || !SC.V) return;
  var M = SC.M, V = SC.V, RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var MODELS = ['ti30xa', 'el531xt', 'hp15c', 'ti30xiis', 'fx991esplusc', 'nspirecx2cas', 'hpprime'];
  document.body.classList.add('sc-demo');
  document.body.setAttribute('inert', '');
  /* labels a little larger, as when presenting, so they read in a small frame */
  var LS = 1.45, LS_MIN = 0.85;
  if (SC.S) SC.S.labelScale = LS;

  /* the demo's own pieces: a caption on the sheet and a card with the formula and the calculator keys */
  var wrap = document.getElementById('stage-wrap'), main = document.getElementById('main');
  var cap = document.createElement('div'); cap.className = 'dm-cap'; cap.setAttribute('aria-live', 'off');
  cap.innerHTML = '<p class="dm-name"></p><p class="dm-say"></p>';
  main.appendChild(cap);
  var card = document.createElement('div'); card.className = 'dm-card';
  card.innerHTML = '<div class="dm-idle"><p class="dm-brand">Shape Canvas</p><p>See a shape, change its sizes, and follow every calculation step by step, down to the keys on the calculator.</p></div><p class="dm-k">Formula</p><p class="dm-title"></p><div class="dm-lines"></div><p class="dm-k dm-on">On the <span class="dm-model"></span></p><div class="dm-chips"></div><div class="dm-screen"></div><div class="dm-calc"></div>';
  main.appendChild(card);
  function $(c) { return card.querySelector(c); }
  function say(name, text) { cap.querySelector('.dm-name').textContent = name || ''; cap.querySelector('.dm-say').textContent = text || ''; }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, RM ? Math.min(ms, 1800) : ms); }); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  function clearPage() {
    var objs = M.objs();
    objs.splice(0, objs.length);
    if (SC.I && SC.I.select) SC.I.select([]);
    M.emit('change', {});
    if (V.invalidate) V.invalidate();
    V.render();
  }
  function centre() { var r = V.rect(); return V.toWorld(r.left + r.width / 2, r.top + r.height / 2); }
  /* how many screen pixels the drawn labels reach past the edges of the sheet */
  function spill(r) {
    /* move overlapping labels apart first, as the app does on its next frame */
    if (SC.Lbl && SC.Lbl.spread) SC.Lbl.spread();
    var o = 0, ls = document.querySelectorAll('#layers svg.art g.dl'), m = 6;
    for (var i = 0; i < ls.length; i++) {
      var b = ls[i].getBoundingClientRect();
      if (!b.width) continue;
      o = Math.max(o, r.left + m - b.left, b.right - (r.right - m), r.top + m - b.top, b.bottom - (r.bottom - m));
    }
    return o;
  }
  /* fit the drawings themselves, with room around them for the labels (fitting to the labels too would shrink the
     drawing as the labels keep their size on screen) */
  function fit() {
    try {
      var b = [Infinity, Infinity, -Infinity, -Infinity];
      M.objs().forEach(function (o) { var x = V.objBox(o); if (x && isFinite(x[0])) b = [Math.min(b[0], x[0]), Math.min(b[1], x[1]), Math.max(b[2], x[2]), Math.max(b[3], x[3])]; });
      var r = V.rect(), pad = Math.max(48, Math.min(r.width, r.height) * 0.16);
      if (r.width < 60 || r.height < 60) return;
      if (!isFinite(b[0])) { V.fit(); return; }
      /* labels keep their size on screen, so measure how far they spill past the sheet and fit again with that much
         more room (twice at most) */
      for (var pass = 0; pass < 3; pass++) {
        V.fitTo(b, pad);
        /* draw the labels at the new zoom now, not after the app's short redraw delay */
        if (V.invalidate) V.invalidate();
        V.render();
        var over = spill(r);
        if (over < 1) break;
        pad = Math.min(pad + over + 8, Math.min(r.width, r.height) * 0.4);
      }
      /* still no room on a small sheet: draw the labels a little smaller */
      while (SC.S && spill(r) > 2 && SC.S.labelScale > LS_MIN) {
        SC.S.labelScale = Math.max(LS_MIN, SC.S.labelScale - 0.15);
        if (V.invalidate) V.invalidate();
        V.render();
      }
    } catch (e) { /* keep the view */ }
  }

  /* a few sizes on the way from the starting sizes to a new set, applied in small steps */
  function tween(o, to, ms) {
    var from = {}, k, keys = Object.keys(to), steps = RM ? 1 : Math.max(6, Math.round(ms / 90)), i = 0;
    for (k in o.params) from[k] = o.params[k];
    var ints = {};
    (E.info(o.shape).params || []).forEach(function (q) { if (q.int) ints[q.k] = true; });
    return new Promise(function (res) {
      function step() {
        i++;
        var t = i / steps, e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, p = {};
        keys.forEach(function (k) { var v = from[k] + (to[k] - from[k]) * e; p[k] = ints[k] ? Math.round(v) : Math.round(v * 10) / 10; });
        if (!E.validate(o.shape, p, o.ao)) M.setParams(o, p);
        /* keep the drawing filling the frame as it grows or shrinks */
        fit();
        if (i >= steps) return res();
        setTimeout(step, ms / steps);
      }
      step();
    });
  }
  /* sizes that make a shape worth watching: no angle under 12 degrees, no side more than six times another */
  function pleasant(id, p, ao) {
    try {
      var defs = (E.info(id).params || []), lens = [];
      for (var i = 0; i < defs.length; i++) {
        var q = defs[i], v = p[q.k];
        if (q.angle) { if (v < 12) return false; } else if (!q.int && v > 0) lens.push(v);
      }
      if (lens.length > 1 && Math.max.apply(null, lens) > 6 * Math.min.apply(null, lens)) return false;
      var items = M.calcFull(id, p, ao).items || [];
      for (var j = 0; j < items.length; j++) {
        var it = items[j];
        if (/^ang/.test(it.key) && it.key !== 'angsum' && isFinite(it.value) && it.value < 12) return false;
      }
      return true;
    } catch (e) { return true; }
  }
  function newSizes(id, ao) {
    var fallback = null;
    for (var n = 0; n < 60; n++) {
      var p = E.random(id, 'tenth');
      if (E.validate(id, p, ao)) continue;
      if (pleasant(id, p, ao)) return p;
      if (!fallback) fallback = p;
    }
    return fallback;
  }
  function turn(o, ms) {
    var steps = RM ? 1 : Math.round(ms / 60), i = 0, y0 = o.yaw || -32;
    return new Promise(function (res) {
      function step() {
        i++; o.yaw = y0 + 70 * i / steps;
        if (V.invalidate) V.invalidate(o.id);
        V.render();
        if (i % 4 === 0 || i >= steps) fit();
        if (i >= steps) return res();
        setTimeout(step, 60);
      }
      step();
    });
  }

  /* one formula to show: a law of sines or cosines row now and then, otherwise area, volume or another main size */
  var turnLaw = 0;
  function pick(o) {
    var laws = SC.Laws ? SC.Laws.items(o) : [], full = M.calcFull(o.shape, o.params, o.ao).items;
    /* short enough to follow key by key in the card */
    var keyed = function (it) { var q = it && it.lines && SC.Calc.seqFor(it.lines, it.value); return q && q.split(/\s+/).length <= 18; };
    if (laws.length && (turnLaw++ % 2 === 0)) { var l = laws.filter(keyed)[0]; if (l) return { it: l, law: true }; }
    var pref = ['V', 'A', 'SA', 'L', 'c', 'R', 'T', 'P'];
    for (var i = 0; i < pref.length; i++) { var f = full.filter(function (x) { return x.key === pref[i] && keyed(x); })[0]; if (f) return { it: f }; }
    var any = full.filter(keyed)[0];
    return any ? { it: any } : null;
  }
  function showFormula(f) {
    $('.dm-title').textContent = f.it.name;
    $('.dm-lines').innerHTML = f.it.lines.map(function (l, i) { return '<p class="dm-l' + (i === f.it.lines.length - 1 ? ' dm-ans' : '') + '">' + esc(l) + '</p>'; }).join('');
    $('.dm-chips').innerHTML = ''; $('.dm-screen').innerHTML = '';
    card.classList.remove('dm-keys');
    card.classList.add('dm-show');
    document.body.classList.add('dm-formula');
    refit();
  }
  /* the sheet changes size when the card comes and goes on a narrow screen: fit the drawing to it again */
  function refit() { window.dispatchEvent(new Event('resize')); setTimeout(fit, 60); }
  /* the app's own calculator, moved into the card and scaled to the room left under the formula */
  function calcPop() { return document.getElementById('ti-pop'); }
  function fitCalc() {
    var pop = calcPop(), slot = $('.dm-calc');
    if (!pop || !slot || pop.parentNode !== slot) return;
    pop.style.transform = 'none';
    var w = pop.offsetWidth, h = pop.offsetHeight;
    if (!w || !h) return;
    var cr = card.getBoundingClientRect(), sr = slot.getBoundingClientRect(), cs = getComputedStyle(card);
    var aw = card.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    var ah = cr.bottom - sr.top - parseFloat(cs.paddingBottom);
    var k = Math.max(0.2, Math.min(aw / w, ah / h, 1.2));
    pop.style.transform = 'scale(' + k + ')';
    slot.style.height = Math.ceil(h * k) + 'px';
    pop.style.marginLeft = Math.max(0, (aw - w * k) / 2) + 'px';
  }
  function calcAway() {
    var pop = calcPop();
    document.body.classList.remove('dm-calc-on');
    card.classList.remove('dm-calc-on');
    if (!pop) return;
    try { SC.Calc.stop(); } catch (e) { /* nothing playing */ }
    pop.hidden = true;
  }
  function playOnCalc(seq) {
    if (!window.CalcKit || !window.CalcKit.play) return null;
    try { if (window.CalcKit.mount) window.CalcKit.mount(); } catch (e) { return null; }
    var pop = calcPop(), slot = $('.dm-calc');
    if (!pop || !slot) return null;
    if (pop.parentNode !== slot) slot.appendChild(pop);
    try { if (window.TICalc) { window.TICalc.setJog(false); window.TICalc.setSpeed(2); } } catch (e) { /* defaults */ }
    card.classList.add('dm-calc-on');
    document.body.classList.add('dm-calc-on');
    return new Promise(function (res) {
      var done = false, end = function () { if (!done) { done = true; res(); } };
      try { window.CalcKit.play(seq, { onDone: end, onStop: end }); } catch (e) { end(); return; }
      pop.hidden = false;
      fitCalc(); setTimeout(fitCalc, 80);
      refit();
      /* never wait for ever on a run that does not report back */
      setTimeout(end, 30000);
    });
  }
  function playKeys(seq, ms) {
    var box = $('.dm-chips');
    SC.Calc.renderChips(box, seq);
    $('.dm-model').textContent = SC.Calc.name();
    card.classList.add('dm-keys');
    refit();
    var chips = Array.prototype.slice.call(box.querySelectorAll('kbd, .tk, .chip, button, span[class*="tk"]'));
    if (!chips.length) chips = Array.prototype.slice.call(box.children);
    chips.forEach(function (c) { c.classList.add('dm-dim'); });
    var i = 0, per = RM ? 0 : Math.max(120, Math.min(380, ms / Math.max(1, chips.length)));
    return new Promise(function (res) {
      function step() {
        if (i > 0) chips[i - 1].classList.remove('dm-hot');
        if (i >= chips.length) { $('.dm-screen').innerHTML = SC.Calc.screenHtml(seq); refit(); return res(); }
        chips[i].classList.remove('dm-dim'); chips[i].classList.add('dm-hot');
        i++; setTimeout(step, per);
      }
      if (RM) { chips.forEach(function (c) { c.classList.remove('dm-dim'); }); i = chips.length; }
      step();
    });
  }

  async function show(info, n) {
    calcAway();
    clearPage();
    if (SC.S) SC.S.labelScale = LS;
    card.classList.remove('dm-show');
    if (document.body.classList.contains('dm-formula')) { document.body.classList.remove('dm-formula'); window.dispatchEvent(new Event('resize')); }
    try { SC.Calc.setModel(MODELS[n % MODELS.length]); } catch (e) { /* the calculator stays */ }
    var w = centre(), o = M.addShape(info.id, w[0], w[1]);
    V.render(); fit();
    var solid = info.kind !== 'flat';
    say(info.name, solid ? 'A solid, drawn in 3D with its sizes on it.' : 'Each size is drawn on the shape and labelled.');
    await wait(2200);
    var to = newSizes(info.id, o.ao);
    if (to) {
      say(info.name, 'Change a size and every worked-out size follows.');
      await tween(o, to, 2400); await wait(120); fit(); await wait(800);
    }
    if (solid) {
      say(info.name, 'Turn the 3D view to see the solid from any side.');
      await turn(o, 2400);
      if (info.hasNet) {
        say(info.name, 'Unfold it to the flat pattern, laid out the way it is cut from sheet.');
        try { M.unfold(o); V.render(); } catch (e) { /* no net */ }
        await wait(150); fit();
        await wait(2700);
      }
    }
    var f = pick(o);
    if (f) {
      showFormula(f);
      say(info.name, f.law ? 'The law of sines and cosines finds the same sizes another way.' : 'Every formula shows the numbers put in and the answer.');
      await wait(2600);
      var seq = SC.Calc.seqFor(f.it.lines, f.it.value);
      say(info.name, 'The keys to press on the ' + SC.Calc.name() + ', played one at a time.');
      $('.dm-model').textContent = SC.Calc.name();
      card.classList.add('dm-keys');
      var run = playOnCalc(seq);
      if (run) await run; else await playKeys(seq, 3200);
      await wait(2200);
    }
  }
  async function loop() {
    var list = E.list().filter(function (s) { return !s.added; });
    for (var n = 0; ; n = (n + 1) % list.length) {
      try { await show(list[n], n); } catch (e) { await wait(500); }
    }
  }
  window.addEventListener('resize', function () { setTimeout(fitCalc, 30); });
  /* start once the app has drawn its first page */
  setTimeout(loop, 600);
})();
