/* ===== 07zm tournament maps 3-5 (built the first time they are needed), each fancier than the last:
   «البندر»  a pearl-diving dhow at the harbour at sunset (50 coins)
   «القصر»   a golden palace hall with a fountain and a throne (75 coins)
   «الحلبة»  a battle arena at night: crowd, flags, fire, spotlights (100 coins)
   Same light count as the other maps (1 hemisphere + 6 point lights), so no shader is recompiled on a map change. ===== */
const HARBOR_ROOM = { minX: -8.5, maxX: 8.5, minZ: -5.8, maxZ: 5.8, H: 6 };
const PALACE_ROOM = { minX: -8.6, maxX: 8.6, minZ: -6.6, maxZ: 6.6, H: 6.4, spawn: { x: 1.4, z: 3.6 } };
const ARENA_ROOM = { minX: -6.6, maxX: 6.6, minZ: -6.6, maxZ: 6.6, H: 7 };

function mapKit(scene, R0, seed) {
  const g = new THREE.Group(); scene.add(g); g.visible = false;
  const R = rng(seed), B = new Batch(), ctx = { scene: g, batch: B, cw: new CollisionWorld(R0.minX, R0.maxX, R0.minZ, R0.maxZ) };
  const std = (c, r, m, e, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r === undefined ? 0.9 : r, metalness: m || 0, emissive: e || 0, envMapIntensity: 0.35 }, o || {}));
  const glow = (x, y, z, s, op, col) => { const m = MAT.glowWarm.clone(); m.opacity = op; if (col) m.color.set(col); const sp = new THREE.Sprite(m); sp.position.set(x, y, z); sp.scale.set(s, s, 1); g.add(sp); return sp; };
  const shadow = (x, z, w, d, op) => addFloorShadow(ctx, x, z, w, d, 0, op);
  const pl = (c, i, d, x, y, z) => { const l = new THREE.PointLight(c, i, d, 1.4); l.position.set(x, y, z); g.add(l); return l; };
  const sky = (stops, stars, extra) => { const m = new THREE.Mesh(new THREE.SphereGeometry(70, 32, 20), new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, map: canvasTex(2048, 1024, (c, w, h) => {
    const q = c.createLinearGradient(0, 0, 0, h * 0.56); stops.forEach(s => q.addColorStop(s[0], s[1])); c.fillStyle = q; c.fillRect(0, 0, w, h);
    for (let i = 0; i < stars; i++) { const y = Math.pow(R(), 1.6) * h * 0.4, s = R() < 0.05 ? 1.6 : 0.5 + R() * 0.7; c.fillStyle = 'rgba(255,240,220,' + (0.3 + R() * 0.6) + ')'; c.beginPath(); c.arc(R() * w, y, s, 0, TAU); c.fill(); }
    if (extra) extra(c, w, h);
  }) })); m.renderOrder = -2; g.add(m); return m; };
  return { g, R, B, ctx, std, glow, shadow, pl, sky, anim: [] };
}
let _flameTex = null;
const flameTex = () => _flameTex || (_flameTex = canvasTex(64, 128, c => { c.clearRect(0, 0, 64, 128); const q = c.createRadialGradient(32, 92, 2, 32, 80, 60); q.addColorStop(0, 'rgba(255,250,210,1)'); q.addColorStop(0.3, 'rgba(255,190,70,.9)'); q.addColorStop(0.7, 'rgba(255,90,30,.5)'); q.addColorStop(1, 'rgba(255,60,20,0)'); c.fillStyle = q; c.beginPath(); c.moveTo(32, 2); c.bezierCurveTo(46, 40, 62, 60, 56, 96); c.bezierCurveTo(52, 124, 12, 124, 8, 96); c.bezierCurveTo(2, 60, 18, 40, 32, 2); c.fill(); }));
// a fire of several flame sprites; returns an updater
function addFire(K, x, y, z, size, n) {
  const fl = []; for (let i = 0; i < (n || 6); i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 })); s.center.set(0.5, 0.08); s.position.set(x + (K.R() - 0.5) * 0.35 * size, y, z + (K.R() - 0.5) * 0.35 * size); s.userData = { p: K.R() * 9, h: (0.7 + K.R() * 0.5) * size }; K.g.add(s); fl.push(s); }
  const gl = K.glow(x, y + 0.4 * size, z, 3.2 * size, 0.7, 0xffa050);
  return t => { fl.forEach(s => { const u = s.userData, k = 0.8 + 0.25 * Math.sin(t * 9 + u.p) + 0.15 * Math.sin(t * 17 + u.p * 3); s.scale.set(u.h * 0.62, u.h * k, 1); s.material.rotation = Math.sin(t * 5 + u.p) * 0.1; }); gl.material.opacity = 0.6 + Math.sin(t * 12 + x) * 0.08; };
}

