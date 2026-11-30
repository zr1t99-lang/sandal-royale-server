/* ===== 03 collision: 2D (XZ) circle-vs-AABB / circle-vs-circle + room bounds ===== */
class CollisionWorld {
  constructor(minX, maxX, minZ, maxZ) {
    this.bounds = { minX, maxX, minZ, maxZ };
    this.boxes = [];   // {name, x0, x1, z0, z1, h}
    this.circles = []; // {name, x, z, r, h}
  }
  // centre + size, axis aligned (rotate by swapping w/d)
  addBox(name, cx, cz, w, d, h) {
    this.boxes.push({ name, x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2, h: h || 1 });
  }
  addCircle(name, x, z, r, h) { this.circles.push({ name, x, z, r, h: h || 1 }); }

  // push a circle (pos.x,pos.z,radius) out of everything; mutates pos
  resolve(pos, radius) {
    const b = this.bounds;
    for (let pass = 0; pass < 3; pass++) {
      for (const o of this.boxes) {
        const px = clamp(pos.x, o.x0, o.x1), pz = clamp(pos.z, o.z0, o.z1);
        let dx = pos.x - px, dz = pos.z - pz;
        const d2 = dx * dx + dz * dz;
        if (d2 >= radius * radius) continue;
        if (d2 > 1e-8) {
          const d = Math.sqrt(d2), k = (radius - d) / d;
          pos.x += dx * k; pos.z += dz * k;
        } else { // centre inside box: leave through the nearest face
          const l = pos.x - o.x0, r = o.x1 - pos.x, t = pos.z - o.z0, f = o.z1 - pos.z;
          const m = Math.min(l, r, t, f);
          if (m === l) pos.x = o.x0 - radius; else if (m === r) pos.x = o.x1 + radius;
          else if (m === t) pos.z = o.z0 - radius; else pos.z = o.z1 + radius;
        }
      }
      for (const c of this.circles) {
        const dx = pos.x - c.x, dz = pos.z - c.z, min = radius + c.r;
        const d2 = dx * dx + dz * dz;
        if (d2 >= min * min) continue;
        if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (min - d) / d; pos.x += dx * k; pos.z += dz * k; }
        else pos.x += min;
      }
      pos.x = clamp(pos.x, b.minX + radius, b.maxX - radius);
      pos.z = clamp(pos.z, b.minZ + radius, b.maxZ - radius);
    }
    return pos;
  }

  // is a 3D point inside any solid (used to keep the camera out of furniture)
  pointBlocked(x, y, z, margin) {
    margin = margin || 0;
    for (const o of this.boxes) if (y < o.h + margin && x > o.x0 - margin && x < o.x1 + margin && z > o.z0 - margin && z < o.z1 + margin) return true;
    for (const c of this.circles) { const dx = x - c.x, dz = z - c.z; if (y < c.h + margin && dx * dx + dz * dz < (c.r + margin) * (c.r + margin)) return true; }
    return false;
  }

  // translucent red footprint overlay (toggle with the Debug button)
  buildDebug() {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0.35, depthWrite: false });
    for (const o of this.boxes) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(o.x1 - o.x0, 0.05, o.z1 - o.z0), mat);
      m.position.set((o.x0 + o.x1) / 2, 0.06, (o.z0 + o.z1) / 2); g.add(m);
    }
    for (const c of this.circles) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(c.r, c.r, 0.05, 24), mat);
      m.position.set(c.x, 0.06, c.z); g.add(m);
    }
    g.visible = false;
    return g;
  }
}
