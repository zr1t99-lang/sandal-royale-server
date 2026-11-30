/* ===== 02 textures: all procedural (stand-ins for real scanned textures) ===== */
const Tex = {};

function diamond(g, cx, cy, r, fill) {
  g.fillStyle = fill; g.beginPath();
  g.moveTo(cx, cy - r); g.lineTo(cx + r, cy); g.lineTo(cx, cy + r); g.lineTo(cx - r, cy);
  g.closePath(); g.fill();
}
function star8(g, cx, cy, r1, r2, fill) {
  g.fillStyle = fill; g.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8, r = i % 2 ? r2 : r1;
    g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  g.closePath(); g.fill();
}
function woolNoise(g, w, h, seed, n, a) {
  const R = rng(seed);
  for (let i = 0; i < n; i++) {
    g.fillStyle = R() > 0.5 ? 'rgba(255,235,200,' + a + ')' : 'rgba(20,0,0,' + a + ')';
    g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2);
  }
}





// small ornaments used by the richer carpet / fabric
function flower(g, x, y, r, c1, c2) {
  g.fillStyle = c1;
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.42, r * 0.2, a, 0, TAU); g.fill(); }
  g.fillStyle = c2; g.beginPath(); g.arc(x, y, r * 0.3, 0, TAU); g.fill();
  g.fillStyle = c1; g.beginPath(); g.arc(x, y, r * 0.12, 0, TAU); g.fill();
}
function stepDiamond(g, cx, cy, n, s, cols) {
  for (let k = 0; k < n; k++) {
    g.fillStyle = cols[k % cols.length];
    for (let i = -(n - 1 - k); i <= n - 1 - k; i++) {
      const hgt = n - 1 - k - Math.abs(i);
      g.fillRect(cx + i * s - s / 2, cy - hgt * s - s / 2, s, s); g.fillRect(cx + i * s - s / 2, cy + hgt * s - s / 2, s, s);
    }
    break;
  }
}

Tex.carpet = function () {
  return canvasTex(1536, 1224, (g, w0, h0) => {
    const K = 0.62; g.scale(K, K); const w = w0 / K, h = h0 / K;
    const RED = '#6f1317', RED2 = '#8f1d22', NAVY = '#171b3e', CREAM = '#ead6ab', RUST = '#b5532f', ROSE = '#b8484a', SAND = '#c9a56a';
    g.fillStyle = RED; g.fillRect(0, 0, w, h);
    const band = (i, t, c) => { g.strokeStyle = c; g.lineWidth = t; g.strokeRect(i + t / 2, i + t / 2, w - 2 * i - t, h - 2 * i - t); };
    band(0, 46, NAVY); band(46, 10, CREAM); band(56, 130, RED2); band(186, 10, CREAM); band(196, 36, NAVY); band(232, 8, SAND); band(240, 14, NAVY);
    for (let i = 0; i < 70; i++) { const t = 12 + i * (w - 24) / 70; [[t, 22], [t, h - 22], [22, t], [w - 22, t]].forEach(q => { g.fillStyle = CREAM; g.fillRect(q[0] - 2, q[1] - 2, 4, 4); }); }
    // main border: alternating palmette flowers joined by vines (separate counts for long / short sides)
    const side = (len, horiz, far) => {
      const n = Math.round((len - 280) / 76), step = (len - 280) / n;
      for (let i = 0; i < n; i++) {
        const p = 140 + i * step + step / 2, off = far ? (horiz ? h - 121 : w - 121) : 121;
        const x = horiz ? p : off, y = horiz ? off : p;
        flower(g, x, y, 46, i % 2 ? CREAM : SAND, i % 2 ? NAVY : RUST);
        const vx = horiz ? x + step / 2 : x, vy = horiz ? y : y + step / 2;
        g.strokeStyle = ROSE; g.lineWidth = 5; g.beginPath(); g.arc(vx, vy, 20, 0, TAU); g.stroke();
        diamond(g, vx, vy, 12, NAVY);
      }
    };
    side(w, true, false); side(w, true, true); side(h, false, false); side(h, false, true);
    // field
    g.save(); g.beginPath(); g.rect(254, 254, w - 508, h - 508); g.clip();
    g.fillStyle = '#7a161a'; g.fillRect(254, 254, w - 508, h - 508);
    const s = 46;
    for (let y = 254; y < h - 254; y += s) for (let x = 254; x < w - 254; x += s) {
      const k = (((x - 254) / s) + ((y - 254) / s)) % 2;
      g.strokeStyle = 'rgba(234,214,171,0.35)'; g.lineWidth = 3; g.beginPath(); g.arc(x + s / 2, y + s / 2, s * 0.36, 0, TAU); g.stroke();
      diamond(g, x + s / 2, y + s / 2, s * 0.3, k ? 'rgba(23,27,62,0.65)' : 'rgba(181,83,47,0.55)');
      diamond(g, x + s / 2, y + s / 2, s * 0.13, k ? CREAM : SAND);
    }
    const cx = w / 2, cy = h / 2;
    // central medallion
    const ring = [[480, NAVY], [446, CREAM], [412, RED2], [366, SAND], [320, NAVY], [264, RUST], [216, CREAM], [158, RED], [108, NAVY]];
    ring.forEach((r, i) => star8(g, cx, cy, r[0], r[0] * (i % 2 ? 0.8 : 0.7), r[1]));
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; flower(g, cx + Math.cos(a) * 385, cy + Math.sin(a) * 385, 40, CREAM, RUST); }
    flower(g, cx, cy, 80, CREAM, RED);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; diamond(g, cx + Math.cos(a) * 560, cy + Math.sin(a) * 560, 44, NAVY); diamond(g, cx + Math.cos(a) * 560, cy + Math.sin(a) * 560, 22, CREAM); }
    [[254, 254], [w - 254, 254], [254, h - 254], [w - 254, h - 254]].forEach(c => {
      [260, 205, 150, 100].forEach((r, i) => { g.fillStyle = [NAVY, CREAM, RUST, RED2][i]; g.beginPath(); g.arc(c[0], c[1], r, 0, TAU); g.fill(); });
      flower(g, c[0], c[1], 50, CREAM, NAVY);
    });
    g.restore();
    woolNoise(g, w, h, 11, 60000, 0.035);
  });
};

