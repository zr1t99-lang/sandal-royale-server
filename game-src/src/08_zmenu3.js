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
/* the left column moves out to the screen edge */
#menu2 .art .giftb{translate:calc(-.8 * var(--band)) 0}
`;
(function () {
  const st = document.createElement('style'); st.textContent = MENU3_CSS; document.head.appendChild(st);
  const ICON = { chars: 'ui/menu/ic_chars.webp', board: 'ui/menu/ic_board.webp', shop: 'ui/menu/ic_shop.webp' };
  const build = menu => {
    const sec = menu.secs && menu.secs.main; if (!sec) return; const art = sec.querySelector('.art'); if (!art || art.querySelector('.m3p')) return;
    // the clean picture (no painted buttons) and nothing left over from the painted-button version
    sec.querySelectorAll('img').forEach(im => { if (/art\/L\/main\.jpg/.test(im.getAttribute('src') || '')) im.src = 'art/L/main_clean.jpg?v=1'; });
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
  };
  const mb = Tour.mainButtons; Tour.mainButtons = function (menu) { mb.call(this, menu); try { build(menu); } catch (e) { console.warn(e); } };
})();
