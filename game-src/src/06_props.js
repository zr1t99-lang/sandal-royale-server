/* ===== 06 props: Arabic coffee set on the round table, controller, lighting rig ===== */

function addDallah(parent, x, z, sc, ry) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(sc); g.rotation.y = ry || 0;
  const prof = [[0.001, 0], [0.11, 0], [0.14, 0.03], [0.15, 0.1], [0.13, 0.18], [0.1, 0.24], [0.085, 0.27], [0.1, 0.285], [0.07, 0.31], [0.055, 0.38], [0.075, 0.41], [0.06, 0.435], [0.001, 0.44]].map(p => new THREE.Vector2(p[0], p[1]));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 28), MAT.brass));
  [0.13, 0.2].forEach((y, i) => { const t = new THREE.Mesh(new THREE.TorusGeometry(0.146 - y * 0.2, 0.008, 6, 28), MAT.bronze); t.rotation.x = Math.PI / 2; t.position.y = y; g.add(t); });
  const sp = new THREE.CatmullRomCurve3([new THREE.Vector3(0.1, 0.1, 0), new THREE.Vector3(0.2, 0.2, 0), new THREE.Vector3(0.27, 0.38, 0), new THREE.Vector3(0.33, 0.5, 0)]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(sp, 12, 0.03, 8), MAT.brass));
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), MAT.brass); tip.position.set(0.335, 0.505, 0); tip.scale.set(1.4, 0.8, 1); g.add(tip);
  const hd = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.07, 0.4, 0), new THREE.Vector3(-0.22, 0.38, 0), new THREE.Vector3(-0.25, 0.22, 0), new THREE.Vector3(-0.14, 0.1, 0)]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(hd, 14, 0.016, 8), MAT.bronze));
  const lid = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8, 0, TAU, 0, Math.PI / 2), MAT.brass); lid.position.y = 0.435; g.add(lid);
  const fin = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), MAT.brass); fin.position.y = 0.49; g.add(fin);
  parent.add(g);
}

// y = table-top height
function addCoffeeSet(ctx, x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z); ctx.scene.add(g);
  addDallah(g, -0.42, -0.18, 1.5, 0.35);
  // tissue box (walnut box with a tissue peeking out)
  const tb = new THREE.Mesh(roundedBox(0.3, 0.1, 0.17, 0.012, 2, 1), MAT.walnutDark); tb.position.set(-0.78, 0.05, 0.1); tb.rotation.y = 0.45; g.add(tb);
  const ts = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 10, 1, true), new THREE.MeshStandardMaterial({ color: 0xfbfbfa, roughness: 0.9, side: THREE.DoubleSide })); ts.position.set(-0.78, 0.17, 0.1); ts.scale.set(1.3, 1, 0.5); ts.rotation.y = 0.45; g.add(ts);
  // dates bowl
  const white = new THREE.MeshStandardMaterial({ color: 0xfaf6ee, roughness: 0.25, side: THREE.DoubleSide });
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 12, 0, TAU, Math.PI / 2, Math.PI / 2), MAT.brass); bowl.scale.set(1, 0.55, 1); bowl.position.set(0.62, 0.095, -0.02); g.add(bowl);
  const R = rng(4), dts = [], dg = new THREE.SphereGeometry(0.03, 8, 6);
  for (let i = 0; i < 30; i++) { const a = R() * TAU, r = Math.sqrt(R()) * 0.13; dts.push({ geo: dg, matrix: new THREE.Matrix4().compose(new THREE.Vector3(0.62 + Math.cos(a) * r, 0.075 + (0.13 - r) * 0.55, -0.02 + Math.sin(a) * r), new THREE.Quaternion().setFromEuler(new THREE.Euler(R(), R() * 3, 0)), new THREE.Vector3(1.4, 0.9, 0.9)) }); }
  g.add(new THREE.Mesh(mergeGeos(dts), new THREE.MeshStandardMaterial({ color: 0x3a1c10, roughness: 0.4 })));
  // three finjan cups on saucers
  const cupGeo = new THREE.LatheGeometry([[0.001, 0], [0.025, 0], [0.034, 0.012], [0.04, 0.055], [0.037, 0.06], [0.001, 0.058]].map(p => new THREE.Vector2(p[0], p[1])), 14);
  const sau = new THREE.CylinderGeometry(0.06, 0.045, 0.012, 20), band = new THREE.MeshStandardMaterial({ color: 0xc43a3a, roughness: 0.5 });
  [[0.12, 0.38], [0.27, 0.34], [0.4, 0.3]].forEach(p => {
    const s = new THREE.Mesh(sau, white); s.position.set(p[0], 0.006, p[1]); g.add(s);
    const c = new THREE.Mesh(cupGeo, white); c.position.set(p[0], 0.012, p[1]); c.scale.setScalar(1.2); g.add(c);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.0485, 0.045, 0.012, 14, 1, true), band); b.position.set(p[0], 0.05, p[1]); g.add(b);
  });
  // dark-blue wireless controller lying on the table
  const pad = new THREE.Group(); pad.position.set(0.55, 0.022, 0.42); pad.rotation.y = -0.7;
  const pm = new THREE.MeshStandardMaterial({ color: 0x1a2236, roughness: 0.4 });
  pad.add(new THREE.Mesh(roundedBox(0.17, 0.04, 0.09, 0.02, 2, 1), pm));
  [-1, 1].forEach(s => { const gr = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.028, 0.1, 10), pm); gr.rotation.set(Math.PI / 2, 0, 0.3 * s); gr.position.set(0.085 * s, -0.004, 0.06); pad.add(gr); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.02, 10), MAT.blackMetal); st.position.set(0.04 * s, 0.028, 0.012); pad.add(st); });
  const lb = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.006, 0.012), MAT.blueEmit); lb.position.set(0, 0.022, -0.036); pad.add(lb); g.add(pad);
}

function setupLights(ctx) {
  const S = ctx.scene;
  S.add(new THREE.HemisphereLight(0xeccaff, 0x4a2a5a, 0.52));   // purple lounge ambience (matches the menu artwork)
  const pl = (c, i, d, x, y, z) => { const l = new THREE.PointLight(c, i, d, 1.5); l.position.set(x, y, z); S.add(l); return l; };
  pl(0xffb060, 1.15, 14, -1.0, 3.0, 2.0);     // warm: main seating area
  pl(0xffa850, 1.1, 9, 2.2, 2.0, -3.3);       // warm: under the pool-table pendants
  pl(0xffa860, 0.9, 9, -5.8, 2.6, -5.0);      // warm: trophy niche
  pl(0x5578ff, 1.7, 10, 6.4, 1.4, -0.8);       // blue: TV / gaming wall
  pl(0xff4fc8, 0.9, 11, -6.6, 1.2, 2.6);       // magenta: neon wash on the left seating
  pl(0xb060ff, 0.7, 12, 3.0, 1.0, 5.2);        // violet: front of the room
}
