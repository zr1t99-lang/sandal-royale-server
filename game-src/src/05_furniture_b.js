/* ===== 05 furniture (2/2): TV wall + PS5, dart pillar, trophy shelves, drinks fridge, cue rack, neon skyline, flag, pendants, plants ===== */

Tex.dhowBW = function () {
  return canvasTex(256, 320, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#dcdcd8'); sky.addColorStop(1, '#a4a4a0'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.fillStyle = '#74746f'; g.fillRect(0, h * 0.64, w, h);
    const R = rng(6); for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(235,235,232,0.35)'; g.fillRect(R() * w, h * 0.66 + R() * h * 0.3, 20 + R() * 40, 2); }
    g.fillStyle = '#25231f'; g.beginPath(); g.moveTo(40, h * 0.64); g.lineTo(220, h * 0.64); g.lineTo(196, h * 0.74); g.lineTo(66, h * 0.74); g.closePath(); g.fill();
    g.fillRect(126, h * 0.16, 3, h * 0.48); g.fillRect(70, h * 0.5, 4, h * 0.14);
    g.fillStyle = '#eeeeea'; g.beginPath(); g.moveTo(131, h * 0.18); g.lineTo(206, h * 0.6); g.lineTo(131, h * 0.6); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(123, h * 0.26); g.lineTo(60, h * 0.6); g.lineTo(123, h * 0.6); g.closePath(); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, 0, w, h * 0.08);
  });
};
Tex.neonSymbols = function () {
  return canvasTex(256, 256, (g, w, h) => {
    g.lineCap = 'round'; g.lineJoin = 'round';
    const st = (fn) => { [[22, 'rgba(60,110,255,0.6)', 14], [8, 'rgba(120,160,255,0.9)', 9], [0, '#e8f0ff', 5]].forEach(a => { g.shadowBlur = a[0]; g.shadowColor = '#3a6bff'; g.strokeStyle = a[1]; g.lineWidth = a[2]; g.beginPath(); fn(); g.stroke(); }); g.shadowBlur = 0; };
    // neon sandal (side view, like the one under the logo): sole + arched strap. Replaces the old shape symbols.
    g.translate(128, 136); g.rotate(-0.18); g.scale(0.86, 0.86);
    st(() => { const L = 100, r = 17; g.moveTo(-L + r, -r); g.lineTo(L - r, -r); g.arc(L - r, 0, r, -Math.PI / 2, Math.PI / 2); g.lineTo(-L + r, r); g.arc(-L + r, 0, r, Math.PI / 2, Math.PI * 1.5); });
    st(() => { for (let i = 0; i <= 48; i++) { const u = i / 48, x = 90 - 145 * u, y = -17 - 44 * Math.pow(Math.sin(Math.PI * u), 0.6); i ? g.lineTo(x, y) : g.moveTo(x, y); } });
  }, { aniso: 2 });
};

const _cupProf = [[0.001, 0], [0.07, 0], [0.07, 0.02], [0.028, 0.034], [0.012, 0.06], [0.012, 0.1], [0.032, 0.115], [0.07, 0.18], [0.078, 0.27], [0.064, 0.27], [0.056, 0.2], [0.001, 0.17]].map(p => new THREE.Vector2(p[0], p[1]));
function addPlant(ctx, x, z, sc, collide, potHex) {
  sc = sc || 1; const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(sc);
  const pot = new THREE.Mesh(new THREE.LatheGeometry([[0.001, 0], [0.18, 0], [0.26, 0.3], [0.3, 0.55], [0.27, 0.62], [0.001, 0.6]].map(p => new THREE.Vector2(p[0], p[1])), 18), new THREE.MeshStandardMaterial({ color: potHex || 0xe4d8c4, roughness: 0.55 }));
  g.add(pot);
  const soil = new THREE.Mesh(new THREE.CircleGeometry(0.25, 14), new THREE.MeshLambertMaterial({ color: 0x2a1a10 })); soil.rotation.x = -Math.PI / 2; soil.position.y = 0.6; g.add(soil);
  const lg = new THREE.SphereGeometry(0.5, 10, 6); lg.scale(0.13, 0.016, 0.5); lg.translate(0, 0, 0.5);
  const R = rng(Math.round(x * 31 + z * 17 + 5)), leaves = [];
  for (let i = 0; i < 34; i++) {
    const a = i / 34 * TAU + R() * 0.3, tilt = 0.15 + R() * 0.95;
    leaves.push({ geo: lg, matrix: new THREE.Matrix4().compose(new THREE.Vector3(0, 0.6, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(-tilt, a, 0, 'YXZ')), new THREE.Vector3(1.3, 1.3, 1.5 + R() * 1.1)) });
  }
  g.add(new THREE.Mesh(mergeGeos(leaves), new THREE.MeshLambertMaterial({ color: 0x4d8a3f, side: THREE.DoubleSide })));
  ctx.scene.add(g);
  if (collide) { ctx.cw.addCircle('plant_' + Math.round(x * 10), x, z, 0.36 * sc, 1.6); ctx.bake.ao.push({ x, z, w: 1.1 * sc, d: 1.1 * sc, blur: 0.18, a: 0.5, round: true }); }
  return g;
}

