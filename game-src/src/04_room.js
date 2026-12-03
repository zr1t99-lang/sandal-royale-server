/* ===== 04 room shell: materials, walls, slatted ceiling with LED strips, soffit, floor (baked light) and rug ===== */
const ROOM = { minX: -8, maxX: 8, minZ: -6.5, maxZ: 6.5, H: 3.4 };

const MAT = {}; // shared materials, created once in initMaterials()
function initMaterials() {
  const wn = Tex.walnut(1, 1);
  MAT.walnut = new THREE.MeshStandardMaterial({ map: wn, roughness: 0.4, metalness: 0.05 });
  MAT.walnutDark = new THREE.MeshStandardMaterial({ map: wn, color: 0xb98a80, roughness: 0.46, metalness: 0.05 });
  MAT.slat = new THREE.MeshStandardMaterial({ map: wn, color: 0xf0b888, roughness: 0.45, emissive: 0x3a1a08 });
  MAT.slatBack = new THREE.MeshStandardMaterial({ color: 0x1c0f1a, roughness: 0.9 });
  MAT.charcoal = new THREE.MeshStandardMaterial({ color: 0x2a2036, roughness: 0.42, metalness: 0.2 });
  MAT.blackMetal = new THREE.MeshStandardMaterial({ color: 0x151517, roughness: 0.38, metalness: 0.75 });
  MAT.brass = new THREE.MeshStandardMaterial({ color: 0xe6b04a, roughness: 0.26, metalness: 0.85, emissive: 0x5a3a0c, envMapIntensity: 1.8 });
  MAT.bronze = new THREE.MeshStandardMaterial({ color: 0x5a3b24, roughness: 0.45, metalness: 0.65, emissive: 0x150c04 });
  MAT.ceiling = new THREE.MeshLambertMaterial({ color: 0x5a3a60, emissive: 0x24122c });
  MAT.white = new THREE.MeshStandardMaterial({ color: 0xf6f1e8, roughness: 0.3 });
  MAT.warmEmit = new THREE.MeshBasicMaterial({ color: 0xffe0a8 });
  MAT.warmStrip = new THREE.MeshBasicMaterial({ color: 0xffa84a });
  MAT.blueEmit = new THREE.MeshBasicMaterial({ color: 0x6a8cff });
  MAT.pinkEmit = new THREE.MeshBasicMaterial({ color: 0xff5fd0 });
  const bg = Tex.weave('#d9cbc8'), gg = Tex.weave('#7a5290');   // cream sofas + plum sofas (menu-art palette)
  MAT.beige = new THREE.MeshStandardMaterial({ map: bg, roughness: 0.95 });
  MAT.gray = new THREE.MeshStandardMaterial({ map: gg, roughness: 0.95 });
  const sc = Tex.saduCream(), sr = Tex.sofa(1, 1);
  MAT.cushionA = new THREE.MeshStandardMaterial({ map: sc, bumpMap: sc, bumpScale: 0.6, roughness: 0.9 });
  MAT.cushionB = new THREE.MeshStandardMaterial({ map: sr, bumpMap: sr, bumpScale: 0.6, roughness: 0.9, color: 0xffffff });
  MAT.glowWarmTex = glowTex();
  MAT.glowWarm = new THREE.SpriteMaterial({ map: MAT.glowWarmTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 });
  MAT.glowBlue = new THREE.SpriteMaterial({ map: MAT.glowWarmTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8, color: 0x5a7aff });
  MAT.haloDown = new THREE.MeshBasicMaterial({ map: MAT.glowWarmTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.75, color: 0xffb060 });
  MAT.haloPink = new THREE.MeshBasicMaterial({ map: MAT.glowWarmTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8, color: 0xff4fc8 });
  MAT.haloBlue = new THREE.MeshBasicMaterial({ map: MAT.glowWarmTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.95, color: 0x4a6cff });
}

function addMerged(ctx, items, material, name) { const m = new THREE.Mesh(mergeGeos(items), material); m.name = name || 'merged'; ctx.scene.add(m); return m; }
function addGlow(ctx, x, y, z, size, opacity, blue) {
  const s = new THREE.Sprite((blue ? MAT.glowBlue : MAT.glowWarm).clone());
  s.material.opacity = opacity === undefined ? 0.8 : opacity; s.position.set(x, y, z); s.scale.set(size, size, 1); ctx.scene.add(s); return s;
}
// vertical glow quad facing +x / -x / +z / -z (cheap wash of light on a wall): merged into the additive batch
function wallWash(ctx, x, y, z, w, h, ry, blue, op) {
  const g = new THREE.PlaneGeometry(w, h); ctx.batch.add(blue ? MAT.haloBlue : MAT.haloDown, g, MX(x, y, z, 0, ry));
}
// soft contact shadow decal (for objects that are not part of the baked floor AO)
function addFloorShadow(ctx, x, z, w, d, ry, op) {
  ctx.shadowTex = ctx.shadowTex || softShadowTex();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: ctx.shadowTex, transparent: true, depthWrite: false, opacity: op === undefined ? 0.7 : op }));
  m.rotation.set(-Math.PI / 2, 0, ry || 0, 'YXZ'); m.position.set(x, 0.02, z); ctx.scene.add(m); return m;
}

