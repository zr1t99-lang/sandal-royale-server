/* ===== 08d Combat: hearts, sandal throw, timed dodge, progressive hit reactions, lock-on, countdown, winner =====
   Fighter-agnostic: the player and any opponent are "fighters" wrapping an actor { pos, facing, character, sync() }.
   Rules per game mode live in 08_combat_modes.js (classic Diwaniya / Hot Sandal / Sandal Rain / Golden Sandal).
   Feedback: FX particles + shake (08_fx.js), procedural audio (08_audio.js), vibration where supported.
   UI is plain DOM (outside React) so it can never interfere with the joystick / touch-camera handlers. */
const COMBAT = {
  hearts: 6,            // hits to knock out (shown as a 100 HP health bar: ~17 per hit)
  maxHP: 100,
  aimLead: 1.0,       // 1 = full target leading for the player's auto-aim (walking can't dodge it; only the timed crouch can)
  throwSpeed: 9.5, gravity: 6, aimY: 1.3,        // sandal is aimed at upper-body height
  hitRadius: 0.4, standTop: 1.55, crouchTop: 1.1,  // hitbox: standing 0..1.55 m, fully crouched 0..1.1 m (sandal flies ~1.3 m at the target)
  throwCooldown: 0.35, dodgeCooldown: 1.5,         // dodge cooldown starts when the 0.6 s dodge ends
  hitInvuln: 1.2, downGrace: 0.6,
  countdownStep: 0.9,
  dash: { dur: 0.32, mul: 2.0, cd: 2.0 },
  botCount: 3,
  bot: { on: true, near: 3.0, far: 5.6, throwMin: 1.5, throwMax: 3.0 }
};
const hpOf = h => Math.round(Math.max(0, h) / COMBAT.hearts * COMBAT.maxHP);
const BOT_NAMES = ['أم فهد', 'بو مشعل', 'دانة', 'سالم', 'أم ناصر'];      // same order as BOT_LOOKS (grandma, uncle, girl, boy, grandma)
const DOWN_CLIPS = { fall: 1, fly: 1, arise: 1, ko: 1 };
// hit reactions: random looks, always the same length. light = stays standing (0.8 s), heavy = knocked over and gets back up (~3 s)
const HIT_LIGHT = [{ key: 'hit', t0: 0, t1: 1.2, rate: 1.5 }, { key: 'slap', t0: 0.25, t1: 1.45, rate: 1.5 }, { key: 'zap', t0: 0.3, t1: 1.5, rate: 1.5 }];
const HIT_HEAVY = [{ key: 'fall', t0: 0, t1: 2.27, rate: 1.4, hold: 0.35 }, { key: 'fly', t0: 0, t1: 1.5, rate: 1.0, hold: 0.45 }];
const ARISE_STEP = { key: 'arise', t0: 0.45, t1: 1.75, rate: 1.3 };
const hitLight = hot => [Object.assign({}, hot ? HIT_LIGHT[2] : HIT_LIGHT[Math.random() < 0.5 ? 0 : 1])];
const hitHeavy = () => [Object.assign({}, HIT_HEAVY[Math.random() < 0.5 ? 0 : 1]), Object.assign({}, ARISE_STEP)];
const KILL_LINES = ['{k} طيّح {v}! 🩴', '{k} نعّل {v} وطلّعه! 🩴', '{v} انتعل وطلع من الجولة!', '{k} ما رحم {v} 😂', 'ضربة نعال من {k} على {v}!'];

// sandal looks (cosmetics + mode variants). [sole, footbed, strap, metal, emissive]
const SANDAL_SKINS = {
  classic: [0x5a3118, 0xd8b27c, 0x2a1a10], black: [0x1b1b20, 0x34343c, 0x0e0e10], white: [0xdcd8d0, 0xfbf8f2, 0x9a958c],
  kuwait: [0x0f5a86, 0xf3e6c8, 0xd9a52a], pink: [0xe0508e, 0xffc6dd, 0xa4135a], camo: [0x4b5320, 0x8a8a5c, 0x2f3418],
  sadu: [0x8e1c22, 0xf6ead2, 0x1d2146], ice: [0x3f9fe0, 0xe8f8ff, 0x1d6fd6, 0.3, 0x0a2a55], neon: [0x3a1a7a, 0xff5fd0, 0x8a3cff, 0.2, 0x7a1fc0],
  royal: [0xc99a2e, 0xffe08a, 0x7a5410, 0.85], gold: [0xd9a52a, 0xffd56a, 0x9a6a12, 0.9, 0x3a2200], hot: [0x7a1606, 0xff6a1a, 0x2a0a04, 0, 0xff3a00]
};
// geometry + materials are shared (cached per skin) so thousands of throws never leak GPU memory
const _SG = {}, _SM = {};
function makeSandalMesh(skin) {
  if (!SANDAL_SKINS[skin]) skin = 'classic';
  if (!_SG.sole) { const cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 18); _SG.sole = cyl; _SG.arc = new THREE.TorusGeometry(0.05, 0.008, 6, 10, Math.PI); _SG.post = new THREE.CylinderGeometry(0.008, 0.008, 0.04, 6); _SG.blk = new THREE.BoxGeometry(0.104, 0.008, 0.06); }
  if (!_SM[skin]) {
    const S = SANDAL_SKINS[skin], mt = S[3] || 0, em = S[4] || 0;
    const M = (c, r) => new THREE.MeshStandardMaterial({ color: c, roughness: mt ? 0.3 : r, metalness: mt, envMapIntensity: mt ? 0.9 : 0.3, emissive: em, emissiveIntensity: em ? 0.9 : 0 });
    _SM[skin] = { rubber: M(S[0], 0.7), bed: M(S[1], 0.8), strap: M(S[2], 0.6), blk: M(0x111111, 0.6) };
  }
  const T = _SM[skin], g = new THREE.Group();
  const sole = new THREE.Mesh(_SG.sole, T.rubber); sole.scale.set(0.115, 0.026, 0.285); g.add(sole);
  const top = new THREE.Mesh(_SG.sole, T.bed); top.scale.set(0.1, 0.006, 0.26); top.position.y = 0.016; g.add(top);
  const arc = new THREE.Mesh(_SG.arc, T.strap); arc.position.set(0, 0.016, 0.035); arc.rotation.y = Math.PI / 2; g.add(arc);
  const post = new THREE.Mesh(_SG.post, T.strap); post.position.set(0, 0.03, 0.1); g.add(post);
  return g;
}
// a sandal held in the right hand: heel inside the closed fist, the rest sticking out past the thumb (GLBCharacter curls the fingers)
// Worked out from each body's own hand bones (the four rigs point their hand axes differently):
// F = along the fingers, T = across the knuckles toward the thumb, N = F x T (out of the back of the hand).
// grandma's hand has no finger bones (her fist is modelled), so her grip is set by hand
const GRIP_FIX = { grandma: { z: [0.74, 0.15, 0.66], y: [0.01, -0.94, 0.3], p: [0.05, 0.08, 0.06] } };
function sandalGrip(m, c) {
  m.userData.grip = 1; m.scale.setScalar(1 / ((c && c.scale) || 1));
  const B = c && c.bones; if (!B || !c.hand) { m.position.set(0, 0.07, 0); m.rotation.set(Math.PI / 2, 0, 0); return m; }
  let g = c._grip; if (!g || g.id !== c.charId) {
    const V = THREE.Vector3, fx = GRIP_FIX[c.charId];
    if (fx) { const Z = new V(...fx.z).normalize(), Y = new V(...fx.y); Y.addScaledVector(Z, -Y.dot(Z)).normalize(); g = c._grip = { id: c.charId, q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V().crossVectors(Y, Z), Y, Z)), p: new V(...fx.p) }; m.position.copy(g.p); m.quaternion.copy(g.q); return m; }
    let F = new V(0, 1, 0), T = new V(0, 0, 1), L = 0.14;
    if (B.RightHandMiddle1 && B.RightHandIndex1 && B.RightHandPinky1) {
      const mid = B.RightHandMiddle1.position; L = mid.length(); F = mid.clone().normalize();
      T = new V().subVectors(B.RightHandIndex1.position, B.RightHandPinky1.position); T.addScaledVector(F, -T.dot(F)).normalize();
    }
    const N = new V().crossVectors(F, T), Z = T.clone().addScaledVector(F, 0.8).addScaledVector(N, 0.55).normalize(), Y = N.clone().negate(); Y.addScaledVector(Z, -Y.dot(Z)).normalize();
    const X = new V().crossVectors(Y, Z);
    g = c._grip = { id: c.charId, q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)), p: new V().addScaledVector(N, -0.2 * L).addScaledVector(F, 0.75 * L).addScaledVector(T, 0.55 * L) };
  }
  m.position.copy(g.p); m.quaternion.copy(g.q); return m;
}
const TRAILS = { sparkle: [[1, 0.85, 0.3], [1, 1, 0.7]], fire: [[1, 0.5, 0.1], [1, 0.25, 0.05], [1, 0.8, 0.3]], rainbow: [[1, 0.3, 0.3], [1, 0.7, 0.2], [1, 1, 0.3], [0.3, 1, 0.4], [0.3, 0.6, 1], [0.7, 0.4, 1]], mint: [[0.4, 1, 0.8], [0.7, 1, 1]],
  ice: [[0.5, 0.85, 1], [0.9, 1, 1]], pink: [[1, 0.35, 0.8], [1, 0.75, 0.95], [1, 1, 1]], royal: [[0.7, 0.35, 1], [1, 0.85, 0.3], [0.95, 0.6, 1]] };

class DummyActor {
  constructor(scene, x, z, facing, look) {
    this.pos = new THREE.Vector3(x, 0, z); this.facing = facing || 0; this.radius = 0.32;
    this.group = new THREE.Group(); this.character = createCharacter(look); this.group.add(this.character.root);
    const blob = new THREE.Mesh(new THREE.CircleGeometry(0.46, 24), new THREE.MeshBasicMaterial({ map: softShadowTex(), transparent: true, depthWrite: false, opacity: 0.8 }));
    blob.rotation.x = -Math.PI / 2; blob.position.y = 0.025; this.group.add(blob); scene.add(this.group); this.sync();
  }
  // bot locomotion: same collision rules as the player; the foe's own collider (the 'opponent' circle) is parked while it resolves itself
  move(dt, dx, dz, speed, cw, circle, other) {
    const px = this.pos.x, pz = this.pos.z, f0 = this.facing, len = Math.hypot(dx, dz);
    this.moving = len > 0.05;
    if (this.moving && cw) {
      let d = Math.atan2(dx, dz) - this.facing; d = Math.atan2(Math.sin(d), Math.cos(d)); this.facing += d * Math.min(1, dt * 10);
      this.pos.x += dx / len * speed * dt; this.pos.z += dz / len * speed * dt;
      if (circle) circle.x = 1e6;
      cw.resolve(this.pos, this.radius);
      if (other) for (const o of (Array.isArray(other) ? other : [other])) { const ox = this.pos.x - o.x, oz = this.pos.z - o.z, dd = Math.hypot(ox, oz), min = this.radius + 0.32; if (dd < min && dd > 1e-6) { this.pos.x = o.x + ox / dd * min; this.pos.z = o.z + oz / dd * min; cw.resolve(this.pos, this.radius); } }
    }
    if (circle) { circle.x = this.pos.x; circle.z = this.pos.z; }
    this._sp = Math.hypot(this.pos.x - px, this.pos.z - pz) / Math.max(dt, 1e-4);
    this._tr = Math.atan2(Math.sin(this.facing - f0), Math.cos(this.facing - f0)) / Math.max(dt, 1e-4);
  }
  update(dt) {
    this.vS = damp(this.vS || 0, this._sp || 0, 18, dt); this.tS = damp(this.tS || 0, this._tr || 0, 14, dt);
    this.character.update(dt, { speed: this.vS, turnRate: this.tS }); this._sp = 0; this._tr = 0; this.sync();
  }
  sync() { this.group.position.set(this.pos.x, 0, this.pos.z); this.group.rotation.y = this.facing; }
}

class Fighter {
  constructor(id, name, actor) {
    this.id = id; this.name = name; this.actor = actor;
    this.hearts = COMBAT.hearts; this.dead = false;
    this.invuln = 0; this.throwCD = 0; this.dodgeCD = 0; this.held = null; this.score = 0;
    this.stats = Fighter.blank();
  }
  static blank() { return { throws: 0, hits: 0, taken: 0, dodges: 0, elims: 0, gold: 0 }; }
  get char() { return this.actor.character; }
  get pos() { return this.actor.pos; }
}

class Combat {
  constructor(scene, player) {
    this.scene = scene; this.player = player; this.cw = null;
    this.lockOn = false; this.celebrated = false; this.menuOpen = true; this.cel = new CelebrationScene(scene); this.matches = 0;
    this.phase = 'waiting'; this.t = 0; this.clock = 0; this.winner = null; this.projectiles = []; this.log = []; this.paused = false;
    this.spawn = player.pos.clone();
    FX.init(scene);
    this.me = new Fighter('p1', Profile.d.name, player);
    this.bots = [];                                   // pool of { f: Fighter, a: DummyActor, circle, st }
    this.fighters = [this.me];
    this._wire(this.me);
    this.modes = {}; this.setMode(Profile.d.mode || 'classic');
    this.setBotCount(COMBAT.botCount);
    this._faceEach();
    this._buildMarker();
    this.ui = new CombatUI(this);
    window.__combat = this;
  }

