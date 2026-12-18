/* Shape Canvas: label size and spacing.
   - Labels keep one size on screen as you zoom in or out (in small steps, so the drawing is not redrawn on every
     frame of a zoom). They grow only when zoomed far out, as before, so a whole sheet stays readable.
   - A Label size setting (Small, Medium, Large) and a "Main sizes only" switch on the Page tab. Both are kept for
     this viewer in this browser.
   - Labels that would cover each other are moved apart, angle labels first, and joined to their place by a thin line.
   The canvas reads SC.Lbl.ls (label scale), SC.Lbl.derived (hide the worked-out labels) and SC.Lbl.pageSec
   (the Page tab section) through small hooks that tools/rebrand.py adds at build time. */
(function () {
  'use strict';
  var SC = window.SC;
  if (!SC) return;
  var KEY = 'ferralith-label-prefs', SIZES = { s: ['Small', 0.73], m: ['Medium', 0.87], l: ['Large', 1] };
  var prefs = { size: 'm', main: false };
  try { var saved = JSON.parse(localStorage.getItem(KEY) || 'null'); if (saved && SIZES[saved.size]) prefs.size = saved.size; if (saved) prefs.main = !!saved.main; } catch (e) { /* no storage: defaults */ }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch (e) { /* no storage */ } }

  /* label scale: the chosen size, kept steady on screen. Steps of 2^(1/8) (about 9%) keep redraws rare. */
  function ls(S) {
    if (S.fixLS) return S.fixLS;
    var z = S.z > 0 ? S.z : 1, q = Math.pow(2, Math.round(Math.log(1 / z) / Math.LN2 * 8) / 8);
    q = Math.max(0.3, Math.min(2.4, q));
    return Math.round(S.labelScale * SIZES[prefs.size][1] * q * 1000) / 1000;
  }
  /* worked-out labels: hidden with "Main sizes only", except while practising (blanks need them) */
  function derived(o) {
    if (!prefs.main) return undefined;
    if (SC.Pr && SC.Pr.practiceOn && SC.Pr.practiceOn(o)) return undefined;
    return 'hide';
  }
  function pageSec() {
    return '<div class="sec" data-lblsec><h3>Labels</h3><div class="row"><div class="seg" role="group" aria-label="Label size">' +
      Object.keys(SIZES).map(function (k) { return '<button type="button" data-lblsize="' + k + '" aria-pressed="' + (prefs.size === k) + '">' + SIZES[k][0] + '</button>'; }).join('') +
      '</div></div><label class="chk"><input type="checkbox" data-lblmain' + (prefs.main ? ' checked' : '') + '> Main sizes only (hide the worked-out labels)</label>' +
      '<p class="muted">Labels keep this size on screen as you zoom. Labels that would cover each other are moved apart and joined to their place by a thin line.</p></div>';
  }
  function redraw() {
    if (SC.V && SC.V.invalidate) SC.V.invalidate();
    if (SC.V && SC.V.render) SC.V.render();
    var sec = document.querySelector('[data-lblsec]');
    if (sec) {
      Array.prototype.forEach.call(sec.querySelectorAll('[data-lblsize]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lblsize') === prefs.size)); });
      var c = sec.querySelector('[data-lblmain]'); if (c) c.checked = prefs.main;
    }
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-lblsize]');
    if (!b) return;
    prefs.size = b.getAttribute('data-lblsize'); save(); redraw();
  });
  document.addEventListener('change', function (e) {
    if (!e.target.matches || !e.target.matches('[data-lblmain]')) return;
    prefs.main = e.target.checked; save(); redraw();
  });

  /* ---------- moving labels apart ---------- */
  var NS = 'http://www.w3.org/2000/svg', busy = false, queued = 0, obs = [];
  function hit(a, b, pad) { return a.left < b.right + pad && b.left < a.right + pad && a.top < b.bottom + pad && b.top < a.bottom + pad; }
  function shift(r, dx, dy) { return { left: r.left + dx, right: r.right + dx, top: r.top + dy, bottom: r.bottom + dy, width: r.width, height: r.height }; }
  /* every label on the page together, so the labels of two shapes side by side keep apart too */
  function spread(root) {
    Array.prototype.forEach.call(root.querySelectorAll('svg.art line.dl-lead'), function (l) { l.remove(); });
    var labs = Array.prototype.slice.call(root.querySelectorAll('svg.art g.dl'));
    labs.forEach(function (g) {
      if (g.hasAttribute('data-otr')) {
        var t = g.getAttribute('data-otr');
        if (t) g.setAttribute('transform', t); else g.removeAttribute('transform');
        g.removeAttribute('data-otr');
      }
    });
    if (labs.length < 2) return;
    /* the lengths stay where the drawing puts them, the angles give way */
    labs.sort(function (a, b) { return (a.getAttribute('data-ang') === '1') - (b.getAttribute('data-ang') === '1'); });
    var placed = [];
    labs.forEach(function (g) {
      var r = g.getBoundingClientRect();
      if (!r.width || !r.height) return;
      if (!placed.some(function (p) { return hit(r, p, 2); })) { placed.push(r); return; }
      var stepY = r.height + 3, stepX = r.width / 2 + 3, best = null;
      var tries = [];
      for (var ring = 1; ring <= 3; ring++) tries.push([0, -ring], [0, ring], [-ring, 0], [ring, 0], [-ring, -ring], [ring, -ring], [-ring, ring], [ring, ring]);
      for (var i = 0; i < tries.length && !best; i++) {
        var c = shift(r, tries[i][0] * stepX, tries[i][1] * stepY);
        if (!placed.some(function (p) { return hit(c, p, 2); })) best = [tries[i][0] * stepX, tries[i][1] * stepY, c];
      }
      if (!best) { placed.push(r); return; }
      /* screen offset to the label's own coordinates */
      var par = g.parentNode, m = par.getScreenCTM && par.getScreenCTM();
      if (!m) { placed.push(r); return; }
      var inv = m.inverse(), lx = inv.a * best[0] + inv.c * best[1], ly = inv.b * best[0] + inv.d * best[1];
      var old = g.getAttribute('transform') || '';
      g.setAttribute('data-otr', old);
      g.setAttribute('transform', 'translate(' + lx.toFixed(3) + ' ' + ly.toFixed(3) + ')' + (old ? ' ' + old : ''));
      placed.push(best[2]);
      /* the leader: from where the label was to the near edge of where it is now */
      var pt = function (x, y) { var p = new DOMPoint(x, y).matrixTransform(inv); return p; };
      var a = pt((r.left + r.right) / 2, (r.top + r.bottom) / 2), nb = best[2];
      var bx = Math.max(nb.left, Math.min(nb.right, (r.left + r.right) / 2)), by = Math.max(nb.top, Math.min(nb.bottom, (r.top + r.bottom) / 2));
      if (best[1] < 0) by = nb.bottom; else if (best[1] > 0) by = nb.top;
      if (!best[1]) bx = best[0] < 0 ? nb.right : nb.left;
      var b = pt(bx, by), line = document.createElementNS(NS, 'line'), w = Math.abs(inv.a) + Math.abs(inv.b);
      line.setAttribute('class', 'dl-lead');
      line.setAttribute('x1', a.x.toFixed(3)); line.setAttribute('y1', a.y.toFixed(3));
      line.setAttribute('x2', b.x.toFixed(3)); line.setAttribute('y2', b.y.toFixed(3));
      line.setAttribute('stroke', 'theme.steel'); line.setAttribute('stroke-width', (1.2 * w).toFixed(3));
      line.setAttribute('pointer-events', 'none');
      par.insertBefore(line, g);
    });
  }
  function pass() {
    queued = 0;
    var root = document.getElementById('layers');
    if (!root) return;
    busy = true;
    try { spread(root); } catch (e) { /* leave the labels as drawn */ }
    /* our own changes are not a reason to run again */
    obs.forEach(function (o) { o.takeRecords(); });
    busy = false;
  }
  function soon() { if (!busy && !queued) queued = requestAnimationFrame(pass); }
  function start() {
    var root = document.getElementById('layers');
    if (!root) return;
    var a = new MutationObserver(function () { soon(); });
    a.observe(root, { childList: true, subtree: true });
    obs.push(a);
    window.addEventListener('resize', soon);
    soon();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  SC.Lbl = { ls: ls, derived: derived, pageSec: pageSec, prefs: function () { return { size: prefs.size, main: prefs.main }; }, spread: pass };
})();
