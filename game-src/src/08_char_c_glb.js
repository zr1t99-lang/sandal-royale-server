/* ===== 08c GLBCharacter: the Meshy / Mixamo characters driven by a clip state machine =====
   Four playable characters share one skeleton and one set of clip names (CHARS below); each is its own .glb, downloaded once and cloned.
   Interface (same as GulfBoy):  root, update(dt, { speed, turnRate }).  setModel(id) swaps the body in place.
   Locomotion (idle/walk/run) is speed-driven; everything else is a timed "sequence" of clip segments with events
   (e.g. the sandal-release frame), so combat code never touches animation internals.
   Foot-slide control: clip ground speeds are measured from the foot bones at load, the gait phase is driven by the
   controller's real ground speed, and every clip's Hips x/z is pinned to the standing position (gameplay owns movement). */
const CHARS = {            // h = height in metres. Height is looks only: the collision capsule and the hitbox are the same for everyone
  boy:     { name: 'حمّود',  file: 'assets/char_boy_v1.glb',     h: 1.55, walk: 'walking',      def: 'white' },
  grandma: { name: 'أمي العودة',     file: 'assets/char_grandma_v1.glb', h: 1.50, walk: 'penguin_walk', def: 'g_base' },
  uncle:   { name: 'عمّي جاسم',   file: 'assets/char_uncle_v1.glb',   h: 1.62, walk: 'walking',      def: 'u_base' },
  girl:    { name: 'نوّير',    file: 'assets/char_girl_v1.glb',    h: 1.46, walk: 'walking',      def: 'k_base' }
};
const CHAR_ORDER = ['boy', 'grandma', 'uncle', 'girl'];
const GLB_CLIPS = {              // logical key -> clip name inside every .glb ('walk' comes from CHARS)
  run: 'running', idle: 'idle_3', stand: 'idle_3', throw: 'baseball_pitching',
  hit: 'hit_reaction_1', slap: 'slap_reaction', zap: 'electrocution_reaction', fall: 'falling_down', fly: 'behit_flyup', arise: 'arise',
  ko: 'knock_down', pain: 'head_hold_in_pain', tantrum: 'angry_to_tantrum_sit',
  roll: 'roll_dodge_2', spin: 'quick_step_and_spin_dodge', flip: 'backflip', side: 'stand_dodge_1',
  d_hip: 'hip_hop_dance_2', d_funny: 'funnydancing_01', d_funny2: 'funnydancing_02', d_gang: 'gangnam_groove', d_ymca: 'ymca_dance', d_jump: 'happy_jump_m', d_break: 'breakdance_1990',
  e_wag: 'finger_wag_no', e_rub: 'scheming_hand_rub', e_chest: 'chest_pound_taunt', e_wave: 'big_wave_hello', e_genie: 'magic_genie'
};
// Dodge: every style has exactly the same length and the same hitbox curve (dodgeAmt); the clip is looks only. 'duck' is a procedural squat.
const DODGE_DUR = 0.6, DODGE_POSE = [['UpLeg', -1.5], ['Leg', 2.7], ['Foot', -1.2], ['Spine', 0.275], ['Spine1', 0.275], ['Neck', -0.4]];
const DODGE_STYLES = { duck: null, spin: { key: 'spin', t0: 0.1, t1: 1.1 }, side: { key: 'side', t0: 0.1, t1: 1.1 }, roll: { key: 'roll', t0: 0.35, t1: 1.65 }, flip: { key: 'flip', t0: 0.35, t1: 1.75 } };
// Pitch timing (clip seconds): start part-way into the wind-up, speed up, release at the hand's peak speed
const THROW_SEQ = { t0: 0.7, t1: 2.3, rate: 2.1 };
// Floor contact. Every clip gets a little curve of vertical offsets so the body never sinks into the floor and never floats:
//   'exact' clips always touch the floor; the others are only lifted when they would sink (jumps and flips stay in the air).
const FLOOR_EXACT = { fall: 1, arise: 1, tantrum: 1, pain: 1, roll: 1, hit: 1, slap: 1, zap: 1, d_break: 1 };
const FLOOR_N = 14;
// the curves per character (measured once with __charFloors() and stored here so phones do not have to)
const CHAR_FLOOR = {
  boy: {stand:0.018,walk:0.031,run:0.047,idle:0.02,throw:0.026,hit:0.025,slap:[0.003,0.008,0.02,0.011,0.025,-0.008,0.009,0.002,0.016,0.017,0.007,0.004,0.004,0.003],zap:0.019,fall:[-0.004,-0.002,0.025,0.06,0.039,-0.004,-0.005,0.02,0.014,0.036,0.049,0.043,0.039,0.041],fly:[0.018,0.018,0.018,0.018,0.018,0.018,0.201,0.296,0.165,0.136,0.208,0.253,0.255,0.264],arise:[0.237,0.069,0.08,0.102,0.072,0.027,0.022,0.025,0.03,0.025,0.024,0.015,0.021,0.014],ko:[0.018,0.018,0.018,0.018,0.018,0.105,0.122,0.167,0.204,0.214,0.2,0.19,0.196,0.194],pain:[0.001,-0.011,-0.009,-0.009,-0.01,-0.006,0.016,0.019,0.017,0.02,0.019,0.019,0.019,0.005],tantrum:[-0.014,-0.005,-0.001,0.01,-0.109,-0.134,-0.031,0.036,0.052,0.013,0.013,-0.011,-0.011,-0.014],roll:[-0.011,0.01,0.051,0.048,0.057,0.003,0.24,0.208,0.009,0.041,0.098,0.075,0.045,-0.012],spin:[0.018,0.018,0.018,0.026,0.018,0.039,0.03,0.025,0.019,0.018,0.028,0.018,0.018,0.018],flip:[0.018,0.033,0.049,0.057,0.046,0.018,0.018,0.046,0.03,0.031,0.031,0.025,0.018,0.018],side:0.031,d_hip:0.032,d_funny:[0.018,0.049,0.018,0.018,0.018,0.021,0.018,0.028,0.045,0.029,0.018,0.027,0.046,0.018],d_funny2:[0.018,0.018,0.018,0.018,0.018,0.018,0.018,0.038,0.018,0.018,0.018,0.018,0.018,0.018],d_gang:0.028,d_ymca:[0.021,0.018,0.023,0.021,0.051,0.023,0.018,0.023,0.018,0.018,0.02,0.018,0.022,0.021],d_jump:0.018,d_break:0.928,e_wag:0.02,e_rub:0.019,e_chest:0.03,e_wave:0.021,e_genie:0.03},
  grandma: {stand:0.013,walk:0.065,run:0.051,idle:0.016,throw:0.03,hit:0.03,slap:[0,0.007,0.012,0.016,0.037,-0.003,0.008,0.007,0.016,0.014,0.003,0.006,0.002,-0.001],zap:0.015,fall:[-0.008,-0.007,0.029,0.053,0.035,0.16,0.145,0.159,0.182,0.185,0.209,0.21,0.201,0.198],fly:[0.013,0.013,0.013,0.013,0.013,0.013,0.233,0.231,0.162,0.207,0.212,0.217,0.21,0.229],arise:[0.196,0.156,0.182,0.242,0.207,0.027,0.041,0.033,0.026,0.017,0.018,0.013,0.023,0.013],ko:[0.013,0.013,0.013,0.013,0.013,0.221,0.237,0.249,0.232,0.244,0.229,0.226,0.226,0.226],pain:[-0.002,-0.014,-0.014,-0.016,-0.015,-0.006,0.011,0.013,0.013,0.013,0.013,0.014,0.014,0.003],tantrum:[-0.02,-0.017,-0.012,0.078,0.145,0.088,0.086,0.099,0.106,0.051,-0.005,-0.021,-0.019,-0.019],roll:[-0.017,0.004,0.039,0.048,0.033,0.042,0.181,0.181,0.116,0.215,0.144,0.137,0.084,-0.022],spin:[0.013,0.013,0.013,0.099,0.013,0.036,0.029,0.089,0.071,0.038,0.055,0.013,0.013,0.013],flip:[0.013,0.061,0.072,0.055,0.067,0.013,0.013,0.013,0.072,0.064,0.059,0.039,0.013,0.013],side:[0.016,0.016,0.015,0.017,0.02,0.013,0.013,0.013,0.021,0.024,0.026,0.043,0.043,0.03],d_hip:[0.013,0.035,0.013,0.013,0.029,0.044,0.013,0.013,0.049,0.015,0.06,0.013,0.013,0.013],d_funny:[0.013,0.036,0.013,0.013,0.013,0.05,0.013,0.02,0.051,0.018,0.013,0.031,0.048,0.013],d_funny2:[0.013,0.013,0.013,0.013,0.013,0.013,0.013,0.033,0.013,0.013,0.013,0.014,0.018,0.013],d_gang:[0.013,0.013,0.013,0.032,0.013,0.013,0.022,0.013,0.013,0.028,0.013,0.019,0.037,0.013],d_ymca:0.032,d_jump:0.013,d_break:1.241,e_wag:0.015,e_rub:0.017,e_chest:0.031,e_wave:0.013,e_genie:[0.095,0.045,0.077,0.072,0.056,0.034,0.045,0.047,0.043,0.077,0.07,0.076,0.013,0.095]},
  uncle: {stand:0.029,walk:0.014,run:0.013,idle:0.034,throw:0.029,hit:0.022,slap:0.035,zap:0.035,fall:[0.014,0.015,0.013,0.025,0.043,0.031,-0.019,0.024,0.015,0.02,0.027,0.059,0.054,0.061],fly:[0.029,0.029,0.029,0.029,0.029,0.029,0.029,0.077,0.029,0.071,0.109,0.081,0.077,0.118],arise:[0.085,0.08,0.077,0.188,0.157,0.025,-0.003,0.01,0.012,0.016,0.03,0.014,0.019,0.017],ko:[0.029,0.029,0.029,0.029,0.029,-0.037,-0.017,-0.01,-0.035,-0.008,0.018,0.04,0.043,0.044],pain:[0.017,0.011,0.011,0.007,0.01,0.018,0.018,0.027,0.03,0.023,0.028,0.026,0.026,0.018],tantrum:[0,0,0,0.021,-0.085,-0.101,-0.056,0.023,0.04,0.032,0.003,0.004,0,0],roll:[-0.002,0.007,0.005,-0.001,0.011,0.034,0.124,-0.024,-0.144,0.06,0.152,0.098,0.064,-0.011],spin:0.034,flip:0.046,side:0.037,d_hip:0.041,d_funny:[0.029,0.029,0.029,0.029,0.029,0.032,0.029,0.029,0.054,0.029,0.029,0.029,0.029,0.029],d_funny2:0.044,d_gang:0.046,d_ymca:0.035,d_jump:0.037,d_break:[1.2,1.199,1.192,1.19,1.187,1.181,1.179,1.189,1.197,1.202,1.2,1.199,1.198,1.2],e_wag:0.029,e_rub:0.034,e_chest:0.029,e_wave:0.029,e_genie:[0.029,0.029,0.03,0.038,0.029,0.029,0.041,0.042,0.037,0.037,0.054,0.029,0.029,0.029]},
  girl: {stand:0.021,walk:0.056,run:0.057,idle:0.022,throw:[0.021,0.021,0.021,0.021,0.021,0.033,0.021,0.021,0.056,0.021,0.021,0.021,0.021,0.021],hit:0.024,slap:[0.018,0.018,0.017,0.03,0.039,0.027,0.017,0.017,0.02,0.019,0.019,0.018,0.018,0.018],zap:0.023,fall:[0.005,0.005,0.041,0.065,0.033,0.012,-0.013,0.001,-0.003,0.001,0.009,0.02,0.024,0.027],fly:[0.021,0.021,0.021,0.021,0.021,0.021,0.041,0.24,0.05,0.06,0.19,0.315,0.313,0.306],arise:[0.285,0.053,0.053,0.069,0.06,0.015,-0.007,-0.009,0.003,0.009,0.019,0.02,0.03,0.034],ko:[0.021,0.021,0.021,0.021,0.021,-0.075,-0.048,0.044,0.153,0.167,0.127,0.082,0.096,0.095],pain:0.024,tantrum:[0.002,0.003,0.013,0.013,-0.045,-0.051,-0.05,0.02,0.036,0.019,0.006,0.002,0.001,0.002],roll:[0.005,0.023,0.051,0.039,0.045,-0.021,0.364,0.321,-0.04,0.067,0.083,0.109,0.078,0.006],spin:[0.021,0.021,0.021,0.047,0.021,0.026,0.037,0.024,0.046,0.021,0.052,0.021,0.021,0.021],flip:[0.021,0.044,0.052,0.05,0.061,0.021,0.021,0.222,0.021,0.021,0.021,0.021,0.021,0.021],side:[0.021,0.022,0.027,0.035,0.032,0.021,0.021,0.021,0.021,0.028,0.022,0.034,0.043,0.034],d_hip:[0.021,0.021,0.021,0.031,0.044,0.031,0.026,0.03,0.052,0.021,0.056,0.021,0.035,0.021],d_funny:[0.021,0.045,0.021,0.021,0.021,0.046,0.021,0.028,0.046,0.021,0.021,0.035,0.069,0.023],d_funny2:[0.021,0.021,0.021,0.021,0.021,0.021,0.021,0.041,0.021,0.021,0.021,0.033,0.025,0.025],d_gang:[0.021,0.021,0.021,0.046,0.024,0.021,0.021,0.021,0.021,0.039,0.021,0.021,0.025,0.021],d_ymca:[0.021,0.021,0.021,0.021,0.043,0.021,0.021,0.021,0.021,0.021,0.021,0.021,0.021,0.021],d_jump:0.021,d_break:[0.917,0.929,0.933,0.935,0.934,0.932,0.94,0.938,0.927,0.93,0.927,0.923,0.923,0.917],e_wag:0.021,e_rub:0.021,e_chest:0.039,e_wave:0.021,e_genie:[0.056,0.04,0.053,0.063,0.054,0.033,0.038,0.038,0.036,0.038,0.053,0.027,0.022,0.056]}
};