Tex.sofa = function (rx, ry) {
  return canvasTex(512, 512, (g, w, h) => {
    const RED = '#8b1a1f', RED2 = '#a8272b', NAVY = '#1a1f4a', CREAM = '#f0e0bb', RUST = '#cf6a45';
    g.fillStyle = RED; g.fillRect(0, 0, w, h);
    const stripe = (y, t, c) => { g.fillStyle = c; g.fillRect(0, y, w, t); };
    stripe(0, 22, NAVY); stripe(22, 8, CREAM); stripe(30, 6, RED2); stripe(256, 22, NAVY); stripe(278, 8, CREAM); stripe(286, 6, RED2);
    for (let x = 0; x < w; x += 16) { g.fillStyle = CREAM; g.fillRect(x + 4, 8, 8, 6); g.fillRect(x + 4, 264, 8, 6); }
    [[40, 210], [296, 210]].forEach((rr, k) => {
      const cy = rr[0] + rr[1] / 2;
      for (let i = 0; i < 4; i++) {
        const cx = i * 128 + 64, s = 12;
        for (let a = 0; a < 6; a++) {
          const col = [NAVY, CREAM, RUST, RED, CREAM, NAVY][a];
          g.fillStyle = col;
          for (let u = -(5 - a); u <= 5 - a; u++) { const hh = 5 - a - Math.abs(u); g.fillRect(cx + u * s - s / 2, cy - hh * s - s / 2, s, s); if (hh) g.fillRect(cx + u * s - s / 2, cy + hh * s - s / 2, s, s); }
        }
        diamond(g, cx + 64, cy, 22, k ? CREAM : RUST); diamond(g, cx + 64, cy, 10, NAVY);
      }
    });
    for (let y = 0; y < h; y += 3) { g.fillStyle = 'rgba(0,0,0,0.07)'; g.fillRect(0, y, w, 1); }
    for (let x = 0; x < w; x += 3) { g.fillStyle = 'rgba(255,230,190,0.04)'; g.fillRect(x, 0, 1, h); }
    woolNoise(g, w, h, 5, 14000, 0.08);
  }, { repeat: [rx || 1, ry || 1] });
};

Tex.plaster = function (rx, ry) {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#e2c79c'; g.fillRect(0, 0, w, h);
    const R = rng(21);
    for (let i = 0; i < 220; i++) {
      const x = R() * w, y = R() * h, r = 25 + R() * 80;
      const gr = g.createRadialGradient(x, y, 0, x, y, r), c = R() > 0.5 ? '255,238,205' : '150,100,55';
      gr.addColorStop(0, 'rgba(' + c + ',0.13)'); gr.addColorStop(1, 'rgba(' + c + ',0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 9000; i++) { g.fillStyle = R() > 0.5 ? 'rgba(90,60,30,0.05)' : 'rgba(255,245,225,0.06)'; g.fillRect(R() * w, R() * h, 2 + R() * 2, 2 + R() * 2); }
  }, { repeat: [rx || 1, ry || 1] });
};