function addTVWall(ctx) {
  const X = ROOM.maxX, S = ctx.scene, B = ctx.batch, Z0 = -0.8;
  B.add(MAT.walnut, new THREE.BoxGeometry(0.06, 3.0, 1.9), MX(X - 0.03, 1.5, -5.55));              // veneer return next to the dart pillar
  B.add(MAT.charcoal, new THREE.BoxGeometry(0.06, 2.5, 4.3), MX(X - 0.03, 1.85, Z0));              // backing panel
  const led = (h, d, y, z) => B.add(MAT.blueEmit, new THREE.BoxGeometry(0.03, h, d), MX(X - 0.075, y, z));
  led(0.06, 4.4, 3.115, Z0); led(0.06, 4.4, 0.585, Z0); led(2.56, 0.06, 1.85, Z0 - 2.17); led(2.56, 0.06, 1.85, Z0 + 2.17);
  wallWash(ctx, X - 0.1, 1.85, Z0, 8.2, 4.8, -Math.PI / 2, true); wallWash(ctx, X - 0.11, 1.85, Z0, 6.0, 3.6, -Math.PI / 2, true); wallWash(ctx, X - 0.12, 1.85, Z0, 4.4, 2.8, -Math.PI / 2, true);
  // television
  B.add(MAT.blackMetal, new THREE.BoxGeometry(0.04, 1.96, 3.44), MX(X - 0.09, 1.85, Z0));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(3.36, 1.9), new THREE.MeshBasicMaterial({ map: Tex.tvMenu(), toneMapped: false }));
  scr.rotation.y = -Math.PI / 2; scr.position.set(X - 0.115, 1.85, Z0); S.add(scr);
  addGlow(ctx, X - 0.8, 1.85, Z0, 6.2, 0.5, true);
  // floating cabinet: ribbed walnut left third, charcoal doors right, walnut top, blue under-glow
  const cx = X - 0.27;
  B.add(MAT.charcoal, new THREE.BoxGeometry(0.5, 0.52, 6.4), MX(cx, 0.46, Z0));
  B.add(MAT.walnut, new THREE.BoxGeometry(0.56, 0.04, 6.46), MX(cx, 0.74, Z0));
  const rib = new THREE.BoxGeometry(0.03, 0.5, 0.05);
  for (let z = -4.0 + 0.05; z < -1.9; z += 0.09) B.add(MAT.walnut, rib, MX(X - 0.53, 0.46, z));
  for (let i = 0; i < 4; i++) B.add(MAT.charcoal, new THREE.BoxGeometry(0.02, 0.48, 1.0), MX(X - 0.525, 0.46, -1.65 + i * 1.05 + 0.5));
  B.add(MAT.blueEmit, new THREE.BoxGeometry(0.04, 0.035, 6.3), MX(X - 0.52, 0.2, Z0));
  B.add(MAT.haloBlue, new THREE.PlaneGeometry(2.6, 8.4), MX(X - 1.0, 0.03, Z0, -Math.PI / 2, 0, 0));
  ctx.cw.addBox('tv_cabinet', cx, Z0, 0.56, 6.5, 0.8);
  ctx.bake.ao.push({ x: cx - 0.2, z: Z0, w: 1.3, d: 6.9, blur: 0.3, a: 0.4 });
  ctx.bake.blue.push({ x: X - 1.0, z: Z0, rx: 2.2, rz: 4.2, a: 0.7 });
  // soundbar, PS5 (white fins around a black core, blue light line), controller, small plant, neon sandal sign
  B.add(MAT.blackMetal, roundedBox(0.14, 0.07, 1.0, 0.02, 2, 1), MX(cx, 0.795, Z0));
  const ps = new THREE.Group(); ps.position.set(cx - 0.02, 0.76 + 0.21, 1.75);
  const white = new THREE.MeshStandardMaterial({ color: 0xf6f7fa, roughness: 0.28 }), fin = roundedBox(0.26, 0.42, 0.034, 0.016, 3, 1);
  [-1, 1].forEach(s => { const f = new THREE.Mesh(fin, white); f.position.z = s * 0.036; ps.add(f); });
  ps.add(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.4, 0.04), MAT.blackMetal));
  const base = new THREE.Mesh(roundedBox(0.28, 0.025, 0.2, 0.01, 2, 1), white); base.position.y = -0.215; ps.add(base);
  const pl = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.34, 0.01), MAT.blueEmit); pl.position.set(-0.13, 0, 0); ps.add(pl);
  S.add(ps);
  const pad = new THREE.Group(); pad.position.set(cx - 0.02, 0.775, 1.28); pad.rotation.y = 0.5;
  const pm = new THREE.MeshStandardMaterial({ color: 0xf2f3f7, roughness: 0.35 });
  pad.add(new THREE.Mesh(roundedBox(0.17, 0.04, 0.09, 0.02, 2, 1), pm));
  [-1, 1].forEach(s => { const gr = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.028, 0.1, 10), pm); gr.rotation.set(Math.PI / 2, 0, 0.3 * s); gr.position.set(0.085 * s, -0.004, 0.06); pad.add(gr); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.02, 10), MAT.blackMetal); st.position.set(0.04 * s, 0.028, 0.012); pad.add(st); });
  S.add(pad);
  addPlant(ctx, cx, -3.65, 0.42, false, 0xdfd3be).position.y = 0.76;
  const ns = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.85), new THREE.MeshBasicMaterial({ map: Tex.neonSymbols(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  ns.rotation.y = -Math.PI / 2; ns.position.set(X - 0.05, 2.35, 2.6); S.add(ns);
  addGlow(ctx, X - 0.3, 2.35, 2.6, 2.3, 0.45, true);
}

// walnut dart pillar at the back-right corner with an inset cabinet and dartboard
function addDartBay(ctx) {
  const B = ctx.batch, z0 = ROOM.minZ, cxp = 6.3;
  B.add(MAT.walnut, new THREE.BoxGeometry(1.7, 2.98, 0.42), MX(cxp, 1.49, z0 + 0.21));
  B.add(MAT.charcoal, new THREE.BoxGeometry(1.1, 1.7, 0.05), MX(cxp, 1.65, z0 + 0.435));
  B.add(MAT.walnutDark, new THREE.BoxGeometry(0.52, 0.8, 0.03), MX(cxp - 0.28, 0.5, z0 + 0.435)); B.add(MAT.walnutDark, new THREE.BoxGeometry(0.52, 0.8, 0.03), MX(cxp + 0.28, 0.5, z0 + 0.435));
  [cxp - 0.84, cxp + 0.84].forEach(x => { B.add(MAT.warmEmit, new THREE.BoxGeometry(0.02, 2.5, 0.03), MX(x, 1.55, z0 + 0.43)); wallWash(ctx, x, 1.55, z0 + 0.45, 0.8, 3.0, 0); });
  const db = new THREE.Mesh(new THREE.CircleGeometry(0.25, 40), new THREE.MeshStandardMaterial({ map: Tex.dartboard(), roughness: 0.7 })); db.position.set(cxp, 1.8, z0 + 0.465); ctx.scene.add(db);
  B.add(MAT.blackMetal, new THREE.TorusGeometry(0.255, 0.014, 8, 40), MX(cxp, 1.8, z0 + 0.465));
  B.add(MAT.warmEmit, new THREE.BoxGeometry(0.6, 0.02, 0.05), MX(cxp, 2.38, z0 + 0.46));
  wallWash(ctx, cxp, 2.0, z0 + 0.5, 1.4, 1.4, 0);
  ctx.cw.addBox('dart_pillar', cxp, z0 + 0.21, 1.7, 0.42, 3);
}

// back-left trophy niche: lit shelves, trophies, helmet, ball, trailing plant, drinks fridge
function addTrophyWall(ctx) {
  const B = ctx.batch, S = ctx.scene, z0 = ROOM.minZ, sh = (x0, x1, y) => {
    const w = x1 - x0, cx = (x0 + x1) / 2;
    B.add(MAT.walnut, new THREE.BoxGeometry(w, 0.04, 0.34), MX(cx, y, z0 + 0.17));
    B.add(MAT.warmEmit, new THREE.BoxGeometry(w - 0.1, 0.014, 0.02), MX(cx, y - 0.03, z0 + 0.3));
    wallWash(ctx, cx, y - 0.4, z0 + 0.04, w, 0.9, 0);
  };
  B.add(new THREE.MeshBasicMaterial({ color: 0xb98a58 }), new THREE.BoxGeometry(2.9, 2.1, 0.03), MX(-6.45, 1.95, z0 + 0.016));   // lit back panel
  B.add(MAT.walnut, new THREE.BoxGeometry(0.05, 2.1, 0.34), MX(-7.925, 1.95, z0 + 0.17)); B.add(MAT.walnut, new THREE.BoxGeometry(0.05, 2.1, 0.34), MX(-5.0, 1.95, z0 + 0.17));
  B.add(MAT.walnut, new THREE.BoxGeometry(2.95, 0.05, 0.34), MX(-6.45, 3.025, z0 + 0.17));
  sh(-7.9, -5.0, 2.4); sh(-6.95, -5.0, 1.62); sh(-6.95, -5.0, 0.95);
  const cupG = new THREE.LatheGeometry(_cupProf, 16);
  [[-7.65, 1.2], [-7.3, 0.9], [-6.95, 1.1], [-6.6, 0.8], [-6.25, 1.0]].forEach(c => { const m = new THREE.Mesh(cupG, MAT.brass); m.position.set(c[0], 2.42, z0 + 0.2); m.scale.setScalar(c[1]); S.add(m); });
  [-6.0, -5.65].forEach((x, i) => { const m = new THREE.Mesh(cupG, MAT.brass); m.position.set(x, 2.42, z0 + 0.2); m.scale.set(0.6, 0.6 + i * 0.2, 0.6); S.add(m); });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.115, 20, 14), new THREE.MeshStandardMaterial({ map: Tex.ball(), roughness: 0.45 })); ball.position.set(-5.5, 1.64 + 0.115, z0 + 0.2); S.add(ball);
  const hel = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 14, 0, TAU, 0, Math.PI * 0.62), new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.18, metalness: 0.3 })); hel.position.set(-6.3, 1.64 + 0.07, z0 + 0.2); hel.rotation.y = 0.5; S.add(hel);
  const vis = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 0.04), MAT.blackMetal); vis.position.set(-6.22, 1.64 + 0.1, z0 + 0.3); S.add(vis);
  [[-6.7, 0.95], [-5.9, 0.95]].forEach((c, i) => { const m = new THREE.Mesh(i ? cupG : new THREE.CylinderGeometry(0.05, 0.07, 0.14, 12), MAT.brass); m.position.set(c[0], c[1] + 0.02, z0 + 0.2); if (i) m.scale.setScalar(0.55); S.add(m); });
  addGlow(ctx, -6.45, 2.0, z0 + 0.5, 4.4, 0.22);
  // trailing plant (pot on the top shelf, vines hanging in front of the niche)
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.07, 0.14, 12), new THREE.MeshStandardMaterial({ color: 0xe4d8c4, roughness: 0.5 })); pot.position.set(-5.3, 2.49, z0 + 0.2); S.add(pot);
  const vg = new THREE.SphereGeometry(0.05, 8, 6); vg.scale(1, 0.4, 1.4); const R = rng(21), lv = [];
  for (let v = 0; v < 6; v++) { const vx = -5.3 + (R() - 0.5) * 0.2, len = 0.5 + R() * 0.9; for (let i = 0; i < Math.round(len / 0.08); i++) lv.push({ geo: vg, matrix: MX(vx + (R() - 0.5) * 0.06, 2.45 - i * 0.08, z0 + 0.34 + (R() - 0.5) * 0.04, 0, R() * 3, 0.3 * (R() - 0.5)) }); }
  S.add(new THREE.Mesh(mergeGeos(lv), new THREE.MeshLambertMaterial({ color: 0x4d9444 })));
  // drinks fridge
  const fx = -7.45, fz = z0 + 0.38;
  B.add(MAT.blackMetal, new THREE.BoxGeometry(0.82, 1.78, 0.74), MX(fx, 0.89, fz));
  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 1.5), new THREE.MeshBasicMaterial({ map: Tex.fridge() })); door.position.set(fx, 0.89, fz + 0.372); S.add(door);
  B.add(MAT.blackMetal, new THREE.BoxGeometry(0.82, 0.1, 0.04), MX(fx, 1.73, fz + 0.375)); B.add(MAT.blackMetal, new THREE.BoxGeometry(0.02, 1.1, 0.03), MX(fx + 0.35, 0.89, fz + 0.4));
  addGlow(ctx, fx, 1.0, fz + 0.7, 2.2, 0.3);
  ctx.cw.addBox('fridge', fx, fz, 0.84, 0.76, 1.8); ctx.bake.ao.push({ x: fx, z: fz + 0.1, w: 1.1, d: 1.1, blur: 0.18, a: 0.5 });
  ctx.bake.warm.push({ x: fx, z: fz + 0.9, r: 1.0, a: 0.12 });
}

