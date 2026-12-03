/* ===== 08b Celebration: real-time 3D victory scene inside the EXISTING diwaniya =====
   The celebration is the live diwaniya scene seen from a dedicated camera (TV wall behind, pool table left, sofas/plants right,
   exactly the room the game is played in). Gameplay characters are hidden and fresh instances of the approved GLB character are
   posed for the podium: winner front-centre looping Hip_Hop_Dance_2, one loser per eliminated participant behind him looping
   Head_Hold_in_Pain (the GLB has no crying clip) with per-character timing. Golden spotlight, confetti, DOM nameplates + banner. */
const CEL = {
  W: { x: 1.2, z: -1.3 },                                  // winner spot (open floor in front of the TV wall, right of the pool table)
  camPos: [-2.9, 1.2, -2.5], camLook: [3.0, 0.98, -1.0], fov: 42,
  pain: { entry: 0.43, end: 2.3 },                         // loop window of Head_Hold_in_Pain with the smallest pose pop (measured)
  slots: [[3.2, -0.9], [2.4, 2.1], [3.4, 3.9], [5.0, 2.5], [5.0, 0.15], [5.0, 4.4]],   // loser spots relative to the winner (x depth, z side)
  nameY: 1.72, nameYL: 1.62                                            // nameplate anchor height (m)
};

