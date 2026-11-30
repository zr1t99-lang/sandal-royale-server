/* ===== 03 modern textures (procedural stand-ins for scanned PBR maps) + geometry batching ===== */

// general matrix: position, euler (YXZ), scale
function MX(x, y, z, rx, ry, rz, sx, sy, sz) {
  return new THREE.Matrix4().compose(new THREE.Vector3(x || 0, y || 0, z || 0),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')),
    new THREE.Vector3(sx === undefined ? 1 : sx, sy === undefined ? 1 : sy, sz === undefined ? 1 : sz));
}

// collects static geometry per material and emits ONE mesh (one draw call) per material
class Batch {
  constructor() { this.m = new Map(); }
  add(mat, geo, matrix) { if (!this.m.has(mat)) this.m.set(mat, []); this.m.get(mat).push({ geo, matrix: matrix || new THREE.Matrix4() }); }
  flush(scene) { this.m.forEach((items, mat) => { const mesh = new THREE.Mesh(mergeGeos(items), mat); mesh.name = 'batch'; scene.add(mesh); }); this.m.clear(); }
}

// ---- walnut wood (long grain, pores, cathedral figure) ----
Tex.walnut = function (rx, ry) {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#613a22'; g.fillRect(0, 0, w, h);
    const R = rng(41);
    for (let i = 0; i < 280; i++) {
      const y = R() * h, dark = R() > 0.5, a1 = R() * 12 - 6, a2 = R() * 12 - 6;
      g.strokeStyle = dark ? 'rgba(22,9,3,' + (0.08 + R() * 0.2) + ')' : 'rgba(165,100,58,' + (0.05 + R() * 0.12) + ')';
      g.lineWidth = 0.6 + R() * 2.8; g.beginPath(); g.moveTo(0, y);
      g.bezierCurveTo(w * 0.3, y + a1, w * 0.7, y + a2, w, y + 0); g.stroke();
    }
    for (let k = 0; k < 3; k++) { const cx = R() * w, cy = R() * h; for (let r = 5; r < 56; r += 5) { g.strokeStyle = 'rgba(30,12,4,0.10)'; g.lineWidth = 1.3; g.beginPath(); g.ellipse(cx, cy, r * 3.2, r, 0, 0, TAU); g.stroke(); } }
    for (let i = 0; i < 3200; i++) { g.fillStyle = 'rgba(12,4,0,0.22)'; g.fillRect(R() * w, R() * h, 2 + R() * 6, 1); }
  }, { repeat: [rx || 1, ry || 1], aniso: 8 });
};

// ---- woven upholstery (tileable; used as colour + bump) ----
Tex.weave = function (hex) {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = hex; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) {
      g.fillStyle = ((x + y) / 4) % 2 ? 'rgba(255,248,235,0.045)' : 'rgba(45,30,15,0.05)'; g.fillRect(x, y, 4, 4);
    }
    const R = rng(5);
    for (let i = 0; i < 1800; i++) { g.fillStyle = R() > 0.5 ? 'rgba(255,250,240,0.04)' : 'rgba(40,30,20,0.04)'; g.fillRect(R() * w, R() * h, 1, 2 + R() * 3); }
  }, { repeat: [1, 1], aniso: 4 });
};

// ---- Sadu-style accent cushion on a cream ground (red + navy diamonds) ----
Tex.saduCream = function () {
  return canvasTex(256, 256, (g, w, h) => {
    const CREAM = '#e6d8c0', RED = '#8e1c22', NAVY = '#1d2146', RUST = '#c96a45';
    g.fillStyle = CREAM; g.fillRect(0, 0, w, h);
    const band = (y, t, c) => { g.fillStyle = c; g.fillRect(0, y, w, t); };
    band(0, 18, RED); band(18, 6, NAVY); band(232, 6, NAVY); band(238, 18, RED);
    [[44, 70], [142, 70]].forEach((rr, k) => {
      const cy = rr[0] + rr[1] / 2;
      for (let i = 0; i < 3; i++) {
        const cx = i * 96 + 48;
        diamond(g, cx, cy, 34, k ? NAVY : RED); diamond(g, cx, cy, 24, CREAM); diamond(g, cx, cy, 15, k ? RED : NAVY); diamond(g, cx, cy, 6, RUST);
        diamond(g, cx + 48, cy, 12, k ? RED : NAVY);
      }
    });
    for (let x = 0; x < w; x += 12) { g.fillStyle = RED; g.fillRect(x + 3, 26, 6, 6); g.fillRect(x + 3, 224, 6, 6); }
    for (let y = 0; y < h; y += 3) { g.fillStyle = 'rgba(0,0,0,0.05)'; g.fillRect(0, y, w, 1); }
    woolNoise(g, w, h, 9, 5000, 0.06);
  }, { repeat: [1, 1] });
};

