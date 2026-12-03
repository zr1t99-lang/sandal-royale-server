/* ===== 08f MenuScene: 3D side of the four portrait menu screens, built from the REAL game assets =====
   Layers (three.js camera layers, so nothing is ever hidden / re-shown per frame):
     layer 0  the real diwaniya (+ gameplay actors, which are hidden while a menu is up)
     layer 1  menu hero (the approved GLB character, sandal in hand) + golden platform + menu-only lights
     layer 2  the two characters of the "game selection" preview (thrower / target) + their flying sandal
   Backdrop: the real room is rendered once per screen from a portrait camera and copied into a blurred 2D canvas (#mbg).
   The hero pass renders layer 1 only, with a transparent clear, on the GL canvas that sits above the backdrop.
   The preview pass renders room + layer 2 into the rounded card via viewport/scissor + drawImage. */
const MVIEWS = {
  // bg: portrait camera used for the blurred backdrop; hero: framing of the hero pass (fov, fraction of frame height, vertical centre as fraction from top)
  main:  { bg: { pos: [-6.5, 1.5, 3], look: [2, 1.3, -6.5], fov: 50 }, hero: { fov: 30, bust: true, yaw: 0.0, turn: -0.1, pose: { key: 'throw', t: 1.28, amp: 0.035 } } },
  game:  { bg: { pos: [-1.0, 1.5, 1.4], look: [4.5, 1.2, -3.5], fov: 56 } },
  room:  { bg: { pos: [-5, 1.5, 5], look: [3, 1.3, -6], fov: 54 }, hero: { fov: 30, fixed: true, frac: 0.335, cy: 0.445, yaw: 0.0, turn: -0.08, plat: true, camUp: 0.75 } },
  match: { bg: { pos: [2.5, 1.45, 1.0], look: [-3.5, 1.4, -5], fov: 50 } }
};
const MPREV = {                                              // game-selection preview: two characters facing each other, side-on camera
  A: [1.0, -0.05], B: [1.0, 1.85],                      // 1.9 m apart on the open floor at the spawn point; the camera looks across them from the right
  look: [1.0, 0.8, 0.9], camY: 1.7, span: 1.55, fov: 34, period: 4.8
};