class CelebrationScene {
  constructor(scene) {
    this.scene = scene; this.active = false; this.t = 0; this.chars = []; this.hidden = [];
    this.camera = new THREE.PerspectiveCamera(CEL.fov, 16 / 9, 0.05, 60);
    this.root = new THREE.Group(); this.root.visible = false; scene.add(this.root);
    // golden key light (kept in the scene at intensity 0 so shader programs never change when the celebration starts)
    const sp = this.spot = new THREE.SpotLight(0xffc860, 0, 12, 0.55, 0.7, 1.1);
    sp.position.set(CEL.W.x - 0.8, 3.2, CEL.W.z + 0.6); sp.target.position.set(CEL.W.x, 0.9, CEL.W.z); scene.add(sp, sp.target);
    this._buildSpot(); this._buildConfetti();
  }
  _buildSpot() {
    const W = CEL.W;
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 1.7, 3.3, 28, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    cone.position.set(W.x - 0.1, 1.65, W.z); this.root.add(cone); this.cone = cone;
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.4), new THREE.MeshBasicMaterial({ map: MAT.glowWarmTex, color: 0xffcc66, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.55, depthWrite: false }));
    pool.rotation.x = -Math.PI / 2; pool.position.set(W.x, 0.03, W.z); this.root.add(pool); this.pool = pool;
  }
  _buildConfetti() {
    const N = this.N = 110, pos = new Float32Array(N * 12), col = new Float32Array(N * 12), idx = [];
    const cols = [[1, 0.78, 0.25], [1, 0.9, 0.65], [0.85, 0.35, 0.15], [0.8, 0.12, 0.2], [0.3, 0.6, 1], [1, 0.95, 0.85], [0.95, 0.35, 0.65]];
    this.cf = []; for (let i = 0; i < N; i++) {
      const c = cols[i % cols.length]; for (let v = 0; v < 4; v++) col.set(c, i * 12 + v * 3);
      idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
      this.cf.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0, vr: 0, s: 0.05 + Math.random() * 0.05, ph: Math.random() * 6 });
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx);
    this.cfGeo = geo; this.cfMesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); this.cfMesh.frustumCulled = false; this.root.add(this.cfMesh);
    this.cf.forEach(p => this._resetConfetti(p, true));
  }
  _resetConfetti(p, spread) {
    const W = CEL.W;
    p.x = W.x - 2.2 + Math.random() * 6; p.z = W.z - 3.4 + Math.random() * 6.8; p.y = spread ? Math.random() * 3.1 : 3.1 + Math.random() * 0.4;
    p.vx = (Math.random() - 0.5) * 0.4; p.vy = -(0.55 + Math.random() * 0.7); p.vz = (Math.random() - 0.5) * 0.4; p.r = Math.random() * 6; p.vr = (Math.random() - 0.5) * 9;
  }
  _stepConfetti(dt) {
    const a = this.cfGeo.attributes.position.array;
    this.cf.forEach((p, i) => {
      p.x += (p.vx + Math.sin(this.t * 1.6 + p.ph) * 0.3) * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.vr * dt;
      if (p.y < 0.02) this._resetConfetti(p, false);
      const c = Math.cos(p.r) * p.s, s = Math.sin(p.r) * p.s, k = p.s * 0.55, o = i * 12;
      a[o] = p.x - c; a[o + 1] = p.y - s * 0.3 - k; a[o + 2] = p.z - s; a[o + 3] = p.x + c; a[o + 4] = p.y + s * 0.3 - k; a[o + 5] = p.z + s;
      a[o + 6] = p.x + c; a[o + 7] = p.y + s * 0.3 + k; a[o + 8] = p.z + s; a[o + 9] = p.x - c; a[o + 10] = p.y - s * 0.3 + k; a[o + 11] = p.z - s;
    });
    this.cfGeo.attributes.position.needsUpdate = true;
  }

  // ---------- characters ----------
  _char(i, look) {
    if (!this.chars[i]) {
      const group = new THREE.Group(), char = createCharacter(look); group.add(char.root);
      const blob = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), new THREE.MeshBasicMaterial({ map: softShadowTex(), transparent: true, depthWrite: false, opacity: 0.85 }));
      blob.rotation.x = -Math.PI / 2; blob.position.y = 0.03; group.add(blob);
      this.root.add(group); this.chars[i] = { group, char };
    }
    return this.chars[i];
  }
  // info: { winner: name, losers: [names], hide: [objects to hide while the celebration is up], host: DOM element for the nameplates }
  show(info) {
    const W = CEL.W, n = info.losers.length;
    this.active = true; this.t = 0; this.root.visible = true; this.spot.intensity = 2.2;
    this.hidden = (info.hide || []).map(o => ({ o, v: o.visible })); this.hidden.forEach(h => { h.o.visible = false; });
    const LK = info.looks || {}, w = this._char(0, LK[info.winner]); w.group.visible = true; w.group.position.set(W.x, 0, W.z); w.group.rotation.y = Math.atan2(CEL.camPos[0] - W.x, CEL.camPos[2] - W.z) - 0.1;   // faces the camera (-x), a touch turned for life
    w.char.revive(); Cosmetics.applyLook(w.char, LK[info.winner]); w.char.victory(true); Cosmetics.soot(w.char, false);
    for (let i = 1; i < this.chars.length; i++) this.chars[i].group.visible = false;
    const slots = n === 1 ? [CEL.slots[0]] : n === 2 ? [CEL.slots[0], CEL.slots[1]] : CEL.slots;
    this.losers = [];
    for (let i = 0; i < n && i < 6; i++) {
      const l = this._char(i + 1, LK[info.losers[i]]), [dx, dz] = slots[i];
      l.group.visible = true; l.group.position.set(W.x + dx, 0, W.z + dz); l.group.rotation.y = Math.atan2(CEL.camPos[0] - l.group.position.x, CEL.camPos[2] - l.group.position.z) + (i % 2 ? 0.1 : -0.08);
      l.char.revive(); Cosmetics.applyLook(l.char, LK[info.losers[i]]); Cosmetics.soot(l.char, false); this._startPain(l, i); this.losers.push(l);
    }
    // nameplates (DOM, projected every frame)
    this.host = info.host; this.labels = [];
    if (this.host) {
      this.host.innerHTML = '';
      const mk = (cls, name, grp) => { const el = document.createElement('div'); el.className = 'np ' + cls; el.innerHTML = cls === 'champ' ? '<svg class="cr" viewBox="0 0 60 30"><path d="M6 26 L10 6 L21 16 L30 2 L39 16 L50 6 L54 26 Z" fill="#ffd45a" stroke="#fff0b0" stroke-width="2"/></svg><span class="lf l"></span><span class="lf r"></span><b></b>' : '<b></b>'; el.querySelector('b').textContent = name; this.host.appendChild(el); this.labels.push({ el, grp, win: cls === 'champ' }); };
      mk('champ', info.winner, w.group); this.losers.forEach((l, i) => mk('lose', info.losers[i], l.group));
    }
    this.cf.forEach(p => this._resetConfetti(p, true));
    this._asp = 0; this.update(0.001);
  }
  _startPain(l, i) {
    const c = l.char; if (c.mode === 'fallback' || c.failed) return;      // procedural fallback has no such clip: stand still, never substitute
    if (i % 2 === 1) {        // every other loser throws a tantrum on the floor
      c.playSequence([{ key: 'tantrum', t0: 0, t1: 5.9, rate: 1 + i * 0.04 }, { key: 'tantrum', t0: 2.1, t1: 5.9, rate: 1 + i * 0.04, loop: true }]); return;
    }
    const rate = 0.88 + ((i * 37) % 11) / 11 * 0.26, off = (i * 0.61) % (CEL.pain.end - CEL.pain.entry);
    c.playSequence([{ key: 'pain', t0: CEL.pain.entry + off, t1: CEL.pain.end, rate }, { key: 'pain', t0: CEL.pain.entry, t1: CEL.pain.end, rate, loop: true }]);
  }
  hide() {
    if (!this.active) return; this.active = false; this.root.visible = false; this.spot.intensity = 0;
    this.hidden.forEach(h => { h.o.visible = h.v; }); this.hidden = [];
    if (this.host) this.host.innerHTML = ''; this.labels = [];
  }
  resize(aspect) { if (this._asp !== aspect) { this._asp = aspect; this.camera.aspect = aspect; this.camera.fov = aspect > 1 ? CEL.fov : 56; this.camera.updateProjectionMatrix(); } }

  update(dt, vw, vh) {
    this.t += dt; const t = this.t, W = CEL.W;
    this.chars.forEach(c => { if (c.group.visible) c.char.update(dt, { speed: 0, turnRate: 0 }); });
    this.pool.material.opacity = 0.55 + Math.sin(t * 3) * 0.06; this.cone.material.opacity = 0.07 + Math.sin(t * 2.2) * 0.012;
    this._stepConfetti(dt);
    // slow cinematic push-in / sway
    const k = Math.min(1, t / 1.4), e = 1 - (1 - k) * (1 - k);
    const P = CEL.camPos, L = CEL.camLook, dx = L[0] - P[0], dz = L[2] - P[2], dl = Math.hypot(dx, dz), back = (1 - e) * 0.9;
    this.camera.position.set(P[0] - dx / dl * back - dz / dl * Math.sin(t * 0.35) * 0.16, P[1], P[2] - dz / dl * back + dx / dl * Math.sin(t * 0.35) * 0.16);
    this.camera.lookAt(L[0], L[1], L[2]);
    // project the nameplates
    if (this.labels && this.labels.length && vw) {
      this.camera.updateMatrixWorld(); const v = new THREE.Vector3();
      this.labels.forEach(l => { v.set(l.grp.position.x, l.win ? CEL.nameY : CEL.nameYL, l.grp.position.z).project(this.camera); l.el.style.transform = 'translate(' + ((v.x * 0.5 + 0.5) * vw).toFixed(1) + 'px,' + ((-v.y * 0.5 + 0.5) * vh).toFixed(1) + 'px) translate(-50%,-100%)'; });
    }
  }
}