// ---- shared, one-time source per character (download + parse + root-motion pin) ----
const GLBSource = {
  _p: {}, _prog: {}, cal: {},
  get progress() { const v = Object.values(this._prog); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; },
  get(id) {
    if (this._p[id]) return this._p[id];
    this._prog[id] = 0;
    return (this._p[id] = this._load(CHARS[id].file, id)
      .then(buf => new Promise((res, rej) => new THREE.GLTFLoader().parse(buf, '', res, rej)))
      .then(gltf => {
        const idle = gltf.animations.find(c => c.name === GLB_CLIPS.idle), ht = idle && idle.tracks.find(t => /Hips\.position$/.test(t.name));
        const rx = ht ? ht.values[0] : 0, rz = ht ? ht.values[2] : 0.04;
        gltf.animations.forEach(c => c.tracks.forEach(t => {   // pin Hips x/z of every clip to the standing position, keep vertical motion
          if (/Hips\.position$/.test(t.name)) { const v = t.values; for (let i = 0; i < v.length; i += 3) { v[i] = rx; v[i + 2] = rz; } }
        }));
        let sk = null; gltf.scene.traverse(o => { if (o.isSkinnedMesh) sk = o; });
        const m = sk.material; m.envMapIntensity = 0.45;     // original textures untouched; only reflection strength tuned to the room
        ['map', 'normalMap', 'metalnessMap', 'roughnessMap'].forEach(k => { if (m[k]) m[k].anisotropy = 4; });
        if (m.map) m.map.encoding = THREE.LinearEncoding;    // the scene renders in linear output like all other room textures
        m.needsUpdate = true;
        const sw = sk.geometry.attributes.skinWeight;        // 8-bit weights: boneTransform() on the CPU needs real 0..1 floats
        if (sw.normalized) { const f = new Float32Array(sw.array.length); for (let i = 0; i < f.length; i++) f[i] = sw.array[i] / 255; sk.geometry.setAttribute('skinWeight', new THREE.BufferAttribute(f, 4)); }
        sk.geometry.computeBoundingBox();
        gltf.userData.scale = CHARS[id].h / (sk.geometry.boundingBox.max.y - sk.geometry.boundingBox.min.y);
        gltf.userData.clips = {}; gltf.animations.forEach(c => gltf.userData.clips[c.name] = c);
        this._prog[id] = 1; return gltf;
      }));
  },
  _load(url, id) {                 // fetch with progress; the phone app may answer with status 0 for local files
    return fetch(url).then(r => { if (!r.ok && r.status !== 0) throw new Error(url + ' ' + r.status);
      const len = +r.headers.get('content-length') || 0; if (!r.body || !r.body.getReader || !len) return r.arrayBuffer();
      const rd = r.body.getReader(), parts = []; let n = 0;
      const step = () => rd.read().then(x => { if (x.done) { const out = new Uint8Array(n); let o = 0; parts.forEach(p => { out.set(p, o); o += p.length; }); return out.buffer; } parts.push(x.value); n += x.value.length; this._prog[id] = Math.min(0.95, n / len); return step(); });
      return step(); });
  }
};