// ---- wall plaster (warm taupe) ----
Tex.wallTaupe = function (hex) {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = hex; g.fillRect(0, 0, w, h);
    const R = rng(77);
    for (let i = 0; i < 120; i++) {
      const x = R() * w, y = R() * h, r = 30 + R() * 90, gr = g.createRadialGradient(x, y, 0, x, y, r), c = R() > 0.5 ? '255,235,210' : '40,25,15';
      gr.addColorStop(0, 'rgba(' + c + ',0.05)'); gr.addColorStop(1, 'rgba(' + c + ',0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    for (let i = 0; i < 7000; i++) { g.fillStyle = R() > 0.5 ? 'rgba(255,240,220,0.04)' : 'rgba(30,20,10,0.04)'; g.fillRect(R() * w, R() * h, 2, 2); }
  }, { repeat: [1, 1] });
};

// ---- big neutral vintage rug (beige/grey, distressed) ----
Tex.rugModern = function () {
  return canvasTex(1536, 1056, (g, w, h) => {
    const BASE = '#a89f94', TAN = '#9a9082', GREY = '#8c8c8e', BLUE = '#7d848f', RUST = '#8e7a6c', CREAM = '#c9c1b4', DARK = '#665d54';
    g.fillStyle = BASE; g.fillRect(0, 0, w, h);
    const R = rng(13);
    // fine all-over lattice (low contrast, vintage look)
    const s = 30;
    for (let y = 70; y < h - 70; y += s) for (let x = 70; x < w - 70; x += s) {
      const k = (((x - 70) / s) + ((y - 70) / s)) % 2;
      diamond(g, x + s / 2, y + s / 2, s * 0.46, k ? 'rgba(150,150,156,0.30)' : 'rgba(176,164,146,0.30)');
      diamond(g, x + s / 2, y + s / 2, s * 0.2, k ? 'rgba(228,221,208,0.7)' : 'rgba(144,151,162,0.55)');
    }
    // large soft lozenge motifs
    [[0.25, 0.5], [0.75, 0.5]].forEach(m => { g.globalAlpha = 0.5; [[240, TAN], [200, CREAM], [160, GREY], [110, BASE], [60, RUST]].forEach((r, i) => star8(g, w * m[0], h * m[1], r[0] * 0.8, r[0] * 0.55, r[1])); g.globalAlpha = 1; });
    // central medallion
    const cx = w / 2, cy = h / 2;
    [[300, TAN], [272, CREAM], [244, GREY], [205, BASE], [172, BLUE], [136, CREAM], [100, RUST], [64, BASE], [30, DARK]].forEach((r, i) => star8(g, cx, cy, r[0], r[0] * (i % 2 ? 0.8 : 0.7), r[1]));
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; flower(g, cx + Math.cos(a) * 385, cy + Math.sin(a) * 300, 34, CREAM, BLUE); }
    // border
    const band = (i, t, c) => { g.strokeStyle = c; g.lineWidth = t; g.strokeRect(i + t / 2, i + t / 2, w - 2 * i - t, h - 2 * i - t); };
    band(0, 18, DARK); band(18, 6, CREAM); band(24, 36, TAN); band(60, 6, CREAM); band(66, 5, GREY);
    for (let x = 36; x < w - 30; x += 40) { diamond(g, x + 10, 42, 12, RUST); diamond(g, x + 10, h - 42, 12, RUST); }
    for (let y = 36; y < h - 30; y += 40) { diamond(g, 42, y + 10, 12, RUST); diamond(g, w - 42, y + 10, 12, RUST); }
    // distress: worn patches, speckle, soft fading
    for (let i = 0; i < 340; i++) {
      const x = R() * w, y = R() * h, r = 20 + R() * 120, gr = g.createRadialGradient(x, y, 0, x, y, r), c = R() > 0.5 ? '232,226,214' : '100,92,84';
      gr.addColorStop(0, 'rgba(' + c + ',' + (0.12 + R() * 0.18) + ')'); gr.addColorStop(1, 'rgba(' + c + ',0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    for (let i = 0; i < 70000; i++) { g.fillStyle = R() > 0.5 ? 'rgba(255,248,235,0.10)' : 'rgba(50,40,30,0.10)'; g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); }
  }, { aniso: 8 });
};

// ---- polished concrete floor with BAKED light + ambient occlusion (world -> canvas: 96 px per metre) ----
Tex.floorBaked = function (bake) {
  const S = 96, W = 16 * S, D = 13 * S;
  const t = canvasTex(W, D, (g, w, h) => {
    g.fillStyle = '#8d8984'; g.fillRect(0, 0, w, h);
    const R = rng(99);
    for (let i = 0; i < 140; i++) {
      const x = R() * w, y = R() * h, r = 40 + R() * 160, gr = g.createRadialGradient(x, y, 0, x, y, r), c = R() > 0.5 ? '230,222,210' : '120,110,98';
      gr.addColorStop(0, 'rgba(' + c + ',0.10)'); gr.addColorStop(1, 'rgba(' + c + ',0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    g.strokeStyle = 'rgba(70,62,54,0.30)'; g.lineWidth = 2;
    for (let x = 0; x <= 16; x += 1.2) { g.beginPath(); g.moveTo(x * S, 0); g.lineTo(x * S, h); g.stroke(); }
    for (let z = 0; z <= 13; z += 1.2) { g.beginPath(); g.moveTo(0, z * S); g.lineTo(w, z * S); g.stroke(); }
    for (let i = 0; i < 40000; i++) { g.fillStyle = R() > 0.5 ? 'rgba(255,250,240,0.05)' : 'rgba(40,30,20,0.05)'; g.fillRect(R() * w, R() * h, 2, 2); }
    // warm light pools (screen blend) and blue gaming glow
    g.globalCompositeOperation = 'screen';
    (bake.warm || []).forEach(l => {
      const x = (l.x + 8) * S, y = (l.z + 6.5) * S, r = l.r * S, gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(255,196,120,' + l.a + ')'); gr.addColorStop(1, 'rgba(255,170,90,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    });
    (bake.blue || []).forEach(l => {
      const x = (l.x + 8) * S, y = (l.z + 6.5) * S, rx = l.rx * S, rz = l.rz * S;
      g.save(); g.translate(x, y); g.scale(1, rz / rx);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx); gr.addColorStop(0, 'rgba(70,100,255,' + l.a + ')'); gr.addColorStop(1, 'rgba(60,90,255,0)');
      g.fillStyle = gr; g.fillRect(-rx, -rx, 2 * rx, 2 * rx); g.restore();
    });
    g.globalCompositeOperation = 'source-over';
    // ambient occlusion: soft blurred footprints (shadowBlur trick, works on iOS Safari)
    (bake.ao || []).forEach(a => {
      g.save(); g.shadowColor = 'rgba(25,14,8,' + a.a + ')'; g.shadowBlur = a.blur * S; g.shadowOffsetX = 6000; g.fillStyle = '#000';
      const x = (a.x + 8) * S - a.w * S / 2, y = (a.z + 6.5) * S - a.d * S / 2;
      if (a.round) { g.beginPath(); g.ellipse(x + a.w * S / 2 - 6000, y + a.d * S / 2, a.w * S / 2, a.d * S / 2, 0, 0, TAU); g.fill(); } else g.fillRect(x - 6000, y, a.w * S, a.d * S);
      g.restore();
    });
  }, { aniso: 8 });
  return t;
};

// ---- ping-pong table top ----
Tex.ppTop = function () {
  return canvasTex(512, 288, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#1b3d96'); gr.addColorStop(1, '#14307c'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const R = rng(3); for (let i = 0; i < 4000; i++) { g.fillStyle = 'rgba(255,255,255,0.03)'; g.fillRect(R() * w, R() * h, 2, 2); }
    g.strokeStyle = '#f2f4f8'; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12);
    g.beginPath(); g.moveTo(6, h / 2); g.lineTo(w - 6, h / 2); g.stroke();
  });
};
Tex.felt = function () {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#1c6a3a'; g.fillRect(0, 0, w, h); const R = rng(8);
    for (let i = 0; i < 3500; i++) { g.fillStyle = R() > 0.5 ? 'rgba(180,255,200,0.07)' : 'rgba(0,30,10,0.12)'; g.fillRect(R() * w, R() * h, 1, 1); }
  }, { repeat: [10, 6] });
};
Tex.net = function () {
  return canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(245,245,245,0.75)'; g.lineWidth = 1;
    for (let x = 0; x <= w; x += 4) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y <= h; y += 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, w, 7);
  });
};

