/* ===== 08r rewards: daily gift chest (7-day streak), chests bought with coins / gems, tap-to-crack opening show,
   flying coins into the counter. Everything is local saved state (Profile, localStorage); no real money anywhere here.
   Chest odds are shown to the player in the shop («نسب الحظ»). Items come from SHOP_ITEMS (only ones the player does
   not own yet, so there are no duplicates); when nothing is left in a rarity the chest gives coins instead. ===== */
const RARITY = {
  common: { n: 'عادي', c: '#6fd3ff', c2: '#1d6fd6' },
  rare: { n: 'نادر', c: '#d48bff', c2: '#7a2bd6' },
  legend: { n: 'أسطوري', c: '#ffd75e', c2: '#e07a10' }
};
const rarityOf = it => it.price <= 200 ? 'common' : it.price <= 400 ? 'rare' : 'legend';
const CHESTS = {
  daily: { n: 'هدية اليوم', odds: { common: 55, rare: 35, legend: 10 } },
  wood: { n: 'صندوق النعال', price: 300, cur: 'coins', odds: { common: 60, rare: 32, legend: 8 }, coins: [20, 60] },
  royal: { n: 'الصندوق الملكي', price: 20, cur: 'gems', odds: { common: 0, rare: 65, legend: 35 }, coins: [150, 250] }
};
// day 1..7 of the login streak (day 7 is the big one); `item` = chance of a bonus item
const DAILY_STEPS = [
  { coins: 50, item: 0.25 }, { coins: 70, item: 0.25 }, { coins: 90, gems: 2, item: 0.3 }, { coins: 120, item: 0.35 },
  { coins: 150, gems: 3, item: 0.4 }, { coins: 200, item: 0.5 }, { coins: 300, gems: 10, item: 1, min: 'rare' }
];
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

const Rewards = {
  gift() { const g = Profile.d.gift || (Profile.d.gift = { last: '', streak: 0 }); return g; },
  giftReady() { return this.gift().last !== today(); },
  // which streak day the NEXT claim would be (1..7)
  nextDay() { const g = this.gift(); if (!this.giftReady()) return g.streak; return g.last === yesterday() ? (g.streak % 7) + 1 : 1; },
  msToMidnight() { const d = new Date(), m = new Date(d); m.setHours(24, 0, 0, 0); return m - d; },
  _pickItem(odds, min) {
    const free = r => SHOP_ITEMS.filter(i => i.price > 0 && !Profile.owns(i.id) && rarityOf(i) === r);
    const order = ['common', 'rare', 'legend'], lo = min ? order.indexOf(min) : 0;
    let tot = 0; const w = order.map((r, i) => { const x = i < lo || !free(r).length ? 0 : (odds[r] || 0); tot += x; return x; });
    if (!tot) { for (let i = order.length - 1; i >= 0; i--) if (free(order[i]).length) { const f = free(order[i]); return f[Math.floor(Math.random() * f.length)]; } return null; }
    let x = Math.random() * tot, k = 0; while (x >= w[k]) { x -= w[k]; k++; }
    const f = free(order[k]); return f[Math.floor(Math.random() * f.length)];
  },
  // returns the list of rewards and applies them to the profile
  _grant(list) {
    const d = Profile.d;
    list.forEach(r => { if (r.t === 'coins') d.coins += r.v; else if (r.t === 'gems') d.gems += r.v; else if (r.t === 'item') d.owned[r.it.id] = 1; });
    Profile.save(); return list;
  },
  claimDaily() {
    if (!this.giftReady()) return null;
    const day = this.nextDay(), S = DAILY_STEPS[day - 1], out = [{ t: 'coins', v: S.coins }];
    if (S.gems) out.push({ t: 'gems', v: S.gems });
    if (Math.random() < S.item) { const it = this._pickItem(CHESTS.daily.odds, S.min); if (it) out.push({ t: 'item', it, r: rarityOf(it) }); else out.push({ t: 'coins', v: 150 }); }
    const g = this.gift(); g.last = today(); g.streak = day;
    return { kind: day === 7 ? 'royal' : 'daily', day, list: this._grant(out) };
  },
  buy(kind) {
    const C = CHESTS[kind], d = Profile.d; if (!C || !C.price) return { ok: false };
    if (d[C.cur] < C.price) return { ok: false, need: C.price - d[C.cur], cur: C.cur };
    d[C.cur] -= C.price;
    const out = [], it = this._pickItem(C.odds);
    if (it) out.push({ t: 'item', it, r: rarityOf(it) }); else out.push({ t: 'coins', v: Math.round(C.price * (C.cur === 'gems' ? 30 : 1.4)) });
    const [a, b] = C.coins; out.unshift({ t: 'coins', v: a + Math.round(Math.random() * (b - a) / 10) * 10 });
    return { ok: true, kind, list: this._grant(out) };
  }
};
window.Rewards = Rewards;

// level-ups now also give gems (5 per new level), so the gem counter means something
(function () {
  const orig = Profile.finishMatch.bind(Profile);
  Profile.finishMatch = function (r) {
    const res = orig(r);
    if (res && res.levelUp) { Profile.d.gems += 5; Profile.save(); res.gems = 5; res.news.push('+5 💎 مكافأة المستوى الجديد'); }
    return res;
  };
})();