// back-wall art: pool-cue rack, Gulf neon scene, framed dhow photo, Sadu wall hanging
function addBackWallArt(ctx) {
  const B = ctx.batch, S = ctx.scene, z0 = ROOM.minZ;
  B.add(MAT.walnut, new THREE.BoxGeometry(0.34, 1.4, 0.035), MX(-4.5, 1.75, z0 + 0.018));
  B.add(MAT.blackMetal, new THREE.BoxGeometry(0.34, 0.04, 0.1), MX(-4.5, 1.2, z0 + 0.06)); B.add(MAT.blackMetal, new THREE.BoxGeometry(0.34, 0.04, 0.1), MX(-4.5, 2.3, z0 + 0.06));
  [-0.12, -0.04, 0.04, 0.12].forEach((o, i) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.013, 1.42, 8), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xc9a064 : 0xe0bf86, roughness: 0.4 })); c.position.set(-4.5 + o, 1.78, z0 + 0.085 + i * 0.002); c.scale.set(1.5, 1, 1.5); S.add(c); });
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.7), new THREE.MeshBasicMaterial({ map: Tex.gulfNeon(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  neon.position.set(-2.4, 2.0, z0 + 0.03); S.add(neon); addGlow(ctx, -2.4, 1.9, z0 + 0.3, 4.0, 0.16);
  // framed photo
  const fx = -0.3, fy = 2.0;
  B.add(MAT.walnut, new THREE.BoxGeometry(1.2, 1.5, 0.05), MX(fx, fy, z0 + 0.03));
  B.add(new THREE.MeshStandardMaterial({ color: 0xf2eee6, roughness: 0.8 }), new THREE.PlaneGeometry(1.08, 1.38), MX(fx, fy, z0 + 0.057));
  const ph = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 1.1), new THREE.MeshLambertMaterial({ map: Tex.dhowBW() })); ph.position.set(fx, fy, z0 + 0.06); S.add(ph);
  // Sadu weaving hanging from a thin pole
  const fg = new THREE.PlaneGeometry(1.8, 1.15, 24, 12), p = fg.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.sin(x * 3.4 + y * 1.2) * 0.04 * (0.4 + (0.575 - y) * 0.8) + 0.02); }
  fg.computeVertexNormals();
  const fm = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: Tex.saduHang(), side: THREE.DoubleSide, roughness: 0.85 })); fm.position.set(1.9, 2.15, z0 + 0.09); S.add(fm);
  B.add(MAT.brass, new THREE.CylinderGeometry(0.015, 0.015, 1.95, 10), MX(1.9, 2.75, z0 + 0.09, 0, 0, Math.PI / 2));
  [-1, 1].forEach(s => B.add(MAT.brass, new THREE.SphereGeometry(0.03, 8, 6), MX(1.9 + s * 0.98, 2.75, z0 + 0.09)));
  wallWash(ctx, 1.9, 2.4, z0 + 0.05, 3.0, 2.2, 0);
}