// ---- Kuwait-Towers-inspired neon skyline (transparent, additive) ----
Tex.towersNeon = function () {
  return canvasTex(1024, 512, (g, w, h) => {
    g.lineCap = 'round'; g.lineJoin = 'round';
    const stroke = (fn, wd) => { [[26, 'rgba(255,150,60,0.55)', wd + 6], [10, 'rgba(255,190,110,0.8)', wd + 2], [0, '#fff0cf', wd]].forEach(a => { g.shadowBlur = a[0]; g.shadowColor = '#ff9a3c'; g.strokeStyle = a[1]; g.lineWidth = a[2]; g.beginPath(); fn(); g.stroke(); }); g.shadowBlur = 0; };
    const base = 470;
    stroke(() => { // city skyline
      const p = [[20, base], [20, 430], [60, 430], [60, 395], [95, 395], [95, 350], [130, 350], [130, 410], [175, 410], [175, 380], [215, 380], [215, 440], [255, 440], [255, 405], [300, 405], [300, base]];
      p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]));
      const p2 = [[640, base], [640, 430], [690, 430], [690, 380], [735, 380], [735, 420], [780, 420], [780, 330], [820, 330], [820, 400], [870, 400], [870, 360], [920, 360], [920, 430], [1004, 430], [1004, base]];
      p2.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]));
    }, 4);
    const tower = (x, top, bulbY, br, base2) => stroke(() => {
      g.moveTo(x - base2, base); g.lineTo(x - 6, bulbY + br * 0.9); g.moveTo(x + base2, base); g.lineTo(x + 6, bulbY + br * 0.9);
      g.moveTo(x + br, bulbY); g.arc(x, bulbY, br, 0, TAU);
      g.moveTo(x, bulbY - br); g.lineTo(x, top); g.moveTo(x - 7, top + 26); g.lineTo(x, top); g.lineTo(x + 7, top + 26);
    }, 5);
    tower(420, 50, 250, 54, 26); tower(515, 150, 330, 38, 20); tower(585, 235, 355, 22, 14);
    stroke(() => { g.moveTo(300, base); g.lineTo(640, base); }, 4);
  }, { aniso: 2 });
};

