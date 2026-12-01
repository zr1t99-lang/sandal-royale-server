/* ===== 08g MenuController (image-based hybrid, LANDSCAPE 16:9) =====
   The four menu screens are the user's approved landscape artwork (art/L/main|game|room|loading.jpg, 1672x941), shown in a 16:9 box
   (never stretched; letter-boxed by a blurred copy of the same picture on wider / taller screens).
   Static parts are pixels of the image; the live parts (name, level/XP, coins, gems, player count, round info, matchmaking slots, counter)
   were cleaned out of the image (inpaint / row-interpolation) and are drawn live on top.
   Buttons are transparent <button class="hit"> areas positioned in % of the 1672x941 artwork (table HITS). Unit --u = artwork width / 1672.
   To swap a background later: replace the jpg in IMG and, if the buttons moved, edit HITS. */
const MENU_CSS = `
#menu2{position:absolute;inset:0;display:none;z-index:10;overflow:hidden;overflow:clip;opacity:0;transition:opacity .45s;direction:rtl;touch-action:manipulation;-webkit-text-size-adjust:100%;
  --sl:env(safe-area-inset-left,0px);--sr:env(safe-area-inset-right,0px);--st:env(safe-area-inset-top,0px);--sb:env(safe-area-inset-bottom,0px);
  --vw:calc(100vw - var(--sl) - var(--sr));--vh:calc(100vh - var(--st) - var(--sb));
  --aw:min(var(--vw),calc(var(--vh)*1.77683));--ah:calc(var(--aw)/1.77683);--u:calc(var(--aw)/1672);--m:min(calc(100vw/700),calc(100vh/400));
  font-family:'Baloo Bhaijaan 2','Tajawal','Segoe UI',system-ui,sans-serif;color:#fff;background:#120a10}
@supports (height:100dvh){#menu2{--vh:calc(100dvh - var(--st) - var(--sb));--m:min(calc(100vw/700),calc(100dvh/400))}}
#menu2.vis{opacity:1}
body.mode-menu #menu2{display:block}
body.mode-menu #stage{opacity:0;pointer-events:none;background:transparent;inset:auto;left:50%;top:0;width:min(100vw,56.25vh);height:100%;transform:translateX(-50%);z-index:2}
body.mode-menu .hud,body.mode-menu .hint,body.mode-menu .joy,body.mode-menu .vig,body.mode-menu #sr-ui{display:none!important}
#menu2 *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
:where(#menu2) button{font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer;touch-action:manipulation}
.ms{position:absolute;inset:0;visibility:hidden;opacity:0;transition:opacity .3s,visibility 0s .3s;pointer-events:none}
.ms.on{visibility:visible;opacity:1;transition-delay:0s;pointer-events:auto}
.ms .fill{position:absolute;left:-6%;top:-6%;width:112%;height:112%;object-fit:cover;filter:blur(26px) saturate(1.05);pointer-events:none;user-select:none}
.art{position:absolute;left:calc(var(--sl) + (var(--vw) - var(--aw))/2);top:calc(var(--st) + (var(--vh) - var(--ah))/2);width:var(--aw);height:var(--ah)}
.art>img.base{position:absolute;left:0;top:0;width:100%;height:100%;display:block;pointer-events:none;user-select:none;-webkit-user-drag:none}
.hit{position:absolute;z-index:3;background:transparent;border-radius:calc(var(--u)*38);outline:none}
.hit:active{background:rgba(255,255,255,.13)}
.hit:focus-visible{box-shadow:0 0 0 calc(var(--u)*4) rgba(255,255,255,.7)}
body.hits .hit{outline:2px solid rgba(0,255,90,.95);background:rgba(0,255,90,.18)}
/* live text */
.tx{-webkit-text-stroke:calc(var(--u)*1.3) currentColor;position:absolute;z-index:2;display:flex;align-items:center;justify-content:center;white-space:nowrap;line-height:1;pointer-events:none;color:#fff;font-weight:800}
.tx>span{unicode-bidi:plaintext;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.tx.num{font-family:'Lilita One','Baloo Bhaijaan 2',sans-serif;font-weight:400;direction:ltr;justify-content:flex-end;font-size:calc(var(--u)*40);letter-spacing:calc(var(--u)*.5);text-shadow:0 calc(var(--u)*2.5) 0 rgba(36,18,46,.7),0 0 calc(var(--u)*3) rgba(20,8,30,.55)}
.tx.nm1{direction:ltr;justify-content:flex-start;font-size:calc(var(--u)*33);text-shadow:0 calc(var(--u)*2.5) 0 rgba(30,16,40,.75)}
.tx.lv{font-family:'Lilita One',sans-serif;font-weight:400;direction:ltr;justify-content:flex-start;font-size:calc(var(--u)*34);color:#ffd62e;-webkit-text-stroke:calc(var(--u)*1.2) #ffd62e;text-shadow:0 calc(var(--u)*2.5) 0 #6a3a00,calc(var(--u)*1.5) 0 0 #6a3a00,calc(var(--u)*-1.5) 0 0 #6a3a00}
.xp{position:absolute;z-index:2;border-radius:999px;background:linear-gradient(#12122a,#1c1c3c);border:calc(var(--u)*2) solid #2b2b52;box-shadow:inset 0 calc(var(--u)*2) calc(var(--u)*3) rgba(0,0,0,.6);overflow:hidden;pointer-events:none}
.xp i{position:absolute;left:calc(var(--u)*2);top:calc(var(--u)*2);bottom:calc(var(--u)*2);border-radius:999px;background:linear-gradient(#7bd0ff 0%,#2f9bff 45%,#1d6fe6 100%);box-shadow:inset 0 calc(var(--u)*2) 0 rgba(255,255,255,.45),0 0 calc(var(--u)*4) rgba(80,170,255,.7);min-width:calc(var(--u)*0)}
.tx.t-w{font-family:'Tajawal','Baloo Bhaijaan 2',sans-serif;font-weight:700;font-size:calc(var(--u)*33);text-shadow:0 calc(var(--u)*2) 0 rgba(30,12,30,.7)}
.tx.t-l{font-family:'Tajawal','Baloo Bhaijaan 2',sans-serif;font-weight:700;font-size:calc(var(--u)*25);text-shadow:0 calc(var(--u)*2) 0 rgba(20,8,20,.55)}
.tx.t-v{font-family:'Baloo Bhaijaan 2','Tajawal',sans-serif;font-weight:800;font-size:calc(var(--u)*38);text-shadow:0 calc(var(--u)*2.5) 0 rgba(20,8,20,.6)}
.tx.t-v2{font-family:'Baloo Bhaijaan 2','Tajawal',sans-serif;font-weight:800;font-size:calc(var(--u)*31);text-shadow:0 calc(var(--u)*2.5) 0 rgba(20,8,20,.6)}
.tx.t-n{font-family:'Baloo Bhaijaan 2','Lilita One',sans-serif;font-weight:800;font-size:calc(var(--u)*39);text-shadow:0 calc(var(--u)*2.5) 0 rgba(20,8,20,.6)}
.tx.t-name{font-family:'Baloo Bhaijaan 2','Tajawal',sans-serif;font-weight:800;font-size:calc(var(--u)*37);text-shadow:0 calc(var(--u)*3) 0 rgba(20,8,24,.8)}
.ico{position:absolute;z-index:2;pointer-events:none;color:#fff;filter:drop-shadow(0 calc(var(--u)*3) calc(var(--u)*2) rgba(20,8,20,.5))}
.ico svg{width:100%;height:100%;display:block}
.dot1{position:absolute;z-index:2;pointer-events:none;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#f4eef6 60%,#d9cfe0);box-shadow:0 0 calc(var(--u)*6) rgba(255,255,255,.75),0 calc(var(--u)*2) calc(var(--u)*3) rgba(0,0,0,.35)}
/* matchmaking slots */
.slots{position:absolute;inset:0;pointer-events:none}
.sl{position:absolute;z-index:2;width:calc(var(--u)*114);height:calc(var(--u)*120);pointer-events:none}
.sl .tile{position:absolute;left:calc(var(--u)*-4);top:calc(var(--u)*-4);width:calc(var(--u)*122);height:calc(var(--u)*128);background:url(art/L/tile_blank.png) 0 0/100% 100% no-repeat}
.sl.w .tile{background-image:url(art/L/tile_empty.png)}
.sl .tint{position:absolute;inset:calc(var(--u)*6);border-radius:calc(var(--u)*26);opacity:.22}
.sl .av{position:absolute;left:calc(var(--u)*-3);top:calc(var(--u)*-3);width:calc(var(--u)*120);height:calc(var(--u)*120);object-fit:contain;clip-path:inset(-20% 0 calc(var(--u)*-1) 0 round 0 0 calc(var(--u)*24) calc(var(--u)*24))}
.sl .ring{position:absolute;inset:calc(var(--u)*-3);border-radius:calc(var(--u)*33);border:calc(var(--u)*4) solid #ffc62c;box-shadow:0 0 calc(var(--u)*14) calc(var(--u)*3) rgba(255,190,40,.8),inset 0 0 calc(var(--u)*9) rgba(255,190,40,.55)}
.sl .cr{position:absolute;left:calc(var(--u)*19);top:calc(var(--u)*-51);width:calc(var(--u)*76);height:auto;filter:drop-shadow(0 0 calc(var(--u)*5) rgba(255,190,40,.7))}
.sl .nm{position:absolute;left:calc(var(--u)*-12);width:calc(var(--u)*138);top:calc(var(--u)*130);text-align:center;font-family:'Baloo Bhaijaan 2','Tajawal',sans-serif;font-weight:800;font-size:calc(var(--u)*29);line-height:1.2;white-space:nowrap;color:#fff;text-shadow:0 calc(var(--u)*2.5) 0 rgba(20,8,24,.85)}
.sl.me .nm{color:#ffd23c;text-shadow:0 calc(var(--u)*3) 0 #7a4300,0 0 calc(var(--u)*6) rgba(255,190,40,.6)}
.sl.w .nm{font-weight:500;font-size:calc(var(--u)*21);color:#d9c9e2;text-shadow:none}
.sl.pop{animation:mpop .35s ease-out}
@keyframes mpop{from{transform:scale(.88);opacity:.3}to{transform:none;opacity:1}}
.localnote{position:absolute;z-index:2;pointer-events:none;display:flex;align-items:center;justify-content:center;text-align:center;font-family:'Tajawal','Baloo Bhaijaan 2',sans-serif;font-weight:700;font-size:calc(var(--u)*24);color:#eedcf4;text-shadow:0 calc(var(--u)*2) 0 rgba(20,8,24,.8)}
.cancel{position:absolute;z-index:3;border-radius:calc(var(--u)*34);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:calc(var(--u)*30);background:linear-gradient(rgba(96,66,112,.82),rgba(64,40,82,.88));border:calc(var(--u)*3) solid rgba(230,190,240,.45);box-shadow:0 calc(var(--u)*5) 0 rgba(34,18,46,.85),0 calc(var(--u)*10) calc(var(--u)*14) rgba(0,0,0,.4);text-shadow:0 calc(var(--u)*2) 0 rgba(20,8,24,.8)}
.cancel:active{transform:translateY(calc(var(--u)*4))}
/* orientation prompt (whole menu is landscape) */
body.mode-menu .rotate-p{display:none!important}
.rotate-l{display:none;position:fixed;inset:0;z-index:95;background:radial-gradient(circle at 50% 40%,#4a2412,#1b0f08 70%);flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;padding:24px}
.rotate-l .ph{width:54px;height:92px;border:4px solid var(--cream);border-radius:12px;position:relative;animation:rot 2.4s ease-in-out infinite}
.rotate-l .ph::after{content:"";position:absolute;left:50%;bottom:6px;width:16px;height:4px;margin-left:-8px;border-radius:3px;background:var(--cream);opacity:.6}
.rotate-l .t{font-family:'Baloo Bhaijaan 2','Tajawal',sans-serif;font-weight:800;font-size:28px;color:var(--cream)}
@media (orientation:portrait) and (pointer:coarse){ body.mode-menu .rotate-l{display:flex} }
@media (prefers-reduced-motion:reduce){ .rotate-l .ph{animation:none} .lring{animation:none!important} }
/* ---- live text, tuned for the 1672x941 artwork ---- */
.tx.num{font-size:calc(var(--u)*45);letter-spacing:calc(var(--u)*.6);text-shadow:0 calc(var(--u)*3) 0 rgba(36,18,46,.7)}
.tx.nm1{font-size:calc(var(--u)*34)}
.tx.lv{font-size:calc(var(--u)*36)}
.xp{border-width:calc(var(--u)*2.5)}
.tx.t-w{font-size:calc(var(--u)*37)}.tx.t-l{font-size:calc(var(--u)*25)}.tx.t-v{font-size:calc(var(--u)*42)}.tx.t-v2{font-size:calc(var(--u)*33)}.tx.t-n{font-size:calc(var(--u)*46)}.tx.t-name{font-size:calc(var(--u)*40)}
.tx.t-name,.tx.t-w{-webkit-text-stroke-width:calc(var(--u)*1)}
.hit{border-radius:calc(var(--u)*30)}
.pill{position:absolute;z-index:3;display:flex;align-items:center;justify-content:center;border-radius:calc(var(--u)*30);font-weight:800;font-size:calc(var(--u)*30);color:#fff;background:linear-gradient(rgba(96,66,112,.86),rgba(64,40,82,.92));border:calc(var(--u)*3) solid rgba(230,190,240,.5);box-shadow:0 calc(var(--u)*5) 0 rgba(30,12,40,.5);text-shadow:0 calc(var(--u)*2) 0 rgba(20,8,24,.8)}
.pill:active{transform:translateY(calc(var(--u)*4))}
.tx.cnt{font-family:'Lilita One','Baloo Bhaijaan 2',sans-serif;font-weight:400;direction:ltr;font-size:calc(var(--u)*46);color:#ffb41f;-webkit-text-stroke:calc(var(--u)*1) #ffb41f;text-shadow:0 calc(var(--u)*3) 0 #6a3000}
.lring{position:absolute;z-index:2;pointer-events:none;animation:lspin 1.5s linear infinite}
.lsan{position:absolute;z-index:2;pointer-events:none;animation:lbob 1.5s ease-in-out infinite;filter:drop-shadow(0 calc(var(--u)*4) calc(var(--u)*3) rgba(0,0,0,.4))}
@keyframes lspin{to{transform:rotate(360deg)}}
@keyframes lbob{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(6deg)}}
.sl{width:calc(var(--u)*134);height:calc(var(--u)*148)}
.sl .tile{left:0;top:0;width:calc(var(--u)*134);height:calc(var(--u)*148)}
.sl .tint{inset:calc(var(--u)*8);border-radius:calc(var(--u)*30)}
.sl .av{left:calc(var(--u)*-5);top:calc(var(--u)*-6);width:calc(var(--u)*144);height:calc(var(--u)*144);clip-path:inset(-20% 0 calc(var(--u)*-1) 0 round 0 0 calc(var(--u)*30) calc(var(--u)*30))}
.sl .ring{inset:calc(var(--u)*-3);border-radius:calc(var(--u)*38);border-width:calc(var(--u)*4)}
.sl .cr{left:calc(var(--u)*21);top:calc(var(--u)*-52);width:calc(var(--u)*92)}
.sl .nm{left:calc(var(--u)*-14);width:calc(var(--u)*162);top:calc(var(--u)*158);font-size:calc(var(--u)*31)}
.sl .st{position:absolute;left:calc(var(--u)*-14);width:calc(var(--u)*162);top:calc(var(--u)*196);text-align:center;font-family:'Tajawal','Baloo Bhaijaan 2',sans-serif;font-weight:700;font-size:calc(var(--u)*20);line-height:1;white-space:nowrap;color:#e4cfec;text-shadow:0 calc(var(--u)*2) 0 rgba(20,8,24,.8)}
.sl.ok .st{color:#b4f4ae}.sl.me .st{color:#ffe9a0}
.sl.w .nm{font-weight:700;font-size:calc(var(--u)*26)}
.localnote{font-size:calc(var(--u)*23);background:rgba(40,18,52,.72);border-radius:calc(var(--u)*22);border:calc(var(--u)*2) solid rgba(230,190,240,.35)}

/* ---- game-selection carousel (live layers over the approved art) ---- */
.gtbg{position:absolute;z-index:2;pointer-events:none;display:none}
.gtitle{position:absolute;z-index:3;display:none;align-items:center;justify-content:center;pointer-events:none;white-space:nowrap;font-family:'Baloo Bhaijaan 2','Lalezar',sans-serif;font-weight:800;line-height:1;color:#fff8ec;
  -webkit-text-stroke:calc(var(--u)*3) #3a1626;paint-order:stroke fill;text-shadow:0 calc(var(--u)*5) 0 #2a0e1c,0 calc(var(--u)*8) calc(var(--u)*10) rgba(0,0,0,.45)}
.s-game.alt .gtbg,.s-game.alt .gtitle{display:flex}
.mcimg{position:absolute;z-index:2;pointer-events:none;object-fit:cover;border-radius:calc(var(--u)*30);opacity:0;transition:opacity .25s}
.s-game.alt .mcimg{opacity:1}
.mdots{position:absolute;z-index:2;display:flex;justify-content:center;align-items:center;gap:calc(var(--u)*20);pointer-events:none}
.mdots i{width:calc(var(--u)*19);height:calc(var(--u)*19);border-radius:50%;background:rgba(255,255,255,.32);box-shadow:inset 0 calc(var(--u)*2) calc(var(--u)*2) rgba(0,0,0,.25)}
.mdots i.on{background:radial-gradient(circle at 35% 30%,#fff7c8,#ffd34a 60%,#e09a1a);box-shadow:0 0 calc(var(--u)*8) rgba(255,210,80,.8)}
.s-game .flipin{animation:gflip .3s ease-out}
@keyframes gflip{from{opacity:0;transform:translateX(calc(var(--u)*30))}to{opacity:1;transform:none}}
/* ---- modals: tabs, shop grid, records ---- */
.mcard.wide{width:{640}}
.mtabs{display:flex;gap:{6};justify-content:center;margin:0 0 {10};flex-wrap:wrap}
.mtabs button{padding:{6} {14};border-radius:{16};font-weight:800;font-size:{14};background:rgba(0,0,0,.3);border:{2} solid rgba(230,190,240,.35)}
.mtabs button.on{background:linear-gradient(#ffe27a,#f2a11c);color:#5b2a05;border-color:#fff2b0}
.mhead{display:flex;align-items:center;justify-content:space-between;gap:{10};margin-bottom:{6}}
.mhead h2{margin:0}
.coinp{display:flex;align-items:center;gap:{6};padding:{4} {12};border-radius:{16};background:rgba(0,0,0,.35);border:{2} solid rgba(255,206,90,.6);font-family:'Lilita One',sans-serif;font-size:{18};color:#ffd23c;direction:ltr}
.si .pr i,.coinp i{width:{16};height:{16};border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff3a0,#ffbf1f 55%,#c47a00);box-shadow:inset 0 0 0 {2} rgba(150,80,0,.5)}
.sgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax({112},1fr));gap:{8}}
.si{position:relative;display:flex;flex-direction:column;align-items:center;gap:{3};padding:{8} {6} {7};border-radius:{14};background:rgba(20,8,30,.42);border:{2} solid rgba(230,190,240,.28);cursor:pointer}
.si.own{border-color:rgba(160,240,150,.45)}.si.eq{border-color:#ffcf4a;box-shadow:0 0 {10} rgba(255,200,70,.45);background:rgba(90,60,10,.35)}
.si img,.si .ic{width:{64};height:{48};object-fit:contain}
.si b{font-size:{13};font-weight:800;line-height:1.2}
.si .pr{font-family:'Lilita One',sans-serif;font-size:{14};color:#ffd23c;direction:ltr;display:flex;align-items:center;gap:{4}}
.si .pr.no{color:#ff9a9a}
.si .st{font-size:{12};font-weight:800;color:#a8f0a4}.si.eq .st{color:#ffe27a}
.si:active{transform:scale(.97)}
.mnote{font-size:{12};opacity:.8;margin-top:{8}}
.rgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:{6};margin:{4} 0}
.rgrid div{padding:{7} {4};border-radius:{12};background:rgba(20,8,30,.42);border:{1} solid rgba(230,190,240,.25)}
.rgrid b{display:block;font-family:'Lilita One',sans-serif;font-weight:400;font-size:{20};color:#ffd23c;direction:ltr}
.rgrid span{font-size:{12};font-weight:700;opacity:.9}
.alist{display:flex;flex-direction:column;gap:{5};text-align:right}
.alist div{display:flex;align-items:center;gap:{8};padding:{6} {10};border-radius:{12};background:rgba(20,8,30,.4);border:{1} solid rgba(230,190,240,.2)}
.alist div.ok{border-color:rgba(255,206,90,.6);background:rgba(90,60,10,.3)}
.alist .ai{font-size:{20};width:{26};text-align:center}
.alist .at{flex:1;font-weight:800;font-size:{13.5}}
.alist .at small{display:block;font-weight:700;font-size:{11.5};opacity:.75}
.alist .ar{font-family:'Lilita One',sans-serif;color:#ffd23c;font-size:{14};direction:ltr}
.pbar{height:{8};border-radius:{5};background:rgba(0,0,0,.4);overflow:hidden;margin-top:{3}}
.pbar i{display:block;height:100%;background:linear-gradient(90deg,#ffd34a,#f2a11c)}
.wrow{display:flex;gap:{12};align-items:stretch}
.wpic{flex:0 0 {150};display:flex;align-items:center;justify-content:center;border-radius:{16};background:radial-gradient(ellipse at 50% 70%,rgba(255,200,80,.25),rgba(0,0,0,.25) 70%);min-height:{200}}
.wpic img{max-height:{220};max-width:100%}
.wside{flex:1;min-width:0}
.mbtns{display:flex;gap:{10};justify-content:center;flex-wrap:wrap}
.mbtns .gold{margin:{10} 0 0}
.gold.sm{width:{150};height:{44};font-size:{19}}
/* ---- main menu: online button (in the old settings slot) + settings gear in the corner ---- */
.obtn{position:absolute;z-index:3;display:flex;align-items:center;justify-content:center;font-size:calc(var(--u)*76);line-height:1;pointer-events:none;filter:drop-shadow(0 calc(var(--u)*5) calc(var(--u)*3) rgba(0,20,70,.55))}
.tx.t-ob{font-family:'Baloo Bhaijaan 2','Tajawal',sans-serif;font-weight:800;font-size:calc(var(--u)*45);color:#fff;-webkit-text-stroke:calc(var(--u)*7) #0a2a72;paint-order:stroke fill;text-shadow:0 calc(var(--u)*4) 0 #081d55}
.obadge{position:absolute;z-index:4;display:none;align-items:center;justify-content:center;border-radius:50%;background:#e5373a;border:calc(var(--u)*3) solid #fff;color:#fff;font-weight:900;font-size:calc(var(--u)*24);pointer-events:none;box-shadow:0 calc(var(--u)*3) calc(var(--u)*6) rgba(0,0,0,.4)}
.obadge.on{display:flex}
.gearb{position:absolute;z-index:4;padding:0;border-radius:50%;border:calc(var(--u)*4) solid #e8b44a;background:radial-gradient(circle at 40% 30%,rgba(120,80,140,.95),rgba(50,26,64,.97));box-shadow:0 calc(var(--u)*5) calc(var(--u)*10) rgba(0,0,0,.45),inset 0 calc(var(--u)*2) 0 rgba(255,255,255,.2);display:flex;align-items:center;justify-content:center;cursor:pointer}
.gearb img{width:78%;height:auto;pointer-events:none;filter:drop-shadow(0 calc(var(--u)*2) calc(var(--u)*2) rgba(0,0,0,.4));transition:transform .3s}
.gearb:active img{transform:rotate(60deg) scale(.95)}
/* shared bits used by the modals */
.gold{position:relative;display:flex;align-items:center;justify-content:center;gap:{10};margin:0 auto;height:{70};width:{250};border-radius:{36};font-family:'Baloo Bhaijaan 2','Lalezar',sans-serif;font-weight:800;font-size:{34};line-height:1;color:#5b2a05;
  background:linear-gradient(#fff0a0 0%,#ffd24a 38%,#f3a21c 100%);border:{3} solid #fff3c0;box-shadow:0 {6} 0 #b5640c,0 {9} 0 #6b3304,0 {14} {22} rgba(0,0,0,.55),inset 0 {3} 0 rgba(255,255,255,.7),inset 0 {-5} {8} rgba(200,110,10,.45);text-shadow:0 {2} 0 rgba(255,255,255,.55);transition:transform .12s}
.gold:active{transform:translateY({4});box-shadow:0 {2} 0 #b5640c,0 {4} 0 #6b3304,0 {8} {14} rgba(0,0,0,.5),inset 0 {3} 0 rgba(255,255,255,.7)}
.gold::before{content:"";position:absolute;left:{18};right:{18};top:{5};height:{22};border-radius:{20};background:linear-gradient(rgba(255,255,255,.65),rgba(255,255,255,0))}
.gold .ic{width:{30};height:{30}}
.panel{background:linear-gradient(rgba(104,66,118,.97),rgba(58,32,72,.98));border:{3} solid #e8b44a;border-radius:{22};box-shadow:0 0 0 {2} rgba(80,30,10,.45),0 {10} {28} rgba(0,0,0,.55),inset 0 {2} 0 rgba(255,255,255,.18)}
.mmodal{position:absolute;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;background:rgba(10,4,2,.62);backdrop-filter:blur({4});-webkit-backdrop-filter:blur({4});opacity:0;visibility:hidden;transition:opacity .25s,visibility 0s .25s}
.mmodal.on{opacity:1;visibility:visible;transition-delay:0s}
.mcard{width:{326};max-height:92%;overflow:auto;padding:{16} {16} {14};text-align:center;transform:scale(.92);transition:transform .25s}
.mmodal.on .mcard{transform:none}
.mcard h2{margin:0 0 {10};font-size:{26};font-weight:800;color:#ffe9a8;text-shadow:0 {3} 0 #3a1a08}
.mcard p{margin:{6} 0;font-size:{14.5};font-weight:700;line-height:1.5;color:#ffe9c8}
.mcard .big{font-size:{34};font-weight:800;color:#ffc233;text-shadow:0 {3} 0 #5b2a05;margin:{6} 0}
.mcard .gold{width:{170};height:{50};font-size:{22};margin-top:{12};border-width:{2}}
.mcard .gold::before{top:{3};height:{14}}
.mrow{display:flex;align-items:center;justify-content:space-between;gap:{10};padding:{9} 0;border-top:{1} solid rgba(255,214,150,.18);text-align:right}
.mrow:first-of-type{border-top:0}
.mrow label{font-weight:800;font-size:{14.5}}
.mrow small{display:block;font-size:{11};font-weight:700;color:#ffd9a0;opacity:.85}
.mrow input[type=text]{width:{150};height:{36};border-radius:{18};border:{2} solid rgba(255,214,150,.55);background:rgba(0,0,0,.4);color:#fff;font:inherit;font-weight:800;font-size:{15};text-align:center;outline:none;-webkit-user-select:text;user-select:text}
.mrow input[type=text]:focus{border-color:#ffc233}
.seg{display:flex;border-radius:{16};overflow:hidden;border:{2} solid rgba(255,214,150,.5)}
.seg button{padding:{6} {10};font-weight:800;font-size:{13};background:rgba(0,0,0,.35)}
.seg button.on{background:linear-gradient(#ffe27a,#f2a11c);color:#5b2a05}
.tg{width:{54};height:{30};border-radius:{16};background:rgba(0,0,0,.45);border:{2} solid rgba(255,214,150,.5);position:relative;transition:background .2s}
.tg::after{content:"";position:absolute;top:{3};left:{3};width:{20};height:{20};border-radius:50%;background:#fff;transition:transform .2s}
.tg.on{background:#3fb02a}.tg.on::after{transform:translateX({24})}
.mrow input[type=range]{width:{140};accent-color:#ffc233;direction:ltr}
.cpic{width:{120};height:{160};margin:{0} auto;position:relative}
.cpic img{width:100%;height:100%;object-fit:contain;position:relative;z-index:1}
.cpic::after{content:"";position:absolute;left:{-6};right:{-6};bottom:{2};height:{26};border-radius:50%;background:radial-gradient(ellipse,#ffe27a,#d98a1c 60%,#7a4310);box-shadow:0 {4} 0 #5b2a05}
.mtoast{position:absolute;left:50%;bottom:{110};z-index:30;transform:translate(-50%,{14});padding:{9} {20};border-radius:{20};font-weight:800;font-size:{15};background:rgba(20,10,5,.92);border:{2} solid #ffc233;color:#ffe9a8;opacity:0;pointer-events:none;transition:opacity .25s,transform .25s;white-space:nowrap}
.mtoast.on{opacity:1;transform:translate(-50%,0)}
#mfade{position:absolute;inset:0;z-index:40;background:#120a05;opacity:0;pointer-events:none;transition:opacity .4s}
#mfade.on{opacity:1;pointer-events:auto}
/* rotate hint for phones held sideways while a portrait menu is up */
.rotate-p{display:none;position:fixed;inset:0;z-index:90;background:radial-gradient(circle at 50% 40%,#4a2412,#1b0f08 70%);flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;padding:24px;direction:rtl}
.rotate-p .ph{width:92px;height:54px;border:4px solid var(--cream);border-radius:12px;animation:rotp 2.4s ease-in-out infinite}
.rotate-p .t{font-family:var(--f-display);font-size:26px;color:var(--cream)}
.rotate-p .s{font-size:14px;font-weight:700;color:var(--lantern)}
@keyframes rotp{0%,20%{transform:rotate(0)}60%,100%{transform:rotate(90deg)}}
@media (orientation:landscape) and (pointer:coarse){ body.mode-menu .rotate-p{display:flex} }
`.replace(/\{(-?[\d.]+)\}/g, (m, n) => 'calc(var(--m)*' + n + ')');

