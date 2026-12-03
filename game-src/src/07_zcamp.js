/* ===== 07z second map: «الكشتة», a desert camp at night (tent, camp fire, pick-up truck, camels) =====
   Built the first time it is needed. Same light count as the room (1 hemisphere + 6 point lights) so no shader is recompiled on a map change. */
const CAMP_ROOM = { minX: -9, maxX: 9, minZ: -7, maxZ: 7, H: 5.2 };

Tex.sand = function () {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#c98a52'; g.fillRect(0, 0, w, h); const R = rng(9);
    for (let i = 0; i < 60; i++) { const x = R() * w, y = R() * h, r = 30 + R() * 70, q = g.createRadialGradient(x, y, 0, x, y, r), c = R() > 0.5 ? '235,170,105' : '150,88,60'; q.addColorStop(0, 'rgba(' + c + ',.16)'); q.addColorStop(1, 'rgba(' + c + ',0)'); g.fillStyle = q; [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]].forEach(o => { g.save(); g.translate(o[0], o[1]); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); }); }
    for (let k = 0; k < 16; k++) {                      // wind ripples (tile in both directions)
      const y0 = k * 32; g.lineWidth = 7; g.strokeStyle = 'rgba(120,66,44,.20)'; const line = d => { g.beginPath(); for (let x = -8; x <= w + 8; x += 8) { const y = y0 + d + Math.sin(x / w * TAU * 2 + k * 0.9) * 7 + Math.sin(x / w * TAU * 5 + k * 2.1) * 3; x < 0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); };
      line(0); g.lineWidth = 4; g.strokeStyle = 'rgba(255,205,140,.22)'; line(-6);
    }
    for (let i = 0; i < 5000; i++) { g.fillStyle = R() > 0.5 ? 'rgba(255,220,160,.16)' : 'rgba(90,46,30,.16)'; g.fillRect(R() * w, R() * h, 1.5, 1.5); }
  }, { repeat: [1, 1], aniso: 8 });
};
// woven tent cloth: wide dark bands with a sadu strip
Tex.tent = function () {
  return canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#2a1c26'; g.fillRect(0, 0, w, h);
    [[0, 70, '#8e1c33'], [70, 14, '#f0c35a'], [84, 44, '#f3e6cc'], [128, 14, '#f0c35a'], [142, 70, '#3a2350'], [300, 60, '#8e1c33'], [360, 12, '#f0c35a']].forEach(b => { g.fillStyle = b[2]; g.fillRect(0, b[0], w, b[1]); });
    g.fillStyle = '#8e1c33'; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * 32, 128); g.lineTo(i * 32 + 16, 86); g.lineTo(i * 32 + 32, 128); g.fill(); }
    g.fillStyle = '#f0c35a'; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * 32 + 16, 160); g.lineTo(i * 32 + 28, 177); g.lineTo(i * 32 + 16, 194); g.lineTo(i * 32 + 4, 177); g.fill(); }
    g.fillStyle = '#f3e6cc'; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * 32, 356); g.lineTo(i * 32 + 16, 306); g.lineTo(i * 32 + 32, 356); g.fill(); }
    for (let y = 0; y < h; y += 3) { g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(0, y, w, 1); } for (let x = 0; x < w; x += 3) { g.fillStyle = 'rgba(255,255,255,.04)'; g.fillRect(x, 0, 1, h); }
  }, { repeat: [1, 1], aniso: 8 });
};