class GLBCharacter {
  constructor(opts) {
    this.opts = opts || {};
    this.root = new THREE.Group(); this.root.name = 'GLBCharacter';
    this.ready = false; this.failed = false; this.mode = 'loading';
    this.fallback = null; this.cal = {};
    this._t = 0; this._phase = 0; this._move = 0; this._runB = 0;
    this._w = {}; this._ov = []; this.seq = null; this.victoryOn = false; this.onEvent = null; this.onSeqEnd = null; this.onModel = null;
    this.dodgeAmt = 0;            // 0..1 how crouched the body is right now (combat reads it for the hitbox)
    this.dodgeT = -1;             // seconds into the dodge, -1 = not dodging
    this.dodgeStyle = 'duck'; this.danceKey = 'd_hip';
    this.onDodgeEnd = null;
    this.model = null; this.charId = null; this.wantId = null;
    if (!this.opts.wait) this.setModel(this.opts.model || 'boy');
  }
  get progress() { return GLBSource.progress; }

  // choose the body. Safe to call any time: the old body stays on screen until the new one has finished loading
  setModel(id) {
    if (!CHARS[id]) id = 'boy';
    if (this.failed || this.wantId === id) return; this.wantId = id;
    GLBSource.get(id).then(g => { if (this.failed || this.wantId !== id) return; try { this._setup(g, id); } catch (e) { this._fail(e, id); } }).catch(e => { if (this.wantId === id) this._fail(e, id); });
  }
  _fail(e, id) {
    if (this.ready) { console.warn('character ' + id + ' unavailable, keeping ' + this.charId, e); this.wantId = this.charId; return; }
    if (id !== 'boy') { console.warn('character ' + id + ' unavailable, using boy', e); this.setModel('boy'); return; }
    console.warn('GLB character unavailable, using procedural fallback', e);
    this.failed = true; this.mode = 'fallback';
    this.fallback = new GulfBoy(); this.root.add(this.fallback.root); this.ready = true;
  }

