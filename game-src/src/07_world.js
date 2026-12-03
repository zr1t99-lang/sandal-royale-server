/* ===== 07 world assembly: modern Gulf majlis ===== */
function buildWorld(scene) {
  const ctx = {
    scene, batch: new Batch(),
    cw: new CollisionWorld(ROOM.minX, ROOM.maxX, ROOM.minZ, ROOM.maxZ),
    animated: [], bake: { warm: [], blue: [], ao: [] },
    rug: { x: 0.9, z: 2.3, w: 10.4, d: 6.6 },
    spawn: { x: 1.0, z: 0.9 }
  };
  initMaterials(); ctx.envCube = makeEnvCube(); setupLights(ctx); buildRoom(ctx);

  // seating: long beige run on the back wall, grey/beige L-sectional front-left, front-right L, accent Sadu cushions
  const A = MAT.cushionA, Bc = MAT.cushionB;
  addSofaRun(ctx, 'sofa_back', -1.35, ROOM.minZ, 10.7, 0, { mat: MAT.beige, arms: [false, true],
    pillows: [{ lx: -0.86, mat: Bc }, { lx: -0.7, mat: A }, { lx: -0.2, mat: A }, { lx: -0.05, mat: Bc }, { lx: 0.45, mat: Bc }, { lx: 0.6, mat: A }] });
  addSofaRun(ctx, 'sofa_left', ROOM.minX, 4.3, 4.4, Math.PI / 2, { mat: MAT.gray, arms: [false, false],
    pillows: [{ lx: -0.6, mat: A }, { lx: 0.4, mat: Bc }] });
  addSofaRun(ctx, 'sofa_front_a', -4.6, ROOM.maxZ, 6.4, Math.PI, { mat: MAT.gray, arms: [true, false],
    pillows: [{ lx: 0.35, mat: Bc }, { lx: 0.5, mat: A }, { lx: -0.5, mat: A }] });
  addSofaRun(ctx, 'sofa_front_b', 4.0, ROOM.maxZ, 5.2, Math.PI, { mat: MAT.beige, arms: [false, true], pillows: [{ lx: 0.4, mat: A }, { lx: -0.4, mat: Bc }] });
  addSofaRun(ctx, 'sofa_right', ROOM.maxX, 4.7, 3.2, -Math.PI / 2, { mat: MAT.beige, arms: [true, false], pillows: [{ lx: 0.2, mat: Bc }] });

  // U-shaped sectional arms flanking the coffee table (like the reference foreground)
  addSofaRun(ctx, 'sofa_arm_l', -4.05, 3.8, 3.2, Math.PI / 2, { mat: MAT.gray, arms: [false, true], pillows: [{ lx: -0.55, mat: Bc, tilt: -0.5 }, { lx: 0.1, mat: A, tilt: -0.5 }] });
  addSofaRun(ctx, 'sofa_arm_r', 4.5, 3.8, 3.2, -Math.PI / 2, { mat: MAT.beige, arms: [true, false], pillows: [{ lx: 0.55, mat: Bc, tilt: -0.5 }, { lx: -0.1, mat: A, tilt: -0.5 }] });
  addRoundTable(ctx, 0.3, 2.8, 1.1, 0.44);
  addCoffeeSet(ctx, 0.3, 0.44, 2.8);
  addPingPong(ctx, -2.3, -0.6, 0);
  addPoolTable(ctx, 2.2, -3.3);
  addPendants(ctx, 2.2, -3.3);

  addTVWall(ctx); addDartBay(ctx); addTrophyWall(ctx); addBackWallArt(ctx); addLoungeDecor(ctx);
  addPlant(ctx, 4.45, -5.6, 1.0, true);
  addPlant(ctx, 7.35, 3.0, 1.2, true);

  // baked warm light for the main seating pool + the rug area
  ctx.bake.warm.push({ x: -2.4, z: 3.4, r: 3.6, a: 0.26 }, { x: 0.3, z: 2.8, r: 3.0, a: 0.28 }, { x: -6.0, z: -5.0, r: 2.4, a: 0.22 }, { x: 2.2, z: -3.3, r: 2.6, a: 0.22 });
  ctx.bake.pink = [{ x: -6.8, z: 2.6, r: 3.2, a: 0.30 }, { x: 3.0, z: 5.6, r: 3.4, a: 0.22 }, { x: -2.3, z: -0.6, r: 2.6, a: 0.16 }];
  ctx.batch.flush(scene);
  buildFloor(ctx);
  // PBR reflection strength: glossy/metal surfaces reflect the warm room, matte fabrics and plaster barely do
  scene.traverse(o => { const m = o.material; if (m && m.isMeshStandardMaterial && !m._envSet) { m._envSet = true; if (m.envMapIntensity === 1) m.envMapIntensity = m.roughness >= 0.85 ? 0.22 : 0.5; } });
  ctx.debug = ctx.cw.buildDebug(); scene.add(ctx.debug);
  return ctx;
}
