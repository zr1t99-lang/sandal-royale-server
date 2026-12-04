/* ===== 08s shop + locker, part 1: data and styles =====
   المتجر: today's big item, six daily offers with a countdown, chests and every category in one sideways strip.
   خزانتي: the character stands on a carpet (drag to turn); tap anything to try it on at once, then wear it or buy it.
   Item pictures are baked files (ui/shop/<id>.webp). Everything is looks only and bought with coins earned by playing. */
const SHOP_CATS = [
  ['char', 'الشخصيات', 'char_uncle'], ['thobe', 'الملابس', 'thobe_sky'], ['acc', 'النظارات', 'acc_heart'], ['hat', 'القبعات', 'hat_crown'], ['sandal', 'النعال', 'sandal_classic'],
  ['trail', 'أثر الرمية', 'trail_fire'], ['dance', 'رقصة الفوز', 'dance_jump'], ['emote', 'الاستفزاز', 'emote_wave'], ['dodge', 'التفادي', 'dodge_roll']
];
const shopPic = it => it.key === 'none' ? '<div class="sx-none"></div>' : '<img alt="" loading="lazy" src="ui/shop/' + it.id.replace(':', '_') + '.webp">';
const COIN_I = '<i class="sx-coin"></i>', GEM_I = '<img class="sx-gem" alt="" src="ui/gem.png">';
const shopNum = n => n.toLocaleString('en-US');

