/* ===== 08 player controller: movement + collision (unchanged from Phase 1) driving the GulfBoy character =====
   Gameplay (this class) only tells the character how fast it is really moving and turning;
   all animation lives in 08_char_b_anim.js. */
class PlayerController {
  constructor(scene, x, z) {
    this.pos = new THREE.Vector3(x, 0, z);
    this.radius = 0.32;            // collision capsule radius (metres)
    this.height = 1.55;            // collision capsule height (metres)
    this.speed = 3.3;
    this.facing = Math.PI;         // faces -z (toward the back wall) at start
    this.vSmooth = 0; this.tSmooth = 0;
    const g = new THREE.Group();
    this.character = createCharacter(Profile.d.equip);
    g.add(this.character.root);
    // soft blob shadow under the character
    const blob = new THREE.Mesh(new THREE.CircleGeometry(0.46, 24), new THREE.MeshBasicMaterial({ map: softShadowTex(), transparent: true, depthWrite: false, opacity: 0.8 }));
    blob.rotation.x = -Math.PI / 2; blob.position.y = 0.025; g.add(blob);
    // collision capsule outline (shown with the "حدود التصادم" toggle)
    const cap = new THREE.Group();
    const wm = new THREE.MeshBasicMaterial({ color: 0x33ff88, wireframe: true, transparent: true, opacity: 0.55 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(this.radius, this.radius, this.height - 2 * this.radius, 14, 1, true), wm); body.position.y = this.height / 2;
    const top = new THREE.Mesh(new THREE.SphereGeometry(this.radius, 14, 6, 0, TAU, 0, Math.PI / 2), wm); top.position.y = this.height - this.radius;
    const bot = new THREE.Mesh(new THREE.SphereGeometry(this.radius, 14, 6, 0, TAU, Math.PI / 2, Math.PI / 2), wm); bot.position.y = this.radius;
    cap.add(body, top, bot); cap.visible = false; g.add(cap); this.debugCapsule = cap;
    this.group = g; scene.add(g);
    this.sync();
    this.combat = new Combat(scene, this);   // hearts / sandal / dodge / rounds (08_combat.js)
  }
  setDebug(v) { this.debugCapsule.visible = !!v; }
  // dir: world-space vector (x,z) with length 0..1
  update(dt, dirX, dirZ, cw) {
    let sm = 1;
    if (this.combat) { this.combat.update(dt, cw); if (this.combat.paused) return; if (this.combat.movementLocked()) { dirX = 0; dirZ = 0; } sm = this.combat.speedMul(this.combat.me); }   // only gameplay hook: no walking while throwing / dodging / down / countdown
    const px = this.pos.x, pz = this.pos.z, f0 = this.facing;
    const len = Math.min(1, Math.hypot(dirX, dirZ));
    if (len > 0.05) {
      const target = Math.atan2(dirX, dirZ);
      let d = target - this.facing; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.facing += d * Math.min(1, dt * 12);
      this.pos.x += (dirX / len) * this.speed * sm * len * dt;
      this.pos.z += (dirZ / len) * this.speed * sm * len * dt;
      cw.resolve(this.pos, this.radius);
    }
    // real ground speed (after collision) and turn rate feed the animation
    const sp = Math.hypot(this.pos.x - px, this.pos.z - pz) / Math.max(dt, 1e-4);
    const tr = Math.atan2(Math.sin(this.facing - f0), Math.cos(this.facing - f0)) / Math.max(dt, 1e-4);
    this.vSmooth = damp(this.vSmooth, sp, 18, dt); this.tSmooth = damp(this.tSmooth, tr, 14, dt);
    this.character.update(dt, { speed: this.vSmooth, turnRate: this.tSmooth });
    this.sync();
  }
  sync() {
    this.group.position.set(this.pos.x, 0, this.pos.z);
    this.group.rotation.y = this.facing;
  }
}

class ThirdPersonCamera {
  constructor(camera, cw) {
    this.cam = camera; this.cw = cw;
    this.yaw = 0; this.pitch = 0.34; this.dist = 4.6;   // was 3.9 (+18%): wider view of the diwaniya / opponents
    this.cur = new THREE.Vector3(0, 2.5, 7);
    this.focus = new THREE.Vector3();
    this.first = true;
  }
  rotate(dx, dy) {
    if (!this.locked) this.yaw -= dx * 0.0062;
    this.pitch = clamp(this.pitch + dy * 0.0048, -0.12, 1.15);
  }
  // forward / right on the ground plane for camera-relative movement
  basis() { return { fx: -Math.sin(this.yaw), fz: -Math.cos(this.yaw), rx: Math.cos(this.yaw), rz: -Math.sin(this.yaw) }; }
  // lock: world position of the locked opponent (or null). Locked = camera swings behind the player so the opponent stays in front;
  // vertical drag still tilts, horizontal drag is ignored. Releasing keeps the current yaw (no snap).
  update(dt, target, lock) {
    this.locked = !!lock;
    if (lock) {
      const want = Math.atan2(target.x - lock.x, target.z - lock.z);
      let d = want - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.yaw += this.first ? d : d * (1 - Math.exp(-7 * dt));
      this.focus.set(target.x + (lock.x - target.x) * 0.16, 1.2, target.z + (lock.z - target.z) * 0.16);
    } else this.focus.set(target.x, 1.2, target.z);
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    let d = this.dist, px = 0, py = 0, pz = 0;
    for (; ;) {
      px = this.focus.x + Math.sin(this.yaw) * cp * d;
      py = this.focus.y + sp * d;
      pz = this.focus.z + Math.cos(this.yaw) * cp * d;
      px = clamp(px, ROOM.minX + 0.25, ROOM.maxX - 0.25);
      pz = clamp(pz, ROOM.minZ + 0.25, ROOM.maxZ - 0.25);
      py = clamp(py, 0.5, ROOM.H - 0.3);
      if (d < 1.4 || !this.cw.pointBlocked(px, py, pz, 0.18)) break;
      d -= 0.25;
    }
    const k = this.first ? 1 : 1 - Math.exp(-14 * dt);
    this.cur.x += (px - this.cur.x) * k; this.cur.y += (py - this.cur.y) * k; this.cur.z += (pz - this.cur.z) * k;
    this.first = false;
    this.cam.position.copy(this.cur);
    this.cam.lookAt(this.focus);
    if (window.FX && FX.shakeT > 0) { this.cam.position.add(FX.shakeV); }
  }
}
