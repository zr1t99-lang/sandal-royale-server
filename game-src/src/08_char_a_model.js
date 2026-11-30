/* ===== 08a KuwaitiBoy: reusable chibi character (model + rig). Animation lives in 08b. =====
   Procedural stand-in built to match the approved sheet (big head, brown eyes, thick brows, curved moustache,
   rosy cheeks, black wavy hair, white ghutra + black agal, white dishdasha, brown sandals).
   It is NOT a sculpted asset; a hand-modelled GLB would replace `_build()` and keep the same rig names.

   Rig hierarchy (all names live in this.rig):
     root > hips ( bounce / lean / roll )
              > upper ( twist ) > skirt, placket, head( face parts, brows, eyes, ghutra > shell, drape, agal ),
                                    armL/armR { sh > el > hand(socket) }
              > legL/legR { pv > foot }
*/
const HY = 0.385; // hip height above the ground (rig space)

Tex.cloth = function () {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#fcf7ee'; g.fillRect(0, 0, w, h);
    const R = rng(31);
    for (let i = 0; i < 60; i++) {
      const x = R() * w, y = R() * h;
      const gr = g.createLinearGradient(x, y, x + R() * 70 - 35, y + 20 + R() * 80);
      gr.addColorStop(0, 'rgba(205,185,155,0)'); gr.addColorStop(0.5, 'rgba(205,185,155,0.15)'); gr.addColorStop(1, 'rgba(205,185,155,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }
    for (let i = 0; i < 4000; i++) { g.fillStyle = 'rgba(160,140,110,0.04)'; g.fillRect(R() * w, R() * h, 1, 1); }
  });
};

// point on a sphere around the head centre: az 0 = front, +az toward +x; el = elevation (degrees)
function onHead(azDeg, elDeg, r) {
  const a = azDeg * Math.PI / 180, e = elDeg * Math.PI / 180;
  return new THREE.Vector3(r * Math.cos(e) * Math.sin(a), r * Math.sin(e), r * Math.cos(e) * Math.cos(a));
}

class KuwaitiBoy {
  static mats() {
    if (KuwaitiBoy._m) return KuwaitiBoy._m;
    const cloth = Tex.cloth();
    const M = (KuwaitiBoy._m = {
      skin: new THREE.MeshStandardMaterial({ color: 0xf2bf96, roughness: 0.5, emissive: 0x5a3320 }),
      skinDark: new THREE.MeshStandardMaterial({ color: 0xe6a47e, roughness: 0.5, emissive: 0x4a2a18 }),
      cheek: new THREE.MeshStandardMaterial({ color: 0xf08f78, roughness: 0.6, transparent: true, opacity: 0.85 }),
      robe: new THREE.MeshStandardMaterial({ color: 0xffffff, map: cloth, roughness: 0.72, side: THREE.DoubleSide, emissive: 0x38342c }),
      ghutra: new THREE.MeshStandardMaterial({ color: 0xffffff, map: cloth, roughness: 0.78, side: THREE.DoubleSide, emissive: 0x38342c }),
      black: new THREE.MeshStandardMaterial({ color: 0x14100f, roughness: 0.55 }),
      agal: new THREE.MeshStandardMaterial({ color: 0x1b1412, roughness: 0.4 }),
      eyeWhite: new THREE.MeshStandardMaterial({ color: 0xfffdf8, roughness: 0.25 }),
      iris: new THREE.MeshStandardMaterial({ color: 0x6e3a18, roughness: 0.3 }),
      pupil: new THREE.MeshBasicMaterial({ color: 0x0a0605 }),
      glint: new THREE.MeshBasicMaterial({ color: 0xffffff }),
      mouth: new THREE.MeshStandardMaterial({ color: 0x6a1d16, roughness: 0.5 }),
      sole: new THREE.MeshStandardMaterial({ color: 0x3a2314, roughness: 0.6 }),
      strap: new THREE.MeshStandardMaterial({ color: 0x70472a, roughness: 0.5 }),
      button: new THREE.MeshStandardMaterial({ color: 0xe4dac6, roughness: 0.4 })
    });
    Object.keys(M).forEach(k => { if (M[k].isMeshStandardMaterial) M[k].envMapIntensity = 0.35; });
    return M;
  }

  constructor(opts) {
    this.opts = opts || {};
    this.root = new THREE.Group(); this.root.name = 'KuwaitiBoy';
    this.rig = {};
    this.state = { t: 0, phase: 0, move: 0, runB: 0, lastV: 0, accel: 0, blinkT: -1, nextBlink: 2 + Math.random() * 2,
      brow: 0.12, mouth: 0.2, gx: 0, gz: 0, gy: 0, gxv: 0, gzv: 0, gyv: 0, tL: 0, tR: 0 };
    this._build();
  }