  _setup(gltf, id) {
    const old = this.model ? { holder: this.holder, hand: this.hand, scale: this.scale, skinned: this.skinned, mixer: this.mixer } : null;
    const model = THREE.SkeletonUtils.clone(gltf.scene), byName = {};
    let skinned = null;
    model.traverse(o => { if (o.isSkinnedMesh) skinned = o; if (o.isBone) byName[o.name.replace('mixamorig', '').replace(':', '')] = o; });
    skinned.frustumCulled = false;
    const s = this.scale = gltf.userData.scale;
    this.holder = new THREE.Group(); this.holder.scale.setScalar(s); this.holder.add(model); this.root.add(this.holder);
    this.bones = byName; this.skinned = skinned; this.model = model; this.gltf = gltf; this.charId = id;
    this.clipNames = gltf.animations.map(c => c.name);
    this.mixer = new THREE.AnimationMixer(model);
    this.act = {}; this.dur = {}; this._w = {}; this._ov = [];
    this.sp = byName.Spine2 || byName.Spine1; this.rArm = byName.RightArm; this.hand = byName.RightHand;
    this.cal = GLBSource.cal[id] || (GLBSource.cal[id] = { floor: Object.assign({}, CHAR_FLOOR[id]) });
    ['stand', 'walk', 'run', 'idle', 'throw'].forEach(k => this._need(k)); this._w.idle = 1;
    if (!this.cal.walk) this._calibrate();
    if (old) {                                   // carry over the held sandal and the render layer, drop the old body
      old.mixer.stopAllAction(); this.root.remove(old.holder);
      model.traverse(o => { o.layers.mask = old.skinned.layers.mask; });
      old.hand.children.slice().forEach(c => { if (c.isBone) return; this.hand.add(c); if (c.userData.grip) sandalGrip(c, this); else c.scale.multiplyScalar(old.scale / s); });
      old.skinned.skeleton.dispose(); if (this._cos) old.skinned.material.dispose();
    }
    this._cos = null; this._acc = {}; this._lookDirty = !!this._look;
    if (this.seq && this.seq.steps) this.seq.steps.forEach(st => this._need(st.key));
    this._applyWeights(0, true);
    this.ready = true; this.mode = 'glb';
    if (this._lookDirty) Cosmetics._apply(this);
    if (this.onModel) this.onModel(this);
  }
  // clip actions are made the first time they are needed (31 clips x every character on screen would be a lot of objects)
  _need(key) {
    if (this.act[key]) return true;
    const clips = this.gltf.userData.clips, nm = key === 'walk' ? CHARS[this.charId].walk : GLB_CLIPS[key]; let clip = clips[nm] || clips[GLB_CLIPS.idle];
    if (key === 'stand') clip = clip.clone();
    const a = this.mixer.clipAction(clip); a.setLoop(THREE.LoopRepeat, Infinity); a.clampWhenFinished = true; a.enabled = true; a.setEffectiveWeight(0); a.timeScale = 0; a.play();
    this.act[key] = a; this._w[key] = 0; this.dur[key] = clip.duration;
    if (this.cal.floor[key] === undefined) this.cal.floor[key] = this._lowest(key);
    return true;
  }

