/* HVAC/R Lab: animated pumps and compressors. Blue = low pressure, red = high pressure.
   Each machine draws into an SVG and is redrawn from one phase value t (0 to 1 = one turn). */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const LO = [22, 51, 140];   // #16338C low pressure
  const HI = [210, 24, 31];   // #C25A2C high pressure

  function col(f) {
    f = Math.max(0, Math.min(1, f));
    const c = LO.map((v, i) => Math.round(v + (HI[i] - v) * f));
    return 'rgb(' + c.join(',') + ')';
  }
  function s(tag, attrs, parent) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function txt(parent, x, y, str, cls) {
    const n = s('text', { x: x, y: y, class: 't' + (cls ? ' ' + cls : '') }, parent);
    n.textContent = str;
    return n;
  }
  function wedge(cx, cy, r, a0, a1) {
    // pie slice from angle a0 to a1 (radians, screen coordinates, clockwise when increasing)
    if (a1 - a0 <= 0.0001) return '';
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    return 'M' + cx + ' ' + cy + 'L' + x0 + ' ' + y0 + 'A' + r + ' ' + r + ' 0 ' + large + ' 1 ' + x1 + ' ' + y1 + 'Z';
  }
  function pipe(parent, d, hi, on) {
    s('path', { d: d, class: 'lab-pipe', stroke: hi ? col(1) : col(0) }, parent);
    return s('path', { d: d, class: 'lab-flow' + (on === false ? '' : ' on') }, parent);
  }
  function gearPath(cx, cy, teeth, rIn, rOut) {
    const pts = [];
    const step = Math.PI * 2 / teeth;
    for (let i = 0; i < teeth; i++) {
      const a = i * step;
      pts.push([rIn, a], [rOut, a + step * 0.15], [rOut, a + step * 0.45], [rIn, a + step * 0.6]);
    }
    return 'M' + pts.map(p => (cx + p[0] * Math.cos(p[1])).toFixed(1) + ' ' + (cy + p[0] * Math.sin(p[1])).toFixed(1)).join('L') + 'Z';
  }

  /* Polytropic pressure model used for the gas machines. Ps and Pd are absolute suction and discharge pressures. */
  const PS = 1, PD = 3, N = 1.2;
  const frac = p => (p - PS) / (PD - PS);

  const machines = [];

  /* 1. Reciprocating compressor */
  machines.push({
    id: 'recip', name: 'Reciprocating compressor', where: 'Level 1 · C8 compressors (open, semi-hermetic, hermetic). Level 2 · C6 lubrication.',
    links: [['C8', 'C8 Select HVAC/R components'], ['C6', 'C6 Refrigerants, gases and oils']],
    steps: [
      'The crank pulls the piston down. Gas left in the clearance space re-expands first, so the suction reed stays shut.',
      'When cylinder pressure falls below suction pressure, the suction reed opens and low pressure gas fills the cylinder.',
      'The piston rises and squeezes the gas. Both reeds are shut and pressure climbs.',
      'When cylinder pressure passes head pressure, the discharge reed opens and hot high pressure gas leaves.'
    ],
    build(g) {
      const o = {};
      s('rect', { x: 110, y: 6, width: 140, height: 34, class: 'box' }, g);
      o.sc = s('rect', { x: 112, y: 8, width: 66, height: 30, fill: col(0) }, g);
      o.dc = s('rect', { x: 182, y: 8, width: 66, height: 30, fill: col(1) }, g);
      s('line', { x1: 180, y1: 6, x2: 180, y2: 40, class: 'w' }, g);
      o.sf = pipe(g, 'M10 23H112', false);
      o.df = pipe(g, 'M248 23H350', true);
      txt(g, 12, 52, 'Suction (low)', 'small');
      txt(g, 262, 52, 'Discharge (high)', 'small');
      s('rect', { x: 110, y: 38, width: 140, height: 6, class: 'plate' }, g);
      s('path', { d: 'M118 44V172M242 44V172', class: 'w thick' }, g);
      o.gas = s('rect', { x: 122, y: 44, width: 118, height: 10, fill: col(1) }, g);
      o.sr = s('line', { x1: 130, y1: 45, x2: 168, y2: 45, class: 'reed' }, g);
      o.dr = s('line', { x1: 192, y1: 37, x2: 230, y2: 37, class: 'reed' }, g);
      o.pist = s('rect', { x: 122, y: 48, width: 118, height: 30, rx: 3, class: 'part' }, g);
      s('circle', { cx: 180, cy: 218, r: 62, class: 'case' }, g);
      o.rod = s('line', { x1: 180, y1: 63, x2: 180, y2: 173, class: 'rod' }, g);
      o.web = s('circle', { cx: 180, cy: 218, r: 52, class: 'web' }, g);
      o.pin = s('circle', { cx: 180, cy: 173, r: 7, class: 'pinpt' }, g);
      s('circle', { cx: 180, cy: 218, r: 6, class: 'pinpt' }, g);
      txt(g, 254, 262, 'Crankcase', 'small');
      return o;
    },
    draw(o, t) {
      const th = t * Math.PI * 2, r = 45, L = 110, cy = 218;
      const pinY = cy - r * Math.cos(th) - Math.sqrt(L * L - r * r * Math.sin(th) * Math.sin(th));
      const top = pinY - 15;                       // piston crown, 48 at top dead centre
      const Vc = 6, V = Vc + (top - 48), Vb = Vc + 90;
      let p, phase;
      if (th < Math.PI) { const e = PD * Math.pow(Vc / V, N); p = Math.max(PS, e); phase = e > PS ? 'Re-expansion' : 'Suction stroke'; }
      else { const c = PS * Math.pow(Vb / V, N); p = Math.min(PD, c); phase = c < PD ? 'Compression' : 'Discharge'; }
      const sOpen = phase === 'Suction stroke', dOpen = phase === 'Discharge';
      o.gas.setAttribute('height', Math.max(0, top - 44));
      o.gas.setAttribute('fill', col(frac(p)));
      o.pist.setAttribute('y', top);
      const cpx = 180 + r * Math.sin(th), cpy = cy - r * Math.cos(th);
      o.rod.setAttribute('x1', cpx); o.rod.setAttribute('y1', cpy); o.rod.setAttribute('y2', pinY);
      o.pin.setAttribute('cx', cpx); o.pin.setAttribute('cy', cpy);
      o.sr.setAttribute('y2', sOpen ? 58 : 45);
      o.dr.setAttribute('y2', dOpen ? 24 : 37);
      o.sf.classList.toggle('on', sOpen);
      o.df.classList.toggle('on', dOpen);
      return { phase: phase, p: p, valves: 'Suction reed ' + (sOpen ? 'open' : 'shut') + ' · Discharge reed ' + (dOpen ? 'open' : 'shut') };
    }
  });

  /* 2. Rolling piston rotary compressor */
  machines.push({
    id: 'rotary', name: 'Rotary compressor (rolling piston)', where: 'Level 1 · C8 compressors. Common in window units, ductless heads and small refrigerators.',
    links: [['C8', 'C8 Select HVAC/R components']],
    steps: [
      'An eccentric shaft rolls a steel roller around the inside of the cylinder.',
      'A spring-loaded blade rides on the roller and splits the cylinder into two pockets.',
      'Behind the contact line the suction pocket grows and draws in low pressure gas. There is no suction valve.',
      'Ahead of the contact line the pocket shrinks. When it passes head pressure the discharge valve opens.'
    ],
    build(g) {
      const o = {};
      s('circle', { cx: 180, cy: 160, r: 104, class: 'box' }, g);
      o.suc = s('path', { d: '', fill: col(0) }, g);
      o.cmp = s('path', { d: '', fill: col(0) }, g);
      s('circle', { cx: 180, cy: 160, r: 90, class: 'w thick', fill: 'none' }, g);
      o.roll = s('circle', { cx: 200, cy: 160, r: 70, class: 'part' }, g);
      o.ecc = s('circle', { cx: 180, cy: 160, r: 16, class: 'web' }, g);
      s('circle', { cx: 180, cy: 160, r: 5, class: 'pinpt' }, g);
      o.vane = s('rect', { x: 174, y: 30, width: 12, height: 50, class: 'vane' }, g);
      s('path', { d: 'M180 22v-8M172 14h16', class: 'w' }, g);
      txt(g, 192, 20, 'Spring and blade', 'small');
      o.sf = pipe(g, 'M350 60H262L222 76', false);
      o.df = pipe(g, 'M138 76L98 60H10', true);
      o.dv = s('line', { x1: 132, y1: 70, x2: 146, y2: 82, class: 'reed' }, g);
      txt(g, 286, 52, 'Suction', 'small');
      txt(g, 12, 52, 'Discharge', 'small');
      return o;
    },
    draw(o, t) {
      const V0 = -Math.PI / 2, phi = V0 + 0.06 + t * Math.PI * 2 * 0.985;   // contact angle, starts just past the blade
      const e = 20, rr = 70;
      const rcx = 180 + e * Math.cos(phi), rcy = 160 + e * Math.sin(phi);
      o.roll.setAttribute('cx', rcx); o.roll.setAttribute('cy', rcy);
      o.ecc.setAttribute('cx', 180 + e * 0.5 * Math.cos(phi)); o.ecc.setAttribute('cy', 160 + e * 0.5 * Math.sin(phi));
      const tip = rcy - Math.sqrt(rr * rr - Math.pow(180 - rcx, 2));
      o.vane.setAttribute('height', Math.max(8, tip - 30));
      const span = (phi - V0) / (Math.PI * 2);          // share of the turn swept since the blade
      o.suc.setAttribute('d', wedge(180, 160, 90, V0, phi));
      o.cmp.setAttribute('d', wedge(180, 160, 90, phi, V0 + Math.PI * 2));
      const c = PS * Math.pow(1 / Math.max(0.05, 1 - span), N);
      const p = Math.min(PD, c), dOpen = c >= PD;
      o.cmp.setAttribute('fill', col(frac(p)));
      o.dv.setAttribute('x2', dOpen ? 132 : 146); o.dv.setAttribute('y2', dOpen ? 88 : 82);
      o.df.classList.toggle('on', dOpen);
      return { phase: dOpen ? 'Discharge' : 'Compression and suction together', p: p, valves: 'Discharge valve ' + (dOpen ? 'open' : 'shut') + ' · suction port always open' };
    }
  });

  /* 3. Scroll compressor */
  machines.push({
    id: 'scroll', name: 'Scroll compressor', where: 'Level 1 · C8 compressors. Most residential air conditioners and heat pumps.',
    links: [['C8', 'C8 Select HVAC/R components'], ['F1', 'F1 Heat pumps and air conditioning']],
    steps: [
      'One scroll is fixed. The other orbits on an eccentric. It does not spin.',
      'Gas is caught in crescent pockets at the outside edge, on the suction side.',
      'Each orbit pushes the pockets toward the centre and makes them smaller, so pressure rises.',
      'The gas leaves through the discharge port in the centre of the fixed scroll.'
    ],
    build(g) {
      const o = {};
      s('circle', { cx: 180, cy: 160, r: 112, class: 'box' }, g);
      const grad = s('radialGradient', { id: 'scg' }, s('defs', {}, g));
      s('stop', { offset: '0', 'stop-color': col(1) }, grad);
      s('stop', { offset: '1', 'stop-color': col(0) }, grad);
      s('circle', { cx: 180, cy: 160, r: 104, fill: 'url(#scg)', opacity: '0.18' }, g);
      o.fixed = s('path', { d: '', class: 'scroll fixed' }, g);
      o.orb = s('path', { d: '', class: 'scroll orb' }, g);
      o.pk = [];
      for (let i = 0; i < 6; i++) o.pk.push(s('circle', { r: 8, class: 'pocket' }, g));
      s('circle', { cx: 180, cy: 160, r: 7, class: 'port' }, g);
      o.sf = pipe(g, 'M350 270H300L276 232', false);
      o.df = pipe(g, 'M180 48V8', true);
      s('path', { d: 'M180 160V48', class: 'w', 'stroke-dasharray': '3 4' }, g);
      txt(g, 300, 292, 'Suction', 'small');
      txt(g, 188, 20, 'Discharge port (centre)', 'small');
      return o;
    },
    draw(o, t) {
      const a = 5.2, w = t * Math.PI * 2;
      function spiral(rot, ox, oy) {
        let d = '';
        for (let th = 1.2; th <= 6.2 * Math.PI; th += 0.12) {
          const r = a * th;
          d += (d ? 'L' : 'M') + (180 + ox + r * Math.cos(th + rot)).toFixed(1) + ' ' + (160 + oy + r * Math.sin(th + rot)).toFixed(1);
        }
        return d;
      }
      const e = 9;
      o.fixed.setAttribute('d', spiral(0, 0, 0));
      o.orb.setAttribute('d', spiral(Math.PI, e * Math.cos(-w), e * Math.sin(-w)));
      o.pk.forEach((c, i) => {
        const u = ((i / o.pk.length) + t) % 1;          // 0 = outer edge, 1 = centre
        const th = 6.0 * Math.PI * (1 - u) + 1.2 + Math.PI / 2;
        const r = a * (th - Math.PI / 2) + 2;
        c.setAttribute('cx', 180 + r * Math.cos(th));
        c.setAttribute('cy', 160 + r * Math.sin(th));
        c.setAttribute('fill', col(u));
        c.setAttribute('opacity', u < 0.06 ? u / 0.06 : 1);
      });
      return { phase: 'Pockets move inward every orbit', p: PS + (PD - PS) * 0.5, valves: 'No suction or discharge reeds in most models', gradient: true };
    }
  });

  /* 4. Screw compressor */
  machines.push({
    id: 'screw', name: 'Screw compressor (twin rotor)', where: 'Level 1 · C8 compressors. Large commercial and industrial plant (Level 4 systems).',
    links: [['C8', 'C8 Select HVAC/R components']],
    steps: [
      'A male and a female rotor with helical lobes mesh inside a close-fitting housing.',
      'Gas enters the lobe spaces at the suction end while they open up.',
      'As the rotors turn, the mesh line moves along the rotors and the trapped gas is pushed into a smaller space.',
      'Gas leaves at the discharge end. A slide valve changes how much of the rotor length does work, which sets capacity.'
    ],
    build(g) {
      const o = {};
      const defs = s('defs', {}, g);
      const lg = s('linearGradient', { id: 'swg', x1: '0', x2: '1' }, defs);
      s('stop', { offset: '0', 'stop-color': col(0) }, lg);
      s('stop', { offset: '0.35', 'stop-color': col(0) }, lg);
      s('stop', { offset: '1', 'stop-color': col(1) }, lg);
      s('clipPath', { id: 'swc' }, defs).appendChild(s('rect', { x: 60, y: 90, width: 240, height: 140, rx: 8 }));
      s('rect', { x: 56, y: 86, width: 248, height: 148, rx: 10, class: 'box' }, g);
      s('rect', { x: 60, y: 90, width: 240, height: 140, rx: 8, fill: 'url(#swg)', opacity: '0.85' }, g);
      o.lobes = s('g', { 'clip-path': 'url(#swc)' }, g);
      for (let i = -2; i < 12; i++) {
        s('path', { d: 'M' + (60 + i * 30) + ' 92l24 64', class: 'lobe' }, o.lobes);
        s('path', { d: 'M' + (84 + i * 30) + ' 164l-24 64', class: 'lobe' }, o.lobes);
      }
      s('line', { x1: 60, y1: 160, x2: 300, y2: 160, class: 'w' }, g);
      txt(g, 60, 78, 'Male rotor (top)', 'small');
      txt(g, 20, 286, 'Female rotor (bottom)', 'small');
      o.sf = pipe(g, 'M10 160H56', false);
      o.df = pipe(g, 'M304 160H350', true);
      txt(g, 10, 150, 'Suction', 'small');
      txt(g, 300, 150, 'Discharge', 'small');
      s('rect', { x: 210, y: 236, width: 90, height: 12, class: 'vane' }, g);
      txt(g, 176, 266, 'Slide valve (capacity)', 'small');
      return o;
    },
    draw(o, t) {
      o.lobes.setAttribute('transform', 'translate(' + (t * 30).toFixed(1) + ' 0)');
      return { phase: 'Lobes carry gas toward the discharge end', p: PS + (PD - PS) * 0.5, valves: 'No valves: built-in volume ratio and slide valve', gradient: true };
    }
  });

  /* 5 and 6. Centrifugal machines share one drawing */
  function centrifugal(id, name, where, links, steps, labels) {
    return {
      id: id, name: name, where: where, links: links, steps: steps,
      build(g) {
        const o = {};
        s('path', { d: 'M180 46A114 114 0 1 1 74 120A100 100 0 0 1 180 60Z', class: 'box' }, g);
        s('path', { d: 'M180 46H300V86H232', class: 'box' }, g);
        o.imp = s('g', {}, g);
        s('circle', { cx: 180, cy: 160, r: 70, class: 'part' }, o.imp);
        for (let i = 0; i < 6; i++) {
          const a = i * Math.PI / 3;
          s('path', { d: 'M' + (180 + 24 * Math.cos(a)) + ' ' + (160 + 24 * Math.sin(a)) + 'Q' + (180 + 50 * Math.cos(a + 0.5)) + ' ' + (160 + 50 * Math.sin(a + 0.5)) + ' ' + (180 + 68 * Math.cos(a + 0.9)) + ' ' + (160 + 68 * Math.sin(a + 0.9)), class: 'blade' }, o.imp);
        }
        s('circle', { cx: 180, cy: 160, r: 22, fill: col(0), class: 'eye' }, g);
        o.pk = [];
        for (let i = 0; i < 10; i++) o.pk.push(s('circle', { r: 5, class: 'pocket' }, g));
        o.sf = pipe(g, 'M10 160H158', false);
        o.df = pipe(g, 'M300 66H350', true);
        txt(g, 10, 150, labels[0], 'small');
        txt(g, 262, 36, labels[1], 'small');
        txt(g, 60, 292, labels[2], 'small');
        return o;
      },
      draw(o, t) {
        o.imp.setAttribute('transform', 'rotate(' + (-t * 360).toFixed(1) + ' 180 160)');
        o.pk.forEach((c, i) => {
          const u = ((i / o.pk.length) + t * 2) % 1;
          const r = 22 + u * 74, a = -Math.PI / 2 - u * 4.2 - i * 0.6;
          c.setAttribute('cx', 180 + r * Math.cos(a));
          c.setAttribute('cy', 160 + r * Math.sin(a));
          c.setAttribute('fill', col(u));
        });
        return { phase: 'Velocity from the impeller becomes pressure in the volute', p: PS + (PD - PS) * 0.5, valves: 'No valves: continuous flow', gradient: true };
      }
    };
  }
  machines.push(centrifugal('centcomp', 'Centrifugal compressor', 'Level 1 · C8 compressors. Large chillers.',
    [['C8', 'C8 Select HVAC/R components']],
    ['Refrigerant gas enters the eye of a fast-turning impeller.',
     'The blades fling the gas outward, so it leaves the tip with high velocity.',
     'The diffuser and volute slow the gas down. Velocity is traded for pressure.',
     'Big chillers stage two or more impellers in series to reach head pressure.'],
    ['Suction gas', 'Discharge gas', 'Impeller turns, volute collects']));
  machines.push(centrifugal('centpump', 'Centrifugal pump and circulator', 'Level 1 · H1 circulating pumps. Level 3 · F4 hydronic pumps, pump curves and selection. Level 4 · L2 cooling tower pumps.',
    [['H1', 'H1 Install piping and tubing'], ['L1', 'L1 Maintain HVAC/R systems']],
    ['Water or glycol enters the eye at the centre of the impeller.',
     'The impeller spins the liquid outward and gives it velocity.',
     'The volute turns that velocity into pressure at the outlet. The pump adds pressure difference, it does not create flow on its own.',
     'In a closed loop the pump only overcomes friction (head loss). Read flow against head on the pump curve.'],
    ['Inlet', 'Discharge (outlet)', 'Motor turns the impeller']));

  /* 7. Gear oil pump */
  machines.push({
    id: 'oil', name: 'Oil pump (external gear)', where: 'Level 2 · C6 lubrication: oil pumps, oil safety controls. Level 2 · E4 oil safety circuits.',
    links: [['C6', 'C6 Refrigerants, gases and oils']],
    steps: [
      'Two gears mesh in a tight housing. On a semi-hermetic compressor the crankshaft drives them.',
      'Where the teeth come out of mesh a space opens and oil is drawn in from the crankcase.',
      'Oil rides around the outside of each gear in the spaces between the teeth.',
      'Where the teeth go back into mesh the oil is pushed out under pressure. Net oil pressure is pump outlet pressure minus crankcase pressure.'
    ],
    build(g) {
      const o = {};
      s('rect', { x: 70, y: 70, width: 220, height: 180, rx: 80, class: 'box' }, g);
      o.l = s('path', { d: gearPath(0, 0, 12, 46, 58), class: 'gear' }, g);
      o.r = s('path', { d: gearPath(0, 0, 12, 46, 58), class: 'gear' }, g);
      s('circle', { cx: 128, cy: 160, r: 6, class: 'pinpt' }, g);
      s('circle', { cx: 232, cy: 160, r: 6, class: 'pinpt' }, g);
      o.pk = [];
      for (let i = 0; i < 12; i++) o.pk.push(s('circle', { r: 5, class: 'pocket' }, g));
      o.sf = pipe(g, 'M180 300V236', false);
      o.df = pipe(g, 'M180 84V10', true);
      txt(g, 188, 292, 'Inlet from crankcase (low)', 'small');
      txt(g, 188, 22, 'Outlet to bearings (high)', 'small');
      return o;
    },
    draw(o, t) {
      const a = t * 360;
      o.l.setAttribute('transform', 'translate(128 160) rotate(' + a + ')');
      o.r.setAttribute('transform', 'translate(232 160) rotate(' + (-a + 15) + ')');
      o.pk.forEach((c, i) => {
        const left = i % 2 === 0, u = ((Math.floor(i / 2) / 6) + t) % 1;
        const ang = Math.PI / 2 + u * Math.PI;           // bottom, around the outside, to the top
        const cx = left ? 128 + 64 * Math.cos(ang) : 232 - 64 * Math.cos(ang);
        c.setAttribute('cx', cx);
        c.setAttribute('cy', 160 + 64 * Math.sin(ang));
        c.setAttribute('fill', col(u));
      });
      return { phase: 'Oil carried around the outside, squeezed out at the top', p: PS + (PD - PS) * 0.5, valves: 'Positive displacement: every turn moves the same volume', gradient: true };
    }
  });

  /* 8. Rotary vane vacuum pump */
  machines.push({
    id: 'vacuum', name: 'Vacuum pump (rotary vane)', where: 'Level 1 · B4 charging, evacuation and recovery tools. Level 1 · L1 maintain systems.',
    links: [['B4', 'B4 Charging, evacuation and recovery tools'], ['L1', 'L1 Maintain HVAC/R systems']],
    steps: [
      'An off-centre rotor turns in the housing. Vanes slide in its slots and seal against the wall.',
      'On the intake side the space between two vanes grows and draws gas and moisture out of the system.',
      'The vanes carry that pocket around. The space shrinks and the gas is compressed.',
      'It is pushed out through the oil-sealed exhaust valve to the atmosphere. Read the result on a micron gauge, not the gauge manifold.'
    ],
    build(g) {
      const o = {};
      s('circle', { cx: 180, cy: 160, r: 98, class: 'box' }, g);
      o.pa = s('path', { d: '', fill: col(0) }, g);
      o.pb = s('path', { d: '', fill: col(0) }, g);
      s('circle', { cx: 180, cy: 160, r: 88, class: 'w thick', fill: 'none' }, g);
      o.rot = s('circle', { cx: 180, cy: 128, r: 56, class: 'part' }, g);
      o.v1 = s('line', { class: 'vaneline' }, g);
      o.v2 = s('line', { class: 'vaneline' }, g);
      s('circle', { cx: 180, cy: 128, r: 6, class: 'pinpt' }, g);
      o.sf = pipe(g, 'M10 150H94', false);
      o.df = pipe(g, 'M266 150H350', true);
      o.ev = s('line', { x1: 270, y1: 140, x2: 270, y2: 160, class: 'reed' }, g);
      txt(g, 10, 140, 'From the system', 'small');
      txt(g, 274, 140, 'Exhaust', 'small');
      return o;
    },
    draw(o, t) {
      const Ox = 180, Oy = 128, Cx = 180, Cy = 160, R = 88;
      const b = t * Math.PI * 2 + Math.PI;                    // vane 1 angle, turns clockwise
      function reach(a) {                                     // distance from rotor centre to the wall along angle a
        const ux = Math.cos(a), uy = Math.sin(a), dx = Cx - Ox, dy = Cy - Oy;
        const k = ux * dx + uy * dy;
        return k + Math.sqrt(k * k - (dx * dx + dy * dy) + R * R);
      }
      [[o.v1, b], [o.v2, b + Math.PI]].forEach(([ln, a]) => {
        const d = reach(a);
        ln.setAttribute('x1', Ox); ln.setAttribute('y1', Oy);
        ln.setAttribute('x2', Ox + d * Math.cos(a)); ln.setAttribute('y2', Oy + d * Math.sin(a));
      });
      function pocket(a0) {
        let d = 'M' + Ox + ' ' + Oy;
        for (let k = 0; k <= 24; k++) { const a = a0 + k * Math.PI / 24, r = reach(a); d += 'L' + (Ox + r * Math.cos(a)).toFixed(1) + ' ' + (Oy + r * Math.sin(a)).toFixed(1); }
        return d + 'Z';
      }
      o.pa.setAttribute('d', pocket(b));
      o.pb.setAttribute('d', pocket(b + Math.PI));
      // leading vane past the bottom: pocket is sealed from intake and is being compressed toward the exhaust
      function shade(a0) {
        const lead = ((a0 + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);   // angle of the leading vane, 0 = right
        if (lead > Math.PI) return 0;                                                  // leading vane in the top half: pocket still open to intake
        return 1 - lead / Math.PI;
      }
      const fa = shade(b), fb = shade(b + Math.PI);
      o.pa.setAttribute('fill', col(fa)); o.pb.setAttribute('fill', col(fb));
      const ex = Math.max(fa, fb) > 0.85;
      o.ev.setAttribute('x2', ex ? 282 : 270);
      o.df.classList.toggle('on', ex);
      return { phase: ex ? 'Exhaust valve open' : 'Intake and compression', p: PS + (PD - PS) * Math.max(fa, fb), valves: 'Exhaust valve ' + (ex ? 'open' : 'shut'), vacuum: true };
    }
  });

  /* Page wiring */
  const stage = document.getElementById('pump-stage');
  if (!stage) return;
  const picker = document.getElementById('pump-pick');
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cur = null, t = 0, playing = !reduce, speed = 0.25, last = 0;

  const svg = s('svg', { viewBox: '0 0 360 310', class: 'diagram lab-fig', role: 'img' });
  const fig = stage.querySelector('.fig');
  // 3D cutaway when WebGL works and the machine has a model. The 2D diagram stays one tap away.
  const MODELS = ['recip', 'rotary', 'scroll', 'screw', 'centcomp', 'centpump', 'oil', 'vacuum'];
  const webgl = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } })();
  const host = document.createElement('div');
  host.className = 'tb3d-host lab3d';
  const flip = document.createElement('button');
  flip.type = 'button'; flip.className = 'lab-flip';
  let view3d = webgl, live = null, mountId = 0;
  fig.appendChild(host); fig.appendChild(svg); fig.appendChild(flip);
  function layout() {
    const has = webgl && cur && MODELS.includes(cur.id);
    const on = has && view3d;
    host.hidden = !on; svg.style.display = on ? 'none' : '';
    flip.hidden = !has;
    flip.textContent = on ? 'Show the 2D diagram' : 'Show the 3D model';
  }
  async function mount3d(m) {
    const id = ++mountId;
    if (live) { live.destroy(); live = null; }
    layout();
    if (!webgl || !MODELS.includes(m.id) || !view3d) return;
    if (!window.HVAC3D) return;                      // module still loading: the hvac3d event retries
    try {
      const v = await window.HVAC3D.mount(host, 'lab-' + m.id, { noPlay: true });
      if (id !== mountId) { v.destroy(); return; }
      live = v; render();
    } catch (err) { console.error(err); view3d = false; layout(); }
  }
  flip.addEventListener('click', () => { view3d = !view3d; mount3d(cur); });
  window.addEventListener('hvac3d', () => { if (cur) mount3d(cur); });
  const play = document.getElementById('pump-play');
  const slide = document.getElementById('pump-step');
  const spd = document.getElementById('pump-speed');
  const read = document.getElementById('pump-read');

  function show(m) {
    cur = m;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    svg.setAttribute('aria-label', m.name + ', animated. Blue is low pressure, red is high pressure.');
    const g = s('g', {}, svg);
    cur.o = m.build(g);
    document.getElementById('pump-name').textContent = m.name;
    document.getElementById('pump-where').textContent = m.where;
    const ol = document.getElementById('pump-steps');
    ol.textContent = '';
    m.steps.forEach(x => { const li = document.createElement('li'); li.textContent = x; ol.appendChild(li); });
    picker.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === m.id)));
    try { history.replaceState(null, '', '#' + m.id); } catch (e) { /* file:// pages can refuse */ }
    render();
    mount3d(m);
  }
  function render() {
    const r = cur.draw(cur.o, t);
    if (live && live.S.phase) live.S.phase(t, r);
    slide.value = Math.round(t * 100);
    let pr;
    if (r.vacuum) pr = r.p > PS + 0.85 * (PD - PS) ? 'Pushed above atmosphere to open the exhaust' : 'Deep vacuum on the intake side';
    else if (r.gradient) pr = 'Low at the inlet, rising to high at the outlet';
    else pr = 'Pocket pressure: ' + (r.p <= PS + 0.01 ? 'suction (low)' : r.p >= PD - 0.01 ? 'head (high)' : 'rising') + ' · ' + Math.round(frac(r.p) * 100) + '% of the way from low to high';
    read.textContent = '';
    [r.phase, r.valves, pr].forEach(x => { const sp = document.createElement('span'); sp.textContent = x; read.appendChild(sp); });
  }
  function frame(now) {
    if (playing && cur) {
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      t = (t + dt * speed) % 1;
      render();
    }
    last = now;
    requestAnimationFrame(frame);
  }
  machines.forEach(m => {
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.id = m.id; b.textContent = m.name;
    b.addEventListener('click', () => show(m));
    picker.appendChild(b);
  });
  play.textContent = playing ? 'Pause' : 'Play';
  play.addEventListener('click', () => { playing = !playing; play.textContent = playing ? 'Pause' : 'Play'; });
  slide.addEventListener('input', () => { playing = false; play.textContent = 'Play'; t = slide.value / 100; render(); });
  spd.addEventListener('change', () => { speed = parseFloat(spd.value); });
  const want = machines.find(m => '#' + m.id === location.hash) || machines[0];
  show(want);
  requestAnimationFrame(frame);
  window.HVACPumps = machines;
})();
