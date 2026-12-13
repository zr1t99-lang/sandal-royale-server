/* ===== 08t coins game: 1 v 1 tournaments for coins, the vs-computer ladder, free coins, the VS intro and the coin win show =====
   - «بطولة سولو»: 5 tiers. Both players pay the entry fee, the winner gets double. Each tier has its own map (same list in server.js).
     The fee is held when the search starts and given back if the search is cancelled or never finds anybody (no fake players).
   - «ضد الكمبيوتر»: pay 10 once, then 3 stages in a row: the baby (easy), the grandma (medium), the strong uncle (hard).
     Each win pays its prize at once (10, 30, 60 = 100 in all); a loss ends the run. Random map.
   - Free coins: 5 every hour (tap the coin; it does not pile up) and 30 for an ad at any time.
   Coins live in the saved profile on the phone, like everything else in the game. ===== */
const TOURS = [
  { fee: 10, map: 'majlis', name: 'بطولة الديوانية', c1: '#d99a5b', c2: '#7a4420' },
  { fee: 30, map: 'camp', name: 'بطولة الكشتة', c1: '#e8b36a', c2: '#8a4a2a' },
  { fee: 50, map: 'harbor', name: 'بطولة البندر', c1: '#56c3e8', c2: '#14507a' },
  { fee: 75, map: 'palace', name: 'بطولة القصر', c1: '#ffd75e', c2: '#a05a08' },
  { fee: 100, map: 'arena', name: 'بطولة الحلبة', c1: '#ff6a4a', c2: '#6a0d18' }
];
const LADDER_FEE = 10;
const LADDER = [
  { look: BOT_LOOKS[2], tag: 'البيبي', diff: 'easy', lv: 'سهل', prize: 10 },
  { look: BOT_LOOKS[0], tag: 'العجوزة', diff: 'hard', lv: 'صعب', prize: 30 },
  { look: BOT_LOOKS[1], tag: 'المعضّل', diff: 'boss', lv: 'صعب جدًا', prize: 60, boss: true }
];
const HOUR_MS = 3600e3, HOUR_COINS = 5, AD_COINS = 30, AD_SECONDS = 15;
const charPic = k => 'ui/shop/char_' + (CHARS[k] ? k : 'boy') + '.webp';
const coinImg = cls => '<img class="' + (cls || 'ci') + '" alt="" draggable="false" src="ui/coin.png">';