  // ---- pose evaluation helpers (calibration + every frame) ----
  _eval(weights, times) {
    for (const k in this.act) { this.act[k].setEffectiveWeight(weights[k] || 0); if (times[k] !== undefined) this.act[k].time = times[k]; }
    this.mixer.update(0); this.model.updateMatrixWorld(true);
  }
  _foot(side, out) { this.bones[side + 'Foot'].getWorldPosition(out); this.holder.worldToLocal(out); return out.multiplyScalar(this.scale); }
  handLocal(out) { this.hand.getWorldPosition(out); this.holder.worldToLocal(out); return out.multiplyScalar(this.scale); }
  // lowest skinned vertex over the clip -> one number for standing / walking clips, a curve of FLOOR_N offsets for everything else
  _lowest(k) {
    const ov = this._ov; ov.forEach(o => o.bone.quaternion.multiply(o.q.clone().invert()));
    const pos = this.skinned.geometry.attributes.position, v = new THREE.Vector3(), M = new THREE.Matrix4(), idx = [], loco = k === 'stand' || k === 'idle' || k === 'walk' || k === 'run';
    for (let i = 0; i < pos.count; i++) if (i % 9 === 0 || (pos.getY(i) < 0.12 && i % 2 === 0)) idx.push(i);
    const n = k === 'stand' ? 1 : FLOOR_N, lo = [];
    this.root.updateMatrixWorld(true); this.holder.updateMatrixWorld(true);
    for (let f = 0; f < n; f++) {
      this._eval({ [k]: 1 }, { [k]: k === 'stand' ? 0 : this.dur[k] * 0.999 * f / Math.max(1, n - 1) }); this.skinned.skeleton.update(); let mn = 1e9;
      M.copy(this.holder.matrixWorld).invert().multiply(this.skinned.matrixWorld);
      for (let q = 0; q < idx.length; q++) { v.fromBufferAttribute(pos, idx[q]); this.skinned.boneTransform(idx[q], v); v.applyMatrix4(M); if (v.y < mn) mn = v.y; }
      lo.push(-mn * this.scale);
    }
    for (const a in this.act) this.act[a].setEffectiveWeight(this._w[a] || 0);
    this._ov = [];
    const r = x => +x.toFixed(3);
    if (loco) return r(Math.max(...lo));
    const base = this.cal.floor.stand || 0;
    return lo.map((x, i) => r(FLOOR_EXACT[k] || (k === 'fly' && i >= FLOOR_N * 0.75) || (k === 'ko' && i >= 5) ? x : Math.max(base, x)));
  }
  _floorAt(k, t) {
    const F = this.cal.floor[k]; if (!F) return 0; if (!F.length) return F;
    const x = clamp((t || 0) / this.dur[k], 0, 1) * (F.length - 1), i = Math.min(F.length - 2, Math.floor(x)); return lerp(F[i], F[i + 1], x - i);
  }

