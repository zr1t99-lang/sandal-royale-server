/* ===== 08g Cosmetics: purely visual looks for the GLB characters (no gameplay effect)
   - outfit colour: per-character material clone. The boy's dishdasha is tinted through a UV mask (only near-white texels of triangles
     skinned to body bones, so skin, agal, sandals and ghutra keep their texture). The other characters recolour one hue range
     (grandma's purple dress, uncle's plaid wizar, the girl's yellow overalls).
   - glasses and hats: small procedural accessories on the Head bone, placed with HEAD_FIT per character.
   - victory dance, emote and dodge style are just clip names on the character.
   - soot: darkened look after the Hot-Sandal explosion.
   The original textures / meshes / animations are never modified. ===== */
const THOBE_TINT = { white: null, beige: [0.9, 0.76, 0.55], grey: [0.46, 0.48, 0.52], sky: [0.52, 0.72, 0.95], brown: [0.45, 0.3, 0.19], navy: [0.12, 0.16, 0.3],
  mint: [0.5, 0.86, 0.72], maroon: [0.55, 0.14, 0.2], purple: [0.52, 0.32, 0.8], black: [0.15, 0.15, 0.18], gold: [0.96, 0.76, 0.3] };
// hue range that counts as "the outfit" per character: centre, half width, minimum saturation
const OUTFIT_RANGE = { grandma: [0.805, 0.085, 0.45], uncle: [0.46, 0.22, 0.18], girl: [0.13, 0.045, 0.72] };
// outfit key -> [hue shift, saturation x, brightness x]
const OUTFIT_SHIFT = {
  g_base: null, g_green: [-0.36, 0.9, 1.05], g_blue: [-0.2, 0.95, 1.25], g_red: [0.19, 1, 1.35], g_teal: [-0.3, 0.95, 1.35], g_black: [0, 0.12, 0.62], g_gold: [0.32, 0.95, 2.1],
  u_base: null, u_red: [0.41, 1.05, 1.1], u_purple: [0.2, 0.9, 1.1], u_orange: [0.5, 1.1, 1.25], u_black: [0, 0.1, 0.6], u_pink: [0.32, 1, 1.35], u_gold: [0.525, 1.35, 1.55],
  k_base: null, k_pink: [0.78, 0.72, 1], k_blue: [0.45, 0.85, 1], k_green: [0.24, 0.8, 0.85], k_purple: [0.64, 0.75, 0.95], k_red: [0.87, 0.95, 0.92]
};
const BLANK_LOOK = { char: 'boy', thobe: 'white', acc: 'none', hat: 'none', sandal: 'classic', trail: 'none', dance: 'hip', emote: 'wave', dodge: 'duck' };
const BOT_LOOKS = [       // one per bot slot (at most 5 bots)
  { char: 'grandma', thobe: 'g_base', sandal: 'black', dance: 'funny', emote: 'wag' },
  { char: 'uncle', thobe: 'u_base', acc: 'shades', dance: 'gang', emote: 'chest', dodge: 'roll' },
  { char: 'girl', thobe: 'k_base', sandal: 'pink', hat: 'party', dance: 'jump', emote: 'rub', dodge: 'spin' },
  { char: 'boy', thobe: 'navy', acc: 'shades', sandal: 'white', dance: 'ymca', emote: 'wave', dodge: 'side' },
  { char: 'grandma', thobe: 'g_green', sandal: 'sadu', hat: 'crown', dance: 'break', emote: 'genie', dodge: 'flip' }
];
const DANCES = { hip: 'd_hip', funny: 'd_funny', funny2: 'd_funny2', gang: 'd_gang', ymca: 'd_ymca', jump: 'd_jump', break: 'd_break' };
// emote -> clip segment played by the taunt button
const EMOTES = { wave: ['e_wave', 0.5, 4.2, 1.4], wag: ['e_wag', 0.4, 4.2, 1.5], rub: ['e_rub', 0.1, 3.2, 1.2], chest: ['e_chest', 0.4, 4.4, 1.5], genie: ['e_genie', 0.3, 5.6, 1.6],
  hip: ['d_hip', 0, 6, 1.1], funny: ['d_funny', 0, 5, 1.1], ymca: ['d_ymca', 0, 4.4, 1] };
