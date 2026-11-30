/* ===== 08c GLBCharacter: the approved Meshy/Mixamo "Little Gulf Gentleman" driven by a clip state machine =====
   Interface (same as KuwaitiBoy):  root, update(dt, { speed, turnRate }).
   Clip table below maps gameplay actions onto the EXACT clip names inside the GLB.
   Locomotion (idle/walk/run) is speed-driven; everything else is a timed "sequence" of clip segments with events
   (e.g. the sandal-release frame), so combat code never touches animation internals.
   Foot-slide control: clip ground speeds are measured from the foot bones at load, the gait phase is driven by the
   controller's real ground speed, and every clip's Hips x/z is pinned to the standing position (gameplay owns movement). */
const SANDAL_CHARACTER_PARTS = [0, 1, 2, 3].map(i => 'assets/sandal_character.b64.' + i + '.txt');
const GLB_TARGET_HEIGHT = 1.55;   // same height as the previous character / collision capsule => camera & capsule unchanged
const GLB_CLIPS = {              // logical key -> exact clip name inside the GLB
  walk: 'walking_2_inplace', run: 'Running', dance: 'Hip_Hop_Dance_2',
  throw: 'baseball_pitching', hit: 'Hit_Reaction_1', fall: 'falling_down', arise: 'Arise',
  ko: 'Knock_Down', pain: 'Head_Hold_in_Pain'
};
// Dodge crouch: none of the crouch clips in the GLB is a stationary duck (they are armed crouch-walks with sideways steps),
// so the dodge is a procedural squat layered on the standing pose, with ankles re-planted on the floor.
const DODGE_DUR = 0.6, DODGE_POSE = [['UpLeg', -1.5], ['Leg', 2.7], ['Foot', -1.2], ['Spine', 0.275], ['Spine1', 0.275], ['Neck', -0.4]];
// Pitch timing (clip seconds): start part-way into the wind-up, speed up, release at the hand's peak speed
const THROW_SEQ = { t0: 0.7, t1: 2.3, rate: 2.1 };
const GLB_ROOT_REF = { x: 0.0, z: 0.09 };   // standing hips x/z (model units) every clip is pinned to

// ---- shared, one-time source (download + decode + parse + root-motion pin) ----
const GLBSource = {
  _p: null, progress: 0,
  get() {
    if (this._p) return this._p;
    const done = SANDAL_CHARACTER_PARTS.map(() => 0);
    this._p = Promise.all(SANDAL_CHARACTER_PARTS.map((u, i) => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.text(); }).then(t => { done[i] = 1; this.progress = done.reduce((a, b) => a + b, 0) / done.length; return t; })))
      .then(texts => {
        let total = 0; texts.forEach(t => total += (t.length / 4) * 3 - (t.endsWith('==') ? 2 : t.endsWith('=') ? 1 : 0));
        const bytes = new Uint8Array(total); let o = 0;
        texts.forEach(t => { for (let i = 0; i < t.length; i += 262144) { const bin = atob(t.slice(i, i + 262144)); for (let k = 0; k < bin.length; k++) bytes[o++] = bin.charCodeAt(k); } });
        texts.length = 0;
        return new Promise((res, rej) => new THREE.GLTFLoader().parse(bytes.buffer, '', res, rej));
      }).then(gltf => {
        gltf.animations.forEach(c => c.tracks.forEach(t => {   // pin Hips x/z of every clip to the standing position, keep vertical motion
          if (/Hips\.position$/.test(t.name)) { const v = t.values; for (let i = 0; i < v.length; i += 3) { v[i] = GLB_ROOT_REF.x; v[i + 2] = GLB_ROOT_REF.z; } }
        }));
        this.gltf = gltf;
        let sk = null; gltf.scene.traverse(o => { if (o.isSkinnedMesh) sk = o; });
        const m = sk.material; m.envMapIntensity = 0.45;     // original textures untouched; only reflection strength tuned to the room
        ['map', 'normalMap', 'metalnessMap', 'roughnessMap'].forEach(k => { if (m[k]) m[k].anisotropy = 4; });
        if (m.map) m.map.encoding = THREE.LinearEncoding;    // the scene renders in linear output like all other room textures
        m.needsUpdate = true;
        sk.geometry.computeBoundingBox();
        gltf.userData.scale = GLB_TARGET_HEIGHT / (sk.geometry.boundingBox.max.y - sk.geometry.boundingBox.min.y);
        return gltf;
      });
    return this._p;
  },
  cal: null
};

