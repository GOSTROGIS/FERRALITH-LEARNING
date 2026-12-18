/* Project library: search and filter every CNC project, run one in the teaching view, or download its NC program. */
(() => {
  'use strict';
  const projects = window.CNC_PROJECTS, picker = document.getElementById('training-projects');
  if (!Array.isArray(projects) || !picker) throw Error('Project library needs the project list and its picker');

  const LEVELS = { 1: 'Foundation', 2: 'Intermediate', 3: 'Advanced' };
  const familyOf = p => p.family || 'Core series';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const slug = s => s.toLowerCase().replace(/×/g, 'x').replace(/ø/g, 'd').normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const fileName = p => `${p.id}_O${String(p.programNumber || (/^\s*O\s*(\d+)/m.exec(p.text) || [, '0'])[1]).padStart(5, '0')}_${slug(p.title)}.nc`;

  const families = [...new Set(projects.map(familyOf))].sort((a, b) => a === 'Core series' ? -1 : b === 'Core series' ? 1 : a.localeCompare(b));
  const dlg = document.createElement('dialog');
  dlg.className = 'wdlg plib';
  dlg.id = 'dlg-projects';
  dlg.setAttribute('aria-labelledby', 'dlg-projects-h');
  dlg.innerHTML = `
  <header><h2 id="dlg-projects-h">Project library</h2>
    <div class="plib-head"><a class="small-btn plib-zip" href="programs/projects/cnc-workshop-projects.zip" download>Download all programs (.zip)</a>
    <button type="button" class="small-btn" data-plib-close>Close</button></div></header>
  <div class="wbody">
    <div class="plib-filters" role="search">
      <label class="plib-q"><span>Search</span><input type="search" id="plib-q" placeholder="Title, number, material or feature" autocomplete="off"></label>
      <label><span>Machine</span><select id="plib-m"><option value="">Mill and lathe</option><option value="mill">Mill</option><option value="lathe">Lathe</option></select></label>
      <label><span>Topic</span><select id="plib-f"><option value="">All topics</option>${families.map(f => `<option>${esc(f)}</option>`).join('')}</select></label>
      <label><span>Level</span><select id="plib-l"><option value="">All levels</option>${Object.entries(LEVELS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
    </div>
    <p class="plib-count" id="plib-count" aria-live="polite"></p>
    <ol class="plib-list" id="plib-list"></ol>
  </div>`;
  document.body.append(dlg);

  const q = dlg.querySelector('#plib-q'), fm = dlg.querySelector('#plib-m'), ff = dlg.querySelector('#plib-f'), fl = dlg.querySelector('#plib-l');
  const list = dlg.querySelector('#plib-list'), count = dlg.querySelector('#plib-count');
  const hay = new Map(projects.map(p => [p, [p.id, p.title, p.machine, p.material && p.material.name, familyOf(p), p.programNumber && 'O' + p.programNumber]
    .join(' ').toLowerCase()]));

  function render() {
    const terms = q.value.toLowerCase().split(/\s+/).filter(Boolean);
    const shown = projects.filter(p => (!fm.value || p.machine === fm.value) && (!ff.value || familyOf(p) === ff.value) &&
      (!fl.value || String(p.level) === fl.value) && terms.every(t => hay.get(p).includes(t)));
    count.textContent = shown.length === projects.length ? `${projects.length} projects` : `${shown.length} of ${projects.length} projects`;
    list.innerHTML = shown.map(p => `<li>
      <div class="plib-main"><span class="plib-id">${esc(p.id)}</span><span class="plib-title">${esc(p.title)}</span>
        <span class="plib-meta">${p.machine === 'mill' ? 'Mill' : 'Lathe'} · ${esc(p.material ? p.material.name : '')} · ${esc(familyOf(p))}${p.level ? ' · ' + LEVELS[p.level] : ''}</span></div>
      <div class="plib-act"><button type="button" class="small-btn" data-run="${esc(p.id)}">Run</button>
        <button type="button" class="small-btn" data-nc="${esc(p.id)}" aria-label="Download the NC program for ${esc(p.id)}">Download .nc</button></div></li>`).join('');
  }
  let t = 0;
  q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(render, 120); });
  [fm, ff, fl].forEach(s => s.addEventListener('change', render));

  list.addEventListener('click', e => {
    const run = e.target.closest('[data-run]'), nc = e.target.closest('[data-nc]');
    if (run) {
      dlg.close();
      picker.value = run.dataset.run;
      picker.dispatchEvent(new Event('change'));
    } else if (nc) {
      const p = projects.find(x => x.id === nc.dataset.nc);
      const url = URL.createObjectURL(new Blob([p.text.replace(/\n/g, '\r\n')], { type: 'text/plain' }));
      const a = document.createElement('a');
      a.href = url; a.download = fileName(p); document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    }
  });
  dlg.querySelector('[data-plib-close]').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

  const open = document.createElement('button');
  open.type = 'button'; open.className = 'iconbtn'; open.id = 'btn-projects'; open.textContent = 'Projects';
  open.addEventListener('click', () => { if (!list.children.length) render(); dlg.showModal(); q.focus(); });
  const anchor = document.getElementById('btn-open');
  anchor.parentNode.insertBefore(open, anchor);

  window.CNCProjectLibrary = { open: () => open.click(), fileName };
})();
