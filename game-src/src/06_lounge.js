/* ===== 06 lounge decor: makes the 3D room look like the painted menu artwork =====
   Wood-slat feature panels with neon signs on the two walls that used to be bare (left + front),
   a warm LED cove line along the top of every wall, and pink / blue light washes. All static geometry goes
   through the batch (a handful of draw calls); the neon signs are additive quads. */

// generic neon tube drawing: fn(g) traces the path, drawn three times (wide glow, mid, bright core)
function neonTex(w, h, glow, mid, core, draw) {
  return canvasTex(w, h, (g) => {
    g.lineCap = 'round'; g.lineJoin = 'round';
    const st = (fn, wd) => {
      [[26, mid.replace('A', '0.55'), wd + 9], [9, mid.replace('A', '0.9'), wd + 4], [0, core, wd]].forEach(a => {
        g.shadowBlur = a[0]; g.shadowColor = glow; g.strokeStyle = a[1]; g.lineWidth = a[2]; g.beginPath(); fn(); g.stroke();
      });
      g.shadowBlur = 0;
    };
    draw(g, st);
  }, { aniso: 2 });
}
Tex.neonCrown = function () {
  return neonTex(512, 384, '#ff3fc0', 'rgba(255,110,210,A)', '#ffe6f8', (g, st) => {
    st(() => { g.moveTo(96, 280); g.lineTo(70, 120); g.lineTo(176, 196); g.lineTo(256, 70); g.lineTo(336, 196); g.lineTo(442, 120); g.lineTo(416, 280); g.closePath(); }, 7);
    st(() => { g.moveTo(104, 322); g.lineTo(408, 322); }, 7);
    [[70, 96], [256, 46], [442, 96]].forEach(p => st(() => { g.arc(p[0], p[1], 13, 0, TAU); }, 6));
  });
};
Tex.neonDallah = function () {   // Arabic coffee pot outline
  return neonTex(384, 512, '#ff8a2a', 'rgba(255,170,90,A)', '#fff2d8', (g, st) => {
    st(() => { g.moveTo(150, 190); g.bezierCurveTo(96, 250, 70, 330, 96, 410); g.lineTo(104, 440); g.lineTo(264, 440); g.lineTo(272, 410); g.bezierCurveTo(298, 330, 272, 250, 218, 190); g.closePath(); }, 7);
    st(() => { g.moveTo(146, 190); g.bezierCurveTo(140, 150, 160, 120, 184, 104); g.bezierCurveTo(208, 120, 228, 150, 222, 190); }, 7);   // lid
    st(() => { g.moveTo(184, 104); g.lineTo(184, 66); g.moveTo(196, 56); g.arc(184, 56, 12, 0, TAU); }, 6);                                 // finial
    st(() => { g.moveTo(104, 250); g.bezierCurveTo(60, 236, 30, 200, 22, 150); g.lineTo(58, 176); g.bezierCurveTo(70, 204, 90, 222, 116, 232); }, 7);   // spout
    st(() => { g.moveTo(262, 232); g.bezierCurveTo(350, 220, 364, 330, 284, 372); }, 7);                                                     // handle
  });
};
Tex.neonStars = function () {
  return neonTex(512, 256, '#4a7dff', 'rgba(120,160,255,A)', '#eaf1ff', (g, st) => {
    const star = (cx, cy, R) => st(() => { for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? R * 0.45 : R; i ? g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) : g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } }, 6);
    star(256, 128, 86); star(92, 150, 46); star(420, 150, 46);
  });
};