const TOUR_CSS = `
.sr-p2{position:absolute;z-index:5;display:flex;gap:0;direction:rtl;filter:drop-shadow(0 calc(var(--u)*8) 0 rgba(60,20,0,.55)) drop-shadow(0 calc(var(--u)*14) calc(var(--u)*18) rgba(0,0,0,.35))}
.sr-p2 button{flex:1;position:relative;border:calc(var(--u)*6) solid #3a1606;margin:0;padding:0 calc(var(--u)*10);cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--u)*2);
  background:linear-gradient(#fff3a6 0,#ffd23a 30%,#ffb514 62%,#f08a06 100%);box-shadow:inset 0 calc(var(--u)*5) 0 rgba(255,255,255,.7),inset 0 calc(var(--u)*-9) 0 rgba(170,70,0,.45);color:#fff;font-family:var(--f-display,inherit);transition:transform .12s}
.sr-p2 button:first-child{border-radius:0 calc(var(--u)*40) calc(var(--u)*40) 0;border-left-width:calc(var(--u)*3)}
.sr-p2 button:last-child{border-radius:calc(var(--u)*40) 0 0 calc(var(--u)*40);border-right-width:calc(var(--u)*3)}
.sr-p2 button:active{transform:scale(.95)}
.sr-p2 .i{font-size:calc(var(--u)*54);line-height:1;filter:drop-shadow(0 calc(var(--u)*3) 0 rgba(90,30,0,.5))}
.sr-p2 b{font-size:calc(var(--u)*46);line-height:1.05;-webkit-text-stroke:calc(var(--u)*7) #4a1a04;paint-order:stroke fill;white-space:nowrap}
.sr-p2 small{font-size:calc(var(--u)*21);font-weight:800;color:#5a2204;white-space:nowrap}
.sr-p2 button::after{content:'';position:absolute;inset:0;border-radius:inherit;background:linear-gradient(105deg,transparent 40%,rgba(255,255,255,.55) 50%,transparent 60%);background-size:250% 100%;animation:srshine 3.2s ease-in-out infinite;pointer-events:none}
.sr-p2 button:last-child::after{animation-delay:1.6s}
@keyframes srshine{0%,60%{background-position:120% 0}100%{background-position:-120% 0}}
.sr-fc{position:absolute;z-index:5;border:calc(var(--u)*4) solid #3a1606;border-radius:calc(var(--u)*26);display:flex;align-items:center;justify-content:center;gap:calc(var(--u)*8);cursor:pointer;padding:0;color:#fff;
  background:linear-gradient(#6fd4ff,#2a86d8 60%,#1a5aa8);box-shadow:inset 0 calc(var(--u)*4) 0 rgba(255,255,255,.55),0 calc(var(--u)*6) 0 rgba(20,20,60,.55);font-family:var(--f-display,inherit)}
.sr-fc.ad{background:linear-gradient(#b6f07a,#3fae3a 60%,#24782a)}
.sr-fc .ci{width:calc(var(--u)*56);height:calc(var(--u)*56);object-fit:contain}
.sr-fc b{font-size:calc(var(--u)*34);-webkit-text-stroke:calc(var(--u)*6) #1a1a3a;paint-order:stroke fill;line-height:1}
.sr-fc small{display:block;font-size:calc(var(--u)*18);font-weight:800;color:#fff;text-shadow:0 1px 0 #0008;line-height:1.1}
.sr-fc .tv{font-size:calc(var(--u)*44)}
.sr-fc.ready{animation:srbob 1.1s ease-in-out infinite}
.sr-fc.wait{filter:saturate(.35) brightness(.85)}
@keyframes srbob{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(calc(var(--u)*-6)) scale(1.05)}}
.sr-fc .dot{position:absolute;top:calc(var(--u)*-10);right:calc(var(--u)*-10);width:calc(var(--u)*30);height:calc(var(--u)*30);border-radius:50%;background:#ff3a3a;border:calc(var(--u)*3) solid #fff;font:900 calc(var(--u)*18)/calc(var(--u)*24) sans-serif;color:#fff}
.trow{display:flex;gap:calc(var(--m)*10);overflow-x:auto;padding:calc(var(--m)*6) calc(var(--m)*2) calc(var(--m)*10);scroll-snap-type:x mandatory;direction:rtl}
.tcard{flex:0 0 calc(var(--m)*150);scroll-snap-align:center;border-radius:calc(var(--m)*16);padding:calc(var(--m)*4);background:linear-gradient(var(--c1),var(--c2));box-shadow:0 calc(var(--m)*4) 0 rgba(0,0,0,.35);position:relative;text-align:center;color:#fff}
.thd{display:flex;align-items:center;gap:calc(var(--m)*6);direction:rtl}.thd h2{flex:1;margin:0;display:flex;align-items:center;justify-content:center;gap:calc(var(--m)*6)}.thd h2 img{height:1.6em}.thd .gold.sm{margin:0;padding:0 calc(var(--m)*10);height:calc(var(--m)*32);min-width:0}.thd .tbal{margin:0}
.tsub{margin:calc(var(--m)*2) 0 0;font-size:calc(var(--m)*11);opacity:.85}
.tcard .pic{height:calc(var(--m)*62);border-radius:calc(var(--m)*12);background:#2a1630 center/cover no-repeat;position:relative;overflow:hidden}
.tcard .pic span{position:absolute;bottom:calc(var(--m)*4);inset-inline:0;font-weight:900;font-size:calc(var(--m)*13);text-shadow:0 1px 3px #000}
.tcard.t3,.tcard.t4{box-shadow:0 0 calc(var(--m)*14) var(--c1),0 calc(var(--m)*4) 0 rgba(0,0,0,.35)}
.tcard.t4::before{content:'';position:absolute;inset:calc(var(--m)*-3);border-radius:inherit;background:conic-gradient(from 0deg,#ff3a2a,#ffd23a,#ff3a2a,#7a0d18,#ff3a2a);z-index:-1;animation:srspin 3s linear infinite}
@keyframes srspin{to{transform:rotate(360deg)}}
.tcard h3{margin:calc(var(--m)*6) 0 calc(var(--m)*2);font-size:calc(var(--m)*15);text-shadow:0 2px 0 rgba(0,0,0,.4)}
.tcard .fee{font-size:calc(var(--m)*12);font-weight:800;opacity:.95}
.tcard .pz{display:flex;align-items:center;justify-content:center;gap:calc(var(--m)*4);font-size:calc(var(--m)*24);font-weight:900;text-shadow:0 2px 0 rgba(0,0,0,.45);margin:calc(var(--m)*2) 0}
.tcard .pz .ci,.lcard .pz .ci,.tbal .ci,.lfoot .ci{width:1em;height:1em;object-fit:contain}
.tcard .gold{width:100%;margin:calc(var(--m)*4) 0 0;height:calc(var(--m)*36);font-size:calc(var(--m)*16)}
.tcard .gold.off{filter:grayscale(.7);opacity:.75}
.tcard .wq{position:absolute;top:calc(var(--m)*8);left:calc(var(--m)*8);background:#1a8a3a;border-radius:99px;padding:0 calc(var(--m)*6);font-size:calc(var(--m)*10);font-weight:900;z-index:2}
.tbal{display:inline-flex;align-items:center;gap:calc(var(--m)*5);background:rgba(0,0,0,.35);border-radius:99px;padding:calc(var(--m)*3) calc(var(--m)*12);font-weight:900;font-size:calc(var(--m)*16)}
.lrow{display:flex;align-items:stretch;justify-content:center;gap:calc(var(--m)*6);direction:rtl;margin:calc(var(--m)*8) 0}
.lcard{flex:1;max-width:calc(var(--m)*130);border-radius:calc(var(--m)*14);padding:calc(var(--m)*4) calc(var(--m)*4) calc(var(--m)*8);background:linear-gradient(#7d4bd0,#3a1d78);position:relative;text-align:center;color:#fff;box-shadow:0 calc(var(--m)*4) 0 rgba(0,0,0,.35)}
.lcard.s1{background:linear-gradient(#e0705a,#7a1f2a)}.lcard.s2{background:linear-gradient(#3a3a46,#121218);box-shadow:0 0 calc(var(--m)*12) #ff4a2a,0 calc(var(--m)*4) 0 rgba(0,0,0,.35)}
.lcard img.p{width:100%;height:calc(var(--m)*96);object-fit:contain;object-position:bottom;display:block;filter:drop-shadow(0 calc(var(--m)*3) 0 rgba(0,0,0,.35))}
.lcard .ltg{font-size:calc(var(--m)*16);font-weight:900}.lcard .nm{font-size:calc(var(--m)*11);opacity:.85}
.lcard .lv{display:inline-block;margin-top:calc(var(--m)*3);border-radius:99px;padding:0 calc(var(--m)*7);font-size:calc(var(--m)*11);font-weight:900;background:#2fae4a}
.lcard.s1 .lv{background:#e88a1a}.lcard.s2 .lv{background:#d8233a}
.lcard .pz{display:flex;align-items:center;justify-content:center;gap:calc(var(--m)*3);font-size:calc(var(--m)*19);font-weight:900;margin-top:calc(var(--m)*4)}
.lcard.done{filter:saturate(.5)}.lcard.done::after{content:'✔';position:absolute;top:calc(var(--m)*4);right:calc(var(--m)*6);font-size:calc(var(--m)*22);color:#7dff8a;text-shadow:0 2px 0 #000}
.lcard.cur{outline:calc(var(--m)*3) solid #ffd23a;animation:srbob 1.2s ease-in-out infinite}
.lcard.lock img.p{filter:brightness(.25)}.lcard.lock::after{content:'🔒';position:absolute;top:30%;inset-inline:0;font-size:calc(var(--m)*26)}
.larr{align-self:center;font-size:calc(var(--m)*20);color:#ffd23a}
.lfoot{display:flex;align-items:center;justify-content:center;gap:calc(var(--m)*5);font-weight:900;font-size:calc(var(--m)*15)}
.mlink{background:none;border:0;color:#ffe9a8;text-decoration:underline;font-weight:800;font-size:calc(var(--m)*13);margin-top:calc(var(--m)*6);cursor:pointer}
.e2row{display:flex;gap:calc(var(--m)*10);justify-content:center;margin:calc(var(--m)*8) 0 calc(var(--m)*4)}
.e2{flex:0 1 calc(var(--m)*170);display:flex;flex-direction:column;align-items:center;gap:calc(var(--m)*2);border-radius:calc(var(--m)*16);padding:calc(var(--m)*6) calc(var(--m)*8) calc(var(--m)*8);background:linear-gradient(#ffb43a,#c0620a);box-shadow:0 calc(var(--m)*4) 0 rgba(0,0,0,.35);color:#fff}
.e2.ad{background:linear-gradient(#a45af0,#5a1aa8)}
.e2 img{height:calc(var(--m)*58);width:auto;filter:drop-shadow(0 calc(var(--m)*3) 0 rgba(0,0,0,.3))}
.e2 b{font-size:calc(var(--m)*17);text-shadow:0 2px 0 rgba(0,0,0,.35)}.e2 small{font-size:calc(var(--m)*11);opacity:.92}
.e2>div{width:100%;margin-top:calc(var(--m)*4);min-height:calc(var(--m)*36);display:flex;align-items:center;justify-content:center}
.e2 .gold{position:static;width:100%;margin:0;height:calc(var(--m)*36);font-size:calc(var(--m)*16)}
.ecard{display:flex;align-items:center;gap:calc(var(--m)*10);border-radius:calc(var(--m)*14);padding:calc(var(--m)*8) calc(var(--m)*10);margin:calc(var(--m)*6) 0;background:linear-gradient(#3a86d8,#1a4a98);color:#fff;direction:rtl;text-align:start}
.ecard.ad{background:linear-gradient(#3fae3a,#1a6a2a)}
.ecard .ci,.ecard .tv{width:calc(var(--m)*44);height:calc(var(--m)*44);font-size:calc(var(--m)*36);flex:none;object-fit:contain;text-align:center;line-height:1}
.ecard .tx{flex:1}.ecard b{font-size:calc(var(--m)*17)}.ecard small{display:block;font-size:calc(var(--m)*12);opacity:.9}
.ecard .gold{width:auto;padding:0 calc(var(--m)*14);margin:0;height:calc(var(--m)*38);font-size:calc(var(--m)*16)}
.adbox{height:calc(var(--m)*170);border-radius:calc(var(--m)*14);background:radial-gradient(circle at 50% 35%,#ffcf5a,#e0621a 55%,#5a1630);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;text-shadow:0 2px 0 #0008;position:relative;overflow:hidden}
.adbox b{font-size:calc(var(--m)*30)}.adbox span{font-weight:800}
.adbox .sn{font-size:calc(var(--m)*54);animation:srflip 1.2s ease-in-out infinite}
@keyframes srflip{0%,100%{transform:rotate(-15deg)}50%{transform:rotate(15deg) translateY(calc(var(--m)*-6))}}
.adbar{height:calc(var(--m)*8);background:rgba(0,0,0,.35);border-radius:99px;overflow:hidden;margin:calc(var(--m)*8) 0}.adbar i{display:block;height:100%;width:0;background:#ffd23a}
#sr-vs{direction:rtl;position:fixed;inset:0;z-index:300;pointer-events:none;overflow:hidden;opacity:0;font-family:var(--f-display,system-ui,sans-serif)}
#sr-vs.on{opacity:1}#sr-vs.out{opacity:0;transition:opacity .35s}
#sr-vs .vh{position:absolute;top:0;bottom:0;width:58%;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding-bottom:12vh;color:#fff}
#sr-vs .vh.r{right:0;background:linear-gradient(160deg,#4ab0ff,#1a3fa8 60%,#0b1650);clip-path:polygon(14% 0,100% 0,100% 100%,0 100%)}
#sr-vs .vh.l{left:0;background:linear-gradient(200deg,#ff6a4a,#a8162a 60%,#3a0610);clip-path:polygon(0 0,100% 0,86% 100%,0 100%)}
#sr-vs .vh img{height:62vh;max-width:90%;object-fit:contain;filter:drop-shadow(0 1vh 0 rgba(0,0,0,.4));margin-bottom:-2vh}
#sr-vs .vh b{font-size:min(7vh,6vw);-webkit-text-stroke:.9vh #1a0a20;paint-order:stroke fill;white-space:nowrap}
#sr-vs .vh small{font-size:min(3.4vh,3vw);font-weight:900;background:rgba(0,0,0,.4);border-radius:99px;padding:.3vh 1.6vh}
#sr-vs.on .vh.r{animation:vsinR .38s cubic-bezier(.2,1.4,.4,1) both}#sr-vs.on .vh.l{animation:vsinL .38s cubic-bezier(.2,1.4,.4,1) both}
@keyframes vsinR{from{transform:translateX(100%)}}@keyframes vsinL{from{transform:translateX(-100%)}}
#sr-vs .vsx{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);font-size:min(24vh,20vw);font-weight:900;font-style:italic;color:#ffe14a;-webkit-text-stroke:1.2vh #4a1a04;paint-order:stroke fill;text-shadow:0 1.2vh 0 #4a1a04;opacity:0}
#sr-vs.on .vsx{animation:vsslam .5s .36s cubic-bezier(.2,1.6,.4,1) forwards}
@keyframes vsslam{0%{opacity:0;transform:translate(-50%,-50%) scale(4) rotate(-12deg)}100%{opacity:1;transform:translate(-50%,-50%) scale(1) rotate(-6deg)}}
#sr-vs .vfl{position:absolute;inset:0;background:#fff;opacity:0}#sr-vs.on .vfl{animation:vsfl .4s .5s ease-out}
@keyframes vsfl{0%{opacity:.85}100%{opacity:0}}
#sr-vs.on .shk{animation:vsshk .35s .5s}@keyframes vsshk{0%,100%{transform:none}20%{transform:translate(1.2vh,-.8vh)}40%{transform:translate(-1vh,.9vh)}60%{transform:translate(.8vh,.6vh)}80%{transform:translate(-.6vh,-.5vh)}}
#sr-vs .vbar{position:absolute;left:50%;bottom:3vh;transform:translateX(-50%);background:rgba(10,6,20,.78);border:.4vh solid #ffd23a;border-radius:99px;padding:.8vh 3vh;color:#fff;font-weight:900;font-size:min(3.6vh,3.2vw);white-space:nowrap;display:flex;align-items:center;gap:1.2vh;opacity:0}
#sr-vs .vbar .ci{height:1.2em;width:1.2em}
#sr-vs.on .vbar{animation:vsbar .4s .8s ease-out forwards}@keyframes vsbar{from{opacity:0;transform:translate(-50%,3vh)}to{opacity:1;transform:translate(-50%,0)}}
#sr-cw{direction:rtl;position:fixed;inset:0;z-index:310;display:none;align-items:center;justify-content:center;flex-direction:column;pointer-events:auto;background:radial-gradient(circle at 50% 45%,rgba(60,20,0,.35),rgba(10,4,20,.82));font-family:var(--f-display,system-ui,sans-serif);overflow:hidden}
#sr-cw.on{display:flex;animation:cwin .3s ease-out}@keyframes cwin{from{opacity:0}}
#sr-cw.out{opacity:0;transition:opacity .4s}
#sr-cw .rays{position:absolute;left:50%;top:45%;width:170vmax;height:170vmax;margin:-85vmax 0 0 -85vmax;background:repeating-conic-gradient(rgba(255,215,90,.32) 0 9deg,rgba(255,215,90,0) 9deg 22deg);animation:srspin 9s linear infinite;-webkit-mask:radial-gradient(circle,#000 10%,transparent 55%);mask:radial-gradient(circle,#000 10%,transparent 55%)}
#sr-cw .ttl{position:relative;font-size:min(9vh,8vw);font-weight:900;color:#fff;-webkit-text-stroke:1vh #6a2a04;paint-order:stroke fill;animation:cwpop .55s cubic-bezier(.2,1.7,.4,1) both}
#sr-cw .big{position:relative;width:min(30vh,26vw);height:min(30vh,26vw);animation:cwcoin 1s cubic-bezier(.2,1.6,.4,1) both,cwfloat 2s 1s ease-in-out infinite;filter:drop-shadow(0 0 4vh rgba(255,210,60,.9))}
#sr-cw .amt{position:relative;display:flex;align-items:center;gap:1.4vh;font-size:min(14vh,12vw);font-weight:900;color:#ffe14a;-webkit-text-stroke:1.3vh #5a2204;paint-order:stroke fill;text-shadow:0 1.2vh 0 #5a2204;line-height:1;animation:cwpop .5s .35s cubic-bezier(.2,1.7,.4,1) both}
#sr-cw .sub{position:relative;margin-top:1.6vh;color:#ffe9b8;font-weight:900;font-size:min(3.8vh,3.4vw);text-shadow:0 2px 0 #000a;animation:cwpop .4s .6s both}
#sr-cw .tap{position:relative;margin-top:2.6vh;color:#fff;opacity:.7;font-size:min(2.8vh,2.6vw);font-weight:800;animation:cwpop .4s 1.6s both}
#sr-cw .fc{position:absolute;left:0;top:0;width:6vh;height:6vh;pointer-events:none;will-change:transform}
#sr-cw .cf{position:absolute;left:0;top:0;width:1.4vh;height:2.2vh;pointer-events:none;will-change:transform}
@keyframes cwpop{from{opacity:0;transform:scale(.3)}}@keyframes cwcoin{from{transform:scale(0) rotateY(720deg)}}@keyframes cwfloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-1.6vh)}}
`.replace(/\{(-?[\d.]+)\}/g, (m, n) => 'calc(var(--m)*' + n + ')');