/* ---------------- sounds (synthesized, same engine as the rest of the game) ---------------- */
(function () {
  const A = SR_AUDIO, base = A.sfx.bind(A);
  A.sfx = function (name, pos, vol) {
    const extra = ['chestDrop', 'chestShake', 'chestOpen', 'reveal', 'reveal2', 'reveal3', 'coinTick', 'whoosh', 'pop', 'sparkle'];
    if (!extra.includes(name)) return base(name, pos, vol);
    if (!this.ctx || !this.on || this.ctx.state !== 'running') return;
    const c = this.ctx, t = c.currentTime, o = this.sfxBus, v = vol == null ? 1 : vol;
    switch (name) {
      case 'chestDrop': this._osc('sine', 110, t, 0.35, 0.8 * v, o, 40); this._nz(t, 0.12, 0.4 * v, o, 'lowpass', 600);
        for (let i = 0; i < 4; i++) this._nz(t + 0.08 + i * 0.05, 0.04, 0.15 * v, o, 'bandpass', 900 + i * 200, 3); break;
      case 'chestShake': { const p = 1 + (pos || 0) * 0.25;   // pos = shake level 0..3 (rising pitch)
        for (let i = 0; i < 5; i++) this._nz(t + i * 0.035, 0.035, 0.22 * v, o, 'bandpass', (700 + Math.random() * 300) * p, 4);
        this._osc('sine', 180 * p, t, 0.12, 0.35 * v, o, 90 * p); this._osc('triangle', 880 * p, t + 0.02, 0.18, 0.06 * v, o, 1320 * p); break; }
      case 'chestOpen': this._nz(t, 0.5, 0.35 * v, o, 'bandpass', 300, 0.8, 5000, 0.02); this._osc('sine', 90, t, 0.4, 0.7 * v, o, 45);
        ['D5', 'F#5', 'A5', 'D6'].forEach((k, i) => { this._osc('triangle', this.NOTE(k), t + 0.12 + i * 0.05, 0.6, 0.12 * v, o); this._pluck(this.NOTE(k), t + 0.12 + i * 0.05, 0.4 * v, o, 0.6); }); break;
      case 'reveal': ['A5', 'E6'].forEach((k, i) => this._osc('sine', this.NOTE(k), t + i * 0.07, 0.3, 0.18 * v, o)); break;
      case 'reveal2': ['D5', 'F#5', 'A5', 'D6'].forEach((k, i) => { this._osc('triangle', this.NOTE(k), t + i * 0.07, 0.4, 0.14 * v, o); }); this._nz(t + 0.25, 0.5, 0.1 * v, o, 'highpass', 6000); break;
      case 'reveal3': ['D4', 'A4', 'D5', 'F#5', 'A5', 'D6', 'F#6'].forEach((k, i) => { this._pluck(this.NOTE(k), t + i * 0.06, 0.55 * v, o, 0.9); this._osc('sine', this.NOTE(k), t + i * 0.06, 0.9, 0.08 * v, o); });
        this._osc('sine', 60, t, 0.6, 0.6 * v, o, 30); for (let i = 0; i < 5; i++) this._clap(t + 0.45 + i * 0.12, 0.6 * v, o); this._nz(t + 0.3, 1.4, 0.12 * v, o, 'highpass', 7000, 1, 3000); break;
      case 'coinTick': this._osc('sine', 1900 + Math.random() * 500, t, 0.07, 0.12 * v, o); this._osc('triangle', 3200, t, 0.04, 0.04 * v, o); break;
      case 'whoosh': this._nz(t, 0.35, 0.3 * v, o, 'bandpass', 400, 1.2, 3000, 0.08); break;
      case 'pop': this._osc('sine', 600, t, 0.09, 0.35 * v, o, 1400); this._nz(t, 0.03, 0.15 * v, o, 'highpass', 3000); break;
      case 'sparkle': for (let i = 0; i < 4; i++) this._osc('sine', 2600 + Math.random() * 1800, t + i * 0.05, 0.12, 0.05 * v, o); break;
    }
  };
})();

// phone feel: real haptics inside the iPhone app (Capacitor Haptics), vibration on Android browsers
const Buzz = (k) => {
  if (Profile.d.settings && Profile.d.settings.vibrate === false) return;
  try { const H = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Haptics; if (H) { k === 'heavy' || k === 'medium' || k === 'light' ? H.impact({ style: k.toUpperCase() }) : H.notification({ type: 'SUCCESS' }); return; } } catch (e) { }
  try { navigator.vibrate && navigator.vibrate(k === 'heavy' ? 40 : k === 'success' ? [30, 40, 60] : 15); } catch (e) { }
};

/* ---------------- chest artwork (SVG, base + lid so the lid can fly off) ---------------- */
const CHEST_COL = {
  daily: { w1: '#c9773a', w2: '#7a3e17', w3: '#4e240b', m1: '#fff1a8', m2: '#f2b532', m3: '#9a5a07', gem: '#ff4d6d' },
  wood: { w1: '#b9875a', w2: '#6e4526', w3: '#3d230f', m1: '#e9eef5', m2: '#a8b3c2', m3: '#55606f', gem: '#45c4ff' },
  royal: { w1: '#a04bf0', w2: '#5a1aa0', w3: '#300b5c', m1: '#fff1a8', m2: '#f2b532', m3: '#9a5a07', gem: '#ff4dd2' }
};
function chestSVG(kind) {
  const C = CHEST_COL[kind] || CHEST_COL.daily, id = 'cg' + kind;
  const defs = '<defs><linearGradient id="' + id + 'w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + C.w1 + '"/><stop offset=".6" stop-color="' + C.w2 + '"/><stop offset="1" stop-color="' + C.w3 + '"/></linearGradient>' +
    '<linearGradient id="' + id + 'm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + C.m1 + '"/><stop offset=".45" stop-color="' + C.m2 + '"/><stop offset="1" stop-color="' + C.m3 + '"/></linearGradient>' +
    '<radialGradient id="' + id + 'g" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="' + C.gem + '"/><stop offset="1" stop-color="#2a0614"/></radialGradient></defs>';
  const base = '<svg class="cb" viewBox="0 0 200 200">' + defs +
    '<ellipse cx="100" cy="188" rx="86" ry="10" fill="rgba(0,0,0,.35)"/>' +
    '<rect x="18" y="96" width="164" height="88" rx="14" fill="url(#' + id + 'w)" stroke="#2a1205" stroke-width="5"/>' +
    '<path d="M24 126h152M24 154h152" stroke="rgba(0,0,0,.28)" stroke-width="3"/><path d="M26 106h148" stroke="rgba(255,255,255,.25)" stroke-width="3"/>' +
    '<rect x="34" y="96" width="20" height="88" fill="url(#' + id + 'm)" stroke="#2a1205" stroke-width="4"/><rect x="146" y="96" width="20" height="88" fill="url(#' + id + 'm)" stroke="#2a1205" stroke-width="4"/>' +
    '<rect x="78" y="100" width="44" height="46" rx="9" fill="url(#' + id + 'm)" stroke="#2a1205" stroke-width="4"/>' +
    '<path d="M100 112l9 10-9 13-9-13z" fill="url(#' + id + 'g)" stroke="#2a1205" stroke-width="2.5"/></svg>';
  const lid = '<svg class="cl" viewBox="0 0 200 200">' +
    '<path d="M18 100V78c0-34 30-52 82-52s82 18 82 52v22z" fill="url(#' + id + 'w)" stroke="#2a1205" stroke-width="5" stroke-linejoin="round"/>' +
    '<path d="M30 70c8-22 36-32 70-32s62 10 70 32" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="4" stroke-linecap="round"/>' +
    '<path d="M34 100V66c3-14 10-22 20-28v62zM166 100V66c-3-14-10-22-20-28v62z" fill="url(#' + id + 'm)" stroke="#2a1205" stroke-width="4" stroke-linejoin="round"/>' +
    '<rect x="14" y="92" width="172" height="14" rx="6" fill="url(#' + id + 'm)" stroke="#2a1205" stroke-width="4"/>' +
    '<rect x="86" y="94" width="28" height="22" rx="5" fill="url(#' + id + 'm)" stroke="#2a1205" stroke-width="3.5"/></svg>';
  return base + lid;
}