function buildRoom(ctx) {
  const { minX, maxX, minZ, maxZ, H } = ROOM, W = maxX - minX, D = maxZ - minZ, S = ctx.scene, B = ctx.batch;

  // ---- walls: warm taupe (back / left / front), cooler grey-blue behind the TV; baked top glow + bottom shade ----
  const fall = canvasTex(8, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(255,170,80,0.62)'); gr.addColorStop(0.12, 'rgba(255,160,80,0.22)'); gr.addColorStop(0.38, 'rgba(255,120,160,0.04)');
    gr.addColorStop(0.72, 'rgba(60,20,90,0.10)'); gr.addColorStop(1, 'rgba(16,4,30,0.62)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  const fallMat = new THREE.MeshBasicMaterial({ map: fall, transparent: true, depthWrite: false });
  const wall = (w, x, z, ry, hex, rep) => {
    const t = Tex.wallTaupe(hex); t.repeat.set(rep, 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, H), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })); m.position.set(x, H / 2, z); m.rotation.y = ry; S.add(m);
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, H), fallMat); o.position.set(x + Math.sin(ry) * 0.004, H / 2, z + Math.cos(ry) * 0.004); o.rotation.y = ry; S.add(o);
  };
  wall(W, 0, minZ, 0, '#4a2c58', 4); wall(W, 0, maxZ, Math.PI, '#4a2c58', 4);
  wall(D, minX, 0, Math.PI / 2, '#4a2c58', 3.2); wall(D, maxX, 0, -Math.PI / 2, '#2c2a66', 3.2);
  // dark shadow-gap skirting
  B.add(MAT.charcoal, new THREE.BoxGeometry(W, 0.1, 0.03), MX(0, 0.05, minZ + 0.015)); B.add(MAT.charcoal, new THREE.BoxGeometry(W, 0.1, 0.03), MX(0, 0.05, maxZ - 0.015));
  B.add(MAT.charcoal, new THREE.BoxGeometry(0.03, 0.1, D), MX(minX + 0.015, 0.05, 0)); B.add(MAT.charcoal, new THREE.BoxGeometry(0.03, 0.1, D), MX(maxX - 0.015, 0.05, 0));

  // ---- ceiling: cream plane, dark slatted panel (slats run along x), cream border with spots, soffit over the TV wall ----
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), MAT.ceiling); ceil.rotation.x = Math.PI / 2; ceil.position.y = H; S.add(ceil);
  const PX0 = -6.4, PX1 = 5.0, PZ0 = -4.8, PZ1 = 4.8, py = H - 0.1;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(PX1 - PX0, PZ1 - PZ0), MAT.slatBack); back.rotation.x = Math.PI / 2; back.position.set((PX0 + PX1) / 2, py, 0); S.add(back);
  const sg = new THREE.BoxGeometry(PX1 - PX0, 0.06, 0.075);
  for (let z = PZ0 + 0.06; z < PZ1 - 0.03; z += 0.118) B.add(MAT.slat, sg, MX((PX0 + PX1) / 2, py - 0.03, z));
  // panel edge frame (cream) + warm cove line around the panel
  const fr = [[PX1 - PX0, 0.06, 0.09, (PX0 + PX1) / 2, py - 0.03, PZ0], [PX1 - PX0, 0.06, 0.09, (PX0 + PX1) / 2, py - 0.03, PZ1], [0.09, 0.06, PZ1 - PZ0, PX0, py - 0.03, 0], [0.09, 0.06, PZ1 - PZ0, PX1, py - 0.03, 0]];
  fr.forEach(f => B.add(MAT.ceiling, new THREE.BoxGeometry(f[0], f[1], f[2]), MX(f[3], f[4], f[5])));
  B.add(MAT.warmStrip, new THREE.BoxGeometry(PX1 - PX0 + 0.1, 0.02, 0.03), MX((PX0 + PX1) / 2, py + 0.005, PZ0 - 0.06));
  B.add(MAT.warmStrip, new THREE.BoxGeometry(PX1 - PX0 + 0.1, 0.02, 0.03), MX((PX0 + PX1) / 2, py + 0.005, PZ1 + 0.06));
  B.add(MAT.warmStrip, new THREE.BoxGeometry(0.03, 0.02, PZ1 - PZ0 + 0.1), MX(PX0 - 0.06, py + 0.005, 0));
  // 4 long LED lines under the slats (like the reference) + halo on the slats
  [-3.6, -1.2, 1.2, 3.6].forEach((z, i) => {
    const len = 7.2 - i * 0.3, cx = -1.2 + (i - 1.5) * 0.25;
    B.add(MAT.warmEmit, new THREE.BoxGeometry(len, 0.025, 0.05), MX(cx, py - 0.075, z));
    B.add(MAT.haloDown, new THREE.PlaneGeometry(len + 0.9, 1.1), MX(cx, py - 0.09, z, Math.PI / 2, 0, 0));
  });
  // soffit beam above the TV wall (cream box with a cool LED line)
  B.add(MAT.ceiling, new THREE.BoxGeometry(maxX - PX1, 0.42, D), MX((PX1 + maxX) / 2, H - 0.21, 0));
  B.add(MAT.blueEmit, new THREE.BoxGeometry(0.03, 0.025, D - 0.4), MX(PX1 + 0.02, H - 0.42, 0));
  B.add(MAT.haloBlue, new THREE.PlaneGeometry(1.2, D - 0.6), MX(PX1 + 0.5, H - 0.44, 0, Math.PI / 2, 0, 0));
  // recessed spot cans in the cream border (+ soft halos on the ceiling)
  const cg = new THREE.CylinderGeometry(0.075, 0.075, 0.03, 16), rg = new THREE.TorusGeometry(0.078, 0.012, 6, 16);
  const cans = [];
  [-7.2, -5.6, -3.6, -1.6, 0.4, 2.4, 4.2].forEach(x => { cans.push([x, -5.75], [x, 5.75]); });
  [-3.4, -1.1, 1.2, 3.5].forEach(z => cans.push([-7.2, z]));
  [[5.6, -5.6], [5.6, 5.6]].forEach(c => cans.push(c));
  cans.forEach(c => {
    B.add(MAT.warmEmit, cg, MX(c[0], H - 0.015, c[1])); B.add(MAT.blackMetal, rg, MX(c[0], H - 0.03, c[1], Math.PI / 2, 0, 0));
    B.add(MAT.haloDown, new THREE.PlaneGeometry(1.1, 1.1), MX(c[0], H - 0.02, c[1], Math.PI / 2, 0, 0));
  });
  ctx.cans = cans;

  // AC louvre grilles high on the back wall (dark slats, as in the reference)
  [-5.2, -0.9].forEach(x => {
    B.add(MAT.blackMetal, new THREE.BoxGeometry(1.5, 0.3, 0.05), MX(x, 3.05, minZ + 0.025));
    for (let i = 0; i < 5; i++) B.add(MAT.charcoal, new THREE.BoxGeometry(1.4, 0.012, 0.06), MX(x, 2.95 + i * 0.05, minZ + 0.04, -0.3));
  });
}

