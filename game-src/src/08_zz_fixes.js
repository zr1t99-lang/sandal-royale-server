/* ===== 08z phone fixes: no accidental zoom (iPhone Safari / app web view) =====
   Players got stuck zoomed in during a match: a quick double tap on a button, a pinch, or focusing a text box with a
   font smaller than 16 px makes iOS zoom the page, and a game has no way back. iOS ignores user-scalable=no, so:
   block double-tap zoom and pinch gestures, keep text boxes at 16 px+, and if the page is zoomed anyway, snap it back. */
(function () {
  const st = document.createElement('style');
  st.textContent = 'html,body{touch-action:manipulation;-webkit-text-size-adjust:100%;text-size-adjust:100%}' +
    '@supports (-webkit-touch-callout:none){input,textarea,select{font-size:max(16px,1em)!important}}';
  document.head.appendChild(st);
  const stop = e => { if (e.cancelable) e.preventDefault(); };
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(n => document.addEventListener(n, stop, { passive: false }));
  document.addEventListener('dblclick', stop, { passive: false });
  // two fingers = pinch: never let the page zoom (the game reads touches itself)
  document.addEventListener('touchmove', e => { if (e.touches.length > 1) stop(e); }, { passive: false });
  // a second tap within 300 ms is a double-tap zoom on iOS: cancel the browser default (taps on text boxes stay normal)
  let last = 0;
  document.addEventListener('touchend', e => {
    const now = e.timeStamp, t = e.target;
    if (now - last < 300 && !(t && t.closest && t.closest('input,textarea,select'))) { stop(e); if (t && t.click && t.closest && t.closest('button,[data-act],.btn')) t.click(); }
    last = now;
  }, { passive: false });
  // already zoomed (e.g. by a text box): snap back to 1
  const vv = window.visualViewport, vp = () => document.querySelector('meta[name=viewport]');
  const unzoom = () => {
    if (!vv || vv.scale <= 1.01) return; const m = vp(); if (!m) return;
    const c = 'width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover';
    m.content = c.replace('initial-scale=1,', 'initial-scale=1.0001,'); setTimeout(() => { m.content = c; window.scrollTo(0, 0); }, 30);
  };
  if (vv) { vv.addEventListener('resize', () => setTimeout(unzoom, 250)); }
  document.addEventListener('focusout', () => setTimeout(unzoom, 300));
})();