function addLoungeDecor(ctx) {
  const { minX, maxX, minZ, maxZ, H } = ROOM, W = maxX - minX, D = maxZ - minZ, S = ctx.scene, B = ctx.batch;
  const neonMat = t => new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });

  // ---- warm LED cove line along the top of the back / left / front walls ----
  B.add(MAT.warmStrip, new THREE.BoxGeometry(W - 0.2, 0.035, 0.035), MX(0, H - 0.13, minZ + 0.03));
  B.add(MAT.warmStrip, new THREE.BoxGeometry(W - 0.2, 0.035, 0.035), MX(0, H - 0.13, maxZ - 0.03));
  B.add(MAT.warmStrip, new THREE.BoxGeometry(0.035, 0.035, D - 0.2), MX(minX + 0.03, H - 0.13, 0));
  // pink floor-level LED line under the left and front walls (the magenta glow in the artwork)
  B.add(MAT.pinkEmit, new THREE.BoxGeometry(0.03, 0.03, D - 0.3), MX(minX + 0.05, 0.13, 0));
  B.add(MAT.pinkEmit, new THREE.BoxGeometry(W - 0.3, 0.03, 0.03), MX(0, 0.13, maxZ - 0.05));

  // ---- wood-slat feature panel on a wall. (cx, cz) = centre on the wall, ry = wall facing, len = width ----
  const panel = (cx, cz, ry, len, y0, y1) => {
    const nx = Math.sin(ry), nz = Math.cos(ry), tx = Math.cos(ry), tz = -Math.sin(ry), h = y1 - y0, cy = (y0 + y1) / 2;
    B.add(MAT.slatBack, new THREE.BoxGeometry(len + 0.16, h + 0.16, 0.03), MX(cx + nx * 0.015, cy, cz + nz * 0.015, 0, ry));
    const sg = new THREE.BoxGeometry(0.07, h, 0.05), n = Math.floor(len / 0.125);
    for (let i = 0; i < n; i++) { const o = -len / 2 + 0.0625 + i * 0.125; B.add(MAT.walnut, sg, MX(cx + tx * o + nx * 0.05, cy, cz + tz * o + nz * 0.05, 0, ry)); }
    // brass frame + LED line above the panel, warm wash down the slats
    B.add(MAT.brass, new THREE.BoxGeometry(len + 0.2, 0.04, 0.07), MX(cx + nx * 0.05, y1 + 0.08, cz + nz * 0.05, 0, ry));
    B.add(MAT.brass, new THREE.BoxGeometry(len + 0.2, 0.04, 0.07), MX(cx + nx * 0.05, y0 - 0.08, cz + nz * 0.05, 0, ry));
    B.add(MAT.warmEmit, new THREE.BoxGeometry(len, 0.02, 0.03), MX(cx + nx * 0.09, y1 + 0.04, cz + nz * 0.09, 0, ry));
    B.add(MAT.haloDown, new THREE.PlaneGeometry(len + 0.6, 1.3), MX(cx + nx * 0.085, y1 - 0.5, cz + nz * 0.085, 0, ry));
  };
  const sign = (tex, cx, cy, cz, ry, w, h, washMat) => {
    const nx = Math.sin(ry), nz = Math.cos(ry);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), neonMat(tex)); m.position.set(cx + nx * 0.1, cy, cz + nz * 0.1); m.rotation.y = ry; S.add(m);
    B.add(washMat, new THREE.PlaneGeometry(w * 1.9, h * 1.9), MX(cx + nx * 0.092, cy, cz + nz * 0.092, 0, ry));
    return m;
  };

  // left wall (faces +x): pink neon crown
  panel(minX, -0.9, Math.PI / 2, 4.4, 0.55, 2.95);
  const crown = sign(Tex.neonCrown(), minX, 1.9, -0.9, Math.PI / 2, 1.9, 1.42, MAT.haloPink);
  // front wall (faces -z): blue stars on the left bay, orange dallah on the right bay
  panel(-4.4, maxZ, Math.PI, 4.6, 1.15, 2.95);
  const stars = sign(Tex.neonStars(), -4.4, 2.1, maxZ, Math.PI, 2.6, 1.3, MAT.haloBlue);
  panel(4.2, maxZ, Math.PI, 4.2, 1.15, 2.95);
  const dallah = sign(Tex.neonDallah(), 4.2, 2.08, maxZ, Math.PI, 1.2, 1.6, MAT.haloDown);

  // gentle neon breathing (cheap: three opacity writes per frame)
  let t = 0;
  ctx.animated.push(dt => {
    t += dt;
    crown.material.opacity = 0.86 + Math.sin(t * 2.1) * 0.14;
    stars.material.opacity = 0.86 + Math.sin(t * 1.7 + 1.3) * 0.14;
    dallah.material.opacity = 0.88 + Math.sin(t * 1.9 + 2.6) * 0.12;
  });
}