(function () {
  const st = document.createElement('style'); st.textContent = `
.sx{position:fixed;inset:0;z-index:18;display:none;--s:min(1vw,2.05vh);direction:rtl;font-family:'Baloo Bhaijaan 2','Tajawal',sans-serif;color:#fff;overflow:hidden;user-select:none;-webkit-user-select:none;
 background:radial-gradient(120% 90% at 50% 0,#7a2b63 0,#4a1650 45%,#240b33 100%)}
.sx.on{display:block;animation:sxin .22s ease-out}
@keyframes sxin{from{transform:scale(1.03)}to{transform:none}}
body.sx-locker.mode-menu #stage{left:0;width:100vw;transform:none}
.sx::before{content:"";position:absolute;inset:-30%;opacity:.08;background:repeating-conic-gradient(from 0deg at 50% 45%,#ffd98a 0 6deg,transparent 6deg 18deg);animation:sxspin 90s linear infinite;pointer-events:none}
@keyframes sxspin{to{transform:rotate(360deg)}}
.sx *{box-sizing:border-box}
.sx-top{position:absolute;z-index:6;top:0;left:0;right:0;height:calc(var(--s)*6.4);padding:0 calc(var(--s)*1.4 + env(safe-area-inset-right)) 0 calc(var(--s)*1.4 + env(safe-area-inset-left));display:flex;align-items:center;gap:calc(var(--s)*1.2);background:linear-gradient(#3b0f3c,#2a0a30);box-shadow:0 calc(var(--s)*.35) 0 #d9a23a,0 calc(var(--s)*.55) 0 #7a4b10,0 calc(var(--s)*1) calc(var(--s)*1.6) rgba(0,0,0,.4)}
.sx-top h2{margin:0;font-size:calc(var(--s)*3.3);font-weight:800;line-height:1;color:#fff3d6;text-shadow:0 calc(var(--s)*.25) 0 #1d0620}
.sx-sp{flex:1}
.sx-btn{border:0;cursor:pointer;font:inherit;color:inherit}
.sx-back{width:calc(var(--s)*5);height:calc(var(--s)*4.6);border-radius:calc(var(--s)*1.1);font-size:calc(var(--s)*2.8);font-weight:800;line-height:1;color:#fff;background:linear-gradient(#ff7a5c,#d62f2f);box-shadow:0 calc(var(--s)*.4) 0 #8a1717,inset 0 calc(var(--s)*.2) 0 rgba(255,255,255,.45)}
.sx-back svg{width:calc(var(--s)*2.8);height:calc(var(--s)*2.8);display:block;margin:auto}
.sx-go{height:calc(var(--s)*4.4);padding:0 calc(var(--s)*1.8);border-radius:calc(var(--s)*1.2);font-size:calc(var(--s)*2.1);font-weight:800;background:linear-gradient(#59b7ff,#1d6fd6);box-shadow:0 calc(var(--s)*.4) 0 #0f3f86,inset 0 calc(var(--s)*.2) 0 rgba(255,255,255,.45)}
.sx-btn:active{transform:translateY(calc(var(--s)*.3))}
.sx-pill{display:flex;align-items:center;gap:calc(var(--s)*.6);direction:ltr;height:calc(var(--s)*3.9);padding:0 calc(var(--s)*1.3) 0 calc(var(--s)*.5);border-radius:calc(var(--s)*2);background:#1a0620;border:calc(var(--s)*.22) solid rgba(255,214,120,.55);font-family:'Lilita One','Baloo Bhaijaan 2',sans-serif;font-size:calc(var(--s)*2.2)}
.sx-coin{display:inline-block;width:1.15em;height:1.15em;background:url(ui/coin.png) center/contain no-repeat;flex:none}
.sx-gem{width:1.1em;height:1.1em;object-fit:contain;flex:none}
/* cards */
.sx-c{position:relative;cursor:pointer;flex:none;min-height:0;min-width:0;display:flex;flex-direction:column;border-radius:calc(var(--s)*1.5);padding:calc(var(--s)*.35);background:linear-gradient(var(--c),var(--c2));box-shadow:0 calc(var(--s)*.5) 0 rgba(0,0,0,.38);transition:transform .12s}
.sx-c.common{--c:#8fdcff;--c2:#2a7fd0;--g:#3f9be8;--g2:#184a8e}.sx-c.rare{--c:#e3adff;--c2:#8536d6;--g:#9a4be6;--g2:#481a86}.sx-c.legend{--c:#fff0a8;--c2:#e58a14;--g:#f2a526;--g2:#9c4a08}
.sx-c:active{transform:scale(.96)}
.sx-in{position:relative;flex:1 1 0;min-height:0;border-radius:calc(var(--s)*1.25);overflow:hidden;display:flex;flex-direction:column;background:radial-gradient(90% 75% at 50% 38%,var(--g),var(--g2))}
.sx-in::before{content:"";position:absolute;left:0;right:0;top:0;height:38%;background:linear-gradient(rgba(255,255,255,.28),rgba(255,255,255,0));pointer-events:none}
.sx-im{flex:1 1 0;min-height:0;position:relative;overflow:hidden}
.sx-im img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 calc(var(--s)*.35) calc(var(--s)*.3) rgba(0,0,0,.4))}
.sx-none{position:absolute;left:50%;top:50%;margin:calc(var(--s)*-2.7) 0 0 calc(var(--s)*-2.7);width:calc(var(--s)*5.4);height:calc(var(--s)*5.4);border-radius:50%;border:calc(var(--s)*.7) solid rgba(255,255,255,.55);background:linear-gradient(45deg,transparent 45%,rgba(255,255,255,.55) 45% 55%,transparent 55%)}
.sx-n{position:relative;flex:none;text-align:center;font-weight:800;font-size:calc(var(--s)*1.75);line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 calc(var(--s)*.4);text-shadow:0 calc(var(--s)*.18) 0 rgba(0,0,0,.45)}
.sx-p{position:relative;flex:none;margin:calc(var(--s)*.25) calc(var(--s)*.4) calc(var(--s)*.4);height:calc(var(--s)*2.9);border-radius:calc(var(--s)*.9);display:flex;align-items:center;justify-content:center;gap:calc(var(--s)*.45);direction:ltr;font-family:'Lilita One','Baloo Bhaijaan 2',sans-serif;font-size:calc(var(--s)*1.9);background:linear-gradient(#8ee04e,#3fa316);box-shadow:inset 0 calc(var(--s)*-.3) 0 #2c7a0e;text-shadow:0 calc(var(--s)*.15) 0 rgba(0,0,0,.5)}
.sx-p s{opacity:.75;font-size:.76em}
.sx-p.no{background:linear-gradient(#a898b0,#75647e);box-shadow:inset 0 calc(var(--s)*-.3) 0 #55465e}
.sx-p.own{background:rgba(0,0,0,.3);box-shadow:none;font-family:inherit;font-weight:800;font-size:calc(var(--s)*1.6);direction:rtl}
.sx-p.eq{background:linear-gradient(#ffe27a,#f0a21c);box-shadow:inset 0 calc(var(--s)*-.3) 0 #b5720c;color:#5a2c00;text-shadow:none;font-family:inherit;font-weight:800;font-size:calc(var(--s)*1.6);direction:rtl}
.sx-off{position:absolute;z-index:2;top:calc(var(--s)*-.5);left:calc(var(--s)*-.5);padding:0 calc(var(--s)*.8);height:calc(var(--s)*2.6);line-height:calc(var(--s)*2.6);border-radius:calc(var(--s)*.8);font-family:'Lilita One',sans-serif;font-size:calc(var(--s)*1.7);direction:ltr;background:#e8262f;transform:rotate(-6deg);box-shadow:0 calc(var(--s)*.3) 0 #8c0f16}
/* shop strip */
.sx-strip{position:absolute;top:calc(var(--s)*6.9);bottom:calc(var(--s)*6.2);left:0;right:0;overflow-x:auto;overflow-y:hidden;display:flex;gap:calc(var(--s)*2.6);padding:calc(var(--s)*.8) calc(var(--s)*2 + env(safe-area-inset-right)) calc(var(--s)*1) calc(var(--s)*2 + env(safe-area-inset-left));scrollbar-width:none;-webkit-overflow-scrolling:touch;touch-action:pan-x}
.sx-strip::-webkit-scrollbar{display:none}
.sx-sec{flex:none;height:100%;display:flex;flex-direction:column}
.sx-h{flex:none;display:flex;align-items:center;gap:calc(var(--s)*1);height:calc(var(--s)*4);margin-bottom:calc(var(--s)*.8);font-weight:800;font-size:calc(var(--s)*2.5);color:#ffe9b8;text-shadow:0 calc(var(--s)*.22) 0 #1d0620;white-space:nowrap}
.sx-h .t{font-family:'Lilita One',sans-serif;direction:ltr;font-size:calc(var(--s)*1.9);padding:0 calc(var(--s)*1.1);height:calc(var(--s)*3);line-height:calc(var(--s)*3);border-radius:calc(var(--s)*1.5);background:#1a0620;color:#8ff06a}
.sx-grid{flex:1;min-height:0;display:grid;grid-auto-flow:column;grid-template-rows:minmax(0,1fr) minmax(0,1fr);grid-auto-columns:calc(var(--s)*14.4);gap:calc(var(--s)*1.4)}
.sx-grid.wide{grid-auto-columns:calc(var(--s)*25)}
.sx-grid.today{grid-template-columns:calc(var(--s)*29)}
.sx-grid .big{grid-row:span 2}
.sx-c.big .sx-n{font-size:calc(var(--s)*2.8)}.sx-c.big .sx-p{height:calc(var(--s)*4.2);font-size:calc(var(--s)*2.7)}.sx-c.big .sx-p.own,.sx-c.big .sx-p.eq{font-size:calc(var(--s)*2.2)}
.sx-c.big .sx-im::before{content:"";position:absolute;left:50%;top:50%;width:calc(var(--s)*34);height:calc(var(--s)*34);margin:calc(var(--s)*-17) 0 0 calc(var(--s)*-17);background:repeating-conic-gradient(rgba(255,255,255,.22) 0 8deg,transparent 8deg 22deg);-webkit-mask:radial-gradient(closest-side,#000 10%,transparent 78%);mask:radial-gradient(closest-side,#000 10%,transparent 78%);animation:sxspin 24s linear infinite}
.sx-c.big .sx-im{overflow:visible}
.sx-tag{position:absolute;z-index:2;top:calc(var(--s)*.9);right:calc(var(--s)*.9);padding:0 calc(var(--s)*1.1);height:calc(var(--s)*2.6);line-height:calc(var(--s)*2.6);border-radius:calc(var(--s)*1.3);font-weight:800;font-size:calc(var(--s)*1.6);background:rgba(0,0,0,.45)}
.sx-chest .chv{position:relative;flex:1 1 0;min-height:0;overflow:hidden;display:flex;align-items:center;justify-content:center}
.sx-chest .chv>*{width:100%!important;height:100%!important}
.sx-odds{position:relative;text-align:center;font-size:calc(var(--s)*1.45);line-height:1.4;font-weight:700;padding:0 calc(var(--s)*.6)}
.sx-tabs{position:absolute;z-index:6;left:0;right:0;bottom:0;height:calc(var(--s)*5.8);padding:calc(var(--s)*.7) calc(var(--s)*1.4 + env(safe-area-inset-right)) calc(var(--s)*.7) calc(var(--s)*1.4 + env(safe-area-inset-left));display:flex;justify-content:center;gap:calc(var(--s)*.6);background:linear-gradient(#2a0a30,#1a0620);box-shadow:0 calc(var(--s)*-.25) 0 #d9a23a}
.sx-tabs button{flex:0 1 auto;border:0;cursor:pointer;font:inherit;font-weight:800;font-size:calc(var(--s)*1.6);color:#f3dcff;padding:0 calc(var(--s)*1);border-radius:calc(var(--s)*1);background:#4a1b58;white-space:nowrap;box-shadow:inset 0 calc(var(--s)*-.3) 0 rgba(0,0,0,.28)}
.sx-tabs button.on{background:linear-gradient(#ffe27a,#f0a21c);color:#5a2c00}
/* locker */
.sx-stage{position:absolute;top:calc(var(--s)*6.4);bottom:0;right:0;width:44%;touch-action:none;cursor:grab}
.sx-stage canvas{position:absolute;inset:0;width:100%;height:100%}
.sx-hint{position:absolute;left:0;right:0;top:calc(var(--s)*1.6);text-align:center;font-weight:700;font-size:calc(var(--s)*1.5);opacity:.75;pointer-events:none;text-shadow:0 1px 2px #000}
.sx-bar{position:absolute;left:calc(var(--s)*2);right:calc(var(--s)*2 + env(safe-area-inset-right));bottom:calc(var(--s)*1.4);height:calc(var(--s)*6.6);display:flex;align-items:center;gap:calc(var(--s)*1.2);padding:0 calc(var(--s)*1.4);border-radius:calc(var(--s)*1.6);background:rgba(18,4,24,.78);border:calc(var(--s)*.25) solid rgba(255,214,120,.5)}
.sx-bar .nm{flex:1;min-width:0;font-weight:800;font-size:calc(var(--s)*2.2);line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sx-bar .nm small{display:block;font-size:calc(var(--s)*1.5);font-weight:800}
.sx-buy{flex:none;min-width:calc(var(--s)*14);height:calc(var(--s)*4.8);padding:0 calc(var(--s)*1.6);border-radius:calc(var(--s)*1.3);display:flex;align-items:center;justify-content:center;gap:calc(var(--s)*.6);font-weight:800;font-size:calc(var(--s)*2.3);background:linear-gradient(#8ee04e,#3fa316);box-shadow:0 calc(var(--s)*.45) 0 #23660a,inset 0 calc(var(--s)*.2) 0 rgba(255,255,255,.45);text-shadow:0 calc(var(--s)*.18) 0 rgba(0,0,0,.45)}
.sx-buy b{font-family:'Lilita One',sans-serif;font-weight:400;direction:ltr}
.sx-buy.no{background:linear-gradient(#b7a5bd,#7d6c86);box-shadow:0 calc(var(--s)*.45) 0 #4c3f54}
.sx-buy.eq{background:linear-gradient(#ffe27a,#f0a21c);box-shadow:0 calc(var(--s)*.45) 0 #a86408;color:#5a2c00;text-shadow:none}
.sx-cats{position:absolute;z-index:3;top:calc(var(--s)*7.8);bottom:calc(var(--s)*1.2);right:44%;width:calc(var(--s)*12.6);display:flex;flex-direction:column;gap:calc(var(--s)*.5)}
.sx-cats button{flex:1;min-height:0;border:0;cursor:pointer;font:inherit;font-weight:800;font-size:calc(var(--s)*1.6);line-height:1.05;color:#f3dcff;border-radius:calc(var(--s)*1);background:#4a1b58;display:flex;align-items:center;gap:calc(var(--s)*.6);padding:0 calc(var(--s)*.5);box-shadow:inset 0 calc(var(--s)*-.28) 0 rgba(0,0,0,.28);white-space:nowrap}
.sx-cats button img{height:calc(var(--s)*3.4);width:calc(var(--s)*3.4);object-fit:contain;flex:none}
.sx-cats button.on{background:linear-gradient(#ffe27a,#f0a21c);color:#5a2c00}
.sx-items{position:absolute;top:calc(var(--s)*7);bottom:0;left:env(safe-area-inset-left);right:calc(44% + var(--s)*13.2);overflow-y:auto;overflow-x:hidden;scrollbar-width:none;-webkit-overflow-scrolling:touch;display:grid;align-content:start;grid-template-columns:repeat(auto-fill,minmax(calc(var(--s)*11.6),1fr));grid-auto-rows:calc(var(--s)*15.6);gap:calc(var(--s)*1.3);padding:calc(var(--s)*.9) calc(var(--s)*1) calc(var(--s)*2) calc(var(--s)*1.6)}
.sx-items::-webkit-scrollbar{display:none}
.sx-items .sx-c.sel{outline:calc(var(--s)*.45) solid #fff;outline-offset:calc(var(--s)*.1)}
.sx-pop{animation:sxpop .35s cubic-bezier(.2,1.8,.4,1)}
@keyframes sxpop{0%{transform:scale(.9)}50%{transform:scale(1.08)}100%{transform:none}}

.mapc{position:absolute;z-index:6;display:flex;align-items:center;gap:calc(var(--u)*12);padding:calc(var(--u)*6);direction:rtl;border:calc(var(--u)*3) solid #f0c35a;border-radius:calc(var(--u)*20);background:linear-gradient(#5a2f6c,#33184a);box-shadow:0 calc(var(--u)*6) 0 #1c0c2c,inset 0 2px 0 rgba(255,255,255,.22);color:#fff;font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.mapc:active{transform:translateY(calc(var(--u)*4))}.mapc i{width:calc(var(--u)*140);height:100%;border-radius:calc(var(--u)*13);background:#22103a center/cover;display:flex;align-items:center;justify-content:center;font:900 calc(var(--u)*44) 'Baloo Bhaijaan 2',sans-serif;color:#ffd45e}
.mapc span{flex:1;text-align:right;line-height:1.15;font-family:'Baloo Bhaijaan 2','Tajawal',sans-serif}.mapc small{display:block;font-size:calc(var(--u)*24);color:#ffdf9a}.mapc b{font-size:calc(var(--u)*38);font-weight:800}.mapc em{font:900 calc(var(--u)*40) sans-serif;color:#ffd45e;padding-left:calc(var(--u)*6)}
.mapc.pop i{animation:mapcp .3s}@keyframes mapcp{50%{transform:scale(1.12)}}
`; document.head.appendChild(st);
})();
