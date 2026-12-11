/* ===== 08zm3 main menu v3: the right-hand buttons are real buttons, sized to the phone
   The painted buttons are gone from the art (art/L/main_clean.jpg). The five buttons are drawn here and stretch from the middle of
   the picture to the right edge of the screen, so on wide phones (iPhone) they fill the empty side band too.
   The wheel / hourly / ad column moves out to the left edge the same way. --band = width of one side band, in pixels. ===== */
const MENU3_CSS = `
#menu2{--band:calc((var(--vw) - var(--aw)) / 2)}
.m3p{position:absolute;z-index:5;left:calc(var(--u)*958);right:calc(var(--u)*22 - var(--band));top:calc(var(--u)*338);bottom:calc(var(--u)*52);
  display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:minmax(0,1.25fr) minmax(0,1fr) minmax(0,1fr);gap:calc(var(--u)*30) calc(var(--u)*26);direction:ltr}
.m3b{position:relative;border:0;padding:0;margin:0;min-width:0;min-height:0;cursor:pointer;border-radius:calc(var(--u)*42);color:#fff;font-family:'Baloo Bhaijaan 2','Tajawal',sans-serif;font-weight:800;line-height:1;
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--u)*4);overflow:visible;-webkit-tap-highlight-color:transparent;
  --o:#2a0a4a;--d:#1a0630;background:linear-gradient(#c58aff,#8a3ae8 52%,#6a20c0);
  box-shadow:0 0 0 calc(var(--u)*6) var(--o),0 calc(var(--u)*13) 0 calc(var(--u)*6) var(--d),0 calc(var(--u)*22) calc(var(--u)*22) rgba(0,0,0,.45),inset 0 calc(var(--u)*-12) 0 rgba(0,0,0,.18);
  transition:transform .08s}
.m3b:active{transform:translateY(calc(var(--u)*8))}
.m3b::before{content:'';position:absolute;left:calc(var(--u)*14);right:calc(var(--u)*14);top:calc(var(--u)*8);height:42%;border-radius:calc(var(--u)*34) calc(var(--u)*34) calc(var(--u)*60) calc(var(--u)*60);background:linear-gradient(rgba(255,255,255,.5),rgba(255,255,255,.06));pointer-events:none}
.m3b.bl{--o:#0a2a72;--d:#061a50;background:linear-gradient(#6cc4ff,#2a76ea 52%,#1c4ac2)}
.m3b.ye{grid-column:1 / span 2;flex-direction:row;gap:calc(var(--u)*30);--o:#6a2a04;--d:#4a1a04;background:linear-gradient(#fff07a,#ffc61e 50%,#f2960c);border-radius:calc(var(--u)*52)}
.m3b .sh{position:absolute;inset:0;border-radius:inherit;overflow:hidden;pointer-events:none}
.m3b .sh::after{content:'';position:absolute;top:0;bottom:0;left:0;width:45%;background:linear-gradient(105deg,transparent 15%,rgba(255,255,255,.6) 50%,transparent 85%);transform:translateX(-130%) skewX(-12deg);animation:m2sw 3.6s ease-in-out infinite}
.m3b.bl .sh::after,.m3b:not(.ye):not(.bl) .sh::after{animation-delay:1.8s;background:linear-gradient(105deg,transparent 15%,rgba(255,255,255,.35) 50%,transparent 85%)}
.m3b img{position:relative;height:60%;min-height:0;width:auto;max-width:80%;flex:none;object-fit:contain;filter:drop-shadow(0 calc(var(--u)*6) calc(var(--u)*3) rgba(0,0,0,.35));pointer-events:none}
.m3b.ye img{height:88%;max-width:34%;animation:m2cup 2.6s ease-in-out infinite;transform-origin:50% 90%}
.m3b.bot img{animation:m2bot 2.2s ease-in-out infinite}
.m3b b{position:relative;display:block;white-space:nowrap;font-size:calc(var(--u)*46);-webkit-text-stroke:calc(var(--u)*8) var(--o);paint-order:stroke fill;text-shadow:0 calc(var(--u)*5) 0 var(--o)}
.m3b.ye .tx{position:relative;display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*10)}
.m3b.ye b{font-size:calc(var(--u)*84);-webkit-text-stroke:calc(var(--u)*12) #5a2604;text-shadow:0 calc(var(--u)*7) 0 #5a2604}
.m3b.ye small{font-size:calc(var(--u)*27);font-weight:900;color:#6a2a04;white-space:nowrap}
.m3b .bd{position:absolute;top:calc(var(--u)*-14);right:calc(var(--u)*-10);min-width:calc(var(--u)*44);height:calc(var(--u)*44);border-radius:99px;background:#e8283a;border:calc(var(--u)*4) solid #fff;font-size:calc(var(--u)*24);display:flex;align-items:center;justify-content:center;font-weight:900;box-shadow:0 calc(var(--u)*4) 0 rgba(0,0,0,.3)}
body.lang-en .m3b b{font-size:calc(var(--u)*40)}body.lang-en .m3b.ye b{font-size:calc(var(--u)*78)}
/* top bar: real elements pinned to the screen corners (the painted ones are erased from main_clean2.jpg)
   --tl / --tr = gap from the physical screen edge (set in JS, bigger on phones with rounded corners) */
#menu2{--tl:12px;--tr:12px}
@supports (height:100dvh){#menu2{--vh:calc(100dvh - var(--st) - var(--sb))}}
.m3tl{position:absolute;z-index:6;top:calc(var(--u)*30);left:calc(var(--tl) - var(--sl) - var(--band));height:calc(var(--u)*136);display:flex;align-items:center;direction:ltr;cursor:pointer;-webkit-tap-highlight-color:transparent}
.m3tl:active{transform:scale(.97)}
.m3tl .av{position:relative;z-index:2;width:calc(var(--u)*136);height:calc(var(--u)*136);border-radius:50%;filter:drop-shadow(0 calc(var(--u)*6) calc(var(--u)*6) rgba(0,0,0,.45));pointer-events:none}
.m3tl .pn{position:relative;margin-left:calc(var(--u)*-34);height:calc(var(--u)*104);min-width:calc(var(--u)*300);box-sizing:border-box;padding:calc(var(--u)*8) calc(var(--u)*26) calc(var(--u)*8) calc(var(--u)*50);border-radius:calc(var(--u)*24);background:linear-gradient(rgba(58,24,84,.94),rgba(26,10,40,.94));border:calc(var(--u)*4) solid #8a5ab8;box-shadow:0 calc(var(--u)*6) 0 rgba(20,6,32,.8),inset 0 calc(var(--u)*3) 0 rgba(255,255,255,.12);display:flex;flex-direction:column;justify-content:center;gap:calc(var(--u)*8);direction:ltr}
.m3tl .nm{font-family:'Baloo Bhaijaan 2',sans-serif;font-weight:800;font-size:calc(var(--u)*34);line-height:1;color:#fff;white-space:nowrap;unicode-bidi:plaintext;text-align:left;text-shadow:0 calc(var(--u)*3) 0 rgba(20,6,32,.8)}
.m3tl .rw{display:flex;align-items:center;gap:calc(var(--u)*12)}
.m3tl .lv{font-family:'Lilita One',sans-serif;font-size:calc(var(--u)*30);color:#ffd62e;text-shadow:0 calc(var(--u)*3) 0 #6a3a00;line-height:1}
.m3tl .xp{position:relative;left:auto;top:auto;width:calc(var(--u)*170);height:calc(var(--u)*26)}
.m3tr{position:absolute;z-index:6;top:calc(var(--u)*34);right:calc(var(--tr) - var(--sr) - var(--band));display:flex;flex-direction:column;gap:calc(var(--u)*20);direction:ltr}
.m3tr .cur{position:relative;display:flex;align-items:center;width:calc(var(--u)*330);height:calc(var(--u)*66)}
.m3tr .ic{position:absolute;z-index:2;left:calc(var(--u)*-6);top:50%;width:calc(var(--u)*80);height:calc(var(--u)*80);transform:translateY(-50%);object-fit:contain;filter:drop-shadow(0 calc(var(--u)*4) calc(var(--u)*3) rgba(0,0,0,.45));pointer-events:none}
.m3tr .br{flex:1;height:calc(var(--u)*54);margin-left:calc(var(--u)*34);margin-right:calc(var(--u)*-14);border-radius:calc(var(--u)*16) 0 0 calc(var(--u)*16);background:linear-gradient(rgba(40,16,58,.94),rgba(22,8,34,.94));border:calc(var(--u)*4) solid #6a4a92;border-right:0;display:flex;align-items:center;justify-content:flex-end;padding-right:calc(var(--u)*26);font-family:'Lilita One','Baloo Bhaijaan 2',sans-serif;font-size:calc(var(--u)*40);color:#fff;text-shadow:0 calc(var(--u)*3) 0 rgba(20,6,32,.8)}
.m3tr .pl{position:relative;z-index:1;width:calc(var(--u)*66);height:calc(var(--u)*66);border-radius:calc(var(--u)*16);border:calc(var(--u)*4) solid #0e5a14;background:linear-gradient(#8af25a,#3cc423 55%,#24961a);box-shadow:0 calc(var(--u)*5) 0 #0e5a14,inset 0 calc(var(--u)*3) 0 rgba(255,255,255,.45);display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer}
.m3tr .pl::before,.m3tr .pl::after{content:'';position:absolute;background:#fff;border-radius:calc(var(--u)*3);box-shadow:0 calc(var(--u)*2) 0 #0e5a14}
.m3tr .pl::before{width:58%;height:20%}.m3tr .pl::after{width:20%;height:58%}
.m3tr .pl:active{transform:translateY(calc(var(--u)*4));box-shadow:0 calc(var(--u)*1) 0 #0e5a14}
/* the left column moves out to the screen edge */
#menu2 .art .giftb{translate:calc(var(--tl) - var(--sl) - var(--band) - var(--u)*40) 0}
`;
(function () {
  const st = document.createElement('style'); st.textContent = MENU3_CSS; document.head.appendChild(st);
  const ICON = { chars: 'ui/menu/ic_chars.webp', board: 'ui/menu/ic_board.webp', shop: 'ui/menu/ic_shop.webp' };
  const build = menu => {
    const sec = menu.secs && menu.secs.main; if (!sec) return; const art = sec.querySelector('.art'); if (!art || art.querySelector('.m3p')) return;
    // the clean picture (no painted buttons) and nothing left over from the painted-button version
    sec.querySelectorAll('img').forEach(im => { if (/art\/L\/main\.jpg/.test(im.getAttribute('src') || '')) im.src = 'art/L/main_clean2.jpg?v=1'; });
    art.querySelectorAll('.m2-sh,.m2-ic,.m2-lbl').forEach(x => x.remove());
    art.querySelectorAll('.hit').forEach(h => { if (['solo', 'cpu', 'chars', 'board', 'shop', 'play', 'online'].includes(h.dataset.act)) h.remove(); });
    const p = document.createElement('div'); p.className = 'm3p';
    p.innerHTML =
      '<button class="m3b ye" data-act="solo" aria-label="أونلاين"><span class="sh"></span><img alt="" src="ui/menu/ic_cup.webp"><span class="tx"><b>أونلاين</b><small>بطولة 1 ضد 1 · الفايز ياخذ الضعف</small></span></button>' +
      '<button class="m3b bl bot" data-act="cpu" aria-label="ضد الكمبيوتر"><span class="sh"></span><img alt="" src="ui/menu/ic_robot.webp"><b>ضد الكمبيوتر</b></button>' +
      '<button class="m3b" data-act="chars" aria-label="الشخصيات"><span class="sh"></span><img alt="" src="' + ICON.chars + '"><b>الشخصيات</b></button>' +
      '<button class="m3b bl" data-act="board" aria-label="الترتيب"><span class="sh"></span><img alt="" src="' + ICON.board + '"><b>الترتيب</b></button>' +
      '<button class="m3b" data-act="shop" aria-label="المتجر"><span class="sh"></span><img alt="" src="' + ICON.shop + '"><b>المتجر</b></button>';
    art.appendChild(p);
    // top bar: drop the painted-position labels and hit areas, add real elements at the screen corners
    art.querySelectorAll('.tx.nm1,.tx.lv,.xp,.tx.num').forEach(x => x.remove());
    art.querySelectorAll('.hit').forEach(h => { if (['rename', 'earn', 'soon', 'buycoins', 'buygems'].includes(h.dataset.act)) h.remove(); });
    const tl = document.createElement('div'); tl.className = 'm3tl'; tl.dataset.act = 'rename'; tl.setAttribute('role', 'button'); tl.setAttribute('aria-label', 'الملف الشخصي');
    tl.innerHTML = '<img class="av" alt="" src="ui/menu/avatar.webp"><div class="pn"><span class="nm" data-v="name"></span><div class="rw"><span class="lv" data-v="lv"></span><div class="xp"><i data-v="xpbar"></i></div></div></div>';
    const tr = document.createElement('div'); tr.className = 'm3tr';
    tr.innerHTML = '<div class="cur"><img class="ic" alt="" src="ui/coin.png"><div class="br" data-k="coins"><span></span></div><button class="pl" data-act="buycoins" aria-label="شراء عملات"></button></div>' +
      '<div class="cur"><img class="ic" alt="" src="ui/gem.png"><div class="br" data-k="gems"><span></span></div><button class="pl" data-act="buygems" aria-label="شراء جواهر"></button></div>';
    art.appendChild(tl); art.appendChild(tr); fit(); try { menu._sync(); } catch (e) { }
  };
  // iPhone: Safari reports the same side margin on both sides in landscape, but the notch is only on one side.
  // Keep the full margin on the notch side and a small one on the other, so the menu uses the whole screen.
  const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding-left:env(safe-area-inset-left,0px);padding-right:env(safe-area-inset-right,0px)';
  document.body.appendChild(probe);
  function fit() {
    const m = document.getElementById('menu2'); if (!m) return;
    const cs = getComputedStyle(probe), L = parseFloat(cs.paddingLeft) || 0, R = parseFloat(cs.paddingRight) || 0;
    let o = typeof window.orientation === 'number' ? window.orientation : (screen.orientation ? (screen.orientation.angle === 270 ? -90 : screen.orientation.angle) : 0);
    let sl = L, sr = R;
    if (L > 0 && R > 0 && Math.abs(L - R) < 2) { if (o === 90) sr = Math.min(R, 20); else if (o === -90 || o === 270) sl = Math.min(L, 20); }
    m.style.setProperty('--sl', sl + 'px'); m.style.setProperty('--sr', sr + 'px');
    const pad = (L || R) ? 24 : 12; m.style.setProperty('--tl', (L > 0 && sl === L ? Math.max(12, L - 30) : pad) + 'px'); m.style.setProperty('--tr', (R > 0 && sr === R ? Math.max(12, R - 30) : pad) + 'px');
  }
  ['resize', 'orientationchange'].forEach(ev => window.addEventListener(ev, () => { fit(); setTimeout(fit, 350); }));
  const mb = Tour.mainButtons; Tour.mainButtons = function (menu) { mb.call(this, menu); try { build(menu); } catch (e) { console.warn(e); } };
})();