Tex.wood = function (rx, ry) {
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#5e2c16'; g.fillRect(0, 0, w, h);
    const R = rng(3);
    for (let i = 0; i < 160; i++) {
      g.strokeStyle = R() > 0.55 ? 'rgba(25,8,0,0.16)' : 'rgba(190,105,52,0.12)'; g.lineWidth = 1 + R() * 2.5;
      const y = R() * h; g.beginPath(); g.moveTo(0, y);
      g.bezierCurveTo(w * 0.3, y + R() * 10 - 5, w * 0.7, y + R() * 10 - 5, w, y + R() * 8 - 4); g.stroke();
    }
    for (let i = 0; i < 3; i++) { const x = R() * w, y = R() * h; for (let r = 3; r < 14; r += 3) { g.strokeStyle = 'rgba(30,10,0,0.3)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y, r * 2, r, 0, 0, TAU); g.stroke(); } }
    const gl = g.createLinearGradient(0, 0, 0, h); gl.addColorStop(0, 'rgba(255,200,140,0.10)'); gl.addColorStop(1, 'rgba(0,0,0,0.12)');
    g.fillStyle = gl; g.fillRect(0, 0, w, h);
  }, { repeat: [rx || 1, ry || 1] });
};

// octagon-table inlay: light-wood star on dark wood
Tex.inlay = function () {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#5a2a15'; g.fillRect(0, 0, w, h);
    [[120, '#8a4a26'], [104, '#3c1a0c'], [92, '#c28a50'], [70, '#5a2a15'], [56, '#d6a66a'], [36, '#3c1a0c']].forEach(a => star8(g, 128, 128, a[0], a[0] * 0.72, a[1]));
    flower(g, 128, 128, 22, '#e6c08a', '#5a2a15');
    for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(0,0,0,0.10)'; g.beginPath(); g.moveTo(0, i * 7); g.lineTo(w, i * 7 + 3); g.stroke(); }
  });
};

// ceiling panel between beams (light plank)
Tex.ceilingPanel = function () {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#b08a5c'; g.fillRect(0, 0, w, h);
    const R = rng(8);
    for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(60,30,10,0.35)'; g.fillRect(0, i * 43, w, 2); }
    for (let i = 0; i < 400; i++) { g.fillStyle = 'rgba(70,40,15,0.12)'; g.fillRect(R() * w, R() * h, 18, 1); }
  }, { repeat: [6, 5] });
};

// parquet-ish tile floor visible at the edges
Tex.floor = function () {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#b79a72'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(70,45,20,0.5)'; g.lineWidth = 2;
    for (let i = 0; i <= 2; i++) { g.strokeRect(0, 0, w, h); g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, h); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke(); }
    woolNoise(g, w, h, 17, 2500, 0.05);
  }, { repeat: [10, 8] });
};

// Kuwait flag: green / white / red with black trapezoid at the hoist
Tex.flag = function () {
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#007a3d'; g.fillRect(0, 0, w, h / 3);
    g.fillStyle = '#f4f4f0'; g.fillRect(0, h / 3, w, h / 3);
    g.fillStyle = '#ce1126'; g.fillRect(0, 2 * h / 3, w, h / 3);
    g.fillStyle = '#101010'; g.beginPath();
    g.moveTo(0, 0); g.lineTo(h * 0.5, h / 3); g.lineTo(h * 0.5, 2 * h / 3); g.lineTo(0, h); g.closePath(); g.fill();
    for (let i = 0; i < 12; i++) { g.fillStyle = 'rgba(0,0,0,' + (0.04 + (i % 2) * 0.05) + ')'; g.fillRect(i * w / 12, 0, w / 24, h); }
  });
};

