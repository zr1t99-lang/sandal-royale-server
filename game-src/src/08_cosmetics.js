/* ===== 08g Cosmetics: purely visual looks for the approved GLB character (no gameplay effect)
   - dishdasha colour: per-character material clone whose shader tints ONLY the white dishdasha. The region comes from a UV mask
     rasterised once from triangles skinned to body bones (spine / arms / legs; head + ghutra, hands and feet excluded) and the
     tint is further limited to near-white texels, so skin, agal, sandals and the ghutra keep their original texture.
   - sunglasses: small procedural accessory parented to the Head bone, placed from the face geometry at load.
   - soot: darkened look after the Hot-Sandal explosion.
   The original texture / mesh / animations are never modified. ===== */
const THOBE_TINT = { white: null, beige: [0.9, 0.76, 0.55], grey: [0.46, 0.48, 0.52], sky: [0.52, 0.72, 0.95], brown: [0.45, 0.3, 0.19], navy: [0.12, 0.16, 0.3] };
const BOT_LOOKS = [
  { thobe: 'beige', acc: 'none', sandal: 'black', trail: 'none' }, { thobe: 'grey', acc: 'shades', sandal: 'classic', trail: 'none' },
  { thobe: 'white', acc: 'none', sandal: 'camo', trail: 'none' }, { thobe: 'navy', acc: 'shades', sandal: 'white', trail: 'none' },
  { thobe: 'brown', acc: 'none', sandal: 'kuwait', trail: 'none' }
];
const BODY_BONES = /^(Hips|Spine|Spine1|Spine2|LeftShoulder|RightShoulder|LeftArm|RightArm|LeftForeArm|RightForeArm|LeftUpLeg|RightUpLeg|LeftLeg|RightLeg)$/;
const Cosmetics = {
  mask: null, face: null,
  botLook(i) { return Object.assign({}, BOT_LOOKS[i % BOT_LOOKS.length]); },
  applyLook(char, look) { if (!char) return; char._look = Object.assign({}, look || {}); char._lookDirty = true; if (char.ready && char.mode !== 'loading') this._apply(char); },
  soot(char, on) { if (!char) return; char._soot = !!on; if (char._cos) char._cos.uSoot.value = on ? 1 : 0; else if (on) { char._lookDirty = true; this._apply(char); } },
  _apply(char) {
    char._lookDirty = false;
    if (!char.skinned || char.failed) return;
    const L = char._look || {}, sk = char.skinned;
    if (!char._cos) {
      if (!this.mask) this._buildMask(sk);
      const m = sk.material.clone(), u = char._cos = { uTint: { value: new THREE.Color(1, 1, 1) }, uOn: { value: 0 }, uMask: { value: this.mask }, uSoot: { value: 0 } };
      m.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, u);
        sh.fragmentShader = 'uniform vec3 uTint;uniform float uOn;uniform sampler2D uMask;uniform float uSoot;\n' + sh.fragmentShader.replace('#include <map_fragment>',
          '#ifdef USE_MAP\n vec4 texelColor = texture2D( map, vUv );\n texelColor = mapTexelToLinear( texelColor );\n' +
          ' float mk = texture2D( uMask, vUv ).r; float lo = min(texelColor.r, min(texelColor.g, texelColor.b)); float hi = max(texelColor.r, max(texelColor.g, texelColor.b));\n' +
          ' float wh = smoothstep(0.42, 0.62, lo) * (1.0 - smoothstep(0.10, 0.22, hi - lo));\n' +
          ' texelColor.rgb = mix(texelColor.rgb, texelColor.rgb * uTint, mk * wh * uOn);\n' +
          ' texelColor.rgb *= mix(1.0, 0.28, uSoot);\n' + ' diffuseColor *= texelColor;\n#endif');
      };
      m.customProgramCacheKey = () => 'sr-cos-v1';
      sk.material = m;
    }
    const t = THOBE_TINT[L.thobe]; char._cos.uOn.value = t ? 1 : 0; if (t) char._cos.uTint.value.setRGB(t[0], t[1], t[2]);
    char._cos.uSoot.value = char._soot ? 1 : 0;
    // accessory
    if (L.acc === 'shades') { if (!char._shades) { char._shades = this._makeShades(char); } if (char._shades) char._shades.visible = true; }
    else if (char._shades) char._shades.visible = false;
  },
  // UV-space mask of the dishdasha triangles (1024², built once, shared by every character)
  _buildMask(sk) {
    const g = sk.geometry, pos = g.attributes.position, uv = g.attributes.uv, si = g.attributes.skinIndex.array, sw = g.attributes.skinWeight.array, idx = g.index ? g.index.array : null;
    const names = sk.skeleton.bones.map(b => b.name.replace('mixamorig', '').replace(':', ''));
    const body = new Uint8Array(pos.count);
    for (let i = 0; i < pos.count; i++) { let bi = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw[i * 4 + k]; if (w > bw) { bw = w; bi = si[i * 4 + k]; } } const y = pos.getY(i), nm = names[bi]; body[i] = (BODY_BONES.test(nm) || (nm === 'Head' && y < Cosmetics.NECK_Y)) && !/Hand|Foot|Toe/.test(nm) ? 1 : 0; }
    const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, N, N); x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.lineWidth = 2; x.lineJoin = 'round';
    const tri = idx ? idx.length / 3 : pos.count / 3; x.beginPath(); let n = 0;
    for (let t = 0; t < tri; t++) {
      const a = idx ? idx[t * 3] : t * 3, b = idx ? idx[t * 3 + 1] : t * 3 + 1, d = idx ? idx[t * 3 + 2] : t * 3 + 2;
      if (!(body[a] && body[b] && body[d])) continue;
      x.moveTo(uv.getX(a) * N, uv.getY(a) * N); x.lineTo(uv.getX(b) * N, uv.getY(b) * N); x.lineTo(uv.getX(d) * N, uv.getY(d) * N); x.closePath();
      if (++n % 1500 === 0) { x.fill(); x.stroke(); x.beginPath(); }
    }
    x.fill(); x.stroke();
    const tex = this.mask = new THREE.CanvasTexture(c); tex.flipY = false; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
    this._maskCanvas = c;
  },
  // face geometry (bind pose): nose tip = front-most head vertex near the centre line
  _face(sk) {
    if (this.face) return this.face;
    const g = sk.geometry, pos = g.attributes.position, si = g.attributes.skinIndex.array, sw = g.attributes.skinWeight.array;
    const names = sk.skeleton.bones.map(b => b.name.replace('mixamorig', '').replace(':', '')), hi = names.indexOf('Head');
    let nose = null, top = -1e9, bot = 1e9;
    for (let i = 0; i < pos.count; i++) {
      let bi = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw[i * 4 + k]; if (w > bw) { bw = w; bi = si[i * 4 + k]; } }
      if (bi !== hi) continue; const X = pos.getX(i), Y = pos.getY(i), Z = pos.getZ(i);
      top = Math.max(top, Y); bot = Math.min(bot, Y);
      if (Math.abs(X) < 0.05 && Y > 1.3 && Y < 2.0 && (!nose || Z > nose.z)) nose = { x: X, y: Y, z: Z };
    }
    return (this.face = { nose: nose || { x: 0, y: 1.6, z: 0.45 }, top, bot, hi });
  },
  _makeShades(char) {
    const sk = char.skinned; if (!sk) return null;
    const F = this._face(sk), head = sk.skeleton.bones[F.hi]; if (!head) return null;
    const G = Cosmetics.SHADES;
    const g = new THREE.Group(), frame = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.35, metalness: 0.4 }), lens = new THREE.MeshStandardMaterial({ color: 0x0b0d14, roughness: 0.08, metalness: 0.7, envMapIntensity: 1.4 });
    for (const s of [-1, 1]) {
      const l = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 28), lens); l.rotation.x = Math.PI / 2; l.scale.set(G.lw, G.th, G.lh); l.position.set(s * G.gap, 0, 0); g.add(l);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.11, 6, 28), frame); rim.scale.set(G.lw, G.lh, 1.6 * G.lh); rim.position.set(s * G.gap, 0, 0.004); g.add(rim);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.022, G.arm), frame); arm.position.set(s * (G.gap + G.lw * 0.98), 0.01, -G.arm / 2); g.add(arm);
    }
    const br = new THREE.Mesh(new THREE.TorusGeometry(G.gap - G.lw * 0.85, 0.012, 6, 12, Math.PI), frame); br.position.set(0, G.lh * 0.25, 0.006); g.add(br);
    // place in model space in front of the eyes, then express it in Head-bone local space (bind pose)
    const P = new THREE.Matrix4().compose(new THREE.Vector3(0, G.y, G.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(G.tilt, 0, 0)), new THREE.Vector3(1, 1, 1));
    const inv = sk.skeleton.boneInverses[F.hi], M = new THREE.Matrix4().multiplyMatrices(inv, new THREE.Matrix4().multiplyMatrices(sk.bindMatrix, P));
    M.decompose(g.position, g.quaternion, g.scale); head.add(g);
    g.traverse(o => { o.layers.mask = sk.layers.mask; }); return g;
  },
  NECK_Y: 1.2,
  SHADES: { y: 1.74, z: 0.43, gap: 0.15, lw: 0.12, lh: 0.08, th: 0.02, arm: 0.3, tilt: 0.06 }
};
window.Cosmetics = Cosmetics;