// floor (baked light/AO texture) + large neutral rug. Called last so every AO footprint is known.
function buildFloor(ctx) {
  const { minX, maxX, minZ, maxZ } = ROOM, W = maxX - minX, D = maxZ - minZ, S = ctx.scene;
  const ft = Tex.floorBaked(ctx.bake);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.26, metalness: 0.12, envMapIntensity: 1.25 }));
  floor.rotation.x = -Math.PI / 2; S.add(floor);
  const rt = Tex.rugModern(), R = ctx.rug;
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(R.w, R.d), new THREE.MeshStandardMaterial({ map: rt, bumpMap: rt, bumpScale: 0.1, roughness: 1 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(R.x, 0.012, R.z); S.add(rug);
  const fringe = new THREE.Mesh(new THREE.PlaneGeometry(R.w + 0.12, R.d + 0.12), new THREE.MeshBasicMaterial({ color: 0xe9c66a }));
  fringe.rotation.x = -Math.PI / 2; fringe.position.set(R.x, 0.008, R.z); S.add(fringe);
}

// small warm-room environment cube (PMREM-filtered by the app for PBR reflections: gloss floor, brass, walnut)
function makeEnvCube() {
  const face = (top, bot, extra) => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); if (extra) extra(g); return c; };
  const lamps = g => { g.fillStyle = 'rgba(255,230,180,0.9)'; [[10, 8], [34, 12], [50, 6]].forEach(p => g.fillRect(p[0], p[1], 14, 5)); };
  const faces = [face('#5a6ae0', '#3a2f9a'), face('#8a4a90', '#4a2460'), face('#ffb070', '#c0703a', lamps), face('#5a3a66', '#2e1838'), face('#7a4688', '#3e2050', lamps), face('#8a5290', '#46245a', lamps)];
  const t = new THREE.CubeTexture(faces); t.needsUpdate = true; return t;
}