  _build() {
    const M = KuwaitiBoy.mats(), R = this.rig, mesh = (g, m) => new THREE.Mesh(g, m);
    const hips = new THREE.Group(); hips.position.y = HY; this.root.add(hips); R.hips = hips;
    const upper = new THREE.Group(); hips.add(upper); R.upper = upper;

    // ---- dishdasha: flared skirt (deformable) + chest, collar-less, with placket and buttons ----
    const prof = [[0.352, 0.255], [0.35, 0.3], [0.326, 0.4], [0.286, 0.52], [0.246, 0.62], [0.216, 0.7], [0.21, 0.76], [0.2, 0.82], [0.15, 0.86], [0.09, 0.885], [0.001, 0.89]]
      .map(p => new THREE.Vector2(p[0], p[1]));
    const sg = new THREE.LatheGeometry(prof, 22); sg.rotateY(Math.PI); sg.translate(0, -HY, 0);
    const skirt = mesh(sg, M.robe); upper.add(skirt); R.skirt = skirt;
    const pa = sg.attributes.position, n = pa.count, base = new Float32Array(n * 3), wgt = new Float32Array(n), sn = new Float32Array(n), cs = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i), r = Math.hypot(x, z) || 1;
      base[i * 3] = x; base[i * 3 + 1] = y; base[i * 3 + 2] = z;
      wgt[i] = Math.pow(clamp((0.64 - (y + HY)) / (0.64 - 0.255), 0, 1), 1.3); sn[i] = x / r; cs[i] = z / r;
    }
    R.skirtData = { base, wgt, sn, cs };
    const placket = mesh(new THREE.BoxGeometry(0.034, 0.34, 0.012), M.button); placket.position.set(0, 0.72 - HY, 0.212); upper.add(placket);
    [0.82, 0.76, 0.7].forEach(y => { const b = mesh(new THREE.SphereGeometry(0.012, 8, 6), M.skinDark); b.position.set(0, y - HY, 0.222); upper.add(b); });

    // ---- head ----
    const head = new THREE.Group(); head.position.set(0, 1.1 - HY, 0); upper.add(head); R.head = head;
    const face = mesh(new THREE.SphereGeometry(0.31, 32, 24), M.skin); face.scale.set(1.04, 0.97, 1.0); head.add(face);
    [-1, 1].forEach(s => {
      const ear = mesh(new THREE.SphereGeometry(0.055, 12, 10), M.skin); ear.scale.set(0.45, 1, 0.8); ear.position.set(s * 0.318, -0.01, -0.01); head.add(ear);
      const ch = mesh(new THREE.SphereGeometry(0.052, 12, 10), M.cheek); ch.scale.set(1, 0.8, 0.35);
      ch.position.copy(onHead(s * 40, -13, 0.297)); ch.rotation.set(0.2, s * 0.7, 0); head.add(ch);
    });
    const nose = mesh(new THREE.SphereGeometry(0.052, 14, 12), M.skinDark); nose.scale.set(1, 0.9, 0.95); nose.position.set(0, -0.04, 0.3); head.add(nose);
    const mouth = mesh(new THREE.SphereGeometry(0.034, 12, 10), M.mouth); mouth.scale.set(1.5, 0.5, 0.4); mouth.position.copy(onHead(0, -34, 0.3)); head.add(mouth); R.mouth = mouth;

    // eyes: white + brown iris + pupil + highlight; group scales in Y to blink
    R.eyes = [];
    [-1, 1].forEach(s => {
      const g = new THREE.Group(); g.position.set(s * 0.11, 0.025, 0.262);
      const w = mesh(new THREE.SphereGeometry(0.07, 16, 12), M.eyeWhite); w.scale.set(1.0, 1.12, 0.62); g.add(w);
      const look = new THREE.Group(); g.add(look);
      const ir = mesh(new THREE.SphereGeometry(0.047, 14, 12), M.iris); ir.scale.set(1, 1.1, 0.5); ir.position.z = 0.024; look.add(ir);
      const pu = mesh(new THREE.SphereGeometry(0.03, 10, 8), M.pupil); pu.scale.set(1, 1, 0.5); pu.position.z = 0.044; look.add(pu);
      const gl = mesh(new THREE.SphereGeometry(0.014, 8, 6), M.glint); gl.position.set(0.018, 0.024, 0.056); look.add(gl);
      head.add(g); R.eyes.push({ g, look });
    });
    // thick eyebrows (angle animated)
    R.brows = [];
    [-1, 1].forEach(s => {
      const g = new THREE.Group(); g.position.set(s * 0.115, 0.125, 0.268);
      const b = mesh(new THREE.SphereGeometry(0.05, 12, 8), M.black); b.scale.set(1.75, 0.55, 0.6); g.add(b);
      g.rotation.y = s * 0.38; head.add(g); R.brows.push(g);
    });

    // hair curls under the ghutra edge + curved moustache (one merged black mesh)
    const parts = [], sph = (r) => new THREE.SphereGeometry(r, 10, 8);
    const put = (g, v, sx, sy, sz) => parts.push({ geo: g, matrix: new THREE.Matrix4().compose(v, new THREE.Quaternion(), new THREE.Vector3(sx || 1, sy || 1, sz || 1)) });
    for (let az = -70; az <= 70; az += 10) put(sph(0.044), onHead(az, 36 + (Math.abs(az) % 20 ? 0 : 3) - Math.abs(az) * 0.08, 0.3), 1, 1.15, 1);
    for (let az = -84; az <= 84; az += 14) put(sph(0.046), onHead(az, 22 - Math.abs(az) * 0.1, 0.31), 1, 1, 1);
    [-1, 1].forEach(s => {
      const az = [0, 5, 11, 17, 23, 29].map(v => v * s), el = [-21, -22.5, -23.5, -23, -20.5, -16], rad = [0.034, 0.033, 0.03, 0.027, 0.022, 0.017];
      az.forEach((v, i) => put(sph(rad[i]), onHead(v, el[i], 0.318), 1.15, 0.9, 0.9));
    });
        head.add(mesh(mergeGeos(parts), M.black));

    // ghutra: tilted cap (covers top/sides, forehead stays open) + drape over shoulders + agal rings
    const ghutra = new THREE.Group(); ghutra.position.y = 0.0; head.add(ghutra); R.ghutra = ghutra;
    const shell = mesh(new THREE.SphereGeometry(0.352, 36, 22, 0, TAU, 0, Math.PI * 0.69), M.ghutra);
    shell.rotation.x = -1.31; shell.position.set(0, 0.03, -0.015); ghutra.add(shell); R.shell = shell;
    const drape = new THREE.Group(); drape.position.y = 0.02; ghutra.add(drape); R.drape = drape;
    const dg = new THREE.CylinderGeometry(0.34, 0.37, 0.36, 40, 6, true, 1.15, TAU - 2.3);
    { const p = dg.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), th = Math.atan2(x, z), k = (0.18 - y) / 0.36;  // k: 0 top .. 1 hem
        const wv = (Math.sin(th * 6) * 0.016 + Math.sin(th * 11 + 1) * 0.007) * k, r = Math.hypot(x, z);
        p.setXYZ(i, x * (1 + wv / r), y - Math.abs(wv) * 1.4 * k, z * (1 + wv / r));
      } dg.computeVertexNormals(); }
    const dm = mesh(dg, M.ghutra); dm.position.y = -0.2; drape.add(dm);
    [[0.335, 0.15], [0.322, 0.205]].forEach(a => {
      const ring = mesh(new THREE.TorusGeometry(a[0], 0.026, 10, 36), M.agal); ring.rotation.set(Math.PI / 2 - 0.12, 0, 0); ring.position.y = a[1]; ghutra.add(ring);
    });

    // ---- arms (short, wide dishdasha sleeves) ----
    const arm = (side) => {
      const sh = new THREE.Group(); sh.position.set(side * 0.2, 0.75 - HY, 0); upper.add(sh);
      sh.add(mesh(new THREE.SphereGeometry(0.078, 14, 10), M.robe));
      const up = mesh(new THREE.CylinderGeometry(0.068, 0.08, 0.2, 14), M.robe); up.position.y = -0.1; sh.add(up);
      const el = new THREE.Group(); el.position.y = -0.2; sh.add(el);
      el.add(mesh(new THREE.SphereGeometry(0.08, 14, 10), M.robe));
      const fo = mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.15, 14), M.robe); fo.position.y = -0.075; el.add(fo);
      const hand = new THREE.Group(); hand.position.y = -0.175; el.add(hand);
      hand.add(mesh(new THREE.SphereGeometry(0.058, 14, 10), M.skin));
      const th = mesh(new THREE.SphereGeometry(0.026, 8, 6), M.skin); th.position.set(-side * 0.04, 0.0, 0.03); hand.add(th);
      return { sh, el, hand, side };
    };
    R.armL = arm(1); R.armR = arm(-1);   // character's left = +x; right hand holds the sandal later (R.armR.hand)

    // ---- legs + brown sandals ----
    const leg = (side) => {
      const pv = new THREE.Group(); pv.position.set(side * 0.095, 0, 0); hips.add(pv);
      const th = mesh(new THREE.CylinderGeometry(0.05, 0.042, 0.34, 10), M.skin); th.position.y = -0.17; pv.add(th);
      const foot = new THREE.Group(); foot.position.y = -0.358; pv.add(foot);
      const sole = mesh(new THREE.SphereGeometry(0.1, 16, 10), M.sole); sole.scale.set(0.8, 0.17, 1.25); sole.position.z = 0.035; foot.add(sole);
      const toes = mesh(new THREE.SphereGeometry(0.05, 12, 8), M.skin); toes.scale.set(1.05, 0.7, 1.3); toes.position.set(0, 0.03, 0.05); foot.add(toes);
      const strap = mesh(new THREE.TorusGeometry(0.058, 0.014, 8, 14, Math.PI), M.strap); strap.position.set(0, 0.012, 0.045); foot.add(strap);
      const strap2 = mesh(new THREE.TorusGeometry(0.04, 0.012, 8, 12, Math.PI), M.strap); strap2.position.set(0, 0.012, 0.11); foot.add(strap2);
      return { pv, foot, side };
    };
    R.legL = leg(1); R.legR = leg(-1);
  }
}