class GLBCharacter {
  constructor(opts) {
    this.opts = opts || {};
    this.root = new THREE.Group(); this.root.name = 'GLBCharacter';
    this.ready = false; this.failed = false; this.mode = 'loading';
    this.fallback = null; this.cal = {};
    this._t = 0; this._phase = 0; this._move = 0; this._runB = 0;
    this._w = {}; this._ov = []; this.seq = null; this.victoryOn = false; this.onEvent = null; this.onSeqEnd = null;
    this.dodgeAmt = 0;            // 0..1 how crouched the body is right now (combat reads it for the hitbox)
    this.dodgeT = -1;             // seconds into the dodge, -1 = not dodging
    this.onDodgeEnd = null;
    this._holdPose = null;        // final pose kept after a non-looping final sequence (e.g. knocked out)
    GLBSource.get().then(g => { if (this.failed) return; try { this._setup(g); } catch (e) { this._fail(e); } }).catch(e => this._fail(e));
  }
  get progress() { return GLBSource.progress; }

  _fail(e) {
    if (this.ready) return;
    console.warn('GLB character unavailable, using procedural fallback', e);
    this.failed = true; this.mode = 'fallback';
    this.fallback = new KuwaitiBoy(); this.root.add(this.fallback.root); this.ready = true;
  }

  _setup(gltf) {
    const model = THREE.SkeletonUtils.clone(gltf.scene), byName = {};
    let skinned = null;
    model.traverse(o => { if (o.isSkinnedMesh) skinned = o; if (o.isBone) byName[o.name.replace('mixamorig', '').replace(':', '')] = o; });
    skinned.frustumCulled = false;
    const s = this.scale = gltf.userData.scale;
    this.holder = new THREE.Group(); this.holder.scale.setScalar(s); this.holder.add(model); this.root.add(this.holder);
    this.bones = byName; this.skinned = skinned; this.model = model;
    const clips = {}; gltf.animations.forEach(c => clips[c.name] = c);
    this.clipNames = gltf.animations.map(c => c.name);
    this.mixer = new THREE.AnimationMixer(model);
    const A = this.act = {}; this.dur = {};
    const mk = (key, clip) => { const a = this.mixer.clipAction(clip); a.setLoop(THREE.LoopRepeat, Infinity); a.clampWhenFinished = true; a.enabled = true; a.setEffectiveWeight(0); a.timeScale = 0; a.play(); A[key] = a; this._w[key] = 0; this.dur[key] = clip.duration; };
    for (const k in GLB_CLIPS) { if (!clips[GLB_CLIPS[k]]) throw new Error('missing clip ' + GLB_CLIPS[k]); mk(k, clips[GLB_CLIPS[k]]); }
    mk('idle', clips.falling_down.clone());     // TEMP idle: frame 0 of falling_down = clean standing pose (no Idle clip in the GLB)
    this._w.idle = 1;
    this.sp = this.bones.Spine2 || this.bones.Spine1; this.rArm = this.bones.RightArm; this.hand = this.bones.RightHand;
    if (GLBSource.cal) this.cal = GLBSource.cal; else { this._calibrate(); GLBSource.cal = this.cal; }
    this._applyWeights(0, true);
    this.ready = true; this.mode = 'glb';
  }

  // ---- pose evaluation helpers (calibration + every frame) ----
  _eval(weights, times) {
    for (const k in this.act) { this.act[k].setEffectiveWeight(weights[k] || 0); if (times[k] !== undefined) this.act[k].time = times[k]; }
    this.mixer.update(0); this.model.updateMatrixWorld(true);
  }
  _foot(side, out) { this.bones[side + 'Foot'].getWorldPosition(out); this.holder.worldToLocal(out); return out.multiplyScalar(this.scale); }
  handLocal(out) { this.hand.getWorldPosition(out); this.holder.worldToLocal(out); return out.multiplyScalar(this.scale); }

