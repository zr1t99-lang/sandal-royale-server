/* ===== 01 util: math, seeded rng, canvas textures, geometry merge ===== */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasTex(w, h, draw, o) {
  o = o || {};
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (o.repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(o.repeat[0], o.repeat[1]);
  }
  t.anisotropy = o.aniso || 4;
  t.canvas = c;
  return t;
}

// matrix from position, y-rotation, scale
function M4(x, y, z, ry, sx, sy, sz) {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(x || 0, y || 0, z || 0),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry || 0, 0)),
    new THREE.Vector3(sx === undefined ? 1 : sx, sy === undefined ? 1 : sy, sz === undefined ? 1 : sz)
  );
}

// merge [{geo, matrix}] into one non-indexed BufferGeometry (one draw call per material)
function mergeGeos(items) {
  const pos = [], nor = [], uv = [];
  const nm = new THREE.Matrix3();
  const v = new THREE.Vector3();
  for (const it of items) {
    const g = it.geo.index ? it.geo.toNonIndexed() : it.geo;
    const m = it.matrix || new THREE.Matrix4();
    nm.getNormalMatrix(m);
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m);
      pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize();
      nor.push(v.x, v.y, v.z);
      if (u) uv.push(u.getX(i), u.getY(i)); else uv.push(0, 0);
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return out;
}

// box whose UVs are scaled so a texture repeats at a fixed world size
function boxUV(w, h, d, tileSize) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv, n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
    let su, sv;
    if (ax > 0.5) { su = d; sv = h; } else if (ay > 0.5) { su = w; sv = d; } else { su = w; sv = h; }
    uv.setXY(i, uv.getX(i) * su / tileSize, uv.getY(i) * sv / tileSize);
  }
  return g;
}

// soft radial glow sprite texture
function glowTex() {
  return canvasTex(128, 128, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    r.addColorStop(0, 'rgba(255,236,190,1)');
    r.addColorStop(0.25, 'rgba(255,190,100,0.55)');
    r.addColorStop(1, 'rgba(255,150,60,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, h);
  });
}

// Rounded (pillowy) box: subdivided box with corners pushed onto spheres of radius r.
// UVs are scaled to a world-size tile so fabric patterns keep a constant scale.
function roundedBox(w, h, d, r, seg, tile) {
  seg = seg || 4; tile = tile || 1;
  const g = new THREE.BoxGeometry(w, h, d, seg, seg, seg);
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
  const v = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
    const su = ax > 0.5 ? d : (ay > 0.5 ? w : w), sv = ax > 0.5 ? h : (ay > 0.5 ? d : h);
    uv.setXY(i, uv.getX(i) * su / tile, uv.getY(i) * sv / tile);
    v.fromBufferAttribute(p, i);
    c.set(clamp(v.x, -hx, hx), clamp(v.y, -hy, hy), clamp(v.z, -hz, hz));
    v.sub(c);
    if (v.lengthSq() < 1e-10) { v.fromBufferAttribute(n, i); }
    v.normalize();
    n.setXYZ(i, v.x, v.y, v.z);
    p.setXYZ(i, c.x + v.x * r, c.y + v.y * r, c.z + v.z * r);
  }
  return g;
}

// soft dark contact-shadow decal (radial or rectangular falloff) laid on the floor
function softShadowTex() {
  return canvasTex(128, 128, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    r.addColorStop(0, 'rgba(10,2,0,0.75)'); r.addColorStop(0.6, 'rgba(10,2,0,0.35)'); r.addColorStop(1, 'rgba(10,2,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, h);
  });
}