const Tour = {
  _init: false,
  d() { const d = Profile.d; if (d.hourAt == null) d.hourAt = 0; return d; },
  init(menu) {
    if (this._init) return; this._init = true; this.menu = menu;
    const s = document.createElement('style'); s.textContent = TOUR_CSS; document.head.appendChild(s);
    const d = this.d();
    // a search that never started (app closed while searching): give the fee back. A ladder match left by closing the app counts as lost.
    if (d.tourHold && !d.tourHold.started) { d.coins += d.tourHold.fee; d.tourHold = null; Profile.save(); setTimeout(() => menu.toast('رجعنا لك عملات البطولة اللي ما بدت'), 1500); }
    else if (d.tourHold) { d.tourHold = null; Profile.save(); }
    if (d.ladder && d.ladder.inMatch) { d.ladder = null; Profile.save(); }
    const vs = this.vs = document.createElement('div'); vs.id = 'sr-vs'; document.body.appendChild(vs);
    const cw = this.cw = document.createElement('div'); cw.id = 'sr-cw'; document.body.appendChild(cw);
    cw.addEventListener('pointerdown', e => { e.stopPropagation(); if (this._cwT0 && performance.now() - this._cwT0 > 900) this._cwClose(); });
    // the old "free play" path (modes carousel) is training only: no ladder/tournament state
    const sm = MenuController.prototype.startMatchmaking; MenuController.prototype.startMatchmaking = function () { this.c.ctx = null; window.__srDiff = null; return sm.apply(this, arguments); };
    // leaving a ladder match before it ends counts as a loss (no free retries)
    const btm = Combat.prototype.backToMenu; Combat.prototype.backToMenu = function () { const x = this.ctx; if (x && x.kind === 'ladder' && this.phase !== 'over' && Profile.d.ladder) { Profile.d.ladder = null; Profile.save(); } return btm.apply(this, arguments); };
    setInterval(() => this._tick(), 1000);
  },
  // ---------- main screen: two yellow buttons in place of the painted «العب», and the two free-coin buttons ----------
  mainButtons(menu) {
    this.init(menu);
    const art = menu.secs.main.querySelector('.art'); if (art.querySelector('.sr-p2')) return this._tick();
    const p = document.createElement('div'); p.className = 'sr-p2'; p.style.cssText = PX(990, 334, 1525, 532);
    p.innerHTML = '<button data-act="solo" aria-label="بطولة سولو"><span class="i">🏆</span><b>بطولة سولو</b><small>1 ضد 1 · الفايز ياخذ الضعف</small></button>' +
      '<button data-act="cpu" aria-label="ضد الكمبيوتر"><span class="i">🤖</span><b>ضد الكمبيوتر</b><small>3 مراحل · لين 100</small></button>';
    art.appendChild(p);
    const h = document.createElement('button'); h.className = 'sr-fc hour'; h.dataset.act = 'hour'; h.style.cssText = PC(150, 590, 236, 112);
    const a = document.createElement('button'); a.className = 'sr-fc ad'; a.dataset.act = 'ad'; a.style.cssText = PC(150, 722, 236, 112);
    a.innerHTML = '<span class="tv">📺</span><span><b>+' + AD_COINS + '</b><small>شاهد إعلان</small></span>';
    art.appendChild(h); art.appendChild(a); this._tick();
  },
  hourReady() { return Date.now() - (this.d().hourAt || 0) >= HOUR_MS; },
  _tick() {
    const m = this.menu; if (!m || !m.secs) return; const h = m.secs.main.querySelector('.sr-fc.hour'); if (!h) return;
    const ready = this.hourReady(); h.classList.toggle('ready', ready); h.classList.toggle('wait', !ready);
    let txt; if (ready) txt = '<b>+' + HOUR_COINS + '</b><small>خذ عملاتك!</small>'; else { const s = Math.ceil((HOUR_MS - (Date.now() - this.d().hourAt)) / 1000); txt = '<b>' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + '</b><small>العملة الجاية</small>'; }
    const html = coinImg() + '<span>' + txt + '</span>' + (ready ? '<span class="dot">!</span>' : ''); if (h._h !== html) { h._h = html; h.innerHTML = html; }
    const e = m.mcard && m.modal.classList.contains('on') && m.mcard.querySelector('[data-v=hourst]'); if (e) e.innerHTML = this._hourBtn();
  },
  _hourBtn() { if (this.hourReady()) return '<button class="gold" data-act="hour">خذ <bdi dir="ltr">+' + HOUR_COINS + '</bdi></button>'; const s = Math.ceil((HOUR_MS - (Date.now() - this.d().hourAt)) / 1000); return '<b style="font-size:calc(var(--m)*18)">⏳ ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + '</b>'; },
  claimHour(menu, el) {
    if (!this.hourReady()) { menu.toast('العملات الجاية بعد شوي ⏳'); return; }
    const d = this.d(); d.coins += HOUR_COINS; d.hourAt = Date.now(); Profile.save(); SR_AUDIO.sfx('coin');
    this._fly(menu, HOUR_COINS, el); this._tick();
  },
  _fly(menu, v, el) {
    if (menu.flyTo && menu.active) { menu._holdCounters([{ t: 'coins', v }]); const r = el && el.getBoundingClientRect ? el.getBoundingClientRect() : null; menu.flyTo('coins', v, r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : undefined); }
    else menu._sync();
  },
  openEarn(menu) {
    menu._modal('<h2>عملات مجانية</h2><div class="tbal">رصيدك ' + coinImg() + ' ' + Profile.d.coins + '</div><div class="e2row">' +
      '<div class="e2 hr"><img alt="" src="ui/menu/ic_clock.webp"><b>كل ساعة <bdi dir="ltr">+' + HOUR_COINS + '</bdi></b><small>ما تتجمّع، فلا تنساها!</small><div data-v="hourst">' + this._hourBtn() + '</div></div>' +
      '<div class="e2 ad"><img alt="" src="ui/menu/ic_ad.webp"><b>شاهد إعلان <bdi dir="ltr">+' + AD_COINS + '</bdi></b><small>بأي وقت، بدون انتظار</small><div><button class="gold" data-act="ad">شاهد ▶</button></div></div>' +
      '</div><button class="gold sm" data-act="close">رجوع</button>', true);
  },
  // Placeholder ad: the real ad network (AdMob in the iPhone app) is not set up yet, so this shows the game's own ad for 15 s.
  openAd(menu) {
    clearInterval(this._adT); let left = AD_SECONDS; const t0 = performance.now();
    menu._modal('<h2>إعلان</h2><div class="adbox"><span class="sn">🩴</span><b>ساندل رويال</b><span>ادعُ ربعك وتحدّوا بعض بالنعال!</span></div><div class="adbar"><i></i></div><p data-v="adl" style="font-weight:900">تقدر تاخذ ' + AD_COINS + ' عملة بعد ' + left + ' ث</p><button class="gold sm" data-act="adx">إلغاء</button>', true);
    const bar = menu.mcard.querySelector('.adbar i'), lab = menu.mcard.querySelector('[data-v=adl]');
    this._adT = setInterval(() => {
      if (!menu.modal.classList.contains('on') || !menu.mcard.contains(bar)) { clearInterval(this._adT); return; }
      const k = Math.min(1, (performance.now() - t0) / (AD_SECONDS * 1000)); bar.style.width = (k * 100) + '%'; left = Math.ceil(AD_SECONDS * (1 - k));
      if (k >= 1) { clearInterval(this._adT); lab.innerHTML = 'خلص الإعلان!'; const b = menu.mcard.querySelector('[data-act=adx]'); b.dataset.act = 'adok'; b.textContent = 'خذ +' + AD_COINS; b.classList.remove('sm'); }
      else lab.textContent = 'تقدر تاخذ ' + AD_COINS + ' عملة بعد ' + left + ' ث';
    }, 200);
  },
  // ---------- menu actions (called first by MenuController._act) ----------
  act(menu, a, el) {
    if (a === 'solo') this.openTours(menu);
    else if (a === 'cpu') this.openLadder(menu);
    else if (a === 'earn') this.openEarn(menu);
    else if (a === 'hour') this.claimHour(menu, el);
    else if (a === 'ad') this.openAd(menu);
    else if (a === 'adx') { clearInterval(this._adT); menu.closeModal(); }
    else if (a === 'adok') { const d = this.d(); d.coins += AD_COINS; Profile.save(); menu.closeModal(); SR_AUDIO.sfx('coin'); this._fly(menu, AD_COINS, menu.secs.main.querySelector('.sr-fc.ad')); }
    else if (a === 'tjoin') this.joinTour(menu, +el.dataset.t);
    else if (a === 'tcancel') this.cancelTour(menu);
    else if (a === 'lstart') this.startLadder(menu);
    else if (a === 'lcont') this.runStage(menu, this.d().ladder.stage);
    else if (a === 'lquit') { this.d().ladder = null; Profile.save(); this.openLadder(menu); }
    else if (a === 'practice') { menu.closeModal(); menu.go('game'); }
    else return false;
    return true;
  },
  // ---------- «بطولة سولو» ----------
  openTours(menu) {
    const c = Profile.d.coins, q = (menu._tq || []);
    const card = (T, i) => { const M = MAP_INFO[T.map] || {}, ok = c >= T.fee;
      return '<div class="tcard t' + i + '" style="--c1:' + T.c1 + ';--c2:' + T.c2 + '"><div class="pic" style="background-image:url(' + (M.pic || '') + ')"><span>📍 ' + (M.name || '') + '</span></div>' + (q[i] ? '<span class="wq">🟢 ' + q[i] + ' ينتظر</span>' : '') +
        '<h3>' + T.name + '</h3><div class="fee">الدخولية ' + T.fee + '</div><div class="pz">' + coinImg() + (T.fee * 2) + '</div>' +
        '<button class="gold' + (ok ? '' : ' off') + '" data-act="tjoin" data-t="' + i + '">' + (ok ? 'العب' : '🔒 تحتاج ' + (T.fee - c)) + '</button></div>'; };
    menu._modal('<div class="thd"><button class="gold sm" data-act="close">رجوع</button><h2><img alt="" src="ui/menu/ic_cup.webp"> أونلاين</h2><div class="tbal">' + coinImg() + ' ' + c + '</div><button class="gold sm" data-act="earn">+ عملات</button><button class="gold sm" data-act="friends">👥</button></div><p class="tsub">1 ضد 1 مع لاعب حقيقي · كل واحد يدفع الدخولية والفايز ياخذ الضعف</p>' +
      '<div class="trow">' + TOURS.map(card).join('') + '</div>', true);
    // who is searching right now (server stats), shown on the cards
    if (!menu._tqAsk) { menu._tqAsk = true; const n = new Net(); n.on.room = m => { if (m && m.tour) { menu._tq = m.tour; if (menu.mcard.querySelector('.trow')) { const st = menu.mcard.querySelector('.trow').scrollLeft; this.openTours(menu); menu.mcard.querySelector('.trow').scrollLeft = st; } } n.leave(); }; n.connect().then(() => n.stats()).catch(() => { }).finally(() => setTimeout(() => { menu._tqAsk = false; }, 20000)); }
  },
  joinTour(menu, i) {
    const T = TOURS[i], d = this.d(); if (!T) return;
    if (d.coins < T.fee) { menu.toast('تحتاج ' + (T.fee - d.coins) + ' عملة زيادة'); this.openEarn(menu); return; }
    d.coins -= T.fee; d.tourHold = { tier: i, fee: T.fee, started: false }; Profile.save(); menu._sync();
    const n = this.tn = new Net(); this._tier = i; this._tT = performance.now();
    n.on.error = m => menu.toast(m);
    n.on.room = () => this._renderSearch(menu);
    n.on.closed = () => { if (this.tn === n && !(d.tourHold && d.tourHold.started)) { this.cancelTour(menu, 'انقطع الاتصال، رجعنا لك العملات'); } };
    n.on.start = m => this._tourStart(menu, n, m, i);
    n.on.relay = () => { };
    menu._modal('<h2>جاري الاتصال…</h2><p>قد يأخذ حتى دقيقة في أول مرة (السيرفر يصحى من النوم).</p><button class="gold sm" data-act="tcancel">إلغاء</button>');
    n.connect(t => { const p = menu.mcard.querySelector('p'); if (p && this.tn === n) p.textContent = 'ما زال السيرفر يصحى… محاولة ' + (t + 1) + ' من 6'; })
      .then(() => { if (this.tn !== n) return; n.tourMatch(i); this._renderSearch(menu); clearInterval(this._sT); this._sT = setInterval(() => { if (this.tn === n && !n.started && menu.modal.classList.contains('on')) this._renderSearch(menu); else clearInterval(this._sT); }, 1000); })
      .catch(() => { if (this.tn === n) this.cancelTour(menu, 'ما قدرت أوصل للسيرفر، رجعنا لك العملات'); });
  },
  _renderSearch(menu) {
    const n = this.tn, T = TOURS[this._tier]; if (!n || n.started) return;
    const s = Math.floor((performance.now() - this._tT) / 1000), other = n.list && n.list.find(p => p.id !== n.id);
    const h = '<h2>⚔️ ' + T.name + '</h2><div class="tbal">الجائزة ' + coinImg() + ' ' + (T.fee * 2) + '</div>' +
      '<p>' + (other ? 'لقينا خصم: <b>' + menu._esc(other.name) + '</b>! تبدأ الحين…' : 'نبحث لك عن خصم… ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')) + '</p>' +
      (s > 25 && !other ? '<p class="mnote">ما فيه أحد يدوّر بهالبطولة الحين. تقدر تكمل انتظار، أو تلغي وترجع لك عملاتك كاملة.</p>' : '') +
      '<button class="gold sm" data-act="tcancel">إلغاء وترجيع ' + T.fee + ' عملة</button>';
    menu._modal(h);
  },
  cancelTour(menu, msg) {
    clearInterval(this._sT); const n = this.tn; this.tn = null; const d = this.d();
    if (n && n.started) return;
    if (n) { try { n.leave(); } catch (e) { } }
    if (d.tourHold && !d.tourHold.started) { d.coins += d.tourHold.fee; d.tourHold = null; Profile.save(); menu._sync(); }
    menu.closeModal(); if (msg) menu.toast(msg);
  },
  _tourStart(menu, n, m, i) {
    if (this.tn !== n) return; clearInterval(this._sT); this.tn = null;
    const d = this.d(); if (d.tourHold) { d.tourHold.started = true; Profile.save(); }
    const T = TOURS[i], foe = (m.list || []).find(p => p.id !== n.id) || { name: 'خصم' }, fl = (n.list || []).find(p => p.id === foe.id), look = (fl && fl.look) || {};
    menu.closeModal(); menu._clearTimers(); n.on.room = () => { };
    this.playVS({ me: Profile.d.equip.char, meName: Profile.d.name, foe: look.char || 'boy', foeName: foe.name, foeSub: 'لاعب حقيقي', place: (MAP_INFO[m.map] || {}).name || '', prize: T.fee * 2 }, () => {
      menu.exit(); this.menu.c.beginOnline(n, m.list, 'classic'); this.menu.c.ctx = { kind: 'tour', tier: i }; menu.net = null;
    });
  },
  // ---------- «ضد الكمبيوتر» ladder ----------
  openLadder(menu) {
    const d = this.d(), L = d.ladder, st = L ? L.stage : -1, c = d.coins;
    const card = (S, i) => { const cls = 's' + i + (L ? (i < st ? ' done' : i === st ? ' cur' : ' lock') : '');
      return '<div class="lcard ' + cls + '"><img class="p" alt="" src="' + charPic(S.look.char) + '"><div class="ltg">' + S.tag + '</div><div class="nm">' + CHARS[S.look.char].name + '</div><span class="lv">' + S.lv + '</span><div class="pz">+' + S.prize + coinImg() + '</div></div>'; };
    const row = LADDER.map(card).reduce((a, h, i) => a + (i ? '<span class="larr">‹</span>' : '') + h, '');
    let foot, btns;
    if (L) { foot = 'ربحت لين الحين ' + coinImg() + ' ' + (L.won || 0) + ' · المرحلة ' + (st + 1) + ' من 3'; btns = '<button class="gold" data-act="lcont">كمّل ▶</button><button class="mlink" data-act="lquit">انسحب من التحدي</button>'; }
    else { foot = 'الدخولية ' + LADDER_FEE + ' · اربح الثلاث وتاخذ ' + coinImg() + ' 100'; btns = '<button class="gold' + (c >= LADDER_FEE ? '' : ' off') + '" data-act="lstart">' + (c >= LADDER_FEE ? 'ابدأ التحدي ▶' : '🔒 تحتاج ' + (LADDER_FEE - c) + ' عملة') + '</button>'; }
    menu._modal('<h2>🤖 ضد الكمبيوتر</h2><p style="margin:0">3 مراحل ورا بعض. كل ما فزت تاخذ جائزة المرحلة، وإذا خسرت ينتهي التحدي.</p><div class="lrow">' + row + '</div><div class="lfoot">' + foot + '</div>' + btns +
      '<div class="mbtns"><button class="gold sm" data-act="close">رجوع</button></div><button class="mlink" data-act="practice">تدريب مجاني بالأطوار الثانية (بدون جوائز)</button>', true);
  },
  startLadder(menu) {
    const d = this.d(); if (d.ladder) return this.runStage(menu, d.ladder.stage);
    if (d.coins < LADDER_FEE) { menu.toast('تحتاج ' + (LADDER_FEE - d.coins) + ' عملة زيادة'); this.openEarn(menu); return; }
    d.coins -= LADDER_FEE; d.ladder = { stage: 0, won: 0 }; Profile.save(); menu._sync(); this.runStage(menu, 0);
  },
  // from the menu (menu open) or straight from the win screen of the previous stage
  runStage(menu, s) {
    const S = LADDER[s], c = this.menu.c, mapId = Maps.resolve('random'); if (!S) return;
    c.nextMap = mapId; setTimeout(() => Maps.ensure(mapId), 400);
    if (menu) { menu.closeModal(); menu._clearTimers(); }
    this.playVS({ me: Profile.d.equip.char, meName: Profile.d.name, foe: S.look.char, foeName: CHARS[S.look.char].name, foeSub: S.tag + ' · ' + S.lv, place: (MAP_INFO[mapId] || {}).name || '', prize: S.prize, stage: s }, () => {
      if (c.menuOpen || (this.menu && this.menu.active)) this.menu.exit(); else c.ui._hideCele();
      const m0 = Profile.d.mode; Profile.d.mode = 'classic'; window.__srDiff = S.diff;
      c.beginMatch(1); Profile.d.mode = m0;
      const b = c.bots[0]; b.f.name = CHARS[S.look.char].name; b.f.cos = Cosmetics.look(S.look); Cosmetics.applyLook(b.a.character, b.f.cos); c.ui._hsig = '';
      c.ctx = { kind: 'ladder', stage: s }; window.__srDiff = S.diff;
      const d = this.d(); if (d.ladder) { d.ladder.inMatch = true; Profile.save(); }
    });
  },
  // ---------- match end (Combat.finish) ----------
  onFinish(c, won) {
    const x = c.ctx; if (!x) return; const d = this.d(); x.won = won; x.prize = 0;
    if (x.kind === 'tour') { const T = TOURS[x.tier]; if (won) { x.prize = T.fee * 2; d.coins += x.prize; } x.fee = T.fee; d.tourHold = null; }
    else if (x.kind === 'ladder') {
      const S = LADDER[x.stage]; if (!d.ladder) d.ladder = { stage: x.stage, won: 0 }; d.ladder.inMatch = false;
      if (won) { x.prize = S.prize; d.coins += S.prize; d.ladder.won = (d.ladder.won || 0) + S.prize; x.total = d.ladder.won; d.ladder.stage = x.stage + 1; if (d.ladder.stage >= LADDER.length) { x.final = true; d.ladder = null; } }
      else { x.total = d.ladder.won || 0; d.ladder = null; }
    }
    Profile.save();
  },
  rewardRow(c) {
    const x = c.ctx; if (!x) return '';
    const row = (a, b) => '<div class="r"><span>' + a + '</span><b>' + b + '</b></div>';
    if (x.kind === 'tour') return x.won ? row('جائزة البطولة 🏆', '+' + x.prize + ' عملة') : row('راحت الدخولية', '-' + x.fee + ' عملة');
    if (x.won) return row('جائزة المرحلة ' + (x.stage + 1), '+' + x.prize + ' عملة') + row('مجموع التحدي', x.total + ' عملة');
    return row('انتهى التحدي', 'ربحت ' + (x.total || 0) + ' عملة');
  },
  onCelebrate(c, won) {
    const x = c.ctx, ui = c.ui; ui.el.rep.style.display = x ? 'none' : (c.net ? 'none' : '');
    if (!x) return;
    const nb = ui.el.newb; nb.lastChild.textContent = x.kind === 'tour' ? 'بطولة ثانية' : (x.won && !x.final ? 'المرحلة ' + (x.stage + 2) + ' ▶' : 'رجوع للتحدي');
    if (x.prize > 0) setTimeout(() => { if (c.ctx === x) this.coinWin(x.prize, x.kind === 'tour' ? 'فزت بالبطولة!' : x.final ? 'بطل التحدي! 👑' : 'فزت على ' + LADDER[x.stage].tag + '!', x.final ? 'خلّصت الثلاث مراحل وجمعت ' + x.total + ' عملة' : x.kind === 'ladder' ? 'المجموع: ' + x.total + ' عملة' : TOURS[x.tier].name); }, 650);
  },
  // the big button on the win screen
  onNew(c) {
    const x = c.ctx; if (!x) return false;
    this._cwClose(true);
    if (x.kind === 'ladder' && x.won && !x.final) { this.runStage(null, x.stage + 1); return true; }
    const kind = x.kind; c.backToMenu(); setTimeout(() => { if (kind === 'tour') this.openTours(this.menu); else this.openLadder(this.menu); }, 60);
    return true;
  },
  // ---------- VS intro: ~2.6 s, then the match starts underneath while it fades ----------
  playVS(o, go) {
    const v = this.vs, side = (cls, pic, nm, sub) => '<div class="vh ' + cls + '"><img alt="" src="' + charPic(pic) + '"><b>' + this.menu._esc(nm) + '</b><small>' + sub + '</small></div>';
    v.className = ''; v.innerHTML = '<div class="shk" style="position:absolute;inset:0">' + side('r', o.me, o.meName || 'أنت', 'أنت') + side('l', o.foe, o.foeName, o.foeSub) + '<div class="vsx">VS</div></div><div class="vfl"></div>' +
      '<div class="vbar">' + (o.stage != null ? 'المرحلة ' + (o.stage + 1) + ' من 3 · ' : '') + '📍 ' + o.place + ' · الجائزة ' + coinImg() + ' ' + o.prize + '</div>';
    void v.offsetWidth; v.classList.add('on'); SR_AUDIO.sfx('whistle');
    setTimeout(() => { SR_AUDIO.sfx('hit'); Buzz && Buzz('heavy'); }, 520);
    setTimeout(() => SR_AUDIO.sfx('lead'), 900);
    const start = () => { if (matchMedia('(orientation: portrait) and (pointer: coarse)').matches && this.menu && this.menu.active) { setTimeout(start, 300); return; } try { go(); } catch (e) { console.error(e); } setTimeout(() => { v.classList.add('out'); setTimeout(() => { v.className = ''; v.innerHTML = ''; }, 400); }, 350); };
    setTimeout(start, 2300);
  },
  // ---------- coin win show (on the win screen) ----------
  coinWin(amount, title, sub) {
    const w = this.cw; cancelAnimationFrame(this._cwR);
    w.className = ''; w.innerHTML = '<div class="rays"></div><div class="ttl">' + title + '</div><img class="big" alt="" src="ui/coin_big.webp"><div class="amt">+<span>0</span></div><div class="sub">' + (sub || '') + '</div><div class="tap">دوس عشان تكمل</div>';
    void w.offsetWidth; w.classList.add('on'); this._cwT0 = performance.now(); SR_AUDIO.sfx('win');
    const num = w.querySelector('.amt span'), W = innerWidth, H = innerHeight, cx = W / 2, cy = H * 0.45, parts = [], COLS = ['#ffd23a', '#ff5a5a', '#5ad0ff', '#8aff6a', '#ff8ae0', '#fff'];
    const add = (coin, k) => { const e = document.createElement('img'); if (coin) { e.src = 'ui/coin.png'; e.className = 'fc'; } else { e.className = 'cf'; e.style.background = COLS[(Math.random() * COLS.length) | 0]; e.removeAttribute('src'); }
      const a = Math.random() * Math.PI * 2, sp = (coin ? 0.55 : 0.8) * (0.6 + Math.random()) * Math.min(W, H) / 1000;
      w.appendChild(e); parts.push({ e, x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (coin ? 0.9 : 0.6) * Math.min(W, H) / 1000, r: Math.random() * 360, vr: (Math.random() - 0.5) * 0.9, t: -k * 18, coin }); };
    for (let i = 0; i < 34; i++) add(true, i % 12); for (let i = 0; i < 60; i++) add(false, i % 8);
    const g = Math.min(W, H) / 1000 * 0.0026, dur = Math.min(1600, 500 + amount * 8); let last = performance.now(), ticks = 0;
    const step = now => {
      const dt = Math.min(40, now - last); last = now; const el = now - this._cwT0;
      const k = Math.min(1, Math.max(0, (el - 450) / dur)), val = Math.round(amount * (1 - Math.pow(1 - k, 3))); if (num.textContent !== String(val)) { num.textContent = val; if ((ticks++ % 3) === 0 && k < 1) SR_AUDIO.sfx('coin'); }
      parts.forEach(p => { p.t += dt; if (p.t < 0) { p.e.style.opacity = 0; return; } p.vy += g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.e.style.opacity = p.y > H + 60 ? 0 : 1; p.e.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px) rotate(' + p.r + 'deg)' + (p.coin ? ' scaleX(' + Math.cos(p.t / 90) + ')' : ''); });
      if (el < 6000 && w.classList.contains('on')) this._cwR = requestAnimationFrame(step); else this._cwClose();
    };
    this._cwR = requestAnimationFrame(step);
  },
  _cwClose(now) { const w = this.cw; if (!w || !w.classList.contains('on')) return; cancelAnimationFrame(this._cwR); if (now) { w.className = ''; w.innerHTML = ''; return; } w.classList.add('out'); setTimeout(() => { w.className = ''; w.innerHTML = ''; }, 420); }
};
window.Tour = Tour; window.TOURS = TOURS; window.LADDER = LADDER;