// ---- dartboard (standard sector order, no branding) ----
Tex.dartboard = function () {
  return canvasTex(512, 512, (g, w, h) => {
    const cx = 256, cy = 256, order = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
    g.fillStyle = '#121214'; g.beginPath(); g.arc(cx, cy, 254, 0, TAU); g.fill();
    const ring = (r0, r1, a, b, i) => { const a0 = (i - 0.5) * TAU / 20 - Math.PI / 2, a1 = (i + 0.5) * TAU / 20 - Math.PI / 2; g.fillStyle = a; g.beginPath(); g.arc(cx, cy, r1, a0, a1); g.arc(cx, cy, r0, a1, a0, true); g.closePath(); g.fill(); };
    for (let i = 0; i < 20; i++) {
      const even = i % 2 === 0, A = even ? '#17171a' : '#efe3c4', B = even ? '#c0262c' : '#2f8f4a';
      ring(20, 150, A, 0, i); ring(150, 160, B, 0, i); ring(160, 224, A, 0, i); ring(224, 236, B, 0, i);
    }
    g.fillStyle = '#2f8f4a'; g.beginPath(); g.arc(cx, cy, 20, 0, TAU); g.fill(); g.fillStyle = '#c0262c'; g.beginPath(); g.arc(cx, cy, 9, 0, TAU); g.fill();
    g.fillStyle = '#efe3c4'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    order.forEach((n, i) => { const a = i * TAU / 20 - Math.PI / 2; g.fillText(String(n), cx + Math.cos(a) * 247, cy + Math.sin(a) * 247); });
  });
};