function buildCamp(scene) {
  const g = new THREE.Group(); scene.add(g); g.visible = false;
  const R = rng(77), B = new Batch(), { minX, maxX, minZ, maxZ } = CAMP_ROOM;
  const ctx = { scene: g, batch: B, cw: new CollisionWorld(minX, maxX, minZ, maxZ) }, anim = [];
  const std = (c, r, m, e) => new THREE.MeshStandardMaterial({ color: c, roughness: r === undefined ? 0.9 : r, metalness: m || 0, emissive: e || 0, envMapIntensity: 0.25 });
  const M = { wood: std(0x7a4a2a), woodD: std(0x4a2a1c), rock: std(0x9a7468, 0.95), rockD: std(0x6e4e58, 0.95), metal: std(0x3a3440, 0.4, 0.7), steel: std(0xc8ccd4, 0.3, 0.8), blue: std(0x2f8fd8, 0.5), red: std(0xc8283a, 0.6), white: std(0xf6efe2, 0.7), cream: std(0xead9bb, 0.95), char: std(0x1c1418, 1), green: std(0x3f8f4a, 0.8), rope: std(0xd8b880, 1) };
  const glow = (x, y, z, s, op, col) => { const m = MAT.glowWarm.clone(); m.opacity = op; if (col) m.color.set(col); const sp = new THREE.Sprite(m); sp.position.set(x, y, z); sp.scale.set(s, s, 1); g.add(sp); return sp; };
  const shadow = (x, z, w, d, op) => addFloorShadow(ctx, x, z, w, d, 0, op);

  // ---- sky, stars, moon ----
  const sky = new THREE.Mesh(new THREE.SphereGeometry(52, 32, 20), new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false, map: canvasTex(2048, 1024, (c, w, h) => {
    const q = c.createLinearGradient(0, 0, 0, h * 0.56); [[0, '#120a34'], [0.35, '#2b1660'], [0.62, '#5b2a86'], [0.8, '#a8468c'], [0.92, '#e8785f'], [1, '#ffb066']].forEach(s => q.addColorStop(s[0], s[1])); c.fillStyle = q; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 520; i++) { const y = Math.pow(R(), 1.5) * h * 0.42, s = R() < 0.05 ? 1.7 : 0.5 + R() * 0.7; c.fillStyle = 'rgba(255,' + (225 + R() * 30 | 0) + ',' + (200 + R() * 55 | 0) + ',' + (0.35 + R() * 0.6) + ')'; c.beginPath(); c.arc(R() * w, y, s, 0, TAU); c.fill(); }
    c.save(); c.translate(w * 0.3, h * 0.16); c.rotate(-0.2); const mw = c.createRadialGradient(0, 0, 0, 0, 0, 160); mw.addColorStop(0, 'rgba(190,140,255,.20)'); mw.addColorStop(1, 'rgba(190,140,255,0)'); c.scale(2.2, 0.34); c.fillStyle = mw; c.fillRect(-170, -170, 340, 340); c.restore();
  }) })); sky.renderOrder = -2; g.add(sky);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(2.6, 40), new THREE.MeshBasicMaterial({ transparent: true, map: canvasTex(256, 256, c => { c.clearRect(0, 0, 256, 256); const q = c.createRadialGradient(105, 100, 10, 128, 128, 126); q.addColorStop(0, '#fffbe6'); q.addColorStop(1, '#ffe2a0'); c.fillStyle = q; c.beginPath(); c.arc(128, 128, 126, 0, TAU); c.fill(); c.fillStyle = 'rgba(214,164,110,.35)'; [[90, 90, 24], [160, 140, 32], [110, 180, 18], [180, 80, 14], [70, 140, 12]].forEach(k => { c.beginPath(); c.arc(k[0], k[1], k[2], 0, TAU); c.fill(); }); }) }));
  moon.position.set(15, 14.5, -38); moon.lookAt(0, 1, 0); g.add(moon); { const mg = glow(14, 13.6, -35, 14, 0.4, 0xffd9a0); mg.renderOrder = -1; mg.material.depthTest = false; moon.renderOrder = -1; }

  // ---- sand: flat in the play area, dunes outside ----
  const dune = (x, z) => { const d = Math.hypot(Math.max(0, Math.abs(x) - 11.5), Math.max(0, Math.abs(z) - 9.5)); if (d <= 0) return 0; const k = Math.min(1, d / 14); return k * k * (3 - 2 * k) * (1.7 + 1.7 * Math.sin(x * 0.17 + z * 0.09) + 1.1 * Math.sin(z * 0.24 - x * 0.11 + 1.3) + d * 0.035); };
  const sg = new THREE.PlaneGeometry(96, 96, 96, 96); sg.rotateX(-Math.PI / 2); const sp = sg.attributes.position, sc = new Float32Array(sp.count * 3), su = sg.attributes.uv, c0 = new THREE.Color(0xffffff), c1 = new THREE.Color(0xa0618c), cc = new THREE.Color();
  for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), z = sp.getZ(i); sp.setY(i, dune(x, z)); su.setXY(i, x / 4.5, z / 4.5); cc.copy(c0).lerp(c1, clamp((Math.hypot(x, z) - 12) / 26, 0, 1)); sc[i * 3] = cc.r; sc[i * 3 + 1] = cc.g; sc[i * 3 + 2] = cc.b; }
  sg.setAttribute('color', new THREE.BufferAttribute(sc, 3)); sg.computeVertexNormals();
  g.add(new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ map: Tex.sand(), vertexColors: true, roughness: 1, envMapIntensity: 0.15 })));

  // ---- low sadu wind-break around the arena, with lantern posts ----
  const tent = Tex.tent(), cloth = new THREE.MeshStandardMaterial({ map: tent, roughness: 1, side: THREE.DoubleSide, envMapIntensity: 0.1 });
  const strip = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2)), p = new THREE.PlaneGeometry(L, 0.78, n * 4, 1), a = p.attributes.position, u = p.attributes.uv; for (let i = 0; i < a.count; i++) { const t = a.getX(i) / L + 0.5; if (a.getY(i) > 0) a.setY(i, a.getY(i) - Math.abs(Math.sin(t * n * Math.PI)) * 0.1); u.setXY(i, t * L / 2, 0.58 + u.getY(i) * 0.42); } p.computeVertexNormals(); const m = new THREE.Mesh(p, cloth); m.position.set((x0 + x1) / 2, 0.42, (z0 + z1) / 2); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); g.add(m); for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), z = lerp(z0, z1, i / n); B.add(M.wood, new THREE.CylinderGeometry(0.045, 0.055, 1.05, 8), MX(x, 0.52, z)); } };
  const X0 = minX - 0.25, X1 = maxX + 0.25, Z0 = minZ - 0.25, Z1 = maxZ + 0.25;
  strip(X0, Z1, X1, Z1); strip(X0, Z0, X0, Z1); strip(X0, Z0, -4.2, Z0); strip(7.6, Z0, X1, Z0); strip(X1, Z0, X1, Z1);
  const lampG = new THREE.CylinderGeometry(0.1, 0.12, 0.2, 10), capG = new THREE.ConeGeometry(0.15, 0.12, 10);
  [[X0, Z0], [X1, Z0], [X0, Z1], [X1, Z1], [0, Z1], [X0, 0.2], [X1, -0.4], [-4.2, Z0], [7.6, Z0], [5, Z1], [-5, Z1]].forEach(p => { B.add(M.woodD, new THREE.CylinderGeometry(0.06, 0.075, 1.6, 8), MX(p[0], 0.8, p[1])); B.add(MAT.warmEmit, lampG, MX(p[0], 1.72, p[1])); B.add(MAT.brass, capG, MX(p[0], 1.88, p[1])); glow(p[0], 1.72, p[1], 1.5, 0.75); });

  // ---- the big tent (behind the back edge, open to the arena) ----
  const tx = 1.7, tw = 11.4, td = 4.6, zf = minZ - 0.5, zb = zf - td;
  const roof = new THREE.BufferGeometry(), rp = [], ru = [], ri = [], N = 24, K = 5, prof = [[zf + 0.7, 2.35], [zf - 0.5, 2.75], [zf - 2.0, 3.35], [zf - 3.6, 2.45], [zb - 0.2, 0.9]];
  for (let k = 0; k < K; k++) for (let i = 0; i <= N; i++) { const t = i / N, peak = Math.abs(Math.sin(t * 3 * Math.PI)), e = Math.sin(t * Math.PI); rp.push(tx - tw / 2 + t * tw, prof[k][1] - (1 - peak) * 0.42 * (k < 4 ? 1 : 0.3) - (1 - Math.min(1, e * 3)) * (k < 4 ? 0.7 : 0.4), prof[k][0]); ru.push(t * 6, k / (K - 1) * 1.6); }
  for (let k = 0; k < K - 1; k++) for (let i = 0; i < N; i++) { const a = k * (N + 1) + i; ri.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); }
  roof.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); roof.setAttribute('uv', new THREE.Float32BufferAttribute(ru, 2)); roof.setIndex(ri); roof.computeVertexNormals(); g.add(new THREE.Mesh(roof, cloth));
  [0, 1, 2, 3].forEach(i => { const x = tx - tw / 2 + 0.35 + i * (tw - 0.7) / 3; B.add(M.wood, new THREE.CylinderGeometry(0.06, 0.07, 2.6, 8), MX(x, 1.2, zf + 0.55)); });
  [0, 1, 2].forEach(i => { const x = tx - tw / 2 + tw * (i * 2 + 1) / 6; B.add(M.wood, new THREE.CylinderGeometry(0.07, 0.08, 3.3, 8), MX(x, 1.6, zf - 2)); glow(x, 1.9, zf - 0.8, 2.6, 0.6); B.add(MAT.warmEmit, lampG, MX(x, 2.1, zf - 0.8)); B.add(MAT.brass, capG, MX(x, 2.27, zf - 0.8)); });
  const backM = new THREE.MeshStandardMaterial({ map: tent, roughness: 1, color: 0xffd8c0, side: THREE.DoubleSide, emissive: 0x2a0c10, envMapIntensity: 0.1 }), bp = new THREE.PlaneGeometry(tw, 2.2), bu = bp.attributes.uv; for (let i = 0; i < bu.count; i++) bu.setXY(i, bu.getX(i) * 6, bu.getY(i)); const bk = new THREE.Mesh(bp, backM); bk.position.set(tx, 1.05, zb); g.add(bk);
  const rugT = Tex.rugModern(), rug = (x, z, w, d, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: rugT, roughness: 1, envMapIntensity: 0.1 })); m.rotation.set(-Math.PI / 2, 0, ry || 0); m.position.set(x, 0.02, z); g.add(m); };
  rug(tx, zf - 2, tw - 0.4, td - 0.4);
  const cush = (x, y, z, w, h, d, mat, ry, rx) => B.add(mat, roundedBox(w, h, d, 0.08, 3, 0.9), MX(x, y, z, rx || 0, ry || 0));
  for (let i = 0; i < 5; i++) { const x = tx - 4.4 + i * 2.2; cush(x, 0.17, zb + 0.55, 2.1, 0.32, 0.85, MAT.gray); cush(x, 0.55, zb + 0.3, 1.9, 0.55, 0.25, i % 2 ? MAT.cushionA : MAT.cushionB, 0, -0.15); }
  [-1, 1].forEach(s => { for (let i = 0; i < 2; i++) { cush(tx + s * (tw / 2 - 0.75), 0.17, zf - 1.2 - i * 1.5, 0.85, 0.32, 1.4, MAT.gray); cush(tx + s * (tw / 2 - 0.5), 0.5, zf - 1.2 - i * 1.5, 0.25, 0.5, 1.2, MAT.cushionA, 0); } });
  B.add(MAT.brass, new THREE.CylinderGeometry(0.75, 0.75, 0.05, 28), MX(tx, 0.32, zf - 2)); B.add(M.woodD, new THREE.CylinderGeometry(0.4, 0.5, 0.3, 16), MX(tx, 0.15, zf - 2)); addDallah(g, tx, zf - 2, 1, 0); g.children[g.children.length - 1].position.y = 0.345;

  // ---- camp fire with floor seats ----
  const F = { x: -4.4, z: 3.3 }; rug(F.x, F.z, 5.4, 4.6); ctx.cw.addCircle('fire', F.x, F.z, 0.72, 0.55);
  const pit = new THREE.Mesh(new THREE.CircleGeometry(0.85, 32), new THREE.MeshBasicMaterial({ color: 0x2a1410 })); pit.rotation.x = -Math.PI / 2; pit.position.set(F.x, 0.028, F.z); g.add(pit);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; B.add(i % 3 ? M.rock : M.rockD, new THREE.DodecahedronGeometry(0.17 + R() * 0.05, 0), MX(F.x + Math.cos(a) * 0.72, 0.1, F.z + Math.sin(a) * 0.72, R() * 3, R() * 3, 0)); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; B.add(i % 2 ? M.woodD : M.char, new THREE.CylinderGeometry(0.07, 0.085, 0.85, 8), MX(F.x + Math.cos(a) * 0.2, 0.28, F.z + Math.sin(a) * 0.2, Math.sin(a) * 0.75, 0, -Math.cos(a) * -0.75)); }
  const flames = []; const fTex = canvasTex(64, 128, c => { c.clearRect(0, 0, 64, 128); const q = c.createRadialGradient(32, 92, 2, 32, 80, 60); q.addColorStop(0, 'rgba(255,250,210,1)'); q.addColorStop(0.3, 'rgba(255,190,70,.9)'); q.addColorStop(0.7, 'rgba(255,90,30,.5)'); q.addColorStop(1, 'rgba(255,60,20,0)'); c.fillStyle = q; c.beginPath(); c.moveTo(32, 2); c.bezierCurveTo(46, 40, 62, 60, 56, 96); c.bezierCurveTo(52, 124, 12, 124, 8, 96); c.bezierCurveTo(2, 60, 18, 40, 32, 2); c.fill(); });
  for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: fTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85 })); s.center.set(0.5, 0.08); s.position.set(F.x + (R() - 0.5) * 0.45, 0.12, F.z + (R() - 0.5) * 0.45); s.userData = { p: R() * 9, h: 0.75 + R() * 0.55 }; g.add(s); flames.push(s); }
  const fGlow = glow(F.x, 0.6, F.z, 4.4, 0.7, 0xffa050);
  const seat = (x, z, w, d) => { cush(x, 0.2, z, w, 0.38, d, MAT.beige); ctx.cw.addBox('seat', x, z, w, d, 0.5); shadow(x, z, w + 0.5, d + 0.5, 0.6); };
  seat(F.x, F.z + 2.35, 2.8, 0.7); seat(F.x - 2.75, F.z, 0.7, 2.8);
  cush(F.x - 0.8, 0.58, F.z + 2.5, 0.55, 0.42, 0.2, MAT.cushionB, 0, 0.25); cush(F.x + 0.7, 0.58, F.z + 2.5, 0.55, 0.42, 0.2, MAT.cushionA, 0, 0.25); cush(F.x - 2.9, 0.58, F.z - 0.6, 0.2, 0.42, 0.55, MAT.cushionB); cush(F.x - 2.9, 0.58, F.z + 0.7, 0.2, 0.42, 0.55, MAT.cushionA);
  // coffee pot hung over the fire
  [0, 1, 2].forEach(i => { const a = i / 3 * TAU + 0.5; B.add(M.metal, new THREE.CylinderGeometry(0.025, 0.025, 1.5, 6), MX(F.x + Math.cos(a) * 0.32, 0.72, F.z + Math.sin(a) * 0.32, -Math.sin(a) * 0.42, 0, Math.cos(a) * 0.42)); });

  // ---- pick-up truck (left) ----
  const T = { x: -7.1, z: -3.2 }; ctx.cw.addBox('truck', T.x, T.z, 1.9, 4.2, 1.5); shadow(T.x, T.z, 3.0, 5.4, 0.9);
  const truck = new THREE.Group(); truck.position.set(T.x, 0, T.z); g.add(truck); const tb = new Batch(), paint = std(0xf2e6cc, 0.4, 0.1), stripe = std(0xd8343f, 0.5), glass = std(0x223050, 0.15, 0.4), tyre = std(0x1a1618, 0.95), lamp = new THREE.MeshBasicMaterial({ color: 0xfff0b8 });
  const bx = (m, w, h, d, r, x, y, z) => tb.add(m, roundedBox(w, h, d, r, 4, 1), MX(x, y, z));
  bx(paint, 1.8, 0.55, 4.1, 0.14, 0, 0.72, 0); bx(stripe, 1.83, 0.14, 4.0, 0.05, 0, 0.72, 0); bx(paint, 1.6, 0.66, 1.45, 0.2, 0, 1.22, 0.35); bx(glass, 1.63, 0.36, 1.15, 0.1, 0, 1.27, 0.35); bx(glass, 1.3, 0.36, 1.49, 0.1, 0, 1.27, 0.35);
  [[0, 1.02, -1.94, 1.7, 0.42, 0.12], [-0.84, 1.02, -1.15, 0.12, 0.42, 1.6], [0.84, 1.02, -1.15, 0.12, 0.42, 1.6]].forEach(q => bx(paint, q[3], q[4], q[5], 0.05, q[0], q[1], q[2]));
  bx(M.metal, 1.9, 0.2, 0.16, 0.06, 0, 0.5, 2.08); bx(M.metal, 1.2, 0.22, 0.06, 0.03, 0, 0.78, 2.06); bx(M.metal, 1.9, 0.18, 0.16, 0.06, 0, 0.5, -2.08);
  [-0.68, 0.68].forEach(x => { tb.add(lamp, new THREE.SphereGeometry(0.14, 14, 10), MX(x, 0.8, 2.03, 0, 0, 0, 1, 1, 0.5)); tb.add(stripe, roundedBox(0.2, 0.16, 0.06, 0.02, 2, 1), MX(x, 0.8, -2.06)); [-1.25, 1.3].forEach(z => { tb.add(tyre, new THREE.TorusGeometry(0.3, 0.15, 12, 24), MX(x * 1.28, 0.42, z, 0, Math.PI / 2)); tb.add(M.steel, new THREE.CylinderGeometry(0.2, 0.2, 0.16, 16), MX(x * 1.28, 0.42, z, 0, 0, Math.PI / 2)); }); });
  [[-0.35, -1.5, 0.75], [0.35, -0.9, 0.6]].forEach((q, i) => bx(i ? MAT.cushionB : MAT.gray, 0.7, 0.45, q[2], 0.12, q[0], 1.15, q[1]));                                    // rolled bedding in the back
  tb.flush(truck); [-0.68, 0.68].forEach(x => glow(T.x + x, 0.8, T.z + 2.25, 1.3, 0.7, 0xfff0c0));

  // ---- barbecue table, crates, barrel, cool box, rocks (cover for the fight) ----
  const tab = { x: -0.7, z: -5.6 }; ctx.cw.addBox('grill', tab.x, tab.z, 2.6, 0.9, 0.95); shadow(tab.x, tab.z, 3.4, 1.7, 0.8);
  B.add(M.wood, roundedBox(2.6, 0.1, 0.9, 0.03, 2, 1), MX(tab.x, 0.86, tab.z)); [[-1.2, -0.35], [1.2, -0.35], [-1.2, 0.35], [1.2, 0.35]].forEach(l => B.add(M.woodD, new THREE.CylinderGeometry(0.06, 0.06, 0.85, 8), MX(tab.x + l[0], 0.42, tab.z + l[1])));
  B.add(M.metal, roundedBox(1.0, 0.2, 0.6, 0.05, 2, 1), MX(tab.x - 0.6, 1.0, tab.z)); B.add(MAT.warmStrip, new THREE.BoxGeometry(0.88, 0.02, 0.46), MX(tab.x - 0.6, 1.1, tab.z));
  for (let i = 0; i < 5; i++) { const x = tab.x - 1.0 + i * 0.2; B.add(M.steel, new THREE.CylinderGeometry(0.012, 0.012, 0.8, 6), MX(x, 1.15, tab.z, Math.PI / 2)); for (let j = -2; j <= 2; j++) B.add(j % 2 ? M.red : M.wood, new THREE.SphereGeometry(0.055, 8, 6), MX(x, 1.15, tab.z + j * 0.1)); }
  B.add(M.red, new THREE.SphereGeometry(0.2, 16, 12), MX(tab.x + 0.5, 1.08, tab.z, 0, 0, 0, 1, 0.9, 1)); B.add(MAT.brass, new THREE.TorusGeometry(0.16, 0.018, 8, 20, Math.PI), MX(tab.x + 0.5, 1.2, tab.z)); B.add(M.red, new THREE.CylinderGeometry(0.02, 0.04, 0.24, 8), MX(tab.x + 0.74, 1.14, tab.z, 0, 0, -0.9));
  B.add(M.green, new THREE.SphereGeometry(0.17, 14, 10), MX(tab.x + 1.02, 1.07, tab.z + 0.1, 0, 0, 0, 1.25, 1, 1)); glow(tab.x - 0.6, 1.15, tab.z, 1.3, 0.5, 0xff8a40);
  const crate = (x, y, z, s, ry) => { B.add(M.wood, new THREE.BoxGeometry(s, s, s), MX(x, y + s / 2, z, 0, ry)); [0.04, s - 0.04].forEach(h => B.add(M.woodD, new THREE.BoxGeometry(s + 0.06, 0.09, s + 0.06), MX(x, y + h, z, 0, ry))); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(k => { const a = ry, lx = k[0] * s / 2, lz = k[1] * s / 2; B.add(M.woodD, new THREE.BoxGeometry(0.1, s, 0.1), MX(x + lx * Math.cos(a) + lz * Math.sin(a), y + s / 2, z - lx * Math.sin(a) + lz * Math.cos(a), 0, a)); }); };
  crate(6.1, 0, -5.4, 0.85, 0.1); crate(7.1, 0, -5.5, 0.85, -0.12); crate(6.55, 0.85, -5.45, 0.75, 0.3); ctx.cw.addBox('crates', 6.6, -5.45, 2.1, 1.0, 1.5); shadow(6.6, -5.45, 3, 1.9, 0.8);
  B.add(M.blue, new THREE.CylinderGeometry(0.4, 0.4, 1.0, 24), MX(8.1, 0.5, -4.2)); [0.2, 0.8].forEach(y => B.add(M.steel, new THREE.TorusGeometry(0.405, 0.025, 8, 28), MX(8.1, y, -4.2, Math.PI / 2))); ctx.cw.addCircle('barrel', 8.1, -4.2, 0.42, 1.0); shadow(8.1, -4.2, 1.4, 1.4, 0.8);
  const rock = (x, z, r, h) => { for (let i = 0; i < 4; i++) { const a = i * 1.7 + x, q = i ? r * 0.5 : 0; B.add(i % 2 ? M.rockD : M.rock, new THREE.DodecahedronGeometry(i ? r * 0.55 : r * 0.95, 1), MX(x + Math.cos(a) * q, h * (i ? 0.2 : 0.35), z + Math.sin(a) * q, i, i * 2, 0, 1, h / r * 0.62, 1)); } ctx.cw.addCircle('rock', x, z, r, h); shadow(x, z, r * 3, r * 3, 0.75); };
  rock(2.2, 5.0, 0.75, 0.95); rock(5.6, 6.0, 0.55, 0.6);
  B.add(M.blue, roundedBox(0.95, 0.5, 0.6, 0.08, 3, 1), MX(-1.2, 0.27, 5.9)); B.add(M.white, roundedBox(0.99, 0.14, 0.64, 0.06, 3, 1), MX(-1.2, 0.58, 5.9)); ctx.cw.addBox('cooler', -1.2, 5.9, 0.95, 0.6, 0.65); shadow(-1.2, 5.9, 1.6, 1.2, 0.8);
  // desert shrubs outside the arena
  for (let i = 0; i < 26; i++) { const a = R() * TAU, r = 13 + R() * 12, x = Math.cos(a) * r * 1.1, z = Math.sin(a) * r; if (Math.abs(x - tx) < 8 && z < -5 && z > -15) continue; const y = dune(x, z); for (let k = 0; k < 5; k++) B.add(k % 2 ? M.green : M.rockD, new THREE.ConeGeometry(0.13, 0.5 + R() * 0.35, 5), MX(x + (R() - 0.5) * 0.35, y + 0.1, z + (R() - 0.5) * 0.35, (R() - 0.5) * 0.7, 0, (R() - 0.5) * 0.7)); }

  // ---- string lights from the tent to the far posts ----
  const sl = (x0, y0, z0, x1, y1, z1) => { const n = 12; for (let i = 1; i < n; i++) { const t = i / n, y = lerp(y0, y1, t) - Math.sin(t * Math.PI) * 0.55, x = lerp(x0, x1, t), z = lerp(z0, z1, t); B.add(i % 3 === 0 ? MAT.pinkEmit : i % 3 === 1 ? MAT.warmEmit : MAT.warmStrip, new THREE.SphereGeometry(0.05, 8, 6), MX(x, y, z)); } const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push(new THREE.Vector3(lerp(x0, x1, t), lerp(y0, y1, t) - Math.sin(t * Math.PI) * 0.55 + 0.04, lerp(z0, z1, t))); } B.add(M.metal, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.012, 4)); };
  [[X0, Z1], [X1, Z1]].forEach(p => B.add(M.wood, new THREE.CylinderGeometry(0.06, 0.08, 4, 8), MX(p[0], 2, p[1])));
  sl(tx - tw / 2 + 0.4, 2.5, zf + 0.5, X0, 4, Z1); sl(tx + tw / 2 - 0.4, 2.5, zf + 0.5, X1, 4, Z1);

  // ---- lights: one sky light + exactly six point lights (same as the room) ----
  g.add(new THREE.HemisphereLight(0xb9a0ff, 0x8a4a3a, 0.66));
  const pl = (c, i, d, x, y, z) => { const l = new THREE.PointLight(c, i, d, 1.4); l.position.set(x, y, z); g.add(l); return l; };
  const fl = pl(0xff9040, 1.9, 11, F.x, 1.4, F.z); pl(0xffb060, 1.3, 10, tx, 2.2, zf + 0.3); pl(0xffc890, 1.0, 12, 1.2, 3.6, 1.2); pl(0xffa050, 0.9, 8, 7.2, 2.2, 4.8); pl(0xb080ff, 1.0, 12, 7.5, 3.2, -2.6); pl(0xff70a0, 0.8, 10, -7.2, 2.4, -0.8);
  B.flush(g);

  // ---- camels behind the fence (one GLB, two copies; the map works without it) ----
  const camels = []; fetch('assets/prop_camel_v1.glb').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new Promise((a, z) => new THREE.GLTFLoader().parse(b, '', a, z))).then(gl => {
    const s = gl.scene; s.traverse(o => { if (o.isMesh) { if (o.material.map) o.material.map.encoding = THREE.LinearEncoding; o.material.envMapIntensity = 0.3; o.material.metalness = 0; o.material.roughness = 1; o.material.needsUpdate = true; } });
    const bb = new THREE.Box3().setFromObject(s), h = bb.max.y - bb.min.y; [[11.2, -0.1, -1.75, 2.7], [11.2, 6.6, -2.2, 2.9]].forEach(q => { const k = new THREE.Group(), c = s.clone(); c.position.y = -bb.min.y; k.add(c); k.scale.setScalar(q[3] / h); k.position.set(q[0], 0, q[1]); k.rotation.y = q[2]; g.add(k); camels.push(k); shadow(q[0], q[1], 2.6, 2.6, 0.7); });
  }).catch(() => { });

  let t = 0;
  anim.push(dt => {
    t += dt; const w = Maps.wind(), gust = Math.hypot(w.x, w.z) / Maps.WIND;
    flames.forEach(s => { const u = s.userData, k = 0.8 + 0.25 * Math.sin(t * 9 + u.p) + 0.15 * Math.sin(t * 17 + u.p * 3); s.scale.set(u.h * 0.62 * (1.1 - k * 0.1), u.h * k, 1); s.material.rotation = Math.sin(t * 5 + u.p) * 0.12 - gust * 0.35; });
    fl.intensity = 1.8 + Math.sin(t * 11) * 0.18 + Math.sin(t * 23) * 0.12; fGlow.material.opacity = 0.6 + Math.sin(t * 12) * 0.08;
    if (Math.random() < dt * 5) FX.emit('add', { n: 1, pos: { x: F.x, y: 0.7, z: F.z }, spread: 0.4, speed: 0.3, up: 1.3, life: [0.8, 1.5], size: [0.03, 0.06], end: 0.2, color: [[1, 0.7, 0.25], [1, 0.45, 0.1]], vx: w.x * 0.25, vz: w.z * 0.25 });
    camels.forEach((k, i) => { k.scale.y = k.scale.x * (1 + Math.sin(t * 1.6 + i * 2) * 0.012); k.rotation.z = Math.sin(t * 0.7 + i) * 0.015; });
  });
  return { group: g, cw: ctx.cw, anim, room: CAMP_ROOM };
}
