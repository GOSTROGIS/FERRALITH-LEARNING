/* Shape Canvas inside the App Store and Google Play apps (Capacitor). Loaded first, in the native copy only.
   1. Saving and exports: the page saves with a download link, which a native web view ignores. A click on such a
      link writes the file to the app's cache and opens the system share sheet (Save to Files, Drive, Mail and so on).
   2. Drawings: the page keeps them in web storage, which the system can clear. Every change is also written to
      storage-backup.json in the app's own data folder, and restored from there if web storage comes back empty.
   3. Presenter mode: the status bar hides while presenting, since element fullscreen is limited on iPhone. */
(function () {
  'use strict';
  var Cap = window.Capacitor;
  if (!Cap || !Cap.isNativePlatform || !Cap.isNativePlatform()) return;
  var P = Cap.Plugins, FS = P.Filesystem, SH = P.Share, SB = P.StatusBar;
  var BACKUP = 'storage-backup.json', MARK = 'ferralith-native-restored';

  /* ---------- 1. saving and exports ---------- */
  function toBase64(blob) {
    return new Promise(function (ok, bad) {
      var r = new FileReader();
      r.onload = function () { ok(String(r.result).split(',')[1] || ''); };
      r.onerror = function () { bad(r.error); };
      r.readAsDataURL(blob);
    });
  }
  function shareFile(name, href) {
    return fetch(href).then(function (res) { return res.blob(); }).then(toBase64).then(function (b64) {
      return FS.writeFile({ path: name, data: b64, directory: 'CACHE' });
    }).then(function (w) {
      return SH.share({ title: name, files: [w.uri], dialogTitle: 'Save or send ' + name });
    }).catch(function (e) {
      if (e && /cancel/i.test(String(e.message || e))) return;
      console.warn('Shape Canvas: could not save ' + name, e);
    });
  }
  var nativeClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    var href = this.getAttribute('href') || '';
    if (this.hasAttribute('download') && /^(blob:|data:)/.test(href)) { shareFile(this.getAttribute('download') || 'shape-canvas', href); return; }
    return nativeClick.apply(this, arguments);
  };

  /* ---------- 2. drawings mirrored to the app's data folder ---------- */
  var ls = window.localStorage, timer = 0;
  function snapshot() {
    var o = {};
    for (var i = 0; i < ls.length; i++) { var k = ls.key(i); if (k !== MARK) o[k] = ls.getItem(k); }
    return o;
  }
  function backup() {
    clearTimeout(timer);
    timer = setTimeout(function () {
      FS.writeFile({ path: BACKUP, data: JSON.stringify(snapshot()), directory: 'DATA', encoding: 'utf8' })
        .catch(function (e) { console.warn('Shape Canvas: backup not written', e); });
    }, 800);
  }
  ['setItem', 'removeItem', 'clear'].forEach(function (fn) {
    var orig = Storage.prototype[fn];
    Storage.prototype[fn] = function () { var r = orig.apply(this, arguments); if (this === ls) backup(); return r; };
  });
  // web storage empty but a backup exists: put it back and reload once so the page starts with it
  var keys = Object.keys(snapshot());
  if (!keys.length && !sessionStorage.getItem(MARK)) {
    FS.readFile({ path: BACKUP, directory: 'DATA', encoding: 'utf8' }).then(function (r) {
      var o = JSON.parse(r.data || '{}'), n = 0;
      Object.keys(o).forEach(function (k) { ls.setItem(k, o[k]); n++; });
      sessionStorage.setItem(MARK, '1');
      if (n) location.reload();
    }).catch(function () { /* no backup yet: first run */ });
  }
  window.addEventListener('pagehide', function () { clearTimeout(timer); backup(); });

  /* ---------- 3. presenter mode hides the status bar ---------- */
  function watchPresenter() {
    if (!SB || !document.body) return;
    new MutationObserver(function () {
      var on = document.body.classList.contains('presenter');
      (on ? SB.hide() : SB.show()).catch(function () { /* not supported on this device */ });
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }
  if (document.body) watchPresenter(); else document.addEventListener('DOMContentLoaded', watchPresenter);
})();