class MenuScene {
  constructor(renderer, scene, world, combat) {
    this.r = renderer; this.scene = scene; this.world = world; this.combat = combat;
    this.cam = new THREE.PerspectiveCamera(34, 0.5, 0.05, 60);
    this.pcam = new THREE.PerspectiveCamera(MPREV.fov, 1.7, 0.05, 60); this.pcam.layers.set(0); this.pcam.layers.enable(2);
    this.hcam = new THREE.PerspectiveCamera(34, 0.5, 0.05, 60); this.hcam.layers.set(1);
    this.screen = 'main'; this.t = 0; this.aspect = 0.5; this.art = null; this.pc = 0; this.pt = 0;
    // every room light also lights layers 1 and 2 (light count per shader stays identical in every pass)
    scene.traverse(o => { if (o.isLight) { o.layers.enable(1); o.layers.enable(2); } });
    this.key = new THREE.SpotLight(0xfff0d8, 2.4, 14, 0.7, 0.75, 1.0); this.key.layers.set(1);
    this.rim = new THREE.PointLight(0x7fb8ff, 1.1, 9, 1.6); this.rim.layers.set(1);
    scene.add(this.key, this.key.target, this.rim);
    this.hero = this._mk(1, Profile.d.equip); this.hero.char.root.scale.setScalar(1);
    this._buildPlatform();
    this.S = world.spawn;
  }
  _mk(layer, look) {
    const group = new THREE.Group(), char = createCharacter(look); group.add(char.root);
    const blob = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), new THREE.MeshBasicMaterial({ map: softShadowTex(), transparent: true, depthWrite: false, opacity: 0.8 }));
    blob.rotation.x = -Math.PI / 2; blob.position.y = 0.03; group.add(blob);
    group.visible = false; this.scene.add(group);
    const o = { group, char, blob, layer, dressed: false };
    return o;
  }
  _layer(o, l) { o.traverse(x => { x.layers.set(l); }); }
  _buildPlatform() {                              // wooden pedestal with a glowing golden ring (as in the reference)
    const g = this.platform = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: 0x8a5128, metalness: 0.15, roughness: 0.55 });
    const wood2 = new THREE.MeshStandardMaterial({ color: 0xb87a40, metalness: 0.2, roughness: 0.45 });
    const topM = new THREE.MeshStandardMaterial({ color: 0xd9a24a, metalness: 0.6, roughness: 0.35, emissive: 0x7a4a08, emissiveIntensity: 0.6 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.74, 0.26, 56), wood); base.position.y = 0.13;
    const lip = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.03, 56), wood2); lip.position.y = 0.275;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.03, 56), topM); top.position.y = 0.3;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.018, 8, 80), new THREE.MeshBasicMaterial({ color: 0xffd44a })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.322;
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), new THREE.MeshBasicMaterial({ map: MAT.glowWarmTex, color: 0xffc040, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.7, depthWrite: false }));
    glow.rotation.x = -Math.PI / 2; glow.position.y = 0.326;
    g.add(base, lip, top, ring, glow); g.visible = false; this.scene.add(g); this._layer(g, 1);
  }
  get ready() { return this.hero.char.ready; }

  // ---------- framing ----------
  setAspect(a) { this.aspect = a; this.cam.aspect = a; this.hcam.aspect = a; this.cam.updateProjectionMatrix(); this.hcam.updateProjectionMatrix(); }
  _dress(o) {                                     // layer + sandal in the right hand, once the GLB is ready
    if (o.dressed || !o.char.ready) return; o.dressed = true;
    this._layer(o.group, o.layer);
    this._holdSandal(o);
  }
  _holdSandal(o) {
    const c = o.char; if (!c.hand) return;
    const m = makeSandalMesh(Profile.d.equip.sandal); m.scale.setScalar(1 / (c.scale || 1)); m.position.set(0, 0.07, 0); m.rotation.set(Math.PI / 2, 0, 0);
    c.hand.add(m); o.held = m; m.traverse(x => x.layers.set(o.layer));
  }
  _heroPlace(cfg) {
    const z = (cfg.fixed || cfg.bust) ? {} : (this.zone || {}), frac = (z.frac || cfg.frac) * ((cfg.plat && !cfg.fixed) ? 0.9 : 1), cy = z.cy || cfg.cy;
    const S = this.S, H = 1.55, base = cfg.plat ? 0.31 : 0, t = Math.tan(cfg.fov * Math.PI / 360), Hv = H / frac, D = Hv / (2 * t);
    let mid = base + H * 0.5, ly = mid + (cy - 0.5) * Hv, y = cfg.yaw, D2 = D, Hv2 = Hv;
    if (cfg.bust) { Hv2 = 2.15 / this.aspect; ly = 1.5 - (0.5 - 0.30) * Hv2; D2 = Hv2 / (2 * t); }      // head + torso close-up: head width ~38% of the frame, head top at 29% of its height
    const hc = this.hcam; hc.fov = cfg.fov; hc.aspect = this.aspect; hc.updateProjectionMatrix();
    hc.position.set(S.x + Math.sin(y) * D2, ly + (cfg.camUp || 0), S.z + Math.cos(y) * D2); hc.lookAt(S.x, ly, S.z); hc.updateMatrixWorld();
    const g = this.hero.group; g.position.set(S.x, base, S.z); this._turn = y + cfg.turn;
    this.platform.position.set(S.x, 0, S.z);
    // menu-only lights: warm key from the front-left above, cool rim from behind
    const fx = Math.sin(y), fz = Math.cos(y), rx = Math.cos(y), rz = -Math.sin(y);
    this.key.position.set(S.x + fx * 2.4 + rx * -1.4, base + 3.0, S.z + fz * 2.4 + rz * -1.4); this.key.target.position.set(S.x, base + 0.9, S.z);
    this.rim.position.set(S.x - fx * 1.6 + rx * 1.3, base + 1.9, S.z - fz * 1.6 + rz * 1.3);
    this.key.target.updateMatrixWorld();
  }
  _bgCam(v) { const c = this.cam; c.fov = v.fov; c.aspect = this.aspect; c.updateProjectionMatrix(); c.position.set(...v.pos); c.lookAt(...v.look); c.updateMatrixWorld(); return c; }

  // switch screen: hero / platform visibility + framing
  setScreen(name) {
    this.screen = name; const v = MVIEWS[name];
    this.hero.group.visible = !!v.hero; this.platform.visible = !!(v.hero && v.hero.plat);
    if (v.hero) this._heroPlace(v.hero);
    this.key.intensity = v.hero ? 2.4 : 0; this.rim.intensity = v.hero ? 1.1 : 0;
    const pv = name === 'game'; [this.A, this.B].forEach(p => { if (p) p.group.visible = pv; });
    if (pv) this._ensurePreview();
  }

  // render the real room from this screen's backdrop camera into a 2D canvas
  captureBg(name, canvas) {
    const r = this.r, v = MVIEWS[name].bg, cam = this._bgCam(v), el = r.domElement;
    r.setScissorTest(false); r.setViewport(0, 0, el.clientWidth, el.clientHeight);
    r.render(this.scene, cam);
    const ctx = canvas.getContext('2d'); ctx.drawImage(el, 0, 0, canvas.width, canvas.height);
  }

  // the real diwaniya room framed 16:9 for the landscape loading screen (returns a JPEG data URL)
  captureLand() {
    const r = this.r, el = r.domElement, pr = r.getPixelRatio(), v = MVIEWS.match.bg, cam = this.cam;
    let w = Math.floor(Math.min(el.clientWidth, el.clientHeight * 16 / 9, 960)), h = Math.floor(w * 9 / 16); if (w < 64 || h < 36) return null;
    const hv = this.hero.group.visible, pv = this.platform.visible; this.hero.group.visible = false; this.platform.visible = false;
    cam.fov = v.fov; cam.aspect = 16 / 9; cam.updateProjectionMatrix(); cam.position.set(...v.pos); cam.lookAt(...v.look); cam.updateMatrixWorld();
    r.setScissorTest(true); r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h); r.render(this.scene, cam);
    const out = document.createElement('canvas'); out.width = Math.round(w * pr); out.height = Math.round(h * pr);
    out.getContext('2d').drawImage(el, 0, el.height - out.height, out.width, out.height, 0, 0, out.width, out.height);
    r.setScissorTest(false); r.setViewport(0, 0, el.clientWidth, el.clientHeight);
    cam.aspect = this.aspect; cam.updateProjectionMatrix(); this.hero.group.visible = hv; this.platform.visible = pv;
    let url = null; try { url = out.toDataURL('image/jpeg', 0.82); } catch (e) { }
    return url;
  }

  // ---------- one frame ----------
  frame(dt) {
    this.t += dt; const r = this.r, W = r.domElement.clientWidth, Hh = r.domElement.clientHeight;
    if (W < 4 || Hh < 4) return;
    if (Math.abs(W / Hh - this.aspect) > 1e-3) { this.setAspect(W / Hh); this.setScreen(this.screen); }
    const h = this.hero; this._dress(h);
    const pz = MVIEWS[this.screen].hero && MVIEWS[this.screen].hero.pose, c = h.char;
    if (pz && c.ready) {                       // held pose: a frozen frame of the pitch wind-up (sandal raised beside the head) with a gentle breathing sway
      if (c.seqKey !== pz.key) c.playSequence([{ key: pz.key, t0: pz.t, t1: 99, rate: 0 }]);
      if (c.seq) c.seq.c = pz.t + Math.sin(this.t * 1.7) * pz.amp;
    } else if (c.seq && c.seq.steps[0].rate === 0 && c.seq.steps[0].t1 === 99) c.revive();
    h.char.update(dt, { speed: 0, turnRate: 0 });
    h.group.rotation.y = (this._turn || 0) + Math.sin(this.t * 0.7) * 0.05;
    if (this.screen === 'game' && this.A) {
      this._stepPreview(dt);
      this._renderPreview();
      return;
    }
    // hero pass: transparent clear, layer 1 only
    const sc = this.scene, bg = sc.background; sc.background = null;
    r.setScissorTest(false); r.setViewport(0, 0, W, Hh); r.setClearColor(0x000000, 0);
    if (MVIEWS[this.screen].hero) r.render(sc, this.hcam); else r.clear();
    sc.background = bg;
  }

  // ---------- capture portraits (head / body / running) for the profile, the slots and the tip panel ----------
  _snap(cam, w, h) {
    const r = this.r, el = r.domElement, sc = this.scene, bg = sc.background, pr = r.getPixelRatio(); sc.background = null;
    r.setScissorTest(true); r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h); r.setClearColor(0x000000, 0); r.clear();
    r.render(sc, cam);
    const out = document.createElement('canvas'); out.width = Math.round(w * pr); out.height = Math.round(h * pr);
    out.getContext('2d').drawImage(el, 0, el.height - out.height, out.width, out.height, 0, 0, out.width, out.height);
    r.setScissorTest(false); r.setViewport(0, 0, el.clientWidth, el.clientHeight); sc.background = bg;
    return out;
  }
  _portrait(kind) {
    const h = this.hero, g = h.group, S = this.S, was = { v: g.visible, p: g.position.clone(), r: g.rotation.y };
    const pk = this.platform.visible; this.platform.visible = false;
    g.visible = true; g.position.set(S.x, 0, S.z); g.rotation.y = 0; const c = h.char;
    let w, hh, cam = this.hcam, fov, D, ly, size;
    if (kind === 'head') { fov = 26; D = 1.85; ly = 1.3; w = hh = 150; }
    else if (kind === 'run') { fov = 30; D = 3.1; ly = 0.78; w = 190; hh = 190; g.rotation.y = -0.65; c.playSequence([{ key: 'run', t0: 0.3, t1: 99, rate: 0 }]); }
    else { fov = 30; D = 4.2; ly = 0.8; w = 200; hh = 270; g.rotation.y = -0.2; }
    cam.fov = fov; cam.aspect = w / hh; cam.updateProjectionMatrix(); cam.position.set(S.x, ly, S.z + D); cam.lookAt(S.x, ly, S.z); cam.updateMatrixWorld();
    for (let i = 0; i < 12; i++) c.update(0.05, { speed: 0, turnRate: 0 });      // let the pose blend fully settle
    this.key.intensity = 2.6; this.rim.intensity = 1.2;
    this.key.position.set(S.x - 1.2, 2.8, S.z + 2.4); this.key.target.position.set(S.x, 0.9, S.z); this.key.target.updateMatrixWorld(); this.rim.position.set(S.x + 1.3, 1.9, S.z - 1.2);
    const cv = this._snap(cam, w, hh), url = cv.toDataURL('image/png');
    if (kind === 'run') { c.revive(); for (let i = 0; i < 12; i++) c.update(0.05, { speed: 0, turnRate: 0 }); }
    g.visible = was.v; g.position.copy(was.p); g.rotation.y = was.r; this.platform.visible = pk;
    cam.aspect = this.aspect; cam.updateProjectionMatrix();
    return url;
  }
  makeArt() {
    if (this.art || !this.ready) return this.art;
    this._dress(this.hero);
    this.art = { head: this._portrait('head'), body: this._portrait('body'), run: this._portrait('run') };
    this.setScreen(this.screen);
    return this.art;
  }

  // ---------- game-selection preview: the real throw / dodge / hit loop with two GLB characters ----------
  _ensurePreview() {
    if (this.A) return;
    this.A = this._mk(2, { char: 'grandma' }); this.B = this._mk(2); this.A.char.onModel = this.B.char.onModel = () => { if (this.A) this.A.dressed = false; };
    Cosmetics.applyLook(this.A.char, Cosmetics.botLook(0)); Cosmetics.applyLook(this.B.char, Profile.d.equip);
    this.A.group.visible = this.B.group.visible = true;
    this.pc = 0; this.pt = 0; this._resetPreview();
  }
  _resetPreview() {
    const A = this.A, B = this.B; if (!A) return;
    [A, B].forEach(o => { o.char.revive(); o.dressed = false; });
    A.group.position.set(MPREV.A[0], 0, MPREV.A[1]); B.group.position.set(MPREV.B[0], 0, MPREV.B[1]);
    A.group.rotation.y = Math.atan2(B.group.position.x - A.group.position.x, B.group.position.z - A.group.position.z);
    B.group.rotation.y = A.group.rotation.y + Math.PI;
    if (this.fly) { this.scene.remove(this.fly.mesh); this.fly = null; }
    this._thrown = false; this._dodged = false; this._hitDone = false; this.pt = 0;
    if (A.held && A.held.parent) A.held.parent.remove(A.held);
    A.held = null; if (A.char.ready) { this._holdSandal(A); }
    A.char.onEvent = n => { if (n === 'release') this._previewRelease(); };
    this._throwStarted = false;
  }
  _previewRelease() {
    const A = this.A, B = this.B; if (!A.held) return;
    const m = A.held, wp = new THREE.Vector3(); m.getWorldPosition(wp); const wq = new THREE.Quaternion(); m.getWorldQuaternion(wq);
    A.held.parent.remove(A.held); A.held = null; m.scale.setScalar(1); m.position.copy(wp); m.quaternion.copy(wq); this.scene.add(m); m.traverse(x => x.layers.set(2));
    const tgt = new THREE.Vector3(B.group.position.x, COMBAT.aimY, B.group.position.z), d = tgt.clone().sub(wp), hz = Math.hypot(d.x, d.z), tf = Math.max(0.12, hz / COMBAT.throwSpeed);
    this.fly = { mesh: m, pos: wp.clone(), vel: new THREE.Vector3(d.x / tf, (d.y + 0.5 * COMBAT.gravity * tf * tf) / tf, d.z / tf), tf, age: 0 };
    this._thrown = true;
  }
  _stepPreview(dt) {
    const A = this.A, B = this.B;
    if (!A.char.ready || !B.char.ready) return;
    this._layer(A.group, 2); this._layer(B.group, 2);                 // (cheap; also covers late-loaded children)
    if (!A.dressed) { A.dressed = true; if (!A.held) this._holdSandal(A); }
    A.char.update(dt, { speed: 0, turnRate: 0 }); B.char.update(dt, { speed: 0, turnRate: 0 });
    this.pt += dt;
    if (!this._throwStarted && this.pt > 0.7) {
      this._throwStarted = true;
      A.char.playSequence([{ key: 'throw', t0: THROW_SEQ.t0, t1: THROW_SEQ.t1, rate: THROW_SEQ.rate }], [{ step: 0, at: A.char.cal.releaseT || 1.58, name: 'release' }]);
    }
    const f = this.fly;
    if (f) {
      f.age += dt; f.vel.y -= COMBAT.gravity * dt; f.pos.addScaledVector(f.vel, dt); f.mesh.position.copy(f.pos); f.mesh.rotation.y += 16 * dt; f.mesh.rotation.x += 3 * dt;
      const dodge = this.pc % 2 === 0;
      if (dodge && !this._dodged && f.age > f.tf - 0.34) { this._dodged = true; B.char.startDodge(); }
      if (f.age >= f.tf) {
        if (!dodge && !this._hitDone) { this._hitDone = true; B.char.playSequence(hitLight()); }
        if (f.pos.y < 0.03 || f.age > f.tf + (dodge ? 0.35 : 0.02)) { this.scene.remove(f.mesh); this.fly = null; }
      }
    }
    if (this.pt > MPREV.period) { this.pc++; this._resetPreview(); }
  }
  // draws room + preview characters into (0,0,w,h) of the GL canvas and copies that block into the card canvas
  _renderPreview() {
    const r = this.r, el = r.domElement, cv = this.cardCanvas; if (!cv) return;
    const box = this.cardBox; if (!box || box.w < 8 || box.h < 8) return;
    const pr = r.getPixelRatio(), w = Math.min(box.w, el.clientWidth), h = Math.min(box.h, el.clientHeight), pc = this.pcam;
    pc.aspect = w / h; pc.updateProjectionMatrix();
    const D = Math.max(3.4, MPREV.span / (Math.tan(MPREV.fov * Math.PI / 360) * pc.aspect));   // fit the pair in the card's width
    pc.position.set(MPREV.look[0] + D, MPREV.camY, MPREV.look[2] + 0.5); pc.lookAt(...MPREV.look); pc.updateMatrixWorld();
    r.setScissorTest(true); r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h); r.setClearColor(0x1a120d, 1);
    r.render(this.scene, pc);
    const bw = Math.round(w * pr), bh = Math.round(h * pr);
    if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }
    cv.getContext('2d').drawImage(el, 0, el.height - bh, bw, bh, 0, 0, bw, bh);
    r.setScissorTest(false); r.setViewport(0, 0, el.clientWidth, el.clientHeight);
  }
}
window.__mviews = MVIEWS;
