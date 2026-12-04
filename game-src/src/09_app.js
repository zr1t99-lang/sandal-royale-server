/* ===== 09 app: React shell (HUD, joystick, touch camera) + Three.js engine loop ===== */
const h = React.createElement;
const JOY_R = 54;
const DEBUG_UI = /[?&]debug\b/.test(location.search);   // developer HUD (fps, collision bounds) only with ?debug

function App() {
  const canvasRef = React.useRef(null), stageRef = React.useRef(null);
  const baseRef = React.useRef(null), knobRef = React.useRef(null);
  const G = React.useRef({});                          // engine objects
  const inp = React.useRef({ jx: 0, jy: 0, keys: {}, joy: null, cam: null });
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');
  const [debug, setDebug] = React.useState(false);
  const [stats, setStats] = React.useState({ fps: 0, x: 0, z: 0 });
  const [hintOn, setHintOn] = React.useState(true);

  // ---------- engine ----------
  React.useEffect(() => {
    let raf = 0, disposed = false, ro = null;
    const stage = stageRef.current, canvas = canvasRef.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });   // alpha: the menu hero pass is composited over the blurred room backdrop
      Cosmetics.r = renderer;
    } catch (e) { setError('المتصفح لا يدعم WebGL.'); setLoading(false); return; }
    const qcap = () => Profile.QUALITY[Profile.d.settings.quality] || 2;
    let pr = Math.min(window.devicePixelRatio || 1, qcap());
    const fxq = () => { const q = Profile.d.settings.quality; FX.q = q === 'low' ? 0.45 : q === 'medium' ? 0.75 : q === 'ultra' ? 1.25 : 1; };
    window.__srQuality = () => { pr = Math.min(window.devicePixelRatio || 1, qcap()); fxq(); resize(); };
    fxq();
    document.body.classList.add('mode-menu');
    renderer.setPixelRatio(pr);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(62, 9 / 16, 0.05, 60);
    G.current = { renderer, scene, camera };

    // viewport-fit=cover so env(safe-area-inset-*) reports notch / rounded-corner insets
    try {
      let vp = document.querySelector('meta[name=viewport]');
      if (!vp) { vp = document.createElement('meta'); vp.name = 'viewport'; document.head.appendChild(vp); }
      vp.content = 'width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover';
    } catch (e) { }
    const portraitMQ = window.matchMedia('(orientation: portrait) and (pointer: coarse)'), landMQ = window.matchMedia('(orientation: landscape) and (pointer: coarse)');
    const resize = () => {
      const w = Math.max(1, stage.clientWidth), hgt = Math.max(1, stage.clientHeight);
      renderer.setPixelRatio(pr); renderer.setSize(w, hgt, false);
      camera.aspect = w / hgt;
      camera.fov = camera.aspect > 1 ? 58 : 62;      // landscape: slightly tighter vertical FOV keeps the character a good size
      camera.updateProjectionMatrix();
    };
    ro = new ResizeObserver(resize); ro.observe(stage); resize();

    // build after the loader has painted
    const buildTimer = setTimeout(() => {
      try {
        const room = new THREE.Group(); scene.add(room); scene.background = new THREE.Color(0x160a1c); const world = buildWorld(room); Maps.init(scene, room, world);
        try { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromCubemap(world.envCube).texture; pm.dispose(); } catch (e) { console.warn('PMREM unavailable', e); }
        const player = new PlayerController(scene, world.spawn.x, world.spawn.z);
        const rig = new ThirdPersonCamera(camera, world.cw); player.combat.camYaw = () => rig.yaw;
        G.current = { renderer, scene, camera, world, player, rig };
        const mcx = new MenuController(player.combat, renderer, scene, world); window.__menu = mcx; try { Social.init(mcx, player.combat); } catch (e) { console.warn('social', e); }
        // test hook: advance the simulation without rendering (automated QA runs whole matches in seconds)
        window.__simStep = (secs, step, mx, mz) => { const d = step || 1 / 30; for (let t = 0; t < secs; t += d) { player.update(d, mx || 0, mz || 0, world.cw); } return player.combat.phase; };
        start();
        // keep the loading card up until the GLB character has downloaded (falls back to the procedural boy after 30 s)
        const t0 = performance.now();
        const waitChar = () => {
          if (disposed) return;
          const ch = player.character;
          if (ch.ready) setLoading(false);
          else if (performance.now() - t0 > 30000) { ch._fail(new Error('GLB load timeout')); setLoading(false); }
          else setTimeout(waitChar, 100);
        };
        waitChar();
      } catch (e) { console.error(e); setError('تعذّر بناء المشهد: ' + e.message); setLoading(false); }
    }, 60);

    let last = performance.now(), acc = 0, frames = 0, lowCount = 0;
    function start() {
      const loop = (now) => {
        if (disposed) return;
        raf = requestAnimationFrame(loop);
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        const { world, player, rig } = G.current, I = inp.current;
        const mc = player && player.combat.menu;
        if (mc && mc.active) {                 // portrait menu screens: no gameplay simulation
          I.jx = I.jy = 0; I.joy = null; I.cam = null;
          mc.frame(dt);   // cheap once the portraits are captured
          return;
        }
        const cel = player && player.combat.cel;
        if (cel && cel.active && !portraitMQ.matches) {          // celebration scene replaces the gameplay scene
          cel.resize(camera.aspect); cel.update(dt, stage.clientWidth, stage.clientHeight); renderer.render(cel.scene, cel.camera); return;
        }
        if (portraitMQ.matches) {            // "Rotate your phone" screen is up: pause simulation + rendering
          I.jx = I.jy = 0; I.joy = null; I.cam = null; return;
        }
        // keyboard + joystick
        const k = I.keys;
        let mx = I.jx + ((k.d || k.arrowright) ? 1 : 0) - ((k.a || k.arrowleft) ? 1 : 0);
        let my = I.jy + ((k.s || k.arrowdown) ? 1 : 0) - ((k.w || k.arrowup) ? 1 : 0);
        const m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m; }
        const b = rig.basis();
        player.update(dt, b.fx * -my + b.rx * mx, b.fz * -my + b.rz * mx, world.cw);
        if (player.combat.phase === 'lobby') player.combat.lobbyCamera(camera); else { if (camera.fov !== 62) { camera.fov = 62; camera.updateProjectionMatrix(); } rig.update(dt, player.combat.camTarget(), player.combat.lockPoint()); }
        if (!player.combat.paused) { world.animated.forEach(f => f(dt)); FX.update(dt, camera, stage.clientHeight); }
        renderer.render(scene, camera);
        // fps + adaptive resolution (keeps iPhone smooth)
        acc += dt; frames++;
        if (acc >= 0.5) {
          const fps = Math.round(frames / acc);
          if (DEBUG_UI) setStats({ fps, x: +player.pos.x.toFixed(1), z: +player.pos.z.toFixed(1) }); window.__fps = fps;
          if (fps < 40 && pr > 1) { if (++lowCount >= 3) { pr = Math.max(1, pr - 0.25); resize(); lowCount = 0; } } else lowCount = 0;
          acc = 0; frames = 0;
        }
      };
      raf = requestAnimationFrame(loop);
    }

    const kd = e => { inp.current.keys[e.key.toLowerCase()] = true; };
    const ku = e => { inp.current.keys[e.key.toLowerCase()] = false; };
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    window.addEventListener('orientationchange', resize); window.addEventListener('resize', resize);
    return () => {
      disposed = true; cancelAnimationFrame(raf); clearTimeout(buildTimer);
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku);
      window.removeEventListener('orientationchange', resize); window.removeEventListener('resize', resize);
      ro && ro.disconnect(); renderer.dispose();
    };
  }, []);

  React.useEffect(() => { if (G.current.world) { G.current.world.debug.visible = debug; G.current.player.setDebug(debug); } }, [debug, loading]);

  // ---------- touch: left side = joystick, everywhere else = camera ----------
  const rel = (e) => { const r = stageRef.current.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height }; };
  const setJoyVisual = (active, cx, cy, dx, dy) => {
    const base = baseRef.current, knob = knobRef.current; if (!base) return;
    if (active) { base.style.left = (cx - 60) + 'px'; base.style.top = (cy - 60) + 'px'; base.style.bottom = 'auto'; base.classList.add('on'); }
    else { base.style.left = ''; base.style.top = ''; base.style.bottom = ''; base.classList.remove('on'); }
    knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
  };
  // best-effort only (Android Chrome / installed apps); iOS ignores it, so the Rotate screen is the real fallback
  const lockTried = React.useRef(false);
  const tryLandscape = () => {
    if (lockTried.current || !window.matchMedia('(pointer: coarse)').matches) return;
    lockTried.current = true;
    try {
      const so = screen.orientation;
      if (!so || !so.lock) return;
      so.lock('landscape').catch(() => {
        const el = document.documentElement;
        if (el.requestFullscreen) el.requestFullscreen().then(() => so.lock('landscape')).catch(() => { });
      });
    } catch (e) { }
  };
  React.useEffect(() => { window.__srLandscape = tryLandscape; }, []);
  // portrait for the menu, landscape for gameplay (best effort: Android Chrome in fullscreen / installed apps; iOS ignores it and shows the rotate prompt)
  React.useEffect(() => {
    window.__srOrient = (kind) => {
      try {
        if (!window.matchMedia('(pointer: coarse)').matches) return;
        const so = screen.orientation; if (!so || !so.lock) return;
        so.lock(kind).catch(() => { if (kind === 'landscape') { const el = document.documentElement; if (el.requestFullscreen && !document.fullscreenElement) el.requestFullscreen().then(() => so.lock('landscape')).catch(() => { }); } });
      } catch (e) { }
    };
  }, []);
  const onDown = (e) => {
    const p = rel(e), I = inp.current;
    if (hintOn) setHintOn(false);
    tryLandscape();
    if (e.target.closest && e.target.closest('.btn')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (p.x < p.w * 0.5 && p.y > p.h * 0.3 && !I.joy) { I.joy = { id: e.pointerId, ox: p.x, oy: p.y }; setJoyVisual(true, p.x, p.y, 0, 0); }
    else if (!I.cam) { I.cam = { id: e.pointerId, lx: p.x, ly: p.y }; }
  };
  const onMove = (e) => {
    const I = inp.current, p = rel(e);
    if (I.joy && I.joy.id === e.pointerId) {
      let dx = p.x - I.joy.ox, dy = p.y - I.joy.oy; const d = Math.hypot(dx, dy);
      if (d > JOY_R) { dx *= JOY_R / d; dy *= JOY_R / d; }
      const nx = dx / JOY_R, ny = dy / JOY_R, mag = Math.hypot(nx, ny);
      const dz = 0.12, s = mag < dz ? 0 : (mag - dz) / (1 - dz) / (mag || 1);
      I.jx = nx * s; I.jy = ny * s;
      setJoyVisual(true, I.joy.ox, I.joy.oy, dx, dy);
    } else if (I.cam && I.cam.id === e.pointerId) {
      G.current.rig && G.current.rig.rotate(p.x - I.cam.lx, p.y - I.cam.ly);
      I.cam.lx = p.x; I.cam.ly = p.y;
    }
  };
  const onUp = (e) => {
    const I = inp.current;
    if (I.joy && I.joy.id === e.pointerId) { I.joy = null; I.jx = 0; I.jy = 0; setJoyVisual(false, 0, 0, 0, 0); }
    if (I.cam && I.cam.id === e.pointerId) I.cam = null;
  };
  const reset = () => {
    const g = G.current; if (!g.player) return;
    g.player.pos.set(g.world.spawn.x, 0, g.world.spawn.z); g.player.facing = Math.PI; g.rig.yaw = 0; g.rig.pitch = 0.34; g.rig.first = true;
  };

  return h('div', { id: 'stage', ref: stageRef, onPointerDown: onDown, onPointerMove: onMove, onPointerUp: onUp, onPointerCancel: onUp, onContextMenu: e => e.preventDefault() },
    h('canvas', { id: 'gl', ref: canvasRef }),
    h('div', { className: 'vig' }),
    // HUD
    DEBUG_UI && h('div', { className: 'hud top' },
      h('div', { className: 'card' },
        h('div', { className: 'brand' }, 'SANDAL ROYALE'),
        h('div', { className: 'sub' }, 'تحديث البيئة · الديوانية الحديثة'),
        h('div', { className: 'mono' }, stats.fps + ' fps · x ' + stats.x + ' z ' + stats.z)),
      h('div', { className: 'btns' },
        h('button', { className: 'btn' + (debug ? ' act' : ''), onClick: () => setDebug(!debug) }, 'حدود التصادم'),
        h('button', { className: 'btn', onClick: reset }, 'إعادة'))),
    h('div', { className: 'hint' + (hintOn && !loading ? ' show' : '') },
      h('b', null, 'اليسار:'), ' عصا الحركة   ', h('b', null, 'اليمين:'), ' اسحب لتدوير الكاميرا'),
    // joystick
    h('div', { className: 'joy', ref: baseRef }, h('div', { className: 'knob', ref: knobRef })),
    h('div', { className: 'rotate' },
      h('div', { className: 'ph' }),
      h('div', { className: 't' }, 'أدر هاتفك'),
      h('div', { className: 's' }, 'Rotate Your Phone'),
      h('div', { className: 's', style: null }, 'اللعبة تُلعب بالوضع الأفقي')),
    // loading / error
    (loading || error) && h('div', { className: 'loader' },
      h('div', { className: 'brand big' }, 'SANDAL ROYALE'),
      h('div', { className: 'sub' }, error || 'جارٍ تجهيز الديوانية…'),
      !error && h('div', { className: 'bar' }, h('i'))));
}

ReactDOM.createRoot(document.getElementById('root')).render(h(App));