  _calibrate() {
    const L = new THREE.Vector3(), R = new THREE.Vector3(), N = 60, cal = this.cal = {};
    this.root.updateMatrixWorld(true);
    const sample = (key) => { const S = [], d = this.dur[key]; for (let i = 0; i < N; i++) { const t = d * i / N; this._eval({ [key]: 1 }, { [key]: t }); this._foot('Left', L); this._foot('Right', R); S.push({ t, yL: L.y, zL: L.z, yR: R.y, zR: R.z }); } return S; };
    const stats = (S, key) => {
      const dt = this.dur[key] / N, sp = []; let ymin = 1e9; S.forEach(p => ymin = Math.min(ymin, p.yL, p.yR));
      for (let i = 0; i < N; i++) { const a = S[i], b = S[(i + 1) % N], useL = a.yL < a.yR, ya = useL ? a.yL : a.yR, yb = useL ? b.yL : b.yR;
        if (ya - ymin < 0.045 && yb - ymin < 0.045) sp.push(-((useL ? b.zL - a.zL : b.zR - a.zR)) / dt); }
      sp.sort((p, q) => p - q);
      let zmax = -1e9, tmax = 0; S.forEach(p => { if (p.zL > zmax) { zmax = p.zL; tmax = p.t; } });
      return { speed: sp.length ? sp[sp.length >> 1] : 1, phase0: tmax / this.dur[key], ymin };
    };
    cal.walk = stats(sample('walk'), 'walk'); cal.run = stats(sample('run'), 'run');
    cal.walk.stride = cal.walk.speed * this.dur.walk; cal.run.stride = cal.run.speed * this.dur.run;
    // floor: lowest skinned vertex per clip => per-clip vertical offset so every pose rests exactly on y = 0
    const pos = this.skinned.geometry.attributes.position, v = new THREE.Vector3(), idx = [];
    for (let i = 0; i < pos.count; i++) if (pos.getY(i) < 0.32 || i % 7 === 0) idx.push(i);
    const lowest = (k, n) => { let mn = 1e9; for (let f = 0; f < n; f++) { this._eval({ [k]: 1 }, { [k]: k === 'idle' ? 0 : this.dur[k] * f / Math.max(1, n - 1) }); this.skinned.skeleton.update();
      for (let q = 0; q < idx.length; q++) { v.fromBufferAttribute(pos, idx[q]); this.skinned.boneTransform(idx[q], v); v.applyMatrix4(this.skinned.matrixWorld); if (v.y < mn) mn = v.y; } } return -mn; };
    this.holder.position.y = 0; this.root.updateMatrixWorld(true);
    const base = this.root.getWorldPosition(new THREE.Vector3()).y, fl = cal.floor = {};
    for (const k in this.act) fl[k] = lowest(k, k === 'idle' ? 1 : (this.dur[k] < 1.5 ? 8 : 12)) + base;
    // sandal release: first moment the throwing hand is at its furthest forward reach after the wind-up
    const H = new THREE.Vector3(), hs = [], M = 200, d = this.dur.throw;
    for (let i = 0; i <= M; i++) { const t = d * i / M; this._eval({ throw: 1 }, { throw: t }); this.handLocal(H); hs.push({ t, x: H.x, y: H.y, z: H.z }); }
    cal.handTrack = hs;
    let best = 0, bt = 1.58;
    for (let i = 1; i < hs.length; i++) { const dtt = hs[i].t - hs[i - 1].t, sp = Math.hypot(hs[i].x - hs[i - 1].x, hs[i].y - hs[i - 1].y, hs[i].z - hs[i - 1].z) / dtt; if (hs[i].t > THROW_SEQ.t0 + 0.3 && sp > best) { best = sp; bt = hs[i].t; } }
    cal.releaseT = bt - 0.03; cal.releaseSpeed = best;
    // crouch table: root shift (root space) that keeps the ankles planted for dodge amount 0..1
    this._eval({ idle: 1 }, { idle: 0 }); this.holder.position.set(0, 0, 0); this.root.updateMatrixWorld(true); this.model.updateMatrixWorld(true);
    const ank = () => { const a1 = new THREE.Vector3(), b1 = new THREE.Vector3(); this.bones.LeftFoot.getWorldPosition(a1); this.bones.RightFoot.getWorldPosition(b1); return this.root.worldToLocal(a1.add(b1).multiplyScalar(0.5)); };
    const F0 = ank(); cal.crouchShift = [];
    for (let i = 0; i <= 10; i++) {
      const a2 = i / 10; this._ov = [];
      DODGE_POSE.forEach(([n, x]) => { const b2 = this._crouchBone(n); b2.forEach(bn => { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(x * a2, 0, 0)); bn.quaternion.multiply(q); this._ov.push({ bone: bn, q }); }); });
      this.model.updateMatrixWorld(true); const F1 = ank(); cal.crouchShift.push(F0.clone().sub(F1));
      this._ov.forEach(o => o.bone.quaternion.multiply(o.q.invert())); this._ov = [];
    }
    this.model.updateMatrixWorld(true);
  }

  _tickDodge(dt) {
    if (this.dodgeT < 0) { this.dodgeAmt = 0; return false; }
    this.dodgeT += dt; this.dodgeAmt = ssm(0, 0.14, this.dodgeT) * (1 - ssm(0.42, DODGE_DUR, this.dodgeT));
    if (this.dodgeT >= DODGE_DUR) { this.dodgeT = -1; this.dodgeAmt = 0; if (this.onDodgeEnd) this.onDodgeEnd(this); }
    return true;
  }
  _crouchBone(n) { return n === 'UpLeg' || n === 'Leg' || n === 'Foot' ? [this.bones['Left' + n], this.bones['Right' + n]] : [this.bones[n]]; }
  startDodge() { if (this.dodgeT >= 0 || this.seq) return false; this.dodgeT = 0; return true; }
  get dodging() { return this.dodgeT >= 0; }

  // ---------------- sequences ----------------
  // steps: [{ key, t0, t1, rate, hold, loop }]  events: [{ step, at(clip time), name }]
  playSequence(steps, events, opts) {
    this.victoryOn = false;
    this.seq = { steps, ev: events || [], i: 0, c: steps[0].t0, hold: 0, fired: {}, opts: opts || {}, done: false };
    this.mode = this.mode === 'fallback' ? this.mode : 'seq';
  }
  get busy() { return !!this.seq && !this.seq.done; }
  get seqKey() { return this.seq && !this.seq.done ? this.seq.steps[this.seq.i].key : null; }
  stopSequence() { this.seq = null; }
  victory(on) { this.victoryOn = on !== false; if (this.victoryOn) this.seq = null; }
  revive() { this.seq = null; this.victoryOn = false; this._holdPose = null; this.dodgeT = -1; this.dodgeAmt = 0; }

  _stepSeq(dt) {
    const S = this.seq; if (!S) return null;
    if (S.done) return S.final ? { key: S.final.key, c: S.final.c } : null;
    const st = S.steps[S.i];
    const prev = S.c; S.c += dt * st.rate;
    // events inside this step
    S.ev.forEach((e, n) => { if (e.step === S.i && !S.fired[n] && prev <= e.at && S.c >= e.at) { S.fired[n] = true; if (this.onEvent) this.onEvent(e.name, this); } });
    let end = false;
    if (S.c >= st.t1) {
      if (st.loop) { S.c = st.t0 + (S.c - st.t0) % (st.t1 - st.t0); }
      else if (st.hold && S.hold < st.hold) { S.hold += dt; S.c = st.t1; }
      else end = true;
    }
    if (end) {
      S.i++; S.hold = 0;
      if (S.i >= S.steps.length) {
        S.done = true;
        if (S.opts.holdLast) { S.final = { key: st.key, c: st.t1 }; return { key: st.key, c: st.t1 }; }
        this.seq = null; if (this.onSeqEnd) this.onSeqEnd(this); return null;
      }
      S.c = S.steps[S.i].t0;
      S.ev.forEach((e, n) => { if (e.step === S.i && !S.fired[n] && e.at <= S.c) { S.fired[n] = true; if (this.onEvent) this.onEvent(e.name, this); } });
    }
    const cur = S.steps[Math.min(S.i, S.steps.length - 1)];
    return { key: cur.key, c: Math.min(S.c, cur.t1) };
  }

  _applyWeights(dt, snap, active) {
    const want = {}; for (const k in this._w) want[k] = 0;
    if (active) want[active.key] = 1;
    else if (this.victoryOn) want.dance = 1;
    else { const mv = this._move, rb = this._runB; want.idle = 1 - mv; want.walk = mv * (1 - rb); want.run = mv * rb; }
    const W = this._w; let sum = 0;
    for (const k in W) { W[k] = snap ? want[k] : damp(W[k], want[k], 16, dt); sum += W[k]; }
    if (sum > 1e-4) for (const k in W) W[k] /= sum; else W.idle = 1;
    for (const k in W) this.act[k].setEffectiveWeight(W[k]);
  }

  update(dt, mv) {
    if (this.failed) { const d0 = Math.min(Math.max(dt, 1e-4), 0.05); this._stepSeq(d0); this._tickDodge(d0); return this.fallback.update(dt, mv); }   // logic keeps working without animation
    if (!this.ready) return;
    if (this._lookDirty) Cosmetics._apply(this);
    dt = Math.min(Math.max(dt, 1e-4), 0.05); this._t += dt;
    const v = (mv && mv.speed) || 0, cal = this.cal;
    this._move = damp(this._move, ssm(0.05, 0.55, v), 12, dt);
    this._runB = damp(this._runB, ssm(1.0, 1.7, v), 8, dt);
    const stride = lerp(cal.walk.stride, cal.run.stride, this._runB);
    if (!this.seq && !this.victoryOn) this._phase = (this._phase + v / Math.max(stride, 0.2) * dt) % 1;
    // undo last frame's procedural offsets (the mixer only rewrites bones whose clip value changed)
    this._ov.forEach(o => o.bone.quaternion.multiply(o.q.invert())); this._ov = [];
    let active = this._stepSeq(dt);
    if (this._tickDodge(dt) && !active) active = { key: 'idle', c: 0 };
    const tm = {};
    tm.walk = (this._phase + cal.walk.phase0) % 1 * this.dur.walk;
    tm.run = (this._phase + cal.run.phase0) % 1 * this.dur.run;
    tm.idle = 0;
    if (this.victoryOn) { this._dT = ((this._dT || 0) + dt) % this.dur.dance; tm.dance = this._dT; }
    if (active) tm[active.key] = active.c;
    this._applyWeights(dt, false, active);
    { let y = 0; for (const k in this._w) y += this._w[k] * cal.floor[k]; this.holder.position.set(0, y, 0); }
    for (const k in tm) this.act[k].time = tm[k];
    this.mixer.update(0);
    const idleW = this._w.idle, E = new THREE.Euler();
    const add = (bone, x, y, z) => { if (!bone || (!x && !y && !z)) return; const q = new THREE.Quaternion().setFromEuler(E.set(x, y, z)); bone.quaternion.multiply(q); this._ov.push({ bone, q }); };
    add(this.sp, Math.sin(this._t * 2.1) * 0.018 * idleW, 0, Math.sin(this._t * 1.05) * 0.01 * idleW);
    if (this.dodgeAmt > 0.001) {
      const a = this.dodgeAmt;
      DODGE_POSE.forEach(([n, x]) => this._crouchBone(n).forEach(bn => add(bn, x * a, 0, 0)));
      const f = a * 10, i0 = Math.min(9, Math.floor(f)), k = f - i0, S0 = cal.crouchShift[i0], S1 = cal.crouchShift[i0 + 1];
      this.holder.position.x += lerp(S0.x, S1.x, k); this.holder.position.y += lerp(S0.y, S1.y, k); this.holder.position.z += lerp(S0.z, S1.z, k);
    }
  }
}

// PlayerController uses this factory so the model can be swapped in one place
function createCharacter() { return new GLBCharacter(); }