/* ------------------------------------------------------------------ «البندر» ------------------------------------------------------------------ */
Tex.planks = function () {
  return canvasTex(512, 512, (g, w, h) => {
    const R = rng(5); g.fillStyle = '#9a6238'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 8; r++) { const y = r * 64, off = (r % 2) * 180; g.fillStyle = ['#a8703f', '#93592f', '#b27a48', '#8a5530'][r % 4]; g.fillRect(0, y + 2, w, 60);
      for (let i = 0; i < 90; i++) { g.strokeStyle = 'rgba(60,30,12,' + (0.08 + R() * 0.14) + ')'; g.lineWidth = 0.6 + R() * 1.6; const yy = y + 4 + R() * 56; g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(w * 0.3, yy + R() * 6 - 3, w * 0.7, yy + R() * 6 - 3, w, yy); g.stroke(); }
      g.fillStyle = 'rgba(40,18,6,.85)'; g.fillRect(0, y, w, 3); [off, off + 256].forEach(x => { g.fillRect(x % w, y, 3, 64); g.fillStyle = 'rgba(30,20,20,.9)'; g.beginPath(); g.arc((x % w) + 10, y + 16, 3, 0, TAU); g.arc((x % w) + 10, y + 48, 3, 0, TAU); g.fill(); g.fillStyle = 'rgba(40,18,6,.85)'; }); }
  }, { repeat: [3, 3], aniso: 8 });
};
Tex.sea = function () {
  return canvasTex(512, 512, (g, w, h) => {
    const R = rng(11), q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#1f5a7a'); q.addColorStop(1, '#174a6a'); g.fillStyle = q; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) { const x = R() * w, y = R() * h, l = 6 + R() * 26; g.strokeStyle = R() > 0.55 ? 'rgba(255,190,130,' + (0.12 + R() * 0.3) + ')' : 'rgba(10,30,50,.35)'; g.lineWidth = 1 + R() * 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 2, x + l, y); g.stroke(); }
  }, { repeat: [26, 26], aniso: 8 });
};
function buildHarbor(scene) {
  const K = mapKit(scene, HARBOR_ROOM, 31), { g, R, B, ctx, std, glow, shadow, pl } = K, { minX, maxX, minZ, maxZ } = HARBOR_ROOM;
  const M = { hull: std(0x5a3220, 0.8), hullD: std(0x3a1e14, 0.85), trim: std(0xe8d2a0, 0.7), rope: std(0xd8b880, 1), sail: new THREE.MeshStandardMaterial({ color: 0xf6ead2, roughness: 1, side: THREE.DoubleSide, emissive: 0x3a1a10, envMapIntensity: 0.2 }), metal: std(0x3a3440, 0.4, 0.7), blue: std(0x2f7fc8, 0.6), red: std(0xc8283a, 0.6), white: std(0xf6efe2, 0.7) };
  K.sky([[0, '#1a1450'], [0.3, '#4a2a7a'], [0.55, '#b0507a'], [0.78, '#ff8a5a'], [0.93, '#ffc070'], [1, '#ffe0a0']], 220);
  // sun on the horizon, and its light on the water
  const sun = new THREE.Mesh(new THREE.CircleGeometry(6, 48), new THREE.MeshBasicMaterial({ color: 0xffe2a0, fog: false })); sun.position.set(-8, 3.2, -62); g.add(sun);
  const sg = glow(-8, 3.4, -58, 46, 0.55, 0xffb070); sg.material.depthTest = false; sg.renderOrder = -1; sun.renderOrder = -1;
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshStandardMaterial({ map: Tex.sea(), roughness: 0.25, metalness: 0.3, envMapIntensity: 0.9 })); sea.rotation.x = -Math.PI / 2; sea.position.y = -1.1; g.add(sea);
  const glit = new THREE.Mesh(new THREE.PlaneGeometry(10, 60), new THREE.MeshBasicMaterial({ map: canvasTex(64, 512, (c, w, h) => { c.clearRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const y = Math.random() * h, x = w / 2 + (Math.random() - 0.5) * w * (0.25 + 0.75 * y / h); c.fillStyle = 'rgba(255,220,150,' + (0.3 + Math.random() * 0.6) + ')'; c.fillRect(x, y, 2 + Math.random() * 8, 1.5); } }), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  glit.rotation.x = -Math.PI / 2; glit.position.set(-6, -1.05, -32); g.add(glit);
  // ---- the dhow: deck, hull sides, raised stern, pointed bow ----
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(maxX - minX + 1.2, maxZ - minZ + 1.2), new THREE.MeshStandardMaterial({ map: Tex.planks(), roughness: 0.75, envMapIntensity: 0.3 })); deck.rotation.x = -Math.PI / 2; deck.position.y = 0.001; g.add(deck);
  const W2 = (maxX - minX) / 2 + 0.6, D2 = (maxZ - minZ) / 2 + 0.6;
  const hullShape = new THREE.Shape(); hullShape.moveTo(-W2 - 1.4, -D2); hullShape.lineTo(W2, -D2); hullShape.quadraticCurveTo(W2 + 4.5, -D2 * 0.4, W2 + 6.5, 0); hullShape.quadraticCurveTo(W2 + 4.5, D2 * 0.4, W2, D2); hullShape.lineTo(-W2 - 1.4, D2); hullShape.lineTo(-W2 - 1.4, -D2);
  const hullG = new THREE.ExtrudeGeometry(hullShape, { depth: 2.2, bevelEnabled: false, steps: 1 }); hullG.rotateX(Math.PI / 2); hullG.translate(0, -0.02, 0);
  const hull = new THREE.Mesh(hullG, M.hull); g.add(hull);
  const bowDeck = new THREE.Mesh(new THREE.ShapeGeometry(hullShape), new THREE.MeshStandardMaterial({ map: Tex.planks(), roughness: 0.8, envMapIntensity: 0.3, color: 0xd8b8a0 })); bowDeck.rotation.x = -Math.PI / 2; bowDeck.position.y = -0.005; g.add(bowDeck);
  // bulwark (rail) around the play area
  const railH = 0.62, rail = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), a = -Math.atan2(z1 - z0, x1 - x0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    B.add(M.hullD, new THREE.BoxGeometry(L, railH, 0.16), MX(cx, railH / 2, cz, 0, a)); B.add(M.trim, roundedBox(L + 0.1, 0.08, 0.26, 0.03, 2, 1), MX(cx, railH + 0.04, cz, 0, a));
    const n = Math.max(1, Math.round(L / 1.6)); for (let i = 0; i <= n; i++) B.add(M.hull, new THREE.BoxGeometry(0.14, railH + 0.14, 0.22), MX(lerp(x0, x1, i / n), (railH + 0.14) / 2, lerp(z0, z1, i / n), 0, a)); };
  const X0 = minX - 0.3, X1 = maxX + 0.3, Z0 = minZ - 0.3, Z1 = maxZ + 0.3;
  rail(X0, Z0, X1, Z0); rail(X0, Z1, X1, Z1); rail(X0, Z0, X0, Z1); rail(X1, Z0, X1 + 1.6, -1.6); rail(X1, Z1, X1 + 1.6, 1.6);
  // raised stern deck behind the left rail, with the captain's wheel
  B.add(M.hull, new THREE.BoxGeometry(2.4, 1.1, D2 * 2), MX(-W2 - 0.4, 0.55, 0)); B.add(M.trim, new THREE.BoxGeometry(2.5, 0.1, D2 * 2 + 0.1), MX(-W2 - 0.4, 1.12, 0));
  const wheel = new THREE.Group(); wheel.position.set(-W2 - 0.2, 2.0, 0); wheel.rotation.y = Math.PI / 2; g.add(wheel); const wb = new Batch();
  wb.add(M.hullD, new THREE.TorusGeometry(0.62, 0.06, 8, 30)); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; wb.add(M.hull, new THREE.CylinderGeometry(0.035, 0.035, 1.6, 6), MX(0, 0, 0, 0, 0, a)); wb.add(M.trim, new THREE.SphereGeometry(0.07, 8, 6), MX(Math.cos(a) * 0.8, Math.sin(a) * 0.8, 0)); } wb.add(MAT.brass, new THREE.CylinderGeometry(0.14, 0.14, 0.16, 16), MX(0, 0, 0, Math.PI / 2)); wb.flush(wheel);
  B.add(M.hull, new THREE.BoxGeometry(0.25, 0.9, 0.25), MX(-W2 - 0.2, 1.55, 0));
  // ---- mast, lateen sail and ropes ----
  const MS = { x: 1.6, z: -2.6 }; ctx.cw.addCircle('mast', MS.x, MS.z, 0.32, 6);
  B.add(M.hullD, new THREE.CylinderGeometry(0.17, 0.26, 11, 12), MX(MS.x, 5.5, MS.z)); B.add(M.rope, new THREE.TorusGeometry(0.3, 0.06, 8, 20), MX(MS.x, 0.35, MS.z, Math.PI / 2)); shadow(MS.x, MS.z, 1.2, 1.2, 0.8);
  const yard = new THREE.Vector3(-4.6, 3.4, MS.z + 0.2), yard2 = new THREE.Vector3(7.2, 10.2, MS.z + 0.2);
  { const d = new THREE.Vector3().subVectors(yard2, yard), L = d.length(), m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, L, 8), M.hullD); m.position.copy(yard).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); g.add(m); }
  const sailG = new THREE.BufferGeometry(), sp = [], su = [], si = [], N = 14;
  const A = yard, Bq = yard2, C = new THREE.Vector3(3.4, 1.6, MS.z + 0.9);
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N - i; j++) { const u = i / N, v = j / N, w = 1 - u - v, p = new THREE.Vector3().addScaledVector(A, w).addScaledVector(Bq, u).addScaledVector(C, v); p.z += Math.sin(Math.PI * (1 - w)) * Math.sin(Math.PI * u) * 1.1 + v * u * 1.6; sp.push(p.x, p.y, p.z); su.push(u * 3, v * 3); }
  const idx = (i, j) => { let k = 0; for (let a = 0; a < i; a++) k += N - a + 1; return k + j; };
  for (let i = 0; i < N; i++) for (let j = 0; j < N - i; j++) { si.push(idx(i, j), idx(i + 1, j), idx(i, j + 1)); if (j < N - i - 1) si.push(idx(i + 1, j), idx(i + 1, j + 1), idx(i, j + 1)); }
  sailG.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sailG.setAttribute('uv', new THREE.Float32BufferAttribute(su, 2)); sailG.setIndex(si); sailG.computeVertexNormals();
  M.sail.map = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#f4e6cc'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) { c.fillStyle = 'rgba(150,110,70,.18)'; c.fillRect(0, y, w, 2); } c.fillStyle = '#c8283a'; c.fillRect(0, 200, w, 14); c.fillStyle = '#e8b040'; c.fillRect(0, 216, w, 6); }, { repeat: [1, 1] });
  const sail = new THREE.Mesh(sailG, M.sail); g.add(sail);
  const rope = (a, b, sag) => { const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector3(lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(t * Math.PI) * (sag || 0.2), lerp(a[2], b[2], t))); } B.add(M.rope, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.018, 4)); };
  rope([MS.x, 10.6, MS.z], [X0 + 0.5, railH, Z1], 0.3); rope([MS.x, 10.6, MS.z], [X1 - 0.5, railH, Z1], 0.3); rope([MS.x, 10.6, MS.z], [X1 + 1.5, railH, 0], 0.25); rope([MS.x, 10.6, MS.z], [X0, 1.2, Z0], 0.3);
  // flag at the top
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.5, 8, 1), new THREE.MeshStandardMaterial({ color: 0xd8283a, side: THREE.DoubleSide, roughness: 1, emissive: 0x401010 })); flag.position.set(MS.x - 0.62, 10.9, MS.z); g.add(flag);
  // ---- cargo: crates, barrels, fish traps (gargoor), pearl chest, nets (cover for the fight) ----
  const crate = (x, y, z, s, ry) => { B.add(M.hull, new THREE.BoxGeometry(s, s, s), MX(x, y + s / 2, z, 0, ry)); [0.05, s - 0.05].forEach(hh => B.add(M.hullD, new THREE.BoxGeometry(s + 0.05, 0.09, s + 0.05), MX(x, y + hh, z, 0, ry))); B.add(M.rope, new THREE.BoxGeometry(s + 0.06, s + 0.06, 0.05), MX(x, y + s / 2, z, 0, ry)); };
  crate(-4.3, 0, -4.3, 0.9, 0.1); crate(-3.3, 0, -4.4, 0.9, -0.08); crate(-3.8, 0.9, -4.35, 0.8, 0.25); ctx.cw.addBox('crates', -3.8, -4.35, 2.1, 1.0, 1.7); shadow(-3.8, -4.35, 3, 1.8, 0.8);
  const barrel = (x, z) => { B.add(M.hull, new THREE.CylinderGeometry(0.36, 0.4, 0.95, 18), MX(x, 0.48, z)); [0.15, 0.8].forEach(y => B.add(M.metal, new THREE.TorusGeometry(0.39, 0.025, 6, 24), MX(x, y, z, Math.PI / 2))); ctx.cw.addCircle('barrel', x, z, 0.42, 1.0); shadow(x, z, 1.3, 1.3, 0.8); };
  barrel(5.6, -4.6); barrel(6.5, -4.1); barrel(-6.8, 4.4);
  const trapM = new THREE.MeshStandardMaterial({ color: 0xd8c090, roughness: 1, wireframe: true, envMapIntensity: 0.1 });
  [[-1.2, 3.9, 0.85], [-0.1, 4.5, 0.65]].forEach(q => { const m = new THREE.Mesh(new THREE.SphereGeometry(q[2], 14, 8, 0, TAU, 0, Math.PI / 2), trapM); m.position.set(q[0], 0, q[1]); m.scale.y = 0.85; g.add(m); B.add(M.rope, new THREE.TorusGeometry(q[2], 0.04, 6, 24), MX(q[0], 0.03, q[1], Math.PI / 2)); });
  ctx.cw.addCircle('traps', -0.7, 4.2, 1.2, 0.8); shadow(-0.7, 4.2, 3, 2.4, 0.7);
  // pearl chest with glowing pearls
  const PC2 = { x: 4.4, z: 3.4 }; ctx.cw.addBox('chest', PC2.x, PC2.z, 1.3, 0.8, 0.9); shadow(PC2.x, PC2.z, 2, 1.5, 0.8);
  B.add(M.hullD, roundedBox(1.25, 0.6, 0.75, 0.05, 3, 1), MX(PC2.x, 0.3, PC2.z)); B.add(MAT.brass, new THREE.BoxGeometry(1.3, 0.07, 0.8), MX(PC2.x, 0.12, PC2.z)); B.add(MAT.brass, new THREE.BoxGeometry(1.3, 0.07, 0.8), MX(PC2.x, 0.5, PC2.z));
  B.add(M.hull, roundedBox(1.25, 0.12, 0.75, 0.05, 3, 1), MX(PC2.x, 0.82, PC2.z - 0.4, -1.1));
  const pearlM = new THREE.MeshStandardMaterial({ color: 0xfff6ec, roughness: 0.15, metalness: 0.2, emissive: 0x6a5a50, envMapIntensity: 1.5 });
  for (let i = 0; i < 26; i++) B.add(pearlM, new THREE.SphereGeometry(0.06 + R() * 0.03, 10, 8), MX(PC2.x + (R() - 0.5) * 1.0, 0.62 + R() * 0.08, PC2.z + (R() - 0.5) * 0.5));
  const pg = glow(PC2.x, 0.8, PC2.z, 2.2, 0.55, 0xfff0d0);
  // coiled ropes and a heap of nets
  [[2.9, -4.7], [-6.6, -1.5]].forEach(q => { for (let k = 0; k < 4; k++) B.add(M.rope, new THREE.TorusGeometry(0.32 - k * 0.04, 0.05, 6, 22), MX(q[0], 0.05 + k * 0.09, q[1], Math.PI / 2)); });
  const net = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 6, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ map: Tex.net ? Tex.net() : null, color: 0x6a8a6a, roughness: 1, envMapIntensity: 0.1 })); net.scale.set(1.3, 0.4, 1); net.position.set(-6.4, 0, -4.6); g.add(net);
  // lanterns on the rail
  const lampG = new THREE.CylinderGeometry(0.1, 0.12, 0.22, 10), capG = new THREE.ConeGeometry(0.15, 0.12, 10);
  [[X0, Z0], [X1, Z0], [X0, Z1], [X1, Z1], [0, Z1], [0, Z0], [X1 + 1.6, 0]].forEach(p => { B.add(M.hullD, new THREE.CylinderGeometry(0.05, 0.06, 0.8, 8), MX(p[0], railH + 0.4, p[1])); B.add(MAT.warmEmit, lampG, MX(p[0], railH + 0.9, p[1])); B.add(MAT.brass, capG, MX(p[0], railH + 1.07, p[1])); glow(p[0], railH + 0.9, p[1], 1.5, 0.75); });
  // ---- other dhows far away, a pier with lights ----
  const farDhow = (x, z, s, ry) => { const k = new THREE.Group(); k.position.set(x, -1.05, z); k.rotation.y = ry; k.scale.setScalar(s); g.add(k); const fb = new Batch(), dk = std(0x2a1a24, 1), sl = std(0xf0d0b0, 1, 0, 0x5a2a20);
    fb.add(dk, new THREE.BoxGeometry(8, 1.3, 2.6), MX(0, 0.6, 0)); fb.add(dk, new THREE.ConeGeometry(1.3, 3, 4), MX(5.2, 0.6, 0, 0, 0, -Math.PI / 2, 1, 1, 0.9)); fb.add(dk, new THREE.CylinderGeometry(0.08, 0.12, 8, 6), MX(0, 5, 0));
    const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute([-3, 2.4, 0, 4.4, 8.5, 0, 2, 1.6, 0], 3)); t.computeVertexNormals(); fb.add(sl, t); fb.flush(k); };
  farDhow(-26, -30, 1, 0.3); farDhow(22, -38, 1.2, -0.4); farDhow(34, 14, 1, 2.6);
  const pier = new Batch(), pm = std(0x4a3226, 1);
  pier.add(pm, new THREE.BoxGeometry(3.2, 0.3, 40), MX(-14, -0.5, 14)); for (let i = 0; i < 9; i++) { pier.add(pm, new THREE.CylinderGeometry(0.16, 0.16, 2, 6), MX(-15.4, -1, -4 + i * 4.6)); pier.add(pm, new THREE.CylinderGeometry(0.16, 0.16, 2, 6), MX(-12.6, -1, -4 + i * 4.6)); if (i % 2 === 0) { pier.add(MAT.blackMetal, new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6), MX(-12.8, 0.8, -4 + i * 4.6)); pier.add(MAT.warmEmit, new THREE.SphereGeometry(0.16, 10, 8), MX(-12.8, 2.15, -4 + i * 4.6)); glow(-12.8, 2.15, -4 + i * 4.6, 2.4, 0.7); } }
  pier.flush(g);
  // seagulls
  const gullT = canvasTex(64, 32, c => { c.clearRect(0, 0, 64, 32); c.strokeStyle = '#fff'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(4, 12); c.quadraticCurveTo(18, 2, 32, 18); c.quadraticCurveTo(46, 2, 60, 12); c.stroke(); });
  const gulls = []; for (let i = 0; i < 6; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: gullT, transparent: true, depthWrite: false, color: 0xffe8d8 })); s.scale.set(1.1, 0.55, 1); g.add(s); gulls.push({ s, r: 9 + R() * 10, h: 9 + R() * 5, sp: 0.15 + R() * 0.15, p: R() * TAU, cx: (R() - 0.5) * 10, cz: -6 - R() * 12 }); }
  // ---- lights ----
  g.add(new THREE.HemisphereLight(0xffc8a0, 0x4a3a6a, 0.72));
  pl(0xffb070, 2.0, 26, -7, 7, -12); pl(0xffd8a0, 1.2, 12, 0, 3.6, 1.5); pl(0xffa050, 1.0, 9, -6, 2.2, 4.4); pl(0xffa050, 1.0, 9, 6.5, 2.2, -4); pl(0xfff0d0, 0.9, 6, PC2.x, 1.6, PC2.z); pl(0xff80a0, 0.7, 14, 8, 4, 5);
  B.flush(g);
  let t = 0;
  K.anim.push(dt => {
    t += dt; sea.material.map.offset.set(t * 0.012, t * 0.02); sea.position.y = -1.1 + Math.sin(t * 0.9) * 0.06; glit.material.opacity = 0.75 + Math.sin(t * 2.3) * 0.2;
    sail.scale.z = 1 + Math.sin(t * 1.4) * 0.03; flag.rotation.y = Math.sin(t * 3) * 0.25; pg.material.opacity = 0.45 + Math.sin(t * 2) * 0.12;
    gulls.forEach(q => { q.p += dt * q.sp; q.s.position.set(q.cx + Math.cos(q.p) * q.r, q.h + Math.sin(q.p * 3) * 0.4, q.cz + Math.sin(q.p) * q.r * 0.6); q.s.scale.y = 0.55 * (0.7 + 0.3 * Math.abs(Math.sin(t * 6 + q.p * 9))); });
  });
  return { group: g, cw: ctx.cw, anim: K.anim, room: HARBOR_ROOM };
}