// geometry helpers: artwork pixel coordinates (941 x 1672) -> percentages of the artwork box
const AW = 1672, AH = 941;
const PX = (x0, y0, x1, y1) => 'left:' + (x0 / AW * 100) + '%;top:' + (y0 / AH * 100) + '%;width:' + ((x1 - x0) / AW * 100) + '%;height:' + ((y1 - y0) / AH * 100) + '%';
const PC = (cx, cy, w, h) => PX(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2);
const HEART_SVG = '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 21.3 3.2 12.6a5.7 5.7 0 0 1 8-8.1l.8.8.8-.8a5.7 5.7 0 0 1 8 8.1z"/></svg>';
// every button of the four screens: [screen, act, x0, y0, x1, y1, aria-label]
const HITS = [
  ['main', 'rename', 28, 40, 448, 182, 'الملف الشخصي'], ['main', 'soon', 1566, 42, 1644, 112, 'إضافة عملات'], ['main', 'soon', 1566, 122, 1644, 196, 'إضافة جواهر'],
  ['main', 'play', 1000, 345, 1515, 520, 'العب'], ['main', 'online', 988, 532, 1240, 692, 'أونلاين والأصدقاء'], ['main', 'chars', 1254, 546, 1512, 692, 'الشخصيات'],
  ['main', 'board', 984, 700, 1246, 862, 'الترتيب'], ['main', 'shop', 1254, 706, 1522, 862, 'المتجر'],
  ['game', 'back', 36, 32, 158, 150, 'رجوع'], ['game', 'soon', 1566, 26, 1636, 100, 'إضافة عملات'], ['game', 'soon', 1566, 106, 1636, 180, 'إضافة جواهر'],
  ['game', 'mode-', 92, 528, 160, 628, 'الطور السابق'], ['game', 'mode+', 828, 528, 892, 628, 'الطور التالي'], ['game', 'gstart', 936, 700, 1506, 846, 'ابدأ اللعب'],
  ['room', 'back', 36, 24, 154, 140, 'رجوع'], ['room', 'soon', 1578, 14, 1650, 92, 'إضافة عملات'], ['room', 'soon', 1578, 98, 1650, 176, 'إضافة جواهر'],
  ['room', 'rename', 262, 806, 578, 892, 'تعديل الاسم'], ['room', 'char', 128, 505, 232, 608, 'الشخصية السابقة'], ['room', 'char', 560, 505, 664, 608, 'الشخصية التالية'],
  ['room', 'step-', 726, 512, 796, 592, 'أقل'], ['room', 'step+', 902, 512, 972, 592, 'أكثر'], ['room', 'rstart', 750, 680, 1462, 862, 'ابدأ المباراة']
];

