/* ===== 08b KuwaitiBoy animation: procedural idle / walk / run / turn, cloth + ghutra secondary motion =====
   Pure presentation: it only reads { speed (m/s actual ground speed), turnRate (rad/s) } so gameplay stays separate.
   Later states (throw, dash, hit, victory) can be layered onto the same rig nodes. */
const ssm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const damp = (cur, tar, k, dt) => cur + (tar - cur) * (1 - Math.exp(-k * dt));
let _lift = 0;

// Leg swing angle (positive = foot forward). Stance is linear, so a planted foot moves backward at constant
// speed (no sliding when omega is matched to ground speed); swing is an eased return with a lifted foot.
function legAngle(phi, A, D) {
  const s0 = Math.PI * (1 - D), s1 = Math.PI * (1 + D);
  if (phi >= s0 && phi < s1) { _lift = 0; return Math.asin(Math.sin(A) * (1 - 2 * (phi - s0) / (s1 - s0))); } // linear foot travel
  let u = phi >= s1 ? phi - s1 : phi + TAU - s1; u /= (TAU - (s1 - s0));
  _lift = Math.sin(u * Math.PI);
  return -A + 2 * A * (u * u * (3 - 2 * u));
}
function stanceNow(phi, D) { return phi >= Math.PI * (1 - D) && phi < Math.PI * (1 + D); }

KuwaitiBoy.prototype._spring = function (key, target, dt, k, c) {
  const S = this.state, v = key + 'v';
  S[v] += (target - S[key]) * k * dt; S[v] *= Math.exp(-c * dt); S[key] += S[v] * dt;
};