/* ---------------- styles ---------------- */
(function () {
  const st = document.createElement('style'); st.textContent = `
/* main-menu gift button */
.giftb{position:absolute;z-index:6;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;border:0;background:none;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
.giftb .gc{position:relative;width:100%;aspect-ratio:1;animation:gbob 2.2s ease-in-out infinite;filter:drop-shadow(0 calc(var(--u)*6) calc(var(--u)*6) rgba(0,0,0,.5))}
.giftb .gc svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.giftb.ready .gc{animation:gwig 2.4s ease-in-out infinite}
.giftb.ready::before{content:"";position:absolute;left:50%;top:42%;width:150%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;
  background:conic-gradient(from 0deg,rgba(255,220,120,0) 0 8%,rgba(255,220,120,.5) 10%,rgba(255,220,120,0) 12% 24%,rgba(255,220,120,.5) 26%,rgba(255,220,120,0) 28% 41%,rgba(255,220,120,.5) 43%,rgba(255,220,120,0) 45% 58%,rgba(255,220,120,.5) 60%,rgba(255,220,120,0) 62% 74%,rgba(255,220,120,.5) 76%,rgba(255,220,120,0) 78% 91%,rgba(255,220,120,.5) 93%,rgba(255,220,120,0) 95%);
  -webkit-mask:radial-gradient(circle,#000 20%,transparent 68%);mask:radial-gradient(circle,#000 20%,transparent 68%);animation:spin 7s linear infinite;pointer-events:none}
.giftb .gl{margin-top:calc(var(--u)*-6);font:400 calc(var(--u)*30)/1.1 var(--f-display);color:#fff6d0;white-space:nowrap;
  -webkit-text-stroke:calc(var(--u)*7) #3a1606;paint-order:stroke fill;text-shadow:0 calc(var(--u)*3) 0 #3a1606}
.giftb .gt{font:800 calc(var(--u)*22)/1 var(--f-body);color:#ffe9a8;white-space:nowrap;-webkit-text-stroke:calc(var(--u)*6) #3a1606;paint-order:stroke fill;margin-top:calc(var(--u)*4)}
.giftb .gbadge{position:absolute;top:2%;right:4%;width:calc(var(--u)*44);height:calc(var(--u)*44);border-radius:50%;background:radial-gradient(circle at 35% 30%,#ff8a8a,#e01e3c 60%,#8a0a1e);
  color:#fff;font:900 calc(var(--u)*30)/calc(var(--u)*44) var(--f-body);text-align:center;border:calc(var(--u)*3) solid #fff;box-shadow:0 0 calc(var(--u)*14) rgba(255,60,80,.9);animation:bpulse 1s ease-in-out infinite;z-index:2}
.giftb:active .gc{transform:scale(.92)}
@keyframes gbob{0%,100%{transform:translateY(0)}50%{transform:translateY(calc(var(--u)*-8))}}
@keyframes gwig{0%,62%,100%{transform:translateY(0) rotate(0) scale(1)}66%{transform:translateY(calc(var(--u)*-14)) rotate(-7deg) scale(1.06)}70%{transform:rotate(6deg) scale(1.06)}74%{transform:rotate(-5deg)}78%{transform:rotate(3deg)}84%{transform:translateY(0) rotate(0) scale(.97,1.03)}88%{transform:scale(1.03,.97)}}
@keyframes bpulse{0%,100%{transform:scale(1)}50%{transform:scale(1.18)}}
@keyframes spin{to{transform:translate(-50%,-50%) rotate(360deg)}}

/* chest opening show */
#sr-chest{position:fixed;inset:0;z-index:130;display:none;overflow:hidden;font-family:var(--f-body);color:#fff;touch-action:none;-webkit-user-select:none;user-select:none;
  background:radial-gradient(ellipse at 50% 55%,#5a2a7a 0%,#2a0f3a 45%,#0e0414 100%)}
#sr-chest.on{display:block;animation:fadein .25s ease-out}
#sr-chest .cbg{position:absolute;inset:-4%;background:url(art/L/main.jpg) center/cover no-repeat;filter:blur(10px) brightness(.4) saturate(1.2)}
#sr-chest .cbg::after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 50% 58%,rgba(120,50,150,.35),rgba(10,3,15,.75) 75%)}
#sr-chest .rays{position:absolute;left:50%;top:52%;width:240vmax;height:240vmax;transform:translate(-50%,-50%);opacity:.0;transition:opacity .6s;
  background:repeating-conic-gradient(from 0deg,rgba(255,255,255,.10) 0 6deg,rgba(255,255,255,0) 6deg 18deg);animation:spin 18s linear infinite;
  -webkit-mask:radial-gradient(circle,#000 0,transparent 32%);mask:radial-gradient(circle,#000 0,transparent 32%)}
#sr-chest.lit .rays{opacity:1}
#sr-chest .halo{position:absolute;left:50%;top:56%;width:70vmin;height:70vmin;transform:translate(-50%,-50%) scale(.6);border-radius:50%;opacity:0;transition:opacity .4s,transform .5s;
  background:radial-gradient(circle,var(--rc,#ffd75e) 0,rgba(255,255,255,0) 62%)}
#sr-chest.lit .halo{opacity:.55;transform:translate(-50%,-50%) scale(1)}
#sr-chest canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#sr-chest .ch{position:absolute;left:50%;top:60%;width:56vmin;height:56vmin;transform:translate(-50%,-50%);will-change:transform}
#sr-chest .ch svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
#sr-chest .ch .cl{transform-origin:50% 52%;transition:transform .55s cubic-bezier(.2,1.6,.4,1),opacity .5s}
#sr-chest .ch .glow{position:absolute;left:12%;right:12%;top:44%;height:8%;border-radius:50%;background:#fff6c8;opacity:0;filter:blur(calc(var(--g,0)*1vmin + 2px));transition:opacity .2s,filter .2s;mix-blend-mode:screen}
#sr-chest .ch.drop{animation:cdrop .75s cubic-bezier(.3,1.5,.5,1) both}
#sr-chest .ch.sh1{animation:csh .35s ease-out}
#sr-chest .ch.sh2{animation:csh2 .4s ease-out}
#sr-chest .ch.sh3{animation:csh3 .45s ease-out}
#sr-chest .ch.idle .cb,#sr-chest .ch.idle .cl{animation:cbreath 1.4s ease-in-out infinite}
#sr-chest.open .ch .cl{transform:translate(0,-60vmin) rotate(-38deg);opacity:0}
#sr-chest.open .ch{animation:cpop .5s ease-out both}
#sr-chest .tap{position:absolute;left:0;right:0;bottom:7%;text-align:center;font:400 6vmin/1.2 var(--f-display);color:#fff4c2;-webkit-text-stroke:1.2vmin #3a1606;paint-order:stroke fill;animation:tapb 1s ease-in-out infinite}
#sr-chest .ttl{position:absolute;left:0;right:0;top:5%;text-align:center;font:400 7.5vmin/1.2 var(--f-display);color:#fff;-webkit-text-stroke:1.4vmin #3a1606;paint-order:stroke fill;text-shadow:0 .8vmin 0 #3a1606}
#sr-chest .ttl small{display:block;font:800 3.6vmin/1.3 var(--f-body);-webkit-text-stroke:.8vmin #3a1606;color:#ffe08a}
#sr-chest .flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}
#sr-chest .flash.go{animation:flash .7s ease-out}
#sr-chest .cards{position:absolute;left:0;right:0;top:20%;bottom:20%;display:flex;align-items:center;justify-content:center;gap:3vmin;pointer-events:none}
#sr-chest .rc{position:relative;width:30vmin;height:40vmin;perspective:80vmin}
#sr-chest .rc .in{position:absolute;inset:0;border-radius:3vmin;transform-style:preserve-3d;transform:translateY(40vmin) scale(.3) rotateY(180deg);opacity:0;transition:transform .7s cubic-bezier(.2,1.5,.4,1),opacity .25s}
#sr-chest .rc.show .in{transform:none;opacity:1}
#sr-chest .rc .fc{position:absolute;inset:0;border-radius:3vmin;backface-visibility:hidden;-webkit-backface-visibility:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1vmin;
  background:linear-gradient(160deg,var(--c1),var(--c2));border:.8vmin solid #fff;box-shadow:0 0 0 .6vmin #3a1606,0 0 6vmin var(--c1);overflow:hidden}
#sr-chest .rc .fc::after{content:"";position:absolute;inset:-50%;background:linear-gradient(115deg,transparent 40%,rgba(255,255,255,.65) 50%,transparent 60%);transform:translateX(-60%);animation:shine 2.2s ease-in-out infinite 1s}
#sr-chest .rc img{width:80%;height:auto;filter:drop-shadow(0 .8vmin 0 rgba(0,0,0,.35))}
#sr-chest .rc .ic{width:15vmin;height:15vmin;filter:drop-shadow(0 .8vmin 0 rgba(0,0,0,.35))}#sr-chest .rc .ic svg,#sr-chest .rc .ic img{width:100%;height:100%;object-fit:contain}
#sr-chest .rc b{font:400 4.6vmin/1.1 var(--f-display);-webkit-text-stroke:1vmin #3a1606;paint-order:stroke fill;text-align:center;padding:0 1vmin}
#sr-chest .rc .rl{position:absolute;top:1.6vmin;left:50%;transform:translateX(-50%);padding:.5vmin 2.4vmin;border-radius:3vmin;background:#3a1606;color:var(--c1);font:900 3vmin/1.2 var(--f-body);white-space:nowrap;border:.4vmin solid var(--c1);z-index:3}
#sr-chest .rc.legend .fc{animation:lglow 1.2s ease-in-out infinite}
#sr-chest .rc.legend::before,#sr-chest .rc.rare::before{content:"";position:absolute;left:50%;top:50%;width:90vmin;height:90vmin;transform:translate(-50%,-50%);opacity:0;transition:opacity .5s .2s;
  background:repeating-conic-gradient(from 0deg,var(--c1) 0 5deg,transparent 5deg 15deg);-webkit-mask:radial-gradient(circle,#000 0,transparent 45%);mask:radial-gradient(circle,#000 0,transparent 45%);animation:spin 6s linear infinite}
#sr-chest .rc.rare::before{width:60vmin;height:60vmin}
#sr-chest .rc.show::before{opacity:.55}
#sr-chest .stamp{position:absolute;left:50%;top:50%;z-index:5;pointer-events:none;font:400 15vmin/1 var(--f-display);color:var(--c1);-webkit-text-stroke:2.2vmin #3a1606;paint-order:stroke fill;
  text-shadow:0 1.4vmin 0 #3a1606,0 0 6vmin var(--c1);white-space:nowrap;animation:stamp 1.15s cubic-bezier(.2,1.6,.4,1) both}
@keyframes stamp{0%{transform:translate(-50%,-50%) scale(3) rotate(-12deg);opacity:0}25%{transform:translate(-50%,-50%) scale(.9) rotate(-6deg);opacity:1}35%{transform:translate(-50%,-50%) scale(1.05) rotate(-6deg)}75%{transform:translate(-50%,-50%) scale(1) rotate(-6deg);opacity:1}100%{transform:translate(-50%,-90%) scale(.8) rotate(-6deg);opacity:0}}
#sr-chest .rc .nn{direction:ltr;unicode-bidi:isolate;font:400 7vmin/1 var(--f-display);color:#fff;-webkit-text-stroke:1.2vmin #3a1606;paint-order:stroke fill}
#sr-chest .ok{position:absolute;left:50%;bottom:6%;transform:translateX(-50%) scale(0);min-width:34vmin;padding:1.6vmin 5vmin;border:0;border-radius:4vmin;cursor:pointer;
  font:400 5.4vmin/1.2 var(--f-display);color:#3a1606;background:linear-gradient(#fff2a0,#f6b93b 55%,#d0800f);box-shadow:0 1.2vmin 0 #8a4a06,0 1.6vmin 2vmin rgba(0,0,0,.5);transition:transform .45s cubic-bezier(.2,1.8,.4,1)}
#sr-chest .ok.on{transform:translateX(-50%) scale(1)}
#sr-chest .ok:active{transform:translateX(-50%) translateY(1vmin) scale(.98);box-shadow:0 .2vmin 0 #8a4a06}
#sr-chest.shake{animation:scrsh .5s ease-out}
@keyframes cdrop{0%{transform:translate(-50%,-160%) scale(.7,1.3)}55%{transform:translate(-50%,-50%) scale(1.25,.75)}72%{transform:translate(-50%,-56%) scale(.92,1.08)}86%{transform:translate(-50%,-50%) scale(1.05,.95)}100%{transform:translate(-50%,-50%) scale(1)}}
@keyframes csh{0%{transform:translate(-50%,-50%) scale(1.12,.88)}25%{transform:translate(-50%,-50%) rotate(-6deg) scale(1.05)}50%{transform:translate(-50%,-50%) rotate(5deg)}75%{transform:translate(-50%,-50%) rotate(-3deg)}100%{transform:translate(-50%,-50%)}}
@keyframes csh2{0%{transform:translate(-50%,-50%) scale(1.18,.82)}20%{transform:translate(-50%,-58%) rotate(-10deg) scale(1.1)}40%{transform:translate(-50%,-50%) rotate(9deg)}60%{transform:translate(-50%,-53%) rotate(-7deg)}80%{transform:translate(-50%,-50%) rotate(4deg)}100%{transform:translate(-50%,-50%)}}
@keyframes csh3{0%{transform:translate(-50%,-50%) scale(1.25,.75)}15%{transform:translate(-50%,-64%) rotate(-14deg) scale(1.15)}30%{transform:translate(-50%,-50%) rotate(13deg) scale(1.1)}45%{transform:translate(-50%,-56%) rotate(-11deg)}60%{transform:translate(-50%,-50%) rotate(9deg)}80%{transform:translate(-50%,-52%) rotate(-4deg)}100%{transform:translate(-50%,-50%) scale(1.06)}}
@keyframes cbreath{0%,100%{transform:scale(1)}50%{transform:scale(1.03,.97)}}
@keyframes cpop{0%{transform:translate(-50%,-50%) scale(1.3,.7)}40%{transform:translate(-50%,-50%) scale(.9,1.1)}100%{transform:translate(-50%,-50%) scale(.75);opacity:.0}}
@keyframes flash{0%{opacity:0}12%{opacity:.95}100%{opacity:0}}
@keyframes tapb{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}}
@keyframes shine{0%,60%{transform:translateX(-60%)}100%{transform:translateX(60%)}}
@keyframes lglow{0%,100%{box-shadow:0 0 0 .6vmin #3a1606,0 0 6vmin var(--c1)}50%{box-shadow:0 0 0 .6vmin #3a1606,0 0 12vmin var(--c1),0 0 20vmin #fff}}
@keyframes scrsh{0%,100%{transform:none}20%{transform:translate(-1.2vmin,.8vmin)}40%{transform:translate(1vmin,-1vmin)}60%{transform:translate(-.8vmin,.6vmin)}80%{transform:translate(.5vmin,-.4vmin)}}
@keyframes fadein{from{opacity:0}to{opacity:1}}

/* flying coins / gems into the counters */
.flyc{position:fixed;z-index:140;width:34px;height:34px;margin:-17px 0 0 -17px;pointer-events:none;will-change:transform}
.flyc svg,.flyc img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 2px 2px rgba(0,0,0,.4))}
.cpop{animation:cpopn .28s ease-out}
@keyframes cpopn{0%{transform:scale(1)}40%{transform:scale(1.35)}100%{transform:scale(1)}}

/* chest shop tab */
.chests{display:grid;grid-template-columns:repeat(auto-fill,minmax(calc(var(--m)*190),1fr));gap:calc(var(--m)*12);margin:calc(var(--m)*8) 0}
.chests .ck{position:relative;border-radius:calc(var(--m)*16);padding:calc(var(--m)*10);text-align:center;background:linear-gradient(#4a2160,#2b1038);border:calc(var(--m)*3) solid #f6b93b;cursor:pointer}
.chests .ck.royal{background:linear-gradient(#6a2a9a,#300b5c)}
.chests .ck .cv{position:relative;width:70%;aspect-ratio:1;margin:0 auto;animation:gbob 2.4s ease-in-out infinite}
.chests .ck .cv svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.chests .ck b{display:block;font-family:var(--f-display);font-weight:400;font-size:calc(var(--m)*22)}
.chests .ck .pr{display:inline-flex;align-items:center;gap:6px;margin-top:4px;padding:4px 14px;border-radius:20px;background:linear-gradient(#fff2a0,#f6b93b 55%,#d0800f);color:#3a1606;font-weight:900;font-size:calc(var(--m)*18)}
.gi{height:1.15em;width:auto;vertical-align:-.2em}
.chests .ck .pr.no{filter:grayscale(.8);opacity:.7}
.chests .ck .od{font-size:calc(var(--m)*12.5);opacity:.85;margin-top:6px;line-height:1.5}
.chests .ck:active{transform:scale(.97)}
.streak{display:flex;gap:calc(var(--m)*6);justify-content:center;margin:calc(var(--m)*6) 0}
.streak i{font-style:normal;flex:1;max-width:calc(var(--m)*64);padding:calc(var(--m)*5) 0;border-radius:calc(var(--m)*10);background:rgba(255,255,255,.08);font-size:calc(var(--m)*12);font-weight:800;line-height:1.3}
.streak i.done{background:linear-gradient(#5fd068,#2a8a3a)} .streak i.next{background:linear-gradient(#fff2a0,#f6b93b);color:#3a1606;animation:bpulse 1s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){ .giftb .gc,.giftb.ready::before,#sr-chest .rays,.chests .ck .cv{animation:none!important} }
`; document.head.appendChild(st);
})();