// ---- drinks fridge glass door (generic cans, no brands) ----
Tex.fridge = function () {
  return canvasTex(256, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f4f7ff'); gr.addColorStop(1, '#cfd8f0'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const cols = ['#d33a3a', '#2f6fd8', '#e8e8ea', '#e88a2e', '#7a45c8', '#2fb46a', '#d9345f'];
    const R = rng(12);
    for (let r = 0; r < 6; r++) {
      const y = 28 + r * 80; g.fillStyle = 'rgba(30,40,70,0.35)'; g.fillRect(0, y + 62, w, 5);
      for (let c = 0; c < 8; c++) {
        const x = 8 + c * 30, col = cols[Math.floor(R() * cols.length)];
        g.fillStyle = col; g.fillRect(x, y, 24, 62); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 3, y, 5, 62); g.fillStyle = '#c6c9d2'; g.fillRect(x, y, 24, 5);
      }
    }
  });
};

// ---- soccer ball ----
Tex.ball = function () {
  return canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#f6f6f4'; g.fillRect(0, 0, w, h); g.fillStyle = '#16161a';
    [[32, 30], [96, 30], [160, 30], [224, 30], [64, 92], [128, 92], [192, 92], [0, 92], [256, 92]].forEach(p => { g.beginPath(); for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - Math.PI / 2; g.lineTo(p[0] + Math.cos(a) * 15, p[1] + Math.sin(a) * 15); } g.closePath(); g.fill(); });
  });
};

// ---- generic football-game menu for the TV (no real logos or likenesses) ----
Tex.tvMenu = function () {
  return canvasTex(1024, 576, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#050a1c'); gr.addColorStop(0.55, '#0b1740'); gr.addColorStop(1, '#16286a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const sp = g.createRadialGradient(w * 0.72, h * 0.35, 10, w * 0.72, h * 0.35, 380); sp.addColorStop(0, 'rgba(110,150,255,0.45)'); sp.addColorStop(1, 'rgba(60,90,255,0)'); g.fillStyle = sp; g.fillRect(0, 0, w, h);
    // top tile row
    for (let i = 0; i < 12; i++) { g.fillStyle = i === 2 ? 'rgba(255,255,255,0.9)' : 'rgba(150,170,230,0.35)'; g.fillRect(40 + i * 44, 34, 34, 34); }
    // stylised player: white kit, dark skin-neutral silhouette
    g.save(); g.translate(w * 0.72, h * 0.62);
    g.fillStyle = '#e9edf7'; g.beginPath(); g.moveTo(-150, 260); g.lineTo(-170, 20); g.quadraticCurveTo(-120, -40, -50, -50); g.lineTo(50, -50); g.quadraticCurveTo(120, -40, 170, 20); g.lineTo(150, 260); g.closePath(); g.fill();
    g.fillStyle = '#c28a64'; g.beginPath(); g.ellipse(0, -110, 62, 76, 0, 0, TAU); g.fill();
    g.fillStyle = '#17120f'; g.beginPath(); g.ellipse(0, -160, 66, 40, 0, Math.PI, TAU); g.fill();
    g.fillStyle = '#dfe4f2'; g.fillRect(-48, -62, 96, 26);
    g.restore();
    // game title block (generic wording)
    g.fillStyle = '#ffffff'; g.font = '800 92px sans-serif'; g.textAlign = 'left'; g.fillText('FOOTBALL', 60, 330);
    g.fillStyle = '#6fa0ff'; g.font = '700 40px sans-serif'; g.fillText('ULTIMATE CLUB', 64, 380);
    g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(0, h - 90, w, 90);
    [['#ffffff', 60], ['#9fb4f0', 190], ['#9fb4f0', 320]].forEach(a => { g.fillStyle = a[0]; g.fillRect(a[1], h - 58, 100, 24); });
    g.fillStyle = '#d4243b'; g.fillRect(w - 230, h - 62, 160, 32);
  }, { aniso: 4 });
};

// helpers used by the textures above (defined in 02_textures.js): diamond, star8, flower, woolNoise
