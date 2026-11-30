/* ===== 05 furniture (1/2): sectional sofas, round coffee table, ping-pong table, pool table =====
   Every piece registers its own collider and its baked floor AO footprint (ctx.bake.ao). */

// One run of a modern sectional. (cx,cz) = midpoint of the BACK edge at the wall; ry = facing
// (0:+z, PI/2:+x, PI:-z, -PI/2:-x). opts: mat (fabric), arms [start,end], pillows [{lx,mat,tilt,yaw,solid}]
function addSofaRun(ctx, name, cx, cz, len, ry, opts) {
  opts = opts || {}; const B = ctx.batch, fab = opts.mat || MAT.beige, arms = opts.arms || [true, true];
  const c = Math.cos(ry), s = Math.sin(ry);
  const lm = (lx, ly, lz, tilt, yaw) => {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(cx + lx * c + lz * s, ly, cz - lx * s + lz * c), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry + (yaw || 0), 0)), new THREE.Vector3(1, 1, 1));
    if (tilt) m.multiply(new THREE.Matrix4().makeRotationX(tilt)); return m;
  };
  const armW = 0.22, x0 = arms[0] ? -len / 2 + armW : -len / 2, x1 = arms[1] ? len / 2 - armW : len / 2, inner = x1 - x0;
  const n = Math.max(1, Math.round(inner / 0.92)), sw = inner / n;
  B.add(MAT.charcoal, new THREE.BoxGeometry(len - 0.12, 0.13, 0.9), lm(0, 0.075, 0.5));                  // recessed plinth
  B.add(MAT.warmStrip, new THREE.BoxGeometry(len - 0.3, 0.014, 0.02), lm(0, 0.05, 0.96));                // warm LED under the front edge
  B.add(fab, boxUV(len - 0.02, 0.62, 0.13, 0.2), lm(0, 0.52, 0.07));                          // back frame
  for (let i = 0; i < n; i++) {
    const lx = x0 + (i + 0.5) * sw;
    B.add(fab, roundedBox(sw - 0.02, 0.28, 0.8, 0.09, 4, 0.2), lm(lx, 0.33, 0.58));                      // seat cushion
    B.add(fab, roundedBox(sw - 0.02, 0.5, 0.24, 0.09, 3, 0.2), lm(lx, 0.74, 0.25, -0.13));              // back cushion
  }
  [[arms[0], -1], [arms[1], 1]].forEach(a => { if (a[0]) B.add(fab, roundedBox(armW, 0.5, 1.02, 0.09, 3, 0.2), lm(a[1] * (len / 2 - armW / 2), 0.36, 0.52)); });
  const R = rng(Math.round(len * 100 + cx * 13 + cz * 7));
  (opts.pillows || []).forEach(p => {
    const sz = 0.44 + R() * 0.06, lx = p.lx * len / 2;
    B.add(p.mat, roundedBox(sz, sz, 0.15, 0.065, 3, sz), lm(lx, 0.7, 0.4, p.tilt === undefined ? -0.42 : p.tilt, p.yaw || (R() - 0.5) * 0.5));
  });
  const alongX = Math.abs(Math.sin(ry)) < 0.5, dir = { x: Math.sin(ry), z: Math.cos(ry) };
  ctx.cw.addBox(name, cx + dir.x * 0.52, cz + dir.z * 0.52, alongX ? len : 1.04, alongX ? 1.04 : len, 0.6);
  ctx.bake.ao.push({ x: cx + dir.x * 0.6, z: cz + dir.z * 0.6, w: alongX ? len + 0.2 : 1.3, d: alongX ? 1.3 : len + 0.2, blur: 0.28, a: 0.55 });
  const nl = Math.max(1, Math.round(len / 2.2));
  for (let i = 0; i < nl; i++) { const lx = -len / 2 + (i + 0.5) * len / nl; ctx.bake.warm.push({ x: cx + lx * c + 1.1 * s, z: cz - lx * s + 1.1 * c, r: 0.95, a: 0.14 }); }
}

// round walnut drum coffee table (slab top with visible grain, soft rounded edge, dark recessed base)
function addRoundTable(ctx, x, z, r, h) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const side = new THREE.MeshStandardMaterial({ map: Tex.walnut(7, 0.6), roughness: 0.4, metalness: 0.05 });
  const top = new THREE.MeshStandardMaterial({ map: Tex.walnut(1.4, 1.4), roughness: 0.32, metalness: 0.06 });
  const slab = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h - 0.06, 64), [side, top, side]); slab.position.y = 0.06 + (h - 0.06) / 2; g.add(slab);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r - 0.012, 0.018, 8, 64), side); rim.rotation.x = Math.PI / 2; rim.position.y = h - 0.012; g.add(rim);
  const rim2 = new THREE.Mesh(new THREE.TorusGeometry(r - 0.012, 0.014, 8, 64), side); rim2.rotation.x = Math.PI / 2; rim2.position.y = 0.075; g.add(rim2);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.9, r * 0.9, 0.06, 48), MAT.charcoal); base.position.y = 0.03; g.add(base);
  ctx.scene.add(g);
  ctx.cw.addCircle('coffee_table', x, z, r, h + 0.1);
  ctx.bake.ao.push({ x, z, w: r * 2.5, d: r * 2.5, blur: 0.3, a: 0.65, round: true });
  return g;
}

