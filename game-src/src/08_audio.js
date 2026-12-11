/* ===== 08a SR_AUDIO: 100% procedural sound (Web Audio API) — no external audio files, no licences needed =====
   Music: original Gulf-party style loops (khaleeji hand-claps, doumbek dum/tak, riq, plucked "oud" via Karplus–Strong,
   maqam Hijaz on D). Two tracks: 'menu' (relaxed 96 bpm) and 'game' (driving 124 bpm), plus 'tense' (hot-sandal layer).
   SFX: throw whoosh, sandal slap, thud, footsteps, countdown, UI click, fuse tick + sizzle, cartoon explosion, coin bling,
   falling whistle, victory (claps + ululation trill), defeat (sad trombone), elimination slide.
   Volumes come from Profile.d.settings.music / .sfx (0..100). Audio starts on the first user gesture (browser rule). */
const SR_AUDIO = {
  ctx: null, on: false, listener: { x: 0, z: 0 }, _song: null, _want: null, _ks: {}, _last: {},
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => { }); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { this.ctx = new AC(); } catch (e) { return; }
    const c = this.ctx;
    this.master = c.createGain(); this.master.connect(c.destination);
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
    comp.connect(this.master);
    this.musicBus = c.createGain(); this.musicBus.connect(comp);
    this.sfxBus = c.createGain(); this.sfxBus.connect(comp);
    // tiny room reverb for the music (diwaniya feel)
    const rv = c.createConvolver(), len = Math.floor(c.sampleRate * 1.1), ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    rv.buffer = ir; this.rvSend = c.createGain(); this.rvSend.gain.value = 0.16; this.rvSend.connect(rv); rv.connect(this.musicBus);
    this._noise = c.createBuffer(1, c.sampleRate, c.sampleRate); { const d = this._noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    this.on = true; this.applyVolumes();
    if (this._want) { const w = this._want; this._want = null; this.music(w); }
  },
  applyVolumes() {
    if (!this.ctx) return; const S = (typeof Profile !== 'undefined' && Profile.d && Profile.d.settings) || { music: 70, sfx: 80 };
    const m = Math.pow((S.music ?? 70) / 100, 1.6) * 0.55, s = Math.pow((S.sfx ?? 80) / 100, 1.4) * 0.9, t = this.ctx.currentTime;
    this.musicBus.gain.setTargetAtTime(m, t, 0.05); this.sfxBus.gain.setTargetAtTime(s, t, 0.05);
  },
  // ---------------- building blocks ----------------
  _env(g, t, a, peak, d, end) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(Math.max(end || 0.0001, 0.0001), t + a + d); },
  _osc(type, f, t, dur, peak, out, f2, a) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    this._env(g, t, a || 0.004, peak, dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05); return { o, g };
  },
  _nz(t, dur, peak, out, type, f, q, f2, a) {
    const c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this._noise; s.loop = true; fl.type = type || 'bandpass'; fl.frequency.setValueAtTime(f || 1000, t); fl.Q.value = q || 1;
    if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
    this._env(g, t, a || 0.002, peak, dur); s.connect(fl); fl.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05); return { s, g, fl };
  },
  // Karplus–Strong plucked string (oud / qanun colour), cached per frequency
  _pluckBuf(f) {
    const k = Math.round(f * 10); if (this._ks[k]) return this._ks[k];
    const c = this.ctx, sr = c.sampleRate, n = Math.floor(sr * 1.3), b = c.createBuffer(1, n, sr), d = b.getChannelData(0), P = Math.max(2, Math.round(sr / f)), ring = new Float32Array(P);
    for (let i = 0; i < P; i++) ring[i] = (Math.random() * 2 - 1) * (0.6 + 0.4 * Math.sin(i / P * Math.PI));
    let idx = 0, prev = 0;
    for (let i = 0; i < n; i++) { const cur = ring[idx], nx = ring[(idx + 1) % P], v = 0.4965 * (cur + nx) + 0.0025 * prev; prev = cur; ring[idx] = v; d[i] = cur; idx = (idx + 1) % P; }
    return (this._ks[k] = b);
  },
  _pluck(f, t, vol, out, dur) {
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), fl = c.createBiquadFilter();
    s.buffer = this._pluckBuf(f); fl.type = 'lowpass'; fl.frequency.value = 3200; g.gain.setValueAtTime(vol, t); g.gain.setTargetAtTime(0.0001, t + (dur || 0.5), 0.12);
    s.connect(fl); fl.connect(g); g.connect(out); g.connect(this.rvSend); s.start(t); s.stop(t + (dur || 0.5) + 0.8);
  },
  // ---------------- drums ----------------
  _dum(t, v, out) { this._osc('sine', 120, t, 0.32, 0.9 * v, out, 48); this._nz(t, 0.03, 0.25 * v, out, 'lowpass', 900); },
  _tak(t, v, out) { this._osc('triangle', 820, t, 0.06, 0.32 * v, out, 520); this._nz(t, 0.05, 0.45 * v, out, 'bandpass', 3200, 1.4); },
  _clap(t, v, out) { for (let i = 0; i < 3; i++) this._nz(t + i * 0.011, i === 2 ? 0.16 : 0.02, 0.5 * v, out, 'bandpass', 1350, 0.9); this._nz(t, 0.18, 0.12 * v, this.rvSend, 'bandpass', 1500, 0.8); },
  _riq(t, v, out) { this._nz(t, 0.045, 0.16 * v, out, 'highpass', 7000, 0.7); },
  // ---------------- music ----------------
  SONGS: {
    // 16 steps per bar; x = hit. Patterns repeat per bar unless longer.
    menu: { bpm: 96, bars: 4,
      dum: 'x......x..x.....', tak: '...x..x.....x.x.', clap: '....x.......x...', riq: 'x.x.x.x.x.x.x.x.',
      bass: [[0, 'D2'], [7, 'A2'], [10, 'D2']],
      mel: [['D5', 0, 2], ['C5', 3, 1], ['Bb4', 4, 2], ['A4', 6, 4], ['Bb4', 10, 2], ['A4', 12, 2], ['G4', 14, 2],
        ['F#4', 16, 3], ['G4', 19, 1], ['A4', 20, 4], ['Bb4', 24, 2], ['A4', 26, 2], ['G4', 28, 4],
        ['A4', 32, 2], ['Bb4', 34, 1], ['C5', 35, 1], ['D5', 36, 4], ['Eb5', 40, 2], ['D5', 42, 2], ['C5', 44, 2], ['Bb4', 46, 2],
        ['A4', 48, 2], ['G4', 50, 2], ['F#4', 52, 2], ['Eb4', 54, 2], ['D4', 56, 6]] },
    game: { bpm: 124, bars: 4,
      dum: 'x..x....x.x..x..', tak: '..x...x...x...x.', clap: '....x..x....x..x', riq: 'xxxxxxxxxxxxxxxx',
      bass: [[0, 'D2'], [3, 'D2'], [8, 'A2'], [10, 'C3'], [13, 'D2']],
      mel: [['D5', 0, 1], ['D5', 2, 1], ['Eb5', 3, 1], ['D5', 4, 2], ['C5', 6, 1], ['Bb4', 7, 1], ['A4', 8, 2], ['Bb4', 10, 1], ['A4', 11, 1], ['G4', 12, 2], ['F#4', 14, 2],
        ['G4', 16, 1], ['A4', 17, 1], ['Bb4', 18, 2], ['A4', 20, 1], ['G4', 21, 1], ['F#4', 22, 2], ['Eb4', 24, 2], ['F#4', 26, 1], ['G4', 27, 1], ['A4', 28, 4],
        ['D5', 32, 1], ['D5', 34, 1], ['Eb5', 35, 1], ['F#5', 36, 2], ['Eb5', 38, 1], ['D5', 39, 1], ['C5', 40, 2], ['D5', 42, 1], ['C5', 43, 1], ['Bb4', 44, 2], ['A4', 46, 2],
        ['G4', 48, 1], ['A4', 49, 1], ['Bb4', 50, 1], ['A4', 51, 1], ['G4', 52, 2], ['F#4', 54, 2], ['Eb4', 56, 2], ['D4', 58, 6]] },
    tense: { bpm: 138, bars: 2,
      dum: 'x..x..x.x..x..x.', tak: '....x.......x...', clap: '....x.......x.xx', riq: 'xxxxxxxxxxxxxxxx',
      bass: [[0, 'D2'], [3, 'D2'], [6, 'Eb2'], [8, 'D2'], [11, 'D2'], [14, 'Eb2']],
      mel: [['A4', 0, 1], ['Bb4', 1, 1], ['A4', 2, 2], ['F#4', 4, 2], ['G4', 6, 1], ['A4', 7, 1], ['D5', 8, 2], ['C5', 10, 1], ['Bb4', 11, 1], ['A4', 12, 4],
        ['A4', 16, 1], ['Bb4', 17, 1], ['A4', 18, 2], ['F#4', 20, 2], ['Eb4', 22, 2], ['D4', 24, 2], ['Eb4', 26, 1], ['F#4', 27, 1], ['G4', 28, 4]] }
  },
  NOTE(n) { const m = /^([A-G])([#b]?)(\d)$/.exec(n), base = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); return 440 * Math.pow(2, (base + (+m[3] - 4) * 12) / 12); },
  music(name) {
    if (!this.ctx || !this.on) { this._want = name; return; }
    if (this._song && this._song.name === name) return;
    const prev = this._song; if (prev) { prev.stop = true; prev.g.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.25); setTimeout(() => { try { prev.g.disconnect(); } catch (e) { } }, 1500); }
    this._song = null; if (!name) return;
    const S = this.SONGS[name], g = this.ctx.createGain(); g.gain.value = 0.0001; g.gain.setTargetAtTime(1, this.ctx.currentTime, 0.4); g.connect(this.musicBus);
    const song = this._song = { name, S, g, step: 0, next: this.ctx.currentTime + 0.08, stop: false };
    const tick = () => {
      if (song.stop) return;
      const c = this.ctx, spb = 60 / S.bpm / 4, total = S.bars * 16;
      while (song.next < c.currentTime + 0.14) {
        const st = song.step % total, sb = st % 16, t = song.next, swing = (sb % 2) ? spb * 0.08 : 0, tt = t + swing;
        if (S.dum[sb] === 'x') this._dum(tt, sb === 0 ? 1 : 0.75, g);
        if (S.tak[sb] === 'x') this._tak(tt, 0.8, g);
        if (S.clap[sb] === 'x') this._clap(tt, 0.85, g);
        if (S.riq[sb] === 'x') this._riq(tt, sb % 4 === 0 ? 0.9 : 0.5, g);
        S.bass.forEach(([s, n]) => { if (s === sb) { const f = this.NOTE(n); this._osc('triangle', f, tt, spb * 2.6, 0.32, g); this._osc('sine', f / 2, tt, spb * 2.4, 0.22, g); } });
        S.mel.forEach(([n, s, l]) => { if (s === st) this._pluck(this.NOTE(n), tt, 0.5, g, spb * l * 0.95); });
        song.step++; song.next += spb;
      }
      song.timer = setTimeout(tick, 30);
    };
    tick();
  },
  // ---------------- sound effects ----------------
  // pos: optional {x,z}: quieter with distance from the listener (the local player)
  sfx(name, pos, vol) {
    if (!this.ctx || !this.on || this.ctx.state !== 'running') return;
    const c = this.ctx, t = c.currentTime, now = performance.now();
    if (this._last[name] && now - this._last[name] < 28) return; this._last[name] = now;    // de-duplicate bursts
    let v = vol == null ? 1 : vol;
    if (pos) { const d = Math.hypot(pos.x - this.listener.x, pos.z - this.listener.z); v *= 1 / (1 + d * 0.16); }
    if (v < 0.03) return;
    const o = this.sfxBus;
    switch (name) {
      case 'click': this._osc('sine', 1250, t, 0.05, 0.25 * v, o, 900); this._nz(t, 0.02, 0.12 * v, o, 'highpass', 4000); break;
      case 'back': this._osc('sine', 820, t, 0.06, 0.22 * v, o, 560); break;
      case 'throw': this._nz(t, 0.24, 0.45 * v, o, 'bandpass', 380, 1.6, 2600, 0.05); this._nz(t + 0.05, 0.16, 0.2 * v, o, 'bandpass', 900, 2, 3600, 0.04); break;
      case 'hit':        // sandal slap: sharp crack + rubbery thump + tiny comedic boing
        this._nz(t, 0.05, 1.0 * v, o, 'highpass', 1800, 0.6); this._nz(t, 0.09, 0.6 * v, o, 'bandpass', 900, 1.2);
        this._osc('sine', 210, t, 0.16, 0.7 * v, o, 70); this._osc('triangle', 520, t + 0.03, 0.22, 0.14 * v, o, 820); break;
      case 'thud': this._osc('sine', 140, t, 0.2, 0.55 * v, o, 45); this._nz(t, 0.1, 0.35 * v, o, 'lowpass', 700); break;
      case 'step': this._nz(t, 0.05, 0.12 * v, o, 'bandpass', 420 + Math.random() * 160, 1.5); break;
      case 'dodge': this._nz(t, 0.18, 0.22 * v, o, 'bandpass', 1400, 1.2, 500, 0.03); break;
      case 'count': this._osc('square', 660, t, 0.16, 0.16 * v, o); this._osc('sine', 660, t, 0.22, 0.25 * v, o); break;
      case 'go': [784, 988, 1175].forEach((f, i) => { this._osc('square', f, t + i * 0.02, 0.4, 0.1 * v, o); this._osc('sine', f, t, 0.5, 0.16 * v, o); }); this._clap(t, 0.8 * v, o); break;
      case 'tick': this._osc('square', 2100, t, 0.025, 0.12 * v, o); this._nz(t, 0.02, 0.2 * v, o, 'highpass', 5000); break;
      case 'tock': this._osc('square', 1500, t, 0.03, 0.14 * v, o); break;
      case 'boom':       // cartoon explosion
        this._nz(t, 1.1, 1.0 * v, o, 'lowpass', 3200, 0.7, 160, 0.004); this._osc('sine', 95, t, 0.7, 0.95 * v, o, 30);
        this._osc('square', 320, t + 0.02, 0.18, 0.12 * v, o, 90); this._nz(t + 0.25, 0.8, 0.25 * v, o, 'bandpass', 600, 0.6, 140); break;
      case 'pickup': this._osc('sine', 1320, t, 0.09, 0.28 * v, o); this._osc('sine', 1760, t + 0.07, 0.22, 0.3 * v, o); this._osc('triangle', 2640, t + 0.07, 0.18, 0.08 * v, o); break;
      case 'drop': for (let i = 0; i < 3; i++) this._osc('sine', 1700 - i * 300, t + i * 0.06, 0.1, 0.18 * v, o); break;
      case 'whistle': this._osc('sine', 2200, t, 0.55, 0.12 * v, o, 700, 0.05); break;
      case 'warn': this._osc('triangle', 980, t, 0.12, 0.16 * v, o); this._osc('triangle', 740, t + 0.13, 0.14, 0.16 * v, o); break;
      case 'elim': this._osc('sine', 1100, t, 0.6, 0.22 * v, o, 180, 0.02); this._osc('triangle', 300, t + 0.55, 0.25, 0.25 * v, o, 120); break;
      case 'pass': this._osc('sawtooth', 300, t, 0.18, 0.12 * v, o, 900); this._nz(t, 0.2, 0.25 * v, o, 'bandpass', 2400, 1, 900); break;
      case 'lead': [988, 1319, 1568].forEach((f, i) => this._osc('triangle', f, t + i * 0.07, 0.18, 0.16 * v, o)); break;
      case 'win': {
        const n = ['D4', 'F#4', 'A4', 'D5', 'F#5', 'A5'];
        n.forEach((k, i) => this._pluck(this.NOTE(k), t + i * 0.09, 0.6 * v, o, 0.6));
        for (let i = 0; i < 6; i++) this._clap(t + 0.55 + i * 0.16, 0.7 * v, o);
        // ululation trill ("zaghrouta"-style, synthesized): high tone with fast tremolo + vibrato
        const os = c.createOscillator(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain(), vib = c.createOscillator(), vg = c.createGain();
        os.type = 'sine'; os.frequency.value = 1150; lfo.frequency.value = 11; lg.gain.value = 0.5; vib.frequency.value = 5.5; vg.gain.value = 35;
        lfo.connect(lg); lg.connect(g.gain); vib.connect(vg); vg.connect(os.frequency);
        g.gain.setValueAtTime(0.0001, t + 0.6); g.gain.linearRampToValueAtTime(0.09 * v, t + 0.75); g.gain.setTargetAtTime(0.0001, t + 1.9, 0.15);
        os.connect(g); g.connect(o); [os, lfo, vib].forEach(x => { x.start(t + 0.6); x.stop(t + 2.6); }); break;
      }
      case 'lose':       // sad trombone
        ['A3', 'G#3', 'G3', 'F#3'].forEach((k, i) => {
          const f = this.NOTE(k), d = i === 3 ? 1.0 : 0.32, os = c.createOscillator(), fl = c.createBiquadFilter(), g = c.createGain(), vib = c.createOscillator(), vg = c.createGain();
          os.type = 'sawtooth'; os.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = 1100; vib.frequency.value = 6; vg.gain.value = i === 3 ? 7 : 2;
          vib.connect(vg); vg.connect(os.frequency); this._env(g, t + i * 0.36, 0.03, 0.18 * v, d); os.connect(fl); fl.connect(g); g.connect(o);
          os.start(t + i * 0.36); os.stop(t + i * 0.36 + d + 0.1); vib.start(t + i * 0.36); vib.stop(t + i * 0.36 + d + 0.1);
        }); break;
      case 'coin': [1568, 2093].forEach((f, i) => this._osc('sine', f, t + i * 0.08, 0.25, 0.2 * v, o)); break;
    }
  },
  // continuous sizzle for the hot sandal (level 0..1)
  sizzle(level) {
    if (!this.ctx || !this.on) return;
    if (!this._sz) {
      const c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
      s.buffer = this._noise; s.loop = true; fl.type = 'bandpass'; fl.frequency.value = 5200; fl.Q.value = 0.8; g.gain.value = 0;
      s.connect(fl); fl.connect(g); g.connect(this.sfxBus); s.start(); this._sz = { s, g, fl };
    }
    this._sz.g.gain.setTargetAtTime(Math.max(0, level) * 0.12, this.ctx.currentTime, 0.08);
  },
  // desert wind (level 0..1)
  wind(level) {
    if (!this.ctx || !this.on || (!level && !this._wd)) return;
    if (!this._wd) {
      const c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
      s.buffer = this._noise; s.loop = true; fl.type = 'bandpass'; fl.frequency.value = 520; fl.Q.value = 1.1; g.gain.value = 0;
      s.connect(fl); fl.connect(g); g.connect(this.sfxBus); s.start(); this._wd = { g, fl };
    }
    const t = this.ctx.currentTime; this._wd.g.gain.setTargetAtTime(level * 0.5, t, 0.3); this._wd.fl.frequency.setTargetAtTime(420 + 220 * Math.sin(t * 1.7), t, 0.2);
  },
  vibrate(ms) { try { if (Profile.d.settings.vibrate !== false && navigator.vibrate) navigator.vibrate(ms); } catch (e) { } }
};
(function () {   // unlock on the first gesture (browser autoplay policy)
  const go = () => { SR_AUDIO.init(); };
  ['pointerdown', 'touchstart', 'keydown'].forEach(ev => window.addEventListener(ev, go, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => { if (!SR_AUDIO.ctx) return; if (document.hidden) SR_AUDIO.ctx.suspend().catch(() => { }); else SR_AUDIO.ctx.resume().catch(() => { }); });
})();
window.SR_AUDIO = SR_AUDIO;