// stylized framed pictures (sepia dhow, old skyline) -- placeholders for real art
Tex.dhow = function () {
  return canvasTex(256, 320, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#d8c8a8'); sky.addColorStop(1, '#a89878');
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.fillStyle = '#7a6a50'; g.fillRect(0, h * 0.68, w, h);
    g.fillStyle = '#2a2018'; g.beginPath(); g.moveTo(50, h * 0.68); g.lineTo(210, h * 0.68); g.lineTo(190, h * 0.76); g.lineTo(70, h * 0.76); g.closePath(); g.fill();
    g.fillRect(128, h * 0.2, 3, h * 0.48);
    g.fillStyle = '#e8dcc0'; g.beginPath(); g.moveTo(132, h * 0.22); g.lineTo(200, h * 0.64); g.lineTo(132, h * 0.64); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(125, h * 0.3); g.lineTo(75, h * 0.64); g.lineTo(125, h * 0.64); g.closePath(); g.fill();
  });
};
Tex.skyline = function () {
  return canvasTex(384, 288, (g, w, h) => {
    g.fillStyle = '#c9c4b8'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#6e6a60'; g.fillRect(0, h * 0.72, w, h);
    g.fillStyle = '#3a3830';
    g.fillRect(60, h * 0.42, 40, h * 0.3); g.fillRect(110, h * 0.5, 60, h * 0.22); g.fillRect(250, h * 0.46, 70, h * 0.26);
    g.fillRect(186, h * 0.18, 12, h * 0.54); g.beginPath(); g.moveTo(182, h * 0.18); g.lineTo(192, h * 0.08); g.lineTo(202, h * 0.18); g.fill();
    g.fillStyle = '#9a9488'; for (let i = 0; i < 14; i++) g.fillRect(20 + i * 24, h * 0.76 + (i % 2) * 6, 14, 3);
  });
};

// round wall plate (wicker/copper)
Tex.plate = function () {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#6b4325'; g.beginPath(); g.arc(128, 128, 126, 0, TAU); g.fill();
    ['#d4b078', '#8a5a2e', '#d4b078', '#8a5a2e', '#e6c890'].forEach((c, i) => {
      g.strokeStyle = c; g.lineWidth = 8; g.beginPath(); g.arc(128, 128, 112 - i * 22, 0, TAU); g.stroke();
    });
    star8(g, 128, 128, 26, 14, '#e6c890');
  });
};

// carved lattice for cabinet doors
Tex.lattice = function () {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#4a2212'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#a8683a'; g.lineWidth = 4;
    for (let i = -h; i < w + h; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke(); }
    g.fillStyle = '#2a1208'; for (let y = 16; y < h; y += 32) for (let x = 16; x < w; x += 32) g.fillRect(x - 3, y - 3, 6, 6);
  }, { repeat: [3, 1] });
};

// animated stylized football match on the TV (cheap 2D canvas redraw)
Tex.tvScreen = function () {
  const t = canvasTex(512, 288, () => { }, { aniso: 2 });
  const g = t.canvas.getContext('2d');
  const players = [];
  const R = rng(99);
  for (let i = 0; i < 12; i++) players.push({ x: 60 + R() * 390, y: 70 + R() * 170, t: i < 6, vx: (R() - 0.5) * 30, vy: (R() - 0.5) * 20 });
  let ball = { x: 256, y: 160 }, time = 0;
  t.tick = function (dt) {
    time += dt;
    g.fillStyle = '#1c1c2c'; g.fillRect(0, 0, 512, 288);
    for (let i = 0; i < 22; i++) { g.fillStyle = i % 2 ? '#2f7d36' : '#3a8c40'; g.fillRect(0, 60 + i * 10, 512, 10); }
    g.fillStyle = '#242a45'; for (let i = 0; i < 12; i++) g.fillRect(i * 44, 0, 40, 56);
    for (let i = 0; i < 240; i++) { g.fillStyle = ['#d33', '#ddd', '#36c', '#eb3'][i % 4]; g.fillRect((i * 37) % 512, 6 + ((i * 17) % 48), 3, 3); }
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 2;
    g.strokeRect(30, 70, 452, 190); g.beginPath(); g.moveTo(256, 70); g.lineTo(256, 260); g.stroke();
    g.beginPath(); g.arc(256, 165, 30, 0, TAU); g.stroke();
    g.strokeRect(30, 120, 40, 90); g.strokeRect(442, 120, 40, 90);
    players.forEach(p => {
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x < 40 || p.x > 470) p.vx *= -1; if (p.y < 80 || p.y > 250) p.vy *= -1;
      g.fillStyle = p.t ? '#f2f2f2' : '#2a49b8'; g.fillRect(p.x - 3, p.y - 7, 7, 12);
      g.fillStyle = '#e9b48a'; g.fillRect(p.x - 2, p.y - 11, 5, 4);
    });
    ball.x = 256 + Math.sin(time * 0.9) * 150; ball.y = 165 + Math.sin(time * 1.7) * 60;
    g.fillStyle = '#fff'; g.beginPath(); g.arc(ball.x, ball.y, 4, 0, TAU); g.fill();
    g.fillStyle = 'rgba(10,10,20,0.85)'; g.fillRect(14, 10, 150, 22);
    g.fillStyle = '#fff'; g.font = 'bold 15px sans-serif'; g.fillText('KWT  2 - 1  OPP   ' + (60 + Math.floor(time) % 30) + "'", 22, 27);
    t.needsUpdate = true;
  };
  t.tick(0);
  return t;
};