  // ---------- helpers ----------
  _wire(f) { f.char.onEvent = n => { if (n === 'release') this._release(f); }; f.char.onDodgeEnd = () => { f.dodgeCD = COMBAT.dodgeCooldown * (hpOf(f.hearts) <= 25 ? 0.85 : 1); }; }
  _nm(f) { return f ? String(f.name).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])) : ''; }
  setMode(id) {
    if (!MODES[id]) id = 'classic';
    if (this.mode && this.mode.id !== id) { try { this.mode.reset(); } catch (e) { } }
    this.modeId = id; this.mode = this.modes[id] || (this.modes[id] = new MODES[id](this));
    if (this.ui) this.ui.refresh();
  }
  // number of opponents (1-5): pool of bot actors is created lazily; unused ones are hidden and not simulated
  setBotCount(n) {
    n = Math.max(1, Math.min(5, n | 0)); COMBAT.botCount = n;
    while (this.bots.length < n) {
      const i = this.bots.length, a = new DummyActor(this.scene, 4.6, -0.6, 0, Cosmetics.botLook(i)), f = new Fighter('p' + (i + 2), BOT_NAMES[i], a);
      f.isBot = true; f.cos = Cosmetics.botLook(i); this._wire(f); const b = { f, a, circle: null, st: null }; this.bots.push(b);
      Cosmetics.applyLook(a.character, f.cos);
      if (this.cw) { this.cw.addCircle('opponent', 1e6, 0, 0.38, 1.6); b.circle = this.cw.circles[this.cw.circles.length - 1]; }
    }
    this.bots.forEach((b, i) => { b.a.group.visible = i < n; b.f.name = BOT_NAMES[i]; if (i >= n && b.circle) b.circle.x = 1e6; });
    this.active = this.bots.slice(0, n); this.fighters = [this.me, ...this.active.map(b => b.f)];
    this.foe = this.bots[0].f; this.dummy = this.bots[0].a;          // first opponent (kept for tests / single-opponent tools)
    this._placeBots(); if (this.ui) this.ui.refresh();
  }
  _solid(x, z, m) {                                 // furniture / walls only (bots' own colliders ignored)
    const cw = this.cw; if (!cw) return false;
    for (const o of cw.boxes) if (x > o.x0 - m && x < o.x1 + m && z > o.z0 - m && z < o.z1 + m) return true;
    for (const c of cw.circles) { if (c.name === 'opponent') continue; const dx = x - c.x, dz = z - c.z; if (dx * dx + dz * dz < (c.r + m) * (c.r + m)) return true; }
    return false;
  }
  _spawnPoints(n) {
    const sp = this.spawn, cw = this.cw, pts = [];
    if (n === 1) return [{ x: 4.6, z: -0.6 }];
    const ok = (x, z) => x > ROOM.minX + 1 && x < ROOM.maxX - 1 && z > ROOM.minZ + 1 && z < ROOM.maxZ - 1 && (!cw || !this._solid(x, z, 0.55)) && pts.every(q => Math.hypot(q.x - x, q.z - z) > 1.7);
    for (let i = 0; i < n; i++) {
      const base = -0.39 + i * Math.PI * 2 / n; let got = null;
      for (const r of [4.2, 3.4, 5.0, 2.8, 5.8]) { for (const da of [0, 0.25, -0.25, 0.5, -0.5, 0.8, -0.8]) { const x = sp.x + Math.cos(base + da) * r, z = sp.z + Math.sin(base + da) * r; if (ok(x, z)) { got = { x, z }; break; } } if (got) break; }
      pts.push(got || { x: sp.x + Math.cos(base) * 3.5, z: sp.z + Math.sin(base) * 3.5 });
    }
    return pts;
  }
  _placeBots() {
    const pts = this._spawnPoints(this.active.length);
    this.active.forEach((b, i) => {
      const q = (this.net && b.f.slot >= 0) ? this._spawnPoints(this.slots.length)[b.f.slot] : pts[i];
      b.a.pos.set(q.x, 0, q.z); b.a.moving = false; b.f.tgt = null; b.f.seen = false; b.st = null; b.f._lp = null; b.f.vx = b.f.vz = 0; b.f.pref = null;
      if (b.circle) { b.circle.x = b.a.pos.x; b.circle.z = b.a.pos.z; }
    });
    this._faceEach();
  }
  _faceEach() {
    const a = this.me.pos, nb = this.active.slice().sort((p, q) => Math.hypot(p.a.pos.x - a.x, p.a.pos.z - a.z) - Math.hypot(q.a.pos.x - a.x, q.a.pos.z - a.z))[0];
    if (nb) this.player.facing = Math.atan2(nb.a.pos.x - a.x, nb.a.pos.z - a.z);
    this.active.forEach(b => { b.a.facing = Math.atan2(a.x - b.a.pos.x, a.z - b.a.pos.z); b.a.sync(); });
    this.player.sync();
  }
  alive() { return this.fighters.filter(f => !f.dead); }
  _others(f) { return this.fighters.filter(x => x !== f && !x.dead).map(x => x.pos); }
  targetOf(f) {
    const m = this.mode.target(f); if (m) return m;
    if (this.modeId === 'hot') return null;
    if (f === this.me && f.pref && !f.pref.dead && f.pref !== f) return f.pref;
    if (f.isBot && f.pref && !f.pref.dead && f.pref !== f) return f.pref;
    let best = null, bd = 1e9; this.fighters.forEach(o => { if (o === f || o.dead) return; const d = Math.hypot(o.pos.x - f.pos.x, o.pos.z - f.pos.z); if (d < bd) { bd = d; best = o; } }); return best;
  }
  // player target switching (lock-on ⇄ button): cycles through living opponents by distance
  cycleTarget() {
    const me = this.me, list = this.fighters.filter(o => o !== me && !o.dead && !(this.modeId === 'hot' && o.protT > 0)).sort((p, q) => Math.hypot(p.pos.x - me.pos.x, p.pos.z - me.pos.z) - Math.hypot(q.pos.x - me.pos.x, q.pos.z - me.pos.z));
    if (list.length < 2) return; const cur = this.targetOf(me), i = list.indexOf(cur); me.pref = list[(i + 1) % list.length]; SR_AUDIO.sfx('click');
  }
  isDown(f) { const k = f.char.seqKey; return !!(k && DOWN_CLIPS[k]) || (f.char.seq && f.char.seq.done); }
  canAct(f) { return this.phase === 'fight' && !this.paused && !f.dead && f.char.ready && !f.char.busy && !f.char.dodging; }
  movementLocked() {
    const f = this.me;
    if (this.phase === 'waiting' || this.phase === 'countdown' || this.phase === 'over' || this.phase === 'lobby' || this.paused) return true;
    return f.dead || f.char.busy || f.char.dodging;
  }
  speedMul(f) { let m = 1; if ((f.dashT || 0) > 0) m *= COMBAT.dash.mul; if (this.modeId === 'hot' && this.mode.holder === f) m *= 1.08; return m; }
  hitTop(f) { return COMBAT.standTop - (COMBAT.standTop - COMBAT.crouchTop) * f.char.dodgeAmt; }
  // camera follows me, or (once I'm out) the most relevant fighter still in the match
  camTarget() {
    if (!this.me.dead || this.phase !== 'fight') { this.spec = null; return this.me.pos; }
    if (!this.spec || this.spec.dead) { const al = this.alive(); this.spec = al.sort((a, b) => (b.score || 0) - (a.score || 0) || b.hearts - a.hearts)[0] || null; }
    return this.spec ? this.spec.pos : this.me.pos;
  }

  // ---------- round flow ----------
  startCountdown() { this.phase = 'countdown'; this.t = 0; this._cn = -1; this.winner = null; this.celebrated = false; this.ui.setWinner(null); this.ui.intro(); }
  // called by the matchmaking screen when it hands over to gameplay (menu -> countdown): `opponents` bots, camera lock from the saved setting
  beginMatch(opponents) {
    Maps.set(this.nextMap || Maps.resolve(Profile.d.map)); this.nextMap = null;
    this._netOff(); this.menuOpen = false; this.matches++; this.setMode(Profile.d.mode || 'classic'); this.setBotCount(opponents); this.me.name = Profile.d.name;
    Cosmetics.applyLook(this.me.char, Profile.d.equip);
    this.lockOn = !!Profile.d.settings.lockPref; this.ui.syncLock(); this.restart(); this.ui.showMenu(false);
  }
  // ---------- online: every client owns its own fighter; the room host owns shared mode state (see 08_net.js) ----------
  _netOff(keep) { if (this.net && !keep) { try { if (window.Social && this.net === Social.net) this.net.leaveRoom(); else this.net.leave(); } catch (e) { } } this.net = null; this.me.netId = 0; this.bots.forEach((b, i) => { if (b.f.remote) { b.f.cos = Cosmetics.botLook(i); Cosmetics.applyLook(b.a.character, b.f.cos); } b.f.remote = false; b.f.isBot = true; b.f.netId = null; b.f.buf = null; }); this.ui.netInfo(); }
  isHost() { return !this.net || this.net.isHost; }
  myNetId() { return this.net ? this.net.id : 0; }
  fid(f) { return f === this.me ? this.myNetId() : f && f.netId; }
  byId(id) { return this.net && id === this.net.id ? this.me : this.remoteOf(id); }
  beginOnline(net, list, mode) {
    Maps.set(net.map || 'majlis');
                     // list = [{id,name}] in the same order on every client
    this.net = net; this.menuOpen = false; this.matches++; const n = list.length;
    this.setMode(MODES[mode] ? mode : 'classic');
    this.setBotCount(n - 1); this.me.name = Profile.d.name; this.me.netId = net.id;
    Cosmetics.applyLook(this.me.char, Profile.d.equip);
    this.slots = list.map(p => p.id); this.mySlot = this.slots.indexOf(net.id);
    const others = list.filter(p => p.id !== net.id);
    this.active.forEach((b, i) => { b.f.remote = true; b.f.isBot = false; b.f.netId = others[i].id; b.f.name = others[i].name; b.f.tgt = null; b.f.buf = []; b.f.slot = this.slots.indexOf(others[i].id); b.f.cos = Cosmetics.look(); Cosmetics.applyLook(b.a.character, b.f.cos); });
    net.on.relay = (from, d) => this.onNet(from, d);
    net.on.left = id => this.onPlayerLeft(id);
    net.on.closed = () => { if (this.net === net) { this.ui.flash('انقطع الاتصال بالسيرفر', 'out'); this.net = null; setTimeout(() => this.backToMenu(), 1800); } };
    net.on.status = st => this.ui.netInfo(st);
    this.lockOn = !!Profile.d.settings.lockPref; this.ui.syncLock(); this.restart(); this.ui.showMenu(false); this.ui.netInfo();
    this.net.send({ k: 'lk', c: Profile.d.equip });         // my cosmetics, so the others see my dishdasha / sandal
  }
  remoteOf(id) { const b = this.active.find(x => x.f.netId === id); return b && b.f; }
  onNet(from, d) {
    const f = this.remoteOf(from); if (!f || !d) return;
    if (d.k === 's') {                    // position snapshot -> interpolation buffer (rendered ~110 ms in the past)
      const now = performance.now(); (f.buf || (f.buf = [])).push({ t: now, x: d.x, z: d.z, f: d.f }); if (f.buf.length > 12) f.buf.shift();
      if (!f.seen) { f.seen = true; f.actor.pos.set(d.x, 0, d.z); f.actor.facing = d.f; }
    }
    else if (d.k === 'lk') { f.cos = Cosmetics.look(d.c); Cosmetics.applyLook(f.char, f.cos); }
    else if (d.k === 'ts') this.tryThrow(f, true);
    else if (d.k === 'em') this.emote(f, true);
    else if (d.k === 'dg') { if (f.char.ready && !f.char.dodging) f.char.startDodge(); }
    else if (d.k === 'th') {                 // the thrower's real sandal (release position + velocity); only the victim decides whether it hits
      this._dropHeld(f); let mesh, keep = false;
      if (d.hot && this.modeId === 'hot') { mesh = this.mode.mesh; keep = true; if (mesh.parent) mesh.parent.remove(mesh); mesh.scale.setScalar(1); mesh.visible = true; }
      else mesh = makeSandalMesh((f.cos && f.cos.sandal) || 'classic');
      mesh.position.set(d.p[0], d.p[1], d.p[2]); this.scene.add(mesh);
      const p = { mesh, pos: new THREE.Vector3(d.p[0], d.p[1], d.p[2]), vel: new THREE.Vector3(d.v[0], d.v[1], d.v[2]), owner: f, age: 0, keepMesh: keep, trail: TRAILS[(f.cos && f.cos.trail)] || null };
      this.projectiles.push(p); if (keep) this.mode.onRelease(f, p); SR_AUDIO.sfx('throw', f.pos, 0.8);
    } else if (d.k === 'ht') {               // that player was hit on their own screen
      const by = d.by ? this.byId(d.by) : null;
      if (this.modeId === 'gold') this.mode.netHit(f, by);
      else this.hit(f, by, d.src, true, d.h);
      for (let i = this.projectiles.length - 1; i >= 0; i--) { const p = this.projectiles[i]; if (p.owner !== f && !p.keepMesh && Math.hypot(p.pos.x - f.pos.x, p.pos.z - f.pos.z) < 1.6) { this.scene.remove(p.mesh); this.projectiles.splice(i, 1); break; } }
    } else if (this.mode.onNet) this.mode.onNet(f, d, from);
  }
  onPlayerLeft(id) { const f = this.remoteOf(id); if (!f || f.dead || this.phase === 'over') return; this.eliminate(f, null, this._nm(f) + ' خرج من المباراة'); }
  _netTick(dt) {
    const net = this.net; if (!net) return;
    this._nt = (this._nt || 0) + dt;
    if (this._nt >= 1 / 15 && this.phase !== 'waiting') { this._nt = 0; const p = this.me.pos; net.send({ k: 's', x: +p.x.toFixed(2), z: +p.z.toFixed(2), f: +this.player.facing.toFixed(2) }); }
    const rt = performance.now() - 110;
    this.active.forEach(b => {
      const f = b.f, a = b.a, B = f.buf; if (!f.remote || !B || !B.length) return;
      let x, z, fa;
      if (B.length === 1 || rt <= B[0].t) { x = B[0].x; z = B[0].z; fa = B[0].f; }
      else { let i = B.length - 1; while (i > 0 && B[i - 1].t > rt) i--;
        const p0 = B[Math.max(0, i - 1)], p1 = B[i];
        if (rt >= p1.t) { const k = Math.min(0.12, (rt - p1.t) / 1000), pv = B[B.length - 2] || p1, dtv = Math.max(0.03, (p1.t - pv.t) / 1000); x = p1.x + (p1.x - pv.x) / dtv * k; z = p1.z + (p1.z - pv.z) / dtv * k; fa = p1.f; }
        else { const k = (rt - p0.t) / Math.max(1, p1.t - p0.t); x = p0.x + (p1.x - p0.x) * k; z = p0.z + (p1.z - p0.z) * k; let d = p1.f - p0.f; d = Math.atan2(Math.sin(d), Math.cos(d)); fa = p0.f + d * k; } }
      const px = a.pos.x, pz = a.pos.z, f0 = a.facing;
      if (Math.hypot(x - px, z - pz) > 3) { a.pos.x = x; a.pos.z = z; } else { a.pos.x += (x - px) * Math.min(1, dt * 20); a.pos.z += (z - pz) * Math.min(1, dt * 20); }
      let d = fa - a.facing; d = Math.atan2(Math.sin(d), Math.cos(d)); a.facing += d * Math.min(1, dt * 14);
      a.moving = Math.hypot(a.pos.x - px, a.pos.z - pz) > dt * 0.3;
      a._sp = Math.hypot(a.pos.x - px, a.pos.z - pz) / Math.max(dt, 1e-4); a._tr = Math.atan2(Math.sin(a.facing - f0), Math.cos(a.facing - f0)) / Math.max(dt, 1e-4);
      if (b.circle) { b.circle.x = a.pos.x; b.circle.z = a.pos.z; }
    });
  }
  // online match finished -> back to the room lobby (private) or the queue (quick)
  onlineAgain() {
    const n = this.net; if (!n) return this.backToMenu();
    this._netOff(true);
    if (window.Social && n === Social.net) { Social.lobby.afterMatch(); return; }
    n.backToLobby(); this.backToMenu(true); if (this.menu) this.menu.onlineReturn(n);
  }
  // ---------- PUBG-style party lobby: the party stands in a row in the diwaniya, camera fixed (see 08_social.js) ----------
  enterLobby() {
    this.lobbyOn = true; this.menuOpen = false; this.phase = 'lobby'; this.paused = false; this.t = 0;
    this.projectiles.forEach(p => { if (!p.keepMesh) this.scene.remove(p.mesh); }); this.projectiles = [];
    try { this.mode.reset(); this.mode.cleanup(); } catch (e) { } if (this.mode.mesh) this.mode.mesh.visible = false;
    this.fighters.forEach(f => { this._dropHeld(f); f.dead = false; f.hearts = COMBAT.hearts; f.char.revive(); Cosmetics.soot(f.char, false); });
    FX.clear(); SR_AUDIO.sizzle(0); this.ui.setCount(''); this.ui.setWinner(null);
    this.ui.root.classList.add('lobbyOn'); document.body.classList.add('lobby-on'); this.marker.g.visible = false;
    if (!this._lobbyRings) {
      this._lobbyRings = []; const mat = new THREE.MeshBasicMaterial({ color: 0xffc860, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
      for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.46, 40), mat); m.rotation.x = -Math.PI / 2; m.position.y = 0.03; m.visible = false; this.scene.add(m); this._lobbyRings.push(m); }
    }
    Cosmetics.applyLook(this.me.char, Profile.d.equip); this.me.name = Profile.d.name;
    SR_AUDIO.music('menu'); this.lobbySet([{ id: -1, name: Profile.d.name }], -1);
  }
  leaveLobby() {
    this.lobbyOn = false; this.ui.root.classList.remove('lobbyOn'); document.body.classList.remove('lobby-on');
    if (this._lobbyRings) this._lobbyRings.forEach(r => r.visible = false);
    if (this.phase === 'lobby') { this.phase = 'waiting'; this.menuOpen = true; }
  }
  // slots: 0 = me (centre), then right / left alternately; everyone faces the camera
  _lobbyGeo() {
    const C = { x: 0.55, z: -0.35 }, cam = { x: 3.55, y: 1.5, z: 2.35 }, dx = cam.x - C.x, dz = cam.z - C.z, L = Math.hypot(dx, dz);
    return { C, cam, R: { x: -dz / L, z: dx / L }, face: Math.atan2(dx, dz) };
  }
  _slotPos(i) { const G = this._lobbyGeo(), k = i === 0 ? 0 : (i % 2 ? 1 : -1) * Math.ceil(i / 2), sp = 0.95; return { x: G.C.x + G.R.x * k * sp, z: G.C.z + G.R.z * k * sp }; }
  lobbySet(list, myId) {
    Maps.set('majlis'); this._lobbyLast = [list, myId];
    const others = list.filter(p => p.id !== myId), G = this._lobbyGeo();
    if (others.length) this.setBotCount(Math.min(5, others.length));
    this.bots.forEach((b, i) => { b.a.group.visible = i < others.length; if (b.circle) b.circle.x = 1e6; });
    const me = this.me; const p0 = this._slotPos(0); this.player.pos.set(p0.x, 0, p0.z); this.player.facing = G.face; this.player.sync();
    this._lobbyMap = { me: this.player };
    others.forEach((o, i) => {
      const b = this.bots[i]; if (!b) return; const f = b.f, q = this._slotPos(i + 1);
      f.remote = true; f.isBot = false; f.netId = o.id; f.name = o.name; f.buf = null;
      const look = Cosmetics.look(o.look);
      if (JSON.stringify(look) !== JSON.stringify(f.cos)) { f.cos = look; Cosmetics.applyLook(b.a.character, look); }
      b.a.pos.set(q.x, 0, q.z); b.a.facing = G.face + (Math.random() - 0.5) * 0.05; b.a.sync(); this._lobbyMap[o.id] = b.a;
    });
    this._lobbyRings.forEach((r, i) => { const on = i <= others.length; r.visible = on; if (on) { const q = this._slotPos(i); r.position.set(q.x, 0.03, q.z); } });
    this.lobbyPlus = list.length < 6 ? this._slotPos(list.length) : null;
  }
  lobbyActor(id) { return this._lobbyMap && this._lobbyMap[id]; }
  lobbyCamera(camera) {
    const G = this._lobbyGeo(), t = performance.now() / 1000;
    camera.position.set(G.cam.x + Math.sin(t * 0.25) * 0.12, G.cam.y, G.cam.z); camera.lookAt(G.C.x, 1.0, G.C.z);
    if (camera.fov !== 46) { camera.fov = 46; camera.updateProjectionMatrix(); }
    this.lobbyCamObj = camera;
  }
  backToMenu(keepNet) { this.ctx = null; window.__srDiff = null; if (!keepNet) this._netOff(); this.paused = false; this.ui.setPause(false); this.ui.setWinner(null); Maps.set('majlis'); this.restart(); this.menuOpen = true; this.phase = 'waiting'; this.t = 0; this.ui.setCount(''); this.ui.showMenu(true); FX.clear(); SR_AUDIO.sizzle(0); if (this.menu && !keepNet) this.menu.open('main'); }
  // celebration scene (separate THREE.Scene rendered by the engine loop while cel.active)
  showCelebration(winner) {
    const hide = [this.player.group, this.marker.g, ...this.active.map(b => b.a.group)];
    if (this.mode.mesh) hide.push(this.mode.mesh);
    const looks = {}; this.fighters.forEach(f => { looks[f.name] = this._look(f); });
    this.cel.show({ winner: winner.name, losers: this.fighters.filter(f => f !== winner).map(f => f.name), hide, host: this.ui.el.names, looks });   // one loser per real participant
  }
  // ---------- camera lock-on toggle (the camera itself lives in ThirdPersonCamera; 09_app reads lockPoint() each frame) ----------
  toggleLock() { this.lockOn = !this.lockOn; this.ui.syncLock(); SR_AUDIO.sfx('click'); return this.lockOn; }
  lockPoint() { if (!this.lockOn || this.phase === 'over' || (this.me.dead && this.phase === 'fight')) return null; const t = this.targetOf(this.me); return t ? t.pos : null; }
  restart() {
    this.projectiles.forEach(p => { if (!p.keepMesh) this.scene.remove(p.mesh); }); this.projectiles = [];
    this.fighters.forEach(f => { this._dropHeld(f); f.hearts = COMBAT.hearts; f.dead = false; f.invuln = 0; f.throwCD = 0; f.dodgeCD = 0; f.score = 0; f.stats = Fighter.blank(); f.pref = null; f.dashT = 0; f.dashCD = 0; f.char.revive(); Cosmetics.soot(f.char, false); });
    this.mode.reset(); FX.clear(); this.spec = null; this.clock = 0; this.paused = false; if (this.ui) this.ui.setPause(false);
    this.player.pos.copy(this.spawn); if (ROOM.spawn) this.player.pos.set(ROOM.spawn.x, 0, ROOM.spawn.z); this.player.vSmooth = 0; this.deadT = 0; this._placeBots();
    if (this.net) { const pts = this._spawnPoints(this.slots.length), me = pts[this.mySlot]; this.player.pos.set(me.x, 0, me.z); this.player.sync(); this._faceEach(); }
    SR_AUDIO.music(this.modeId === 'hot' ? 'tense' : 'game');
    this.startCountdown();
  }
  _checkWinner() {
    if (!this.mode.lastStanding) return;
    const al = this.alive();
    if (al.length <= 1 && this.fighters.length > 1 && this.phase === 'fight') this.finish(al[0] || this.me);
  }
  finish(winner) {
    if (this.phase !== 'fight') return;
    this.phase = 'over'; this.winner = winner; this.t = 0; this.celebrated = false;
    this.projectiles.forEach(p => { if (!p.keepMesh) this.scene.remove(p.mesh); }); this.projectiles = [];
    this.fighters.forEach(f => this._dropHeld(f));
    if (this.mode.mesh) this.mode.mesh.visible = false; this.mode.cleanup(); SR_AUDIO.sizzle(0);
    this.ui.setWinner(this.winner);
    {
      const me = this.me, rank = 1 + this.fighters.filter(f => f !== me && (this.mode.lastStanding ? (!f.dead) : f.score > me.score)).length;
      this.lastResult = Profile.finishMatch({ mode: this.modeId, won: winner === me, opponents: this.active.length, stats: me.stats, score: me.score, flawless: me.hearts === COMBAT.hearts, survived: this.clock, rank });
      if (this.menu) this.menu.pendingReward = this.lastResult;
      Tour.onFinish(this, winner === me);
      try { if (window.Acct) Acct.onMatch(winner === me, this.net ? 'online' : 'bot'); } catch (e) { }
    }
    SR_AUDIO.music(null);
  }
  // ---------- actions ----------
  tryThrow(f, net) {
    if (net) { if (f.dead || !f.char.ready) return false; }
    else if (!this.canAct(f) || f.throwCD > 0 || !this.mode.throwBtn || !this.mode.canThrow(f)) return false;
    const t = this.targetOf(f); if (!t && !net) return false;
    this._dropHeld(f);
    const hm = this.mode.heldMesh(f);
    let m = hm;
    if (!m) {
      m = makeSandalMesh(this._look(f).sandal); sandalGrip(m, f.char);
      if (f.char.hand) f.char.hand.add(m); else { m.position.set(f.pos.x, 1.0, f.pos.z); m.scale.setScalar(1); this.scene.add(m); }   // no hand bone when running on the procedural fallback
    }
    f.held = m; f.heldKeep = !!hm;
    f.char.playSequence([{ key: 'throw', t0: THROW_SEQ.t0, t1: THROW_SEQ.t1, rate: THROW_SEQ.rate }], [{ step: 0, at: f.char.cal.releaseT || 1.58, name: 'release' }]);
    f.throwCD = COMBAT.throwCooldown; f.stats.throws++; this.log.push(f.id + ' throw'); if (this.net && f === this.me) this.net.send({ k: 'ts' }); return true;
  }
  tryDodge(f) {
    if (!this.canAct(f) || f.dodgeCD > 0) return false;
    if (!f.char.startDodge()) return false; this.log.push(f.id + ' dodge'); if (f === this.me) SR_AUDIO.sfx('dodge'); if (this.net && f === this.me) this.net.send({ k: 'dg' }); return true;
  }
  tryDash(f) {
    if (!this.canAct(f) || (f.dashCD || 0) > 0) return false;
    f.dashT = COMBAT.dash.dur; f.dashCD = COMBAT.dash.cd; SR_AUDIO.sfx('dodge', f.pos); FX.dust({ x: f.pos.x, z: f.pos.z }, 0.35); return true;
  }
  // taunt / emote: looks only. Any movement, action or hit cancels it; three seconds between two of them
  emote(f, net) {
    if (!net && (!this.canAct(f) || (f.emCD || 0) > performance.now())) return false;
    if (net && (f.dead || f.char.busy)) return false;
    const E = EMOTES[this._look(f).emote] || EMOTES.wave;
    f.char.playSequence([{ key: E[0], t0: E[1], t1: E[2], rate: E[3] }], [], { soft: true }); f.emCD = performance.now() + 3000;
    if (f === this.me) { SR_AUDIO.sfx('click'); if (this.net) this.net.send({ k: 'em' }); }
    return true;
  }
  act(f) { return this.mode.actBtn === 'dash' ? this.tryDash(f) : this.tryDodge(f); }
  _look(f) { return f === this.me ? Profile.d.equip : (f.cos || {}); }
  _dropHeld(f) { if (f.held) { if (f.heldKeep) { f.held = null; f.heldKeep = false; return; } if (f.held.parent) f.held.parent.remove(f.held); f.held = null; } }
  _release(f) {
    if (!f.held) return;
    if (f.remote) { this._dropHeld(f); return; }          // remote players' real sandals arrive as network messages
    const t = this.targetOf(f); const mesh = f.held; const wp = new THREE.Vector3(); mesh.getWorldPosition(wp);
    const wq = new THREE.Quaternion(); mesh.getWorldQuaternion(wq);
    if (mesh.parent) mesh.parent.remove(mesh); f.held = null; f.heldKeep = false;
    mesh.scale.setScalar(1); mesh.position.copy(wp); mesh.quaternion.copy(wq); this.scene.add(mesh); mesh.visible = true;
    let tgt = null;
    if (t) {                              // lead the target: solve flight time against where it will be (2 iterations)
      const bot = f.isBot && !f.remote, D = diff(), lead = bot ? COMBAT.aimLead * (1 - D.aimErr * 0.35) : COMBAT.aimLead;
      let tx = t.pos.x, tz = t.pos.z;
      for (let i = 0; i < 2; i++) { const ft = Math.max(0.12, Math.hypot(tx - wp.x, tz - wp.z) / COMBAT.throwSpeed); tx = t.pos.x + (t.vx || 0) * ft * lead; tz = t.pos.z + (t.vz || 0) * ft * lead; }
      if (bot) { const e = D.aimErr * (0.25 + Math.random() * 0.75), a = Math.random() * 6.283; tx += Math.cos(a) * e; tz += Math.sin(a) * e; }   // human-like aim error per difficulty
      tgt = new THREE.Vector3(tx, COMBAT.aimY, tz);
    }
    if (!tgt) tgt = wp.clone().add(new THREE.Vector3(Math.sin(f.actor.facing), 0, Math.cos(f.actor.facing)).multiplyScalar(6));
    const d = tgt.clone().sub(wp), horiz = Math.hypot(d.x, d.z), tf = Math.max(0.12, horiz / COMBAT.throwSpeed);
    const vel = new THREE.Vector3(d.x / tf, (d.y + 0.5 * COMBAT.gravity * tf * tf) / tf, d.z / tf);
    const look = this._look(f), p = { mesh, pos: wp.clone(), vel, owner: f, age: 0, trail: TRAILS[look.trail] || null };
    this.projectiles.push(p); this.mode.onRelease(f, p);
    SR_AUDIO.sfx('throw', f.pos, f === this.me ? 1 : 0.8);
    if (this.net && f === this.me) this.net.send({ k: 'th', hot: p.hot ? 1 : 0, p: [+wp.x.toFixed(3), +wp.y.toFixed(3), +wp.z.toFixed(3)], v: [+vel.x.toFixed(3), +vel.y.toFixed(3), +vel.z.toFixed(3)] });
    this.log.push(f.id + ' release');
  }
  // heart loss (classic + rain). by = thrower (or null for environment hits)
  hit(f, by, src, fromNet, hLeft) {
    if (f.dead || this.phase !== 'fight' || (f.invuln > 0 && !fromNet)) return false;
    if (fromNet && hLeft != null) f.hearts = hLeft + 1;
    f.hearts = Math.max(0, f.hearts - 1);
    if (this.net && f === this.me && !fromNet) this.net.send({ k: 'ht', h: f.hearts, by: by ? this.fid(by) : 0, src: src || '' }); this._dropHeld(f); f.char.dodgeT = -1; f.char.dodgeAmt = 0; f.dodgeCD = Math.max(f.dodgeCD, 0.5);
    f.stats.taken++; if (by) by.stats.hits++;
    this.log.push(f.id + ' hit -> ' + f.hearts);
    const hp = { x: f.pos.x, y: 1.25, z: f.pos.z };
    FX.impact(hp, f.hearts === 0); SR_AUDIO.sfx('hit', f.pos, f === this.me || by === this.me ? 1.1 : 0.8);
    FX.text({ x: f.pos.x, y: 1.85, z: f.pos.z }, '-' + (hpOf(f.hearts + 1) - hpOf(f.hearts)), 'red');
    if (f === this.me) { FX.shake(0.09, 0.32); SR_AUDIO.vibrate(80); this.ui.hurt(); }
    else if (by === this.me) { FX.shake(0.03, 0.15); this.ui.hitMark(); }
    if (f.hearts > 0 && f.hearts !== 3 && f.hearts !== 1) {   // most hits: head reaction, stays standing
      f.char.playSequence(hitLight()); f.invuln = COMBAT.hitInvuln;
    } else if (f.hearts > 0) {           // at half and at the last hit left: falls, gets back up
      f.char.playSequence(hitHeavy()); f.invuln = 99;
    } else {                              // 1 -> 0: knockdown, eliminated
      const line = src === '☔' ? '☔ ' + this._nm(f) + ' طاح عليه مطر النعال!' : by ? KILL_LINES[(Math.random() * KILL_LINES.length) | 0].replace('{k}', this._nm(by)).replace('{v}', this._nm(f)) : this._nm(f) + ' طلع من الجولة';
      this.eliminate(f, by, line);
    }
    return true;
  }
  eliminate(f, by, line) {
    if (f.dead && f.char.seqKey === 'ko') return;
    f.dead = true; f.hearts = 0; this._dropHeld(f); f.invuln = 99; if (by) by.stats.elims++;
    f.char.playSequence([{ key: 'ko', t0: 0, t1: 2.5, rate: 1.2 }], [], { holdLast: true });
    if (f.soot) Cosmetics.soot(f.char, true);
    // an eliminated player cannot keep attacking: their sandals still in the air fizzle out
    for (let i = this.projectiles.length - 1; i >= 0; i--) { const p = this.projectiles[i]; if (p.owner === f && !p.keepMesh) { FX.smoke(p.pos, 3); this.scene.remove(p.mesh); this.projectiles.splice(i, 1); } }
    SR_AUDIO.sfx('elim', f.pos, 0.9); if (line) this.ui.feed(line);
    if (f === this.me) this.ui.flash('خرجت من الجولة! تقدر تتفرج', 'out');
    if (by && by.isBot && !by.remote && Math.random() < 0.6) setTimeout(() => { if (this.phase === 'fight' && !by.dead && !by.actor.moving) this.emote(by); }, 700);      // bots show off after a knock-out
    this._checkWinner();
  }

  // ---------- bots ----------
  _bot(dt) {
    const alive = this.alive();
    if (this.me.dead && this.phase === 'fight' && !this.net && this.mode.lastStanding) {        // player is out: bots finish it; force a result after 25 s
      this.deadT = (this.deadT || 0) + dt;
      if (this.deadT > 25 && alive.length > 1) { const best = alive.slice().sort((p, q) => q.hearts - p.hearts)[0]; alive.forEach(x => { if (x !== best) this.eliminate(x, null, null); }); }
    }
    this.bots.forEach((b, i) => { if (i < this.active.length && !b.f.remote) { if (!COMBAT.bot.on || !this.cw || !b.circle) { b.a.move(dt, 0, 0, 0, this.cw, b.circle, null); return; } if (!this.mode.bot(b, dt)) this._botOne(b, dt); } });
  }
  // dodge: decide once per incoming sandal (per bot) whether to try, then crouch when it is about to arrive
  _botDodge(b) {
    const f = b.f, D = diff();
    for (const p of this.projectiles) {
      if (p.owner === f) continue;
      const rx = f.pos.x - p.pos.x, rz = f.pos.z - p.pos.z, vh = Math.hypot(p.vel.x, p.vel.z), dist = Math.hypot(rx, rz), k = 'b' + f.id;
      if (p[k] === undefined) { p[k] = Math.random() < D.dodge; p[k + 'e'] = D.eta + (Math.random() - 0.4) * 0.3; }   // jittered reaction: sometimes too early / late
      if (!p[k] || p[k + 'd'] || vh < 0.1 || (rx * p.vel.x + rz * p.vel.z) <= 0) continue;
      if (dist / vh <= p[k + 'e']) { p[k + 'd'] = true; this.tryDodge(f); }
    }
  }
  // steer toward a point: wall / furniture avoidance, spacing from others, stuck recovery
  _botGoto(b, gx, gz, dt, mul) {
    const f = b.f, a = b.a, st = b.st || (b.st = {}), D = diff();
    let dx = gx - f.pos.x, dz = gz - f.pos.z; const d = Math.hypot(dx, dz);
    if (d < 0.15) { a.move(dt, 0, 0, 0, this.cw, b.circle, this._others(f)); return; }
    dx /= d; dz /= d;
    for (const o of this._others(f)) { const ox = f.pos.x - o.x, oz = f.pos.z - o.z, od = Math.hypot(ox, oz); if (od < 1.1 && od > 1e-3) { dx += ox / od * (1.1 - od) * 0.8; dz += oz / od * (1.1 - od) * 0.8; } }
    // look ahead for furniture: slide sideways around it
    const ax = f.pos.x + dx * 0.6, az = f.pos.z + dz * 0.6;
    if (this._solid(ax, az, 0.3)) { const s = st.side || (st.side = Math.random() < 0.5 ? 1 : -1); const nx = -dz * s, nz = dx * s; dx = dx * 0.25 + nx; dz = dz * 0.25 + nz; }
    if (st.esc > 0) { st.esc -= dt; dx += st.ex; dz += st.ez; }
    const L = Math.hypot(dx, dz) || 1;
    a.move(dt, dx / L, dz / L, D.speed * (mul || 1) * this.speedMul(f), this.cw, b.circle, this._others(f));
    st.stuckT = (st.stuckT || 0) + dt;
    if (st.stuckT > 0.7) { if (Math.hypot(f.pos.x - (st.lx ?? 1e9), f.pos.z - (st.lz ?? 1e9)) < 0.25) { st.side = -(st.side || 1); const r = Math.random() * 6.28; st.ex = Math.cos(r); st.ez = Math.sin(r); st.esc = 0.6; } st.lx = f.pos.x; st.lz = f.pos.z; st.stuckT = 0; }
  }
  _botWander(b, dt) {
    const st = b.st || (b.st = {}), f = b.f; st.wT = (st.wT || 0) - dt;
    if (st.wT <= 0 || !st.w) { st.wT = 1.5 + Math.random() * 2; const R = ROOM; for (let k = 0; k < 10; k++) { const x = R.minX + 1.5 + Math.random() * (R.maxX - R.minX - 3), z = R.minZ + 1.5 + Math.random() * (R.maxZ - R.minZ - 3); if (!this._solid(x, z, 0.5)) { st.w = { x, z }; break; } } }
    if (st.w) this._botGoto(b, st.w.x, st.w.z, dt, 0.6);
  }
  // best place to run to, away from a threat (keeps off walls / corners so bots don't trap themselves)
  _fleePoint(f, from, mistake) {
    let best = null, bs = -1e9; const R = ROOM;
    for (let i = 0; i < 14; i++) for (const r of [1.6, 3.0]) {
      const a = i / 14 * 6.283, x = f.pos.x + Math.cos(a) * r, z = f.pos.z + Math.sin(a) * r;
      if (x < R.minX + 0.8 || x > R.maxX - 0.8 || z < R.minZ + 0.8 || z > R.maxZ - 0.8 || this._solid(x, z, 0.4)) continue;
      const wall = Math.min(x - R.minX, R.maxX - x, z - R.minZ, R.maxZ - z);
      let s = Math.min(7, Math.hypot(x - from.x, z - from.z)) - (wall < 1.8 ? (1.8 - wall) * 1.6 : 0) - r * 0.15 + Math.random() * (mistake || 0) * 4;
      for (const o of this.fighters) if (o !== f && !o.dead) { const od = Math.hypot(o.pos.x - x, o.pos.z - z); if (od < 1.2) s -= (1.2 - od) * 2; }
      if (s > bs) { bs = s; best = { x, z }; }
    }
    return best || { x: f.pos.x, z: f.pos.z };
  }
  // classic Diwaniya bot: roams in a band around its target, throws on a timer, sometimes dodges incoming sandals
  _botOne(b, dt) {
    const B = COMBAT.bot, D = diff(), f = b.f, a = b.a, me = this.me;
    const st = b.st || (b.st = {});
    if (st.strafe === undefined) Object.assign(st, { strafe: Math.random() < 0.5 ? 1 : -1, flip: 1 + Math.random(), pause: 0, throwT: 1.6 + Math.random() * 1.8, pickT: 0 });
    const others = this._others(f);
    if (this.phase !== 'fight' || f.dead) { a.move(dt, 0, 0, 0, this.cw, b.circle, null); return; }
    // target choice: mostly the player, sometimes another bot (re-picked every few seconds)
    st.pickT -= dt; if (st.pickT <= 0 || !f.pref || f.pref.dead) {
      st.pickT = 2.5 + Math.random() * 2; const foes = this.fighters.filter(x => x !== f && !x.dead);
      // smarter bots prefer weakened targets
      const weak = foes.slice().sort((p, q) => p.hearts - q.hearts)[0];
      f.pref = (!me.dead && (Math.random() < 0.55 || foes.length === 1)) ? me : (Math.random() < (1 - D.mistake) * 0.5 && weak ? weak : foes[Math.floor(Math.random() * foes.length)] || null);
    }
    const tgt = f.pref || me, rush = me.dead ? 0.55 : 1;
    this._botDodge(b);
    if (!this.canAct(f)) { a.move(dt, 0, 0, 0, this.cw, b.circle, others); return; }
    st.throwT -= dt;
    if (st.throwT <= 0) { if (this.tryThrow(f)) st.throwT = (B.throwMin + Math.random() * (B.throwMax - B.throwMin)) * D.throwMul * rush * (1 + 0.25 * (this.active.length - 1)); else st.throwT = 0.2; a.move(dt, 0, 0, 0, this.cw, b.circle, others); return; }
    st.flip -= dt; if (st.flip <= 0) { st.flip = 1.1 + Math.random() * 1.6; if (Math.random() < 0.6) st.strafe *= -1; if (Math.random() < 0.18) st.pause = 0.4 + Math.random() * 0.5; }
    st.pause = Math.max(0, st.pause - dt);
    const tx = tgt.pos.x - f.pos.x, tz = tgt.pos.z - f.pos.z, d = Math.hypot(tx, tz) || 1, nx = tx / d, nz = tz / d;
    let gx = f.pos.x - nz * st.strafe * 2, gz = f.pos.z + nx * st.strafe * 2;                 // strafe around the target
    if (d < B.near) { gx -= nx * 1.5; gz -= nz * 1.5; } else if (d > B.far) { gx += nx * 1.5; gz += nz * 1.5; }
    const R = ROOM, m = 1.4, cx = (R.minX + R.maxX) / 2, cz = (R.minZ + R.maxZ) / 2;   // keep off the walls
    if (f.pos.x < R.minX + m || f.pos.x > R.maxX - m || f.pos.z < R.minZ + m || f.pos.z > R.maxZ - m) { gx += (cx - f.pos.x) * 0.3; gz += (cz - f.pos.z) * 0.3; }
    if (st.pause > 0) { a.move(dt, 0, 0, 0, this.cw, b.circle, others); return; }
    this._botGoto(b, gx, gz, dt, 1);
  }

  // ---------- per frame ----------
  update(dt, cw) {
    dt = Math.min(dt, 0.05);
    if (cw && !this.cw) {
      this.cw = cw;
      this.bots.forEach((b, i) => { cw.addCircle('opponent', i < this.active.length ? b.a.pos.x : 1e6, b.a.pos.z, 0.38, 1.6); b.circle = cw.circles[cw.circles.length - 1]; });
      this._placeBots(); if (this.phase === 'lobby' && this._lobbyLast) this.lobbySet(...this._lobbyLast);
    }
    this.ui.update(dt);
    if (this.paused) return;
    if (this.phase === 'lobby') { this.active.forEach(b => { b.a.moving = false; b.a.update(dt); }); return; }
    SR_AUDIO.listener.x = this.me.pos.x; SR_AUDIO.listener.z = this.me.pos.z;
    if (this.phase === 'waiting') {
      if (!this.menuOpen && this.fighters.every(f => f.char.ready)) { this.t += dt; if (this.t > 0.9) this.startCountdown(); }
    } else if (this.phase === 'countdown') {
      this.t += dt; const S = COMBAT.countdownStep, n = Math.floor(this.t / S);
      if (n !== this._cn && n <= 3) { this._cn = n; SR_AUDIO.sfx(n < 3 ? 'count' : 'go'); }
      this.ui.setCount(n < 3 ? String(3 - n) : (this.t < 3 * S + 0.7 ? 'GO!' : ''));
      if (this.t >= 3 * S) { this.phase = 'fight'; this.clock = 0; this.mode.begin(); }
    } else if (this.phase === 'fight' && this.ui.countText) { if (this.t < 3 * COMBAT.countdownStep + 0.7) this.t += dt; else this.ui.setCount(''); }
    if (this.phase === 'fight') { this.clock += dt; this.mode.update(dt); }
    if (this.phase === 'over') {           // let the knock-out play, then the winner dances + celebration screen
      this.t += dt;
      if (!this.celebrated && this.t > 1.3 && this.winner) { this.celebrated = true; this.ui.celebrate(this.winner); }
    }
    this._netTick(dt); this._bot(dt);
    this.active.forEach(b => b.a.update(dt));
    this.fighters.forEach(f => this._updateFighter(f, dt));
    this._updateProjectiles(dt);
    this._updateMarker(dt);
    this._steps();
  }
  _steps() {            // footsteps for the local player, from the walk/run gait phase
    const ch = this.player.character, ph = ch._phase || 0, v = this.player.vSmooth || 0;
    if (v > 0.6 && this._ph != null && Math.floor(ph * 2) !== Math.floor(this._ph * 2)) SR_AUDIO.sfx('step', null, 0.5 + Math.min(0.5, v * 0.12));
    this._ph = ph;
  }
  _updateFighter(f, dt) {
    f.invuln = Math.max(0, f.invuln - dt); f.throwCD = Math.max(0, f.throwCD - dt); f.dodgeCD = Math.max(0, f.dodgeCD - dt);
    // smoothed ground velocity (used to lead the auto-aim so simply walking sideways doesn't dodge a throw)
    if (f._lp && dt > 0) { const vx = (f.pos.x - f._lp.x) / dt, vz = (f.pos.z - f._lp.z) / dt, a = Math.min(1, dt * 12); f.vx = (f.vx || 0) + (vx - (f.vx || 0)) * a; f.vz = (f.vz || 0) + (vz - (f.vz || 0)) * a; }
    f._lp = f._lp || { x: 0, z: 0 }; f._lp.x = f.pos.x; f._lp.z = f.pos.z;
    const k = f.char.seqKey;
    if (!f.dead && f.invuln > 50 && !f.char.busy) f.invuln = COMBAT.downGrace;   // recovered from the fall: short grace period
    const t = this.targetOf(f); const a = f.actor;
    if (t && !f.dead && !f.remote && (k === 'throw' || (f !== this.me && !f.char.busy && !f.char.dodging && !f.actor.moving && this.phase !== 'over'))) {
      const want = Math.atan2(t.pos.x - f.pos.x, t.pos.z - f.pos.z); let d = want - a.facing; d = Math.atan2(Math.sin(d), Math.cos(d));
      a.facing += d * Math.min(1, dt * (k === 'throw' ? 16 : 5));
    }
  }
  // furniture / walls only: fighters have their own hit test (the opponent's walking collider must not eat sandals)
  _blocked(p) {
    const cw = this.cw; if (!cw) return false;
    for (const o of cw.boxes) if (p.y < o.h + 0.03 && p.x > o.x0 - 0.03 && p.x < o.x1 + 0.03 && p.z > o.z0 - 0.03 && p.z < o.z1 + 0.03) return true;
    for (const c of cw.circles) { if (c.name === 'opponent') continue; const dx = p.x - c.x, dz = p.z - c.z; if (p.y < c.h + 0.03 && dx * dx + dz * dz < (c.r + 0.03) * (c.r + 0.03)) return true; }
    return false;
  }
  _updateProjectiles(dt) {
    const R = ROOM, wind = Maps.wind();
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i]; p.age += dt;
      const from = p.pos.clone(); p.vel.y -= COMBAT.gravity * dt; p.vel.x += wind.x * dt; p.vel.z += wind.z * dt; p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos); p.mesh.rotation.y += 16 * dt; p.mesh.rotation.x += 3 * dt;
      if (p.trail) FX.trail(p.pos, p.trail);
      let gone = p.pos.y < 0.03 || p.age > 3 || p.pos.x < R.minX || p.pos.x > R.maxX || p.pos.z < R.minZ || p.pos.z > R.maxZ || this._blocked(p.pos), hitAny = false;
      if (!gone) {
        for (const f of this.fighters) {
          if (f === p.owner || f.remote || f.dead || f.invuln > 0 || this.isDown(f)) continue;
          for (let s = 1; s <= 3 && !gone; s++) {
            const q = from.clone().lerp(p.pos, s / 3), dx = q.x - f.pos.x, dz = q.z - f.pos.z;
            if (dx * dx + dz * dz <= COMBAT.hitRadius * COMBAT.hitRadius && q.y > 0) {
              if (q.y <= this.hitTop(f)) {
                if (this.mode.onProjHit(f, p)) { gone = true; hitAny = true; }
              } else if (f.char.dodging && !p['dg' + f.id]) {           // a real dodge: the sandal passed over the crouched fighter
                p['dg' + f.id] = true; f.stats.dodges++;
                if (f === this.me) { FX.text({ x: f.pos.x, y: 1.6, z: f.pos.z }, 'تفادي!', 'gold ar'); SR_AUDIO.sfx('pass', null, 0.5); }
              }
            }
          }
          if (gone) break;
        }
      }
      if (gone) {
        if (!hitAny && p.pos.y < 0.2) { FX.dust({ x: p.pos.x, z: p.pos.z }, 0.2); SR_AUDIO.sfx('thud', p.pos, 0.4); }
        this.projectiles.splice(i, 1);
        if (!p.keepMesh) this.scene.remove(p.mesh);
        if (!hitAny) this.mode.onProjEnd(p);
      }
    }
  }

  // ---------- lock-on marker (floor ring + bobbing chevron over the locked target) ----------
  _buildMarker() {
    const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: 0xffc86a, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.54, 40), mat); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; g.add(ring);
    const tri = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.22, 4), mat); tri.rotation.x = Math.PI; tri.position.y = 2.0; g.add(tri);
    g.visible = false; this.scene.add(g); this.marker = { g, ring, tri, mat };
  }
  _updateMarker(dt) {
    const t = this.targetOf(this.me), m = this.marker, show = !!t && !this.me.dead && (this.phase === 'fight' || this.phase === 'countdown') && (this.mode.throwBtn) && (this.modeId !== 'hot' || this.mode.holder === this.me);
    m.g.visible = show; if (!show) return;
    m.g.position.set(t.pos.x, 0, t.pos.z); const k = performance.now() / 1000;
    m.tri.position.y = 1.95 + Math.sin(k * 4) * 0.05; m.ring.scale.setScalar(1 + Math.sin(k * 3) * 0.04); m.tri.rotation.y = k * 2;
    m.mat.color.setHex(this.modeId === 'hot' ? 0xff7a2a : 0xffc86a);
  }
}