class MenuController {
  constructor(combat, renderer, scene, world) {
    this.c = combat; this.r = renderer; this.scene = scene; this.world = world;
    this.ms = new MenuScene(renderer, scene, world, combat);
    Cosmetics.applyLook(this.ms.hero.char, Profile.d.equip); Cosmetics.applyLook(combat.me.char, Profile.d.equip);        // only used to render the GLB portraits (avatars / characters card)
    this.active = false; this.screen = null; this.art = null; this.pendingReward = null; this.timers = [];
    this._build(); combat.menu = this;
    this.open('main');
    requestAnimationFrame(() => this.el.classList.add('vis'));
    try { if (/[?&]hits\b/.test(location.search)) document.body.classList.add('hits'); } catch (e) { }
    window.__srHits = on => document.body.classList.toggle('hits', on !== false);
  }
  // ---------- DOM ----------
  _build() {
    const css = document.createElement('style'); css.textContent = MENU_CSS; document.head.appendChild(css);
    const root = document.getElementById('root');
    const m = this.el = document.createElement('div'); m.id = 'menu2';
    const IMG = { main: 'art/L/main.jpg', game: 'art/L/game.jpg', room: 'art/L/room.jpg', match: 'art/L/loading.jpg' };
    const hits = s => HITS.filter(h => h[0] === s).map(h => '<button class="hit" data-act="' + h[1] + '" aria-label="' + h[6] + '" style="' + PX(h[2], h[3], h[4], h[5]) + '"></button>').join('');
    const num = (k, cx, cy, w) => '<div class="tx num" data-k="' + k + '" style="' + PX(cx - w, cy - 28, cx, cy + 28) + '"><span></span></div>';
    const wrap = (s, inner) => '<section class="ms s-' + s + '" data-s="' + s + '"><img class="fill" alt="" src="' + IMG[s] + '"><div class="art"><img class="base" alt="" draggable="false" src="' + IMG[s] + '">' + inner + hits(s) + '</div></section>';
    const ico = (cx, cy, s) => '<div class="ico" style="' + PC(cx, cy, s, s) + '">' + HEART_SVG + '</div>';
    const tx = (cls, cx, cy, w, h, html, extra) => '<div class="tx ' + cls + '" style="' + PC(cx, cy, w, h) + (extra || '') + '">' + html + '</div>';
    const heart = (cx, cy, z) => ico(cx, cy, z);
    m.innerHTML =
      wrap('main',
        tx('nm1', 316, 80, 250, 44, '<span data-v="name"></span>', ';justify-content:flex-start;left:' + (194 / AW * 100) + '%;width:' + (240 / AW * 100) + '%') +
        '<div class="tx lv" style="' + PX(196, 124, 290, 162) + '"><span data-v="lv"></span></div>' +
        '<div class="xp" style="' + PX(290, 127, 428, 159) + '"><i data-v="xpbar"></i></div>' +
        num('coins', 1544, 76, 150) + num('gems', 1544, 160, 150) +
        '<div class="obtn" style="' + PC(1113, 566, 110, 96) + '">🌍</div>' + tx('t-ob', 1113, 630, 230, 56, '<span>أونلاين</span>') + '<span class="obadge" data-v="obadge" style="' + PC(1218, 566, 44, 44) + '"></span>' +
        '<button class="gearb" data-act="settings" aria-label="الإعدادات" style="' + PC(1236, 78, 92, 92) + '"><img alt="" src="art/L/gear.png"></button>') +
      wrap('game',
        num('coins', 1546, 63, 130) + num('gems', 1546, 143, 130) +
        '<img class="mcimg" alt="" style="' + PX(160, 352, 838, 812) + '">' +
        '<img class="gtbg" alt="" src="art/L/game_title_bg.png" style="' + PX(1080, 312, 1372, 420) + '">' +
        '<div class="gtitle" data-v="mtitle" style="' + PX(1078, 318, 1374, 412) + '"></div>' +
        '<div class="mdots" style="' + PX(400, 840, 592, 874) + '"></div>' +
        tx('t-w', 1226, 452, 470, 46, '<span data-v="mdesc">ارم النعال وتفادَ الضربات!</span>') +
        '<div class="ico" data-v="s1i" style="' + PC(1022, 548, 48, 48) + '">' + HEART_SVG + '</div>' + tx('t-l', 1022, 592, 150, 34, '<span data-v="s1l">القلوب</span>') + tx('t-v', 1022, 634, 150, 50, '<span data-v="s1v">3</span>') +
        tx('t-v2', 1432, 634, 190, 50, '<span data-v="goal" style="font-size:calc(var(--u)*27)">آخر لاعب يبقى</span>')) +
      wrap('room',
        num('coins', 1550, 52, 130) + num('gems', 1550, 134, 130) +
        tx('t-name', 405, 848, 140, 54, '<span data-v="name"></span>') +
        tx('t-n', 853, 552, 70, 54, '<span data-v="players"></span>') +
        '<div class="ico" data-v="s1i" style="' + PC(1128, 436, 54, 54) + '">' + HEART_SVG + '</div>' + tx('t-l', 1128, 486, 150, 34, '<span data-v="s1l">القلوب</span>') + tx('t-n', 1128, 552, 160, 54, '<span data-v="s1v">3</span>') +
        tx('t-v2', 1400, 552, 230, 50, '<span data-v="goal">آخر لاعب يبقى</span>')) +
      wrap('match',
        '<img class="lring" alt="" src="art/L/ring.png" style="' + PC(358, 516, 240, 240) + '">' +
        '<img class="lsan" alt="" src="art/L/sandal.png" style="' + PC(358, 527, 114, 88) + '">' +
        tx('cnt', 452, 659, 120, 54, '<span data-v="cnt"></span>') +
        '<div class="localnote" style="' + PX(790, 668, 1440, 706) + '">وضع تجريبي محلي · البوتات ليسوا لاعبين حقيقيين</div>' +
        '<div class="slots"></div>' +
        '<button class="pill" data-act="cancel" style="' + PX(40, 868, 200, 918) + '">إلغاء</button>') +
      '<div class="mmodal"><div class="mcard panel"></div></div><div class="mtoast"></div><div id="mfade"></div>';
    root.appendChild(m);
    const rp = document.createElement('div'); rp.className = 'rotate-p';
    rp.innerHTML = '<div class="ph"></div><div class="t">أدر هاتفك</div><div class="s">Rotate to portrait</div><div class="s">القائمة تُعرض بالوضع العمودي</div>';
    document.body.appendChild(rp);
    const rl = document.createElement('div'); rl.className = 'rotate-l'; rl.innerHTML = '<div class="ph"></div><div class="t">يرجى تدوير الجهاز</div>'; document.body.appendChild(rl);
    this.secs = {}; [...m.querySelectorAll('.ms')].forEach(s => this.secs[s.dataset.s] = s);
    this.modal = m.querySelector('.mmodal'); this.mcard = m.querySelector('.mcard'); this.toastEl = m.querySelector('.mtoast'); this.fade = m.querySelector('#mfade');
    this.modal.addEventListener('click', e => { if (e.target === this.modal) this.closeModal(); });
    m.addEventListener('click', e => { const t = e.target.closest('[data-act]'); if (t && !t.disabled) { SR_AUDIO.init(); SR_AUDIO.sfx(t.dataset.act === 'back' || t.dataset.act === 'close' || t.dataset.act === 'cancel' ? 'back' : 'click'); this._act(t.dataset.act, t); } });
    window.addEventListener('keydown', e => { if (!this.active) return; if (e.key === 'Escape') { if (this.modal.classList.contains('on')) this.closeModal(); else if (this.screen === 'game' || this.screen === 'room') this._back(); else if (this.screen === 'match') this.cancelMatch(); } });
  }
  _esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  // ---------- actions ----------
  _act(a, el) {
    if (a === 'play') this.go('game');
    else if (a === 'back') this._back();
    else if (a === 'gstart') this.go('room');
    else if (a === 'rstart') this.startMatchmaking();
    else if (a === 'cancel') this.cancelMatch();
    else if (a === 'settings') this.openSettings();
    else if (a === 'chars') this.openChars();
    else if (a === 'board') this.openRecords('me');
    else if (a === 'shop') this.openShop('chest');
    else if (a === 'soon') this.openShop('chest');
    else if (a === 'mode-' || a === 'mode+') this._modeStep(a === 'mode+' ? -1 : 1);
    else if (a === 'char') this.openChars();
    else if (a === 'rename') { if (this.screen === 'main') this.openProfile(); else this.openName(); }
    else if (a === 'step-' || a === 'step+') this._step(a === 'step+' ? 1 : -1);
    else if (a === 'close') this.closeModal();
    else if (a === 'online') { if (window.Social && !Social.unavailable) Social.lobby.open(); else this.openOnline(); }
    else if (a === 'ocreate') this._onlineGo(n => n.create(Profile.d.name, Profile.d.mode));
    else if (a === 'oquick') this._onlineGo(n => { this._qT = performance.now(); n.quickMatch(Profile.d.name, Profile.d.mode); });
    else if (a === 'ojoin') { const c = (this.mcard.querySelector('#ocode').value || '').trim().toUpperCase(); if (c.length !== 4) return this.toast('اكتب كود من 4 حروف'); this._onlineGo(n => n.join(c, Profile.d.name)); }
    else if (a === 'oleave') { this._onlineClose(); }
    else if (a === 'obots') { const m = this.net ? this.net.roomMode : Profile.d.mode; this._onlineClose(); Profile.d.mode = m; Profile.save(); this.startMatchmaking(); }
    else if (a === 'omode-' || a === 'omode+') { const n = this.net, cur = n && n.inRoom ? n.roomMode : Profile.d.mode, i = MODE_ORDER.indexOf(cur), m = MODE_ORDER[(i + (a === 'omode+' ? 1 : -1) + 4) % 4]; if (n && n.inRoom) { if (n.isHost) n.setMode(m); } else { Profile.d.mode = m; Profile.save(); this.openOnline(); } }
    else if (a === 'ostart') this._onlineStart();
  }
  // ---------- online (friends room) ----------
  // ---------- online: quick match (random real players) + private rooms with a code ----------
  _modeRow(id, canChange) {
    const I = MODE_INFO[id] || MODE_INFO.classic;
    return '<div class="mrow" style="justify-content:center;gap:calc(var(--m)*10)">' + (canChange ? '<button class="gold" data-act="omode+" style="width:calc(var(--m)*44);height:calc(var(--m)*38);margin:0;font-size:calc(var(--m)*18)">›</button>' : '') +
      '<b style="font-size:calc(var(--m)*19);min-width:calc(var(--m)*150);text-align:center">' + I.icon + ' ' + I.name + '</b>' + (canChange ? '<button class="gold" data-act="omode-" style="width:calc(var(--m)*44);height:calc(var(--m)*38);margin:0;font-size:calc(var(--m)*18)">‹</button>' : '') + '</div>';
  }
  openOnline() {
    const n = this.net, ws = !n || n.mode !== 'room', online = n && n.online ? '<p class="mnote">🟢 متصل الحين: ' + n.online + ' لاعب</p>' : '';
    this._modal('<h2>أونلاين 🌐</h2>' + this._modeRow(Profile.d.mode, true) +
      (ws ? '<button class="gold" data-act="oquick">⚡ لعب سريع</button><p class="mnote" style="margin:0">يدوّر لك لاعبين حقيقيين بنفس الطور (2 إلى 6)</p>' : '<p class="mnote">اللعب السريع مع لاعبين عشوائيين متوفر من رابط اللعبة:<br><b style="direction:ltr;display:inline-block">' + PLAY_URL.replace('https://', '') + '</b></p>') +
      '<div class="mbtns"><button class="gold sm" data-act="ocreate">إنشاء غرفة</button></div>' +
      '<div class="mrow"><input type="text" id="ocode" maxlength="4" placeholder="كود الغرفة" autocomplete="off" spellcheck="false" style="text-transform:uppercase;direction:ltr"><button class="gold" data-act="ojoin" style="width:auto;padding:0 16px;margin:0;height:40px;font-size:18px">دخول</button></div>' +
      online + '<button class="gold sm" data-act="close" style="margin-top:6px">رجوع</button>', true);
    const i = this.mcard.querySelector('#ocode'); i.addEventListener('keydown', e => e.stopPropagation());
    this._netWake();
  }
  _netWake() {                      // connect in the background so the server wakes up and we can show who is online
    if (this.net) { if (this.net.mode === 'ws') this.net.stats(); return; }
    const n = this._mkNet(); n.connect().then(() => { if (this.net === n) { n.stats(); } }).catch(() => { if (this.net === n) this.net = null; });
  }
  _mkNet() {
    const n = this.net = new Net();
    n.on.room = () => { if (this.net !== n) return; if (n.inRoom) this._renderLobby(); else if (this.modal.classList.contains('on') && this.mcard.querySelector('[data-act=oquick],[data-act=ocreate]')) { const p = this.mcard.querySelector('.mnote:last-of-type'); this.openOnline(); } };
    n.on.error = m => this.toast(m);
    n.on.closed = () => { if (this.active && this.net === n) { this.net = null; if (n.inRoom) { this.toast('انقطع الاتصال بالسيرفر'); this.closeModal(); } } };
    n.on.start = m => { if (this.net === n) this._onlineLaunch(m.list, m.mode); };
    n.on.relay = () => { };
    return n;
  }
  _onlineClose() { clearInterval(this._lt); if (this.net) { this.net.leave(); this.net = null; } this.closeModal(); }
  _onlineGo(fn) {
    const n = this.net && (this.net.connected || this.net.mode === 'ws') ? this.net : this._mkNet();
    if (n.connected) return fn(n);
    this._modal('<h2>جاري الاتصال…</h2><p>قد يأخذ حتى دقيقة في أول مرة (السيرفر يصحى من النوم).</p><button class="gold sm" data-act="oleave">إلغاء</button>');
    n.connect(t => { const p = this.mcard.querySelector('p'); if (p) p.textContent = 'ما زال السيرفر يصحى… محاولة ' + (t + 1) + ' من 6'; })
      .then(() => { if (this.net === n) fn(n); })
      .catch(() => { if (this.net === n) { this.net = null; this._modal('<h2>تعذّر الاتصال</h2><p>ما قدرت أوصل للسيرفر. تأكد من الإنترنت وجرّب مرة ثانية.</p><button class="gold sm" data-act="close">حسنًا</button>'); } });
  }
  _renderLobby() {
    const n = this.net; if (!n || !n.inRoom || !this.active || n.inMatch) return;
    const isHost = n.isHost, I = MODE_INFO[n.roomMode] || MODE_INFO.classic;
    const names = '<div class="alist">' + n.list.map(p => '<div' + (p.id === n.id ? ' class="ok"' : '') + '><span class="ai">' + (p.id === n.host ? '👑' : '🙂') + '</span><span class="at">' + this._esc(p.name) + (p.id === n.id ? ' <small style="display:inline">(أنت)</small>' : '') + '</span>' + (p.on === false ? '<span class="ar">⚠</span>' : '') + '</div>').join('') + '</div>';
    const online = '<p class="mnote">🟢 متصل الحين: ' + (n.online || n.list.length) + ' لاعب' + (n.rtt ? ' · 📶 ' + Math.round(n.rtt) + 'ms' : '') + '</p>';
    let h;
    if (n.quick) {
      const left = n.startsAt ? Math.max(0, Math.ceil((n.startsAt - performance.now()) / 1000)) : 0, waited = (performance.now() - (this._qT || performance.now())) / 1000;
      h = '<h2>⚡ لعب سريع</h2>' + this._modeRow(n.roomMode, false) + '<p>' + (n.list.length < 2 ? 'جاري البحث عن لاعبين…' : 'تبدأ المباراة خلال ' + left + ' ث (ينتظر لاعبين أكثر)') + '</p>' + names + online +
        (n.list.length < 2 && waited > 20 ? '<p class="mnote">ما فيه أحد ثاني الحين. تقدر تكمل انتظار أو تلعب مع بوتات (محلي).</p><button class="gold sm" data-act="obots">العب مع بوتات</button>' : '') +
        '<button class="gold sm" data-act="oleave" style="margin-top:6px">إلغاء</button>';
    } else {
      h = '<h2>غرفتك</h2><p>أعطِ أصحابك هذا الكود:</p><div class="big" style="letter-spacing:8px;direction:ltr">' + n.code + '</div>' + this._modeRow(n.roomMode, isHost) + names + online +
        (isHost ? '<button class="gold sm" data-act="ostart"' + (n.list.length < 2 ? ' style="opacity:.5"' : '') + '>ابدأ المباراة</button>' : '<p>بانتظار المضيف يبدأ المباراة…</p>') +
        '<button class="gold sm" data-act="oleave" style="margin-top:6px">خروج</button>';
    }
    const st = this.mcard.scrollTop; this._modal(h, true); this.mcard.scrollTop = st;
    clearInterval(this._lt); this._lt = setInterval(() => { if (this.net === n && n.inRoom && !n.inMatch && this.modal.classList.contains('on')) { if (n.quick) this._renderLobby(); } else clearInterval(this._lt); }, 1000);
  }
  _onlineStart() {
    const n = this.net; if (!n || n.list.length < 2) return this.toast('بانتظار لاعب ثاني');
    n.start();
  }
  _onlineLaunch(list, mode) {
    const n = this.net; if (!n) return; clearInterval(this._lt); this.closeModal(); this._clearTimers();
    n.on.room = () => { };
    this.fade.classList.add('on');
    this.timers.push(setTimeout(() => { this.exit(); this.c.beginOnline(n, list, mode || n.roomMode); this.net = null; this.timers.push(setTimeout(() => this.fade.classList.remove('on'), 120)); }, 450));
  }
  // after an online match: same room (private) or a fresh quick search
  onlineReturn(n) {
    this.open('main'); this.net = n; const fresh = this._mkNet; n.on.room = () => { if (this.net === n && n.inRoom && !n.inMatch) this._renderLobby(); };
    n.on.start = m => { if (this.net === n) this._onlineLaunch(m.list, m.mode); }; n.on.closed = () => { if (this.net === n) { this.net = null; this.closeModal(); this.toast('انقطع الاتصال بالسيرفر'); } };
    n.on.relay = () => { }; n.on.left = () => { };
    if (n.quick) { const m = n.roomMode; n.inRoom = false; this._qT = performance.now(); setTimeout(() => n.quickMatch(Profile.d.name, m), 300); this._modal('<h2>⚡ لعب سريع</h2><p>جاري البحث عن لاعبين…</p><button class="gold sm" data-act="oleave">إلغاء</button>', true); }
    else this._renderLobby();
  }
  _step(d) {
    const p = Profile.d.players + d;
    if (p < 2) return this.toast('الحد الأدنى لاعبان');
    if (p > 6) return this.toast('الحد الأقصى 6 لاعبين');
    Profile.d.players = p; Profile.save(); this._sync();
  }
  _back() { if (this.screen === 'game') this.go('main'); else if (this.screen === 'room') this.go('game'); }
  toast(t) { const e = this.toastEl; e.textContent = t; e.classList.add('on'); clearTimeout(this._tt); this._tt = setTimeout(() => e.classList.remove('on'), 1700); }
  // ---------- modals ----------
  _modal(html, wide) { this.mcard.innerHTML = html; this.mcard.classList.toggle('wide', !!wide); this.mcard.scrollTop = 0; this.modal.classList.add('on'); }
  closeModal() { this.modal.classList.remove('on'); }
  openSoon(title, text) { this._modal('<h2>' + title + '</h2><div class="big">قريبًا</div><p>' + text + '</p><p>هذه الميزة غير متاحة بعد ولن تؤثر على اللعبة.</p><button class="gold" data-act="close">حسنًا</button>'); }
  openName() {
    this._modal('<h2>اسم اللاعب</h2><div class="mrow"><label>الاسم</label><input type="text" maxlength="12" value="' + this._esc(Profile.d.name) + '" autocomplete="off" spellcheck="false"></div><button class="gold" data-act="close">حفظ</button>');
    const inp = this.mcard.querySelector('input'); inp.addEventListener('input', () => this._setName(inp.value)); inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') this.closeModal(); });
  }
  _setName(v) { v = v.trim().slice(0, 12); if (!v) return; Profile.d.name = v; Profile.save(); this.c.me.name = v; if (this.c.ui) this.c.ui._hsig = ''; this._sync(); }
  // ---------- game modes carousel (art stays; title / picture / stats are live layers) ----------
  _modeStep(d) {
    const i = MODE_ORDER.indexOf(Profile.d.mode), n = MODE_ORDER.length;
    Profile.d.mode = MODE_ORDER[(i + d + n) % n]; Profile.save(); this._syncMode(true);
  }
  _syncMode(anim) {
    const id = Profile.d.mode, I = MODE_INFO[id], g = this.secs.game, alt = id !== 'classic';
    g.classList.toggle('alt', alt);
    const img = g.querySelector('.mcimg'); if (alt) img.src = 'art/L/mode_' + id + '.jpg';
    const t = g.querySelector('[data-v=mtitle]'); t.textContent = I.name; t.style.fontSize = 'calc(var(--u)*' + (I.name.length > 11 ? 50 : I.name.length > 8 ? 58 : 66) + ')';
    g.querySelector('.mdots').innerHTML = MODE_ORDER.map(k => '<i class="' + (k === id ? 'on' : '') + '"></i>').join('');
    const CLOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
    this.el.querySelectorAll('[data-v=mdesc]').forEach(e => e.textContent = I.desc);
    this.el.querySelectorAll('[data-v=s1i]').forEach(e => e.innerHTML = I.s1[0] === 'clock' ? CLOCK : HEART_SVG);
    this.el.querySelectorAll('[data-v=s1l]').forEach(e => e.textContent = I.s1[1]);
    this.el.querySelectorAll('[data-v=s1v]').forEach(e => e.textContent = I.s1[2]);
    this.el.querySelectorAll('[data-v=goal]').forEach(e => e.textContent = I.goal);
    if (anim) ['.mcimg', '.gtitle', '[data-v=mdesc]'].forEach(q => { const e = g.querySelector(q); if (!e) return; e.classList.remove('flipin'); void e.offsetWidth; e.classList.add('flipin'); });
  }
  // ---------- icons for shop / wardrobe items (drawn, so every item has a real preview) ----------
  _icon(it) {
    const k = it.cat + ':' + it.key; this._ic = this._ic || {}; if (this._ic[k]) return this._ic[k];
    const c = document.createElement('canvas'); c.width = 128; c.height = 96; const x = c.getContext('2d'), hex = n => '#' + (n >>> 0).toString(16).padStart(6, '0');
    const sandal = (skin, cx, cy, s) => { const S = SANDAL_SKINS[skin] || SANDAL_SKINS.classic; x.save(); x.translate(cx, cy); x.rotate(-0.5); x.scale(s, s);
      x.fillStyle = hex(S[0]); x.beginPath(); x.ellipse(0, 0, 18, 42, 0, 0, 7); x.fill(); x.fillStyle = hex(S[1]); x.beginPath(); x.ellipse(0, 1, 13.5, 37, 0, 0, 7); x.fill();
      if (skin === 'kuwait') { x.fillStyle = '#111'; x.fillRect(-13, 20, 26, 12); }
      x.strokeStyle = hex(S[2]); x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.arc(0, -8, 15, Math.PI * 1.05, Math.PI * 1.95); x.stroke(); x.restore(); };
    if (it.cat === 'sandal') sandal(it.key, 64, 48, 1);
    else if (it.cat === 'trail') {
      const cols = (TRAILS[it.key] || [[0.6, 0.6, 0.6]]).map(c => 'rgb(' + c.map(v => (v * 255) | 0).join(',') + ')');
      if (it.key !== 'none') for (let i = 0; i < 14; i++) { x.fillStyle = cols[i % cols.length]; x.globalAlpha = 0.25 + i / 18; x.beginPath(); x.arc(10 + i * 5.5, 70 - i * 2.6, 3 + i * 0.35, 0, 7); x.fill(); }
      x.globalAlpha = 1; sandal('classic', 100, 30, 0.55);
    } else if (it.cat === 'thobe') {
      const t = THOBE_TINT[it.key] || [0.96, 0.96, 0.97]; x.fillStyle = 'rgb(' + t.map(v => Math.min(255, (v * 0.85 + 0.12) * 255) | 0).join(',') + ')';
      x.strokeStyle = 'rgba(40,20,40,.55)'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(52, 8); x.lineTo(76, 8); x.lineTo(104, 26); x.lineTo(96, 40); x.lineTo(84, 34); x.lineTo(88, 90); x.lineTo(40, 90); x.lineTo(44, 34); x.lineTo(32, 40); x.lineTo(24, 26); x.closePath(); x.fill(); x.stroke();
      x.beginPath(); x.moveTo(64, 10); x.lineTo(64, 40); x.stroke();
    } else if (it.cat === 'acc') {
      if (it.key === 'shades') { x.fillStyle = '#121218'; x.strokeStyle = '#000'; x.lineWidth = 4; [42, 86].forEach(cx => { x.beginPath(); x.ellipse(cx, 50, 19, 14, 0, 0, 7); x.fill(); x.stroke(); }); x.beginPath(); x.moveTo(60, 46); x.quadraticCurveTo(64, 40, 68, 46); x.stroke(); x.fillStyle = 'rgba(255,255,255,.35)'; [36, 80].forEach(cx => { x.beginPath(); x.ellipse(cx, 45, 6, 3, -0.4, 0, 7); x.fill(); }); }
      else { x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 4; x.beginPath(); x.arc(64, 48, 22, 0, 7); x.moveTo(48, 64); x.lineTo(80, 32); x.stroke(); }
    }
    return (this._ic[k] = c.toDataURL());
  }
  _lookChanged() {                      // re-dress the menu hero + regenerate the portraits (avatars, wardrobe preview)
    const ms = this.ms; if (ms.hero) { Cosmetics.applyLook(ms.hero.char, Profile.d.equip); ms.art = null; this.art = null; }
    Cosmetics.applyLook(this.c.me.char, Profile.d.equip);
  }
  // ---------- shop: real local coins only, no real-money purchases ----------
  openShop(cat, fromPlus) {
    if (cat === 'chest' && this.openChestShop) return this.openChestShop();
    const CATS = [['chest', 'الصناديق'], ['sandal', 'النعال'], ['trail', 'أثر الرمية'], ['thobe', 'الدشاديش'], ['acc', 'إكسسوارات']];
    cat = cat || 'sandal'; this._shopCat = cat;
    const P = Profile.d, items = SHOP_ITEMS.filter(i => i.cat === cat);
    const card = it => { const own = Profile.owns(it.id), eq = P.equip[it.cat] === it.key;
      return '<div class="si' + (own ? ' own' : '') + (eq ? ' eq' : '') + '" data-item="' + it.id + '"><img alt="" src="' + this._icon(it) + '"><b>' + it.name + '</b>' +
        (eq ? '<span class="st">✔ مُجهّز</span>' : own ? '<span class="st">مملوك · اضغط للتجهيز</span>' : '<span class="pr' + (P.coins < it.price ? ' no' : '') + '"><i class="coin"></i>' + it.price + '</span>') + '</div>'; };
    this._modal('<div class="mhead"><h2>المتجر</h2><div class="coinp"><i></i>' + P.coins.toLocaleString('en-US') + '</div></div>' +
      '<div class="mtabs">' + CATS.map(([k, t]) => '<button data-cat="' + k + '"' + (k === cat ? ' class="on"' : '') + '>' + t + '</button>').join('') + '</div>' +
      '<div class="sgrid">' + items.map(card).join('') + '</div>' +
      '<p class="mnote">' + (fromPlus ? 'العملات تنكسب من المباريات والتحديات اليومية والإنجازات. ' : '') + 'كل الأغراض شكلية فقط وما تعطي أي أفضلية باللعب. لا يوجد شراء بفلوس حقيقية.</p>' +
      '<button class="gold sm" data-act="close">رجوع</button>', true);
    const c = this.mcard;
    c.querySelectorAll('[data-cat]').forEach(b => b.addEventListener('click', () => { SR_AUDIO.sfx('click'); this.openShop(b.dataset.cat); }));
    c.querySelectorAll('[data-item]').forEach(el => el.addEventListener('click', () => {
      const it = SHOP_ITEMS.find(x => x.id === el.dataset.item);
      if (Profile.owns(it.id)) { Profile.equip(it); SR_AUDIO.sfx('click'); this._lookChanged(); this.openShop(cat); return; }
      const r = Profile.buy(it.id);
      if (r.ok) { SR_AUDIO.sfx('coin'); this.toast('تم الشراء: ' + it.name); (r.news || []).forEach((n, i) => setTimeout(() => this.toast(n), 1800 * (i + 1))); this._lookChanged(); this._sync(); this.openShop(cat); }
      else { SR_AUDIO.sfx('back'); this.toast('تحتاج ' + r.need + ' عملة زيادة — العب واكسب!'); }
    }));
  }
  // ---------- wardrobe (الشخصيات): live 3D portrait + owned looks ----------
  openChars() {
    const P = Profile.d, a = this.ms.art, CATS = [['thobe', 'الدشداشة'], ['acc', 'إكسسوار'], ['sandal', 'النعال'], ['trail', 'الأثر']];
    const own = SHOP_ITEMS.filter(i => Profile.owns(i.id));
    this._modal('<h2>الشخصية</h2><div class="wrow"><div class="wpic">' + (a ? '<img alt="" src="' + a.body + '">' : '<p>جاري التجهيز…</p>') + '</div><div class="wside">' +
      '<p style="margin-top:0">شاب الدوانية · <b>' + this._esc(P.name) + '</b></p>' +
      CATS.map(([k, t]) => '<div class="mrow"><label>' + t + '</label><div class="seg">' + own.filter(i => i.cat === k).map(i => '<button data-eq="' + i.id + '"' + (P.equip[k] === i.key ? ' class="on"' : '') + '>' + i.name.replace(/^(دشداشة|نعال|النعال) /, '') + '</button>').join('') + '</div></div>').join('') +
      '</div></div><p class="mnote">شخصيات وحركات رقص جديدة تحتاج موديلات GLB إضافية (قريبًا). الأشكال الحالية تنشرى من المتجر.</p>' +
      '<div class="mbtns"><button class="gold sm" data-act="shop">المتجر</button><button class="gold sm" data-act="close">تم</button></div>', true);
    this.mcard.querySelectorAll('[data-eq]').forEach(b => b.addEventListener('click', () => { const it = SHOP_ITEMS.find(x => x.id === b.dataset.eq); Profile.equip(it); SR_AUDIO.sfx('click'); this._lookChanged(); this._waitArt(() => this.openChars()); this.openChars(); }));
  }
  _waitArt(fn) { clearInterval(this._wa); let n = 0; this._wa = setInterval(() => { if (this.ms.art || ++n > 60) { clearInterval(this._wa); if (this.modal.classList.contains('on')) fn(); } }, 100); }
  // ---------- records (الترتيب): local only, clearly labelled — no fake online leaderboard ----------
  openRecords(tab) {
    const P = Profile.d, S = P.stats, L = Profile.level(), TABS = [['me', 'سجلّي'], ['daily', 'تحديات اليوم'], ['ach', 'الإنجازات']];
    let body = '';
    if (tab === 'me') {
      const acc = S.throws ? Math.round(S.hits / S.throws * 100) : 0, md = k => S.modes[k] || { m: 0, w: 0 };
      body = '<div class="rgrid"><div><b>' + L.level + '</b><span>المستوى</span></div><div><b>' + P.matches + '</b><span>مباريات</span></div><div><b>' + P.wins + '</b><span>انتصارات</span></div>' +
        '<div><b>' + (S.hits || 0) + '</b><span>ضربات</span></div><div><b>' + acc + '%</b><span>دقة الرمي</span></div><div><b>' + (S.dodges || 0) + '</b><span>تفادي</span></div>' +
        '<div><b>' + (S.bestStreak || 0) + '</b><span>أطول سلسلة فوز</span></div><div><b>' + (S.bestGold || 0) + '</b><span>أعلى ذهب</span></div><div><b>' + (S.bestRain || 0) + 'ث</b><span>أطول صمود بالمطر</span></div></div>' +
        '<div class="alist">' + MODE_ORDER.map(k => '<div><span class="ai">' + MODE_INFO[k].icon + '</span><span class="at">' + MODE_INFO[k].name + '<small>' + md(k).m + ' مباراة</small></span><span class="ar">' + md(k).w + ' 🏆</span></div>').join('') + '</div>' +
        '<p class="mnote">هذا سجلّك على هذا الجهاز. الترتيب العالمي يحتاج حسابات أونلاين (غير متوفر بعد).</p>';
    } else if (tab === 'daily') {
      body = '<div class="alist">' + Profile.daily().map(x => '<div class="' + (x.done ? 'ok' : '') + '"><span class="ai">' + (x.done ? '✅' : '🎯') + '</span><span class="at">' + x.t + '<small>' + Math.min(x.prog, x.goal) + ' / ' + x.goal + '</small><div class="pbar"><i style="width:' + Math.min(100, x.prog / x.goal * 100) + '%"></i></div></span><span class="ar">+' + x.coins + '</span></div>').join('') + '</div><p class="mnote">تتجدد التحديات كل يوم.</p>';
    } else {
      body = '<div class="alist">' + ACHIEVEMENTS.map(a => { const ok = P.ach[a.id]; return '<div class="' + (ok ? 'ok' : '') + '"><span class="ai">' + (ok ? '🏅' : '🔒') + '</span><span class="at">' + a.t + '<small>' + a.d + '</small></span><span class="ar">+' + a.coins + '</span></div>'; }).join('') + '</div>';
    }
    this._modal('<h2>الترتيب والإنجازات</h2><div class="mtabs">' + TABS.map(([k, t]) => '<button data-tab="' + k + '"' + (k === tab ? ' class="on"' : '') + '>' + t + '</button>').join('') + '</div>' + body + '<button class="gold sm" data-act="close">رجوع</button>', true);
    this.mcard.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { SR_AUDIO.sfx('click'); this.openRecords(b.dataset.tab); }));
  }
  openProfile() {
    const P = Profile.d, L = Profile.level(), a = this.ms.art;
    this._modal('<h2>الملف الشخصي</h2><div class="wrow"><div class="wpic" style="flex-basis:calc(var(--m)*120);min-height:0">' + (a ? '<img alt="" src="' + a.head + '">' : '') + '</div><div class="wside">' +
      '<div class="mrow"><label>الاسم</label><input type="text" id="pf-name" maxlength="12" value="' + this._esc(P.name) + '" autocomplete="off" spellcheck="false"></div>' +
      '<div class="mrow"><label>المستوى ' + L.level + '<small>' + L.cur + ' / ' + L.need + ' XP</small></label><div style="flex:1;max-width:calc(var(--m)*150)"><div class="pbar"><i style="width:' + (L.frac * 100).toFixed(0) + '%"></i></div></div></div>' +
      '<div class="mrow"><label>المباريات / الفوز</label><b>' + P.matches + ' / ' + P.wins + '</b></div></div></div>' +
      '<div class="mbtns"><button class="gold sm" data-act="board">السجل</button><button class="gold sm" data-act="close">تم</button></div>', true);
    const nm = this.mcard.querySelector('#pf-name'); nm.addEventListener('input', () => this._setName(nm.value)); nm.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') this.closeModal(); });
  }
  openSettings() {
    const S = Profile.d.settings, q = S.quality, df = S.diff || 'normal';
    this._modal('<h2>الإعدادات</h2>' +
      '<div class="mrow"><label>اسم اللاعب</label><input type="text" id="st-name" maxlength="12" value="' + this._esc(Profile.d.name) + '" autocomplete="off" spellcheck="false"></div>' +
      '<div class="mrow"><label>جودة الرسوم<small>منخفضة = أسرع على الأجهزة القديمة</small></label><div class="seg" id="st-q">' + [['low', 'منخفضة'], ['medium', 'متوسطة'], ['high', 'عالية'], ['ultra', 'فائقة']].map(([k, t]) => '<button data-q="' + k + '"' + (q === k ? ' class="on"' : '') + '>' + t + '</button>').join('') + '</div></div>' +
      '<div class="mrow"><label>صعوبة البوتات</label><div class="seg" id="st-d">' + Object.keys(DIFF).map(k => '<button data-d="' + k + '"' + (df === k ? ' class="on"' : '') + '>' + DIFF[k].name + '</button>').join('') + '</div></div>' +
      '<div class="mrow"><label>الموسيقى</label><input type="range" min="0" max="100" value="' + S.music + '" id="st-mu"></div>' +
      '<div class="mrow"><label>المؤثرات الصوتية</label><input type="range" min="0" max="100" value="' + S.sfx + '" id="st-sf"></div>' +
      '<div class="mrow"><label>الاهتزاز<small>عند الإصابة (إذا الجهاز يدعمه)</small></label><button class="tg' + (S.vibrate !== false ? ' on' : '') + '" id="st-vb" aria-label="الاهتزاز"></button></div>' +
      '<div class="mrow"><label>اهتزاز الكاميرا</label><button class="tg' + (S.shake !== false ? ' on' : '') + '" id="st-sh" aria-label="اهتزاز الكاميرا"></button></div>' +
      '<div class="mrow"><label>قفل الكاميرا تلقائيًا<small>تبدأ المباراة والكاميرا مثبّتة على الخصم</small></label><button class="tg' + (S.lockPref ? ' on' : '') + '" id="st-lock" aria-label="قفل الكاميرا"></button></div>' +
      '<button class="gold sm" data-act="close">تم</button>', true);
    const c = this.mcard, nm = c.querySelector('#st-name');
    nm.addEventListener('input', () => this._setName(nm.value)); nm.addEventListener('keydown', e => e.stopPropagation());
    c.querySelectorAll('#st-q button').forEach(b => b.addEventListener('click', () => { S.quality = b.dataset.q; Profile.save(); c.querySelectorAll('#st-q button').forEach(x => x.classList.toggle('on', x === b)); try { window.__srQuality && window.__srQuality(S.quality); } catch (e) { } }));
    c.querySelectorAll('#st-d button').forEach(b => b.addEventListener('click', () => { S.diff = b.dataset.d; Profile.save(); c.querySelectorAll('#st-d button').forEach(x => x.classList.toggle('on', x === b)); }));
    const tg = (id, key, def) => { const e = c.querySelector(id); e.addEventListener('click', () => { S[key] = !(S[key] ?? def); Profile.save(); e.classList.toggle('on', S[key]); if (key === 'vibrate' && S[key]) SR_AUDIO.vibrate(40); }); };
    tg('#st-vb', 'vibrate', true); tg('#st-sh', 'shake', true); tg('#st-lock', 'lockPref', false);
    c.querySelector('#st-mu').addEventListener('input', e => { S.music = +e.target.value; Profile.save(); SR_AUDIO.applyVolumes(); });
    c.querySelector('#st-sf').addEventListener('input', e => { S.sfx = +e.target.value; Profile.save(); SR_AUDIO.applyVolumes(); });
    c.querySelector('#st-sf').addEventListener('change', () => SR_AUDIO.sfx('hit'));
  }
  // ---------- navigation ----------
  open(screen) {                                  // enter menu mode (from boot, or from the celebration's "back to home")
    const c = this.c; this.active = true; c.menuOpen = true; this._clearTimers(); this.fade.classList.remove('on');
    document.body.classList.remove('mode-game'); document.body.classList.add('mode-menu');
    this._hideGame(); try { window.__srOrient && window.__srOrient('landscape'); } catch (e) { }
    this.closeModal(); this.go(screen || 'main', true); SR_AUDIO.music('menu');
    if (this.pendingReward) { const r = this.pendingReward; this.pendingReward = null; const L = [{ t: 'coins', v: r.coins }].concat(r.gems ? [{ t: 'gems', v: r.gems }] : []); if (this.flyTo) this._holdCounters(L);
      setTimeout(() => { this.toast('+' + r.coins + ' عملة · +' + r.xp + ' XP'); if (this.flyTo) L.forEach((x, i) => setTimeout(() => this.flyTo(x.t, x.v), i * 300)); else this._sync(); }, 700); }
  }
  _hideGame() { const c = this.c; c.player.group.visible = false; c.marker.g.visible = false; c.bots.forEach(b => { b.a.group.visible = false; }); if (c.cel) c.cel.hide(); }
  go(name) {
    const prev = this.screen; this.screen = name;
    Object.keys(this.secs).forEach(k => this.secs[k].classList.toggle('on', k === name));
    document.body.classList.toggle('scr-match', name === 'match');
    this._sync();
    if (name === 'main' && this._giftButton) this._giftButton();
  }
  _sync() {
    const P = Profile.d, L = Profile.level(), m = this.el, f = n => n.toLocaleString('en-US');
    m.querySelectorAll('[data-v=name]').forEach(e => { e.textContent = P.name; });
    m.querySelectorAll('[data-v=lv]').forEach(e => { e.textContent = 'Lv.' + L.level; });
    m.querySelectorAll('[data-v=xpbar]').forEach(e => { e.style.width = 'calc((100% - var(--u)*4)*' + Math.max(0, Math.min(1, L.frac)) + ')'; });
    const D = this._disp || {}, sh = k => Math.round(D[k] != null ? D[k] : P[k]);
    m.querySelectorAll('[data-k=coins] span').forEach(e => { e.textContent = f(sh('coins')); });
    m.querySelectorAll('[data-k=gems] span').forEach(e => { e.textContent = f(sh('gems')); });
    m.querySelectorAll('[data-v=players]').forEach(e => { e.textContent = P.players; });
    this._syncMode(false);
    const ob = m.querySelector('[data-v=obadge]'); if (ob && window.Social) { const k = Social.inc.length; ob.textContent = k || ''; ob.classList.toggle('on', k > 0); }
  }
  // ---------- matchmaking (local testing mode: real bots, no fake online players) ----------
  _lockLand(on) { try { window.__srOrient && window.__srOrient(on ? 'landscape' : 'portrait'); } catch (e) { } }
  startMatchmaking() {
    const n = Profile.d.players, bots = n - 1; this._clearTimers();
    this._lockLand(true);
    this.go('match');
    const art = this.ms.art, cols = ['#e0565b', '#4aa3df', '#7bc15a', '#b27be0', '#f0a03a'];
    const sec = this.secs.match, box = sec.querySelector('.slots'), cnt = sec.querySelector('[data-v=cnt]');
    // slot centres: 6 tiles fit the lobby plate at a 151px pitch (as in the artwork); fewer players are centred, with a wider pitch
    const pitch = n <= 3 ? 210 : n === 4 ? 186 : 151, cx0 = 1117 - (n - 1) * pitch / 2;
    box.innerHTML = ''; const slots = [];
    for (let i = 0; i < n; i++) { const d = document.createElement('div'); d.className = 'sl w'; d.style.cssText = PX(cx0 + i * pitch - 67, 402, cx0 + i * pitch + 67, 550); box.appendChild(d); slots.push(d); }
    const SIL = '<div class="tile"></div>';
    const count = k => { cnt.textContent = k + '/' + n; };
    const wait = (d, i) => { d.className = 'sl w'; d.innerHTML = SIL + '<div class="nm">' + (i === 0 ? 'أنت' : 'بوت') + '</div><div class="st">جاري التجهيز…</div>'; };
    const join = (i, mine) => {
      const d = slots[i]; d.className = 'sl pop ' + (mine ? 'me' : 'ok');
      const nm = mine ? (Profile.d.name || 'أنت') : BOT_NAMES[i - 1];
      d.innerHTML = '<div class="tile"></div>' + (mine ? '<div class="ring"></div>' : '<div class="tint" style="background:' + cols[(i - 1) % cols.length] + '"></div>') +
        (art ? '<img class="av" alt="" src="' + art.head + '">' : '') + (mine ? '<img class="cr" alt="" src="art/L/crown.png">' : '') +
        '<div class="nm">' + this._esc(nm) + '</div><div class="st">' + (mine ? 'أنت · جاهز' : 'بوت · جاهز') + '</div>';
      count(i + 1);
    };
    slots.forEach(wait); count(0);
    const at = (ms, fn) => this.timers.push(setTimeout(fn, ms));
    let t = 550; at(t, () => join(0, true));
    for (let i = 1; i <= bots; i++) { t += 700 + Math.random() * 450; at(t, () => join(i, false)); }
    at(t + 1100, () => this._launch(bots));
  }
  cancelMatch() { this._clearTimers(); this.fade.classList.remove('on'); this.go('room'); }
  _clearTimers() { this.timers.forEach(clearTimeout); this.timers = []; }
  _launch(bots) {
    if (matchMedia('(orientation: portrait) and (pointer: coarse)').matches) { this.timers.push(setTimeout(() => this._launch(bots), 300)); return; }   // wait until the device is turned
    this.fade.classList.add('on');
    this.timers.push(setTimeout(() => {
      this.exit(); this.c.beginMatch(bots);
      this.timers.push(setTimeout(() => this.fade.classList.remove('on'), 120));
    }, 450));
  }
  exit() {
    this.active = false; this._clearTimers(); document.body.classList.remove('scr-match');
    document.body.classList.remove('mode-menu'); document.body.classList.add('mode-game');
    this.c.player.group.visible = true; this.ms.hero.group.visible = false; this.ms.platform.visible = false;
    if (this.ms.A) { this.ms.A.group.visible = false; this.ms.B.group.visible = false; if (this.ms.fly) { this.scene.remove(this.ms.fly.mesh); this.ms.fly = null; } }
    this.ms.key.intensity = 0; this.ms.rim.intensity = 0; this.r.domElement.style.clipPath = '';
    this.r.setScissorTest(false); this.r.setClearColor(0x000000, 1);
    try { window.__srOrient && window.__srOrient('landscape'); } catch (e) { }
  }
  // ---------- per frame: only renders the GLB portraits once (head avatar for the slots, body for the characters card) ----------
  frame(dt) {
    if (this.ms.art || !this.ms.ready) return;
    const el = this.r.domElement, pr = this.r.getPixelRatio(), W = el.clientWidth, Hh = el.clientHeight; if (W < 4 || Hh < 4) return;
    if (Math.abs(el.width - W * pr) > 2 || Math.abs(el.height - Hh * pr) > 2) return;      // renderer not resized to the portrait frame yet
    if (Math.abs(W / Hh - this.ms.aspect) > 1e-3) this.ms.setAspect(W / Hh);
    this.ms.makeArt(); this.art = this.ms.art;

  }
}