// the exact coin and gem from the menu artwork (cut out by game-src/ui, 160 px)
const COIN_SVG = '<img alt="" draggable="false" src="ui/coin.png">';
const GEM_SVG = '<img alt="" draggable="false" src="ui/gem.png">';

/* ---------------- particles (one canvas, used by the chest show) ---------------- */
class Burst {
  constructor(cv) { this.cv = cv; this.g = cv.getContext('2d'); this.p = []; this.run = false; this._f = this._f.bind(this); }
  size() { const r = Math.min(2, window.devicePixelRatio || 1); this.r = r; this.cv.width = innerWidth * r; this.cv.height = innerHeight * r; }
  add(x, y, n, opt) {
    opt = opt || {}; const cols = opt.cols || ['#ffd75e', '#fff', '#ff9f43', '#ff6b9d', '#6fd3ff', '#a66bff'];
    for (let i = 0; i < n; i++) {
      const a = opt.up ? -Math.PI / 2 + (Math.random() - 0.5) * (opt.spread || 2.2) : Math.random() * Math.PI * 2, s = (opt.speed || 9) * (0.35 + Math.random() * 0.9);
      this.p.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: opt.grav == null ? 0.28 : opt.grav, life: 1, dl: 0.008 + Math.random() * 0.012, c: cols[(Math.random() * cols.length) | 0],
        k: opt.kind || (Math.random() < 0.55 ? 'conf' : 'star'), w: 5 + Math.random() * 7, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4 });
    }
    if (!this.run) { this.run = true; requestAnimationFrame(this._f); }
  }
  _f() {
    const g = this.g, r = this.r || 1; g.clearRect(0, 0, this.cv.width, this.cv.height);
    this.p = this.p.filter(q => q.life > 0);
    for (const q of this.p) {
      q.vy += q.g; q.vx *= 0.985; q.vy *= 0.985; q.x += q.vx; q.y += q.vy; q.rot += q.vr; q.life -= q.dl;
      g.save(); g.globalAlpha = Math.max(0, Math.min(1, q.life * 1.6)); g.translate(q.x * r, q.y * r); g.rotate(q.rot); g.fillStyle = q.c;
      if (q.k === 'conf') g.fillRect(-q.w * r / 2, -q.w * r / 4, q.w * r, q.w * r / 2);
      else if (q.k === 'spark') { g.globalCompositeOperation = 'lighter'; g.beginPath(); g.arc(0, 0, Math.max(0.1, q.w * r * 0.4 * q.life), 0, 7); g.fill(); }
      else { const s = q.w * r * 0.7; g.beginPath(); for (let i = 0; i < 8; i++) { const rr = i % 2 ? s * 0.4 : s; g.lineTo(Math.cos(i * Math.PI / 4) * rr, Math.sin(i * Math.PI / 4) * rr); } g.closePath(); g.fill(); }
      g.restore();
    }
    if (this.p.length) requestAnimationFrame(this._f); else this.run = false;
  }
}

