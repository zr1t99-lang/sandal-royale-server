/* ===== 08d+ Game modes. The Combat class (08_combat.js) owns fighters, movement, throwing, dodging, hit tests and the HUD;
   a mode object plugs rules into it through a small set of hooks:
     reset()            new match / replay           begin()          countdown finished, fight starts
     update(dt)         per frame while fighting     target(f)        whom f aims at (null = default nearest)
     canThrow(f)        may f start a throw now      heldMesh(f)      mesh to put in f's hand for a throw (null = normal sandal)
     onRelease(f,p)     a projectile left f's hand   onProjHit(f,p)   projectile p touched fighter f -> true (consumed) / false (passes)
     onProjEnd(p)       projectile ended without hitting anyone      bot(b,dt) -> true if the mode drove this bot
     hud(f)             html for f in the top roster bar()  -> {txt, cls} for the mode bar (timer / fuse)
   Flags: hearts (uses the 3-heart roster), lastStanding (winner = last alive), throwBtn, actBtn ('dodge'|'dash').
   Real rules only: no fake players, bots are labelled bots everywhere. ===== */

// bot difficulty (Settings → صعوبة البوتات). Bots never get perfect reactions: every value has jitter + mistakes.
const DIFF = {
  easy: { name: 'سهل', dodge: 0.22, eta: 0.36, throwMul: 1.5, aimErr: 0.9, speed: 2.2, react: 0.5, mistake: 0.35, greed: 0.55, hotWait: 1.4 },
  normal: { name: 'عادي', dodge: 0.45, eta: 0.3, throwMul: 1.0, aimErr: 0.38, speed: 2.5, react: 0.3, mistake: 0.15, greed: 0.85, hotWait: 0.9 },
  hard: { name: 'صعب', dodge: 0.66, eta: 0.27, throwMul: 0.78, aimErr: 0.14, speed: 2.75, react: 0.17, mistake: 0.05, greed: 1.0, hotWait: 0.55 },
  // the last boss of «ضد الكمبيوتر»: very hard, but still misses sometimes so a good player can win
  boss: { name: 'صعب جدًا', dodge: 0.8, eta: 0.25, throwMul: 0.6, aimErr: 0.07, speed: 2.95, react: 0.12, mistake: 0.03, greed: 1.0, hotWait: 0.45 }
};
const diff = () => DIFF[window.__srDiff || (typeof Profile !== 'undefined' && Profile.d && Profile.d.settings.diff) || 'normal'] || DIFF.normal;

const MODE_INFO = {
  classic: { name: 'حرب النعال', desc: 'ارم النعال وتفادَ الضربات!', s1: ['heart', 'الصحة', '100'], goal: 'آخر لاعب يبقى', icon: '🩴' },
  hot: { name: 'النعال الحار', desc: 'ارمه قبل لا ينفجر فيك!', s1: ['clock', 'المؤقت', '12 ث'], goal: 'آخر لاعب يبقى', icon: '🔥' },
  rain: { name: 'مطر النعال', desc: 'شرد من النعال الطايحة!', s1: ['heart', 'الصحة', '100'], goal: 'آخر لاعب يبقى', icon: '☔' },
  gold: { name: 'النعال الذهبي', desc: 'اجمع الذهب وانعل خصومك!', s1: ['clock', 'المدة', '1:15'], goal: 'أعلى نقاط', icon: '👑' }
};
const MODE_ORDER = ['classic', 'hot', 'rain', 'gold'];

class ModeBase {
  constructor(c) { this.c = c; this.hearts = true; this.lastStanding = true; this.throwBtn = true; this.actBtn = 'dodge'; }
  reset() { } begin() { } update() { } target() { return null; } canThrow() { return true; } heldMesh() { return null; }
  onRelease() { } onProjHit(f, p) { return this.c.hit(f, p.owner); } onProjEnd() { } bot() { return false; }
  hud(f) { let h = ''; for (let i = 0; i < COMBAT.hearts; i++) h += '<i class="' + (i < f.hearts ? '' : 'off') + '">♥</i>'; return '<span>' + this.c._nm(f) + '</span>' + h; }
  bar() { return null; } info() { return MODE_INFO[this.id]; } cleanup() { }
}
class ModeClassic extends ModeBase { get id() { return 'classic'; } }

