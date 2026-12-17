// Hacksaw blade pitch, Level 1 B1. After the Millwright Level 1 Hand Held Cutting Tools module.
// A blade strokes back and forth across a 0.065 in tube wall (scaled 20 units per inch). Teeth over
// the wall turn red and a label counts them. Modes: coarse (18 pitch) and fine (32 pitch).
export default function (ctx) {
  const { THREE, P, scene } = ctx;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const m = P.mats();
  const K = 20, WALL = 0.065 * K;
  const grp = new THREE.Group(); scene.add(grp);
  const wall = P.box(WALL, 1.2, 1.6, m.steel, 0.02); wall.position.set(0, 0.6, 0); grp.add(wall);
  const blade = new THREE.Group(); grp.add(blade);
  const back = P.box(6, 0.5, 0.06, m.charcoal, 0.01); back.position.set(0, 1.7, 0); blade.add(back);
  let teeth = [];
  const build = (tpi) => {
    teeth.forEach(t => blade.remove(t)); teeth = [];
    const p = K / tpi;
    for (let x = -3 + p / 2; x < 3; x += p) {
      const g = new THREE.ConeGeometry(p * 0.5, 0.25, 3);
      const t = new THREE.Mesh(g, m.charcoal.clone());
      t.rotation.z = Math.PI; t.position.set(x, 1.33, 0); blade.add(t); teeth.push(t);
    }
  };
  const count = ctx.label('', V(0, 2.4), { cls: 'hi' });
  ctx.label('0.065 in tube wall', V(0, -0.3), { cls: 'lo' });
  let mode = 'coarse', tpi = 18, t = 0;
  const show = () => {
    let n = 0;
    teeth.forEach(th => {
      const x = th.position.x + blade.position.x;
      const on = Math.abs(x) <= WALL / 2 + 0.01;
      th.material.color.set(on ? 0xd2181f : 0x303034);
      n += on;
    });
    count.setText(`${tpi} pitch: ${n} ${n === 1 ? 'tooth' : 'teeth'} on the wall (${(0.065 * tpi).toFixed(2)} average)`);
  };
  const set = (id) => { mode = id; tpi = id === 'coarse' ? 18 : 32; build(tpi); blade.position.x = 0; show(); };
  set('coarse');
  return {
    camera: { pos: [0, 1.8, 7.5], target: [0, 1.0, 0], fov: 40 },
    modes: [{ id: 'coarse', label: 'Coarse 18' }, { id: 'fine', label: 'Fine 32' }],
    setMode(id) { set(id); },
    update(dt) { t += dt || 0.016; blade.position.x = Math.sin(t * 1.2) * 1.0; show(); },
    settle() { blade.position.x = 0; show(); },
    info: {},
  };
}