/* ------------------------------------------------------------------ «القصر» ------------------------------------------------------------------ */
Tex.marble = function () {
  return canvasTex(1024, 1024, (g, w, h) => {
    const R = rng(23), T = w / 4;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#efe6d6' : '#1e5a5a'; g.fillRect(i * T, j * T, T, T); }
    for (let i = 0; i < 70; i++) { g.strokeStyle = 'rgba(' + (R() > 0.5 ? '255,255,255' : '90,70,60') + ',' + (0.05 + R() * 0.12) + ')'; g.lineWidth = 1 + R() * 2.5; g.beginPath(); let x = R() * w, y = R() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (R() - 0.5) * 160; y += (R() - 0.3) * 120; g.lineTo(x, y); } g.stroke(); }
    g.strokeStyle = '#d8a83a'; g.lineWidth = 6; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * T, 0); g.lineTo(i * T, h); g.stroke(); g.beginPath(); g.moveTo(0, i * T); g.lineTo(w, i * T); g.stroke(); }
    g.fillStyle = '#e8b84a'; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { g.save(); g.translate(i * T, j * T); g.rotate(Math.PI / 4); g.fillRect(-14, -14, 28, 28); g.restore(); }
  }, { repeat: [4, 3], aniso: 8 });
};
Tex.palaceWall = function () {
  return canvasTex(512, 1024, (g, w, h) => {
    g.fillStyle = '#f0e2c6'; g.fillRect(0, 0, w, h);
    const arch = (x, y, aw, ah, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x - aw / 2, y); g.lineTo(x - aw / 2, y - ah * 0.62); g.quadraticCurveTo(x - aw / 2, y - ah, x, y - ah * 1.12); g.quadraticCurveTo(x + aw / 2, y - ah, x + aw / 2, y - ah * 0.62); g.lineTo(x + aw / 2, y); g.closePath(); g.fill(); };
    arch(w / 2, h - 90, 330, 640, '#d8a83a'); arch(w / 2, h - 100, 300, 610, '#1a4a6a');
    for (let y = 340; y < h - 100; y += 46) for (let x = w / 2 - 140; x < w / 2 + 140; x += 46) { g.fillStyle = (x + y) % 92 ? '#2a7a8a' : '#e8c060'; g.save(); g.translate(x + 23, y + 23); g.rotate(Math.PI / 4); g.fillRect(-10, -10, 20, 20); g.restore(); }
    g.fillStyle = 'rgba(255,220,140,.35)'; g.beginPath(); g.arc(w / 2, 420, 70, 0, TAU); g.fill();
    g.fillStyle = '#8a1c2a'; g.fillRect(0, h - 90, w, 90); g.fillStyle = '#d8a83a'; g.fillRect(0, h - 96, w, 8); g.fillRect(0, 0, w, 40); g.fillStyle = '#8a1c2a'; g.fillRect(0, 40, w, 14);
    for (let x = 0; x < w; x += 32) { g.fillStyle = '#d8a83a'; g.beginPath(); g.moveTo(x, 54); g.lineTo(x + 16, 80); g.lineTo(x + 32, 54); g.fill(); }
  }, { repeat: [1, 1], aniso: 8 });
};
function buildPalace(scene) {
  const K = mapKit(scene, PALACE_ROOM, 47), { g, R, B, ctx, std, glow, shadow, pl } = K, { minX, maxX, minZ, maxZ, H } = PALACE_ROOM;
  const M = { gold: MAT.brass, marbleW: std(0xf4ecdc, 0.25, 0.05), red: std(0xa81c2c, 0.85), redD: std(0x6a0d18, 0.9), teal: std(0x1e6a6a, 0.4), cream: std(0xf0e2c6, 0.8), dark: std(0x1a1a2a, 0.6) };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(maxX - minX + 0.4, maxZ - minZ + 0.4), new THREE.MeshStandardMaterial({ map: Tex.marble(), roughness: 0.18, metalness: 0.12, envMapIntensity: 1.1 })); floor.rotation.x = -Math.PI / 2; g.add(floor);
  // walls with arches (one tile per arch)
  const wt = Tex.palaceWall(), wall = (x, z, L, ry) => { const n = Math.round(L / 3.4), m = new THREE.Mesh(new THREE.PlaneGeometry(L, H + 0.6), new THREE.MeshStandardMaterial({ map: wt.clone(), roughness: 0.7, envMapIntensity: 0.3 })); m.material.map.repeat.set(n, 1); m.material.map.wrapS = THREE.RepeatWrapping; m.material.map.needsUpdate = true; m.position.set(x, (H + 0.6) / 2, z); m.rotation.y = ry; g.add(m); };
  const X0 = minX - 0.2, X1 = maxX + 0.2, Z0 = minZ - 0.2, Z1 = maxZ + 0.2;
  wall(0, Z0, X1 - X0, 0); wall(0, Z1, X1 - X0, Math.PI); wall(X0, 0, Z1 - Z0, Math.PI / 2); wall(X1, 0, Z1 - Z0, -Math.PI / 2);
  // ceiling: dark blue with gold stars and a glowing dome in the middle
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0), new THREE.MeshBasicMaterial({ map: canvasTex(1024, 768, (c, w, h) => { c.fillStyle = '#141a3a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { const x = Math.random() * w, y = Math.random() * h, s = 3 + Math.random() * 6; c.fillStyle = 'rgba(232,184,74,' + (0.4 + Math.random() * 0.6) + ')'; c.beginPath(); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, r = k % 2 ? s * 0.4 : s; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.fill(); } const q = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, 240); q.addColorStop(0, 'rgba(255,230,160,1)'); q.addColorStop(0.5, 'rgba(232,184,74,.6)'); q.addColorStop(1, 'rgba(232,184,74,0)'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.strokeStyle = '#e8b84a'; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10); }) }));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = H + 0.6; g.add(ceil);
  // columns along the walls (gold capitals)
  const col = (x, z) => { B.add(M.marbleW, new THREE.CylinderGeometry(0.28, 0.32, H + 0.6, 20), MX(x, (H + 0.6) / 2, z)); B.add(M.gold, new THREE.CylinderGeometry(0.42, 0.3, 0.4, 20), MX(x, H + 0.2, z)); B.add(M.gold, new THREE.CylinderGeometry(0.4, 0.42, 0.3, 20), MX(x, 0.15, z)); for (let k = 1; k < 4; k++) B.add(M.gold, new THREE.TorusGeometry(0.3, 0.025, 6, 24), MX(x, k * 1.4, z, Math.PI / 2)); ctx.cw.addCircle('col', x, z, 0.36, H); };
  [-6, -2, 2, 6].forEach(x => { col(x, Z0 + 0.45); col(x, Z1 - 0.45); }); [-3, 3].forEach(z => { col(X0 + 0.45, z); col(X1 - 0.45, z); });
  // red carpet from the door to the throne
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(2.4, Z1 - Z0 - 1.2), new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.1, map: canvasTex(128, 512, (c, w, h) => { c.fillStyle = '#a81c2c'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8b84a'; c.fillRect(6, 0, 8, h); c.fillRect(w - 14, 0, 8, h); for (let y = 0; y < h; y += 64) { c.save(); c.translate(w / 2, y + 32); c.rotate(Math.PI / 4); c.fillRect(-12, -12, 24, 24); c.restore(); } }, { repeat: [1, 3] }) }));
  carpet.rotation.x = -Math.PI / 2; carpet.position.set(0, 0.012, 0.3); g.add(carpet);
  // throne on a dais at the back
  const TH = { x: 0, z: Z0 + 1.6 }; ctx.cw.addBox('throne', TH.x, TH.z, 3.4, 1.8, 1.3); shadow(TH.x, TH.z, 4.2, 2.6, 0.8);
  B.add(M.marbleW, roundedBox(3.4, 0.25, 1.8, 0.05, 2, 1), MX(TH.x, 0.125, TH.z)); B.add(M.gold, new THREE.BoxGeometry(3.45, 0.05, 1.85), MX(TH.x, 0.26, TH.z)); B.add(M.red, roundedBox(3.0, 0.22, 1.5, 0.05, 2, 1), MX(TH.x, 0.37, TH.z));
  B.add(M.gold, roundedBox(1.3, 0.5, 0.9, 0.08, 3, 1), MX(TH.x, 0.75, TH.z - 0.1)); B.add(M.red, roundedBox(1.1, 0.16, 0.8, 0.07, 3, 1), MX(TH.x, 1.06, TH.z));
  B.add(M.gold, roundedBox(1.4, 2.4, 0.22, 0.1, 3, 1), MX(TH.x, 1.9, TH.z - 0.5)); B.add(M.red, roundedBox(1.0, 1.8, 0.1, 0.08, 3, 1), MX(TH.x, 1.9, TH.z - 0.37));
  [-0.68, 0.68].forEach(x => { B.add(M.gold, roundedBox(0.18, 0.5, 0.85, 0.06, 2, 1), MX(TH.x + x, 1.2, TH.z - 0.05)); B.add(M.gold, new THREE.SphereGeometry(0.13, 12, 10), MX(TH.x + x, 1.5, TH.z + 0.35)); });
  for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.32; B.add(M.gold, new THREE.ConeGeometry(0.09, 0.4, 6), MX(TH.x + Math.sin(a) * 0.62, 3.25 + Math.cos(a) * 0.1, TH.z - 0.5, 0, 0, -a)); B.add(MAT.pinkEmit, new THREE.SphereGeometry(0.06, 8, 6), MX(TH.x + Math.sin(a) * 0.62, 3.47, TH.z - 0.5)); }
  const thG = glow(TH.x, 2.4, TH.z - 0.2, 5, 0.45, 0xffd070);
  // fountain in the middle (good cover)
  const F = { x: 0, z: 0.6 }; ctx.cw.addCircle('fountain', F.x, F.z, 1.35, 0.8); shadow(F.x, F.z, 3.6, 3.6, 0.6);
  B.add(M.marbleW, new THREE.CylinderGeometry(1.35, 1.45, 0.55, 8), MX(F.x, 0.275, F.z, 0, Math.PI / 8)); B.add(M.gold, new THREE.TorusGeometry(1.33, 0.06, 6, 8), MX(F.x, 0.56, F.z, Math.PI / 2, 0, Math.PI / 8));
  const water = new THREE.Mesh(new THREE.CircleGeometry(1.22, 8), new THREE.MeshStandardMaterial({ color: 0x3ac0d8, roughness: 0.05, metalness: 0.3, emissive: 0x0a4a5a, transparent: true, opacity: 0.85, envMapIntensity: 1.6 })); water.rotation.set(-Math.PI / 2, 0, Math.PI / 8); water.position.set(F.x, 0.5, F.z); g.add(water);
  B.add(M.marbleW, new THREE.CylinderGeometry(0.18, 0.28, 1.0, 12), MX(F.x, 0.95, F.z)); B.add(M.gold, new THREE.CylinderGeometry(0.62, 0.2, 0.2, 16), MX(F.x, 1.5, F.z)); B.add(M.gold, new THREE.SphereGeometry(0.16, 12, 10), MX(F.x, 1.72, F.z));
  const fg = glow(F.x, 1.0, F.z, 3.2, 0.35, 0x60e0ff);
  // majlis seats along the side walls, urns on pedestals
  const seat = (x, z, w, d) => { B.add(M.red, roundedBox(w, 0.42, d, 0.08, 3, 1), MX(x, 0.21, z)); B.add(M.gold, new THREE.BoxGeometry(w + 0.04, 0.04, d + 0.04), MX(x, 0.03, z)); ctx.cw.addBox('seat', x, z, w, d, 0.5); shadow(x, z, w + 0.5, d + 0.5, 0.6); };
  seat(X0 + 0.95, -0.0, 0.8, 2.4); seat(X1 - 0.95, 0.0, 0.8, 2.4);
  for (let i = 0; i < 3; i++) { B.add(i % 2 ? MAT.cushionA : MAT.cushionB, roundedBox(0.22, 0.5, 0.7, 0.07, 3, 1), MX(X0 + 0.6, 0.62, -0.8 + i * 0.8)); B.add(i % 2 ? MAT.cushionB : MAT.cushionA, roundedBox(0.22, 0.5, 0.7, 0.07, 3, 1), MX(X1 - 0.6, 0.62, -0.8 + i * 0.8)); }
  const urn = (x, z) => { B.add(M.marbleW, new THREE.BoxGeometry(0.6, 0.7, 0.6), MX(x, 0.35, z)); const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector2(0.12 + Math.sin(t * Math.PI) * 0.26 + (t > 0.85 ? (t - 0.85) * 1.2 : 0), t * 0.9)); } B.add(M.gold, new THREE.LatheGeometry(pts, 16), MX(x, 0.7, z)); ctx.cw.addCircle('urn', x, z, 0.42, 1.6); shadow(x, z, 1.2, 1.2, 0.7); };
  urn(-4.6, -3.2); urn(4.6, -3.2); urn(-4.6, 4.2); urn(4.6, 4.2);
  // chandeliers: gold rings with bulbs and crystal drops
  const crystal = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.02, metalness: 0.1, emissive: 0x6a6a7a, transparent: true, opacity: 0.85, envMapIntensity: 2 });
  const chand = []; [[-4.6, 0.6], [0, 0.6], [4.6, 0.6]].forEach(q => { const y = H - 0.9; B.add(M.gold, new THREE.CylinderGeometry(0.02, 0.02, 1.6, 6), MX(q[0], y + 1.0, q[1])); [[0.9, 0], [0.55, 0.35]].forEach(([r, dy]) => { B.add(M.gold, new THREE.TorusGeometry(r, 0.035, 6, 32), MX(q[0], y + dy, q[1], Math.PI / 2)); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; B.add(MAT.warmEmit, new THREE.SphereGeometry(0.06, 8, 6), MX(q[0] + Math.cos(a) * r, y + dy + 0.08, q[1] + Math.sin(a) * r)); B.add(crystal, new THREE.OctahedronGeometry(0.06, 0), MX(q[0] + Math.cos(a + 0.26) * r, y + dy - 0.18, q[1] + Math.sin(a + 0.26) * r, 0, 0, 0, 1, 2, 1)); } }); chand.push(glow(q[0], y + 0.1, q[1], 4.2, 0.6, 0xffe0a0)); });
  // gold drapes beside the back arches
  [-6, -2, 2, 6].forEach(x => { const d = new THREE.Mesh(new THREE.PlaneGeometry(0.9, H, 6, 1), std(0x8a1424, 1, 0, 0x200408, { side: THREE.DoubleSide })); const p = d.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 9) * 0.06); d.geometry.computeVertexNormals(); d.position.set(x + 0.75, H / 2 + 0.3, Z0 + 0.12); g.add(d); });
  // ---- lights ----
  g.add(new THREE.HemisphereLight(0xffe8c0, 0x6a4a3a, 0.78));
  const cl = [pl(0xffd890, 1.4, 11, -4.6, H - 1.2, 0.6), pl(0xffe0a0, 1.6, 12, 0, H - 1.2, 0.6), pl(0xffd890, 1.4, 11, 4.6, H - 1.2, 0.6)];
  pl(0x70e0ff, 0.9, 6, F.x, 1.4, F.z); pl(0xffc060, 1.2, 8, TH.x, 2.6, TH.z + 0.8); pl(0xff9080, 0.6, 14, 0, 3, Z1 - 1);
  B.flush(g);
  let t = 0;
  K.anim.push(dt => {
    t += dt; water.rotation.z = Math.PI / 8 + Math.sin(t * 0.6) * 0.02; fg.material.opacity = 0.3 + Math.sin(t * 2.4) * 0.08; thG.material.opacity = 0.4 + Math.sin(t * 1.3) * 0.08;
    chand.forEach((s, i) => { s.material.opacity = 0.55 + Math.sin(t * 3 + i * 2) * 0.05; }); cl.forEach((l, i) => { l.intensity = (i === 1 ? 1.6 : 1.4) + Math.sin(t * 7 + i * 3) * 0.04; });
    if (Math.random() < dt * 12) FX.emit('add', { n: 1, pos: { x: F.x, y: 1.8, z: F.z }, spread: 0.1, speed: 0.9, up: 1.6, life: [0.5, 0.9], size: [0.03, 0.06], end: 0.2, color: [[0.6, 0.9, 1], [0.8, 0.95, 1]] });
  });
  return { group: g, cw: ctx.cw, anim: K.anim, room: PALACE_ROOM };
}