  _calibrate() {
    const L = new THREE.Vector3(), R = new THREE.Vector3(), N = 60, cal = this.cal;
    this.root.updateMatrixWorld(true);
    const sample = (key) => { const S = [], d = this.dur[key]; for (let i = 0; i < N; i++) { const t = d * i / N; this._eval({ [key]: 1 }, { [key]: t }); this._foot('Left', L); this._foot('Right', R); S.push({ t, yL: L.y, zL: L.z, yR: R.y, zR: R.z }); } return S; };
    const stats = (S, key) => {
      const dt = this.dur[key] / N, sp = []; let ymin = 1e9; S.forEach(p => ymin = Math.min(ymin, p.yL, p.yR));
      for (let i = 0; i < N; i++) { const a = S[i], b = S[(i + 1) % N], useL = a.yL < a.yR, ya = useL ? a.yL : a.yR, yb = useL ? b.yL : b.yR;
        if (ya - ymin < 0.045 && yb - ymin < 0.045) sp.push(-((useL ? b.zL - a.zL : b.zR - a.zR)) / dt); }
      sp.sort((p, q) => p - q);
      let zmax = -1e9, tmax = 0; S.forEach(p => { if (p.zL > zmax) { zmax = p.zL; tmax = p.t; } });
      return { speed: Math.max(0.35, sp.length ? sp[sp.length >> 1] : 1), phase0: tmax / this.dur[key], ymin };
    };
    const w = stats(sample('walk'), 'walk'); cal.run = stats(sample('run'), 'run');
    w.stride = w.speed * this.dur.walk; cal.run.stride = cal.run.speed * this.dur.run;
    // sandal release: first moment the throwing hand is at its furthest forward reach after the wind-up
    const H = new THREE.Vector3(), hs = [], M = 200, d = this.dur.throw;
    for (let i = 0; i <= M; i++) { const t = d * i / M; this._eval({ throw: 1 }, { throw: t }); this.handLocal(H); hs.push({ t, x: H.x, y: H.y, z: H.z }); }
    cal.handTrack = hs;
    let best = 0, bt = 1.58;
    for (let i = 1; i < hs.length; i++) { const dtt = hs[i].t - hs[i - 1].t, sp = Math.hypot(hs[i].x - hs[i - 1].x, hs[i].y - hs[i - 1].y, hs[i].z - hs[i - 1].z) / dtt; if (hs[i].t > THROW_SEQ.t0 + 0.3 && sp > best) { best = sp; bt = hs[i].t; } }
    cal.releaseT = bt - 0.03; cal.releaseSpeed = best;
    // crouch table: root shift (root space) that keeps the ankles planted for dodge amount 0..1
    this._eval({ stand: 1 }, { stand: 0 }); this.holder.position.set(0, 0, 0); this.root.updateMatrixWorld(true); this.model.updateMatrixWorld(true);
    const ank = () => { const a1 = new THREE.Vector3(), b1 = new THREE.Vector3(); this.bones.LeftFoot.getWorldPosition(a1); this.bones.RightFoot.getWorldPosition(b1); return this.root.worldToLocal(a1.add(b1).multiplyScalar(0.5)); };
    const F0 = ank(); cal.crouchShift = [];
    for (let i = 0; i <= 10; i++) {
      const a2 = i / 10; this._ov = [];
      DODGE_POSE.forEach(([n, x]) => { const b2 = this._crouchBone(n); b2.forEach(bn => { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(x * a2, 0, 0)); bn.quaternion.multiply(q); this._ov.push({ bone: bn, q }); }); });
      this.model.updateMatrixWorld(true); const F1 = ank(); cal.crouchShift.push(F0.clone().sub(F1));
      this._ov.forEach(o => o.bone.quaternion.multiply(o.q.invert())); this._ov = [];
    }
    this.model.updateMatrixWorld(true); cal.walk = w;
  }

  _tickDodge(dt) {
    if (this.dodgeT < 0) { this.dodgeAmt = 0; return false; }
    this.dodgeT += dt; this.dodgeAmt = ssm(0, 0.14, this.dodgeT) * (1 - ssm(0.42, DODGE_DUR, this.dodgeT));
    if (this.dodgeT >= DODGE_DUR) { this.dodgeT = -1; this.dodgeAmt = 0; if (this.onDodgeEnd) this.onDodgeEnd(this); return false; }
    return true;
  }
  _crouchBone(n) { return n === 'UpLeg' || n === 'Leg' || n === 'Foot' ? [this.bones['Left' + n], this.bones['Right' + n]] : [this.bones[n]]; }
  startDodge() { if (this.seq && this.seq.opts.soft) this.seq = null; if (this.dodgeT >= 0 || this.seq) return false; this.dodgeT = 0; return true; }
  get dodging() { return this.dodgeT >= 0; }

  // ---------------- sequences ----------------
  // steps: [{ key, t0, t1, rate, hold, loop }]  events: [{ step, at(clip time), name }]
  // opts.holdLast keeps the last pose; opts.soft = an emote: never blocks the player, any movement or action cancels it
  playSequence(steps, events, opts) {
    this.victoryOn = false;
    if (this.ready && !this.failed) steps.forEach(st => this._need(st.key));
    this.seq = { steps, ev: events || [], i: 0, c: steps[0].t0, hold: 0, fired: {}, opts: opts || {}, done: false };
    this.mode = this.mode === 'fallback' ? this.mode : 'seq';
  }
  get busy() { return !!this.seq && !this.seq.done && !this.seq.opts.soft; }
  get emoting() { return !!this.seq && !!this.seq.opts.soft; }
  get seqKey() { return this.seq && !this.seq.done ? this.seq.steps[this.seq.i].key : null; }
  stopSequence() { this.seq = null; }
  victory(on) { this.victoryOn = on !== false; if (this.victoryOn) this.seq = null; }
  revive() { this.seq = null; this.victoryOn = false; this.dodgeT = -1; this.dodgeAmt = 0; }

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
    if (active) this._need(active.key); if (this.victoryOn) this._need(this.danceKey);
    const want = {}; for (const k in this._w) want[k] = 0;
    if (active) want[active.key] = 1;
    else if (this.victoryOn) want[this.danceKey] = 1;
    else { const mv = this._move, rb = this._runB; want.idle = 1 - mv; want.walk = mv * (1 - rb); want.run = mv * rb; }
    const W = this._w; let sum = 0;
    for (const k in W) { W[k] = snap ? want[k] : damp(W[k], want[k], 16, dt); if (W[k] < 0.002 && !want[k]) W[k] = 0; sum += W[k]; }
    if (sum > 1e-4) for (const k in W) W[k] /= sum; else W.idle = 1;
    for (const k in W) this.act[k].setEffectiveWeight(W[k]);
  }

  update(dt, mv) {
    if (this.failed) { const d0 = Math.min(Math.max(dt, 1e-4), 0.05); this._stepSeq(d0); this._tickDodge(d0); return this.fallback.update(dt, mv); }   // logic keeps working without animation
    if (!this.ready) return;
    if (this._lookDirty) Cosmetics._apply(this);
    dt = Math.min(Math.max(dt, 1e-4), 0.05); this._t += dt;
    const v = (mv && mv.speed) || 0, cal = this.cal;
    if (this.seq && this.seq.opts.soft && v > 0.6) this.seq = null;          // walking away cancels an emote
    this._move = damp(this._move, ssm(0.05, 0.55, v), 12, dt);
    this._runB = damp(this._runB, ssm(1.0, 1.7, v), 8, dt);
    const stride = lerp(cal.walk.stride, cal.run.stride, this._runB);
    if (!this.seq && !this.victoryOn) this._phase = (this._phase + v / Math.max(stride, 0.2) * dt) % 1;
    // undo last frame's procedural offsets (the mixer only rewrites bones whose clip value changed)
    this._ov.forEach(o => o.bone.quaternion.multiply(o.q.invert())); this._ov = [];
    let active = this._stepSeq(dt), squat = 0;
    if (this._tickDodge(dt) && !active) {
      const ds = DODGE_STYLES[this.dodgeStyle];
      if (ds) active = { key: ds.key, c: ds.t0 + (ds.t1 - ds.t0) * (this.dodgeT / DODGE_DUR) }; else { active = { key: 'stand', c: 0 }; squat = this.dodgeAmt; }
    }
    this._applyWeights(dt, false, active);
    const tm = {};
    tm.walk = (this._phase + cal.walk.phase0) % 1 * this.dur.walk;
    tm.run = (this._phase + cal.run.phase0) % 1 * this.dur.run;
    tm.idle = (this._t + (this._idleOff || (this._idleOff = Math.random() * 9))) % this.dur.idle; tm.stand = 0;
    if (this.victoryOn) { this._dT = ((this._dT || 0) + dt) % this.dur[this.danceKey]; tm[this.danceKey] = this._dT; }
    if (active) tm[active.key] = active.c;
    { let y = 0; for (const k in this._w) y += this._w[k] * this._floorAt(k, tm[k] === undefined ? this.act[k].time : tm[k]); this.holder.position.set(0, y, 0); }
    for (const k in tm) if (this.act[k]) this.act[k].time = tm[k];
    this.mixer.update(0);
    const E = new THREE.Euler();
    const add = (bone, x, y, z) => { if (!bone || (!x && !y && !z)) return; const q = new THREE.Quaternion().setFromEuler(E.set(x, y, z)); bone.quaternion.multiply(q); this._ov.push({ bone, q }); };
    // a closed fist while something (the sandal) is in the right hand
    if (this.hand && this.hand.children.some(o => !o.isBone && o.visible)) {
      ['Index', 'Middle', 'Ring', 'Pinky'].forEach((f, j) => [1, 2, 3].forEach(i => add(this.bones['RightHand' + f + i], 0, 0, i === 1 ? 1.05 + j * 0.06 : 1.25)));
      [1, 2, 3].forEach(i => add(this.bones['RightHandThumb' + i], 0.3, 0, 0.5));
    }
    if (squat > 0.001) {
      const a = squat;
      DODGE_POSE.forEach(([n, x]) => this._crouchBone(n).forEach(bn => add(bn, x * a, 0, 0)));
      const f = a * 10, i0 = Math.min(9, Math.floor(f)), k = f - i0, S0 = cal.crouchShift[i0], S1 = cal.crouchShift[i0 + 1];
      this.holder.position.x += lerp(S0.x, S1.x, k); this.holder.position.y += lerp(S0.y, S1.y, k); this.holder.position.z += lerp(S0.z, S1.z, k);
    }
  }
}
// dev tool: measures every clip of every character and prints the CHAR_FLOOR table
window.__charFloors = async () => { const out = {}; for (const id of CHAR_ORDER) { const c = new GLBCharacter({ model: id }); while (c.charId !== id) await new Promise(r => setTimeout(r, 100)); for (const k in GLB_CLIPS) c._need(k); out[id] = c.cal.floor; } return JSON.stringify(out); };

// PlayerController uses this factory so the model can be swapped in one place.
// `look` (a saved outfit) picks the body straight away, so the default boy never flashes first.
function createCharacter(look) { return new GLBCharacter({ model: (look && look.char) || 'boy' }); }
