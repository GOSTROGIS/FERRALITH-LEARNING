// A work memo on a clipboard, Level 1 D1. Memo structure from Power Engineering 4th Class, Part A, Book 1,
// chapter 24. The memo text is an illustrative HVAC example written for this book.
// Modes: parts (coloured bands over the heading, subject line, body, initials and cc) and order (the beginning,
// middle and closing numbered 1, 2, 3, main message first).
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  const phys = o => new THREE.MeshPhysicalMaterial(o);
  const m = P.mats();

  const desk = P.box(1.4, 0.04, 0.9, phys({ color: 0x7a5a3c, roughness: 0.7 }), 0.01); desk.position.set(0, -0.02, 0); scene.add(desk);
  const board = new THREE.Group(); board.rotation.x = -Math.PI / 2 + 0.35; board.position.set(-0.05, 0.12, 0); scene.add(board);
  board.add(P.box(0.5, 0.68, 0.012, phys({ color: 0x8b6a45, roughness: 0.6 }), 0.01));
  const clip = P.box(0.18, 0.05, 0.03, m.steel, 0.006); clip.position.set(0, 0.32, 0.02); board.add(clip);
  const W = 0.42, H = 0.58;
  const sheet = P.decal(W, H, () => {}, 2200); sheet.material = new THREE.MeshBasicMaterial({ map: sheet.material.map, toneMapped: false }); sheet.position.set(0, -0.02, 0.0075); board.add(sheet);
  const rows = [
    ['MEMORANDUM', 'b', 'head'], ['TO:  Building operators, Tower B', '', 'head'], ['FROM:  J. Martin, Service Technician', '', 'head'], ['DATE:  March 3', '', 'head'],
    ['SUBJECT: SHUTDOWN OF ROOFTOP UNIT 3', 'b', 'subj'], ['FOR COMPRESSOR REPLACEMENT', 'b', 'subj'], ['', '', ''],
    ['Rooftop unit 3 will be shut down on Thursday', '', 'begin'], ['from 8:00 a.m. to about 2:00 p.m. to replace its', '', 'begin'], ['compressor. The second floor will have no cooling.', '', 'begin'], ['', '', ''],
    ['1. The unit will be locked out at its disconnect.', '', 'mid'], ['2. Please do not reset its controls at the panel.', '', 'mid'], ['3. I will phone when it is running again.', '', 'mid'], ['', '', ''],
    ['Please call me at extension 214 with any questions.', '', 'close'], ['', '', ''], ['JM', '', 'sig'], ['cc: A. Lee, Facilities Manager', '', 'cc'],
  ];
  const tint = { head: 0x16338c, subj: 0xd2181f, begin: 0x1d5e2c, mid: 0xbf8d00, close: 0x286864, sig: 0x625d58, cc: 0x625d58 };
  const num = { begin: '1', mid: '2', close: '3' };
  let mode = 'parts';
  const draw = () => {
    const c = sheet.material.map.image, g = c.getContext('2d'), w = c.width, h = c.height, lh = h / 22;
    g.fillStyle = hx(0xffffff); g.fillRect(0, 0, w, h);
    rows.forEach(([t, b, k], i) => {
      const y = lh * (i + 1.6);
      const show = mode === 'parts' ? !!tint[k] : !!num[k];
      if (show) { g.fillStyle = hx(tint[k]); g.globalAlpha = 0.16; g.fillRect(w * 0.04, y - lh * 0.75, w * 0.92, lh); g.globalAlpha = 1; }
      g.fillStyle = hx(0x1a1512); g.font = (b ? 'bold ' : '') + Math.round(lh * (i ? 0.56 : 0.7)) + 'px Arial'; g.textAlign = 'left';
      g.fillText(t, w * 0.07, y);
      if (mode === 'order' && num[k] && (i === 0 || rows[i - 1][2] !== k)) {
        g.fillStyle = hx(tint[k]); g.beginPath(); g.arc(w * 0.94, y - lh * 0.2, lh * 0.42, 0, 7); g.fill();
        g.fillStyle = hx(0xffffff); g.font = 'bold ' + Math.round(lh * 0.55) + 'px Arial'; g.textAlign = 'center'; g.fillText(num[k], w * 0.94, y);
      }
    });
    sheet.material.map.needsUpdate = true;
  };
  // labels in world space, beside the sheet
  const world = (u, v) => board.localToWorld(V(W / 2 + 0.05, H / 2 - 0.02 - v * H, 0.01).add(V(0, 0, 0)));
  board.updateMatrixWorld(true);
  const lineV = i => (i + 1.3) / 22;
  const pl = [['TO, FROM, DATE', 2, 'parts'], ['SUBJECT: what, and is action needed?', 4.5, 'parts'], ['body', 11, 'parts'], ['initials', 17, 'parts'], ['cc: informed only', 18, 'parts'],
    ['1  main message first', 8, 'order'], ['2  supporting details', 12, 'order'], ['3  closing and contact', 15, 'order']]
    .map(([t, i, md]) => { const l = ctx.label(t, world(0, lineV(i)), { cls: md === 'parts' ? 'lo' : 'hi' }); return [l, md]; });
  const lM = ctx.label('', V(0, 0.55, 0));
  const pose = () => { draw(); pl.forEach(([l, md]) => { l.visible = md === mode; }); lM.setText(mode === 'parts' ? 'The parts of a memo' : 'A routine memo puts the main message first'); };
  pose();

  return {
    camera: { pos: [0.1, 0.75, 0.75], target: [0.05, 0.12, 0], fov: 42 },
    modes: [{ id: 'parts', label: 'Parts' }, { id: 'order', label: 'Message order' }],
    setMode(id) { mode = id; pose(); },
    update() {},
    settle() { pose(); },
    info: {},
  };
}