// head geometry in model units (bind pose): eyes (y, z, half distance, lens scale), hat seat (y, z, radius)
const HEAD_FIT = {
  boy:     { y: 1.74, z: 0.44, gap: 0.155, k: 1, arm: 0.3, hy: 2.15, hz: -0.02, hr: 0.35 },
  grandma: { y: 1.415, z: 0.335, gap: 0.105, k: 0.72, arm: 0.3, hy: 1.62, hz: -0.02, hr: 0.22 },
  uncle:   { y: 1.5, z: 0.215, gap: 0.075, k: 0.56, arm: 0.3, hy: 1.62, hz: -0.03, hr: 0.175 },
  girl:    { y: 1.275, z: 0.36, gap: 0.15, k: 0.95, arm: 0.3, hy: 1.59, hz: -0.02, hr: 0.25 }
};
const BODY_BONES = /^(Hips|Spine|Spine1|Spine2|LeftShoulder|RightShoulder|LeftArm|RightArm|LeftForeArm|RightForeArm|LeftUpLeg|RightUpLeg|LeftLeg|RightLeg)$/;
const Cosmetics = {
  mask: null, _black: null, _mats: {},
  look(l) { return Object.assign({}, BLANK_LOOK, l || {}); },
  botLook(i) { return this.look(BOT_LOOKS[i % BOT_LOOKS.length]); },
  applyLook(char, look) {
    if (!char) return; const L = char._look = this.look(look); char._lookDirty = true;
    char.danceKey = DANCES[L.dance] || 'd_hip'; char.dodgeStyle = L.dodge in DODGE_STYLES ? L.dodge : 'duck';
    if (char.setModel) char.setModel(CHARS[L.char] ? L.char : 'boy');
    if (char.ready && char.mode !== 'loading') this._apply(char);
  },
  soot(char, on) { if (!char) return; char._soot = !!on; if (char._cos) char._cos.m.color.setScalar(on ? 0.28 : 1); else if (on) { char._lookDirty = true; this._apply(char); } },
  // Outfit colours are painted into a copy of the character's picture (once per colour, kept), so the character is always drawn
  // with the standard material. An earlier version recoloured inside a custom shader; iPhones drew those characters black.
  _apply(char) {
    char._lookDirty = false;
    if (!char.skinned || char.failed) return;
    const L = char._look || {}, sk = char.skinned, id = char.charId;
    if (!char._cos) { const base = sk.material, m = this._material(base); char._cos = { m, base }; sk.material = m; }
    const C = char._cos, m = C.m, key = this._outfitKey(id, L.thobe), tex = key ? this._recolor(char, C.base.map, key) : C.base.map;
    m.map = tex;
    m.color.setScalar(char._soot ? 0.28 : 1);
    this._wear(char, 'acc', L.acc, GLASSES); this._wear(char, 'hat', L.hat, HATS);
    this._check(char);
  },
  _outfitKey(id, thobe) { if (id === 'boy') return THOBE_TINT[thobe] ? thobe : null; return OUTFIT_SHIFT[thobe] && thobe.slice(0, 2) === CHARS[id].def.slice(0, 2) ? thobe : null; },
  // _lvl: 0 = the full material, 1 = without the bump picture, 2 = the simplest lit material (see _check)
  _lvl: 0, _okIds: {},
  _material(base) {
    if (this._lvl >= 2) { const m = new THREE.MeshLambertMaterial({ map: base.map, skinning: true, side: base.side }); return m; }
    const m = base.clone(); if (this._lvl >= 1) m.normalMap = null; return m;
  },
  _tex: {}, _texOrder: [],
  _recolor(char, baseTex, key) {
    const id = char.charId, ck = id + ':' + key; if (this._tex[ck]) return this._tex[ck];
    const img = baseTex && baseTex.image, W = img && (img.naturalWidth || img.width), H = img && (img.naturalHeight || img.height); if (!W || !H) return baseTex;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); let D;
    try { x.drawImage(img, 0, 0, W, H); D = x.getImageData(0, 0, W, H); } catch (e) { return baseTex; }
    const d = D.data, ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    if (id === 'boy') {
      const t = THOBE_TINT[key]; if (!this._maskCanvas) this._buildMask(char.skinned);
      const mc = document.createElement('canvas'); mc.width = W; mc.height = H; const mx = mc.getContext('2d'); mx.drawImage(this._maskCanvas, 0, 0, W, H); const M = mx.getImageData(0, 0, W, H).data;
      for (let i = 0; i < d.length; i += 4) {
        const mk = M[i]; if (!mk) continue; const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, lo = Math.min(r, g, b), hi = Math.max(r, g, b);
        const k = mk / 255 * ss(0.42, 0.62, lo) * (1 - ss(0.10, 0.22, hi - lo)); if (k <= 0) continue;
        d[i] = 255 * r * (1 + (t[0] - 1) * k); d[i + 1] = 255 * g * (1 + (t[1] - 1) * k); d[i + 2] = 255 * b * (1 + (t[2] - 1) * k);
      }
    } else {
      const R = OUTFIT_RANGE[id], S = OUTFIT_SHIFT[key], fr = v => v - Math.floor(v);
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), dl = mx - mn; if (dl <= 0.0001 || mx <= 0.04) continue;
        let h = mx === r ? (g - b) / dl : mx === g ? 2 + (b - r) / dl : 4 + (r - g) / dl; h = fr(h / 6 + 1); const sat = dl / mx;
        const hd = Math.abs(fr(h - R[0] + 0.5) - 0.5), w = (1 - ss(R[1] * 0.75, R[1], hd)) * ss(R[2] - 0.12, R[2], sat) * ss(0.04, 0.10, mx); if (w <= 0) continue;
        const nh = fr(h + S[0]), ns = Math.min(1, Math.max(0, sat * S[1])), nv = Math.min(1, Math.max(0, mx * S[2]));
        const ch = o => { const q = Math.min(1, Math.max(0, Math.abs(fr(nh + o) * 6 - 3) - 1)); return nv * (1 + (q - 1) * ns); };
        d[i] = 255 * (r + (ch(1) - r) * w); d[i + 1] = 255 * (g + (ch(2 / 3) - g) * w); d[i + 2] = 255 * (b + (ch(1 / 3) - b) * w);
      }
    }
    x.putImageData(D, 0, 0);
    const tex = new THREE.CanvasTexture(c); ['flipY', 'wrapS', 'wrapT', 'encoding', 'anisotropy', 'minFilter', 'magFilter'].forEach(k => { tex[k] = baseTex[k]; }); tex.needsUpdate = true;
    this._tex[ck] = tex; this._texOrder.push(ck);
    if (this._texOrder.length > 10) { const o = this._texOrder.shift(), t = this._tex[o]; delete this._tex[o]; t.dispose(); }      // a picture still worn by somebody is simply sent to the GPU again
    return tex;
  },
  // Safety net, once per character model: draw the character alone under a plain light and look at the picture. If it comes out
  // nearly black on this device, step down to a simpler material (no bump picture, then the simplest lit material) and try again.
  _check(char) {
    const r = this.r, id = char.charId; if (!r || this._okIds[id] || this._checking || !char.root) return;
    const lum = this._lum(char); if (lum < 0) return;
    if (lum >= 26 || this._lvl >= 2) { this._okIds[id] = 1; if (this._lvl) console.warn('character material level', this._lvl, 'brightness', lum); return; }
    console.warn('character ' + id + ' drew too dark (' + lum.toFixed(1) + '), using a simpler material'); this._lvl++; this._okIds = {};
    char.skinned.material = char._cos.base; char._cos.m.dispose(); char._cos = null; this._apply(char);
  },
  _lum(char) {
    const r = this.r, top = char.root, sk = char.skinned, m = sk.material; this._checking = true;
    try {
      const T = this._t || (this._t = (() => { const sc = new THREE.Scene(), h = new THREE.HemisphereLight(0xffffff, 0xbbbbbb, 1), d = new THREE.DirectionalLight(0xffffff, 0.8), cam = new THREE.OrthographicCamera(-1.3, 1.3, 1.3, -1.3, 0.1, 30);
        sc.add(h); sc.add(d); h.layers.enableAll(); d.layers.enableAll(); cam.layers.enableAll(); return { sc, d, cam, rt: new THREE.WebGLRenderTarget(40, 40), px: new Uint8Array(40 * 40 * 4), col: new THREE.Color() }; })());
      const par = top.parent, vis = top.visible, mp = m.map, col = m.color.getHex(), pos = top.position.clone(), rot = top.rotation.y, sc = top.scale.clone();
      top.visible = true; m.map = char._cos.base.map; m.color.setScalar(1); top.position.set(0, 0, 0); top.rotation.y = 0; top.scale.setScalar(1); T.sc.add(top);
      T.cam.position.set(0, 1, 6); T.cam.lookAt(0, 1, 0); T.d.position.set(0.5, 2, 6);
      const rt0 = r.getRenderTarget(), a0 = r.getClearAlpha(); r.getClearColor(T.col);
      r.setRenderTarget(T.rt); r.setClearColor(0x000000, 0); r.clear(); r.render(T.sc, T.cam); r.readRenderTargetPixels(T.rt, 0, 0, 40, 40, T.px);
      r.setRenderTarget(rt0); r.setClearColor(T.col, a0);
      T.sc.remove(top); if (par) par.add(top); top.visible = vis; m.map = mp; m.color.setHex(col); top.position.copy(pos); top.rotation.y = rot; top.scale.copy(sc);
      let n = 0, s = 0; const p = T.px; for (let i = 0; i < p.length; i += 4) if (p[i + 3] > 200) { n++; s += 0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]; }
      return n > 12 ? s / n : -1;
    } catch (e) { return -1; } finally { this._checking = false; }
  },
  _wear(char, slot, key, table) {
    const A = char._acc || (char._acc = {}), cur = A[slot];
    if (cur && cur.key === key && cur.id === char.charId) return;
    if (cur) { if (cur.obj.parent) cur.obj.parent.remove(cur.obj); A[slot] = null; }
    if (!table[key]) return;
    const sk = char.skinned, F = HEAD_FIT[char.charId] || HEAD_FIT.boy, g = table[key](F, this), head = char.bones.Head; if (!g || !head) return;
    const hi = sk.skeleton.bones.indexOf(head), P = new THREE.Matrix4().compose(g.position, g.quaternion, g.scale);
    // place in model space (bind pose), then express it in Head-bone local space
    const M = new THREE.Matrix4().multiplyMatrices(sk.skeleton.boneInverses[hi], new THREE.Matrix4().multiplyMatrices(sk.bindMatrix, P));
    M.decompose(g.position, g.quaternion, g.scale); head.add(g);
    g.traverse(o => { o.layers.mask = sk.layers.mask; }); A[slot] = { key, id: char.charId, obj: g };
  },
  mat(c, r, m, em) { const k = [c, r, m, em].join(); return this._mats[k] || (this._mats[k] = new THREE.MeshStandardMaterial({ color: c, roughness: r == null ? 0.5 : r, metalness: m || 0, envMapIntensity: m ? 1.2 : 0.5, emissive: em || 0, emissiveIntensity: em ? 0.8 : 0, side: THREE.DoubleSide })); },
  // UV-space mask of the dishdasha triangles (1024², built once, shared by every boy)
  _buildMask(sk) {
    const g = sk.geometry, pos = g.attributes.position, uv = g.attributes.uv, si = g.attributes.skinIndex.array, sw = g.attributes.skinWeight.array, idx = g.index ? g.index.array : null;
    const names = sk.skeleton.bones.map(b => b.name.replace('mixamorig', '').replace(':', ''));
    const body = new Uint8Array(pos.count);
    for (let i = 0; i < pos.count; i++) { let bi = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw[i * 4 + k]; if (w > bw) { bw = w; bi = si[i * 4 + k]; } } const y = pos.getY(i), nm = names[bi]; body[i] = (BODY_BONES.test(nm) || (nm === 'Head' && y < Cosmetics.NECK_Y)) && !/Hand|Foot|Toe/.test(nm) ? 1 : 0; }
    const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, N, N); x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.lineWidth = 2; x.lineJoin = 'round';
    const tri = idx ? idx.length / 3 : pos.count / 3; x.beginPath(); let n = 0;
    for (let t = 0; t < tri; t++) {
      const a = idx ? idx[t * 3] : t * 3, b = idx ? idx[t * 3 + 1] : t * 3 + 1, d = idx ? idx[t * 3 + 2] : t * 3 + 2;
      if (!(body[a] && body[b] && body[d])) continue;
      x.moveTo(uv.getX(a) * N, uv.getY(a) * N); x.lineTo(uv.getX(b) * N, uv.getY(b) * N); x.lineTo(uv.getX(d) * N, uv.getY(d) * N); x.closePath();
      if (++n % 1500 === 0) { x.fill(); x.stroke(); x.beginPath(); }
    }
    x.fill(); x.stroke();
    this._maskCanvas = c;
  },
  NECK_Y: 1.2
};

