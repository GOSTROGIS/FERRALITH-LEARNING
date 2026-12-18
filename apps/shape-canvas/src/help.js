/* Shape Canvas: Help, opened from the Menu or with the ? key. Short explanations of each part of the app and the
   keyboard shortcuts the app has. An accessible dialog: focus stays inside, Escape or Close shuts it, and focus goes
   back to where it was. tools/rebrand.py adds the Menu item. */
(function () {
  'use strict';
  var SC = window.SC;
  if (!SC) return;
  var calc = function () { try { return SC.Calc.name(); } catch (e) { return 'the calculator'; } };
  function sec(t, items) { return '<section><h3>' + t + '</h3><ul>' + items.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></section>'; }
  function keys(rows) {
    return '<table class="fhelp-keys"><tbody>' + rows.map(function (r) {
      return '<tr><th scope="row">' + r[0].split(' / ').map(function (k) { return k.split(' + ').map(function (p) { return '<kbd>' + p + '</kbd>'; }).join(' + '); }).join(' or ') + '</th><td>' + r[1] + '</td></tr>';
    }).join('') + '</tbody></table>';
  }
  function body() {
    return '<p class="fhelp-lead">Shape Canvas helps you see a shape, change its sizes and follow every calculation step by step.</p>' +
      sec('Shapes', ['Drag a shape from the library onto the sheet, or select it and press Enter to place it in the middle. A new shape goes beside the ones already there.',
        'Search the library by name.',
        'Drag a yellow handle to change that size. Drag the white square to scale all the sizes together.']) +
      sec('Sizes', ['The Sizes tab lists the sizes you set. Type a number, a fraction such as 3 1/2, or a value with units such as 2 ft 6 in.',
        'Worked-out sizes follow every change. Press Edit beside one, type the value you want, and the shape works back to the size that gives it.',
        'Click a size label on the drawing to type a new value.']) +
      sec('Formulas', ['The Formulas tab shows each calculation: the formula, the numbers put in, and the answer.',
        'Underlined words explain themselves and light up the part of the drawing they mean.',
        'Under each calculation are the keys to press on ' + calc() + '. Run on calculator plays them on the calculator so you can follow along.',
        'Shapes with a triangle in them have a Law of sines and cosines group, so you can see the same sizes found another way.']) +
      sec('3D and flat patterns', ['A solid shows a 3D view you can turn. Drag it to look around.',
        'Unfold to net lays the solid out flat, the way it is cut from sheet before it is formed.']) +
      sec('Labels and the Page tab', ['Labels stay the same size on screen as you zoom. Choose Small, Medium or Large on the Page tab.',
        'Main sizes only hides the worked-out labels and keeps the sizes you set.',
        'Inch sizes can show as decimals, to the nearest 1/16 or 1/32 inch, or in feet and inches.',
        'Snapping lines shapes up with each other and the grid. Hold Alt while dragging to place freely.']) +
      sec('Practice', ['Turn on Practice on the Page tab, then choose the values to hide on each shape\'s Sizes tab. Hidden values become blanks to fill in.',
        'A right answer turns green and a wrong one red, with a hint when the numbers show the mistake. Show the answers when you are done.']) +
      sec('Layers and pages', ['Layers let you keep parts of a drawing apart. New items go on the current layer. Hide or lock a layer on the Page tab.',
        'Add pages from the bottom bar. Each page keeps its own drawing.']) +
      sec('Notes and presenting', ['Pen, Highlight, Text, Text box and Callout add notes on top of the drawing. Erase removes them.',
        'Present shows the sheet full screen with larger labels. The arrow keys change pages. Escape ends it.']) +
      sec('Saving and export', ['Your drawing is kept in this browser between visits. Save the drawing as a file from the Menu to keep it or share it, and open it again the same way.',
        'Export the page as a picture (.png) or a drawing (.svg) from the Menu.']) +
      sec('Calculators', ['Choose the calculator at the top: Ferralith S-30, Ferralith S-50, Ferralith R-15 RPN, Ferralith S-32, Ferralith N-99, Ferralith G-2 CAS or Ferralith P-1 CAS. The key sequences change to match it.',
        'Open the calculator with its button at the bottom right. Speed, Jog and Hide operations change how a sequence plays.']) +
      '<section><h3>Keyboard shortcuts</h3>' + keys([
        ['?', 'Open this help'],
        ['V', 'Select'], ['H', 'Pan'], ['P', 'Pen'], ['M', 'Highlight'], ['T', 'Text'], ['B', 'Text box'], ['K', 'Callout'], ['E', 'Erase'],
        ['Space + drag', 'Pan while any tool is chosen'],
        ['+ / =', 'Zoom in'], ['-', 'Zoom out'], ['0', 'Zoom to 100%'], ['F', 'Fit everything in view'], ['G', 'Grid on or off'],
        ['Tab', 'Move between shapes'], ['Enter', 'Open the sizes of the selected shape'],
        ['Arrow keys', 'Move the selection (hold Shift for bigger steps)'], ['[ / ]', 'Turn the selection 15°'],
        ['Delete / Backspace', 'Remove the selection'],
        ['Ctrl + Z', 'Undo'], ['Ctrl + Shift + Z / Ctrl + Y', 'Redo'], ['Ctrl + D', 'Duplicate'], ['Ctrl + A', 'Select everything on the page'],
        ['Ctrl + C', 'Copy'], ['Ctrl + X', 'Cut'], ['Ctrl + V', 'Paste'], ['Ctrl + G', 'Group'], ['Ctrl + Shift + G', 'Ungroup'],
        ['Shift + F10', 'Open the menu for the selection'], ['Page Up / Page Down', 'Previous or next page'], ['Escape', 'Close, stop the tool, or clear the selection']
      ]) + '<p class="fhelp-note">On a Mac, use Cmd in place of Ctrl.</p></section>';
  }
  var dlg = null, back = null;
  function focusables() { return Array.prototype.slice.call(dlg.querySelectorAll('button, [href], input, select, [tabindex]:not([tabindex="-1"])')).filter(function (el) { return !el.disabled && el.offsetParent !== null; }); }
  function close() {
    if (!dlg) return;
    dlg.remove(); dlg = null;
    if (back && back.focus && document.contains(back)) back.focus({ preventScroll: true });
  }
  function open() {
    if (dlg) return;
    back = document.activeElement;
    /* opened from the Menu: the item goes away with the Menu, so focus goes back to the Menu button */
    if (back && back.closest && back.closest('#menu')) back = document.getElementById('btn-menu');
    var mn = document.getElementById('menu'), mb = document.getElementById('btn-menu');
    if (mn && !mn.hidden) { mn.hidden = true; if (mb) mb.setAttribute('aria-expanded', 'false'); }
    dlg = document.createElement('div');
    dlg.className = 'fhelp-scrim';
    dlg.innerHTML = '<div class="fhelp-dlg" role="dialog" aria-modal="true" aria-labelledby="fhelp-title"><div class="fhelp-head"><h2 id="fhelp-title">Help</h2>' +
      '<button type="button" class="fhelp-x" aria-label="Close help">×</button></div><div class="fhelp-body" tabindex="0">' + body() + '</div></div>';
    document.body.appendChild(dlg);
    dlg.addEventListener('click', function (e) { if (e.target === dlg || (e.target.closest && e.target.closest('.fhelp-x'))) close(); });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
      if (e.key !== 'Tab') return;
      var f = focusables();
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    });
    /* keys typed while help is open stay with help */
    dlg.addEventListener('keydown', function (e) { if (e.key !== 'Tab') e.stopPropagation(); });
    dlg.querySelector('.fhelp-x').focus();
  }
  function typing(el) { return el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)); }
  window.addEventListener('keydown', function (e) {
    if (e.key !== '?' || e.ctrlKey || e.metaKey || e.altKey || dlg || typing(e.target)) return;
    var pop = document.getElementById('ti-pop');
    if (pop && pop.contains(e.target)) return;
    e.preventDefault(); open();
  }, true);
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-help]')) { e.preventDefault(); open(); } });
  SC.Help = { open: open, close: close, isOpen: function () { return !!dlg; } };
})();
