/* Shape Canvas on touch screens: help text that says tap instead of click and drag,
   and the tool row's fade dropped once it is scrolled to the end. */
(function () {
  'use strict';
  var W = window, D = document;
  var touch = W.matchMedia && W.matchMedia('(pointer: coarse)').matches;

  var tools = D.querySelector('#bar .tools');
  if (tools) {
    var edge = function () { tools.classList.toggle('at-end', tools.scrollLeft + tools.clientWidth >= tools.scrollWidth - 4); };
    tools.addEventListener('scroll', edge, { passive: true });
    W.addEventListener('resize', edge);
    edge();
  }
  if (!touch) return;

  var SWAPS = [
    [/Drag a shape from the library\./g, 'Tap Shapes, then tap a shape to place it.'],
    [/Drag a shape onto the sheet, or select it and press Enter to place it in the middle\./g, 'Tap a shape to place it in the middle of the sheet, or drag it onto the sheet.'],
    [/\b([Cc])lick a size label/g, function (m, c) { return (c === 'C' ? 'T' : 't') + 'ap a size label'; }],
    [/\b([Cc])lick a value/g, function (m, c) { return (c === 'C' ? 'T' : 't') + 'ap a value'; }]
  ];
  function adapt(el) {
    if (!el) return;
    var t = el.textContent, n = t;
    SWAPS.forEach(function (s) { n = n.replace(s[0], s[1]); });
    if (n !== t && el.children.length === 0) el.textContent = n;
  }
  var hint = D.getElementById('hint');
  adapt(hint);
  adapt(D.querySelector('.lib-hint'));
  if (hint && W.MutationObserver) {
    new W.MutationObserver(function () { adapt(hint); }).observe(hint, { childList: true, characterData: true, subtree: true });
  }
})();