// ---------- glasses: every builder returns a group in model space (bind pose), in front of the eyes of that character ----------
function _glassesBase(F) { const g = new THREE.Group(); g.position.set(0, F.y, F.z); g.rotation.x = F.tilt || 0.06; g.scale.setScalar(F.k); return g; }
function _temples(g, F, mat, x) { for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.024, F.arm), mat); a.position.set(s * x, 0.01, -F.arm / 2); g.add(a); } }
function _shapeMesh(pts, depth, mat) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); return new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 }), mat); }
const _heartPts = (r) => { const a = []; for (let i = 0; i < 28; i++) { const t = i / 28 * TAU; a.push([r * 0.062 * 16 * Math.pow(Math.sin(t), 3), r * 0.062 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]); } return a; };
const _starPts = (R, n, k) => { const a = []; for (let i = 0; i < n * 2; i++) { const t = Math.PI / 2 + i * Math.PI / n, r = i % 2 ? R * k : R; a.push([Math.cos(t) * r, Math.sin(t) * r]); } return a; };
function _roundGlasses(F, frame, lens, lw, lh, tube) {
  const g = _glassesBase(F), gap = F.gap / F.k;
  for (const s of [-1, 1]) {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 28), lens); l.rotation.x = Math.PI / 2; l.scale.set(lw, 0.02, lh); l.position.x = s * gap; g.add(l);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1, tube, 8, 30), frame); rim.scale.set(lw, lh, 1.6 * lh); rim.position.set(s * gap, 0, 0.004); g.add(rim);
  }
  const br = new THREE.Mesh(new THREE.TorusGeometry(Math.max(0.02, gap - lw * 0.85), 0.012, 6, 12, Math.PI), frame); br.position.set(0, lh * 0.25, 0.006); g.add(br);
  _temples(g, F, frame, gap + lw * 0.98); return g;
}
const GLASSES = {
  shades: (F, C) => _roundGlasses(F, C.mat(0x141414, 0.35, 0.4), C.mat(0x0b0d14, 0.08, 0.7), 0.12, 0.085, 0.11),
  gold: (F, C) => _roundGlasses(F, C.mat(0xf0b93a, 0.2, 0.95), C.mat(0x6a2a1a, 0.08, 0.6), 0.115, 0.11, 0.1),
  heart: (F, C) => { const g = _glassesBase(F), gap = F.gap / F.k; for (const s of [-1, 1]) { const f = _shapeMesh(_heartPts(0.15), 0.02, C.mat(0xff2f6a, 0.3, 0.1)); f.position.set(s * gap, 0, -0.01); g.add(f); const l = _shapeMesh(_heartPts(0.115), 0.012, C.mat(0x7a0c2e, 0.08, 0.6)); l.position.set(s * gap, 0, 0.012); g.add(l); } const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.022, 0.02), C.mat(0xff2f6a, 0.3, 0.1)); g.add(b); _temples(g, F, C.mat(0xff2f6a, 0.3, 0.1), gap + 0.13); return g; },
  star: (F, C) => { const g = _glassesBase(F), gap = (F.gap + 0.02) / F.k; for (const s of [-1, 1]) { const f = _shapeMesh(_starPts(0.175, 5, 0.52), 0.02, C.mat(0xffc81e, 0.3, 0.3)); f.position.set(s * gap, 0, -0.01); g.add(f); const l = _shapeMesh(_starPts(0.125, 5, 0.52), 0.012, C.mat(0x2a1260, 0.08, 0.6)); l.position.set(s * gap, 0, 0.012); g.add(l); } const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.022, 0.02), C.mat(0xffc81e, 0.3, 0.3)); g.add(b); _temples(g, F, C.mat(0xffc81e, 0.3, 0.3), gap + 0.12); return g; },
  pixel: (F, C) => {      // chunky pixel sunglasses
    const g = _glassesBase(F), gap = F.gap / F.k, p = 0.036, K = C.mat(0x101014, 0.5), W = C.mat(0xffffff, 0.5), rows = ['1111111', '1121111', '1212110', '0121100'];
    for (const s of [-1, 1]) rows.forEach((r, y) => { for (let x = 0; x < 7; x++) { const v = r[x]; if (v === '0') continue; const m = new THREE.Mesh(new THREE.BoxGeometry(p, p, 0.03), v === '2' ? W : K); m.position.set(s * (gap + 0.005) + (x - 3) * p * 1, 0.06 - y * p, 0); g.add(m); } });
    const b = new THREE.Mesh(new THREE.BoxGeometry(gap * 1.2, p, 0.03), K); b.position.y = 0.06; g.add(b); _temples(g, F, K, gap + 0.12); return g;
  },
  ski: (F, C) => {        // wide curved visor
    const g = _glassesBase(F), w = F.gap / F.k + 0.16, R = w / Math.sin(0.95), mk = (r, h, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 36, 1, true, -0.95, 1.9), mat); m.position.z = -R + 0.04; return m; };
    g.add(mk(R, 0.2, C.mat(0x151a2a, 0.5)), mk(R + 0.012, 0.15, C.mat(0xff7a1e, 0.08, 0.8, 0x3a1200))); _temples(g, F, C.mat(0xff4f8a, 0.6), w * 0.9); return g;
  },
  cinema: (F, C) => {     // red / blue 3D glasses
    const g = _glassesBase(F), gap = F.gap / F.k, fr = C.mat(0xffffff, 0.6);
    for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.17, 0.02), fr); f.position.x = s * gap; g.add(f); const l = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.12, 0.03), s < 0 ? C.mat(0xe0202a, 0.1, 0.3, 0x40000a) : C.mat(0x1c7cff, 0.1, 0.3, 0x001a4a)); l.position.set(s * gap, 0, 0.004); g.add(l); }
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.02), fr); b.position.y = 0.03; g.add(b); _temples(g, F, fr, gap + 0.12); return g;
  }
};
// ---------- hats: built around a head of radius 0.3, scaled per character, sitting at HEAD_FIT.hy ----------
function _hatBase(F) { const g = new THREE.Group(); g.position.set(0, F.hy, F.hz); g.scale.setScalar(F.hr / 0.3); g.rotation.x = F.ht || -0.06; return g; }
function _lathe(pts, mat, n) { return new THREE.Mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n || 28), mat); }
const HATS = {
  crown: (F, C) => {
    const g = _hatBase(F), au = C.mat(0xffc531, 0.22, 0.9, 0x3a2200), n = 8, s = new THREE.Shape(), W = TAU * 0.25;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.262, 0.25, 0.08, 40, 1, true), au); band.position.y = 0.03; g.add(band);
    for (let i = 0; i < n; i++) { const a = i / n * TAU, c = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.2, 4, 1), au); c.scale.z = 0.22; c.position.set(Math.sin(a) * 0.256, 0.15, Math.cos(a) * 0.256); c.rotation.y = a; g.add(c); const b = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), i % 2 ? C.mat(0xe0264f, 0.15, 0.3, 0x3a0010) : C.mat(0x2f8bff, 0.15, 0.3, 0x001a4a)); b.position.set(Math.sin(a) * 0.262, 0.26, Math.cos(a) * 0.262); g.add(b); }
    for (let i = 0; i < 10; i++) { const a = (i + 0.5) / 10 * TAU, b = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), C.mat(0xfff4d0, 0.2, 0.2)); b.position.set(Math.sin(a) * 0.262, 0.03, Math.cos(a) * 0.262); g.add(b); }
    return g;
  },
  party: (F, C) => {
    const g = _hatBase(F), c = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.44, 28, 1, true), C.mat(0xff4f9a, 0.6)); c.position.y = 0.2; g.add(c);
    [0x38c8ff, 0xffd23c, 0x8be04a].forEach((k, i) => { const r = 0.2 * (1 - (0.1 + i * 0.12) / 0.44), t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.016, 8, 30), C.mat(k, 0.5)); t.rotation.x = Math.PI / 2; t.position.y = 0.08 + i * 0.12; g.add(t); });
    const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.065, 1), C.mat(0xffd23c, 0.8)); p.position.y = 0.44; g.add(p); g.rotation.z = -0.14; return g;
  },
  dallah: (F, C) => {     // Arabic coffee pot
    const g = _hatBase(F), au = C.mat(0xe0a63a, 0.25, 0.9), b = _lathe([[0, 0], [0.16, 0], [0.18, 0.03], [0.19, 0.1], [0.15, 0.2], [0.085, 0.27], [0.08, 0.3], [0.12, 0.36]], au); g.add(b);
    const lid = _lathe([[0.125, 0.36], [0.1, 0.4], [0.04, 0.45], [0.015, 0.5], [0.03, 0.53], [0, 0.56]], C.mat(0xc98a22, 0.3, 0.9)); g.add(lid);
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 8, 24, Math.PI), au); h.position.set(-0.13, 0.2, 0); h.rotation.z = Math.PI / 2; g.add(h);
    const cv = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.14, 0.14, 0), new THREE.Vector3(0.28, 0.2, 0), new THREE.Vector3(0.27, 0.35, 0)), sp = new THREE.Mesh(new THREE.TubeGeometry(cv, 12, 0.024, 8), au); g.add(sp); return g;
  },
  sandal: (F, C) => { const g = _hatBase(F), s = makeSandalMesh('sadu'); s.scale.setScalar(2.7); s.position.y = 0.1; s.rotation.set(0.06, 0.5, 0.1); g.add(s); return g; },
  propeller: (F, C) => {
    const g = _hatBase(F), cols = [0xff4040, 0xffd23c, 0x38a8ff, 0x49c95a];
    for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.27, 6, 10, i / 8 * TAU, TAU / 8, 0, Math.PI / 2), C.mat(cols[i % 4], 0.6)); m.scale.y = 0.72; m.position.y = -0.04; g.add(m); }
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 24, 1, false, -1, 2), C.mat(0xff4040, 0.6)); brim.position.set(0, -0.02, 0.17); brim.scale.set(1, 1, 1.1); g.add(brim);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.1, 8), C.mat(0x333333, 0.5)); st.position.y = 0.2; g.add(st);
    const pr = new THREE.Group(); for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.012, 0.06), C.mat(s < 0 ? 0xffd23c : 0x38a8ff, 0.5)); b.position.x = s * 0.11; b.rotation.x = s * 0.35; pr.add(b); } pr.position.y = 0.25; g.add(pr);
    pr.children[0].onBeforeRender = () => { pr.rotation.y = performance.now() * 0.012; }; return g;
  },
  halo: (F, C) => { const g = _hatBase(F), t = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.028, 10, 44), C.mat(0xffe58a, 0.3, 0.2, 0xffc83a)); t.rotation.x = Math.PI / 2; t.position.y = 0.2; g.add(t); return g; },
  cone: (F, C) => {       // traffic cone
    const g = _hatBase(F), o = C.mat(0xff6a14, 0.6), w = C.mat(0xffffff, 0.6);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.46), o); g.add(b);
    g.add(_lathe([[0.19, 0.02], [0.15, 0.14]], o), _lathe([[0.152, 0.14], [0.112, 0.25]], w), _lathe([[0.112, 0.25], [0.084, 0.33]], o), _lathe([[0.085, 0.33], [0.058, 0.41]], w), _lathe([[0.058, 0.41], [0.03, 0.49], [0, 0.49]], o)); g.rotation.z = 0.12; return g;
  }
};
window.Cosmetics = Cosmetics;