/* ------------------------------------------------------------------ «الحلبة» ------------------------------------------------------------------ */
Tex.arenaFloor = function () {
  return canvasTex(1024, 1024, (g, w, h) => {
    const R = rng(61), C = w / 2; g.fillStyle = '#b07a4a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { const x = R() * w, y = R() * h, r = 30 + R() * 90, q = g.createRadialGradient(x, y, 0, x, y, r), c = R() > 0.5 ? '220,160,100' : '120,70,40'; q.addColorStop(0, 'rgba(' + c + ',.2)'); q.addColorStop(1, 'rgba(' + c + ',0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
    for (let i = 0; i < 9000; i++) { g.fillStyle = R() > 0.5 ? 'rgba(255,220,170,.14)' : 'rgba(70,40,20,.16)'; g.fillRect(R() * w, R() * h, 2, 2); }
    // emblem: rings, crossed sandals, stars
    const ring = (r, lw, c) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.arc(C, C, r, 0, TAU); g.stroke(); };
    ring(440, 16, 'rgba(232,184,74,.9)'); ring(410, 5, 'rgba(232,184,74,.7)'); ring(250, 12, 'rgba(200,40,40,.85)'); ring(228, 4, 'rgba(232,184,74,.8)');
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; g.save(); g.translate(C + Math.cos(a) * 330, C + Math.sin(a) * 330); g.rotate(a); g.fillStyle = i % 2 ? 'rgba(200,40,40,.75)' : 'rgba(232,184,74,.85)'; g.beginPath(); g.moveTo(-26, 0); g.lineTo(0, -16); g.lineTo(26, 0); g.lineTo(0, 16); g.fill(); g.restore(); }
    const sandal = rot => { g.save(); g.translate(C, C); g.rotate(rot); g.fillStyle = 'rgba(232,184,74,.95)'; g.beginPath(); g.ellipse(0, 0, 55, 160, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(160,30,30,.95)'; g.fillRect(-58, -60, 116, 34); g.fillStyle = 'rgba(90,40,10,.6)'; g.beginPath(); g.ellipse(0, 40, 30, 80, 0, 0, TAU); g.fill(); g.restore(); };
    sandal(0.6); sandal(-0.6);
  }, { repeat: [1, 1], aniso: 8 });
};
// a crowd painted on a strip: heads, waving arms, flags (bounces in anim)
Tex.crowd = function (seed) {
  return canvasTex(1024, 128, (g, w, h) => {
    const R = rng(seed || 3); g.clearRect(0, 0, w, h); const skin = ['#f0c8a0', '#d8a070', '#a87048', '#7a4a30'], cl = ['#f6f1e8', '#c8283a', '#2f7fc8', '#e8b84a', '#3fae3a', '#8a3ac8', '#1a1a2a'];
    for (let x = 6; x < w; x += 15 + R() * 6) { const y = 70 + R() * 14, c = cl[(R() * cl.length) | 0]; g.fillStyle = c; g.beginPath(); g.ellipse(x, y + 34, 12, 30, 0, 0, TAU); g.fill(); g.fillStyle = skin[(R() * 4) | 0]; g.beginPath(); g.arc(x, y, 8, 0, TAU); g.fill();
      if (R() < 0.4) { g.fillStyle = R() < 0.5 ? '#f6f1e8' : '#c8283a'; g.beginPath(); g.ellipse(x, y - 4, 9, 6, 0, Math.PI, TAU); g.fill(); }
      if (R() < 0.3) { g.strokeStyle = c; g.lineWidth = 5; g.beginPath(); g.moveTo(x + 8, y + 18); g.lineTo(x + 18, y - 14); g.stroke(); }
      if (R() < 0.08) { g.strokeStyle = '#3a2a1a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + 10); g.lineTo(x + 4, y - 44); g.stroke(); g.fillStyle = R() < 0.5 ? '#e8b84a' : '#c8283a'; g.fillRect(x + 4, y - 44, 28, 18); } }
  }, { repeat: [1, 1] });
};
function buildArena(scene) {
  const K = mapKit(scene, ARENA_ROOM, 59), { g, R, B, ctx, std, glow, shadow, pl } = K, { minX, maxX } = ARENA_ROOM;
  const M = { stone: std(0x8a7a8a, 0.9), stoneD: std(0x4a3e52, 0.95), stoneL: std(0xb8a8a0, 0.9), red: std(0xb81c2c, 0.85, 0, 0x2a0408), gold: MAT.brass, iron: std(0x2a2630, 0.4, 0.7), wood: std(0x5a3422, 0.9) };
  K.sky([[0, '#08061a'], [0.4, '#1a0e3a'], [0.7, '#4a1440'], [0.9, '#8a2a3a'], [1, '#d8603a']], 600);
  const W = maxX + 0.35;               // inner face of the arena wall
  // sand floor with the emblem, and a wider sand ring under the stands
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, W * 2), new THREE.MeshStandardMaterial({ map: Tex.arenaFloor(), roughness: 1, envMapIntensity: 0.15 })); fl.rotation.x = -Math.PI / 2; g.add(fl);
  const emG = new THREE.Mesh(new THREE.RingGeometry(W * 0.84, W * 0.87, 64), new THREE.MeshBasicMaterial({ color: 0xffc860, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); emG.rotation.x = -Math.PI / 2; emG.position.y = 0.02; g.add(emG);
  // arena wall (stone, red banners, gold trim) — a square with cut corners
  const wallH = 2.1, side = (x0, z0, x1, z1, banner) => { const L = Math.hypot(x1 - x0, z1 - z0), a = -Math.atan2(z1 - z0, x1 - x0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, nx = -(z1 - z0) / L, nz = (x1 - x0) / L;
    B.add(M.stone, new THREE.BoxGeometry(L, wallH, 0.6), MX(cx - nx * 0.3, wallH / 2, cz - nz * 0.3, 0, a)); B.add(M.stoneL, new THREE.BoxGeometry(L + 0.1, 0.16, 0.8), MX(cx - nx * 0.3, wallH + 0.08, cz - nz * 0.3, 0, a)); B.add(M.gold, new THREE.BoxGeometry(L, 0.06, 0.04), MX(cx + nx * 0.01, wallH - 0.14, cz + nz * 0.01, 0, a));
    const n = Math.max(1, Math.round(L / 2.4)); for (let i = 0; i <= n; i++) B.add(M.stoneD, new THREE.BoxGeometry(0.5, wallH + 0.3, 0.7), MX(lerp(x0, x1, i / n) - nx * 0.3, (wallH + 0.3) / 2, lerp(z0, z1, i / n) - nz * 0.3, 0, a));
    if (banner) for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, bx = lerp(x0, x1, t) + nx * 0.02, bz = lerp(z0, z1, t) + nz * 0.02; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.5), bannerM); m.position.set(bx, 1.15, bz); m.rotation.y = a; g.add(m); } };
  const bannerM = new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide, envMapIntensity: 0.1, map: canvasTex(128, 256, (c, w, h) => { c.fillStyle = '#a81424'; c.fillRect(0, 0, w, h - 30); c.beginPath(); c.moveTo(0, h - 30); c.lineTo(w / 2, h); c.lineTo(w, h - 30); c.fill(); c.fillStyle = '#e8b84a'; c.fillRect(0, 0, w, 14); c.fillRect(8, 0, 6, h - 34); c.fillRect(w - 14, 0, 6, h - 34); c.save(); c.translate(w / 2, 110); c.rotate(0.5); c.beginPath(); c.ellipse(0, 0, 14, 44, 0, 0, TAU); c.fill(); c.rotate(-1); c.beginPath(); c.ellipse(0, 0, 14, 44, 0, 0, TAU); c.fill(); c.restore(); }) });
  const ch = 1.4; side(-W + ch, -W, W - ch, -W, true); side(W, -W + ch, W, W - ch, true); side(W - ch, W, -W + ch, W, true); side(-W, W - ch, -W, -W + ch, false);
  side(W - ch, -W, W, -W + ch); side(W, W - ch, W - ch, W); side(-W + ch, W, -W, W - ch); side(-W, -W + ch, -W + ch, -W);
  // the big gate in the left wall
  const gate = new THREE.Mesh(new THREE.PlaneGeometry(3, 2.6), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.6, metalness: 0.5, envMapIntensity: 0.4, emissive: 0x200800, map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#1a0c08'; c.beginPath(); c.moveTo(0, h); c.lineTo(0, 70); c.quadraticCurveTo(w / 2, -40, w, 70); c.lineTo(w, h); c.fill(); c.strokeStyle = '#4a3a40'; c.lineWidth = 10; for (let x = 20; x < w; x += 36) { c.beginPath(); c.moveTo(x, 10); c.lineTo(x, h); c.stroke(); } for (let y = 80; y < h; y += 44) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } const q = c.createLinearGradient(0, h, 0, 100); q.addColorStop(0, 'rgba(255,120,40,.5)'); q.addColorStop(1, 'rgba(255,120,40,0)'); c.fillStyle = q; c.fillRect(0, 100, w, h); }) }));
  gate.position.set(-W + 0.02, 1.3, 0); gate.rotation.y = Math.PI / 2; g.add(gate); B.add(M.stoneD, new THREE.BoxGeometry(0.9, 3.2, 0.6), MX(-W - 0.3, 1.6, -1.8)); B.add(M.stoneD, new THREE.BoxGeometry(0.9, 3.2, 0.6), MX(-W - 0.3, 1.6, 1.8)); B.add(M.stoneL, new THREE.BoxGeometry(0.9, 0.5, 4.2), MX(-W - 0.3, 3.25, 0));
  // stands: 5 tiers going up and back, with a painted crowd on each tier
  const crowds = [];
  for (let k = 0; k < 5; k++) { const r = W + 1.0 + k * 1.25, y = wallH + 0.2 + k * 0.9;
    [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([dx, dz], si) => { const L = r * 2, cx = dx * (r + 0.6), cz = dz * (r + 0.6), ry = dx ? Math.PI / 2 : 0;
      B.add(k % 2 ? M.stone : M.stoneD, new THREE.BoxGeometry(L + 1.2, 0.9, 1.25), MX(cx, y - 0.45, cz, 0, ry));
      if (si === 3 && k < 2) return;          // gate side: no crowd right above the gate
      const m = new THREE.Mesh(new THREE.PlaneGeometry(L, 1.3), new THREE.MeshBasicMaterial({ map: Tex.crowd(si * 7 + k), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide })); m.material.map.repeat.set(L / 9, 1); m.material.map.wrapS = THREE.RepeatWrapping;
      m.position.set(dx * (r + 0.3), y + 0.6, dz * (r + 0.3)); m.rotation.y = dx ? -dx * Math.PI / 2 : (dz > 0 ? Math.PI : 0); g.add(m); crowds.push({ m, y: y + 0.6, p: si * 1.7 + k }); }); }
  // braziers in the corners (cover + fire), broken pillars and low barricades (cover)
  const fires = [];
  const brazier = (x, z) => { B.add(M.iron, new THREE.CylinderGeometry(0.55, 0.3, 0.5, 12), MX(x, 1.0, z)); B.add(M.iron, new THREE.CylinderGeometry(0.08, 0.12, 0.8, 8), MX(x, 0.4, z)); for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; B.add(M.iron, new THREE.CylinderGeometry(0.04, 0.04, 0.9, 6), MX(x + Math.cos(a) * 0.3, 0.4, z + Math.sin(a) * 0.3, Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4)); } B.add(M.gold, new THREE.TorusGeometry(0.55, 0.04, 6, 20), MX(x, 1.25, z, Math.PI / 2)); ctx.cw.addCircle('brazier', x, z, 0.55, 1.3); shadow(x, z, 1.6, 1.6, 0.7); fires.push({ f: addFire(K, x, 1.18, z, 1.1, 7), x, z }); };
  const bc = W - 1.15; brazier(-bc, -bc); brazier(bc, -bc); brazier(bc, bc); brazier(-bc, bc);
  const pillar = (x, z, h) => { B.add(M.stoneL, new THREE.CylinderGeometry(0.42, 0.48, h, 12), MX(x, h / 2, z)); B.add(M.stoneD, new THREE.BoxGeometry(1.1, 0.25, 1.1), MX(x, 0.12, z)); B.add(M.stone, new THREE.DodecahedronGeometry(0.32, 0), MX(x + 0.7, 0.2, z + 0.3, 1, 2, 0)); ctx.cw.addCircle('pillar', x, z, 0.5, h); shadow(x, z, 1.6, 1.6, 0.75); };
  pillar(-2.9, -2.5, 1.8); pillar(2.9, 2.5, 1.4);
  const barricade = (x, z, ry) => { B.add(M.wood, roundedBox(2.2, 0.75, 0.32, 0.05, 2, 1), MX(x, 0.38, z, 0, ry)); for (let i = -1; i <= 1; i++) B.add(M.iron, new THREE.ConeGeometry(0.07, 0.5, 6), MX(x + Math.cos(ry) * i * 0.8, 0.95, z - Math.sin(ry) * i * 0.8)); ctx.cw.addBox('barr', x, z, ry ? 0.4 : 2.2, ry ? 2.2 : 0.4, 0.9); shadow(x, z, ry ? 1.2 : 3, ry ? 3 : 1.2, 0.7); };
  barricade(2.6, -2.8, 0); barricade(-2.6, 2.8, 0);
  // spotlight towers outside the stands with sweeping beams
  const beamM = new THREE.MeshBasicMaterial({ color: 0xbfd8ff, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const beams = []; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz], i) => { const x = sx * (W + 8), z = sz * (W + 8), y = 12; B.add(M.iron, new THREE.CylinderGeometry(0.2, 0.3, y, 8), MX(x, y / 2, z)); B.add(MAT.warmEmit, new THREE.BoxGeometry(1.2, 0.8, 0.4), MX(x, y + 0.3, z)); glow(x, y + 0.3, z, 4, 0.8, 0xdde8ff);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.6, 22, 24, 1, true), beamM); cone.geometry.translate(0, -11, 0); const piv = new THREE.Group(); piv.position.set(x, y + 0.3, z); piv.add(cone); g.add(piv); beams.push({ piv, p: i * 1.6, sx, sz }); });
  // ---- lights ----
  g.add(new THREE.HemisphereLight(0x8a7aff, 0x6a2a2a, 0.62));
  const fl4 = [[-bc, -bc], [bc, -bc], [bc, bc], [-bc, bc]].map(q => pl(0xff8a3a, 1.6, 9, q[0], 1.9, q[1]));
  pl(0xcfe0ff, 1.3, 18, 0, 8, 0); pl(0xff4a6a, 0.8, 16, 0, 4, -W - 3);
  B.flush(g);
  let t = 0, fw = 3;
  K.anim.push(dt => {
    t += dt; fires.forEach(q => q.f(t)); fl4.forEach((l, i) => { l.intensity = 1.5 + Math.sin(t * 11 + i * 2) * 0.15 + Math.sin(t * 23 + i) * 0.1; });
    crowds.forEach(c => { c.m.position.y = c.y + Math.abs(Math.sin(t * 5 + c.p)) * 0.08; });
    beams.forEach(b => { b.piv.rotation.set(Math.PI * 0.25 + Math.sin(t * 0.5 + b.p) * 0.25, 0, 0); b.piv.rotation.y = Math.atan2(-b.sx, -b.sz) + Math.sin(t * 0.37 + b.p) * 0.5; b.piv.rotation.order = 'YXZ'; });
    emG.material.opacity = 0.35 + Math.sin(t * 2) * 0.15;
    fires.forEach(q => { if (Math.random() < dt * 4) FX.emit('add', { n: 1, pos: { x: q.x, y: 1.9, z: q.z }, spread: 0.3, speed: 0.3, up: 1.4, life: [0.8, 1.5], size: [0.03, 0.06], end: 0.2, color: [[1, 0.7, 0.25], [1, 0.45, 0.1]] }); });
    fw -= dt; if (fw <= 0) { fw = 2.5 + Math.random() * 3; const a = Math.random() * TAU, r = W + 6 + Math.random() * 6, cols = [[[1, 0.8, 0.3], [1, 0.4, 0.2]], [[0.5, 0.8, 1], [0.8, 0.5, 1]], [[1, 0.4, 0.6], [1, 0.9, 0.5]]][(Math.random() * 3) | 0];
      FX.emit('add', { n: 46, pos: { x: Math.cos(a) * r, y: 11 + Math.random() * 4, z: Math.sin(a) * r }, spread: 0.2, speed: 4.2, up: 0.6, life: [0.9, 1.5], size: [0.08, 0.16], end: 0.2, color: cols }); }
  });
  return { group: g, cw: ctx.cw, anim: K.anim, room: ARENA_ROOM };
}
const MAP_BUILDERS = { camp: s => buildCamp(s), harbor: s => buildHarbor(s), palace: s => buildPalace(s), arena: s => buildArena(s) };