// three black pendant lamps on a bar over the pool table
function addPendants(ctx, x, z) {
  const B = ctx.batch, y = 2.2, H = ROOM.H, dome = new THREE.LatheGeometry([[0.001, 0.2], [0.08, 0.2], [0.17, 0.15], [0.27, 0.02], [0.28, 0], [0.26, 0], [0.16, 0.12], [0.07, 0.17], [0.001, 0.17]].map(p => new THREE.Vector2(p[0], p[1])), 24);
  B.add(MAT.blackMetal, new THREE.BoxGeometry(2.7, 0.04, 0.05), MX(x, y + 0.45, z));
  [-1.3, 1.3].forEach(o => B.add(MAT.blackMetal, new THREE.CylinderGeometry(0.006, 0.006, H - y - 0.45, 5), MX(x + o, (H + y + 0.45) / 2, z)));
  [-0.9, 0, 0.9].forEach(o => {
    B.add(MAT.blackMetal, dome, MX(x + o, y, z)); B.add(MAT.blackMetal, new THREE.CylinderGeometry(0.006, 0.006, 0.3, 5), MX(x + o, y + 0.35, z));
    B.add(MAT.warmEmit, new THREE.CircleGeometry(0.2, 18), MX(x + o, y + 0.005, z, Math.PI / 2, 0, 0));
    addGlow(ctx, x + o, y - 0.18, z, 1.0, 0.7);
  });
  B.add(MAT.haloDown, new THREE.PlaneGeometry(3.6, 2.0), MX(x, 0.975, z, -Math.PI / 2, 0, 0));   // light pool on the felt
  ctx.bake.warm.push({ x, z, r: 2.6, a: 0.22 });
}