KuwaitiBoy.prototype.update = function (dt, m) {
  dt = Math.min(Math.max(dt, 1e-4), 0.05);
  const S = this.state, R = this.rig, v = (m && m.speed) || 0, turn = (m && m.turnRate) || 0;
  S.t += dt;
  S.accel = damp(S.accel, (v - S.lastV) / dt, 10, dt); S.lastV = v;

  // smooth locomotion blend: idle <-> walk <-> run
  S.move = damp(S.move, ssm(0.05, 0.55, v), 12, dt);
  S.runB = damp(S.runB, ssm(1.9, 2.7, v), 8, dt);
  const mv = S.move, rb = S.runB, idle = 1 - mv;

  // gait: phase rate matched to ground speed so planted feet do not slide
  const A = lerp(0.78, 0.92, rb), D = lerp(0.55, 0.45, rb);
  const omega = clamp(TAU * D * v / (0.72 * Math.sin(A)), 0, 17);
  S.phase = (S.phase + omega * dt) % TAU;
  const phL = S.phase, phR = (S.phase + Math.PI) % TAU;
  const tL = legAngle(phL, A, D) * mv, liftL = _lift * mv * lerp(0.06, 0.12, rb);
  const tR = legAngle(phR, A, D) * mv, liftR = _lift * mv * lerp(0.06, 0.12, rb);
  S.tL = tL; S.tR = tR;

  // keep the stance foot on the floor: lower the hips by the stance leg's arc, add a hop while running
  const th = stanceNow(phL, D) ? tL : tR;
  const hop = rb * mv * 0.035 * (1 - Math.cos(2 * S.phase)) / 2;
  const breath = Math.sin(S.t * 2.2) * idle;
  const hipDrop = 0.375 * (1 - Math.cos(th));
  R.hips.position.y = HY - hipDrop * (1 - 0.2 * rb) + hop + breath * 0.004;

  // legs: rotate, keep soles level, lift in swing
  [[R.legL, tL, liftL], [R.legR, tR, liftR]].forEach(a => {
    a[0].pv.rotation.x = -a[1];
    a[0].foot.rotation.x = a[1] * 0.85;
    a[0].foot.position.y = -0.358 + a[2];
  });

  // body lean / roll / twist (turn banking + run lean + acceleration)
  const lean = rb * 0.26 + (1 - rb) * mv * 0.05 + clamp(S.accel * 0.012, -0.08, 0.14) * mv;
  R.hips.rotation.x = damp(R.hips.rotation.x, lean, 14, dt);
  R.hips.rotation.z = Math.sin(S.phase) * 0.045 * mv * (1 + rb) - clamp(turn * 0.02, -0.22, 0.22) * (0.4 + 0.6 * mv) + Math.sin(S.t * 0.6) * 0.012 * idle;
  R.upper.rotation.y = Math.sin(S.phase) * (0.1 + 0.1 * rb) * mv;
  R.upper.scale.y = 1 + 0.012 * breath;

  // arms: opposite to legs; bent elbows grow with speed (cartoon pumping when running)
  const g = lerp(0.9, 1.2, rb);
  [[R.armL, tR], [R.armR, tL]].forEach(a => {
    const arm = a[0], sw = a[1] * g * mv, s = arm.side;
    arm.sh.rotation.x = -sw - 0.05 * idle + breath * 0.01;
    arm.sh.rotation.z = s * (0.09 + 0.08 * rb + 0.012 * breath);
    arm.el.rotation.x = -(0.14 * idle + mv * (lerp(0.22, 1.1, rb) + 0.3 * Math.max(0, a[1]))) ;
  });

  // head: counter-lean, bob, idle look-around
  R.head.rotation.x = damp(R.head.rotation.x, -R.hips.rotation.x * 0.7 + Math.sin(S.t * 0.8) * 0.02 * idle + Math.sin(2 * S.phase) * 0.03 * mv, 16, dt);
  R.head.rotation.y = -R.upper.rotation.y * 0.8 + Math.sin(S.t * 0.45) * 0.1 * idle + clamp(turn * 0.03, -0.18, 0.18);
  R.head.rotation.z = -R.hips.rotation.z * 0.5 + Math.sin(S.t * 0.9) * 0.025 * idle;

  // face: blink, eye drift, brows, grin
  if (S.blinkT < 0) { S.nextBlink -= dt; if (S.nextBlink <= 0) { S.blinkT = 0; } }
  else { S.blinkT += dt / 0.15; if (S.blinkT >= 1) { S.blinkT = -1; S.nextBlink = 1.8 + Math.random() * 3.2; } }
  const lid = S.blinkT < 0 ? 1 : 1 - Math.sin(S.blinkT * Math.PI) * 0.93;
  const lx = Math.sin(S.t * 0.5) * 0.012 * idle, ly = Math.sin(S.t * 0.37) * 0.006 * idle;
  R.eyes.forEach(e => { e.g.scale.y = lid; e.look.position.set(lx, ly, 0); });
  S.brow = damp(S.brow, 0.1 + mv * 0.1 + rb * 0.12, 6, dt);
  S.mouth = damp(S.mouth, 0.18 + rb * 0.7 + mv * 0.1, 6, dt);
  R.brows[0].rotation.z = -S.brow; R.brows[1].rotation.z = S.brow;
  R.mouth.scale.set(1.5, 0.35 + S.mouth * 0.75, 0.4);

  // ghutra secondary motion (springs): trails behind when moving, lags the bob, rolls in turns
  const spd = clamp(v / 3.3, 0, 1.2);
  this._spring('gx', -(0.04 + 0.2 * spd) * mv - clamp(S.accel * 0.012, -0.12, 0.12), dt, 70, 9);
  this._spring('gz', clamp(turn * 0.035, -0.22, 0.22) + Math.sin(S.phase) * 0.035 * mv, dt, 70, 9);
  this._spring('gy', -(R.hips.position.y - HY) * 0.6, dt, 90, 10);
  R.ghutra.rotation.x = S.gx; R.ghutra.rotation.z = S.gz; R.ghutra.position.y = S.gy;
  R.drape.rotation.x = S.gx * 0.9 + Math.sin(2 * S.phase) * 0.05 * mv * (0.5 + rb);
  R.drape.rotation.z = S.gz * 0.8;

  // dishdasha: hem follows the legs, trails behind when running, flutters, sways in turns
  const D2 = R.skirtData, pa = R.skirt.geometry.attributes.position, trail = (0.02 * mv + 0.07 * rb) * mv;
  const accK = clamp(S.accel * 0.006, -0.05, 0.05);
  for (let i = 0; i < pa.count; i++) {
    const w = D2.wgt[i];
    let x = D2.base[i * 3], y = D2.base[i * 3 + 1], z = D2.base[i * 3 + 2];
    if (w > 0) {
      const s = D2.sn[i], c = D2.cs[i];
      const fwd = (tL * (0.5 + 0.5 * s) + tR * (0.5 - 0.5 * s)) / 0.9;
      z += w * (0.07 * fwd - trail * (c < 0 ? 1 : 0.5) - accK * (c < 0 ? 1 : 0.6));
      const flare = w * 0.03 * Math.abs(fwd) * Math.abs(c);
      x += s * flare; z += c * flare;
      x -= w * clamp(turn * 0.012, -0.06, 0.06);
      y += w * 0.014 * Math.sin(S.phase * 2 + Math.atan2(s, c) * 2.0) * mv;
    }
    pa.setXYZ(i, x, y, z);
  }
  pa.needsUpdate = true; R.skirt.geometry.computeVertexNormals();
};
