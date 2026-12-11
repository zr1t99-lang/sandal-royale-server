/* ===== 08zp phone fixes + DOON Studios intro
   - the gift reveal lays out in two columns on landscape phones (the card on one side, the words and buttons on the other)
   - the shop / wardrobe close button sits at the left end of the top bar (iPhone Safari covers the right edge)
   - English text reads left-to-right ("Dodge!" not "!Dodge")
   - the DOON Studios logo intro (assets/intro.mp4, 2.8 s) plays once when the game opens; tap to skip ===== */
(function () {
  const st = document.createElement('style');
  st.textContent = `
@media (orientation:landscape){
  html body #sr-gb .rev{display:grid;grid-template-columns:auto minmax(0,calc(var(--v)*58));column-gap:calc(var(--v)*6);row-gap:calc(var(--v)*1.4);align-content:center;justify-content:center;justify-items:center}
  html body #sr-gb .rev>*{grid-column:2}
  html body #sr-gb .rev>.rv-c{grid-column:1;grid-row:1 / span 6;align-self:center;width:calc(var(--v)*34);height:calc(var(--v)*34)}
  html body #sr-gb .rv-n,html body #sr-gb .rv-b,html body #sr-gb .rv-m{margin-top:0}
}
.sx-top .sx-back{order:99}
body.lang-en #sr-ui *,body.lang-en .sx *,body.lang-en #menu2 *,body.lang-en #sr-gb *,body.lang-en #sr-cw *,body.lang-en #sr-vs *{unicode-bidi:plaintext}
#doon-intro{position:fixed;inset:0;z-index:99999;background:#fff;display:flex;align-items:center;justify-content:center;transition:opacity .45s}
#doon-intro video{width:100%;height:100%;object-fit:contain;background:#fff}
#doon-intro.out{opacity:0;pointer-events:none}
#doon-intro .tap{position:absolute;bottom:calc(14px + env(safe-area-inset-bottom,0px));left:0;right:0;text-align:center;font:700 13px system-ui;color:#c07a3a;opacity:0;transition:opacity .3s}
#doon-intro.muted .tap{opacity:.85}`;
  document.head.appendChild(st);
  // ---- intro ----
  try {
    const box = document.createElement('div'); box.id = 'doon-intro';
    box.innerHTML = '<video playsinline webkit-playsinline preload="auto" src="assets/intro.mp4"></video><div class="tap">🔊 Tap</div>';
    document.body.appendChild(box);
    const v = box.querySelector('video'); let done = false;
    const end = () => { if (done) return; done = true; box.classList.add('out'); setTimeout(() => { v.pause(); v.removeAttribute('src'); v.load(); box.remove(); }, 500); };
    v.addEventListener('ended', end); v.addEventListener('error', end);
    setTimeout(end, 6000);                                   // never hold the game up
    // with sound if the browser allows it; else muted (a tap then replays it with sound)
    // the player's sound choice wins: muted (or both volumes at 0) = silent intro, no 'tap for sound' hint
    let off = false; try { const S = (typeof Profile !== 'undefined' && Profile.d && Profile.d.settings) || {}; off = localStorage.getItem('sr_mute') === '1' || !!S.mute || (S.music === 0 && S.sfx === 0); if (!off && S.sfx != null) v.volume = Math.max(0.15, Math.min(1, S.sfx / 100)); } catch (e) { }
    if (off) { v.muted = true; v.play().catch(end); }
    else { v.muted = false; v.play().catch(() => { v.muted = true; box.classList.add('muted'); v.play().catch(end); }); }
    box.addEventListener('pointerdown', () => { if (!off && v.muted && v.currentTime < 1.2) { v.muted = false; box.classList.remove('muted'); v.currentTime = 0; v.play().catch(() => { }); } else end(); });
  } catch (e) { }
})();