function addPingPong(ctx, x, z, ry) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; ctx.scene.add(g);
  const paint = new THREE.MeshStandardMaterial({ color: 0x13286a, roughness: 0.4 }), topM = new THREE.MeshStandardMaterial({ map: Tex.ppTop(), roughness: 0.28 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.03, 1.525), [paint, paint, topM, paint, paint, paint]); top.position.y = 0.76; g.add(top);
  const frame = (w, h, d, px, py, pz) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), MAT.blackMetal); m.position.set(px, py, pz); g.add(m); };
  frame(2.5, 0.05, 0.05, 0, 0.715, 0.55); frame(2.5, 0.05, 0.05, 0, 0.715, -0.55);
  [-1.15, 1.15].forEach(lx => {
    frame(0.05, 0.05, 1.45, lx, 0.715, 0);
    [-0.68, 0.68].forEach(lz => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.68, 10), MAT.blackMetal); leg.position.set(lx, 0.36, lz); g.add(leg);
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.035, 14), MAT.charcoal); wh.rotation.x = Math.PI / 2; wh.position.set(lx, 0.055, lz); g.add(wh);
      const fk = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.05), MAT.blackMetal); fk.position.set(lx, 0.09, lz); g.add(fk);
    });
    frame(0.04, 0.04, 1.36, lx, 0.22, 0);
  });
  // net + posts + clamps
  const net = new THREE.Mesh(new THREE.PlaneGeometry(1.83, 0.1525), new THREE.MeshBasicMaterial({ map: Tex.net(), transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  net.rotation.y = Math.PI / 2; net.rotation.set(0, Math.PI / 2, 0); net.scale.set(1, 1, 1);
  const nm = new THREE.Mesh(new THREE.PlaneGeometry(1.83, 0.1525), net.material); nm.rotation.y = Math.PI / 2; nm.position.set(0, 0.775 + 0.0762, 0); g.add(nm);
  [-0.915, 0.915].forEach(zz => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.19, 8), MAT.blackMetal); p.position.set(0, 0.86, zz); g.add(p);
    const cl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), MAT.blackMetal); cl.position.set(0, 0.76, zz * 1.0 + (zz > 0 ? 0.0 : 0)); g.add(cl);
  });
  // paddles + ball
  const red = new THREE.MeshStandardMaterial({ color: 0xc02a2a, roughness: 0.6 }), handle = new THREE.MeshStandardMaterial({ color: 0xc6955a, roughness: 0.6 });
  [[0.55, 0.25, 0.5], [0.9, -0.28, -0.8]].forEach(p => {
    const pg = new THREE.Group(); pg.position.set(p[0], 0.775 + 0.008, p[1]); pg.rotation.y = p[2];
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.083, 0.083, 0.012, 24), red); pg.add(b);
    const hd = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.016, 0.1), handle); hd.position.z = 0.125; pg.add(hd); g.add(pg);
  });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 8), new THREE.MeshStandardMaterial({ color: 0xfafafa, roughness: 0.3 })); ball.position.set(-0.4, 0.8, 0.1); g.add(ball);
  const alongX = Math.abs(Math.sin(ry)) < 0.5, w = alongX ? 2.9 : 1.7, d = alongX ? 1.7 : 2.9;
  ctx.cw.addBox('ping_pong', x, z, w, d, 0.85);
  ctx.bake.ao.push({ x, z, w: w + 0.3, d: d + 0.3, blur: 0.3, a: 0.5 });
  return g;
}