/* ---------------- the opening show ---------------- */
const ChestShow = {
  el: null,
  _build() {
    const e = this.el = document.createElement('div'); e.id = 'sr-chest';
    e.innerHTML = '<div class="cbg"></div><div class="rays"></div><div class="halo"></div><canvas></canvas><div class="ttl"></div><div class="ch"><div class="glow"></div></div><div class="cards"></div><div class="flash"></div><div class="tap">اضغط للفتح!</div><button class="ok">تمام</button>';
    document.body.appendChild(e); this.fx = new Burst(e.querySelector('canvas'));
    e.addEventListener('pointerdown', ev => { if (ev.target.closest('.ok')) return; this._tap(ev); });
    e.querySelector('.ok').addEventListener('click', () => this._done());
    addEventListener('resize', () => this.fx.size());
  },
  // res = { kind, list, day? } ; onDone(list) runs after the show (counters fly then)
  play(res, menu, onDone) {
    if (!this.el) this._build();
    const e = this.el, ch = e.querySelector('.ch'), top = res.list.filter(r => r.t === 'item').map(r => r.r).sort((a, b) => ['common', 'rare', 'legend'].indexOf(b) - ['common', 'rare', 'legend'].indexOf(a))[0];
    this.res = res; this.menu = menu; this.onDone = onDone; this.taps = 0; this.need = 3; this.busy = true; this.top = top;
    e.className = 'on'; e.style.setProperty('--rc', top ? RARITY[top].c : '#ffd75e');
    e.querySelector('.ttl').innerHTML = (res.kind === 'royal' && res.day !== 7 ? CHESTS.royal.n : res.day ? 'هدية اليوم ' + res.day + ' من 7' : CHESTS[res.kind].n) + (res.day === 7 ? '<small>🔥 اليوم السابع! الهدية الكبيرة</small>' : res.day ? '<small>ارجع بكرة عشان هدية أكبر 🔥</small>' : '');
    ch.className = 'ch'; ch.innerHTML = '<div class="glow"></div>' + chestSVG(res.kind === 'royal' ? 'royal' : res.kind === 'wood' ? 'wood' : 'daily');
    e.querySelector('.cards').innerHTML = ''; e.querySelector('.ok').classList.remove('on'); e.querySelector('.tap').style.display = 'none';
    this.fx.size(); SR_AUDIO.sfx('whoosh');
    void ch.offsetWidth; ch.classList.add('drop');
    setTimeout(() => { SR_AUDIO.sfx('chestDrop'); Buzz('medium'); this.fx.add(innerWidth / 2, innerHeight * 0.78, 18, { up: true, spread: 3, speed: 5, cols: ['#c9a27a', '#8a6a4a', '#fff'], kind: 'spark', grav: 0.15 }); }, 420);
    setTimeout(() => { ch.classList.remove('drop'); ch.classList.add('idle'); e.querySelector('.tap').style.display = ''; this.busy = false; }, 800);
  },
  _tap() {
    if (this.busy || this.opened) return;
    const e = this.el, ch = e.querySelector('.ch'), g = ch.querySelector('.glow'); this.taps++;
    ch.classList.remove('idle', 'sh1', 'sh2', 'sh3'); void ch.offsetWidth; ch.classList.add('sh' + Math.min(3, this.taps));
    SR_AUDIO.sfx('chestShake', this.taps); Buzz(this.taps >= 2 ? 'heavy' : 'medium');
    g.style.opacity = String(0.25 + this.taps * 0.25); g.style.setProperty('--g', this.taps * 1.5);
    const cx = innerWidth / 2, cy = innerHeight * 0.58;
    this.fx.add(cx, cy, 10 + this.taps * 8, { speed: 6 + this.taps * 2, cols: [this.top ? RARITY[this.top].c : '#ffd75e', '#fff'], kind: 'spark', grav: 0.05 });
    if (this.taps === 2) e.classList.add('lit');
    if (this.taps >= this.need) { this.busy = true; e.querySelector('.tap').style.display = 'none'; setTimeout(() => this._open(), 380); }
    else setTimeout(() => { if (!this.opened) { ch.classList.remove('sh1', 'sh2', 'sh3'); ch.classList.add('idle'); } }, 460);
  },
  _open() {
    const e = this.el, f = e.querySelector('.flash'), cx = innerWidth / 2, cy = innerHeight * 0.55, legend = this.top === 'legend';
    this.opened = true; e.classList.add('open', 'lit'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
    SR_AUDIO.sfx('chestOpen'); Buzz('heavy');
    if (legend) { e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); }
    this.fx.add(cx, cy, legend ? 160 : 90, { speed: legend ? 17 : 13 });
    this.fx.add(cx, cy, 40, { up: true, spread: 0.9, speed: 20, kind: 'spark', cols: ['#fff', this.top ? RARITY[this.top].c : '#ffd75e'], grav: 0.2 });
    setTimeout(() => this._cards(), 450);
  },
  _cards() {
    const e = this.el, box = e.querySelector('.cards'), m = this.menu, list = this.res.list;
    box.innerHTML = list.map(r => {
      if (r.t === 'item') { const R = RARITY[r.r]; return '<div class="rc ' + r.r + '" style="--c1:' + R.c + ';--c2:' + R.c2 + '"><div class="in"><div class="fc"><span class="rl">' + R.n + '</span><img alt="" src="' + m._icon(r.it) + '"><b>' + r.it.name + '</b></div></div></div>'; }
      const gem = r.t === 'gems'; return '<div class="rc" style="--c1:' + (gem ? '#d48bff' : '#9be86f') + ';--c2:' + (gem ? '#6a1ab0' : '#2a8a3a') + '"><div class="in"><div class="fc"><span class="ic">' + (gem ? GEM_SVG : COIN_SVG) + '</span><span class="nn" data-n="' + r.v + '">+0</span><b>' + (gem ? 'جواهر' : 'عملات') + '</b></div></div></div>';
    }).join('');
    const cards = [...box.children]; let i = 0;
    const next = () => {
      if (i >= cards.length) { setTimeout(() => e.querySelector('.ok').classList.add('on'), 250); setTimeout(() => SR_AUDIO.sfx('pop'), 300); return; }
      const c = cards[i], r = list[i]; c.classList.add('show'); const rr = c.getBoundingClientRect(), x = rr.left + rr.width / 2, y = rr.top + rr.height / 2;
      if (r.t === 'item') {
        SR_AUDIO.sfx(r.r === 'legend' ? 'reveal3' : r.r === 'rare' ? 'reveal2' : 'reveal'); Buzz(r.r === 'legend' ? 'success' : 'medium');
        this.fx.add(x, y, r.r === 'legend' ? 120 : r.r === 'rare' ? 60 : 30, { speed: r.r === 'legend' ? 14 : 9, cols: [RARITY[r.r].c, '#fff', RARITY[r.r].c2] });
        if (r.r === 'legend') { e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); }
        if (r.r !== 'common') { const st = document.createElement('div'); st.className = 'stamp'; st.style.setProperty('--c1', RARITY[r.r].c); st.textContent = RARITY[r.r].n + '!'; e.appendChild(st); setTimeout(() => st.remove(), 1200); }
      } else {
        SR_AUDIO.sfx('pop'); Buzz('light'); const nn = c.querySelector('.nn'), to = r.v, t0 = performance.now(), dur = Math.min(1100, 400 + to * 2);
        const step = now => { const k = Math.min(1, (now - t0) / dur), v = Math.round(to * (1 - Math.pow(1 - k, 3))); nn.textContent = '+' + v; if (k < 1) { if (Math.random() < 0.35) SR_AUDIO.sfx('coinTick'); requestAnimationFrame(step); } else { nn.parentNode.parentNode.animate([{ transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 250 }); } };
        requestAnimationFrame(step); this.fx.add(x, y, 22, { speed: 7, cols: r.t === 'gems' ? ['#d48bff', '#fff'] : ['#ffd75e', '#fff2a0', '#fff'], kind: 'star' });
      }
      i++; setTimeout(next, r.t === 'item' && r.r === 'legend' ? 1200 : r.t === 'item' ? 800 : 650);
    };
    setTimeout(next, 200);
  },
  _done() {
    const e = this.el, cards = [...e.querySelectorAll('.rc')], list = this.res.list, pts = cards.map(c => { const r = c.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    SR_AUDIO.sfx('back'); e.className = ''; this.opened = false;
    const cb = this.onDone; this.onDone = null; if (cb) cb(list, pts);
  }
};
window.ChestShow = ChestShow;
['ui/coin.png', 'ui/gem.png'].forEach(u => { const i = new Image(); i.src = u; });

/* ---------------- menu glue ---------------- */
Object.assign(MenuController.prototype, {
  // fly n coins/gems from a screen point into the visible counter, then count the counter up
  flyTo(kind, amount, from) {
    const sec = this.secs && this.secs[this.screen]; const tgt = sec && sec.querySelector('[data-k=' + kind + ']');
    const D = this._disp || (this._disp = {}), F = this._flying || (this._flying = {});
    if (!tgt || !amount) { if (!F[kind]) { delete D[kind]; this._sync(); } return; }
    const span = tgt.querySelector('span'), tr = tgt.getBoundingClientRect(), tx = tr.left + tr.height * 0.5, ty = tr.top + tr.height / 2;
    const fx = from ? from.x : innerWidth / 2, fy = from ? from.y : innerHeight / 2, n = Math.min(14, 4 + Math.round(Math.sqrt(amount)));
    if (D[kind] == null) D[kind] = Profile.d[kind] - amount;
    const show = () => { if (span) span.textContent = Math.round(D[kind]).toLocaleString('en-US'); };
    show(); F[kind] = (F[kind] || 0) + 1;
    let landed = 0;
    for (let i = 0; i < n; i++) {
      const d = document.createElement('div'); d.className = 'flyc'; d.innerHTML = kind === 'gems' ? GEM_SVG : COIN_SVG; document.body.appendChild(d);
      const sx = fx + (Math.random() - 0.5) * 120, sy = fy + (Math.random() - 0.5) * 80, mx = (sx + tx) / 2 + (Math.random() - 0.5) * 200, my = Math.min(sy, ty) - 60 - Math.random() * 120;
      const kf = []; for (let k = 0; k <= 12; k++) { const t = k / 12, x = (1 - t) * (1 - t) * sx + 2 * (1 - t) * t * mx + t * t * tx, y = (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * my + t * t * ty; kf.push({ transform: 'translate(' + x + 'px,' + y + 'px) scale(' + (k === 0 ? 0.2 : 1.2 - t * 0.5) + ') rotate(' + t * 360 + 'deg)' }); }
      d.style.transform = kf[0].transform;
      const an = d.animate(kf, { duration: 650 + Math.random() * 250, delay: i * 55, easing: 'cubic-bezier(.5,0,.75,.6)', fill: 'both' });
      an.onfinish = () => {
        d.remove(); landed++; D[kind] += amount / n; show(); SR_AUDIO.sfx('coinTick'); if (landed % 3 === 1) Buzz('light');
        tgt.classList.remove('cpop'); void tgt.offsetWidth; tgt.classList.add('cpop');
        if (landed === n && --F[kind] === 0) { delete D[kind]; SR_AUDIO.sfx('coin'); this._sync(); }
      };
    }
  },
  // before several flights: show the counters without the amounts that are still on their way
  _holdCounters(list) {
    const D = this._disp || (this._disp = {}), sec = this.secs && this.secs[this.screen];
    ['coins', 'gems'].forEach(k => { const sum = list.filter(r => r.t === k).reduce((a, r) => a + r.v, 0); if (!sum) return;
      D[k] = Profile.d[k] - sum; const sp = sec && sec.querySelector('[data-k=' + k + '] span'); if (sp) sp.textContent = D[k].toLocaleString('en-US'); });
  },
  _giftButton() {
    const sec = this.secs && this.secs.main; if (!sec) return;
    let b = sec.querySelector('.giftb');
    if (!b) {
      b = document.createElement('button'); b.className = 'giftb'; b.setAttribute('aria-label', 'هدية اليوم');
      b.style.cssText = PC(150, 360, 230, 300);
      b.innerHTML = '<div class="gc">' + chestSVG('daily') + '<span class="gbadge">!</span></div><span class="gl">هدية اليوم</span><span class="gt"></span>';
      b.addEventListener('click', e => { e.stopPropagation(); SR_AUDIO.init(); this.openGift(); });
      sec.querySelector('.art').appendChild(b);
      clearInterval(this._gT); this._gT = setInterval(() => this._giftTick(), 1000);
    }
    this._giftTick();
  },
  _giftTick() {
    const b = this.secs && this.secs.main && this.secs.main.querySelector('.giftb'); if (!b) return;
    const ready = Rewards.giftReady(); b.classList.toggle('ready', ready); b.querySelector('.gbadge').style.display = ready ? '' : 'none';
    const t = b.querySelector('.gt');
    if (ready) t.textContent = 'اليوم ' + Rewards.nextDay() + ' من 7';
    else { const s = Math.floor(Rewards.msToMidnight() / 1000); t.textContent = '⏳ ' + Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
  },
  _streakRow() {
    const g = Rewards.gift(), ready = Rewards.giftReady(), nd = Rewards.nextDay(), doneUpTo = ready ? nd - 1 : g.streak;
    return '<div class="streak">' + DAILY_STEPS.map((s, i) => '<i class="' + (i < doneUpTo ? 'done' : ready && i === nd - 1 ? 'next' : '') + '">يوم ' + (i + 1) + '<br>' + (i === 6 ? '🎁' : '🪙' + s.coins) + '</i>').join('') + '</div>';
  },
  openGift() {
    if (!Rewards.giftReady()) {
      this._modal('<h2>هدية اليوم 🎁</h2>' + this._streakRow() + '<p>أخذت هدية اليوم. الهدية الجاية بعد منتصف الليل، وكل يوم ورا يوم تكبر الهدية، واليوم السابع فيه جواهر وغرض مضمون نادر أو أسطوري!</p><button class="gold" data-act="close">تمام</button>');
      return;
    }
    const res = Rewards.claimDaily(); this._giftTick(); this._showChest(res);
  },
  _showChest(res) {
    this.closeModal();
    ChestShow.play(res, this, (list, pts) => {
      const items = list.filter(r => r.t === 'item');
      if (items.length) this._lookChanged();
      this._holdCounters(list);
      list.forEach((r, i) => { if (r.t === 'coins' || r.t === 'gems') setTimeout(() => this.flyTo(r.t, r.v, pts[i]), 120 + i * 260); });
      if (items.length) setTimeout(() => this.toast('صار عندك: ' + items.map(r => r.it.name).join('، ') + ' (تقدر تلبسه من المتجر)'), 900);
    });
  },
  openChestShop() {
    const P = Profile.d, odds = k => { const o = CHESTS[k].odds; return ['common', 'rare', 'legend'].filter(r => o[r]).map(r => RARITY[r].n + ' ' + o[r] + '٪').join(' · '); };
    const ck = k => { const C = CHESTS[k], has = P[C.cur] >= C.price;
      return '<div class="ck ' + k + '" data-chest="' + k + '"><div class="cv">' + chestSVG(k) + '</div><b>' + C.n + '</b>' +
        '<span class="pr' + (has ? '' : ' no') + '">' + (C.cur === 'gems' ? '<img class="gi" alt="" src="ui/gem.png">' : '<i class="coin"></i>') + ' ' + C.price + '</span>' +
        '<div class="od">نسب الحظ: ' + odds(k) + '<br>+ عملات إضافية</div></div>'; };
    const CATS = [['chest', 'الصناديق'], ['sandal', 'النعال'], ['trail', 'أثر الرمية'], ['thobe', 'الدشاديش'], ['acc', 'إكسسوارات']];
    this._shopCat = 'chest';
    this._modal('<div class="mhead"><h2>المتجر</h2><div class="coinp"><i></i>' + P.coins.toLocaleString('en-US') + ' · ' + '<img class="gi" alt="" src="ui/gem.png">' + P.gems + '</div></div>' +
      '<div class="mtabs">' + CATS.map(([k, t]) => '<button data-cat="' + k + '"' + (k === 'chest' ? ' class="on"' : '') + '>' + t + '</button>').join('') + '</div>' +
      '<div class="chests">' + ck('wood') + ck('royal') + '</div>' +
      '<p class="mnote">كل صندوق يعطيك غرض ما عندك (ما يتكرر) + عملات. إذا خلصت أغراض الندرة تاخذ عملات بدالها. الجواهر تنكسب من هدية اليوم ومن كل مستوى جديد (+5). كل الأغراض شكلية بس.</p>' +
      '<button class="gold sm" data-act="close">رجوع</button>', true);
    const c = this.mcard;
    c.querySelectorAll('[data-cat]').forEach(b => b.addEventListener('click', () => { SR_AUDIO.sfx('click'); this.openShop(b.dataset.cat); }));
    c.querySelectorAll('[data-chest]').forEach(el => el.addEventListener('click', () => {
      const r = Rewards.buy(el.dataset.chest);
      if (!r.ok) { SR_AUDIO.sfx('warn'); this.toast(r.cur === 'gems' ? 'ناقصك ' + r.need + ' 💎 — خذها من هدية اليوم وكل مستوى جديد' : 'ناقصك ' + r.need + ' عملة — العب مباريات واجمع'); el.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 220 }); return; }
      this._sync(); this._showChest(r);
    }));
  }
});

/* ---------------- juicy presses for the painted menu buttons ----------------
   The buttons are part of the artwork, so on press we lift that exact piece of the picture into its own layer and
   squash-bounce it (plus a little sparkle), which makes the painted button feel physical. */
(function () {
  const st = document.createElement('style'); st.textContent = `
.hpop{position:absolute;z-index:4;pointer-events:none;background-repeat:no-repeat;will-change:transform;border-radius:calc(var(--u)*34)}
.hpop.dn{animation:hdn .12s ease-out forwards}
.hpop.up{animation:hup .38s cubic-bezier(.2,1.8,.4,1) forwards}
@keyframes hdn{to{transform:scale(1.06);filter:brightness(1.18) drop-shadow(0 0 calc(var(--u)*16) rgba(255,240,170,.8))}}
@keyframes hup{0%{transform:scale(1.06);filter:brightness(1.18)}40%{transform:scale(1.13,1.09);filter:brightness(1.3) drop-shadow(0 0 calc(var(--u)*24) rgba(255,240,170,.9))}70%{transform:scale(.99,1.02)}100%{transform:scale(1);filter:brightness(1)}}
.hit:active{background:transparent!important}`;
  document.head.appendChild(st);
  let cur = null;
  const release = () => { if (!cur) return; const e = cur; cur = null; e.classList.remove('dn'); void e.offsetWidth; e.classList.add('up'); setTimeout(() => e.remove(), 420); };
  document.addEventListener('pointerdown', ev => {
    const h = ev.target.closest && ev.target.closest('.hit'); if (!h) return;
    const art = h.parentElement, img = art && art.querySelector('img.base'); if (!img) return;
    const a = art.getBoundingClientRect(), r = h.getBoundingClientRect();
    const e = document.createElement('div'); e.className = 'hpop';
    e.style.cssText = h.getAttribute('style') + ';background-image:url("' + img.src + '");background-size:' + a.width + 'px ' + a.height + 'px;background-position:' + (a.left - r.left) + 'px ' + (a.top - r.top) + 'px';
    art.appendChild(e); release(); cur = e; void e.offsetWidth; e.classList.add('dn'); Buzz('light');
  }, true);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => document.addEventListener(n, release, true));
})();
