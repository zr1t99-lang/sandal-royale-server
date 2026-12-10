/* ===== 08m maps: which place the match is played in, and the sand storm of the desert camp =====
   There is one collision world and one ROOM object in the whole game; switching the map swaps what is inside them, so fighters, bots,
   modes and the camera need no changes. The menus, the party lobby and the portraits always use the room ('majlis'). */
const MAP_INFO = {
  majlis: { name: 'الديوانية', pic: 'art/L/map_majlis.jpg' },
  camp: { name: 'الكشتة', pic: 'art/L/map_camp.jpg' },
  harbor: { name: 'البندر', pic: 'art/L/map_harbor.jpg' },
  palace: { name: 'القصر', pic: 'art/L/map_palace.jpg' },
  arena: { name: 'الحلبة', pic: 'art/L/map_arena.jpg' },
  random: { name: 'عشوائي', pic: '' }
};
const MAP_ORDER = ['random', 'majlis', 'camp', 'harbor', 'palace', 'arena'], MAP_IDS = ['majlis', 'camp', 'harbor', 'palace', 'arena'];
const Maps = {
  cur: 'majlis', list: {}, WIND: 9,
  init(scene, room, world) {
    this.scene = scene; this.world = world;
    this.list.majlis = { group: room, boxes: world.cw.boxes.slice(), circles: world.cw.circles.slice(), bounds: world.cw.bounds, room: Object.assign({}, ROOM) };
    world.animated.push(dt => { const m = this.list[this.cur]; if (m.anim) m.anim.forEach(f => f(dt)); this._storm(dt); });
    const d = this.el = document.createElement('div'); d.id = 'sr-storm'; d.innerHTML = '<i></i><b></b>'; document.body.appendChild(d);
    const css = document.createElement('style'); css.textContent = `
#sr-storm{position:fixed;inset:0;pointer-events:none;z-index:20;opacity:0;transition:opacity .9s;overflow:hidden;background:radial-gradient(ellipse at center,rgba(214,140,74,.12) 30%,rgba(190,110,56,.62) 100%)}
#sr-storm.on{opacity:1}#sr-storm i{position:absolute;inset:-20% -60%;background:repeating-linear-gradient(8deg,rgba(255,214,150,0) 0 26px,rgba(255,214,150,.10) 30px 34px,rgba(255,214,150,0) 40px 74px);animation:srst 1s linear infinite}
#sr-storm.rev i{animation-direction:reverse}@keyframes srst{from{transform:translateX(-18%)}to{transform:translateX(18%)}}
#sr-storm.lite i{display:none}body.mode-menu #sr-storm{display:none}`;
    document.head.appendChild(css);
  },
  // pick: 'majlis' | 'camp' | 'random'
  resolve(id) { return MAP_IDS.includes(id) ? id : MAP_IDS[(Math.random() * MAP_IDS.length) | 0]; },
  ensure(id) { if (!this.list[id] && MAP_BUILDERS[id]) { const m = MAP_BUILDERS[id](this.scene); this.list[id] = { group: m.group, boxes: m.cw.boxes, circles: m.cw.circles, bounds: m.cw.bounds, room: m.room, anim: m.anim }; } return this.list[id]; },
  set(id) {
    if (!this.world) return; if (!MAP_IDS.includes(id)) id = 'majlis'; const m = this.ensure(id), cw = this.world.cw;
    this.phase = ''; this.el.classList.remove('on');
    if (id !== this.cur) {
      this.list[this.cur].group.visible = false; m.group.visible = true; this.cur = id;
      const dyn = cw.circles.filter(c => c.name === 'opponent');
      cw.boxes = m.boxes; cw.circles = m.circles.concat(dyn); cw.bounds = m.bounds; Object.assign(ROOM, m.room); ROOM.spawn = m.room.spawn || null;
    }
  },
  // ---- sand storm: depends only on the fight clock, so every player online gets the same wind ----
  gust(t) {                       // { on, warn, k: strength 0..1, n: number of the gust }
    if (this.cur !== 'camp' || t < 8) return null; const P = 19, n = Math.floor((t - 8) / P), q = (t - 8) - n * P;
    return { n, warn: q < 2, on: q >= 2 && q < 9, k: q < 2 || q > 9 ? 0 : Math.min(1, (q - 2) / 0.8, (9 - q) / 0.8) };
  },
  wind() {
    const c = window.__combat, o = this._w || (this._w = { x: 0, z: 0 }); o.x = o.z = 0; if (!c || c.phase !== 'fight') return o;
    const g = this.gust(c.clock); if (!g || !g.on) return o; const a = (g.n * 2.399 + 0.6) % TAU; o.x = Math.cos(a) * this.WIND * g.k; o.z = Math.sin(a) * this.WIND * g.k; return o;
  },
  _storm(dt) {
    const c = window.__combat, g = c && c.phase === 'fight' ? this.gust(c.clock) : null, ph = !g ? '' : g.warn ? 'w' + g.n : g.on ? 'o' + g.n : '';
    if (ph !== this.phase) {
      this.phase = ph;
      if (ph[0] === 'w') { c.ui.flash('عاصفة رملية جاية!', 'hot'); SR_AUDIO.sfx('warn'); }
      else if (ph[0] === 'o') c.ui.flash('الهوا يلف النعال!', 'hot');
      this.el.classList.toggle('on', ph[0] === 'o'); this.el.classList.toggle('lite', Profile.d.settings.quality === 'low');
    }
    SR_AUDIO.wind(g ? g.k : 0);
    if (!g || !g.on) return; const w = this.wind(), p = c.camTarget(), cam = c.camYaw ? c.camYaw() : 0, L = this.WIND || 1;
    this.el.classList.toggle('rev', w.x * Math.cos(cam) - w.z * Math.sin(cam) < 0);
    this._e = (this._e || 0) + dt * 60 * g.k; const n = this._e | 0; this._e -= n;
    if (n) FX.emit('alpha', { n, pos: { x: p.x - w.x / L * 3, y: 1.3, z: p.z - w.z / L * 3 }, spread: 11, spreadY: 2.4, speed: 0.4, life: [0.7, 1.3], size: [0.1, 0.5], end: 1.6, color: [[0.93, 0.7, 0.45], [0.82, 0.56, 0.34]], alpha: 0.34, vx: w.x * 0.9, vz: w.z * 0.9 });
  },
};
window.__maps = Maps;