function addPoolTable(ctx, x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); ctx.scene.add(g);
  const wal = new THREE.MeshStandardMaterial({ map: Tex.walnut(2, 0.5), roughness: 0.36, metalness: 0.05 });
  const walD = new THREE.MeshStandardMaterial({ map: Tex.walnut(2, 0.5), color: 0xa88a76, roughness: 0.45 });
  const felt = new THREE.MeshStandardMaterial({ map: Tex.felt(), roughness: 0.95 }), rub = new THREE.MeshStandardMaterial({ color: 0x155a30, roughness: 0.8 });
  const add = (geo, mat, px, py, pz) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); g.add(m); return m; };
  add(new THREE.BoxGeometry(2.7, 0.25, 1.5), walD, 0, 0.73, 0);                                   // apron
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(2.34, 1.16), felt); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.866; g.add(fl);
  [-1, 1].forEach(s => {
    add(roundedBox(2.78, 0.1, 0.2, 0.035, 3, 1), wal, 0, 0.9, s * 0.68);                           // long rails
    add(roundedBox(0.2, 0.1, 1.56, 0.035, 3, 1), wal, s * 1.29, 0.9, 0);                            // end rails
    add(new THREE.BoxGeometry(2.3, 0.045, 0.04), rub, 0, 0.885, s * 0.58);                           // cushions
    add(new THREE.BoxGeometry(0.04, 0.045, 1.12), rub, s * 1.17, 0.885, 0);
  });
  const pk = new THREE.CylinderGeometry(0.068, 0.068, 0.012, 16);
  [[-1.2, -0.6], [-1.2, 0.6], [1.2, -0.6], [1.2, 0.6], [0, -0.62], [0, 0.62]].forEach(p => add(pk, MAT.blackMetal, p[0], 0.872, p[1]));
  const dm = new THREE.BoxGeometry(0.02, 0.006, 0.02);
  for (let i = 1; i < 8; i++) { const px = -1.17 + i * 0.29; if (Math.abs(px) > 0.1) [-1, 1].forEach(s => add(dm, MAT.brass, px, 0.951, s * 0.68)); }
  [-0.3, 0, 0.3].forEach(pz => [-1, 1].forEach(s => add(dm, MAT.brass, s * 1.29, 0.951, pz * 1.2)));
  const legProf = [[0.001, 0], [0.11, 0], [0.13, 0.04], [0.09, 0.14], [0.1, 0.2], [0.15, 0.3], [0.13, 0.4], [0.1, 0.5], [0.12, 0.6], [0.001, 0.62]].map(p => new THREE.Vector2(p[0], p[1]));
  const lg = new THREE.LatheGeometry(legProf, 18);
  [[-1.05, -0.58], [1.05, -0.58], [-1.05, 0.58], [1.05, 0.58]].forEach(p => add(lg, wal, p[0], 0, p[1]));
  add(new THREE.BoxGeometry(2.0, 0.08, 0.1), walD, 0, 0.35, 0); add(new THREE.BoxGeometry(0.1, 0.08, 1.0), walD, 0, 0.35, 0);
  // balls (triangle rack + cue ball) with vertex colours: one draw call
  const BR = 0.03, cols = [0xf4c20d, 0x1646b8, 0xd4262a, 0x5a2a8c, 0xf08a1c, 0x1b8a4a, 0x7a1c1c, 0x111111, 0xf4c20d, 0x1646b8, 0xd4262a, 0x5a2a8c, 0xf08a1c, 0x1b8a4a, 0x7a1c1c];
  const sph = new THREE.SphereGeometry(BR, 12, 8), items = [], colors = []; let k = 0;
  for (let row = 0; row < 5; row++) for (let i = 0; i <= row; i++) { items.push({ geo: sph, matrix: MX(0.55 + row * BR * 1.76, 0.866 + BR, (i - row / 2) * BR * 2.02) }); colors.push(cols[k++ % 15]); }
  items.push({ geo: sph, matrix: MX(-0.6, 0.866 + BR, 0.05) }); colors.push(0xf6f3ea);
  const bg = mergeGeos(items), per = sph.toNonIndexed().attributes.position.count, ca = new Float32Array(bg.attributes.position.count * 3), cc = new THREE.Color();
  colors.forEach((c, i) => { cc.setHex(c); for (let v = 0; v < per; v++) { const o = (i * per + v) * 3; ca[o] = cc.r; ca[o + 1] = cc.g; ca[o + 2] = cc.b; } });
  bg.setAttribute('color', new THREE.BufferAttribute(ca, 3));
  g.add(new THREE.Mesh(bg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, metalness: 0.1 })));
  // cue lying across the table + chalk
  const cue = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.0135, 1.45, 8), new THREE.MeshStandardMaterial({ color: 0xd9b27a, roughness: 0.4 }));
  cue.rotation.z = Math.PI / 2; cue.rotation.y = 0.12; cue.position.set(-0.1, 0.96, 0.52); g.add(cue);
  add(new THREE.BoxGeometry(0.03, 0.02, 0.03), new THREE.MeshStandardMaterial({ color: 0x2a64c8 }), 0.2, 0.96, -0.68);
  ctx.cw.addBox('pool_table', x, z, 2.95, 1.75, 0.95);
  ctx.bake.ao.push({ x, z, w: 3.2, d: 2.0, blur: 0.32, a: 0.6 });
  return g;
}