// ---------------- DOM HUD (plain DOM, outside React) ----------------
class CombatUI {
  constructor(combat) {
    this.c = combat; this.countText = ''; this._rect = ''; this.debug = /[?&]debug\b/.test(location.search);
    const css = document.createElement('style');
    css.textContent = `
#sr-ui{position:fixed;z-index:30;pointer-events:none;font-family:var(--f-body,system-ui);color:#fff3df;direction:rtl}
#sr-ui *{box-sizing:border-box}
#sr-ui .hearts{position:absolute;top:calc(92px + env(safe-area-inset-top,0px));left:0;right:0;display:flex;justify-content:center;gap:16px;font-weight:800;font-size:13px;text-shadow:0 1px 3px #000}
#sr-ui .hp{display:flex;align-items:center;gap:5px;background:linear-gradient(rgba(70,36,80,.72),rgba(36,16,44,.78));border:1px solid rgba(230,190,240,.35);border-radius:14px;padding:4px 10px;backdrop-filter:blur(6px);transition:transform .2s,opacity .3s}
#sr-ui .hp i{font-style:normal;font-size:17px;color:#ff4d4d;filter:drop-shadow(0 0 4px rgba(255,60,60,.55));transition:transform .2s,color .2s}
#sr-ui .hp i.off{color:#5a4a54;filter:none;transform:scale(.8)}
#sr-ui .hp.dead{opacity:.45}
#sr-ui .hp.me{border-color:rgba(255,206,90,.85);box-shadow:0 0 10px rgba(255,190,60,.35)}
#sr-ui .hp .bt{font-size:.72em;font-weight:700;opacity:.65;margin-inline-start:-2px}
#sr-ui .hp b{font-weight:900}
#sr-ui .hp b.sc{color:#ffd23c;font-family:'Lilita One',system-ui;font-weight:400;font-size:1.25em;min-width:1.2em;text-align:center}
#sr-ui .hp b.fire{animation:srfire .5s ease-in-out infinite alternate}
@keyframes srfire{from{transform:scale(1)}to{transform:scale(1.25)}}
#sr-ui .hpb{flex-direction:column;align-items:stretch;gap:3px;padding:5px 9px 7px;min-width:132px}
#sr-ui .hpb .hn{display:flex;align-items:center;justify-content:center;gap:5px;font-size:12px;line-height:1.1;white-space:nowrap}
#sr-ui .hpb .hn em{font-style:normal;font-size:.75em;opacity:.65;font-weight:700}
#sr-ui .hbar{position:relative;height:15px;border-radius:999px;background:linear-gradient(#2a1420,#3e2230);border:2px solid #e8b84a;box-shadow:0 0 0 1.5px #5a2a10,inset 0 2px 4px rgba(0,0,0,.6);overflow:hidden;direction:ltr}
#sr-ui .hbar i{position:absolute;left:0;top:0;bottom:0;border-radius:999px}
#sr-ui .hbar .gh{background:#fff3d0;opacity:.85;transition:width .45s cubic-bezier(.5,0,.6,1) .35s}
#sr-ui .hbar .fl{transition:width .18s ease-out,background .3s;background:linear-gradient(#8af06a,#3fbe3a 55%,#2a9a2a);box-shadow:inset 0 -2px 0 rgba(0,0,0,.18)}
#sr-ui .hbar .sh{left:4px;right:4px;top:2px;bottom:auto;height:4px;background:linear-gradient(90deg,rgba(255,255,255,.55),rgba(255,255,255,.15));border-radius:999px;pointer-events:none}
#sr-ui .hbar b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:'Lilita One',system-ui;font-weight:400;font-size:11.5px;color:#fff;text-shadow:0 1px 0 #000,0 0 3px #000;letter-spacing:.5px}
#sr-ui .hpb.lv-y .fl{background:linear-gradient(#ffe866,#f2c21c 55%,#cf9a10)}
#sr-ui .hpb.lv-o .fl{background:linear-gradient(#ffb25a,#f2801c 55%,#c85a10)}
#sr-ui .hpb.lv-r .fl{background:linear-gradient(#ff7a6a,#e8302a 55%,#b01818)}
#sr-ui .hpb.low .hbar{animation:srlow .55s ease-in-out infinite alternate}
@keyframes srlow{from{box-shadow:0 0 0 1.5px #5a2a10,0 0 0 rgba(255,40,40,0)}to{box-shadow:0 0 0 1.5px #5a2a10,0 0 12px rgba(255,40,40,.9)}}
#sr-ui .hpb.dead .hbar{filter:grayscale(1)}
#sr-ui.lowhp .hurt{opacity:.55;animation:srbeat 1s ease-in-out infinite}
@keyframes srbeat{0%,100%{opacity:.25}15%{opacity:.7}30%{opacity:.3}45%{opacity:.6}}
#sr-ui.celeOn.lowhp .hurt,#sr-ui.menuOn.lowhp .hurt,#sr-ui.lobbyOn.lowhp .hurt{animation:none;opacity:0}
#sr-ui .hp.lead{border-color:#ffcf4a;background:linear-gradient(rgba(110,74,20,.8),rgba(60,36,10,.85))}
#sr-ui .hearts{flex-wrap:wrap}
#sr-ui .mbar{position:absolute;left:50%;top:calc(46px + env(safe-area-inset-top,0px));transform:translateX(-50%);display:none;font-family:'Lilita One','Baloo Bhaijaan 2',system-ui;font-size:22px;color:#fff;padding:3px 18px;border-radius:999px;background:linear-gradient(rgba(96,56,110,.88),rgba(52,26,64,.92));border:2px solid rgba(255,206,90,.75);text-shadow:0 2px 0 rgba(30,10,40,.8);white-space:nowrap;direction:rtl}
#sr-ui .mbar.on{display:block}
#sr-ui .mbar.hot{border-color:#ff8a3a;box-shadow:0 0 14px rgba(255,110,30,.45)}
#sr-ui .mbar.danger{color:#ffdddd;background:linear-gradient(rgba(170,30,20,.92),rgba(110,14,10,.94));animation:srdg .35s ease-in-out infinite alternate}
@keyframes srdg{from{transform:translateX(-50%) scale(1)}to{transform:translateX(-50%) scale(1.08)}}
#sr-ui .count{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:120px;color:#ffe2a8;text-shadow:0 6px 0 #6a2a12,0 0 40px rgba(255,170,70,.6);opacity:0}
#sr-ui .count.pop{animation:srpop .9s ease-out}
@keyframes srpop{0%{opacity:0;transform:scale(1.8)}15%{opacity:1;transform:scale(1)}80%{opacity:1}100%{opacity:0;transform:scale(.9)}}
#sr-ui .intro{position:absolute;left:50%;top:22%;transform:translateX(-50%);text-align:center;opacity:0;transition:opacity .35s;pointer-events:none;width:max-content;max-width:90%}
#sr-ui .intro.on{opacity:1}
#sr-ui .intro b{display:block;font-family:'Baloo Bhaijaan 2','Tajawal',system-ui;font-weight:800;font-size:clamp(22px,8vh,40px);color:#ffd23c;text-shadow:0 3px 0 #5a2a06,0 0 18px rgba(255,170,60,.5)}
#sr-ui .intro span{display:inline-block;margin-top:4px;font-weight:800;font-size:clamp(12px,4vh,17px);padding:4px 14px;border-radius:999px;background:rgba(40,16,48,.75);border:1px solid rgba(230,190,240,.4)}
#sr-ui .feed{position:absolute;top:calc(84px + env(safe-area-inset-top,0px));left:max(12px,env(safe-area-inset-left,0px));display:flex;flex-direction:column;gap:5px;align-items:flex-start;max-width:46%}
#sr-ui .feed div{font-weight:800;font-size:12px;padding:4px 10px;border-radius:10px;background:rgba(36,16,44,.78);border:1px solid rgba(230,190,240,.3);animation:srfeed 4.2s ease forwards;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
@keyframes srfeed{0%{opacity:0;transform:translateX(-16px)}8%{opacity:1;transform:none}85%{opacity:1}100%{opacity:0}}
#sr-ui .flash{position:absolute;left:50%;top:36%;transform:translateX(-50%);font-family:'Baloo Bhaijaan 2','Tajawal',system-ui;font-weight:800;font-size:clamp(18px,6.4vh,30px);color:#fff;text-shadow:0 3px 0 rgba(40,10,40,.85);opacity:0;white-space:nowrap}
#sr-ui .flash.on{animation:srflash 1.8s ease forwards}
#sr-ui .flash.hot{color:#ffb24a}#sr-ui .flash.gold{color:#ffd23c}#sr-ui .flash.out{color:#ffd0d0}
@keyframes srflash{0%{opacity:0;transform:translateX(-50%) scale(.6)}12%{opacity:1;transform:translateX(-50%) scale(1.05)}20%{transform:translateX(-50%) scale(1)}80%{opacity:1}100%{opacity:0}}
#sr-ui .hurt{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 50%,rgba(255,0,0,0) 55%,rgba(220,20,20,.45) 100%);opacity:0;transition:opacity .5s}
#sr-ui .hurt.on{opacity:1;transition:none}
#sr-ui .xh{position:absolute;left:50%;top:50%;width:34px;height:34px;margin:-17px 0 0 -17px;opacity:0;pointer-events:none}
#sr-ui .xh.on{animation:srxh .35s ease-out}
@keyframes srxh{0%{opacity:1;transform:scale(.6) rotate(45deg)}100%{opacity:0;transform:scale(1.3) rotate(45deg)}}
#sr-ui .xh::before,#sr-ui .xh::after{content:"";position:absolute;background:#ffe27a;border-radius:2px;box-shadow:0 0 6px rgba(255,200,80,.8)}
#sr-ui .xh::before{left:15px;top:0;width:4px;height:34px}#sr-ui .xh::after{top:15px;left:0;height:4px;width:34px}
#sr-ui .spec{position:absolute;left:50%;bottom:calc(16px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);font-weight:800;font-size:13px;padding:5px 14px;border-radius:999px;background:rgba(36,16,44,.8);border:1px solid rgba(230,190,240,.35);display:none}
#sr-ui .spec.on{display:block}
#sr-ui .nbadge{position:absolute;top:calc(14px + env(safe-area-inset-top,0px));left:calc(max(10px,env(safe-area-inset-left,0px)) + 52px);font-weight:800;font-size:11px;padding:3px 9px;border-radius:999px;background:rgba(36,16,44,.78);border:1px solid rgba(160,240,150,.45);color:#c8f5c0;display:none;direction:ltr}
#sr-ui .nbadge.on{display:block}#sr-ui .nbadge.bad{border-color:#ff8a7a;color:#ffd0c8}
#sr-ui.celeOn .nbadge,#sr-ui.menuOn .nbadge{display:none}
#sr-ui .win{position:absolute;top:34%;left:0;right:0;text-align:center;font-weight:900;font-size:34px;color:#ffe2a8;text-shadow:0 4px 0 #6a2a12;display:none}
#sr-ui .act{position:absolute;width:84px;height:84px;border-radius:50%;pointer-events:auto;touch-action:none;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:900;font-size:13px;color:#fff3df;border:2px solid rgba(255,220,170,.55);background:radial-gradient(circle at 35% 30%,#d9632c,#8a2c14);box-shadow:0 6px 18px rgba(0,0,0,.45);overflow:hidden;cursor:pointer}
#sr-ui .act.crouch{background:radial-gradient(circle at 35% 30%,#3d7fd0,#1c3f7a);width:70px;height:70px}
#sr-ui .act.crouch.dash{background:radial-gradient(circle at 35% 30%,#3fc07a,#16603a)}
#sr-ui .act.throw.hot{background:radial-gradient(circle at 35% 30%,#ffb03a,#c2340c);box-shadow:0 0 18px rgba(255,120,30,.7),0 6px 18px rgba(0,0,0,.45)}
#sr-ui .act .ico{font-size:26px;line-height:1}
#sr-ui .act .cd{position:absolute;left:0;right:0;bottom:0;background:rgba(0,0,0,.6);height:0;transition:none}
#sr-ui .act.off{filter:saturate(.3) brightness(.7)}
#sr-ui .act.hide{display:none}
#sr-ui .act:active{transform:scale(.94)}
#sr-ui .pz{position:absolute;top:calc(8px + env(safe-area-inset-top,0px));left:max(10px,env(safe-area-inset-left,0px));width:42px;height:42px;border-radius:12px;pointer-events:auto;touch-action:none;display:flex;align-items:center;justify-content:center;background:linear-gradient(rgba(96,56,110,.88),rgba(52,26,64,.92));border:2px solid rgba(230,190,240,.5);box-shadow:0 4px 10px rgba(0,0,0,.4);cursor:pointer}
#sr-ui .pz::before,#sr-ui .pz::after{content:"";width:5px;height:16px;border-radius:2px;background:#fff;margin:0 3px}
#sr-ui .pbox{position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:rgba(14,6,18,.6);backdrop-filter:blur(5px);pointer-events:auto;z-index:5}
#sr-ui .pbox.on{display:flex}
#sr-ui .pcard{min-width:min(78vw,340px);padding:18px 20px;border-radius:22px;background:linear-gradient(rgba(104,66,118,.95),rgba(58,32,72,.97));border:3px solid #e8b44a;box-shadow:0 0 0 2px rgba(80,30,10,.5),0 14px 40px rgba(0,0,0,.6);text-align:center;display:flex;flex-direction:column;gap:9px}
#sr-ui .pcard h3{margin:0 0 4px;font-family:'Baloo Bhaijaan 2','Tajawal',system-ui;font-size:26px;color:#ffe9a8;text-shadow:0 3px 0 #3a1a08}
#sr-ui .pcard button{font:inherit;font-weight:800;font-size:17px;color:#fff;padding:10px 14px;border-radius:999px;border:2px solid rgba(230,190,240,.45);background:linear-gradient(rgba(96,66,112,.9),rgba(64,40,82,.95));cursor:pointer;touch-action:manipulation}
#sr-ui .pcard button.g{color:#4a2400;border-color:#fff2b0;background:linear-gradient(#ffe066,#f2a91a);text-shadow:0 1px 0 rgba(255,255,255,.4)}
#sr-ui .pcard .vol{display:flex;align-items:center;gap:10px;font-weight:700;font-size:13px;justify-content:space-between}
#sr-ui .pcard .vol input{flex:1;accent-color:#f2b23a}
#sr-ui .act.emo{width:46px;height:46px;font-size:24px;background:radial-gradient(circle at 35% 30%,#ffd45a,#d9861c);left:calc(14px + env(safe-area-inset-left,0px));top:calc(64px + env(safe-area-inset-top,0px))}
#sr-ui .act.sw{width:46px;height:46px;font-size:18px;background:radial-gradient(circle at 35% 30%,#6b4a86,#3a2250)}
#sr-ui .dbg{position:absolute;left:10px;top:150px;display:flex;flex-direction:column;gap:6px;pointer-events:auto}
#sr-ui .dbg b{font-size:10px;letter-spacing:.5px;opacity:.7}
#sr-ui .dbg button{font:inherit;font-size:12px;font-weight:800;color:#fff3df;background:rgba(20,12,8,.7);border:1px solid rgba(255,220,170,.35);border-radius:10px;padding:7px 10px;touch-action:none}
#sr-ui:not(.debug) .dbg{display:none}
#sr-ui .act.throw{right:22px;bottom:128px}
#sr-ui .act.crouch{right:116px;bottom:104px}
@media (orientation:landscape){
  #sr-ui{--ab:clamp(66px,22vh,92px)}
  #sr-ui.many .hearts{gap:6px;font-size:11px}
  #sr-ui.many .hp{padding:2px 7px;gap:3px}
  #sr-ui.many .hp i{font-size:12px}
  #sr-ui .hearts{top:calc(6px + env(safe-area-inset-top,0px));gap:10px;font-size:12px;left:60px;right:60px}
  #sr-ui .mbar{top:calc(36px + env(safe-area-inset-top,0px));font-size:clamp(15px,5.6vh,24px)}
  #sr-ui .feed{top:calc(58px + env(safe-area-inset-top,0px))}
  #sr-ui .hp{padding:3px 9px}
  #sr-ui .hp i{font-size:15px}
  #sr-ui .act{width:var(--ab);height:var(--ab)}
  #sr-ui .act.crouch{width:calc(var(--ab)*.84);height:calc(var(--ab)*.84)}
  #sr-ui .act.throw{right:calc(max(22px,env(safe-area-inset-right,0px)) + 8px);bottom:calc(max(22px,env(safe-area-inset-bottom,0px)) + 10px)}
  #sr-ui .act.crouch{right:calc(max(22px,env(safe-area-inset-right,0px)) + var(--ab) + 22px);bottom:calc(max(22px,env(safe-area-inset-bottom,0px)) + var(--ab)*.62)}
  #sr-ui .act.throw.hide ~ .act.crouch,#sr-ui.nothrow .act.crouch{right:calc(max(22px,env(safe-area-inset-right,0px)) + 8px);bottom:calc(max(22px,env(safe-area-inset-bottom,0px)) + 10px);width:var(--ab);height:var(--ab)}
  #sr-ui .count{font-size:clamp(64px,26vh,120px)}
  #sr-ui .win{top:28%;font-size:clamp(22px,8vh,34px)}
  #sr-ui .dbg{left:auto;right:calc(max(12px,env(safe-area-inset-right,0px)));top:calc(48px + env(safe-area-inset-top,0px));flex-direction:row;align-items:center;gap:6px}
  #sr-ui .dbg b{display:none}
  #sr-ui .dbg button{font-size:11px;padding:5px 8px}
  #sr-ui .act.sw{width:calc(var(--ab)*.5);height:calc(var(--ab)*.5);right:calc(max(22px,env(safe-area-inset-right,0px)) + var(--ab)*.84 + 14px);bottom:calc(max(22px,env(safe-area-inset-bottom,0px)) + var(--ab) + 26px)}
}

#sr-ui .act.lock{width:58px;height:58px;font-size:11px;background:radial-gradient(circle at 35% 30%,#6a3f8a,#2a1040);right:22px;bottom:240px}
#sr-ui .act.lock .ico{font-size:22px}
#sr-ui .act.lock.on{background:radial-gradient(circle at 35% 30%,#ffd978,#d98a1c);color:#3a1a08;border-color:#fff2c8;box-shadow:0 0 0 3px rgba(255,200,90,.35),0 6px 18px rgba(0,0,0,.45)}
#sr-ui .cele{position:absolute;inset:0;display:none;opacity:0;transition:opacity .5s;pointer-events:none}
#sr-ui .cele.show{opacity:1}
#sr-ui .rib{position:absolute;left:50%;top:calc(10px + env(safe-area-inset-top,0px));transform:translateX(-50%);width:min(38vw,480px);aspect-ratio:3.4/1;display:flex;flex-direction:column;align-items:center;justify-content:center;animation:srrib .7s cubic-bezier(.2,1.5,.4,1)}
@keyframes srrib{from{transform:translateX(-50%) scale(.5);opacity:0}to{transform:translateX(-50%) scale(1);opacity:1}}
#sr-ui .rib svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 8px 14px rgba(0,0,0,.45))}
#sr-ui .rib .tt{position:relative;font-family:var(--f-display,system-ui);font-size:clamp(28px,11vh,64px);line-height:1;color:#ffe9a8;text-shadow:0 3px 0 #7a2a10,0 0 22px rgba(255,190,70,.8);white-space:nowrap}
#sr-ui .cele.lose .rib .tt{color:#f0dfcf;text-shadow:0 3px 0 #3a2620;font-size:clamp(22px,8vh,44px)}
#sr-ui .winnm{position:relative;text-align:center;font-weight:800;font-size:clamp(11px,3.4vh,16px);color:#ffe9c8;margin-top:4px;text-shadow:0 2px 4px #000}
#sr-ui .rib.two .tt{margin-top:-2%}
#sr-ui .cbtns{position:absolute;left:0;right:0;bottom:calc(max(10px,env(safe-area-inset-bottom,0px)) + 2px);display:flex;justify-content:center;gap:clamp(10px,2.4vw,26px);padding:0 max(14px,env(safe-area-inset-left,0px));direction:rtl}
#sr-ui .cb{pointer-events:auto;touch-action:none;display:flex;align-items:center;justify-content:center;gap:10px;font:inherit;font-weight:900;font-size:clamp(12px,4.4vh,22px);color:#fff0dc;flex:0 0 clamp(150px,23vw,260px);white-space:nowrap;padding:clamp(8px,3vh,16px) 12px;border-radius:999px;background:linear-gradient(rgba(104,60,132,.9),rgba(52,24,74,.94));border:2px solid rgba(255,214,120,.55);box-shadow:0 6px 18px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.18);backdrop-filter:blur(6px)}
#sr-ui .cb.gold{color:#ffe9a8;border:2.5px solid #ffcf5a;box-shadow:0 0 18px rgba(255,200,80,.55),0 6px 18px rgba(0,0,0,.5),inset 0 0 14px rgba(255,200,80,.25)}
#sr-ui .cb.gold svg{color:#ffd24a;filter:drop-shadow(0 0 5px rgba(255,200,80,.7))}
#sr-ui .names{position:absolute;inset:0;overflow:hidden;pointer-events:none}
#sr-ui .np{position:absolute;left:0;top:0;will-change:transform;white-space:nowrap}
#sr-ui .np b{display:block;font-weight:800;font-size:clamp(11px,3.6vh,18px);color:#fff3df;padding:.25em 1.1em;border-radius:999px;background:rgba(44,20,60,.86);border:1px solid rgba(255,214,120,.4);box-shadow:0 3px 10px rgba(0,0,0,.45)}
#sr-ui .np.champ{z-index:2}
#sr-ui .np.champ b{font-size:clamp(14px,5vh,26px);color:#ffd96a;padding:.3em 1.6em;background:linear-gradient(rgba(64,30,90,.97),rgba(30,12,44,.97));border:2px solid #f0b84a;box-shadow:0 0 16px rgba(255,190,70,.5),0 4px 12px rgba(0,0,0,.5)}
#sr-ui .np .cr{position:absolute;left:50%;top:0;width:2.1em;transform:translate(-50%,-72%);filter:drop-shadow(0 2px 4px rgba(0,0,0,.5));font-size:clamp(14px,5vh,26px)}
#sr-ui .np .lf{position:absolute;top:50%;width:1.3em;height:1.9em;margin-top:-.95em;font-size:clamp(14px,5vh,26px);background:radial-gradient(ellipse at 50% 50%,#f6c24a 0 38%,transparent 40%) 0 0/100% 33% repeat-y;opacity:.95}
#sr-ui .np .lf.l{left:-.55em;transform:rotate(-14deg)}
#sr-ui .np .lf.r{right:-.55em;transform:rotate(14deg)}
#sr-ui .cb svg{width:1.2em;height:1.2em;flex:none}
#sr-ui .cb:active{transform:scale(.96)}
#sr-ui .rw{position:absolute;top:calc(12px + env(safe-area-inset-top,0px));right:max(12px,env(safe-area-inset-right,0px));width:clamp(150px,22vw,240px);padding:10px 12px;border-radius:16px;background:linear-gradient(rgba(96,58,110,.9),rgba(52,28,66,.94));border:2px solid rgba(255,206,90,.7);box-shadow:0 8px 20px rgba(0,0,0,.45);font-weight:800;font-size:clamp(11px,3.4vh,14px);display:flex;flex-direction:column;gap:5px;animation:srrw .6s .4s both cubic-bezier(.2,1.4,.4,1)}
@keyframes srrw{from{opacity:0;transform:translateX(30px)}to{opacity:1;transform:none}}
#sr-ui .rw .r{display:flex;justify-content:space-between;gap:8px;align-items:center}
#sr-ui .rw .r b{font-family:'Lilita One',system-ui;font-weight:400;color:#ffd23c;font-size:1.25em;direction:ltr}
#sr-ui .rw .lvb{height:8px;border-radius:5px;background:rgba(20,8,30,.6);overflow:hidden;border:1px solid rgba(255,255,255,.2)}
#sr-ui .rw .lvb i{display:block;height:100%;background:linear-gradient(#5ed0ff,#2c8fe0);transition:width 1.2s .8s}
#sr-ui .rw .nw{color:#a8f0a4;font-size:.92em}
#sr-ui .rw h4{margin:0;font-size:1.05em;color:#ffe9a8;text-align:center}
#sr-ui .cfade{position:absolute;inset:0;background:radial-gradient(circle,#fff3d0,#ffb04a);opacity:0;pointer-events:none;transition:opacity .4s}
#sr-ui .cfade.in{opacity:1}
#sr-ui.celeOn .dbg,#sr-ui.celeOn .hearts,#sr-ui.celeOn .act,#sr-ui.celeOn .count,#sr-ui.celeOn .mbar,#sr-ui.celeOn .feed,#sr-ui.celeOn .pz,#sr-ui.celeOn .spec,#sr-ui.celeOn .intro,
#sr-ui.lobbyOn .hearts,#sr-ui.lobbyOn .act,#sr-ui.lobbyOn .count,#sr-ui.lobbyOn .mbar,#sr-ui.lobbyOn .feed,#sr-ui.lobbyOn .pz,#sr-ui.lobbyOn .spec,#sr-ui.lobbyOn .intro,#sr-ui.lobbyOn .nbadge,#sr-ui.lobbyOn .dbg,
#sr-ui.menuOn .dbg,#sr-ui.menuOn .hearts,#sr-ui.menuOn .act,#sr-ui.menuOn .count,#sr-ui.menuOn .mbar,#sr-ui.menuOn .feed,#sr-ui.menuOn .pz,#sr-ui.menuOn .spec,#sr-ui.menuOn .intro,#sr-ui.menuOn .flash{display:none}
#sr-ui .cele.lose .tt{color:#e8d3c0;text-shadow:0 3px 0 #3a2a22}
@media (orientation:landscape){
  #sr-ui .act.lock{width:calc(var(--ab)*.66);height:calc(var(--ab)*.66);right:calc(max(22px,env(safe-area-inset-right,0px)) + var(--ab)*.17 + 8px);bottom:calc(max(22px,env(safe-area-inset-bottom,0px)) + var(--ab) + 20px)}
}
@media (orientation:portrait) and (pointer:coarse){ #sr-ui{display:none} }
body.cele-on .joy,body.cele-on .hint{display:none!important}
`;
    document.head.appendChild(css);
    const r = this.root = document.createElement('div'); r.id = 'sr-ui'; if (this.debug) r.classList.add('debug');
    r.innerHTML = `<div class="hurt" id="sr-hurt"></div><div class="xh" id="sr-xh"></div><div class="hearts" id="sr-hearts"></div><div class="mbar" id="sr-mbar"></div><div class="feed" id="sr-feed"></div>
<div class="count" id="sr-count"></div><div class="intro" id="sr-intro"><b></b><span></span></div><div class="flash" id="sr-flash"></div><div class="win" id="sr-win"></div><div class="spec" id="sr-spec"></div><div class="nbadge" id="sr-net"></div>
<div class="act throw" id="sr-throw"><span class="ico">🩴</span><span class="lb">ارمِ</span></div>
<div class="act lock" id="sr-lock"><span class="ico">🎯</span>قفل</div>
<div class="act emo" id="sr-emo" aria-label="حركة">😜</div>
<div class="act sw" id="sr-sw" aria-label="تبديل الهدف">⇄</div>
<div class="pz" id="sr-pz" aria-label="إيقاف مؤقت"></div>
<div class="cele" id="sr-cele"><div class="names" id="sr-names"></div><div class="rib"><svg viewBox="0 0 620 200" preserveAspectRatio="xMidYMid meet" data-w="1"><defs><linearGradient id="srg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d93a35"/><stop offset="1" stop-color="#8a1418"/></linearGradient><linearGradient id="srgo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe27a"/><stop offset="1" stop-color="#e09a2a"/></linearGradient></defs>
<path d="M30 80 L110 80 L110 170 L30 170 L58 125 Z" fill="#6e0f14"/><path d="M590 80 L510 80 L510 170 L590 170 L562 125 Z" fill="#6e0f14"/>
<path d="M90 50 Q310 20 530 50 L530 150 Q310 120 90 150 Z" fill="url(#srg)" stroke="url(#srgo)" stroke-width="5"/>
<g class="crown"><path d="M262 38 L274 8 L292 28 L310 0 L328 28 L346 8 L358 38 Z" fill="url(#srgo)" stroke="#fff0b0" stroke-width="2"/><circle cx="310" cy="-2" r="5" fill="#ffe27a"/></g>
<g fill="#f2b93c" class="laurel"><g><ellipse cx="80.3" cy="150.8" rx="7" ry="15" transform="rotate(185 80.3 150.8)"/><ellipse cx="63.7" cy="138.9" rx="7" ry="15" transform="rotate(246 63.7 138.9)"/><ellipse cx="52.5" cy="121.9" rx="7" ry="15" transform="rotate(227 52.5 121.9)"/><ellipse cx="48.0" cy="102.0" rx="7" ry="15" transform="rotate(288 48.0 102.0)"/><ellipse cx="51.1" cy="81.8" rx="7" ry="15" transform="rotate(269 51.1 81.8)"/><ellipse cx="61.1" cy="64.0" rx="7" ry="15" transform="rotate(330 61.1 64.0)"/><ellipse cx="76.9" cy="51.0" rx="7" ry="15" transform="rotate(311 76.9 51.0)"/></g><g transform="translate(620 0) scale(-1 1)"><ellipse cx="80.3" cy="150.8" rx="7" ry="15" transform="rotate(185 80.3 150.8)"/><ellipse cx="63.7" cy="138.9" rx="7" ry="15" transform="rotate(246 63.7 138.9)"/><ellipse cx="52.5" cy="121.9" rx="7" ry="15" transform="rotate(227 52.5 121.9)"/><ellipse cx="48.0" cy="102.0" rx="7" ry="15" transform="rotate(288 48.0 102.0)"/><ellipse cx="51.1" cy="81.8" rx="7" ry="15" transform="rotate(269 51.1 81.8)"/><ellipse cx="61.1" cy="64.0" rx="7" ry="15" transform="rotate(330 61.1 64.0)"/><ellipse cx="76.9" cy="51.0" rx="7" ry="15" transform="rotate(311 76.9 51.0)"/></g></g></svg><div class="tt"></div><div class="winnm"></div></div>
<div class="rw" id="sr-rw"></div>
<div class="cbtns"><button class="cb gold" id="sr-new"><svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z" fill="currentColor"/></svg>جولة جديدة</button><button class="cb" id="sr-replay"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M4 4v5h5"/></svg>إعادة الجولة</button><button class="cb" id="sr-home"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/></svg>العودة للرئيسية</button></div></div>
<div class="cfade" id="sr-fade"></div>
<div class="act crouch" id="sr-crouch"><span class="ico">⤓</span><span class="lb">انحنِ</span><div class="cd"></div></div>
<div class="pbox" id="sr-pbox"><div class="pcard"><h3>استراحة</h3><button class="g" data-p="resume">استئناف</button><button data-p="restart">إعادة الجولة</button>
<div class="vol"><span>الموسيقى</span><input type="range" min="0" max="100" data-v="music"></div><div class="vol"><span>المؤثرات</span><input type="range" min="0" max="100" data-v="sfx"></div>
<button data-p="home">الخروج للرئيسية</button></div></div>
<div class="dbg"><b>تجريبي</b><button id="sr-t-foe">الخصم يرمي</button><button id="sr-t-ai">الخصم: ذكي</button><button id="sr-t-restart">جولة جديدة</button></div>`;
    document.body.appendChild(r);
    const q = s => r.querySelector(s);
    this.el = { hearts: q('#sr-hearts'), count: q('#sr-count'), win: q('#sr-win'), throw: q('#sr-throw'), crouch: q('#sr-crouch'), lock: q('#sr-lock'), sw: q('#sr-sw'), emo: q('#sr-emo'), cele: q('#sr-cele'), names: q('#sr-names'), fade: q('#sr-fade'), cd: q('#sr-crouch .cd'),
      mbar: q('#sr-mbar'), net: q('#sr-net'), newb: q('#sr-new'), rep: q('#sr-replay'), prs: q('#sr-pbox [data-p=restart]'), feed: q('#sr-feed'), flash: q('#sr-flash'), intro: q('#sr-intro'), hurt: q('#sr-hurt'), xh: q('#sr-xh'), spec: q('#sr-spec'), pbox: q('#sr-pbox'), rw: q('#sr-rw') };
    const press = (el, fn) => { el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); }); ['pointerup', 'pointermove', 'touchstart', 'touchmove', 'click'].forEach(ev => el.addEventListener(ev, e => e.stopPropagation())); };
    press(this.el.throw, () => this.c.tryThrow(this.c.me));
    press(this.el.crouch, () => this.c.act(this.c.me));
    press(this.el.lock, () => this.c.toggleLock());
    press(this.el.sw, () => this.c.cycleTarget());
    press(this.el.emo, () => this.c.emote(this.c.me));
    press(q('#sr-pz'), () => this.setPause(true));
    press(q('#sr-new'), () => { SR_AUDIO.sfx('click'); if (Tour.onNew(this.c)) return; if (this.c.net) { this._hideCele(); this.c.onlineAgain(); return; } this.c.matches++; this.c.restart(); });
    press(q('#sr-replay'), () => { SR_AUDIO.sfx('click'); if (this.c.net || this.c.ctx) return; this.c.restart(); });
    press(q('#sr-home'), () => { SR_AUDIO.sfx('click'); this.c.backToMenu(); });
    this.el.pbox.querySelectorAll('[data-p]').forEach(b => press(b, () => { SR_AUDIO.sfx('click'); const a = b.dataset.p; if (a === 'resume') this.setPause(false); else if (a === 'restart') { if (this.c.net || this.c.ctx) return; this.setPause(false); this.c.restart(); } else { this.setPause(false); this.c.backToMenu(); } }));
    this.el.pbox.querySelectorAll('input[type=range]').forEach(inp => { ['pointerdown', 'pointermove', 'touchstart', 'touchmove'].forEach(ev => inp.addEventListener(ev, e => e.stopPropagation())); inp.addEventListener('input', () => { Profile.d.settings[inp.dataset.v] = +inp.value; Profile.save(); SR_AUDIO.applyVolumes(); }); });
    press(q('#sr-t-foe'), () => this.c.tryThrow(this.c.foe));
    press(q('#sr-t-ai'), () => { COMBAT.bot.on = !COMBAT.bot.on; q('#sr-t-ai').textContent = COMBAT.bot.on ? 'الخصم: ذكي' : 'الخصم: ثابت'; });
    press(q('#sr-t-restart'), () => this.c.restart());
    window.addEventListener('keydown', e => { if (e.repeat || (e.target && e.target.tagName === 'INPUT')) return; const k = e.key.toLowerCase(); if (this.c.menuOpen) return;
      if (k === 'escape' || k === 'p') { if (this.c.phase === 'fight' || this.c.phase === 'countdown') this.setPause(!this.c.paused); return; }
      if (k === ' ' || k === 'j') this.c.tryThrow(this.c.me); else if (k === 'c' || k === 'k') this.c.act(this.c.me); else if (k === 't' || k === 'e') this.c.emote(this.c.me); else if (k === 'l') this.c.toggleLock(); else if (k === 'tab' || k === 'q') { e.preventDefault(); this.c.cycleTarget(); }
      else if (this.debug && k === 'o') this.c.tryThrow(this.c.foe); else if (this.debug && k === 'r') this.c.restart(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.c.phase === 'fight' && !this.c.menuOpen && !this.c.net) this.setPause(true); });
    this._hsig = ''; this.refresh(); this.update(0);
  }
  _layout() {
    const st = document.getElementById('stage'), b = st ? st.getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, height: innerHeight };
    const key = [b.left, b.top, b.width, b.height].join(',');
    if (key === this._rect) return; this._rect = key;
    const s = this.root.style; s.left = b.left + 'px'; s.top = b.top + 'px'; s.width = b.width + 'px'; s.height = b.height + 'px';
  }
  refresh() {
    this._hsig = ''; if (!this.root) return; const m = this.c.mode;
    this.root.classList.toggle('many', this.c.fighters.length > 2);
    this.el.throw.classList.toggle('hide', !m.throwBtn); this.root.classList.toggle('nothrow', !m.throwBtn);
    this.el.lock.classList.toggle('hide', !m.throwBtn);
    this.el.crouch.classList.toggle('dash', m.actBtn === 'dash');
    this.el.crouch.querySelector('.ico').textContent = m.actBtn === 'dash' ? '💨' : '⤓'; this.el.crouch.querySelector('.lb').textContent = m.actBtn === 'dash' ? 'اندفع' : 'انحنِ';
  }
  _buildHearts() {
    const c = this.c, box = this.el.hearts;
    if (c.mode.hearts) {          // health bars: built once per roster, then only the widths / colours change (so they animate)
      const key = c.fighters.map(f => f.id + ':' + f.name).join('|');
      if (box._key !== key) { box._key = key; box.innerHTML = ''; box._bars = c.fighters.map(f => { const d = document.createElement('div'); d.className = 'hp hpb'; d.innerHTML = '<div class="hn"><span>' + c._nm(f) + '</span>' + (f.isBot && !f.remote ? '<em>بوت</em>' : '') + '</div><div class="hbar"><i class="gh"></i><i class="fl"></i><i class="sh"></i><b></b></div>'; box.appendChild(d); return { f, d, fl: d.querySelector('.fl'), gh: d.querySelector('.gh'), n: d.querySelector('b') }; }); }
      let low = false;
      box._bars.forEach(o => { const f = o.f, hp = f.dead ? 0 : hpOf(f.hearts), lv = hp > 60 ? 'g' : hp > 40 ? 'y' : hp > 20 ? 'o' : 'r';
        o.d.className = 'hp hpb lv-' + lv + (f.dead ? ' dead' : '') + (f === c.me ? ' me' : '') + (hp > 0 && hp <= 25 ? ' low' : '');
        o.fl.style.width = o.gh.style.width = hp + '%'; o.n.textContent = hp; if (f === c.me && hp > 0 && hp <= 25) low = true; });
      this.root.classList.toggle('lowhp', low && c.phase === 'fight');
      return;
    }
    box._key = null; box.innerHTML = '';
    c.fighters.forEach(f => { const d = document.createElement('div'); d.className = 'hp' + (f.dead ? ' dead' : '') + (f === c.me ? ' me' : '') + (c.modeId === 'gold' && c.mode.leader === f && f.score > 0 ? ' lead' : ''); d.innerHTML = c.mode.hud(f) + (f.isBot && !f.remote ? '<span class="bt">بوت</span>' : ''); box.appendChild(d); });
  }
  setCount(txt) { if (txt === this.countText) return; this.countText = txt; const c = this.el.count; c.textContent = txt; c.classList.remove('pop'); if (txt) { void c.offsetWidth; c.classList.add('pop'); } }
  syncLock() { this.el.lock.classList.toggle('on', !!this.c.lockOn); }
  setWinner(f) { if (!f) this._hideCele(); }
  setPause(on) {
    const c = this.c; if (on && (c.phase === 'over' || c.menuOpen)) return;
    c.paused = !!on && !c.net; this.el.pbox.classList.toggle('on', !!on); this._pOn = !!on;
    if (on) { this.el.pbox.querySelectorAll('input[type=range]').forEach(i => i.value = Profile.d.settings[i.dataset.v]); SR_AUDIO.sizzle(0); }
  }
  netInfo(st) {
    const n = this.c.net, e = this.el.net; if (!e) return;
    if (st) this._nst = st; if (!n) { e.className = 'nbadge'; this._nst = ''; } 
    this.el.newb.lastChild.textContent = n ? 'مباراة ثانية' : 'جولة جديدة'; this.el.rep.style.display = n ? 'none' : ''; this.el.prs.style.display = n ? 'none' : '';
  }
  feed(txt) { const d = document.createElement('div'); d.innerHTML = txt; this.el.feed.prepend(d); while (this.el.feed.children.length > 4) this.el.feed.lastChild.remove(); setTimeout(() => d.remove(), 4300); }
  flash(txt, cls) { const e = this.el.flash; e.className = 'flash ' + (cls || ''); e.textContent = txt; void e.offsetWidth; e.classList.add('on'); }
  hurt() { const e = this.el.hurt; e.classList.add('on'); clearTimeout(this._hu); this._hu = setTimeout(() => e.classList.remove('on'), 120); }
  hitMark() { const e = this.el.xh; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
  intro() {
    const i = this.c.mode.info(), e = this.el.intro; e.querySelector('b').textContent = i.icon + ' ' + i.name; e.querySelector('span').textContent = i.desc;
    e.classList.add('on'); clearTimeout(this._it); this._it = setTimeout(() => e.classList.remove('on'), 2400);
  }
  _hideCele() { const c = this.el.cele; this.root.classList.remove('celeOn'); document.body.classList.remove('cele-on'); c.classList.remove('show'); c.style.display = 'none'; this.el.fade.classList.remove('in'); clearTimeout(this._ct); if (this.c.cel) this.c.cel.hide(); }
  showMenu(on) { this.root.classList.toggle('menuOn', !!on); }
  _rewards() {
    const R = this.c.lastResult, e = this.el.rw; if (!R) { e.style.display = 'none'; return; }
    const L = Profile.level(), st = this.c.me.stats;
    let h = '<h4>المكافآت</h4>' + Tour.rewardRow(this.c) + '<div class="r"><span>خبرة XP</span><b>+' + R.xp + '</b></div>' +
      '<div class="r"><span>المستوى ' + L.level + (R.levelUp ? ' ⬆' : '') + '</span><span>' + L.cur + '/' + L.need + '</span></div><div class="lvb"><i style="width:' + (R.fromFrac * 100).toFixed(0) + '%"></i></div>';
    const line = this.c.modeId === 'gold' ? 'نقاطك: ' + this.c.me.score : this.c.modeId === 'rain' ? 'صمدت ' + Math.round(R.survived || 0) + ' ث' : 'ضربات: ' + st.hits + ' · تفادي: ' + st.dodges;
    h += '<div class="r"><span>' + line + '</span></div>';
    (R.news || []).slice(0, 3).forEach(n => h += '<div class="nw">✔ ' + n + '</div>');
    e.innerHTML = h; e.style.display = '';
    setTimeout(() => { const i = e.querySelector('.lvb i'); if (i) i.style.width = (L.frac * 100).toFixed(0) + '%'; }, 60);
  }
  // gameplay -> celebration: golden fade, swap to the 3D celebration scene, fade back in with the titles + buttons
  celebrate(f) {
    const c = this.el.cele, won = f === this.c.me, F = this.el.fade; clearTimeout(this._ct);
    this.root.classList.add('celeOn'); document.body.classList.add('cele-on'); F.classList.add('in'); this.setPause(false);
    this._ct = setTimeout(() => {
      if (this.c.phase !== 'over') { F.classList.remove('in'); return; }
      this.c.showCelebration(f);
      c.classList.toggle('lose', !won);
      c.querySelector('.tt').textContent = won ? 'أنت الفائز!' : 'خسرت الجولة';
      c.querySelector('.crown').style.display = won ? '' : 'none'; c.querySelector('.laurel').style.display = won ? '' : 'none';
      c.querySelector('svg').style.filter = won ? '' : 'saturate(.35) brightness(.7)';
      c.querySelector('.winnm').textContent = won ? '' : 'الفائز: ' + f.name;
      this._rewards(); Tour.onCelebrate(this.c, won);
      SR_AUDIO.sfx(won ? 'win' : 'lose'); SR_AUDIO.music('menu');
      c.style.display = 'block'; void c.offsetWidth; c.classList.add('show'); F.classList.remove('in');
    }, 420);
  }
  update() {
    this._layout(); const c = this.c;
    const wantMenu = c.menuOpen && c.fighters.every(f => f.char.ready); if (wantMenu !== this._menuOn) { this._menuOn = wantMenu; this.showMenu(wantMenu); }
    const hs = c.fighters.map(f => (c.mode.hearts ? f.hearts : '') + (f.dead ? 'x' : '') + f.name + (c.modeId === 'gold' ? f.score + (c.mode.leader === f ? 'L' : '') : '') + (c.modeId === 'hot' && c.mode.holder === f ? 'H' : '')).join(',');
    if (hs !== this._hsig) { this._hsig = hs; this._buildHearts(); }
    const can = c.canAct(c.me), hotMine = c.modeId === 'hot' && c.mode.holder === c.me;
    this.el.throw.classList.toggle('off', !can || c.me.throwCD > 0 || !c.mode.canThrow(c.me));
    this.el.throw.classList.toggle('hot', hotMine);
    if (c.mode.actBtn === 'dash') { const r = (c.me.dashCD || 0) / COMBAT.dash.cd; this.el.cd.style.height = (r > 0 ? r * 100 : 0) + '%'; this.el.crouch.classList.toggle('off', !can || (c.me.dashCD || 0) > 0); }
    else { const cdr = c.me.dodgeCD / COMBAT.dodgeCooldown; this.el.cd.style.height = (cdr > 0 ? cdr * 100 : 0) + '%'; this.el.crouch.classList.toggle('off', !can || c.me.dodgeCD > 0); }
    this.el.emo.classList.toggle('off', !can); this.el.emo.classList.toggle('hide', c.me.dead || c.phase !== 'fight');
    const foes = c.fighters.filter(o => o !== c.me && !o.dead).length; this.el.sw.classList.toggle('hide', !(c.mode.throwBtn && foes > 1 && c.phase === 'fight' && !c.me.dead && (c.modeId !== 'hot' || hotMine)));
    const b = (c.phase === 'fight' || c.phase === 'countdown') ? c.mode.bar() : null;
    if (b) { if (b.txt !== this._bt) { this._bt = b.txt; this.el.mbar.textContent = b.txt; } const cls = 'mbar on ' + b.cls; if (this.el.mbar.className !== cls) this.el.mbar.className = cls; } else if (this.el.mbar.className !== 'mbar') this.el.mbar.className = 'mbar';
    if (c.net) { const t = this._nst === 'reconnecting' ? '⚠ جاري إعادة الاتصال…' : '📶 ' + Math.round(c.net.rtt || 0) + 'ms'; if (this.el.net.textContent !== t) this.el.net.textContent = t; const cls = 'nbadge on' + (this._nst === 'reconnecting' || c.net.rtt > 250 ? ' bad' : ''); if (this.el.net.className !== cls) this.el.net.className = cls; }
    const spec = c.me.dead && c.phase === 'fight' && c.spec; this.el.spec.classList.toggle('on', !!spec); if (spec) { const t = '👀 تتفرج على: ' + c.spec.name; if (this.el.spec.textContent !== t) this.el.spec.textContent = t; }
  }
}
window.COMBAT = COMBAT; window.__trails = TRAILS; window.makeSandalMesh = makeSandalMesh;
