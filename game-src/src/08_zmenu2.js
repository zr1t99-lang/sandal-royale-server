/* ===== 08zm2 main menu v2 + daily wheel + simpler «ضد الكمبيوتر» screen
   The painted buttons of art/L/main.jpg have no words on them any more (so the labels can switch language):
   - big yellow button  -> «أونلاين» = the solo tournaments, with a gold cup and a shine sweep
   - blue button        -> «ضد الكمبيوتر» with a robot
   - the other labels (الشخصيات / الترتيب / المتجر) are drawn on top
   Left column: the daily wheel (in place of the daily gift chest), the hourly coins and the ad, all in the chest's style.
   Icons: ui/menu/ic_*.webp (made with ChatGPT in the style of the painted buttons). ===== */
const MENU2_CSS = `
.m2-lbl{position:absolute;z-index:4;display:flex;align-items:center;justify-content:center;white-space:nowrap;pointer-events:none;line-height:1;color:#fff;font-family:'Baloo Bhaijaan 2','Tajawal',sans-serif;font-weight:800;paint-order:stroke fill}
.m2-lbl.y{font-size:calc(var(--u)*66);-webkit-text-stroke:calc(var(--u)*10) #5a2604;text-shadow:0 calc(var(--u)*6) 0 #5a2604}
.m2-lbl.ys{font-size:calc(var(--u)*25);font-weight:900;color:#6a2a04;-webkit-text-stroke:0;text-shadow:0 calc(var(--u)*2) 0 rgba(255,240,180,.7)}
.m2-lbl.b{font-size:calc(var(--u)*42);-webkit-text-stroke:calc(var(--u)*7) #0a2a72;text-shadow:0 calc(var(--u)*4) 0 #081d55}
.m2-lbl.p{font-size:calc(var(--u)*42);-webkit-text-stroke:calc(var(--u)*7) #3a0a6a;text-shadow:0 calc(var(--u)*4) 0 #2a0650}
.m2-ic{position:absolute;z-index:4;pointer-events:none;object-fit:contain;filter:drop-shadow(0 calc(var(--u)*6) calc(var(--u)*4) rgba(40,10,0,.45))}
.m2-ic.cup{animation:m2cup 2.6s ease-in-out infinite;transform-origin:50% 90%}
@keyframes m2cup{0%,100%{transform:rotate(0) scale(1)}10%{transform:rotate(-6deg) scale(1.06)}20%{transform:rotate(5deg) scale(1.06)}30%{transform:rotate(0) scale(1)}}
.m2-ic.bot{animation:m2bot 2.2s ease-in-out infinite}
@keyframes m2bot{0%,100%{transform:translateY(0)}50%{transform:translateY(calc(var(--u)*-6))}}
.m2-sh{position:absolute;z-index:3;overflow:hidden;pointer-events:none}
.m2-sh::after{content:'';position:absolute;top:0;bottom:0;left:0;width:60%;background:linear-gradient(105deg,transparent 15%,rgba(255,255,255,.65) 50%,transparent 85%);transform:translateX(-130%) skewX(-12deg);animation:m2sw 3.4s ease-in-out infinite}
.m2-sh.b2::after{animation-delay:1.7s;background:linear-gradient(105deg,transparent 15%,rgba(255,255,255,.45) 50%,transparent 85%)}
@keyframes m2sw{0%{transform:translateX(-130%) skewX(-12deg)}45%,100%{transform:translateX(260%) skewX(-12deg)}}
.giftb.m2-sm .gc{width:74%;margin:0 auto}
.giftb.m2-sm .gc img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.giftb.m2-sm .gl{font-size:calc(var(--u)*27)}
.giftb.m2-sm .gt{font-size:calc(var(--u)*26);color:#fff;-webkit-text-stroke:calc(var(--u)*6) #1a5a12}
.giftb.m2-sm.hour .gt{-webkit-text-stroke-color:#6a3a04}
.giftb.m2-sm.wait .gc{filter:saturate(.45) brightness(.85) drop-shadow(0 calc(var(--u)*6) calc(var(--u)*6) rgba(0,0,0,.5));animation:none}
.giftb.m2-sm.wait .gt{color:#ffe9a8;-webkit-text-stroke-color:#3a1606}
.giftb.m2-wh .gc svg{animation:m2spin 14s linear infinite}
.giftb.m2-wh.ready .gc svg{animation-duration:5s}
@keyframes m2spin{to{transform:rotate(360deg)}}
/* ---- the wheel ---- */
#sr-wh{position:fixed;inset:0;z-index:300;display:none;align-items:center;justify-content:center;direction:rtl;font-family:'Baloo Bhaijaan 2','Tajawal',sans-serif;color:#fff3df;--w:min(1vw,1.75vh);background:radial-gradient(circle at 50% 50%,#5a1a8a 0,#2a0840 55%,#12031c 100%)}
#sr-wh.on{display:flex;animation:gfIn .3s ease-out}
#sr-wh .wrap{display:flex;align-items:center;gap:calc(var(--w)*5)}
#sr-wh .side{width:calc(var(--w)*34);text-align:center}
#sr-wh h2{margin:0;font-family:'Lilita One','Baloo Bhaijaan 2',system-ui;font-weight:400;font-size:calc(var(--w)*6);color:#ffd23c;text-shadow:0 calc(var(--w)*.5) 0 #6a2a0a}
#sr-wh .odds{margin:calc(var(--w)*2) 0;display:grid;gap:calc(var(--w)*.8);font-weight:800;font-size:calc(var(--w)*2.3)}
#sr-wh .odds span{display:flex;align-items:center;justify-content:space-between;gap:calc(var(--w)*1);background:rgba(0,0,0,.3);border-radius:999px;padding:calc(var(--w)*.4) calc(var(--w)*1.8)}
#sr-wh .odds .ci{width:1.1em;height:1.1em;object-fit:contain;vertical-align:middle}
#sr-wh .odds i{font-style:normal;opacity:.75;font-size:.85em}
#sr-wh .x{position:absolute;top:calc(var(--w)*3);left:calc(var(--w)*3);width:calc(var(--w)*6);height:calc(var(--w)*6);border-radius:50%;border:calc(var(--w)*.4) solid #fff2b0;background:linear-gradient(#ff7a6a,#d02a2a);color:#fff;font-size:calc(var(--w)*3);font-weight:900;cursor:pointer;line-height:1}
#sr-wh .wheel{position:relative;width:calc(var(--w)*48);height:calc(var(--w)*48);flex:none}
#sr-wh .disc{position:absolute;inset:0;border-radius:50%;filter:drop-shadow(0 calc(var(--w)*1.4) calc(var(--w)*1.8) rgba(0,0,0,.55))}
#sr-wh .disc svg{width:100%;height:100%;display:block}
#sr-wh .ptr{position:absolute;left:50%;top:calc(var(--w)*-2.4);width:calc(var(--w)*7);height:calc(var(--w)*8.4);margin-left:calc(var(--w)*-3.5);z-index:3;transform-origin:50% 25%;filter:drop-shadow(0 calc(var(--w)*.6) calc(var(--w)*.6) rgba(0,0,0,.5))}
#sr-wh .ptr.tk{animation:m2tk .12s ease-out}
@keyframes m2tk{0%{transform:rotate(0)}40%{transform:rotate(-16deg)}100%{transform:rotate(0)}}
#sr-wh .hub{position:absolute;left:50%;top:50%;width:calc(var(--w)*14);height:calc(var(--w)*14);margin:calc(var(--w)*-7) 0 0 calc(var(--w)*-7);border-radius:50%;z-index:2;border:calc(var(--w)*.8) solid #fff2b0;background:radial-gradient(circle at 40% 30%,#fff3a0,#ffc21a 50%,#d8860a);box-shadow:0 0 0 calc(var(--w)*.6) #6a2a04,0 calc(var(--w)*.8) 0 calc(var(--w)*.6) #4a1a04;color:#5b2a05;font-family:'Lilita One','Baloo Bhaijaan 2',system-ui;font-size:calc(var(--w)*3.6);font-weight:900;cursor:pointer;display:flex;align-items:center;justify-content:center;line-height:1;text-align:center}
#sr-wh .hub.go{animation:m2hub 1s ease-in-out infinite}
@keyframes m2hub{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}}
#sr-wh .hub small{display:block;font-family:'Baloo Bhaijaan 2',system-ui;font-size:.5em}
#sr-wh .hub[disabled]{cursor:default;filter:saturate(.6)}
#sr-wh .res{min-height:calc(var(--w)*12);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--w)*1)}
#sr-wh .res b{font-size:calc(var(--w)*4.6);color:#ffd23c;text-shadow:0 calc(var(--w)*.4) 0 #6a2a0a;animation:gbRise .5s cubic-bezier(.2,1.6,.4,1) both}
#sr-wh .res img{width:calc(var(--w)*9);height:calc(var(--w)*9);object-fit:contain;animation:gbRise .5s cubic-bezier(.2,1.6,.4,1) both}
#sr-wh .gold{margin-top:calc(var(--w)*1.4);border:calc(var(--w)*.4) solid #fff2b0;border-radius:calc(var(--w)*1.8);height:calc(var(--w)*6.4);padding:0 calc(var(--w)*3.4);font:inherit;font-weight:900;font-size:calc(var(--w)*2.8);color:#5b2a05;background:linear-gradient(#ffe066,#f2a91a);box-shadow:0 calc(var(--w)*.6) 0 #a5600a;cursor:pointer}
#sr-wh canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
@media (orientation:portrait){#sr-wh .wrap{flex-direction:column}#sr-wh .wheel{width:calc(var(--w)*80);height:calc(var(--w)*80)}}
/* ---- simpler «ضد الكمبيوتر» ---- */
.l2row{display:flex;align-items:center;justify-content:center;gap:calc(var(--m)*4);direction:ltr;margin:calc(var(--m)*9) 0 calc(var(--m)*2)}
.l2c{position:relative;width:calc(var(--m)*118);border-radius:calc(var(--m)*14);padding:calc(var(--m)*4) calc(var(--m)*4) calc(var(--m)*6);background:linear-gradient(#5fc84a,#22762a);text-align:center;color:#fff;box-shadow:0 calc(var(--m)*4) 0 rgba(0,0,0,.35);direction:rtl}
.l2c.s1{background:linear-gradient(#ffb04a,#c0620a)}.l2c.s2{background:linear-gradient(#ff5a5a,#8a0d1a)}
.l2c img{width:100%;height:calc(var(--m)*32);object-fit:contain;object-position:bottom;display:block;filter:drop-shadow(0 calc(var(--m)*3) 0 rgba(0,0,0,.3))}
.l2c b{display:block;font-size:calc(var(--m)*15);line-height:1.15}
.l2c .lv{display:inline-block;border-radius:99px;padding:0 calc(var(--m)*7);font-size:calc(var(--m)*10.5);font-weight:900;background:rgba(0,0,0,.3)}
.l2c .pz{display:flex;align-items:center;justify-content:center;gap:calc(var(--m)*3);font-size:calc(var(--m)*18);font-weight:900;margin-top:calc(var(--m)*2);text-shadow:0 calc(var(--m)*1.5) 0 rgba(0,0,0,.35)}
.l2c .pz .ci,.l2fee .ci,.l2go .ci{width:1em;height:1em;object-fit:contain}
.l2c .n{position:absolute;top:calc(var(--m)*-7);left:calc(var(--m)*-7);width:calc(var(--m)*24);height:calc(var(--m)*24);border-radius:50%;background:#ffd23c;color:#5b2a05;font-weight:900;font-size:calc(var(--m)*13);display:flex;align-items:center;justify-content:center;border:calc(var(--m)*2) solid #fff2b0}
.l2c.done{filter:saturate(.35) brightness(.85)}.l2c.done .n{background:#5fe04a;color:#fff}
.l2c.cur{outline:calc(var(--m)*3) solid #ffd23a;animation:srbob 1.2s ease-in-out infinite}
.l2c.lock img{filter:brightness(.3)}
.l2a{font-size:calc(var(--m)*22);color:#ffd23a;font-weight:900}
.l2fee{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:calc(var(--m)*4) calc(var(--m)*10);font-weight:900;font-size:calc(var(--m)*13);margin-bottom:calc(var(--m)*6)}
.l2fee span{display:inline-flex;align-items:center;gap:calc(var(--m)*4);background:rgba(0,0,0,.3);border-radius:99px;padding:calc(var(--m)*2) calc(var(--m)*10)}
.l2go{display:inline-flex !important;align-items:center;justify-content:center;gap:calc(var(--m)*6);min-width:calc(var(--m)*200)}
.l2b{display:flex;align-items:center;justify-content:center;gap:calc(var(--m)*8)}.l2b .gold{margin:0}
.l2h{display:flex;align-items:center;justify-content:center;gap:calc(var(--m)*6);margin:0}.l2h img{height:1.15em;width:auto}
.l2big{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:calc(var(--m)*4) calc(var(--m)*10);margin:calc(var(--m)*6) auto 0;padding:calc(var(--m)*5) calc(var(--m)*14);border-radius:calc(var(--m)*14);background:linear-gradient(#3a1250,#24082f);border:calc(var(--m)*2) solid #ffd23a;font-weight:900;font-size:calc(var(--m)*17);width:fit-content;max-width:100%}
.l2big b{display:inline-flex;align-items:center;gap:calc(var(--m)*3);font-size:1.45em;color:#ffd23a;text-shadow:0 calc(var(--m)*2) 0 #6a2a0a}
.l2big .ci{width:1em;height:1em;object-fit:contain}
.l2big .pay b{color:#ff8a7a}.l2big .win b{color:#7dff5a}
.l2big .arr{font-size:1.4em;color:#ffd23a}
.l2c .if{margin-top:calc(var(--m)*3);font-size:calc(var(--m)*10);font-weight:800;opacity:.9}
.l2c .pz{margin-top:0 !important}
.l2c.boss{box-shadow:0 0 calc(var(--m)*12) #ff3a3a,0 calc(var(--m)*4) 0 rgba(0,0,0,.35)}
.l2c .crown{position:absolute;top:calc(var(--m)*-9);right:calc(var(--m)*-6);padding:calc(var(--m)*1) calc(var(--m)*6);border-radius:99px;background:#ffd23a;color:#6a0d0d;font-size:calc(var(--m)*10);font-weight:900;border:calc(var(--m)*1.5) solid #fff2b0;z-index:2}
body.lang-en .l2big .arr{display:inline-block;transform:scaleX(-1)}
.l2b .l2go{white-space:nowrap}
.l2pz{display:flex;align-items:stretch;justify-content:center;gap:calc(var(--m)*10);margin:calc(var(--m)*4) auto 0;direction:ltr}
.l2pz>div{display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:calc(var(--m)*12);font-weight:900;line-height:1.05;position:relative}
.l2pz small{font-size:calc(var(--m)*11);letter-spacing:.04em;text-transform:uppercase;opacity:.95}
.l2pz b{display:inline-flex;align-items:center;gap:calc(var(--m)*4);direction:ltr}
.l2pz .ci{width:.9em;height:.9em;object-fit:contain}
.l2pz .fee{padding:calc(var(--m)*4) calc(var(--m)*14);background:linear-gradient(#2b6cff,#1640b8);border:calc(var(--m)*2) solid #9cc0ff;box-shadow:0 calc(var(--m)*3) 0 #0d2468}
.l2pz .fee b{font-size:calc(var(--m)*22)}
.l2pz .prz{padding:calc(var(--m)*2) calc(var(--m)*34);background:linear-gradient(#ffe36a,#ffb41f 55%,#e08a00);color:#5a2400;border:calc(var(--m)*2.5) solid #fff3b8;box-shadow:0 calc(var(--m)*4) 0 #8a4a00,0 0 calc(var(--m)*16) rgba(255,200,40,.7);animation:l2glow 1.6s ease-in-out infinite}
.l2pz .prz b{font-size:calc(var(--m)*38);color:#fff;text-shadow:0 calc(var(--m)*2) 0 #a04a00,0 0 calc(var(--m)*4) #a04a00}
.l2pz .prz em{font-style:normal;font-size:calc(var(--m)*9);opacity:.85}
@keyframes l2glow{50%{box-shadow:0 calc(var(--m)*4) 0 #8a4a00,0 0 calc(var(--m)*26) rgba(255,220,60,.95)}}
.mmodal .mcard .l2rule{margin:calc(var(--m)*2) 0 calc(var(--m)*4)}
.mmodal .mcard .l2h{margin-bottom:calc(var(--m)*4)}
.l2rule{font-size:calc(var(--m)*10.5);opacity:.85}
.l2go small{font-size:.7em;display:inline-flex;align-items:center;gap:calc(var(--m)*2);background:rgba(90,30,0,.2);border-radius:99px;padding:0 calc(var(--m)*6)}
.mmodal .mcard.wide:has(.l2row){width:min(96vw,calc(var(--m)*560));padding-top:calc(var(--m)*6);padding-bottom:calc(var(--m)*6)}
`;
const WHEEL = [{ t: 'c', v: 10, c: '#ffcf3a' }, { t: 'g', v: 1, c: '#8a4ae0' }, { t: 'c', v: 10, c: '#ff8a3a' }, { t: 'c', v: 30, c: '#3fbe4a' }, { t: 'c', v: 10, c: '#ffcf3a' }, { t: 'i', c: '#e8283a' }, { t: 'c', v: 10, c: '#ff8a3a' }, { t: 'c', v: 30, c: '#2f8fe0' }];
const WHEEL_ODDS = [['c10', 64], ['c30', 18], ['g1', 13], ['item', 5]];      // % — skins are rare, and the dearer the skin the rarer
const dayKey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
function wheelSVG(big) {
  const N = WHEEL.length, R = 100, seg = (i) => { const a0 = (i / N) * Math.PI * 2 - Math.PI / 2, a1 = ((i + 1) / N) * Math.PI * 2 - Math.PI / 2; return 'M0,0 L' + (Math.cos(a0) * R).toFixed(2) + ',' + (Math.sin(a0) * R).toFixed(2) + ' A' + R + ',' + R + ' 0 0,1 ' + (Math.cos(a1) * R).toFixed(2) + ',' + (Math.sin(a1) * R).toFixed(2) + ' Z'; };
  let s = '<svg viewBox="-118 -118 236 236" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="whg' + (big ? 'b' : 's') + '" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>';
  s += '<circle r="116" fill="#6a2a04"/><circle r="111" fill="#ffc21a"/><circle r="104" fill="#8a4a0a"/>';
  WHEEL.forEach((w, i) => { s += '<path d="' + seg(i) + '" fill="' + w.c + '" stroke="#fff3c0" stroke-width="2"/>'; });
  s += '<circle r="100" fill="url(#whg' + (big ? 'b' : 's') + ')"/>';
  if (big) WHEEL.forEach((w, i) => { const a = ((i + 0.5) / N) * 360; const lab = w.t === 'c' ? w.v : w.t === 'g' ? '+1' : 'سكن', ic = w.t === 'c' ? '<image href="ui/coin.png" x="-12" y="-62" width="24" height="24"/>' : '<text y="-42" text-anchor="middle" font-size="22">' + (w.t === 'g' ? '💎' : '🎁') + '</text>';
    s += '<g transform="rotate(' + a + ')"><text y="-70" text-anchor="middle" font-family="Lilita One,Baloo Bhaijaan 2,sans-serif" font-size="' + (w.t === 'c' ? 26 : w.t === 'g' ? 22 : 19) + '" fill="#fff" stroke="#4a1a04" stroke-width="5" paint-order="stroke">' + lab + '</text>' + ic + '</g>'; });
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; s += '<circle class="bl' + (i % 2) + '" cx="' + (Math.cos(a) * 108).toFixed(1) + '" cy="' + (Math.sin(a) * 108).toFixed(1) + '" r="4.2" fill="#fff8d0"/>'; }
  return s + '</svg>';
}
const Wheel = {
  d() { return Profile.d; },
  ready() { return this.d().wheelDay !== dayKey(); },
  msLeft() { const n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1); return m - n; },
  _pickItem() {
    const pool = SHOP_ITEMS.filter(i => i.price > 0 && !i.cur && !Profile.owns(i.id) && !(i.cat === 'thobe' && i.char && !Profile.owns('char:' + i.char))); if (!pool.length) return null;
    const w = pool.map(i => Math.pow(i.price, -1.4)), sum = w.reduce((a, b) => a + b, 0); let r = Math.random() * sum;
    for (let k = 0; k < pool.length; k++) { r -= w[k]; if (r <= 0) return pool[k]; } return pool[pool.length - 1];
  },
  _roll() {
    let r = Math.random() * 100, k = 'c10'; for (const [n, p] of WHEEL_ODDS) { r -= p; if (r <= 0) { k = n; break; } }
    let item = null; if (k === 'item') { item = this._pickItem(); if (!item) k = 'c30'; }
    const want = k === 'c10' ? (w => w.t === 'c' && w.v === 10) : k === 'c30' ? (w => w.t === 'c' && w.v === 30) : k === 'g1' ? (w => w.t === 'g') : (w => w.t === 'i');
    const segs = WHEEL.map((w, i) => want(w) ? i : -1).filter(i => i >= 0);
    return { k, item, seg: segs[(Math.random() * segs.length) | 0] };
  },
  open(menu) {
    this.menu = menu; let e = document.getElementById('sr-wh'); if (!e) { e = document.createElement('div'); e.id = 'sr-wh'; document.body.appendChild(e); e.addEventListener('click', ev => this._click(ev)); }
    this.el = e; this.rot = this.rot || 0; const ready = this.ready();
    e.innerHTML = '<canvas></canvas><button class="x" data-w="x">✕</button><div class="wrap"><div class="wheel"><svg class="ptr" viewBox="0 0 60 72"><path d="M30 70 L6 18 A26 26 0 1 1 54 18 Z" fill="#e8283a" stroke="#fff2b0" stroke-width="5"/><circle cx="30" cy="24" r="9" fill="#ffd23c"/></svg>' +
      '<div class="disc" style="transform:rotate(' + this.rot + 'deg)">' + wheelSVG(true) + '</div><button class="hub' + (ready ? ' go' : '') + '" data-w="spin"' + (ready ? '' : ' disabled') + '>' + (ready ? 'لف!' : '⏳<small data-w-t></small>') + '</button></div>' +
      '<div class="side"><h2>🎡 عجلة الحظ</h2><div class="odds"><span>' + coinImg() + ' 10 <i>غالبًا</i></span><span>' + coinImg() + ' 30 <i>أحيانًا</i></span><span>💎 1 <i>قليل</i></span><span>🎁 سكن <i>نادر جدًا!</i></span></div>' +
      '<div class="res">' + (ready ? '<span>لفة وحدة مجانية كل يوم</span>' : '<span>لفّيت اليوم — ارجع بكرة!</span>') + '</div></div></div>';
    e.classList.add('on'); this._tmr();
  },
  _tmr() { clearInterval(this._t); const f = () => { const t = this.el && this.el.querySelector('[data-w-t]'); if (!t || !this.el.classList.contains('on')) return clearInterval(this._t); const s = Math.floor(this.msLeft() / 1000); t.textContent = Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }; f(); this._t = setInterval(f, 1000); },
  _click(ev) {
    const b = ev.target.closest('[data-w]'); if (!b) return; const a = b.dataset.w;
    if (a === 'x' || a === 'ok') { if (this.spinning) return; SR_AUDIO.sfx(a === 'x' ? 'back' : 'click'); this.close(); }
    else if (a === 'spin') this.spin();
  },
  close() {
    const e = this.el; if (!e) return; e.classList.remove('on'); e.innerHTML = ''; clearInterval(this._t); this.menu && this.menu._sync && this.menu._sync();
    if (this.menu && this.menu._giftTick) this.menu._giftTick();
    if (this._after) { const f = this._after; this._after = null; setTimeout(f, 250); }
  },
  spin() {
    if (this.spinning || !this.ready()) return; this.spinning = true; SR_AUDIO.init(); SR_AUDIO.sfx('click');
    const d = this.d(), r = this._roll(); d.wheelDay = dayKey();
    // the prize is given right away (closing the app mid-spin loses nothing); the wheel only shows it
    if (r.k === 'c10') d.coins += 10; else if (r.k === 'c30') d.coins += 30; else if (r.k === 'g1') d.gems = (d.gems || 0) + 1;
    else if (r.item) { if (!Array.isArray(d.gifts)) d.gifts = []; d.gifts.push({ gid: 'wh' + Date.now().toString(36), item: r.item.id, msg: 'طلع لك من عجلة الحظ! 🎡', from: { name: 'عجلة الحظ' }, at: Date.now() }); }
    Profile.save(); if (this.menu && this.menu._holdCounters && r.k !== 'item') this.menu._holdCounters([{ t: r.k === 'g1' ? 'gems' : 'coins', v: r.k === 'c10' ? 10 : r.k === 'c30' ? 30 : 1 }]);
    const hub = this.el.querySelector('.hub'); hub.classList.remove('go'); hub.disabled = true; hub.innerHTML = '🍀';
    const disc = this.el.querySelector('.disc'), ptr = this.el.querySelector('.ptr'), N = WHEEL.length, segA = 360 / N;
    const start = this.rot % 360, jitter = (Math.random() - 0.5) * segA * 0.6, target = start - (start % 360) + 360 * 6 + (360 - (r.seg + 0.5) * segA) + jitter;
    const T = 5200, t0 = performance.now(); let last = Math.floor(start / segA);
    const ease = k => 1 - Math.pow(1 - k, 4);
    const step = now => {
      const k = Math.min(1, (now - t0) / T), a = start + (target - start) * ease(k); disc.style.transform = 'rotate(' + a + 'deg)'; this.rot = a;
      const s = Math.floor(a / segA); if (s !== last) { last = s; ptr.classList.remove('tk'); void ptr.offsetWidth; ptr.classList.add('tk'); SR_AUDIO.sfx('count', null, 0.25); }
      if (k < 1) requestAnimationFrame(step); else this._done(r);
    };
    requestAnimationFrame(step);
  },
  _done(r) {
    this.spinning = false; const e = this.el, res = e.querySelector('.res'); Buzz('heavy');
    let h;
    if (r.k === 'item') h = '<span style="font-size:calc(var(--w)*9)">🎁</span><b>سكن نادر!</b><span>افتح هديتك…</span>';
    else if (r.k === 'g1') h = '<span style="font-size:calc(var(--w)*9)">💎</span><b>+1 جوهرة</b>';
    else h = '<img alt="" src="ui/coin.png"><b>+' + (r.k === 'c10' ? 10 : 30) + ' عملة</b>';
    res.innerHTML = h + '<button class="gold" data-w="ok">' + (r.k === 'item' ? 'افتحها 🎁' : 'تمام 🎉') + '</button>';
    SR_AUDIO.sfx(r.k === 'item' ? 'win' : 'coin'); if (r.k === 'item') SR_AUDIO.sfx('win', null, 0.6);
    this._confetti(r.k === 'item' ? 160 : 70);
    const m = this.menu;
    if (r.k !== 'item') this._after = () => { if (m && m.flyTo && m.active) { m.flyTo(r.k === 'g1' ? 'gems' : 'coins', r.k === 'c10' ? 10 : r.k === 'c30' ? 30 : 1); } else if (m) m._sync(); };
    else this._after = () => { try { Gift.check(); } catch (x) { } };
  },
  _confetti(n) {
    const cv = this.el.querySelector('canvas'); if (!cv) return; const W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr;
    const x = cv.getContext('2d'), cols = ['#ffd23c', '#ff5a7a', '#5fd0ff', '#8ee04e', '#c88aff', '#fff'], P = [];
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = 200 + Math.random() * 600; P.push({ x: W / 2, y: H / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 300, c: cols[i % cols.length], r: Math.random() * 6, s: 4 + Math.random() * 6, l: 1.6 + Math.random() }); }
    let t0 = performance.now(), lt = t0; const f = now => { const dt = Math.min(0.05, (now - lt) / 1000); lt = now; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H); let alive = 0;
      P.forEach(p => { p.l -= dt; if (p.l <= 0) return; alive++; p.vy += 900 * dt; p.vx *= 1 - dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += dt * 8; x.globalAlpha = Math.min(1, p.l); x.fillStyle = p.c; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillRect(-p.s, -p.s / 2, p.s * 2, p.s); x.restore(); });
      if (alive && this.el.classList.contains('on')) requestAnimationFrame(f); else x.clearRect(0, 0, W, H); };
    requestAnimationFrame(f);
  },
};
window.Wheel = Wheel;
(function () {
  const st = document.createElement('style'); st.textContent = MENU2_CSS; document.head.appendChild(st);
  // ---- the left column: wheel in place of the daily gift chest ----
  MenuController.prototype._giftButton = function () {
    const sec = this.secs && this.secs.main; if (!sec) return; const art = sec.querySelector('.art');
    let b = sec.querySelector('.giftb.m2-wh');
    if (!b) {
      const old = sec.querySelector('.giftb:not(.m2-wh):not(.m2-sm)'); if (old) old.remove();
      b = document.createElement('button'); b.className = 'giftb m2-wh'; b.setAttribute('aria-label', 'عجلة الحظ'); b.style.cssText = PC(150, 352, 196, 256);
      b.innerHTML = '<div class="gc">' + wheelSVG(false) + '<span class="gbadge">!</span></div><span class="gl">عجلة الحظ</span><span class="gt"></span>';
      b.addEventListener('click', e => { e.stopPropagation(); SR_AUDIO.init(); SR_AUDIO.sfx('click'); Wheel.open(this); });
      art.appendChild(b); clearInterval(this._gT); this._gT = setInterval(() => this._giftTick(), 1000);
    }
    this._giftTick();
  };
  MenuController.prototype._giftTick = function () {
    const b = this.secs && this.secs.main && this.secs.main.querySelector('.giftb.m2-wh'); if (!b) return;
    const ready = Wheel.ready(); b.classList.toggle('ready', ready); b.querySelector('.gbadge').style.display = ready ? '' : 'none';
    const t = b.querySelector('.gt'); if (ready) t.textContent = 'لفّة مجانية!'; else { const s = Math.floor(Wheel.msLeft() / 1000); t.textContent = '⏳ ' + Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
  };
  MenuController.prototype.openGift = function () { Wheel.open(this); };
  // ---- the right panel ----
  Tour.mainButtons = function (menu) {
    this.init(menu);
    const art = menu.secs.main.querySelector('.art'); if (art.querySelector('.m2-lbl')) return this._tick();
    ['.obtn', '.t-ob', '.obadge', '.sr-p2', '.sr-fc'].forEach(s => art.querySelectorAll(s).forEach(x => x.remove()));
    const hp = art.querySelector('.hit[data-act=play]'); if (hp) { hp.dataset.act = 'solo'; hp.setAttribute('aria-label', 'أونلاين'); }
    const ho = art.querySelector('.hit[data-act=online]'); if (ho) { ho.dataset.act = 'cpu'; ho.setAttribute('aria-label', 'ضد الكمبيوتر'); }
    const add = (tag, cls, css, html) => { const e = document.createElement(tag); e.className = cls; e.style.cssText = css; if (tag === 'img') { e.src = html; e.alt = ''; e.draggable = false; } else if (html) e.innerHTML = html; art.appendChild(e); return e; };
    const sh1 = add('div', 'm2-sh', PX(1004, 349, 1516, 501)); sh1.style.borderRadius = 'calc(var(--u)*44)';
    add('img', 'm2-ic cup', PC(1112, 404, 196, 160), 'ui/menu/ic_cup.webp');
    add('div', 'm2-lbl y', PC(1338, 400, 330, 80), '<span>أونلاين</span>');
    add('div', 'm2-lbl ys', PC(1338, 462, 360, 34), '<span>بطولة 1 ضد 1 · الفايز ياخذ الضعف</span>');
    const sh2 = add('div', 'm2-sh b2', PX(997, 551, 1233, 686)); sh2.style.borderRadius = 'calc(var(--u)*34)';
    add('img', 'm2-ic bot', PC(1114, 574, 134, 116), 'ui/menu/ic_robot.webp');
    add('div', 'm2-lbl b', PC(1114, 650, 240, 50), '<span>ضد الكمبيوتر</span>');
    add('div', 'm2-lbl p', PC(1381, 642, 240, 50), '<span>الشخصيات</span>');
    add('div', 'm2-lbl b', PC(1115, 806, 240, 50), '<span>الترتيب</span>');
    add('div', 'm2-lbl p', PC(1388, 810, 240, 50), '<span>المتجر</span>');
    // hourly coins + ad, styled like the wheel / chest
    const h = add('button', 'giftb m2-sm hour', PC(150, 600, 176, 176), '<div class="gc"><img alt="" src="ui/menu/ic_clock.webp"><span class="gbadge">!</span></div><span class="gl">كل ساعة</span><span class="gt"></span>'); h.dataset.act = 'hour'; h.setAttribute('aria-label', 'عملات كل ساعة');
    const a = add('button', 'giftb m2-sm ad ready', PC(150, 800, 176, 176), '<div class="gc"><img alt="" src="ui/menu/ic_ad.webp"></div><span class="gl">شاهد إعلان</span><span class="gt"><bdi dir="ltr">+' + AD_COINS + '</bdi></span>'); a.dataset.act = 'ad'; a.setAttribute('aria-label', 'شاهد إعلان');
    this._tick();
  };
  Tour._tick = function () {
    const m = this.menu; if (!m || !m.secs) return; const h = m.secs.main.querySelector('.giftb.hour'); if (!h) return;
    const ready = this.hourReady(); h.classList.toggle('ready', ready); h.classList.toggle('wait', !ready); h.querySelector('.gbadge').style.display = ready ? '' : 'none';
    let txt; if (ready) txt = 'خذ <bdi dir="ltr">+' + HOUR_COINS + '</bdi>'; else { const s = Math.ceil((HOUR_MS - (Date.now() - this.d().hourAt)) / 1000); txt = '⏳ ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
    const g = h.querySelector('.gt'); if (g._t !== txt) { g._t = txt; g.innerHTML = txt; }
    const e = m.mcard && m.modal.classList.contains('on') && m.mcard.querySelector('[data-v=hourst]'); if (e) e.innerHTML = this._hourBtn();
  };
  const ac = Tour.act; Tour.act = function (menu, a, el) {
    if (a === 'adok') { const d = this.d(); d.coins += AD_COINS; Profile.save(); menu.closeModal(); SR_AUDIO.sfx('coin'); this._fly(menu, AD_COINS, menu.secs.main.querySelector('.giftb.ad')); return true; }
    if (a === 'friends') { menu.closeModal(); if (window.Social && !Social.unavailable) Social.lobby.open(); else menu.openOnline(); return true; }
    return ac.call(this, menu, a, el);
  };
    // ---- «ضد الكمبيوتر»: baby -> grandma -> uncle, left to right; fee and prizes shown before you start ----
  Tour.openLadder = function (menu) {
    const d = this.d(), L = d.ladder, st = L ? L.stage : -1, c = d.coins, C = coinImg(), total = LADDER.reduce((a, S) => a + S.prize, 0);
    const card = (S, i) => '<div class="l2c s' + i + (S.boss ? ' boss' : '') + (L ? (i < st ? ' done' : i === st ? ' cur' : ' lock') : '') + '"><span class="n">' + (L && i < st ? '✔' : i + 1) + '</span>' + (S.boss ? '<span class="crown">👑 الزعيم</span>' : '') +
      '<img alt="" src="' + charPic(S.look.char) + '"><b>' + S.tag + '</b><span class="lv">' + S.lv + '</span><div class="if">' + (i === 1 ? 'لو فزت عليها' : 'لو فزت عليه') + '</div><div class="pz">+' + S.prize + C + '</div></div>';
    const row = LADDER.map(card).join('<span class="l2a">›</span>');
    let top, btn;
    if (L) { const S = LADDER[st];
      top = '<div class="l2big"><span>ربحت لين الحين</span><b>' + C + ' ' + (L.won || 0) + '</b><span>الخصم الجاي: ' + S.tag + '</span></div>';
      btn = '<button class="gold sm" data-act="lquit">انسحب</button><button class="gold l2go" data-act="lcont">كمّل ضد ' + S.tag + ' ▶</button>'; }
    else {
      top = '<div class="l2pz"><div class="fee"><small>رسوم الدخول</small><b>' + C + ' ' + LADDER_FEE + '</b></div><div class="prz"><small>الجائزة الكبرى</small><b>' + C + ' ' + total + '</b><em>فز على الثلاثة</em></div></div>';
      btn = '<button class="gold sm" data-act="close">رجوع</button>' + (c >= LADDER_FEE ? '<button class="gold l2go" data-act="lstart">العب <small>' + C + '<bdi dir="ltr">' + LADDER_FEE + '</bdi></small></button>' : '<button class="gold l2go" data-act="earn">🔒 تحتاج ' + (LADDER_FEE - c) + ' عملة — خذ عملات مجانية</button>'); }
    menu._modal('<h2 class="l2h"><img alt="" src="ui/menu/ic_robot.webp"> ضد الكمبيوتر</h2>' + top + '<div class="l2row">' + row + '</div><p class="l2rule">كل ما فزت تاخذ جائزته على طول · إذا خسرت ينتهي التحدي وتبقى لك جوائزك</p><div class="l2b">' + btn + '</div>', true);
  };
})();
