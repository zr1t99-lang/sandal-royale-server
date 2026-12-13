/* ===== 08zg Gifts: buy a shop item for another player by their friend code, with a note.
   Sender: locker bar «🎁 أهدِ» -> code -> server finds the player -> note -> pay -> sent (coins are taken only once the server says ok).
   Receiver: gifts arrive over the social socket (on connect, or live), are saved on the phone, then acknowledged.
   On the main menu (on boot or when coming back from a match) a wrapped box drops in; a tap shakes it, it bursts in a "poof"
   of smoke, confetti and stars, and the item rises with the sender's note under it. An item the player already has turns into coins. ===== */
const GIFT_CSS = `
.sx-gift{flex:none;height:calc(var(--s)*4.8);padding:0 calc(var(--s)*1.4);border-radius:calc(var(--s)*1.3);display:flex;align-items:center;gap:calc(var(--s)*.5);font-weight:800;font-size:calc(var(--s)*2.1);color:#fff;background:linear-gradient(#b05ae8,#7a2ab8);box-shadow:0 calc(var(--s)*.45) 0 #4a1078,inset 0 calc(var(--s)*.2) 0 rgba(255,255,255,.35);border:calc(var(--s)*.2) solid #ffd86a}
.sx-gift:active{transform:translateY(calc(var(--s)*.3));box-shadow:0 calc(var(--s)*.15) 0 #4a1078}
#sr-gf{position:fixed;inset:0;z-index:320;display:none;align-items:center;justify-content:center;background:rgba(14,4,22,.72);backdrop-filter:blur(4px);direction:rtl;font-family:'Baloo Bhaijaan 2','Tajawal',sans-serif;color:#fff3df;--g:min(1vw,1.9vh)}
#sr-gf.on{display:flex;animation:gfIn .25s ease-out}
@keyframes gfIn{from{opacity:0}to{opacity:1}}
#sr-gf .card{position:relative;width:min(92vw,calc(var(--g)*62));max-height:94vh;overflow:auto;padding:calc(var(--g)*2.4) calc(var(--g)*2.6);border-radius:calc(var(--g)*3);background:linear-gradient(#5a2a78,#33104a);border:calc(var(--g)*.45) solid #ffd86a;box-shadow:0 0 0 calc(var(--g)*.35) #6a2a0a,0 calc(var(--g)*2) calc(var(--g)*5) rgba(0,0,0,.6);animation:gfPop .35s cubic-bezier(.2,1.6,.4,1)}
@keyframes gfPop{from{transform:scale(.6)}to{transform:scale(1)}}
#sr-gf h3{margin:0 0 calc(var(--g)*1.4);text-align:center;font-size:calc(var(--g)*3.4);color:#ffd23c;text-shadow:0 calc(var(--g)*.3) 0 #6a2a0a}
#sr-gf .x{position:absolute;top:calc(var(--g)*1.2);left:calc(var(--g)*1.2);width:calc(var(--g)*4.4);height:calc(var(--g)*4.4);border-radius:50%;border:calc(var(--g)*.3) solid #fff2b0;background:linear-gradient(#ff7a6a,#d02a2a);color:#fff;font-size:calc(var(--g)*2.4);font-weight:900;cursor:pointer;line-height:1}
#sr-gf .it{display:flex;align-items:center;gap:calc(var(--g)*1.6);padding:calc(var(--g)*1.2);border-radius:calc(var(--g)*2);background:rgba(0,0,0,.28)}
#sr-gf .it .pic{flex:none;width:calc(var(--g)*11);height:calc(var(--g)*11);border-radius:calc(var(--g)*1.6);background:radial-gradient(circle,#fff8e0,#e8c98a);display:flex;align-items:center;justify-content:center;overflow:hidden}
#sr-gf .it .pic img{width:100%;height:100%;object-fit:contain}
#sr-gf .it b{display:block;font-size:calc(var(--g)*2.8)}
#sr-gf .it small{font-size:calc(var(--g)*1.9);opacity:.85}
#sr-gf label{display:block;margin:calc(var(--g)*1.6) 0 calc(var(--g)*.6);font-weight:800;font-size:calc(var(--g)*2.1);color:#ffe7a8}
#sr-gf .row{display:flex;gap:calc(var(--g)*1)}
#sr-gf input,#sr-gf textarea{flex:1;min-width:0;width:100%;box-sizing:border-box;font:inherit;font-weight:800;color:#3a1a05;background:#fff8e6;border:calc(var(--g)*.3) solid #e8b84a;border-radius:calc(var(--g)*1.4);padding:calc(var(--g)*.8) calc(var(--g)*1.4);font-size:calc(var(--g)*2.4);outline:none}
#sr-gf input{direction:ltr;text-align:center;letter-spacing:calc(var(--g)*.6);text-transform:uppercase;font-family:'Lilita One',system-ui;font-weight:400;font-size:calc(var(--g)*3)}
#sr-gf textarea{height:calc(var(--g)*8);resize:none;font-size:calc(var(--g)*2.1)}
#sr-gf .b{flex:none;border:calc(var(--g)*.3) solid #fff2b0;border-radius:calc(var(--g)*1.4);padding:0 calc(var(--g)*1.8);font:inherit;font-weight:900;font-size:calc(var(--g)*2.3);color:#5b2a05;background:linear-gradient(#ffe066,#f2a91a);box-shadow:0 calc(var(--g)*.4) 0 #a5600a;cursor:pointer}
#sr-gf .b[disabled]{filter:grayscale(.8);opacity:.6;cursor:default}
#sr-gf .who{margin-top:calc(var(--g)*.9);min-height:calc(var(--g)*5.6);display:flex;align-items:center;gap:calc(var(--g)*1.2);padding:calc(var(--g)*.8) calc(var(--g)*1.2);border-radius:calc(var(--g)*1.4);background:rgba(0,0,0,.22);font-size:calc(var(--g)*2.1)}
#sr-gf .who .av{flex:none;width:calc(var(--g)*4.2);height:calc(var(--g)*4.2);border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:calc(var(--g)*2.3);background:linear-gradient(#ffe066,#f2a91a);color:#5b2a05;border:calc(var(--g)*.25) solid #fff2b0}
#sr-gf .who.ok{background:rgba(70,180,60,.22);outline:calc(var(--g)*.25) solid rgba(140,240,110,.6)}
#sr-gf .who.bad{background:rgba(200,40,40,.22);color:#ffc0c0}
#sr-gf .who .dot{display:inline-block;width:calc(var(--g)*1.1);height:calc(var(--g)*1.1);border-radius:50%;background:#888;margin-inline-start:calc(var(--g)*.6);vertical-align:middle}
#sr-gf .who .dot.on{background:#5fe04a;box-shadow:0 0 calc(var(--g)*.8) #5fe04a}
#sr-gf .chips{display:flex;flex-wrap:wrap;gap:calc(var(--g)*.7);margin-top:calc(var(--g)*.7)}
#sr-gf .chips button{font:inherit;font-weight:800;font-size:calc(var(--g)*1.8);color:#fff3df;background:rgba(255,255,255,.12);border:calc(var(--g)*.2) solid rgba(255,216,106,.55);border-radius:999px;padding:calc(var(--g)*.3) calc(var(--g)*1.2);cursor:pointer}
#sr-gf .send{display:flex;width:100%;margin-top:calc(var(--g)*1.8);height:calc(var(--g)*6.4);align-items:center;justify-content:center;gap:calc(var(--g)*.8);font-size:calc(var(--g)*2.8);background:linear-gradient(#b05ae8,#7a2ab8);color:#fff;box-shadow:0 calc(var(--g)*.5) 0 #4a1078;border-color:#ffd86a}
#sr-gf .send img{width:calc(var(--g)*3);height:calc(var(--g)*3)}
#sr-gf .note{margin-top:calc(var(--g)*1);text-align:center;font-size:calc(var(--g)*1.7);opacity:.75}
/* ---------------- the gift box show ---------------- */
#sr-gb{position:fixed;inset:0;z-index:330;display:none;overflow:hidden;direction:rtl;font-family:'Baloo Bhaijaan 2','Tajawal',sans-serif;color:#fff3df;--v:min(1vw,1.6vh);pointer-events:auto;user-select:none;-webkit-user-select:none;
  background:radial-gradient(circle at 50% 46%,#7a2ab8 0,#3a0e5a 38%,#14041e 78%)}
#sr-gb.on{display:block;animation:gfIn .4s ease-out}
#sr-gb.out{animation:gbOut .45s ease-in forwards}
@keyframes gbOut{to{opacity:0;transform:scale(1.08)}}
#sr-gb canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#sr-gb .rays{position:absolute;left:50%;top:46%;width:calc(var(--v)*150);height:calc(var(--v)*150);margin:calc(var(--v)*-75) 0 0 calc(var(--v)*-75);border-radius:50%;opacity:.35;
  background:repeating-conic-gradient(from 0deg,rgba(255,216,106,.55) 0 7deg,rgba(255,216,106,0) 7deg 22deg);-webkit-mask:radial-gradient(circle,#000 0,#000 25%,transparent 68%);mask:radial-gradient(circle,#000 0,#000 25%,transparent 68%);animation:gbSpin 18s linear infinite;transition:opacity .5s}
#sr-gb.open .rays{opacity:.95;animation-duration:7s}
@keyframes gbSpin{to{transform:rotate(360deg)}}
#sr-gb .hd{position:absolute;left:0;right:0;top:calc(var(--v)*6);text-align:center;transition:opacity .3s,transform .3s}
#sr-gb .hd b{display:block;font-family:'Lilita One','Baloo Bhaijaan 2',system-ui;font-weight:400;font-size:calc(var(--v)*7.4);color:#ffd23c;text-shadow:0 calc(var(--v)*.6) 0 #6a2a0a,0 0 calc(var(--v)*4) rgba(255,190,60,.6);animation:gbHd .8s cubic-bezier(.2,1.6,.4,1) both}
#sr-gb .hd span{display:inline-block;margin-top:calc(var(--v)*1.2);padding:calc(var(--v)*.6) calc(var(--v)*2.4);border-radius:999px;background:rgba(0,0,0,.35);border:calc(var(--v)*.3) solid rgba(255,216,106,.7);font-weight:800;font-size:calc(var(--v)*3.2);animation:gbHd .8s .15s cubic-bezier(.2,1.6,.4,1) both}
@keyframes gbHd{from{opacity:0;transform:translateY(calc(var(--v)*-6)) scale(.6)}to{opacity:1;transform:none}}
#sr-gb.open .hd{opacity:0;transform:translateY(calc(var(--v)*-4))}
#sr-gb .stage{position:absolute;left:50%;top:50%;width:0;height:0}
#sr-gb .shadow{position:absolute;left:calc(var(--v)*-20);top:calc(var(--v)*15);width:calc(var(--v)*40);height:calc(var(--v)*6);border-radius:50%;background:radial-gradient(rgba(0,0,0,.55),rgba(0,0,0,0) 70%);animation:gbSh .9s cubic-bezier(.3,1.5,.5,1) both}
@keyframes gbSh{0%{transform:scale(.2);opacity:0}60%{transform:scale(1.1);opacity:1}100%{transform:scale(1)}}
#sr-gb .box{position:absolute;left:calc(var(--v)*-17);top:calc(var(--v)*-14);width:calc(var(--v)*34);height:calc(var(--v)*31);cursor:pointer;transform-origin:50% 100%;animation:gbDrop .9s cubic-bezier(.3,1.5,.5,1) both}
#sr-gb .box.idle{animation:gbIdle 2.2s ease-in-out infinite}
#sr-gb .box.shake{animation:gbShake .95s ease-in both}
@keyframes gbDrop{0%{transform:translateY(-120vh) rotate(-12deg)}55%{transform:translateY(0) scale(1.12,.86)}72%{transform:translateY(calc(var(--v)*-5)) scale(.95,1.06)}100%{transform:none}}
@keyframes gbIdle{0%,100%{transform:none}8%{transform:rotate(-4deg) scale(1.03)}16%{transform:rotate(4deg)}24%{transform:rotate(-2deg)}32%{transform:none}}
@keyframes gbShake{0%{transform:none}10%{transform:rotate(-5deg)}20%{transform:rotate(5deg) scale(1.03)}30%{transform:rotate(-7deg) scale(1.05)}40%{transform:rotate(7deg) scale(1.07)}50%{transform:rotate(-9deg) scale(1.1,1.05)}60%{transform:rotate(9deg) scale(1.13,1.06)}70%{transform:rotate(-11deg) scale(1.16,1.08)}80%{transform:rotate(11deg) scale(1.2,1.1)}90%{transform:rotate(-6deg) scale(1.28,1.16)}100%{transform:scale(1.36,1.2)}}
#sr-gb .bod{position:absolute;left:calc(var(--v)*1.5);right:calc(var(--v)*1.5);bottom:0;height:calc(var(--v)*22);border-radius:calc(var(--v)*1.6);
  background:linear-gradient(90deg,transparent 42%,#ffd23c 42%,#ffb81a 58%,transparent 58%),repeating-linear-gradient(45deg,rgba(255,255,255,.07) 0 calc(var(--v)*1.4),transparent calc(var(--v)*1.4) calc(var(--v)*2.8)),linear-gradient(#a04ae0,#6a1ca8);
  box-shadow:inset 0 calc(var(--v)*-2.2) 0 rgba(0,0,0,.22),inset calc(var(--v)*1.4) 0 0 rgba(255,255,255,.12),0 0 0 calc(var(--v)*.5) #3a0a5a}
#sr-gb .bod::after{content:'';position:absolute;left:calc(var(--v)*2);right:calc(var(--v)*2);top:calc(var(--v)*5.5);height:calc(var(--v)*1.6);background:repeating-linear-gradient(90deg,#ffd23c 0 calc(var(--v)*1.6),#e8283a calc(var(--v)*1.6) calc(var(--v)*3.2),#f6f1e8 calc(var(--v)*3.2) calc(var(--v)*4.8));opacity:.9;border-radius:calc(var(--v)*.4)}
#sr-gb .lid{position:absolute;left:0;right:0;top:calc(var(--v)*4);height:calc(var(--v)*7);border-radius:calc(var(--v)*1.6);transform-origin:50% 100%;
  background:linear-gradient(90deg,transparent 41%,#ffe066 41%,#ffc21a 59%,transparent 59%),linear-gradient(#b862f0,#7e2cc0);box-shadow:inset 0 calc(var(--v)*-1.2) 0 rgba(0,0,0,.25),0 0 0 calc(var(--v)*.5) #3a0a5a,0 calc(var(--v)*1) calc(var(--v)*1.5) rgba(0,0,0,.35)}
#sr-gb .bow{position:absolute;left:50%;top:calc(var(--v)*-6.4);width:0;height:0}
#sr-gb .bow i{position:absolute;top:0;width:calc(var(--v)*9);height:calc(var(--v)*6.2);border-radius:50%;background:radial-gradient(circle at 50% 60%,#ffc21a 0 30%,#ffe066 60%);border:calc(var(--v)*.5) solid #c88a0a}
#sr-gb .bow i:nth-child(1){right:calc(var(--v)*.4);transform:rotate(-24deg)}
#sr-gb .bow i:nth-child(2){left:calc(var(--v)*.4);transform:rotate(24deg)}
#sr-gb .bow b{position:absolute;left:calc(var(--v)*-2.2);top:calc(var(--v)*2);width:calc(var(--v)*4.4);height:calc(var(--v)*4.4);border-radius:50%;background:#ffd23c;border:calc(var(--v)*.5) solid #c88a0a}
#sr-gb .box.pop .lid{animation:gbLid .9s cubic-bezier(.2,.7,.4,1) forwards}
#sr-gb .box.pop .bod{animation:gbBod .55s ease-in forwards}
@keyframes gbLid{0%{transform:none}100%{transform:translate(calc(var(--v)*40),-80vh) rotate(260deg)}}
@keyframes gbBod{0%{transform:none;opacity:1}40%{transform:scale(1.25,.7)}100%{transform:scale(.3,.1) translateY(calc(var(--v)*20));opacity:0}}
#sr-gb .glow{position:absolute;left:calc(var(--v)*-30);top:calc(var(--v)*-30);width:calc(var(--v)*60);height:calc(var(--v)*60);border-radius:50%;background:radial-gradient(rgba(255,236,170,.9),rgba(255,190,80,.25) 40%,rgba(255,190,80,0) 70%);opacity:0;transform:scale(.4);transition:opacity .9s,transform .9s}
#sr-gb .box.shake ~ .glow{opacity:.9;transform:scale(1.1)}
#sr-gb .puff{position:absolute;left:0;top:0;width:calc(var(--v)*16);height:calc(var(--v)*16);margin:calc(var(--v)*-8) 0 0 calc(var(--v)*-8);border-radius:50%;background:radial-gradient(circle at 40% 35%,#fff,#f2e6ff 45%,#c8a8e8 80%);opacity:0;animation:gbPuff 1.1s cubic-bezier(.15,.8,.3,1) forwards}
@keyframes gbPuff{0%{opacity:1;transform:translate(0,0) scale(.3)}35%{opacity:1}100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(var(--sc))}}
#sr-gb .flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}
#sr-gb .flash.on{animation:gbFlash .6s ease-out}
@keyframes gbFlash{0%{opacity:.95}100%{opacity:0}}
#sr-gb .tap{position:absolute;left:0;right:0;bottom:calc(var(--v)*10);text-align:center;font-weight:900;font-size:calc(var(--v)*3.6);color:#fff;text-shadow:0 calc(var(--v)*.4) 0 #3a0a5a;animation:gbTap 1s ease-in-out infinite alternate;transition:opacity .3s}
@keyframes gbTap{from{transform:scale(1);opacity:.75}to{transform:scale(1.08);opacity:1}}
#sr-gb.open .tap,#sr-gb.busy .tap{opacity:0;animation:none}
#sr-gb .rev{position:absolute;left:0;right:0;top:0;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--v)*1.6);pointer-events:none;opacity:0}
#sr-gb.open .rev{opacity:1;pointer-events:auto}
#sr-gb .rv-t{font-family:'Lilita One','Baloo Bhaijaan 2',system-ui;font-size:calc(var(--v)*5.4);color:#ffd23c;text-shadow:0 calc(var(--v)*.5) 0 #6a2a0a;transform:scale(0)}
#sr-gb.open .rv-t{animation:gbRise .6s .05s cubic-bezier(.2,1.6,.4,1) forwards}
#sr-gb .rv-c{position:relative;width:calc(var(--v)*30);height:calc(var(--v)*30);border-radius:calc(var(--v)*4);display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 40%,#fff9e6,#f0d698 70%);border:calc(var(--v)*.8) solid var(--rc,#ffd86a);box-shadow:0 0 0 calc(var(--v)*.6) #3a0a5a,0 0 calc(var(--v)*6) var(--rc,#ffd86a);transform:scale(0) rotate(-14deg)}
#sr-gb.open .rv-c{animation:gbCard .85s cubic-bezier(.2,1.5,.4,1) forwards,gbFloat 2.4s 1s ease-in-out infinite}
@keyframes gbCard{0%{transform:translateY(calc(var(--v)*14)) scale(0) rotate(-14deg)}60%{transform:translateY(calc(var(--v)*-3)) scale(1.15) rotate(5deg)}100%{transform:none}}
@keyframes gbFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(calc(var(--v)*-1.4))}}
#sr-gb .rv-c img{width:88%;height:88%;object-fit:contain;filter:drop-shadow(0 calc(var(--v)*.8) calc(var(--v)*1) rgba(0,0,0,.35))}
#sr-gb .rv-c .rr{position:absolute;bottom:calc(var(--v)*-2.2);left:50%;transform:translateX(-50%);white-space:nowrap;padding:calc(var(--v)*.3) calc(var(--v)*1.8);border-radius:999px;font-weight:900;font-size:calc(var(--v)*2.2);color:#fff;background:var(--rc,#8a6a3a);border:calc(var(--v)*.3) solid #fff2b0}
#sr-gb .rv-n{margin-top:calc(var(--v)*1.6);padding:calc(var(--v)*.2) calc(var(--v)*2.6);border-radius:999px;background:rgba(20,4,30,.72);border:calc(var(--v)*.3) solid rgba(255,216,106,.6);font-weight:900;font-size:calc(var(--v)*4.2);text-shadow:0 calc(var(--v)*.4) 0 #3a0a5a;opacity:0}
#sr-gb.open .rv-n{animation:gbRise .5s .45s ease-out forwards}
#sr-gb .rv-x{padding:calc(var(--v)*.1) calc(var(--v)*1.8);border-radius:999px;background:rgba(20,4,30,.6);font-size:calc(var(--v)*2.4);color:#ffe7a8;opacity:0}
#sr-gb.open .rv-x{animation:gbRise .5s .55s ease-out forwards}
#sr-gb .rv-m{position:relative;max-width:min(86vw,calc(var(--v)*62));margin-top:calc(var(--v)*1.2);padding:calc(var(--v)*1.6) calc(var(--v)*2.6) calc(var(--v)*1.4);border-radius:calc(var(--v)*2);background:#fff6e0;color:#4a2208;box-shadow:0 calc(var(--v)*.7) 0 #c8a060,0 calc(var(--v)*1.5) calc(var(--v)*3) rgba(0,0,0,.4);text-align:center;opacity:0;transform:translateY(calc(var(--v)*6)) rotate(-2deg)}
#sr-gb .rv-m::before{content:'';position:absolute;top:calc(var(--v)*-1.6);left:50%;margin-left:calc(var(--v)*-1.6);border:calc(var(--v)*1.6) solid transparent;border-top:0;border-bottom-color:#fff6e0}
#sr-gb.open .rv-m{animation:gbNote .6s .8s cubic-bezier(.2,1.4,.4,1) forwards}
@keyframes gbNote{to{opacity:1;transform:rotate(-1deg)}}
#sr-gb .rv-m q{display:block;font-weight:800;font-size:calc(var(--v)*3);line-height:1.35;quotes:'«' '»'}
#sr-gb .rv-m small{display:block;margin-top:calc(var(--v)*.6);font-weight:800;font-size:calc(var(--v)*2);color:#8a4a12}
#sr-gb .rv-b{display:flex;gap:calc(var(--v)*1.6);margin-top:calc(var(--v)*1.6);opacity:0}
#sr-gb.open .rv-b{animation:gbRise .5s 1.2s ease-out forwards}
#sr-gb .rv-b button{border:calc(var(--v)*.4) solid #fff2b0;border-radius:calc(var(--v)*1.8);height:calc(var(--v)*7);padding:0 calc(var(--v)*3.4);font:inherit;font-weight:900;font-size:calc(var(--v)*3);color:#5b2a05;background:linear-gradient(#ffe066,#f2a91a);box-shadow:0 calc(var(--v)*.6) 0 #a5600a;cursor:pointer}
#sr-gb .rv-b button.w{color:#fff;background:linear-gradient(#8ee04e,#3fa316);box-shadow:0 calc(var(--v)*.6) 0 #23660a}
@keyframes gbRise{from{opacity:0;transform:translateY(calc(var(--v)*3)) scale(.8)}to{opacity:1;transform:none}}
#sr-gb .more{position:absolute;top:calc(var(--v)*2);left:calc(var(--v)*2);padding:calc(var(--v)*.4) calc(var(--v)*1.6);border-radius:999px;background:#e8283a;color:#fff;font-weight:900;font-size:calc(var(--v)*2.2);border:calc(var(--v)*.3) solid #fff2b0}
`;
const GIFT_NOTES = ['هدية مني لك 💛', 'مبروك 🎉', 'عشان تفوز 😎', 'تستاهل 👑', 'لا تنساني بالبطولة 🏆'];
const Gift = {
  inited: false, showing: false,
  d() { const d = Profile.d; if (!Array.isArray(d.gifts)) d.gifts = []; if (!Array.isArray(d.giftSeen)) d.giftSeen = []; return d; },
  init(menu) {
    if (this.inited) return; this.inited = true; this.menu = menu; this.d();
    const st = document.createElement('style'); st.textContent = GIFT_CSS; document.head.appendChild(st);
    this.gf = document.createElement('div'); this.gf.id = 'sr-gf'; document.body.appendChild(this.gf);
    this.gb = document.createElement('div'); this.gb.id = 'sr-gb'; document.body.appendChild(this.gb);
    this.gf.addEventListener('click', ev => this._sendClick(ev));
    this.gf.addEventListener('input', ev => { if (ev.target.id === 'gf-code') this._codeInput(ev.target); });
    this.gf.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.id === 'gf-code') this._lookup(); ev.stopPropagation(); });
    // the socket messages of this feature (the rest still go to Social)
    const om = Social._msg; Social._msg = function (m) { if (m && (m.t === 'gift' || m.t === 'glook' || m.t === 'gsent')) return Gift.onMsg(m); return om.call(this, m); };
    // the «أهدِ» button in the locker's bottom bar, for every item that costs something
    const lt = menu._lkTry; menu._lkTry = function () { lt.apply(this, arguments); Gift._barButton(this); };
    menu._sxRoot().addEventListener('click', ev => { const t = ev.target.closest('[data-gift]'); if (t) { ev.stopPropagation(); SR_AUDIO.sfx('click'); this.openSend(SHOP_ITEMS.find(x => x.id === t.dataset.gift)); } }, true);
    setInterval(() => this.check(), 1500);
  },
  // ---------------- sending ----------------
  _barButton(menu) {
    const it = menu._lkSel, bar = menu.sx.querySelector('.sx-bar'); if (!it || !bar || !it.price || it.cur) return;
    const b = document.createElement('button'); b.className = 'sx-btn sx-gift'; b.dataset.gift = it.id; b.innerHTML = '🎁 أهدِ'; bar.insertBefore(b, bar.lastElementChild);
  },
  openSend(it) {
    if (!it) return; this.it = it; this.found = null; this.sending = false;
    const p = Profile.priceOf(it), r = rarityOf(it);
    this.gf.innerHTML = '<div class="card"><button class="x" data-g="x">✕</button><h3>🎁 أرسل هدية</h3>' +
      '<div class="it"><div class="pic">' + shopPic(it) + '</div><div><b>' + it.name + '</b><small style="color:' + RARITY[r].c + '">' + RARITY[r].n + '</small><br><small>السعر: ' + shopNum(p) + ' عملة · رصيدك ' + shopNum(Profile.d.coins) + '</small></div></div>' +
      '<label>كود صديقك (6 حروف)</label><div class="row"><input id="gf-code" maxlength="6" placeholder="ABC234" autocomplete="off" spellcheck="false"><button class="b" data-g="find">ابحث</button></div>' +
      '<div class="who" id="gf-who">اكتب كود اللاعب — تلقاه بصفحة الأصدقاء عنده</div>' +
      '<label>رسالتك (اختياري)</label><textarea id="gf-msg" maxlength="60" placeholder="اكتب له كلمة حلوة..."></textarea>' +
      '<div class="chips">' + GIFT_NOTES.map(n => '<button data-g="note" data-n="' + n + '">' + n + '</button>').join('') + '</div>' +
      '<button class="b send" data-g="send" disabled>أرسل الهدية · <img alt="" src="ui/coin.png">' + shopNum(p) + '</button>' +
      '<div class="note">الهدية توصله أول ما يدخل اللعبة، وتنخصم العملات بس إذا وصلت للسيرفر</div></div>';
    this.gf.classList.add('on'); Social.connect().catch(() => { });
    setTimeout(() => { const i = this.gf.querySelector('#gf-code'); if (i) i.focus(); }, 80);
  },
  closeSend() { this.gf.classList.remove('on'); this.gf.innerHTML = ''; this.it = null; },
  _who(cls, html) { const w = this.gf.querySelector('#gf-who'); if (!w) return; w.className = 'who ' + cls; w.innerHTML = html; },
  _canSend() { const b = this.gf.querySelector('[data-g=send]'); if (b) b.disabled = !this.found || this.sending; },
  _codeInput(i) { i.value = i.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); this.found = null; this._canSend(); if (i.value.length === 6) this._lookup(); else this._who('', 'اكتب كود اللاعب — تلقاه بصفحة الأصدقاء عنده'); },
  _lookup() {
    const i = this.gf.querySelector('#gf-code'); if (!i) return; const c = i.value;
    if (!/^[A-Z2-9]{6}$/.test(c)) return this._who('bad', 'الكود لازم 6 حروف/أرقام');
    if (c === Social.code) return this._who('bad', 'هذا كودك أنت 😄 اختر صديق');
    this._who('', '⏳ ندوّر على اللاعب...'); this._ask = c;
    Social.connect().then(() => Social.net.tx({ t: 'glook', code: c })).catch(() => this._who('bad', 'ما قدرنا نتصل بالسيرفر — جرب بعد شوي'));
  },
  _sendClick(ev) {
    const t = ev.target.closest('[data-g]'); if (!t) { if (ev.target === this.gf) this.closeSend(); return; }
    const a = t.dataset.g; SR_AUDIO.sfx(a === 'x' ? 'back' : 'click');
    if (a === 'x') this.closeSend(); else if (a === 'find') this._lookup();
    else if (a === 'note') { const m = this.gf.querySelector('#gf-msg'); m.value = t.dataset.n; }
    else if (a === 'send') this._send();
  },
  _send() {
    const it = this.it, f = this.found; if (!it || !f || this.sending) return;
    const p = Profile.priceOf(it); if (Profile.d.coins < p) { this.menu.toast('ناقصك ' + shopNum(p - Profile.d.coins) + ' عملة 🪙'); return; }
    if (!Social.ided) { this.menu.toast('ما اتصلت بالسيرفر بعد — جرب بعد ثواني'); Social.connect().catch(() => { }); return; }
    this.sending = true; this._canSend(); const b = this.gf.querySelector('[data-g=send]'); b.firstChild.textContent = '⏳ نرسل... ';
    this.pend = { gid: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), it, price: p, to: f };
    Social.net.tx({ t: 'gsend', gid: this.pend.gid, to: f.code, item: it.id, msg: (this.gf.querySelector('#gf-msg').value || '').trim().slice(0, 60) });
    clearTimeout(this._st); this._st = setTimeout(() => { if (this.pend) { this.pend = null; this.sending = false; this._canSend(); b.firstChild.textContent = 'أرسل الهدية · '; this.menu.toast('السيرفر ما رد — ما انخصمت عملات، جرب مرة ثانية'); } }, 9000);
  },
  onMsg(m) {
    if (m.t === 'glook') {
      if (!this.it || m.code !== this._ask) return;
      if (m.ok) { this.found = { code: m.code, name: m.name, lv: m.lv }; this._who('ok', '<span class="av">' + (m.name || '؟').charAt(0) + '</span><span><b>' + m.name + '</b> · مستوى ' + (m.lv || 1) + '<span class="dot' + (m.on ? ' on' : '') + '"></span> ' + (m.on ? 'متصل الحين' : 'غير متصل') + '</span>'); SR_AUDIO.sfx('pickup', null, 0.6); }
      else this._who('bad', m.self ? 'هذا كودك أنت 😄' : '❌ ما لقينا لاعب بهالكود — تأكد منه (لازم يكون فاتح اللعبة مرة على الأقل)');
      this._canSend(); return;
    }
    if (m.t === 'gsent') {
      const P = this.pend; if (!P || m.gid !== P.gid) return; clearTimeout(this._st); this.pend = null; this.sending = false;
      if (!m.ok) { this._canSend(); const b = this.gf.querySelector('[data-g=send]'); if (b) b.firstChild.textContent = 'أرسل الهدية · '; this.menu.toast(m.msg || 'ما انرسلت'); return; }
      Profile.d.coins = Math.max(0, Profile.d.coins - P.price); Profile.save();
      SR_AUDIO.sfx('coin'); Buzz('medium'); this.closeSend();
      this.menu.toast('🎁 انرسلت ' + P.it.name + ' إلى ' + (m.name || P.to.name) + (m.on ? ' — وصلته الحين!' : ' — توصله أول ما يدخل'));
      const cs = this.menu.sx.querySelector('[data-k=coins] span'); if (cs) cs.textContent = shopNum(Profile.d.coins);
      if (this.menu.sxPage === 'locker' && this.menu._lkSel) { this.menu._lkGrid(); this.menu._lkTry(); }
      return;
    }
    if (m.t === 'gift') {
      const d = this.d(), got = [];
      (m.list || []).forEach(g => { if (!g || !g.gid) return; got.push(g.gid); if (d.giftSeen.includes(g.gid) || d.gifts.some(x => x.gid === g.gid)) return; if (!SHOP_ITEMS.find(x => x.id === g.item)) return; d.gifts.push({ gid: g.gid, item: g.item, msg: String(g.msg || '').slice(0, 80), from: g.from || {}, at: g.at || Date.now() }); d.giftSeen.push(g.gid); });
      d.giftSeen = d.giftSeen.slice(-60); Profile.save();
      if (got.length && Social.net) Social.net.tx({ t: 'gack', gids: got });      // saved on the phone: the server can forget them
      this.check();
    }
  },
  // ---------------- receiving: the box ----------------
  _free() {
    const M = this.menu; if (!M || !M.active || M.screen !== 'main' || M.sxPage) return false;
    if (M.modal && M.modal.classList.contains('on')) return false; if (this.gf.classList.contains('on')) return false;
    const vs = document.getElementById('sr-vs'), cw = document.getElementById('sr-cw');
    return !(vs && vs.classList.contains('on')) && !(cw && cw.classList.contains('on'));
  },
  check() { if (!this.inited || this.showing || !this.d().gifts.length || !this._free()) return; this.show(this.d().gifts[0]); },
  show(g) {
    const it = SHOP_ITEMS.find(x => x.id === g.item); if (!it) { this._done(g); return; }
    this.showing = true; this.cur = g; const left = this.d().gifts.length - 1, from = (g.from && g.from.name) || 'صديق', r = it.price ? rarityOf(it) : 'common';
    const dup = Profile.owns(it.id), coins = dup ? Math.max(10, Math.round(Profile.priceOf(it) / 2 / 10) * 10) : 0;
    g._dup = dup; g._coins = coins;
    const canWear = !dup && !(it.cat === 'thobe' && it.char && !Profile.owns('char:' + it.char));
    const puffs = Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2 + Math.random() * 0.3, d = 14 + Math.random() * 16; return '<i class="puff" style="--dx:calc(var(--v)*' + (Math.cos(a) * d).toFixed(1) + ');--dy:calc(var(--v)*' + (Math.sin(a) * d * 0.8 - 4).toFixed(1) + ');--sc:' + (1.4 + Math.random() * 1.4).toFixed(2) + ';animation-delay:' + (Math.random() * 0.08).toFixed(2) + 's"></i>'; }).join('');
    this._puffs = puffs;
    this.gb.className = ''; this.gb.style.setProperty('--rc', RARITY[r].c);
    this.gb.innerHTML = '<div class="rays"></div><canvas></canvas>' + (left > 0 ? '<div class="more">+' + left + ' هدايا ثانية</div>' : '') +
      '<div class="hd"><b>🎁 وصلتك هدية!</b><span>من ' + gEsc(from) + '</span></div>' +
      '<div class="stage"><div class="shadow"></div><div class="box"><div class="bod"></div><div class="lid"><div class="bow"><i></i><i></i><b></b></div></div></div><div class="glow"></div><div class="pf"></div></div>' +
      '<div class="tap">اضغط على الصندوق وافتحه ✨</div><div class="flash"></div>' +
      '<div class="rev"><div class="rv-t">' + (dup ? 'عندك هذا الغرض!' : 'مبروك!') + '</div><div class="rv-c" style="--rc:' + RARITY[r].c + '">' + shopPic(it) + '<span class="rr">' + RARITY[r].n + '</span></div>' +
      '<div class="rv-n">' + it.name + '</div>' + (dup ? '<div class="rv-x">حوّلناه لك ' + coins + ' عملة <img alt="" src="ui/coin.png" style="width:1em;height:1em;vertical-align:-.15em"></div>' : '<div class="rv-x">صار لك! تلقاه بالخزانة</div>') +
      (g.msg ? '<div class="rv-m"><q>' + gEsc(g.msg) + '</q><small>— ' + gEsc(from) + '</small></div>' : '<div class="rv-m"><q>هدية من القلب 💛</q><small>— ' + gEsc(from) + '</small></div>') +
      '<div class="rv-b">' + (canWear ? '<button class="w" data-gb="wear">البسه الحين</button>' : '') + '<button data-gb="ok">تم 🎉</button></div></div>';
    this.gb.classList.add('on'); this.box = this.gb.querySelector('.box');
    this._cv = this.gb.querySelector('canvas'); this._parts = []; this._loop();
    SR_AUDIO.sfx('whistle', null, 0.5); setTimeout(() => { SR_AUDIO.sfx('hit', null, 0.5); Buzz && Buzz('light'); this._burst(0.5, 0.62, 18, ['#ffd23c', '#fff3c0'], 0.5); }, 480);
    setTimeout(() => { if (this.box && !this.gb.classList.contains('busy')) this.box.classList.add('idle'); }, 950);
    this.gb.onclick = ev => { const b = ev.target.closest('[data-gb]'); if (b) return this._close(b.dataset.gb === 'wear'); if (!this.gb.classList.contains('busy') && !this.gb.classList.contains('open')) this._open(); };
  },
  _open() {
    const g = this.cur, gb = this.gb, box = this.box; gb.classList.add('busy'); box.classList.remove('idle'); void box.offsetWidth; box.classList.add('shake');
    let k = 0; const tk = setInterval(() => { if (++k > 4) return clearInterval(tk); SR_AUDIO.sfx('count', null, 0.35 + k * 0.1); Buzz && Buzz('light'); this._burst(0.5, 0.55, 3 + k * 2, ['#fff3c0', '#ffd23c'], 0.25); }, 190);
    setTimeout(() => {           // POOF
      clearInterval(tk); box.classList.remove('shake'); box.classList.add('pop'); gb.querySelector('.pf').innerHTML = this._puffs;
      const fl = gb.querySelector('.flash'); fl.classList.add('on'); SR_AUDIO.sfx('boom', null, 0.55); SR_AUDIO.sfx('win', null, 0.9); Buzz && Buzz('heavy');
      this._burst(0.5, 0.5, 150, ['#ffd23c', '#ff5a7a', '#5fd0ff', '#8ee04e', '#c88aff', '#fff'], 1.25, true);
      setTimeout(() => this._burst(0.5, 0.45, 60, ['#ffd23c', '#fff3c0'], 0.9), 260);
      this._grant(g); gb.classList.add('open');
      if (g._coins) setTimeout(() => { SR_AUDIO.sfx('coin'); this.menu.flyTo && this._fly(g._coins); }, 1300);
    }, 950);
  },
  _fly(n) { try { this.menu._sync && this.menu._sync(); } catch (e) { } },
  _grant(g) {
    const it = SHOP_ITEMS.find(x => x.id === g.item), d = this.d();
    if (it) { if (g._dup) d.coins += g._coins; else d.owned[it.id] = 1; }
    d.gifts = d.gifts.filter(x => x.gid !== g.gid); Profile.save();
  },
  _done(g) { const d = this.d(); d.gifts = d.gifts.filter(x => x.gid !== g.gid); Profile.save(); },
  _close(wear) {
    const g = this.cur, it = g && SHOP_ITEMS.find(x => x.id === g.item); SR_AUDIO.sfx('click');
    if (wear && it && Profile.owns(it.id)) { if (it.cat === 'thobe' && Profile.d.equip.char !== (it.char || 'boy') && Profile.owns('char:' + (it.char || 'boy'))) Profile.equip(SHOP_ITEMS.find(x => x.id === 'char:' + (it.char || 'boy'))); Profile.equip(it); Profile.save(); this.menu.toast('لبست ' + it.name + ' ✔'); }
    this.gb.classList.add('out'); this.gb.onclick = null;
    setTimeout(() => { this.gb.className = ''; this.gb.innerHTML = ''; this._parts = []; this.showing = false; this.cur = null; try { this.menu._sync && this.menu._sync(); if (this.menu._lookChanged) this.menu._lookChanged(); } catch (e) { } setTimeout(() => this.check(), 500); }, 450);
  },
  // confetti / stars / sparkles on a canvas
  _burst(x, y, n, cols, pow, mixed) {
    const W = innerWidth, H = innerHeight, s = Math.min(W, H);
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = (0.25 + Math.random()) * pow * s * 1.1; const kind = mixed ? (Math.random() < 0.55 ? 0 : Math.random() < 0.6 ? 1 : 2) : 2;
      this._parts.push({ x: x * W, y: y * H, vx: Math.cos(a) * v, vy: Math.sin(a) * v - pow * s * 0.35, g: kind === 2 ? s * 0.25 : s * 0.9, life: 1.2 + Math.random() * 1.2, t: 0, c: cols[(Math.random() * cols.length) | 0], k: kind, r: Math.random() * 6, vr: (Math.random() - 0.5) * 14, sz: (kind === 0 ? 0.012 : kind === 1 ? 0.02 : 0.008) * s * (0.6 + Math.random() * 0.8) }); }
  },
  _loop() {
    if (!this.showing) return; requestAnimationFrame(() => this._loop());
    const cv = this._cv; if (!cv) return; const W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== W * dpr) { cv.width = W * dpr; cv.height = H * dpr; }
    const x = cv.getContext('2d'), now = performance.now(), dt = Math.min(0.05, (now - (this._lt || now)) / 1000); this._lt = now;
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    if (this.gb.classList.contains('open') && Math.random() < dt * 6) this._burst(Math.random(), -0.02, 1, ['#ffd23c', '#ff5a7a', '#5fd0ff', '#8ee04e', '#c88aff'], 0.05, true);
    this._parts = this._parts.filter(p => (p.t += dt) < p.life);
    for (const p of this._parts) {
      p.vx *= 1 - dt * 1.6; p.vy = p.vy * (1 - dt * 1.6) + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
      const al = Math.min(1, (p.life - p.t) * 2); x.globalAlpha = al; x.fillStyle = p.c; x.save(); x.translate(p.x, p.y); x.rotate(p.r);
      if (p.k === 0) { x.fillRect(-p.sz, -p.sz * 0.45, p.sz * 2, p.sz * 0.9); }
      else if (p.k === 1) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, rr = i % 2 ? p.sz * 0.42 : p.sz; x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.closePath(); x.fill(); }
      else { x.globalCompositeOperation = 'lighter'; x.beginPath(); x.arc(0, 0, p.sz, 0, Math.PI * 2); x.fill(); x.fillRect(-p.sz * 3, -p.sz * 0.25, p.sz * 6, p.sz * 0.5); x.fillRect(-p.sz * 0.25, -p.sz * 3, p.sz * 0.5, p.sz * 6); x.globalCompositeOperation = 'source-over'; }
      x.restore();
    }
    x.globalAlpha = 1;
  },
};
const gEsc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
(function () {
  const go = MenuController.prototype.go;
  MenuController.prototype.go = function (n) { const r = go.apply(this, arguments); try { Gift.init(this); if (n === 'main') setTimeout(() => Gift.check(), 700); } catch (e) { console.warn('gift', e); } return r; };
})();
window.Gift = Gift;
