/* ===== 08zzm4 main menu: language / sound / settings in one tidy row under the coin and gem bars
   They used to float over the right edge of the SANDAL ROYALE logo. Now the three are the same round buttons
   (same size, same frame), lined up at the top-right under the currency bars, clear of the logo and the big buttons. ===== */
(function () {
  const st = document.createElement('style');
  st.textContent = `
.m3tr .m4ic{display:flex;justify-content:flex-end;gap:calc(var(--u)*18);margin-top:calc(var(--u)*2);padding-right:calc(var(--u)*4)}
.m3tr .m4ic>button{position:relative!important;left:auto!important;top:auto!important;right:auto!important;bottom:auto!important;width:calc(var(--u)*84)!important;height:calc(var(--u)*84)!important;flex:none;
  border-radius:50%;border:calc(var(--u)*5) solid #ffd46a;background:radial-gradient(circle at 40% 30%,#8a5ab8,#4a2272 62%,#2e1248);
  box-shadow:0 calc(var(--u)*6) 0 #1e0a32,0 calc(var(--u)*10) calc(var(--u)*12) rgba(0,0,0,.4),inset 0 calc(var(--u)*3) 0 rgba(255,255,255,.22);
  color:#fff;display:flex;align-items:center;justify-content:center;padding:0;margin:0;cursor:pointer;transform:none}
.m3tr .m4ic>button:active{transform:translateY(calc(var(--u)*4));box-shadow:0 calc(var(--u)*2) 0 #1e0a32}
.m3tr .m4ic>button small{display:none}
.m3tr .m4ic>.langb b{font-size:calc(var(--u)*32);-webkit-text-stroke:calc(var(--u)*5) #2a0a4a}
.m3tr .m4ic>.sndb svg{width:calc(var(--u)*44);height:calc(var(--u)*44);filter:drop-shadow(0 calc(var(--u)*2) 0 #1e0a32)}
.m3tr .m4ic>.sndb.off{background:radial-gradient(circle at 40% 30%,#ff8a7a,#d0343a 60%,#8a1420)}
.m3tr .m4ic>.gearb svg{width:64%;height:64%;filter:drop-shadow(0 calc(var(--u)*2) 0 #1e0a32);transition:transform .3s;pointer-events:none}
.m3tr .m4ic>.gearb:active svg{transform:rotate(60deg)}
/* «العب» on the vs-computer card: the entry fee sits in a clear coin badge */
.l2b .l2go small{font-size:.9em;padding:.05em .45em;gap:.2em;background:rgba(90,30,0,.22)}
.l2b .l2go small .ci{width:1.05em;height:1.05em}
`;
  document.head.appendChild(st);
  const GEAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" stroke="#2a0a4a" stroke-width="1.4" stroke-linejoin="round" d="M10.3 1.8h3.4l.5 2.6a8 8 0 0 1 2 .8l2.2-1.5 2.4 2.4-1.5 2.2a8 8 0 0 1 .8 2l2.6.5v3.4l-2.6.5a8 8 0 0 1-.8 2l1.5 2.2-2.4 2.4-2.2-1.5a8 8 0 0 1-2 .8l-.5 2.6h-3.4l-.5-2.6a8 8 0 0 1-2-.8l-2.2 1.5-2.4-2.4 1.5-2.2a8 8 0 0 1-.8-2l-2.6-.5v-3.4l2.6-.5a8 8 0 0 1 .8-2L3.5 6.1l2.4-2.4 2.2 1.5a8 8 0 0 1 2-.8z"/><circle cx="12" cy="12" r="3.6" fill="#4a2272" stroke="#2a0a4a" stroke-width="1.2"/></svg>';
  const tidy = menu => {
    const art = menu.secs && menu.secs.main && menu.secs.main.querySelector('.art'); if (!art) return;
    const tr = art.querySelector('.m3tr'); if (!tr) return;
    let row = tr.querySelector('.m4ic'); if (!row) { row = document.createElement('div'); row.className = 'm4ic'; tr.appendChild(row); }
    ['.langb', '.sndb', '.gearb'].forEach(sel => { const b = art.querySelector(sel); if (b && b.parentNode !== row) row.appendChild(b); });
    const g = row.querySelector('.gearb'); if (g && !g.querySelector('svg')) g.innerHTML = GEAR;
  };
  const go = MenuController.prototype.go;
  MenuController.prototype.go = function (name, ...r) { const out = go.call(this, name, ...r); try { tidy(this); } catch (e) { } return out; };
})();