// ---------------------------------------------------------------------------------------------------------------------
// النعال الحار — Hot Sandal: one burning sandal, 12 s fuse. Hit someone -> it's theirs (fuse keeps running, floor 4 s).
// Miss -> it flies back to the thrower. Fuse ends -> cartoon explosion, holder is out. Last one standing wins.
class ModeHot extends ModeBase {
  get id() { return 'hot'; }
  constructor(c) {
    super(c); this.hearts = false; this.FUSE = 12; this.MIN_AFTER_PASS = 4; this.PROTECT = 2.2;
    const g = this.mesh = new THREE.Group(), s = makeSandalMesh('hot'); g.add(s);
    const glow = this.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: FXGlowTex(), color: 0xff7a1a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85 }));
    glow.scale.setScalar(0.9); g.add(glow); g.visible = false; c.scene.add(g); this.wp = new THREE.Vector3();
  }
  reset() { this.holder = null; this.fuse = this.FUSE; this.flying = null; this.ret = null; this.pauseT = 0; this._detach(); this.mesh.visible = false; this.c.fighters.forEach(f => { f.protT = 0; f.grabT = 0; f.soot = false; }); SR_AUDIO.sizzle(0); this._tk = 0; }
  begin() { if (this.c.isHost()) this._newRound(true); }
  _detach() { if (this.mesh.parent) this.mesh.parent.remove(this.mesh); }
  _attach(f) {
    this._detach(); const m = this.mesh, s = f.char.scale || 1;
    if (f.char.hand) { m.scale.setScalar(1 / s); m.position.set(0, 0.07, 0); m.rotation.set(Math.PI / 2, 0, 0); f.char.hand.add(m); }
    else { m.scale.setScalar(1); m.position.set(0, 1.0, 0.3); f.actor.group.add(m); }
    m.visible = true;
  }
  _newRound(first) {
    const al = this.c.alive(); if (al.length < 2) return;
    const f = al[(Math.random() * al.length) | 0]; this.fuse = this.FUSE; this.give(f, false);
    this.c.ui.feed('🔥 النعال الحار عند ' + this.c._nm(f) + (first ? '' : ' — جولة جديدة'));
  }
  give(f, pass, fromNet) {
    const c = this.c, prev = this.holder; if (!f) return;
    if (this.flying) { const i = c.projectiles.indexOf(this.flying); if (i >= 0) c.projectiles.splice(i, 1); }
    this.holder = f; f.grabT = pass ? 0.75 : 0.35; this._attach(f); this.flying = null; this.ret = null;
    if (c.net && !fromNet) c.net.send({ k: 'hh', f: c.fid(f), p: pass ? 1 : 0, fuse: +Math.max(this.fuse, pass ? this.MIN_AFTER_PASS : 0).toFixed(2), by: prev ? c.fid(prev) : 0 });
    if (pass) { this.fuse = Math.max(this.fuse, this.MIN_AFTER_PASS); if (prev) prev.protT = this.PROTECT; SR_AUDIO.sfx('pass', f.pos); FX.text({ x: f.pos.x, y: 2.0, z: f.pos.z }, '🔥', 'big'); }
    if (f === this.c.me) { this.c.ui.flash('النعال الحار عندك! ارمه بسرعة', 'hot'); SR_AUDIO.vibrate(40); }
  }
  canThrow(f) { return f === this.holder && !this.flying && !this.ret && f.grabT <= 0; }
  heldMesh(f) { return f === this.holder ? this.mesh : null; }
  target(f) {
    if (f !== this.holder) return this.holder && !this.holder.dead ? this.holder : null;
    let best = null, bd = 1e9;
    for (const o of this.c.fighters) { if (o === f || o.dead || o.protT > 0) continue; const d = Math.hypot(o.pos.x - f.pos.x, o.pos.z - f.pos.z) + (f === this.c.me || !f.isBot ? 0 : Math.random() * 0.01); if (d < bd) { bd = d; best = o; } }
    if (!best) for (const o of this.c.fighters) { if (o === f || o.dead) continue; const d = Math.hypot(o.pos.x - f.pos.x, o.pos.z - f.pos.z); if (d < bd) { bd = d; best = o; } }
    if (f === this.c.me && this.c.me.pref && !this.c.me.pref.dead && this.c.me.pref !== f && !(this.c.me.pref.protT > 0)) return this.c.me.pref;
    return best;
  }
  onRelease(f, p) { this.flying = p; p.keepMesh = true; p.hot = true; p.trail = TRAILS.fire; }
  onProjHit(f, p) {
    if (f.protT > 0 || f === this.holder) return false;                 // protected (just passed it on): the sandal flies through
    const from = this.holder; FX.impact({ x: f.pos.x, y: 1.2, z: f.pos.z }, true); SR_AUDIO.sfx('hit', f.pos);
    f.char.playSequence(hitLight(true).map(s => Object.assign(s, { rate: 2 }))); f.invuln = 0.3;
    if (from) from.stats.hits++;
    this.c.ui.feed('🩴 ' + this.c._nm(from) + ' عطى النعال الحار لـ ' + this.c._nm(f));
    if (f === this.c.me) { FX.shake(0.07, 0.25); SR_AUDIO.vibrate(70); }
    this.give(f, true); return true;
  }
  onProjEnd(p) { if (p !== this.flying) return; this.flying = null; const s = p.mesh.position.clone(); this.ret = { t: 0, s }; }
  // online: 'hh' = holder changed (round start by the host, or a pass reported by the player who got hit), 'hx' = host says boom
  onNet(f, d) {
    const c = this.c;
    if (d.k === 'hh') { const t = c.byId(d.f); if (!t) return; const prev = this.holder; this.fuse = d.fuse; this.pauseT = 0;
      if (d.p) { const from = c.byId(d.by) || prev; if (from) from.stats.hits++; c.ui.feed('🩴 ' + c._nm(from) + ' عطى النعال الحار لـ ' + c._nm(t)); FX.impact({ x: t.pos.x, y: 1.2, z: t.pos.z }, true); SR_AUDIO.sfx('hit', t.pos); t.char.playSequence(hitLight(true).map(s => Object.assign(s, { rate: 2 }))); }
      else c.ui.feed('🔥 النعال الحار عند ' + c._nm(t));
      this.give(t, !!d.p, true); }
    else if (d.k === 'hx') { const t = c.byId(d.f); if (t && !t.dead) { if (this.holder !== t) { this.holder = t; } this._explode(t, true); } }
  }
  _explode(f, fromNet) {
    if (this.c.net && !fromNet) this.c.net.send({ k: 'hx', f: this.c.fid(f) });
    const pos = { x: f.pos.x, y: 1.1, z: f.pos.z };
    FX.explosion(pos); SR_AUDIO.sfx('boom', f.pos); SR_AUDIO.sizzle(0);
    const dm = Math.hypot(this.c.me.pos.x - f.pos.x, this.c.me.pos.z - f.pos.z); FX.shake(Math.max(0.03, 0.22 - dm * 0.025), 0.6);
    if (f === this.c.me) SR_AUDIO.vibrate([120, 40, 160]);
    if (this.flying) { const i = this.c.projectiles.indexOf(this.flying); if (i >= 0) this.c.projectiles.splice(i, 1); this.flying = null; }
    this.ret = null; this._detach(); this.mesh.visible = false; this.holder = null;
    f.soot = true; this.c.eliminate(f, null, '💥 انفجر النعال الحار في ' + this.c._nm(f) + '!');
    if (this.c.phase === 'fight') this.pauseT = 2.2;
  }
  update(dt) {
    const c = this.c;
    c.fighters.forEach(f => { f.protT = Math.max(0, (f.protT || 0) - dt); f.grabT = Math.max(0, (f.grabT || 0) - dt); if (f.soot && f.dead && Math.random() < dt * 6) FX.smoke({ x: f.pos.x, y: 0.5, z: f.pos.z }, 1, true); });
    if (this.pauseT > 0) { this.pauseT -= dt; if (this.pauseT <= 0 && c.isHost()) this._newRound(false); return; }
    if (!this.holder) return;
    this.fuse -= dt;
    // returning sandal (missed throw): arcs back into the thrower's hand
    if (this.ret) {
      const r = this.ret, h = this.holder; r.t += dt / 0.45; const tgt = new THREE.Vector3(h.pos.x, 1.2, h.pos.z), m = this.mesh;
      if (r.t >= 1) { this.ret = null; this._attach(h); }
      else { m.position.lerpVectors(r.s, tgt, r.t); m.position.y += Math.sin(r.t * Math.PI) * 0.8; m.rotation.y += dt * 14; }
    }
    // warning: glow pulse + sparks + sizzle + ticks speed up as the fuse burns
    const k = 1 - Math.max(0, this.fuse) / this.FUSE, rate = 2 + k * 14;
    this.glow.material.opacity = 0.55 + 0.4 * (0.5 + 0.5 * Math.sin(performance.now() / 1000 * rate)); this.glow.scale.setScalar(0.8 + k * 0.7);
    this.glow.material.color.setRGB(1, 0.55 - k * 0.35, 0.1);
    this.mesh.getWorldPosition(this.wp);
    if (this.mesh.visible && Math.random() < dt * (10 + k * 40)) FX.sparks(this.wp, 1 + (k > 0.6 ? 1 : 0));
    if (this.mesh.visible && k > 0.5 && Math.random() < dt * 5 * k) FX.smoke(this.wp, 1);
    SR_AUDIO.sizzle(0.2 + k * 0.8);
    const step = this.fuse > 6 ? 1 : this.fuse > 3 ? 0.5 : 0.25; this._tk = (this._tk || 0) + dt;
    if (this._tk >= step) { this._tk = 0; SR_AUDIO.sfx(this.fuse > 3 ? 'tock' : 'tick', null, this.holder === c.me ? 1 : 0.7); }
    if (this.fuse <= 0) { if (c.isHost()) this._explode(this.holder); else this.fuse = 0; }
  }
  hud(f) { return '<span>' + this.c._nm(f) + '</span>' + (f.dead ? '<b class="x">💥</b>' : f === this.holder ? '<b class="fire">🔥</b>' : ''); }
  bar() {
    if (this.pauseT > 0 || !this.holder) return { txt: '🔥 ' + (this.pauseT > 0 ? 'استعد…' : ''), cls: 'hot' };
    const s = Math.max(0, this.fuse); return { txt: '🔥 ' + s.toFixed(1) + ' · ' + this.c._nm(this.holder), cls: 'hot' + (s < 3 ? ' danger' : '') };
  }
  bot(b, dt) {
    const c = this.c, f = b.f, D = diff(), st = b.st || (b.st = {});
    if (c.phase !== 'fight' || f.dead) { b.a.move(dt, 0, 0, 0, c.cw, b.circle, null); return true; }
    c._botDodge(b);
    if (!c.canAct(f)) { b.a.move(dt, 0, 0, 0, c.cw, b.circle, c._others(f)); return true; }
    if (f === this.holder) {
      const t = this.target(f); if (!t) return true;
      const d = Math.hypot(t.pos.x - f.pos.x, t.pos.z - f.pos.z);
      st.hold = (st.hold || 0) + dt;
      if (this.canThrow(f) && d < 6.2 && st.hold > D.hotWait * (0.7 + Math.random() * 0.6) && Math.random() < dt * 4) { if (c.tryThrow(f)) { st.hold = 0; return true; } }
      c._botGoto(b, t.pos.x, t.pos.z, dt, d > 3 ? 1.12 : 0.6);
    } else {
      st.hold = 0; const h = this.holder;
      if (!h) { c._botWander(b, dt); return true; }
      st.thinkT = (st.thinkT || 0) - dt;
      if (st.thinkT <= 0 || !st.goal) { st.thinkT = D.react + Math.random() * 0.3; st.goal = c._fleePoint(f, h.pos, D.mistake); }
      const dh = Math.hypot(h.pos.x - f.pos.x, h.pos.z - f.pos.z);
      c._botGoto(b, st.goal.x, st.goal.z, dt, dh < 4 ? 1.05 : 0.75);
    }
    return true;
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// مطر النعال — Sandal Rain: sandals drop from the ceiling onto glowing warning markers. Patterns get nastier over time.
// 3 hearts, last one standing. No throwing; the action button becomes a short dash.
class ModeRain extends ModeBase {
  get id() { return 'rain'; }
  constructor(c) {
    super(c); this.throwBtn = false; this.actBtn = 'dash'; this.drops = []; this.pool = [];
    this.ringGeo = new THREE.RingGeometry(0.86, 1, 40); this.discGeo = new THREE.CircleGeometry(1, 40);
  }
  _get() {
    let o = this.pool.pop();
    if (!o) {
      const g = new THREE.Group(), rm = new THREE.MeshBasicMaterial({ color: 0xff4a2a, transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
      const dm = new THREE.MeshBasicMaterial({ color: 0xff7a3a, transparent: true, opacity: 0.25, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
      const ring = new THREE.Mesh(this.ringGeo, rm), disc = new THREE.Mesh(this.discGeo, dm); ring.rotation.x = disc.rotation.x = -Math.PI / 2; ring.position.y = 0.035; disc.position.y = 0.03;
      g.add(ring, disc); const s = makeSandalMesh('classic'); s.scale.setScalar(1.8); s.visible = false;
      o = { g, ring, disc, s }; this.c.scene.add(g); this.c.scene.add(s);
    }
    o.g.visible = true; return o;
  }
  _free(d) { d.o.g.visible = false; d.o.s.visible = false; this.pool.push(d.o); }
  reset() { this.drops.forEach(d => this._free(d)); this.drops = []; this.e = 0; this.spawnT = 1.4; this.c.fighters.forEach(f => { f.dashT = 0; f.dashCD = 0; }); }
  begin() { this.e = 0; this.spawnT = 0.8; }
  cleanup() { this.drops.forEach(d => this._free(d)); this.drops = []; }
  // walkable floor spot (not inside furniture, not hugging walls)
  ok(x, z, m) { const R = ROOM; return x > R.minX + 0.3 && x < R.maxX - 0.3 && z > R.minZ + 0.3 && z < R.maxZ - 0.3 && !this.c._solid(x, z, m == null ? 0.25 : m); }
  // near: fallback spot (the targeted fighter) so nobody becomes immune by hugging walls or furniture
  add(x, z, r, warn, delay, near) {
    if (!this.ok(x, z, 0.1)) { if (!near) return false; let k = 0.5, ok = false; for (let i = 0; i < 4 && !ok; i++, k += 0.5 / 4) { const px = x + (near.x - x) * k, pz = z + (near.z - z) * k; if (this.ok(px, pz, 0.05)) { x = px; z = pz; ok = true; } } if (!ok) { x = near.x; z = near.z; } }
    if (this._batch) this._batch.push([+x.toFixed(2), +z.toFixed(2), r, +warn.toFixed(2), +(delay || 0).toFixed(2)]);
    const o = this._get(), d = { x, z, r, T: warn + (delay || 0), t: warn + (delay || 0), w: warn, o };
    o.g.position.set(x, 0, z); o.g.scale.setScalar(r); o.ring.material.opacity = 0; o.disc.material.opacity = 0; this.drops.push(d); return true;
  }
  _wave() {
    const c = this.c, e = this.e, al = c.alive(); if (!al.length) return;
    const warn = Math.max(0.9, 1.45 - e * 0.0065), pick = () => al[(Math.random() * al.length) | 0];
    const W = [['rand', 1], ['aim', 0.9], ['line', e > 14 ? 0.7 : 0], ['ring', e > 28 ? 0.55 : 0], ['big', e > 38 ? 0.45 : 0], ['storm', e > 70 ? 0.5 : 0]];
    let tot = W.reduce((a, w) => a + w[1], 0), r = Math.random() * tot, kind = 'rand'; for (const w of W) { if ((r -= w[1]) <= 0) { kind = w[0]; break; } }
    const lead = (f, k) => ({ x: f.pos.x + (f.vx || 0) * warn * k, z: f.pos.z + (f.vz || 0) * warn * k });
    if (kind === 'rand') { const n = 1 + Math.min(4, Math.floor(e / 22)); for (let i = 0; i < n; i++) { const f = pick(), a = Math.random() * 6.28, rr = 0.6 + Math.random() * 3.2; this.add(f.pos.x + Math.cos(a) * rr, f.pos.z + Math.sin(a) * rr, 0.62, warn, i * 0.12, i === 0 ? f.pos : null); } }
    else if (kind === 'aim') al.forEach((f, i) => { const p = lead(f, 0.45); this.add(p.x, p.z, 0.6, warn, i * 0.08, { x: f.pos.x, z: f.pos.z }); });
    else if (kind === 'line') { const f = pick(), ax = Math.random() < 0.5, n = 9, sp = 0.95, off = (Math.random() - 0.5) * 0.6; for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * sp; this.add(ax ? f.pos.x + o : f.pos.x + off, ax ? f.pos.z + off : f.pos.z + o, 0.55, warn, i * 0.07, i === (n >> 1) ? { x: f.pos.x, z: f.pos.z } : null); } }
    else if (kind === 'ring') { const f = pick(), n = 8, gap = (Math.random() * n) | 0; for (let i = 0; i < n; i++) { if (i === gap) continue; const a = i / n * 6.28; this.add(f.pos.x + Math.cos(a) * 1.75, f.pos.z + Math.sin(a) * 1.75, 0.6, warn + 0.2); } this.add(f.pos.x, f.pos.z, 0.75, warn + 0.75, 0, { x: f.pos.x, z: f.pos.z }); }
    else if (kind === 'big') { const f = pick(), p = lead(f, 0.3); this.add(p.x, p.z, 1.25, warn + 0.45, 0, { x: f.pos.x, z: f.pos.z }); }
    else if (kind === 'storm') { for (let i = 0; i < 7; i++) { const x = ROOM.minX + 1 + Math.random() * (ROOM.maxX - ROOM.minX - 2), z = ROOM.minZ + 1 + Math.random() * (ROOM.maxZ - ROOM.minZ - 2); this.add(x, z, 0.65, warn + 0.1, i * 0.1); } }
    if (al.includes(c.me) && this.drops.some(d => Math.hypot(d.x - c.me.pos.x, d.z - c.me.pos.z) < d.r + 1.2 && d.t > d.w * 0.9)) SR_AUDIO.sfx('warn', null, 0.5);
  }
  update(dt) {
    const c = this.c; this.e += dt;
    c.fighters.forEach(f => { f.dashCD = Math.max(0, (f.dashCD || 0) - dt); f.dashT = Math.max(0, (f.dashT || 0) - dt); });
    this.spawnT -= dt;
    if (this.spawnT <= 0 && c.isHost()) { this._batch = c.net ? [] : null; this._wave(); if (this._batch && this._batch.length) c.net.send({ k: 'rd', a: this._batch }); this._batch = null; this.spawnT = Math.max(0.42, 1.55 - this.e * 0.016) * (c.alive().length <= 2 ? 0.85 : 1); }
    const now = performance.now() / 1000;
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i], o = d.o; d.t -= dt;
      const shown = d.t <= d.w; o.g.visible = shown; if (!shown) continue;
      const k = 1 - d.t / d.w;            // 0 -> 1 while warning
      o.ring.material.opacity = 0.55 + 0.4 * Math.sin(now * (8 + k * 14)) * 0.5 + 0.2; o.disc.material.opacity = 0.12 + k * 0.4; o.disc.scale.setScalar(0.25 + 0.75 * k);
      const fall = 0.5; if (d.t < fall) { o.s.visible = true; const y = 0.06 + (ROOM.H - 0.2) * (d.t / fall) * (d.t / fall); o.s.position.set(d.x, y, d.z); o.s.scale.setScalar(1.8 * d.r / 0.6); o.s.rotation.set(0.3 + d.t * 6, d.t * 9, 0.2); }
      if (d.t <= 0) { this.drops.splice(i, 1); this._free(d); this._impact(d); if (this.c.phase !== 'fight') return; }
    }
  }
  _impact(d) {
    const c = this.c; FX.dust({ x: d.x, z: d.z }, d.r); const dm = Math.hypot(c.me.pos.x - d.x, c.me.pos.z - d.z);
    SR_AUDIO.sfx('thud', { x: d.x, z: d.z }, d.r > 1 ? 1.2 : 0.7); if (dm < 3) FX.shake(d.r > 1 ? 0.09 : 0.035, 0.22);
    for (const f of c.fighters) { if (f.dead || f.invuln > 0 || f.remote) continue; if (Math.hypot(f.pos.x - d.x, f.pos.z - d.z) < d.r + 0.28) c.hit(f, null, '☔'); }
  }
  onNet(f, d) { if (d.k === 'rd') (d.a || []).forEach(q => this.add(q[0], q[1], q[2], q[3], q[4], { x: q[0], z: q[1] })); }
  hud(f) { return super.hud(f); }
  bar() { const t = this.e || 0, m = Math.floor(t / 60), s = Math.floor(t % 60); return { txt: '☔ ' + m + ':' + String(s).padStart(2, '0'), cls: 'rain' }; }
  // bots: score candidate escape points against every pending drop
  bot(b, dt) {
    const c = this.c, f = b.f, D = diff(), st = b.st || (b.st = {});
    if (c.phase !== 'fight' || f.dead || !c.canAct(f)) { b.a.move(dt, 0, 0, 0, c.cw, b.circle, c._others(f)); return true; }
    st.thinkT = (st.thinkT || 0) - dt;
    const danger = this._danger(f.pos.x, f.pos.z, 0);
    if (st.thinkT <= 0 || (danger > 0 && !st.flee)) {
      st.thinkT = D.react * (0.7 + Math.random() * 0.6);
      if (Math.random() < D.mistake * 0.5) { st.goal = st.goal || { x: f.pos.x, z: f.pos.z }; }   // mistake: keeps the old plan
      else { st.goal = this._safest(f, D); st.flee = danger > 0; }
    }
    if (danger > 0.5 && (f.dashCD || 0) <= 0 && Math.random() < dt * 6 * (1 - D.mistake)) c.tryDash(f);
    const g = st.goal || f.pos, dd = Math.hypot(g.x - f.pos.x, g.z - f.pos.z);
    if (dd < 0.25) { st.flee = false; b.a.move(dt, 0, 0, 0, c.cw, b.circle, c._others(f)); return true; }
    c._botGoto(b, g.x, g.z, dt, 1.12);
    return true;
  }
  _danger(x, z, eta) { let s = 0; for (const d of this.drops) { if (d.t > d.w + 0.2) continue; const m = Math.hypot(x - d.x, z - d.z) - (d.r + 0.45); if (m < 0 && d.t > eta - 0.05) s += (1 + -m) / (0.25 + Math.max(0, d.t)); } return s; }
  _safest(f, D) {
    const sp = D.speed * 1.1; let best = null, bs = 1e9;
    for (let i = 0; i < 16; i++) for (const r of [0, 0.9, 1.7, 2.6]) {
      if (r === 0 && i) continue; const a = i / 16 * 6.283, x = f.pos.x + Math.cos(a) * r, z = f.pos.z + Math.sin(a) * r;
      if (r && !this.ok(x, z, 0.35)) continue;
      const eta = r / sp; let s = this._danger(x, z, eta) * 10 + r * 0.25;
      const R = ROOM, wm = Math.min(x - R.minX, R.maxX - x, z - R.minZ, R.maxZ - z); if (wm < 1.5) s += (1.5 - wm) * 0.8;
      for (const o of this.c.fighters) if (o !== f && !o.dead) { const od = Math.hypot(o.pos.x - x, o.pos.z - z); if (od < 1.2) s += (1.2 - od); }
      s += Math.random() * D.mistake * 3;
      if (s < bs) { bs = s; best = { x, z }; }
    }
    return best || { x: f.pos.x, z: f.pos.z };
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// النعال الذهبي — Golden Sandal: collect golden sandals (1 pt, rare big one = 3 pts). A normal sandal hit makes the victim
// drop up to 2 points, which scatter and can be stolen. Highest score when the timer ends wins (tie: whoever got there first).
class ModeGold extends ModeBase {
  get id() { return 'gold'; }
  constructor(c) { super(c); this.hearts = false; this.lastStanding = false; this.DUR = 75; this.items = []; this.pool = []; }
  _get(big) {
    let o = this.pool.pop();
    if (!o) {
      const g = new THREE.Group(), s = makeSandalMesh('gold'); s.scale.setScalar(1.7); s.rotation.x = -1.15; g.add(s);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.22, 1.8, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd35a, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = 0.6; g.add(beam);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: FXGlowTex(), color: 0xffc23a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55 })); glow.scale.setScalar(1.1); g.add(glow);
      const base = new THREE.Mesh(new THREE.CircleGeometry(0.42, 28), new THREE.MeshBasicMaterial({ map: FXGlowTex(), color: 0xffb020, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5 }));
      base.rotation.x = -Math.PI / 2; base.position.y = -0.0; g.add(base); o = { g, s, glow, base }; this.c.scene.add(g);
    }
    o.g.visible = true; o.g.scale.setScalar(big ? 1.55 : 1); return o;
  }
  reset() { this._lf = -9; this.items.forEach(it => { it.o.g.visible = false; this.pool.push(it.o); }); this.items = []; this.time = this.DUR; this.spawnT = 0.5; this.bigT = 18 + Math.random() * 8; this.leader = null; this.c.fighters.forEach(f => { f.score = 0; f.scoreT = 0; }); this._tick = 0; }
  cleanup() { this.items.forEach(it => { it.o.g.visible = false; this.pool.push(it.o); }); this.items = []; }
  begin() { this.time = this.DUR; this._sid = 0; this._gt = 0; if (this.c.isHost()) for (let i = 0; i < 3 + Math.floor(this.c.fighters.length / 2); i++) this._spawn(false); }
  _spot() {
    const R = ROOM; for (let k = 0; k < 30; k++) {
      const x = R.minX + 1.2 + Math.random() * (R.maxX - R.minX - 2.4), z = R.minZ + 1.2 + Math.random() * (R.maxZ - R.minZ - 2.4);
      if (this.c._solid(x, z, 0.5)) continue; if (this.c.fighters.some(f => !f.dead && Math.hypot(f.pos.x - x, f.pos.z - z) < 1.6)) continue;
      if (this.items.some(it => Math.hypot(it.x - x, it.z - z) < 1.2)) continue; return { x, z };
    } return null;
  }
  // items carry ids so the host and every client agree on which one was picked (host: myNetId*100000 + n)
  _spawn(big, at, vel, id) {
    const c = this.c, p = at || this._spot(); if (!p) return; const o = this._get(big);
    if (id == null) { id = c.myNetId() * 100000 + (++this._sid); if (c.net) c.net.send({ k: 'gi', id, x: +p.x.toFixed(2), z: +p.z.toFixed(2), b: big ? 1 : 0, at: at ? 1 : 0, vx: vel ? +vel.x.toFixed(2) : 0, vz: vel ? +vel.z.toFixed(2) : 0 }); }
    const it = { id, o, x: p.x, z: p.z, y: at ? 1.0 : 0.45, vx: vel ? vel.x : 0, vz: vel ? vel.z : 0, vy: vel ? 3 : 0, air: !!vel, v: big ? 3 : 1, ph: Math.random() * 6, age: 0, lock: vel ? 0.45 : 0 };
    o.g.position.set(it.x, it.y, it.z); this.items.push(it); if (!at) FX.sparkle({ x: p.x, y: 0.5, z: p.z }, big ? 24 : 10);
    if (big) { this.c.ui.feed('✨ ظهر نعال ذهبي كبير (3 نقاط)!'); SR_AUDIO.sfx('lead', null, 0.6); }
  }
  _max() { return 3 + Math.ceil(this.c.fighters.length * 0.75); }
  update(dt) {
    const c = this.c, host = c.isHost(); this.time -= dt;
    if (c.net && host) { this._gt += dt; if (this._gt > 2) { this._gt = 0; c.net.send({ k: 'gt', t: +this.time.toFixed(2), s: c.fighters.map(f => [c.fid(f), f.score]) }); } }
    if (host) this.spawnT -= dt; if (this.spawnT <= 0) { this.spawnT = 1.1 + Math.random() * 0.8; if (this.items.filter(i => !i.air).length < this._max()) this._spawn(false); }
    if (host) this.bigT -= dt; if (this.bigT <= 0) { this.bigT = 16 + Math.random() * 10; this._spawn(true); }
    const t = performance.now() / 1000;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i], o = it.o; it.age += dt; it.lock = Math.max(0, it.lock - dt);
      if (it.air) { it.vy -= 9 * dt; it.x += it.vx * dt; it.z += it.vz * dt; it.y += it.vy * dt; const R = ROOM; it.x = clamp(it.x, R.minX + 0.6, R.maxX - 0.6); it.z = clamp(it.z, R.minZ + 0.6, R.maxZ - 0.6); if (it.y <= 0.45 && it.vy < 0) { it.y = 0.45; it.air = false; if (c._solid(it.x, it.z, 0.3)) { const s = this._spot(); if (s) { it.x = s.x; it.z = s.z; } } } }
      o.g.position.set(it.x, it.air ? it.y : 0.45 + Math.sin(t * 2.4 + it.ph) * 0.08, it.z); o.s.rotation.y = t * 2.2 + it.ph; o.glow.material.opacity = 0.4 + 0.25 * Math.sin(t * 4 + it.ph);
      if (Math.random() < dt * 1.2) FX.sparkle({ x: it.x, y: 0.6, z: it.z }, 1);
      if (it.air || it.lock > 0 || it.claimed) continue;
      for (const f of c.fighters) {
        if (f.dead || c.isDown(f) || f.remote) continue;            // online: each player picks up for themselves
        if (Math.hypot(f.pos.x - it.x, f.pos.z - it.z) < 0.62 * (it.v > 1 ? 1.3 : 1)) {
          if (c.net && !host) { it.claimed = true; o.g.visible = false; c.net.send({ k: 'gc', id: it.id }); break; }   // host confirms
          this._award(f, it); break;
        }
      }
    }
    // leader tracking
    const top = this._top();
    if (top && top !== this.leader && top.score > 0) { const was = this.leader; this.leader = top; const now = c.clock, loud = now - (this._lf || -9) > 3 && top.score >= 3; if (top === c.me) { if (loud) { c.ui.flash('أنت المتصدّر! 👑', 'gold'); SR_AUDIO.sfx('lead'); } } else if (was === c.me && loud) c.ui.flash(c._nm(top) + ' أخذ الصدارة!', ''); if (loud) { this._lf = now; c.ui.feed('👑 ' + c._nm(top) + ' تصدّر'); } }
    // last 10 s ticks
    if (this.time < 10 && this.time > 0) { this._tick += dt; if (this._tick >= 1) { this._tick = 0; SR_AUDIO.sfx('tick'); } }
    if (this.time <= 0) { this.time = 0; if (host) { const w = this._top() || c.me; if (c.net) c.net.send({ k: 'ge', w: c.fid(w), s: c.fighters.map(f => [c.fid(f), f.score]) }); c.finish(w); } }
  }
  _award(f, it, fromNet) {
    const c = this.c, i = this.items.indexOf(it); if (i >= 0) this.items.splice(i, 1);
    f.score += it.v; f.scoreT = c.clock; f.stats.gold += it.v; FX.sparkle({ x: it.x, y: 0.7, z: it.z }, 16);
    FX.text({ x: it.x, y: 1.4, z: it.z }, '+' + it.v, 'gold' + (it.v > 1 ? ' big' : '')); SR_AUDIO.sfx('pickup', f.pos, f === c.me ? 1 : 0.6);
    it.o.g.visible = false; this.pool.push(it.o);
    if (c.net && !fromNet) c.net.send({ k: 'gg', id: it.id, f: c.fid(f), s: f.score });
  }
  _drop(f) {                                   // (host / offline) victim drops up to 2 points as flying golden sandals
    const c = this.c, n = Math.min(2, f.score); if (n <= 0) { if (c.net) c.net.send({ k: 'gd', f: c.fid(f), s: f.score, n: 0 }); return; }
    f.score -= n; SR_AUDIO.sfx('drop', f.pos); FX.text({ x: f.pos.x, y: 1.9, z: f.pos.z }, '-' + n, 'red');
    if (c.net) c.net.send({ k: 'gd', f: c.fid(f), s: f.score, n });
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, sp = 1.6 + Math.random() * 1.4; this._spawn(false, { x: f.pos.x, z: f.pos.z }, { x: Math.cos(a) * sp, z: Math.sin(a) * sp }); }
  }
  _hitFx(f) { FX.impact({ x: f.pos.x, y: 1.2, z: f.pos.z }); SR_AUDIO.sfx('hit', f.pos); f.char.playSequence(hitLight()); f.invuln = 1.5; this.c._dropHeld(f); f.char.dodgeT = -1; f.char.dodgeAmt = 0; }
  // a remote player reported being hit on their own screen
  netHit(f, by) { if (by) by.stats.hits++; this._hitFx(f); if (this.c.isHost()) this._drop(f); }
  onNet(f, d) {
    const c = this.c, host = c.isHost();
    if (d.k === 'gi') { if (!this.items.some(it => it.id === d.id)) this._spawn(!!d.b, d.at || d.vx || d.vz ? { x: d.x, z: d.z } : { x: d.x, z: d.z }, d.vx || d.vz ? { x: d.vx, z: d.vz } : null, d.id); const it = this.items.find(x => x.id === d.id); if (it && !d.vx && !d.vz) { it.air = false; it.y = 0.45; it.lock = 0; } }
    else if (d.k === 'gc' && host) { const it = this.items.find(x => x.id === d.id && !x.claimed); if (it) this._award(f, it); }
    else if (d.k === 'gg') { const w = c.byId(d.f); let it = this.items.find(x => x.id === d.id); if (!w) return; if (it) this._award(w, it, true); else { w.score = d.s; } w.score = d.s; }
    else if (d.k === 'gd') { const v = c.byId(d.f); if (!v) return; if (d.n > 0) { SR_AUDIO.sfx('drop', v.pos); FX.text({ x: v.pos.x, y: 1.9, z: v.pos.z }, '-' + d.n, 'red'); } v.score = d.s; }
    else if (d.k === 'gt') { this.time = d.t; (d.s || []).forEach(([id, sc]) => { const x = c.byId(id); if (x) x.score = sc; }); }
    else if (d.k === 'ge') { (d.s || []).forEach(([id, sc]) => { const x = c.byId(id); if (x) x.score = sc; }); c.finish(c.byId(d.w) || c.me); }
  }
  _top() { let b = null; for (const f of this.c.fighters) { if (!b || f.score > b.score || (f.score === b.score && f.score > 0 && f.scoreT < b.scoreT)) b = f; } return b && b.score > 0 ? b : null; }
  onProjHit(f, p) {
    const c = this.c; if (f.invuln > 0 || f.dead) return false;
    this._hitFx(f); if (p.owner) p.owner.stats.hits++;
    if (c.net && f === c.me) c.net.send({ k: 'ht', by: c.fid(p.owner) });
    if (c.isHost()) this._drop(f);
    if (f === c.me) { FX.shake(0.08, 0.3); SR_AUDIO.vibrate(60); }
    return true;
  }
  target(f) {
    if (f !== this.c.me || !this.c.me.pref || this.c.me.pref.dead) return null;
    return this.c.me.pref;
  }
  hud(f) { const lead = this.leader === f && f.score > 0; return (lead ? '<b class="crown">👑</b>' : '') + '<span>' + this.c._nm(f) + '</span><b class="sc">' + (f.score || 0) + '</b>'; }
  bar() { const s = Math.max(0, Math.ceil(this.time)), m = Math.floor(s / 60); return { txt: '⏱ ' + m + ':' + String(s % 60).padStart(2, '0'), cls: 'gold' + (s <= 10 ? ' danger' : '') }; }
  bot(b, dt) {
    const c = this.c, f = b.f, D = diff(), st = b.st || (b.st = {});
    if (c.phase !== 'fight' || f.dead) { b.a.move(dt, 0, 0, 0, c.cw, b.circle, null); return true; }
    c._botDodge(b);
    if (!c.canAct(f)) { b.a.move(dt, 0, 0, 0, c.cw, b.circle, c._others(f)); return true; }
    // throw at the leader (or whoever is close) now and then
    st.throwT = (st.throwT ?? (1.5 + Math.random() * 2)) - dt;
    const top = this._top(), near = c.targetOf(f);
    let tgt = (top && top !== f && Math.random() < 0.6) ? top : near;
    if (st.throwT <= 0 && tgt && Math.hypot(tgt.pos.x - f.pos.x, tgt.pos.z - f.pos.z) < 6.5 && (tgt.score > 0 || Math.random() < 0.35)) {
      f.pref = tgt; if (c.tryThrow(f)) { st.throwT = (2.2 + Math.random() * 2.4) * D.throwMul; return true; }
    }
    // pick the best item: value / distance, avoid items someone else is clearly closer to
    st.thinkT = (st.thinkT || 0) - dt;
    if (st.thinkT <= 0 || !st.item || !this.items.includes(st.item)) {
      st.thinkT = D.react + Math.random() * 0.4; let best = null, bs = -1e9;
      for (const it of this.items) {
        if (it.air && it.vy > 0) continue; const d = Math.hypot(it.x - f.pos.x, it.z - f.pos.z);
        let other = 1e9; for (const o of c.fighters) if (o !== f && !o.dead) other = Math.min(other, Math.hypot(it.x - o.pos.x, it.z - o.pos.z));
        let s = it.v * 3 / (d + 1) - (other < d * 0.7 ? 1.2 : 0) + Math.random() * (1 - D.greed);
        if (s > bs) { bs = s; best = it; }
      }
      st.item = best;
    }
    if (st.item) c._botGoto(b, st.item.x, st.item.z, dt, 1.12); else c._botWander(b, dt);
    return true;
  }
}

const MODES = { classic: ModeClassic, hot: ModeHot, rain: ModeRain, gold: ModeGold };
let _fxGlow = null;
function FXGlowTex() {
  if (_fxGlow) return _fxGlow; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return (_fxGlow = new THREE.CanvasTexture(c));
}
window.MODE_INFO = MODE_INFO; window.DIFF = DIFF;
