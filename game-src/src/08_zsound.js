/* ===== 08zs sound controls that work on phones
   - one-tap mute button on the home screen (next to the language button)
   - settings and the in-game pause card use big level buttons (Off / 25 / 50 / 75 / 100) instead of thin sliders,
     which are hard to drag on an iPhone
   - "mute" silences everything (music + effects); saved in Profile.d.settings.mute and mirrored to localStorage.sr_mute
     so the opening intro video can respect it before the game has loaded ===== */
const Snd = {
  LV: [0, 25, 50, 75, 100],
  S() { return (typeof Profile !== 'undefined' && Profile.d && Profile.d.settings) || {}; },
  muted() { return !!this.S().mute; },
  near(v) { v = +v || 0; return this.LV.reduce((a, b) => Math.abs(b - v) < Math.abs(a - v) ? b : a, 0); },
  setMute(m) { const S = this.S(); S.mute = !!m; try { localStorage.setItem('sr_mute', m ? '1' : '0'); } catch (e) { } Profile.save(); SR_AUDIO.applyVolumes(); },
  setLevel(key, v) { const S = this.S(); S[key] = v; if (v > 0 && S.mute) { S.mute = false; try { localStorage.setItem('sr_mute', '0'); } catch (e) { } } Profile.save(); SR_AUDIO.applyVolumes(); if (key === 'sfx' && v > 0) SR_AUDIO.sfx('click'); },
  icon(m) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/>' + (m ? '<path d="M17 9l5 6M22 9l-5 6"/>' : '<path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>') + '</svg>'; },
  seg(key) { return '<div class="seg sndseg" data-k="' + key + '">' + this.LV.map(v => '<button type="button" data-lv="' + v + '">' + (v ? v + '%' : 'إيقاف') + '</button>').join('') + '</div>'; },
  // refresh every sound control on screen from the saved settings
  sync() {
    const S = this.S(), m = !!S.mute;
    document.querySelectorAll('.sndseg').forEach(g => { const cur = m ? 0 : this.near(S[g.dataset.k]); g.querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.lv === cur)); });
    document.querySelectorAll('.sndb').forEach(b => { b.classList.toggle('off', m); b.innerHTML = this.icon(m) + '<small>' + (m ? 'مكتوم' : 'صوت') + '</small>'; });
    document.querySelectorAll('.sndmute').forEach(b => { b.classList.toggle('on', m); });
  },
  wire(root, pointer) {
    root.querySelectorAll('.sndseg button').forEach(b => {
      const go = e => { if (e) { e.stopPropagation(); if (pointer && e.cancelable) e.preventDefault(); } this.setLevel(b.closest('.sndseg').dataset.k, +b.dataset.lv); };
      if (pointer) b.addEventListener('pointerdown', go); else b.addEventListener('click', go);
      ['touchstart', 'touchmove', 'pointermove', 'pointerup'].forEach(ev => b.addEventListener(ev, e => e.stopPropagation()));
    });
  }
};
window.Snd = Snd;
(function () {
  const st = document.createElement('style');
  st.textContent = `.sndb{position:absolute;z-index:6;border-radius:50%;border:calc(var(--u)*5) solid #fff2b0;background:radial-gradient(circle at 40% 30%,#8ff0a0,#22b04a 60%,#127a32);box-shadow:0 calc(var(--u)*6) 0 #0a4a1c,0 calc(var(--u)*10) calc(var(--u)*12) rgba(0,0,0,.4);color:#fff;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0;line-height:1}
.sndb svg{width:calc(var(--u)*40);height:calc(var(--u)*40);filter:drop-shadow(0 calc(var(--u)*2) 0 #0a4a1c)}
.sndb small{font-family:'Baloo Bhaijaan 2',system-ui;font-weight:800;font-size:calc(var(--u)*14);margin-top:calc(var(--u)*1)}
.sndb.off{background:radial-gradient(circle at 40% 30%,#ff9a8a,#e0453a 60%,#a01e1e);box-shadow:0 calc(var(--u)*6) 0 #5a0a0a,0 calc(var(--u)*10) calc(var(--u)*12) rgba(0,0,0,.4)}
.sndb.off svg{filter:drop-shadow(0 calc(var(--u)*2) 0 #5a0a0a)}
.sndb:active{transform:translateY(calc(var(--u)*4))}
.mrow .sndseg{direction:ltr}
.mrow .sndseg button{min-width:0}
#sr-ui .pcard .sndseg{display:flex;flex:1;gap:4px;direction:ltr}
#sr-ui .pcard .sndseg button{flex:1;margin:0;padding:8px 2px;font-size:13px;border-radius:10px;min-width:0;touch-action:none}
#sr-ui .pcard .sndseg button.on{background:linear-gradient(#ffd66a,#f2a91c);color:#3a1a00;border-color:#fff0b0}
#sr-ui .pcard .sndmute.on{background:linear-gradient(#ff8a7a,#c8322a);border-color:#ffd0c8}`;
  document.head.appendChild(st);

  // mute = all buses at zero
  const av = SR_AUDIO.applyVolumes;
  SR_AUDIO.applyVolumes = function () {
    if (this.ctx) { if (Snd.muted()) { const t = this.ctx.currentTime; this.musicBus.gain.setTargetAtTime(0, t, 0.05); this.sfxBus.gain.setTargetAtTime(0, t, 0.05); } else av.call(this); }
    Snd.sync();
  };

  // home screen button
  const go = MenuController.prototype.go;
  MenuController.prototype.go = function (name, ...r) {
    const out = go.call(this, name, ...r);
    try { const art = this.secs && this.secs.main && this.secs.main.querySelector('.art');
      if (art && !art.querySelector('.sndb')) {
        const b = document.createElement('button'); b.className = 'sndb'; b.setAttribute('aria-label', 'الصوت'); b.style.cssText = PC(1128, 186, 92, 92);
        b.addEventListener('click', e => { e.stopPropagation(); Snd.setMute(!Snd.muted()); if (!Snd.muted()) SR_AUDIO.sfx('click'); });
        art.appendChild(b); Snd.sync();
      }
    } catch (e) { }
    return out;
  };

  // settings: level buttons + mute switch instead of sliders
  const os = MenuController.prototype.openSettings;
  MenuController.prototype.openSettings = function () {
    os.apply(this, arguments);
    try {
      const c = this.mcard;
      [['#st-mu', 'music'], ['#st-sf', 'sfx']].forEach(([id, k]) => { const inp = c.querySelector(id); if (inp) inp.outerHTML = Snd.seg(k); });
      const mu = c.querySelector('.sndseg[data-k=music]');
      if (mu) { const row = document.createElement('div'); row.className = 'mrow'; row.innerHTML = '<label>كتم الصوت<small>يطفي الموسيقى والمؤثرات</small></label><button class="tg" id="st-mute" aria-label="كتم الصوت"></button>';
        mu.closest('.mrow').before(row);
        const t = row.querySelector('#st-mute'); t.classList.toggle('on', Snd.muted());
        t.addEventListener('click', () => { Snd.setMute(!Snd.muted()); t.classList.toggle('on', Snd.muted()); }); }
      Snd.wire(c, false); Snd.sync();
      const o = new MutationObserver(() => { const t = c.querySelector('#st-mute'); if (t) t.classList.toggle('on', Snd.muted()); });
      o.observe(c, { subtree: true, attributes: true, attributeFilter: ['class'] }); setTimeout(() => o.disconnect(), 600000);
    } catch (e) { }
  };

  // in-game pause card (built once with the game UI)
  const fixPause = () => {
    const pc = document.querySelector('#sr-pbox .pcard'); if (!pc || pc.dataset.snd) return !!pc;
    pc.dataset.snd = '1';
    pc.querySelectorAll('.vol input[type=range]').forEach(inp => { inp.outerHTML = Snd.seg(inp.dataset.v); });
    const first = pc.querySelector('.vol');
    if (first) { const m = document.createElement('button'); m.type = 'button'; m.className = 'sndmute'; m.innerHTML = '🔇 كتم الصوت';
      first.before(m);
      m.addEventListener('pointerdown', e => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); Snd.setMute(!Snd.muted()); });
      ['touchstart', 'touchmove', 'pointermove', 'pointerup'].forEach(ev => m.addEventListener(ev, e => e.stopPropagation())); }
    Snd.wire(pc, true); Snd.sync();
    try { const ui = window.__menu && __menu.c && __menu.c.ui; if (ui && ui.setPause && !ui.__sndWrap) { const sp = ui.setPause; ui.setPause = function () { const r = sp.apply(this, arguments); Snd.sync(); return r; }; ui.__sndWrap = 1; } } catch (e) { }
    return true;
  };
  const iv = setInterval(() => { if (fixPause()) clearInterval(iv); }, 700);
})();
