/* ===== 08s shop + locker, part 2: the 3D stage (own small scene, drawn with the game's renderer and copied into a 2D canvas) ===== */
class LockerStage {
  constructor(renderer, world) {
    this.r = renderer; const sc = this.sc = new THREE.Scene(); sc.environment = world.environment || null;
    sc.add(new THREE.HemisphereLight(0xfff2e2, 0x6a3a6a, 0.62));
    const k = new THREE.DirectionalLight(0xfff0d8, 0.85); k.position.set(-1.6, 3, 3.4); sc.add(k);
    const b = new THREE.DirectionalLight(0xc79bff, 0.7); b.position.set(2.4, 2.2, -3); sc.add(b);
    this.cam = new THREE.PerspectiveCamera(28, 1, 0.05, 40);
    this.t = 0; this.yaw = 0; this.vy = 0; this.focus = 'body'; this.fy = 0.82; this.fd = 4.9; this.demoT = 0;
    this._floor(); this.char = null;
  }
  _floor() {
    const g = this.plat = new THREE.Group();
    const M = (c, r, m, e) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m || 0, emissive: e || 0 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.12, 0.16, 64), M(0x6b1f2f, 0.6)); base.position.y = -0.1; g.add(base);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.035, 10, 90), M(0xf0b43c, 0.3, 0.8, 0x5a3200)); ring.rotation.x = Math.PI / 2; ring.position.y = -0.02; g.add(ring);
    const rug = new THREE.Mesh(new THREE.CircleGeometry(0.99, 72), new THREE.MeshStandardMaterial({ map: LockerStage.rugTex(), roughness: 0.95 })); rug.rotation.x = -Math.PI / 2; rug.position.y = -0.004; g.add(rug);
    const sh = new THREE.Mesh(new THREE.CircleGeometry(0.55, 32), new THREE.MeshBasicMaterial({ map: softShadowTex(), transparent: true, depthWrite: false, opacity: 0.75 })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.004; this.sc.add(g); this.sc.add(sh);
  }
  static rugTex() {
    if (LockerStage._rug) return LockerStage._rug;
    return (LockerStage._rug = canvasTex(512, 512, g => {
      const C = 256, disc = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(C, C, r, 0, TAU); g.fill(); };
      const tri = (R, n, s, c) => { g.fillStyle = c; for (let i = 0; i < n; i++) { const a = i / n * TAU; g.save(); g.translate(C + Math.cos(a) * R, C + Math.sin(a) * R); g.rotate(a); g.beginPath(); g.moveTo(-s, -s); g.lineTo(s, 0); g.lineTo(-s, s); g.closePath(); g.fill(); g.restore(); } };
      const star = (c, y0, x, y1, y2) => { g.fillStyle = c; for (let i = 0; i < 8; i++) { g.save(); g.translate(C, C); g.rotate(i * TAU / 8); g.beginPath(); g.moveTo(0, -y0); g.lineTo(x, -y1); g.lineTo(0, -y2); g.lineTo(-x, -y1); g.closePath(); g.fill(); g.restore(); } };
      disc(256, '#7a1626'); disc(246, '#e9b64a'); disc(238, '#8e1c2e'); tri(212, 36, 14, '#f7e7c4'); disc(188, '#e9b64a'); disc(182, '#1d2146'); tri(160, 24, 13, '#e9b64a'); disc(138, '#e9b64a'); disc(132, '#a3263a');
      star('#f7e7c4', 122, 26, 62, 22); star('#1d2146', 104, 14, 64, 38); disc(24, '#e9b64a'); disc(16, '#8e1c2e');
    }, { aniso: 4 }));
  }
  wear(look) {
    this.look = look;
    if (!this.char) { this.char = createCharacter(look); this.char.onModel = () => { this._held = null; this._sandal(); }; this.sc.add(this.char.root); }
    Cosmetics.applyLook(this.char, look); this._sandal();
  }
  _sandal() {                      // the equipped sandal in the right hand
    const c = this.char; if (!c || !c.ready || !c.hand || !this.look) return;
    [...c.hand.children].forEach(x => { if (x.userData.sx) c.hand.remove(x); });
    const m = makeSandalMesh(this.look.sandal); m.userData.sx = 1; m.scale.setScalar(1 / (c.scale || 1)); m.position.set(0, 0.07, 0); m.rotation.set(Math.PI / 2, 0, 0); c.hand.add(m); this._held = m;
  }
  // 'locker' = on the carpet; 'podium' = the waiting room, where the painted podium is part of the picture
  mode(m) { this.hero = m === 'podium'; this.plat.visible = !this.hero; if (this.hero) { this.yaw = 0; this.vy = 0; this.show('podium'); } }
  // which part to look at and which move to play
  show(cat) { this.cat = cat; this.focus = cat === 'acc' || cat === 'hat' ? 'head' : cat === 'sandal' ? 'sandal' : 'body'; this.demoT = 0; if (this.char) this.char.revive(); this._trailOff(); }
  _demo(dt) {
    const c = this.char, L = this.look; if (!c.ready) return; this.demoT -= dt; if (this.demoT > 0) return;
    const emote = k => { const E = EMOTES[k] || EMOTES.wave; c.playSequence([{ key: E[0], t0: E[1], t1: E[2], rate: E[3] }]); return (E[2] - E[1]) / E[3]; };
    if (this.cat === 'dance') { if (!c.victoryOn) { c._dT = 0; c.victory(true); } this.demoT = 0.3; }
    else if (this.cat === 'emote') this.demoT = emote(L.emote) + 0.5;
    else if (this.cat === 'dodge') { c.startDodge(); this.demoT = 1.5; }
    else if (this.cat === 'trail') { c.playSequence([{ key: 'throw', t0: THROW_SEQ.t0, t1: THROW_SEQ.t1, rate: THROW_SEQ.rate }]); this._fly = 0.42; this.demoT = 2.2; }
    else { if (this._hello && !c.busy) emote('wave'); this._hello = false; this.demoT = 0.2; }
  }
  // a flying sandal with the chosen trail, circling the carpet
  _trailOff() { if (this.tr) { this.sc.remove(this.tr.g); this.tr = null; } this._fly = 0; if (this._held) this._held.visible = true; }
  _trail(dt) {
    if (this.cat !== 'trail') return;
    if (this._fly > 0) { this._fly -= dt; if (this._fly <= 0) this._launch(); }
    const T = this.tr; if (!T) return;
    T.a += dt; const a = T.a * 4.4 + 0.4, flying = T.a < 1.4, R = 0.95;
    T.m.position.set(Math.sin(a) * R, 0.95 + Math.sin(T.a * 5) * 0.12, Math.cos(a) * R); T.m.rotation.y += dt * 16; T.m.rotation.x += dt * 3; T.m.visible = flying;
    const cols = TRAILS[this.look.trail];
    if (cols && flying) for (let i = 0; i < 2; i++) { const s = T.pool[T.n++ % T.pool.length], c = cols[(Math.random() * cols.length) | 0]; s.position.copy(T.m.position); s.position.x += (Math.random() - 0.5) * 0.08; s.position.y += (Math.random() - 0.5) * 0.08; s.material.color.setRGB(c[0], c[1], c[2]); s.userData.l = 1; s.visible = true; }
    T.pool.forEach(s => { if (!s.visible) return; s.userData.l -= dt * 1.5; if (s.userData.l <= 0) { s.visible = false; return; } s.material.opacity = s.userData.l * 0.9; s.scale.setScalar(0.10 + 0.14 * s.userData.l); s.position.y -= dt * 0.12; });
    if (this._held) this._held.visible = T.a > 1.5;
  }
  _launch() {
    if (!this.tr) {
      const g = new THREE.Group(), pool = [], tex = LockerStage.dot();
      for (let i = 0; i < 90; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); s.visible = false; g.add(s); pool.push(s); }
      this.sc.add(g); this.tr = { g, pool, n: 0 };
    }
    const T = this.tr; if (T.m) T.g.remove(T.m); T.m = makeSandalMesh(this.look.sandal); T.g.add(T.m); T.a = 0; if (this._held) this._held.visible = false;
  }
  static dot() { return LockerStage._dot || (LockerStage._dot = canvasTex(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.4, 'rgba(255,255,255,.6)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.clearRect(0, 0, 64, 64); g.fillStyle = q; g.fillRect(0, 0, 64, 64); })); }
  frame(dt, cv) {
    const r = this.r, el = r.domElement, c = this.char; if (!c || !cv) return; this.t += dt;
    const pr = r.getPixelRatio(), w = Math.min(cv.clientWidth, el.clientWidth), h = Math.min(cv.clientHeight, el.clientHeight); if (w < 8 || h < 8) return;
    this._demo(dt); c.update(dt, { speed: 0, turnRate: 0 }); this._trail(dt);
    if (!this.drag) { this.yaw += this.vy * dt; this.vy *= Math.pow(0.02, dt); }
    c.root.rotation.y = this.yaw + (this.drag ? 0 : Math.sin(this.t * 0.8) * 0.06); this.plat.rotation.y = this.yaw;
    if (this.hero) { this._shoot(cv, w, h, pr, 0.83, 3.97, 0.35); return; }
    const H = (CHARS[c.charId] || CHARS.boy).h, hd = this.focus === 'head', sd = this.focus === 'sandal';
    const ty = hd ? H * 0.86 : H * 0.5, td = hd ? 2.6 : sd ? 3.7 : this.cat === 'trail' || this.cat === 'dance' || this.cat === 'emote' || this.cat === 'dodge' ? 5.6 : 4.7, q = 1 - Math.exp(-7 * dt);
    this.fy += (ty - this.fy) * q; this.fd += (td - this.fd) * q;
    const D = this.fd * Math.max(1, 0.82 / (w / h)), y = this.fy - (hd ? 0.12 : 0.2);          // look a little lower = the character stands above the name bar
    this._shoot(cv, w, h, pr, y, D, D * 0.1);
  }
  _shoot(cv, w, h, pr, y, D, up) {
    const r = this.r, el = r.domElement, cam = this.cam; cam.aspect = w / h; cam.updateProjectionMatrix(); cam.position.set(0, y + up, D); cam.lookAt(0, y, 0);
    r.setScissorTest(true); r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h); r.setClearColor(0, 0); r.clear(); r.render(this.sc, cam);
    const bw = Math.round(w * pr), bh = Math.round(h * pr); if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }
    const x = cv.getContext('2d'); x.clearRect(0, 0, bw, bh); x.drawImage(el, 0, el.height - bh, bw, bh, 0, 0, bw, bh);
    r.setScissorTest(false); r.setViewport(0, 0, el.clientWidth, el.clientHeight);
  }
}
