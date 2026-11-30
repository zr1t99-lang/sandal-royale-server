/* ===== 08f FX: GPU particle bursts (2 pooled THREE.Points systems: additive glow + alpha smoke/dust), floor shock-rings,
   camera shake, and DOM floating texts ("+1", "-1 ❤") projected from world space. Cheap enough for phones:
   fixed pools, one draw call per system, CPU integration in typed arrays. ===== */
const FX = {
  ready: false, shakeT: 0, shakeA: 0, shakeV: new THREE.Vector3(), texts: [], rings: [],
  init(scene) {
    if (this.ready) return; this.scene = scene; this.ready = true;
    const tex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.75)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
      const t = new THREE.CanvasTexture(c); return t; })();
    this.add = this._sys(700, tex, THREE.AdditiveBlending);
    this.alp = this._sys(500, tex, THREE.NormalBlending);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 40), ringMat.clone()); m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); this.rings.push({ m, t: 1, d: 0.5, r: 1 }); }
    const L = this.layer = document.createElement('div'); L.id = 'fx-layer';
    L.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:31;overflow:hidden';
    document.body.appendChild(L);
    const css = document.createElement('style'); css.textContent = `
#fx-layer .ft{position:absolute;left:0;top:0;white-space:nowrap;font-family:'Lilita One','Arial Black',Arial,sans-serif;font-weight:800;font-size:clamp(16px,6vh,30px);color:#fff;text-shadow:0 3px 0 rgba(60,20,0,.75),0 0 12px rgba(0,0,0,.35);will-change:transform,opacity;direction:ltr}
#fx-layer .ft.gold{color:#ffd23c}#fx-layer .ft.red{color:#ff5a5a}#fx-layer .ft.big{font-size:clamp(20px,8vh,40px)}#fx-layer .ft.ar{font-family:'Baloo Bhaijaan 2','Tajawal',system-ui;direction:rtl}
body.mode-menu #fx-layer{display:none}`;
    document.head.appendChild(css);
  },
  _sys(N, tex, blending) {
    const geo = new THREE.BufferGeometry(), P = new Float32Array(N * 3), C = new Float32Array(N * 3), S = new Float32Array(N), A = new Float32Array(N);
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(S, 1)); geo.setAttribute('aAlpha', new THREE.BufferAttribute(A, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: tex }, uScale: { value: 400 } }, transparent: true, depthWrite: false, blending, vertexColors: true,
      vertexShader: 'attribute float aSize;attribute float aAlpha;varying vec3 vC;varying float vA;uniform float uScale;void main(){vC=color;vA=aAlpha;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=aSize*uScale/max(0.1,-mv.z);gl_Position=projectionMatrix*mv;}',
      fragmentShader: 'uniform sampler2D map;varying vec3 vC;varying float vA;void main(){vec4 t=texture2D(map,gl_PointCoord);gl_FragColor=vec4(vC,t.a*vA);}'
    });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 5; this.scene.add(pts);
    return { N, geo, P, C, S, A, pts, mat, live: 0, p: Array.from({ length: N }, () => ({ on: false })) , cur: 0 };
  },
  // o: { n, pos, spread, up, speed, life:[a,b], size:[a,b], end (size multiplier at death), color(s), grav, drag, alpha }
  emit(sys, o) {
    if (!this.ready) return; const s = sys === 'alpha' ? this.alp : this.add, cols = Array.isArray(o.color[0]) ? o.color : [o.color];
    const n = Math.round(o.n * (FX.q || 1));
    for (let k = 0; k < n; k++) {
      const i = s.cur = (s.cur + 1) % s.N, p = s.p[i];
      const a = Math.random() * Math.PI * 2, el = (o.cone == null ? (Math.random() * 2 - 1) : (1 - Math.random() * o.cone)), r = Math.sqrt(1 - el * el), sp = (o.speed || 1) * (0.4 + Math.random() * 0.6);
      p.on = true; p.x = o.pos.x + (Math.random() - 0.5) * (o.spread || 0); p.y = o.pos.y + (Math.random() - 0.5) * (o.spreadY ?? o.spread ?? 0); p.z = o.pos.z + (Math.random() - 0.5) * (o.spread || 0);
      p.vx = Math.cos(a) * r * sp + (o.vx || 0); p.vy = el * sp + (o.up || 0); p.vz = Math.sin(a) * r * sp + (o.vz || 0);
      if (o.flat) p.vy = (o.up || 0) + Math.random() * 0.3;
      p.l = 0; p.L = o.life[0] + Math.random() * (o.life[1] - o.life[0]); p.s0 = o.size[0] + Math.random() * (o.size[1] - o.size[0]); p.s1 = p.s0 * (o.end ?? 1);
      p.g = o.grav || 0; p.dr = o.drag || 0; p.a0 = o.alpha ?? 1; const c = cols[(Math.random() * cols.length) | 0]; p.r = c[0]; p.gc = c[1]; p.b = c[2];
    }
  },
  ring(pos, color, r, d) { if (!this.ready) return; const R = this.rings.find(x => x.t >= 1) || this.rings[0]; R.t = 0; R.d = d || 0.45; R.r = r || 1.6; R.m.material.color.set(color || 0xffd27a); R.m.position.set(pos.x, 0.04, pos.z); R.m.visible = true; },
  shake(a, d) { if (Profile.d.settings.shake === false) return; this.shakeA = Math.max(this.shakeA * (this.shakeT > 0 ? 1 : 0), a); this.shakeT = Math.max(this.shakeT, d || 0.3); this.shakeD = Math.max(this.shakeT, d || 0.3); },
  text(pos, txt, cls, opt) {
    if (!this.ready) return; const e = document.createElement('div'); e.className = 'ft ' + (cls || ''); e.textContent = txt; this.layer.appendChild(e);
    this.texts.push({ e, x: pos.x, y: pos.y, z: pos.z, t: 0, d: (opt && opt.d) || 1.1, rise: (opt && opt.rise) ?? 0.9 });
  },
  clear() { [this.add, this.alp].forEach(s => { if (!s) return; s.p.forEach(p => p.on = false); }); this.texts.forEach(t => t.e.remove()); this.texts = []; this.rings.forEach(r => { r.t = 1; r.m.visible = false; }); this.shakeT = 0; },
  // presets -----------------------------------------------------------------
  impact(pos, strong) {
    this.emit('add', { n: strong ? 22 : 14, pos, speed: 3.2, life: [0.2, 0.45], size: [0.09, 0.18], end: 0.2, color: [[1, 0.95, 0.6], [1, 0.75, 0.3], [1, 1, 1]], grav: 4, drag: 2.5 });
    this.emit('alpha', { n: 7, pos, spread: 0.2, speed: 0.9, life: [0.35, 0.6], size: [0.18, 0.3], end: 2.2, color: [[0.85, 0.78, 0.68]], alpha: 0.55, drag: 3 });
    this.emit('add', { n: 1, pos, speed: 0, life: [0.12, 0.12], size: [0.9, 0.9], end: 1.6, color: [1, 0.9, 0.6], alpha: 0.9 });
  },
  dust(pos, r) { this.emit('alpha', { n: 16, pos: { x: pos.x, y: 0.08, z: pos.z }, spread: (r || 0.5), spreadY: 0.05, speed: 1.6, flat: true, up: 0.25, life: [0.4, 0.8], size: [0.25, 0.45], end: 2.4, color: [[0.82, 0.74, 0.64], [0.7, 0.62, 0.52]], alpha: 0.5, drag: 3.2 }); this.ring(pos, 0xffe0b0, (r || 0.5) * 1.8, 0.35); },
  explosion(pos) {
    const p = { x: pos.x, y: pos.y || 1.0, z: pos.z };
    this.emit('add', { n: 1, pos: p, speed: 0, life: [0.18, 0.18], size: [4.5, 4.5], end: 1.4, color: [1, 0.85, 0.5], alpha: 1 });
    this.emit('add', { n: 46, pos: p, spread: 0.3, speed: 4.2, life: [0.35, 0.8], size: [0.35, 0.7], end: 0.1, color: [[1, 0.55, 0.12], [1, 0.8, 0.25], [1, 0.35, 0.08]], grav: -1.5, drag: 3 });
    this.emit('add', { n: 36, pos: p, speed: 8, life: [0.3, 0.7], size: [0.06, 0.12], end: 0.3, color: [[1, 0.9, 0.5], [1, 0.6, 0.2]], grav: 9, drag: 1.2 });
    this.emit('alpha', { n: 30, pos: p, spread: 0.6, speed: 1.6, up: 1.2, life: [1.0, 2.0], size: [0.6, 1.1], end: 2.6, color: [[0.22, 0.2, 0.2], [0.35, 0.32, 0.3], [0.15, 0.13, 0.13]], alpha: 0.75, grav: -0.6, drag: 1.6 });
    this.ring(p, 0xffa040, 3.2, 0.5);
  },
  sparks(pos, k) { this.emit('add', { n: k || 2, pos, spread: 0.08, speed: 1.6, up: 0.8, life: [0.25, 0.5], size: [0.04, 0.08], end: 0.2, color: [[1, 0.8, 0.3], [1, 0.5, 0.1], [1, 1, 0.6]], grav: 5, drag: 0.8 }); },
  smoke(pos, k, dark) { this.emit('alpha', { n: k || 1, pos, spread: 0.1, speed: 0.25, up: 0.6, life: [0.7, 1.3], size: [0.14, 0.24], end: 3, color: dark ? [[0.2, 0.18, 0.18]] : [[0.55, 0.52, 0.5]], alpha: dark ? 0.6 : 0.4, drag: 1 }); },
  sparkle(pos, k) { this.emit('add', { n: k || 10, pos, spread: 0.3, speed: 1.6, up: 0.6, life: [0.35, 0.7], size: [0.06, 0.14], end: 0.1, color: [[1, 0.85, 0.3], [1, 1, 0.7], [1, 0.7, 0.2]], grav: 1.5, drag: 1.5 }); },
  trail(pos, col) { this.emit('add', { n: 1, pos, spread: 0.04, speed: 0.15, life: [0.22, 0.35], size: [0.1, 0.16], end: 0.2, color: col, drag: 2 }); },
  // per frame ----------------------------------------------------------------
  update(dt, camera, heightPx) {
    if (!this.ready) return;
    const sc = heightPx / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
    [this.add, this.alp].forEach(s => {
      s.mat.uniforms.uScale.value = sc; let n = 0;
      for (let i = 0; i < s.N; i++) {
        const p = s.p[i]; if (!p.on) { s.A[i] = 0; s.S[i] = 0; continue; }
        p.l += dt; if (p.l >= p.L) { p.on = false; s.A[i] = 0; s.S[i] = 0; continue; }
        const k = Math.exp(-p.dr * dt); p.vx *= k; p.vz *= k; p.vy = p.vy * k - p.g * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0.02) { p.y = 0.02; p.vy *= -0.3; }
        const f = p.l / p.L; s.P[i * 3] = p.x; s.P[i * 3 + 1] = p.y; s.P[i * 3 + 2] = p.z; s.C[i * 3] = p.r; s.C[i * 3 + 1] = p.gc; s.C[i * 3 + 2] = p.b;
        s.S[i] = p.s0 + (p.s1 - p.s0) * f; s.A[i] = p.a0 * (f < 0.1 ? f / 0.1 : 1 - (f - 0.1) / 0.9); n++;
      }
      s.live = n; ['position', 'color', 'aSize', 'aAlpha'].forEach(a => s.geo.attributes[a].needsUpdate = true); s.pts.visible = n > 0;
    });
    this.rings.forEach(R => { if (R.t >= 1) return; R.t = Math.min(1, R.t + dt / R.d); const s = 0.2 + R.t * R.r; R.m.scale.set(s, s, s); R.m.material.opacity = 0.75 * (1 - R.t); if (R.t >= 1) R.m.visible = false; });
    // shake (decaying noise)
    if (this.shakeT > 0) { this.shakeT -= dt; const a = this.shakeA * Math.max(0, this.shakeT / (this.shakeD || 0.3)), t = performance.now() / 1000; this.shakeV.set(Math.sin(t * 71) * a, Math.sin(t * 53 + 1.7) * a * 0.7, Math.sin(t * 61 + 3.1) * a); } else this.shakeV.set(0, 0, 0);
    // floating texts
    const v = new THREE.Vector3(), W = innerWidth, H = innerHeight;
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const T = this.texts[i]; T.t += dt; const f = T.t / T.d;
      if (f >= 1) { T.e.remove(); this.texts.splice(i, 1); continue; }
      v.set(T.x, T.y + f * T.rise, T.z).project(camera);
      if (v.z > 1) { T.e.style.opacity = 0; continue; }
      const x = (v.x * 0.5 + 0.5) * W, y = (-v.y * 0.5 + 0.5) * H, s = f < 0.15 ? 0.6 + f / 0.15 * 0.5 : 1.1 - Math.min(0.1, (f - 0.15));
      T.e.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-50%) scale(' + s.toFixed(3) + ')'; T.e.style.opacity = f > 0.7 ? (1 - f) / 0.3 : 1;
    }
  }
};
window.FX = FX;
