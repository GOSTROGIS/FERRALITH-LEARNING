/* HVAC/R Lab: live A/C control circuit trainer.
   A small netlist solver works out what is energized and what a meter reads between any two test points. */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';

  const FAULTS = {
    none: { name: 'No fault', why: 'Everything checks out. With a cooling call the contactor pulls in and the compressor, condenser fan and indoor blower all run.' },
    pfuse: { name: 'Open transformer primary fuse', why: 'There is 240 V from L1 to L2, but 0 V from R to C. With no 24 V, nothing in the control circuit can work. Check the fuse on the transformer primary.' },
    ywire: { name: 'Broken Y wire to the condensing unit', why: 'The thermostat sends 24 V out on Y (Y at the thermostat to C reads 24 V), but Y at the unit to C reads 0 V. The break is in the wire between them.' },
    hps: { name: 'High-pressure switch open', why: 'There is 24 V across the high-pressure switch. A closed switch reads 0 V across it, an open one reads the full supply. Find out why it tripped (dirty condenser, failed fan, overcharge) before resetting.' },
    lps: { name: 'Low-pressure switch open', why: 'There is 24 V across the low-pressure switch, so it is open. That usually points to a low charge or a restriction. Check the charge with gauges.' },
    coil: { name: 'Open contactor coil', why: 'There is 24 V across the contactor coil, but it does not pull in. The coil winding is open. Confirm with an ohmmeter with the power off.' },
    pole: { name: 'Burned contactor contact on L1', why: 'The contactor pulls in, but there is 240 V across the L1 pole (L1 to T1). A closed contact reads 0 V across it. Replace the contactor.' }
  };

  const P = {   // test point positions
    L1: [60, 50], L2: [60, 110], T1: [300, 50], T2: [300, 110],
    R: [90, 300], C: [650, 300], Yt: [210, 300], Yu: [300, 300], A: [400, 300], B: [500, 300], Gt: [210, 390]
  };
  const NAMES = { L1: 'L1', L2: 'L2', T1: 'T1', T2: 'T2', R: 'R (24 V hot)', C: 'C (24 V common)', Yt: 'Y at thermostat', Yu: 'Y at unit', A: 'Between HPS and LPS', B: 'Coil terminal', Gt: 'G at thermostat' };

  let fault = 'none', call = 'off', lead = [];

  function solve() {
    let src = {};              // node -> potential label
    let contactor = false, xf = false, ifr = false;
    for (let pass = 0; pass < 4; pass++) {
      const parent = {};
      const find = n => { while (parent[n] && parent[n] !== n) n = parent[n]; return n; };
      const join = (a, b) => { const x = find(a), y = find(b); if (x !== y) parent[x] = y; };
      Object.keys(P).concat(['P1']).forEach(n => { parent[n] = n; });
      // closed paths
      if (fault !== 'pfuse') join('L1', 'P1');
      if (call !== 'off') { join('R', 'Gt'); }
      if (call === 'cool') join('R', 'Yt');
      if (fault !== 'ywire') join('Yt', 'Yu');
      if (fault !== 'hps') join('Yu', 'A');
      if (fault !== 'lps') join('A', 'B');
      if (contactor) { if (fault !== 'pole') join('L1', 'T1'); join('L2', 'T2'); }
      // sources
      const pot = {};
      pot[find('L1')] = 'L1'; pot[find('L2')] = 'L2';
      if (xf) { pot[find('R')] = 'R'; pot[find('C')] = 'C'; }
      // loads: [a, b, present]
      const loads = [['P1', 'L2', true], ['T1', 'T2', true], ['T1', 'T2', true], ['B', 'C', fault !== 'coil'], ['Gt', 'C', true]];
      for (let k = 0; k < 4; k++) loads.forEach(([a, b, ok]) => {
        if (!ok) return;
        const ga = find(a), gb = find(b);
        if (pot[ga] && !pot[gb]) pot[gb] = pot[ga];
        else if (pot[gb] && !pot[ga]) pot[ga] = pot[gb];
      });
      src = {};
      Object.keys(parent).forEach(n => { src[n] = pot[find(n)] || null; });
      xf = src.P1 === 'L1';
      const nc = fault !== 'coil' && src.B === 'R' && src.C === 'C';
      ifr = src.Gt === 'R' && src.C === 'C';
      if (nc === contactor && pass > 0) break;
      contactor = nc;
    }
    const comp = src.T1 === 'L1' && src.T2 === 'L2';
    return { v: src, contactor, comp, fan: comp, ifr };
  }
  function volts(s, a, b) {
    const pa = s.v[a], pb = s.v[b];
    const hv = x => x === 'L1' || x === 'L2', lv = x => x === 'R' || x === 'C';
    const sideA = ['L1', 'L2', 'T1', 'T2'].includes(a), sideB = ['L1', 'L2', 'T1', 'T2'].includes(b);
    if (sideA !== sideB) return 'No reading: these points are on separate circuits. The transformer isolates 240 V from 24 V.';
    if (!pa || !pb || pa === pb) return '0 V';
    if (hv(pa) && hv(pb)) return '240 V AC';
    if (lv(pa) && lv(pb)) return '24 V AC';
    return '0 V';
  }

  /* Drawing */
  const svg = document.getElementById('ckt');
  function s(tag, attrs, parent) { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); (parent || svg).appendChild(n); return n; }
  function txt(x, y, t, cls, anchor) { const n = s('text', { x, y, class: 't ' + (cls || ''), 'text-anchor': anchor || 'start' }); n.textContent = t; return n; }
  const W = {};   // wire segments keyed by node, for colouring
  function wire(node, d) { (W[node] = W[node] || []).push(s('path', { d, class: 'ck-w' })); }

  // line voltage
  txt(20, 24, '240 V line voltage', 'small b');
  wire('L1', 'M60 50H200'); wire('L2', 'M60 110H200');
  wire('L1', 'M120 50V96'); wire('L1', 'M120 124V132');
  s('path', { d: 'M120 96q8 7 0 14q-8 7 0 14', class: 'ck-w jump' });
  wire('P1', 'M120 150V160'); wire('L2', 'M150 110V160');
  const fuse = s('rect', { x: 113, y: 132, width: 14, height: 18, class: 'ck-fuse' });
  txt(108, 146, 'Fuse', 'small', 'end');
  s('rect', { x: 92, y: 160, width: 86, height: 40, rx: 4, class: 'ck-box' });
  txt(135, 185, 'Transformer', 'tiny', 'middle');
  txt(135, 196, '240 / 24 V', 'tiny', 'middle');
  // contactor poles
  s('rect', { x: 196, y: 30, width: 68, height: 100, rx: 6, class: 'ck-dash' });
  txt(230, 146, 'Contactor', 'small', 'middle');
  const pole1 = s('line', { x1: 210, y1: 50, x2: 250, y2: 40, class: 'ck-sw' });
  const pole2 = s('line', { x1: 210, y1: 110, x2: 250, y2: 100, class: 'ck-sw' });
  [[200, 50], [210, 50], [250, 50], [260, 50], [200, 110], [210, 110], [250, 110], [260, 110]].forEach(([x, y]) => s('circle', { cx: x, cy: y, r: 2.5, class: 'ck-dot' }));
  s('path', { d: 'M200 50H210M200 110H210', class: 'ck-w' });
  wire('T1', 'M250 50H660'); wire('T2', 'M250 110H660');
  // loads
  wire('T1', 'M380 50V62'); wire('T2', 'M380 98V110');
  const compC = s('circle', { cx: 380, cy: 80, r: 18, class: 'ck-load' }); txt(380, 85, 'COMP', 'tiny b', 'middle');
  wire('T1', 'M520 50V62'); wire('T2', 'M520 98V110');
  const fanC = s('circle', { cx: 520, cy: 80, r: 18, class: 'ck-load' }); txt(520, 85, 'OFM', 'tiny b', 'middle');
  txt(406, 84, 'Compressor', 'small'); txt(546, 84, 'Condenser fan', 'small');

  // 24 V control circuit
  txt(200, 252, '24 V control circuit', 'small b');
  wire('R', 'M120 200V230H90V390'); wire('C', 'M150 200V230H650V390');
  wire('R', 'M90 300H140'); wire('R', 'M90 390H140');
  const swY = s('line', { x1: 140, y1: 300, x2: 180, y2: 288, class: 'ck-sw' });
  const swG = s('line', { x1: 140, y1: 390, x2: 180, y2: 378, class: 'ck-sw' });
  s('rect', { x: 126, y: 268, width: 68, height: 140, rx: 6, class: 'ck-dash' });
  txt(160, 424, 'Thermostat', 'small', 'middle');
  wire('Yt', 'M180 300H210'); wire('Gt', 'M180 390H210');
  // Y wire to unit
  const yw = s('path', { d: 'M210 300H300', class: 'ck-w field' }); (W.Yt = W.Yt || []).push(yw);
  const ybreak = s('path', { d: 'M250 292l8 16', class: 'ck-break' });
  txt(255, 284, 'Field wire', 'tiny', 'middle');
  wire('Yu', 'M300 300H330');
  const hps = s('line', { x1: 330, y1: 300, x2: 370, y2: 300, class: 'ck-sw' }); txt(350, 322, 'HPS', 'small', 'middle');
  wire('A', 'M370 300H430');
  const lps = s('line', { x1: 430, y1: 300, x2: 470, y2: 300, class: 'ck-sw' }); txt(450, 322, 'LPS', 'small', 'middle');
  wire('B', 'M470 300H530');
  const coil = s('circle', { cx: 552, cy: 300, r: 18, class: 'ck-load' }); txt(552, 305, 'CC', 'tiny b', 'middle');
  txt(552, 336, 'Contactor coil', 'small', 'middle');
  wire('C', 'M570 300H650');
  wire('Gt', 'M210 390H530');
  const ifrC = s('circle', { cx: 552, cy: 390, r: 18, class: 'ck-load' }); txt(552, 395, 'IFR', 'tiny b', 'middle');
  txt(552, 426, 'Indoor fan relay', 'small', 'middle');
  wire('C', 'M570 390H650');
  [[330, 300], [370, 300], [430, 300], [470, 300], [140, 300], [180, 300], [140, 390], [180, 390]].forEach(([x, y]) => s('circle', { cx: x, cy: y, r: 2.5, class: 'ck-dot' }));
  // test points
  const TP = {};
  Object.entries(P).forEach(([k, [x, y]]) => {
    const g = s('g', { class: 'ck-tp', tabindex: '0', role: 'button', 'aria-label': 'Test point ' + NAMES[k] });
    s('circle', { cx: x, cy: y, r: 9 }, g);
    const lb = s('text', { x: x, y: y - 14, class: 't tiny b', 'text-anchor': 'middle' }, g); lb.textContent = k;
    g.addEventListener('click', () => probe(k));
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); probe(k); } });
    TP[k] = g;
  });

  const out = document.getElementById('ck-meter'), stat = document.getElementById('ck-status');
  // 3D panel: same solver, real parts. Test points in 3D call probe() just like the 2D ones.
  const webgl = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } })();
  const host = document.createElement('div'); host.className = 'tb3d-host lab3d ck3d';
  const flip = document.createElement('button'); flip.type = 'button'; flip.className = 'lab-flip';
  svg.parentNode.insertBefore(host, svg); svg.parentNode.appendChild(flip);
  let live = null, view3d = webgl, last = null;
  function layout() { host.hidden = !(webgl && view3d); svg.style.display = webgl && view3d ? 'none' : ''; flip.hidden = !webgl; flip.textContent = view3d ? 'Show the 2D schematic' : 'Show the 3D panel'; }
  async function mount3d() {
    layout();
    if (!webgl || !view3d || live || !window.HVAC3D) return;
    try { live = await window.HVAC3D.mount(host, 'lab-circuit', { noPlay: true }); live.S.bind(k => probe(k)); if (last) live.S.paint(last); }
    catch (err) { console.error(err); view3d = false; layout(); }
  }
  flip.addEventListener('click', () => { view3d = !view3d; if (!view3d && live) { live.destroy(); live = null; } mount3d(); });
  window.addEventListener('hvac3d', mount3d);
  function paint() {
    const st = solve();
    Object.entries(W).forEach(([n, segs]) => {
      const p = st.v[n];
      const cls = p === 'L1' ? 'hot1' : p === 'L2' ? 'hot2' : p === 'R' ? 'lvr' : p === 'C' ? 'lvc' : 'dead';
      segs.forEach(sg => sg.setAttribute('class', sg.getAttribute('class').replace(/ (hot1|hot2|lvr|lvc|dead)/g, '') + ' ' + cls));
    });
    const closed = (ln, on, x1, y1) => { ln.setAttribute('y2', on ? y1 : y1 - 12); ln.setAttribute('x2', x1 + 40); };
    closed(pole1, st.contactor && fault !== 'pole', 210, 50);
    closed(pole2, st.contactor, 210, 110);
    closed(swY, call === 'cool', 140, 300);
    closed(swG, call !== 'off', 140, 390);
    closed(hps, fault !== 'hps', 330, 300);
    closed(lps, fault !== 'lps', 430, 300);
    fuse.classList.toggle('open', fault === 'pfuse' && reveal);
    ybreak.style.display = fault === 'ywire' && reveal ? '' : 'none';
    coil.classList.toggle('open', fault === 'coil' && reveal);
    compC.classList.toggle('run', st.comp); fanC.classList.toggle('run', st.fan);
    coil.classList.toggle('run', st.contactor); ifrC.classList.toggle('run', st.ifr);
    stat.textContent = '';
    [['Contactor', st.contactor ? 'pulled in' : 'open'], ['Compressor', st.comp ? 'running' : 'off'], ['Condenser fan', st.fan ? 'running' : 'off'], ['Indoor blower', st.ifr ? 'running' : 'off']]
      .forEach(([a, b]) => { const li = document.createElement('li'); li.innerHTML = '<b></b> '; li.firstChild.textContent = a + ':'; li.append(b); stat.appendChild(li); });
    last = { st, fault, call, reveal, lead: lead.slice() };
    if (live) live.S.paint(last);
    return st;
  }
  let reveal = false;
  function probe(k) {
    lead.push(k); if (lead.length > 2) lead = [k];
    Object.values(TP).forEach(g => g.classList.remove('red', 'black'));
    if (lead[0]) TP[lead[0]].classList.add('red');
    if (lead[1]) TP[lead[1]].classList.add('black');
    if (lead.length < 2) { out.textContent = 'Red lead on ' + NAMES[lead[0]] + '. Now pick the black lead point.'; paint(); return; }
    const r = volts(paint(), lead[0], lead[1]);
    out.textContent = NAMES[lead[0]] + ' to ' + NAMES[lead[1]] + ': ' + r;
    const log = document.getElementById('ck-log'), li = document.createElement('li');
    li.textContent = lead[0] + ' → ' + lead[1] + ' (' + (call === 'off' ? 'thermostat off' : call === 'fan' ? 'fan on' : 'cooling') + '): ' + r;
    log.prepend(li);
    while (log.children.length > 8) log.lastChild.remove();
  }

  // controls
  document.querySelectorAll('[name=ck-call]').forEach(r => r.addEventListener('change', () => { call = r.value; paint(); }));
  const pickD = document.getElementById('ck-guess'), fb = document.getElementById('ck-fb');
  Object.entries(FAULTS).forEach(([k, f]) => { const o = document.createElement('option'); o.value = k; o.textContent = f.name; pickD.appendChild(o); });
  function newFault() {
    const keys = Object.keys(FAULTS);
    fault = keys[Math.floor(Math.random() * keys.length)];
    reveal = false; lead = []; fb.textContent = ''; fb.className = 'ck-fb';
    out.textContent = 'Pick the red lead point, then the black lead point.';
    document.getElementById('ck-log').textContent = '';
    Object.values(TP).forEach(g => g.classList.remove('red', 'black'));
    paint();
  }
  document.getElementById('ck-new').addEventListener('click', newFault);
  document.getElementById('ck-check').addEventListener('click', () => {
    const g = pickD.value, ok = g === fault;
    reveal = true; paint();
    fb.className = 'ck-fb ' + (ok ? 'ok' : 'no');
    fb.textContent = (ok ? 'Right. ' : 'Not this time. It was: ' + FAULTS[fault].name + '. ') + FAULTS[fault].why;
  });
  window.HVACCircuit = { solve, volts, set: (f, c) => { fault = f; call = c; paint(); }, FAULTS };
  newFault();
  mount3d();
})();
