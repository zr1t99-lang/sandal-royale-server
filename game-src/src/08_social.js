/* ===== 08s Social: friends + party lobby (PUBG-style). Real players only.
   - identity: a 6-letter friend code + secret key generated on the phone (Profile.d.sid)
   - friends list lives on the phone (Profile.d.friends); the server routes requests / accepts, answers presence, delivers invites
   - party = a private room on the server. Everyone stands together in the 3D diwaniya lobby (Combat phase 'lobby') until the
     leader starts; members toggle "جاهز". Alone, the leader's button searches a quick match with random real players. ===== */
const Social = {
  net: null, up: false, ided: false, pres: {}, inc: [], unavailable: false,
  init(menu, combat) {
    this.menu = menu; this.c = combat; this._ident();
    this.lobby = new PartyLobby(this, combat, menu);
    this.connect().catch(() => { });
    setInterval(() => { if (this.ided && this.net && this.net.connected) this.poll(); }, 6000);
  },
  _ident() {
    const d = Profile.d, A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', rnd = n => { let s = ''; const a = new Uint32Array(n); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach((_, i) => a[i] = Math.random() * 4e9); a.forEach(v => s += A[v % A.length]); return s; };
    if (!d.sid || !/^[A-Z2-9]{6}$/.test(d.sid.uid || '') || !d.sid.key) { d.sid = { uid: rnd(6), key: rnd(32) }; }
    d.friends = Array.isArray(d.friends) ? d.friends : []; d.fout = Array.isArray(d.fout) ? d.fout : []; d.recent = Array.isArray(d.recent) ? d.recent : []; Profile.save();
  },
  get code() { return Profile.d.sid.uid; },
  isFriend(uid) { return Profile.d.friends.some(f => f.uid === uid); },
  connect() {
    if (this.unavailable) return Promise.reject(new Error('unavailable'));
    const n = this.net || (this.net = new Net());
    if (n.connected) return Promise.resolve();
    if (this._cp) return this._cp;
    n.onSocial = m => this._msg(m); n.onLink = st => this._link(st);
    this._cp = n.connect(t => this.lobby.waiting(t)).then(() => { this._cp = null; if (n.mode !== 'ws') { this.unavailable = true; throw new Error('unavailable'); } }).catch(e => { this._cp = null; if (!this.unavailable) this._retry(); throw e; });
    return this._cp;
  },
  _retry() { clearTimeout(this._rt); this._rt = setTimeout(() => this.connect().catch(() => { }), 15000); },
  _link(st) {
    if (st === 'up') { this.up = true; this._id(); }
    else if (st === 'resumed') { this.up = true; this._id(); }
    else if (st === 'down') { this.up = false; this.ided = false; this.lobby.onDown(); this._retry(); }
  },
  _id() { const d = Profile.d; this.net.tx({ t: 'id', uid: d.sid.uid, key: d.sid.key, name: d.name, lv: Profile.level().level, look: d.equip }); },
  meta() { if (this.ided) this.net.tx(Object.assign({ t: 'meta' }, this.net.meta())); },
  _msg(m) {
    const d = Profile.d, T = t => this.toast(t);
    if (m.t === 'me') { this.ided = true; d.fout.forEach(uid => this.net.tx({ t: 'fadd', code: uid, quiet: 1 })); this.poll(); }
    else if (m.t === 'idbad') { d.sid = null; this._ident(); this._id(); }
    else if (m.t === 'freq') {
      const f = m.from; if (!f || !f.uid) return;
      if (this.isFriend(f.uid) || d.fout.includes(f.uid)) { this.net.tx({ t: 'facc', uid: f.uid }); if (!this.isFriend(f.uid)) this._addFriend(f); return; }
      if (!this.inc.some(x => x.uid === f.uid)) { this.inc.push(f); SR_AUDIO.sfx('lead', null, 0.6); T('👋 طلب صداقة من ' + f.name); }
      this.lobby.refreshFriends();
    }
    else if (m.t === 'fok') { const w = m.who; if (!w) return; this._addFriend(w); d.fout = d.fout.filter(u => u !== w.uid); Profile.save(); SR_AUDIO.sfx('coin'); T('🤝 صرت أنت و' + w.name + ' أصدقاء'); this.poll(); }
    else if (m.t === 'fsent') { if (!m.quiet) T(m.on ? 'انرسل طلب الصداقة ✔' : 'انرسل الطلب — يوصله أول ما يدخل اللعبة'); }
    else if (m.t === 'ferr') T(m.msg);
    else if (m.t === 'pres') { (m.list || []).forEach(p => { this.pres[p.uid] = p; const f = d.friends.find(x => x.uid === p.uid); if (f && p.on) { f.name = p.name || f.name; f.lv = p.lv || f.lv; } }); this.online = m.online; this.lobby.refreshFriends(); }
    else if (m.t === 'pinvite') this._invited(m);
    else if (m.t === 'pinvsent') T('انرسلت الدعوة ✔');
    else if (m.t === 'pdeclined') T(m.name + ' رفض الدعوة');
    else if (m.t === 'kicked') { T('قائد الفريق أخرجك'); this.lobby.kicked(); }
  },
  _addFriend(f) { const d = Profile.d; if (!this.isFriend(f.uid)) d.friends.push({ uid: f.uid, name: f.name, lv: f.lv || 1 }); this.inc = this.inc.filter(x => x.uid !== f.uid); Profile.save(); this.lobby.refreshFriends(); },
  poll() { const u = Profile.d.friends.map(f => f.uid); if (this.net && this.net.connected) this.net.tx({ t: 'pres', uids: u }); },
  addFriend(code) {
    code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); const d = Profile.d;
    if (!/^[A-Z2-9]{6}$/.test(code)) return this.toast('كود الصديق 6 حروف/أرقام');
    if (code === this.code) return this.toast('هذا كودك أنت 😄');
    if (this.isFriend(code)) return this.toast('هو أصلًا من أصدقائك');
    const inc = this.inc.find(x => x.uid === code); if (inc) return this.accept(code);
    if (!d.fout.includes(code)) d.fout.push(code); Profile.save();
    if (this.ided) this.net.tx({ t: 'fadd', code }); else this.toast('بنرسل الطلب أول ما يتصل السيرفر');
  },
  accept(uid) { const f = this.inc.find(x => x.uid === uid); if (!f) return; this.net.tx({ t: 'facc', uid }); this._addFriend(f); SR_AUDIO.sfx('coin'); this.toast('🤝 صرت أنت و' + f.name + ' أصدقاء'); this.poll(); },
  decline(uid) { this.net.tx({ t: 'fdec', uid }); this.inc = this.inc.filter(x => x.uid !== uid); this.lobby.refreshFriends(); },
  remove(uid) { const d = Profile.d; d.friends = d.friends.filter(f => f.uid !== uid); d.fout = d.fout.filter(u => u !== uid); Profile.save(); this.lobby.refreshFriends(); },
  invite(uid) { if (!this.net || !this.net.inRoom || this.net.quick) return this.toast('افتح الفريق أولًا'); this.net.tx({ t: 'pinv', uid }); },
  remember(list) {            // people I played with (for "add friend" later)
    const d = Profile.d; (list || []).forEach(p => { if (!p.uid || p.uid === this.code) return; d.recent = d.recent.filter(r => r.uid !== p.uid); d.recent.unshift({ uid: p.uid, name: p.name, lv: p.lv || 1 }); });
    d.recent = d.recent.slice(0, 12); Profile.save();
  },
  _invited(m) {
    const f = m.from || {}, I = MODE_INFO[m.mode] || MODE_INFO.classic;
    if (this.c.net && this.c.phase !== 'lobby' && this.c.phase !== 'over') { this.toast('👋 ' + f.name + ' يدعوك — اقبل بعد المباراة'); this._pend = m; return; }
    SR_AUDIO.sfx('lead');
    this.lobby.invitePopup(f, I, () => this.lobby.joinParty(m.code), () => this.net.tx({ t: 'pdec', uid: f.uid }));
  },
  toast(t) { if (this.lobby && this.lobby.visible) this.lobby.toast(t); else if (this.menu && this.menu.active) this.menu.toast(t); else if (this.c && this.c.ui) this.c.ui.flash(t, ''); }
};

class PartyLobby {
  constructor(S, c, menu) {
    this.S = S; this.c = c; this.menu = menu; this.visible = false; this.tab = 'friends';
    const css = document.createElement('style'); css.textContent = `
#sr-lobby{position:fixed;inset:0;z-index:40;display:none;pointer-events:none;font-family:'Baloo Bhaijaan 2','Tajawal',system-ui;color:#fff5e6;direction:rtl}
#sr-lobby.on{display:block}
#sr-lobby *{box-sizing:border-box}
#sr-lobby button{font:inherit;cursor:pointer;touch-action:manipulation}
#sr-lobby .lb-top{position:absolute;top:calc(10px + env(safe-area-inset-top,0px));left:max(12px,env(safe-area-inset-left,0px));right:max(12px,env(safe-area-inset-right,0px));display:flex;align-items:center;justify-content:space-between;gap:10px}
#sr-lobby .gl{pointer-events:auto;background:linear-gradient(rgba(104,66,118,.9),rgba(58,32,72,.94));border:2px solid rgba(230,190,240,.45);border-radius:16px;box-shadow:0 6px 16px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,255,255,.18)}
#sr-lobby .back{width:46px;height:46px;font-size:26px;font-weight:900;color:#fff;display:flex;align-items:center;justify-content:center}
#sr-lobby .modeSel{display:flex;align-items:center;gap:8px;padding:5px 10px}
#sr-lobby .modeSel b{font-size:clamp(15px,5vh,22px);min-width:150px;text-align:center;white-space:nowrap}
#sr-lobby .modeSel button{width:34px;height:34px;border-radius:50%;border:2px solid #fff2b0;background:linear-gradient(#ffe066,#f2a91a);color:#5b2a05;font-weight:900;font-size:18px}
#sr-lobby .modeSel.ro button{display:none}
#sr-lobby .fbtn{display:flex;align-items:center;gap:8px;padding:6px 14px;font-weight:800;font-size:clamp(13px,4.4vh,17px);color:#fff;position:relative}
#sr-lobby .fbtn i{font-style:normal;font-size:1.3em}
#sr-lobby .badge{position:absolute;top:-7px;left:-7px;min-width:22px;height:22px;border-radius:11px;background:#e5373a;color:#fff;font-size:12px;font-weight:900;display:none;align-items:center;justify-content:center;padding:0 6px;border:2px solid #fff}
#sr-lobby .badge.on{display:flex}
#sr-lobby .lbtags{position:absolute;inset:0;overflow:hidden}
#sr-lobby .lbtag{position:absolute;left:0;top:0;transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;gap:3px;white-space:nowrap;will-change:transform}
#sr-lobby .lbtag .nm{font-weight:800;font-size:clamp(12px,4vh,17px);padding:3px 12px;border-radius:999px;background:rgba(32,16,40,.85);border:1px solid rgba(230,190,240,.4);display:flex;align-items:center;gap:6px}
#sr-lobby .lbtag.me .nm{border-color:#ffcf4a;color:#ffe9a8}
#sr-lobby .lbtag .lv{font-family:'Lilita One',system-ui;font-weight:400;color:#5ed0ff;font-size:.9em;direction:ltr}
#sr-lobby .lbtag .st{font-weight:800;font-size:clamp(10px,3.2vh,13px);padding:2px 10px;border-radius:999px;background:rgba(20,8,30,.75);color:#d8c6e0}
#sr-lobby .lbtag .st.ok{background:rgba(40,120,50,.85);color:#e6ffe0}
#sr-lobby .lbtag .st.lead{background:linear-gradient(#ffe066,#f2a91a);color:#5b2a05}
#sr-lobby .lbtag .acts{display:flex;gap:4px;pointer-events:auto}
#sr-lobby .lbtag .acts button{font-size:11px;font-weight:800;padding:2px 8px;border-radius:999px;border:1px solid rgba(230,190,240,.5);background:rgba(60,30,74,.9);color:#fff}
#sr-lobby .plus{position:absolute;left:0;top:0;width:clamp(56px,17vh,84px);height:clamp(56px,17vh,84px);border-radius:50%;pointer-events:auto;border:3px dashed rgba(255,220,140,.8);background:radial-gradient(circle,rgba(255,200,80,.25),rgba(40,16,50,.55));color:#ffe9a8;font-size:clamp(30px,9vh,44px);font-weight:900;display:flex;align-items:center;justify-content:center;animation:lbpl 1.6s ease-in-out infinite}
@keyframes lbpl{0%,100%{box-shadow:0 0 0 0 rgba(255,200,80,.5)}50%{box-shadow:0 0 0 12px rgba(255,200,80,0)}}
#sr-lobby .bottom{position:absolute;bottom:calc(12px + env(safe-area-inset-bottom,0px));left:max(14px,env(safe-area-inset-left,0px));right:max(14px,env(safe-area-inset-right,0px));display:flex;align-items:flex-end;justify-content:space-between;gap:12px}
#sr-lobby .status{padding:8px 14px;font-weight:800;font-size:clamp(12px,4vh,16px);max-width:52vw;min-width:min(42vw,330px)}
#sr-lobby .status small{display:block;font-weight:700;opacity:.8;font-size:.82em}
#sr-lobby .go{pointer-events:auto;min-width:clamp(170px,30vw,280px);height:clamp(52px,16vh,72px);border-radius:999px;border:3px solid #fff2b0;background:linear-gradient(#ffe066,#f2a11c);color:#4a2200;font-weight:900;font-size:clamp(20px,7vh,32px);box-shadow:0 6px 0 #a55e05,0 10px 22px rgba(0,0,0,.45);text-shadow:0 1px 0 rgba(255,255,255,.45)}
#sr-lobby .go:active{transform:translateY(4px);box-shadow:0 2px 0 #a55e05}
#sr-lobby .go.wait{filter:saturate(.4) brightness(.85)}
#sr-lobby .go.rdy{background:linear-gradient(#7be07a,#2f9b3a);border-color:#dfffd0;color:#fff;box-shadow:0 6px 0 #1d6a26,0 10px 22px rgba(0,0,0,.45);text-shadow:0 2px 0 rgba(0,0,0,.3)}
#sr-lobby .side{display:flex;flex-direction:column;gap:8px;align-items:flex-start}
#sr-lobby .sm{pointer-events:auto;padding:6px 14px;font-weight:800;font-size:clamp(12px,3.8vh,15px);color:#fff}
#sr-lobby .panel{position:absolute;top:0;bottom:0;right:0;width:min(46vw,420px);pointer-events:auto;transform:translateX(105%);transition:transform .28s cubic-bezier(.2,.9,.3,1);background:linear-gradient(rgba(84,50,100,.97),rgba(44,22,58,.98));border-left:3px solid #e8b44a;box-shadow:-10px 0 30px rgba(0,0,0,.5);display:flex;flex-direction:column;padding:calc(10px + env(safe-area-inset-top,0px)) max(12px,env(safe-area-inset-right,0px)) 10px 12px}
#sr-lobby .panel.on{transform:none}
#sr-lobby .panel h3{margin:0 0 6px;font-size:22px;color:#ffe9a8;display:flex;justify-content:space-between;align-items:center}
#sr-lobby .panel h3 button{width:34px;height:34px;border-radius:50%;border:2px solid rgba(230,190,240,.5);background:rgba(0,0,0,.3);color:#fff;font-size:18px}
#sr-lobby .ptabs{display:flex;gap:6px;margin-bottom:8px}
#sr-lobby .ptabs button{flex:1;padding:6px 4px;border-radius:12px;font-weight:800;font-size:13px;background:rgba(0,0,0,.3);border:2px solid rgba(230,190,240,.3);color:#fff;position:relative}
#sr-lobby .ptabs button.on{background:linear-gradient(#ffe27a,#f2a11c);color:#5b2a05;border-color:#fff2b0}
#sr-lobby .ptabs .badge{top:-8px;left:-6px}
#sr-lobby .plist{flex:1;overflow:auto;display:flex;flex-direction:column;gap:6px;padding-bottom:6px}
#sr-lobby .fr{display:flex;align-items:center;gap:8px;padding:7px 9px;border-radius:14px;background:rgba(20,8,30,.45);border:1px solid rgba(230,190,240,.22)}
#sr-lobby .fr .av{width:34px;height:34px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;font-weight:900;background:linear-gradient(#a45a52,#5a2e3c);border:2px solid #f4d27a;font-size:15px}
#sr-lobby .fr .nf{flex:1;min-width:0}
#sr-lobby .fr .nf b{display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#sr-lobby .fr .nf small{display:block;font-size:11.5px;font-weight:700;opacity:.85}
#sr-lobby .dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:#777;margin-inline-end:4px}
#sr-lobby .dot.on{background:#5ee06a;box-shadow:0 0 6px #5ee06a}#sr-lobby .dot.busy{background:#ffc23a}
#sr-lobby .fr .inv{width:38px;height:38px;border-radius:50%;border:2px solid #fff2b0;background:linear-gradient(#ffe066,#f2a91a);color:#5b2a05;font-weight:900;font-size:22px;line-height:1}
#sr-lobby .fr .inv:disabled{filter:grayscale(1) brightness(.6)}
#sr-lobby .fr .x{width:26px;height:26px;border-radius:50%;border:1px solid rgba(255,255,255,.3);background:rgba(0,0,0,.3);color:#fff;font-size:12px}
#sr-lobby .fr .ok{padding:6px 10px;border-radius:999px;border:2px solid #dfffd0;background:linear-gradient(#7be07a,#2f9b3a);color:#fff;font-weight:800;font-size:12px}
#sr-lobby .fr .no{padding:6px 10px;border-radius:999px;border:1px solid rgba(255,255,255,.35);background:rgba(0,0,0,.3);color:#fff;font-weight:800;font-size:12px}
#sr-lobby .empty{opacity:.75;font-size:13px;text-align:center;padding:14px 6px}
#sr-lobby .mycode{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:14px;background:rgba(0,0,0,.3);border:2px dashed rgba(255,206,90,.6);margin-bottom:8px}
#sr-lobby .mycode b{font-family:'Lilita One',system-ui;font-weight:400;font-size:24px;letter-spacing:3px;color:#ffd23c;direction:ltr}
#sr-lobby .row{display:flex;gap:6px;margin-bottom:8px}
#sr-lobby .row input{flex:1;min-width:0;height:40px;border-radius:12px;border:2px solid rgba(230,190,240,.45);background:rgba(0,0,0,.35);color:#fff;font:inherit;font-size:17px;padding:0 10px;text-transform:uppercase;direction:ltr;text-align:center;letter-spacing:2px}
#sr-lobby .row button,#sr-lobby .mycode button{padding:0 12px;height:40px;border-radius:12px;border:2px solid #fff2b0;background:linear-gradient(#ffe066,#f2a91a);color:#5b2a05;font-weight:900;font-size:14px;white-space:nowrap}
#sr-lobby .lbl{font-size:12.5px;font-weight:800;opacity:.85;margin:4px 0}
#sr-lobby .toast{position:absolute;left:50%;top:22%;transform:translateX(-50%);padding:8px 18px;border-radius:999px;background:rgba(30,12,40,.92);border:2px solid #e8b44a;font-weight:800;font-size:15px;opacity:0;transition:opacity .25s;white-space:nowrap;pointer-events:none}
#sr-lobby .toast.on{opacity:1}
#sr-lobby .conn{position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:rgba(14,6,18,.55);pointer-events:auto;text-align:center;font-weight:800;font-size:18px;flex-direction:column;gap:10px}
#sr-lobby .conn.on{display:flex}
#sr-inv{position:fixed;left:50%;top:calc(12px + env(safe-area-inset-top,0px));transform:translate(-50%,-140%);z-index:60;transition:transform .35s cubic-bezier(.2,1.3,.4,1);display:flex;align-items:center;gap:12px;padding:10px 14px;border-radius:18px;background:linear-gradient(rgba(104,66,118,.98),rgba(58,32,72,.98));border:3px solid #e8b44a;box-shadow:0 10px 30px rgba(0,0,0,.55);color:#fff5e6;font-family:'Baloo Bhaijaan 2','Tajawal',system-ui;direction:rtl;max-width:94vw}
#sr-inv:not(.on){visibility:hidden;transition:transform .35s,visibility 0s .35s}
#sr-inv.on{transform:translate(-50%,0)}
#sr-inv b{font-size:16px}#sr-inv small{display:block;font-size:12px;opacity:.85}
#sr-inv button{font:inherit;font-weight:900;font-size:14px;padding:8px 14px;border-radius:999px;cursor:pointer;touch-action:manipulation}
#sr-inv .a{border:2px solid #dfffd0;background:linear-gradient(#7be07a,#2f9b3a);color:#fff}#sr-inv .d{border:1px solid rgba(255,255,255,.4);background:rgba(0,0,0,.3);color:#fff}
body.lobby-on .joy,body.lobby-on .hint{display:none!important}
@media (orientation:portrait) and (pointer:coarse){ #sr-lobby{display:none!important} }`;
    document.head.appendChild(css);
    const r = this.el = document.createElement('div'); r.id = 'sr-lobby';
    r.innerHTML = `<div class="tags"></div>
<div class="lb-top"><button class="gl back" data-l="back" aria-label="رجوع">‹</button>
<div class="gl modeSel"><button data-l="m+">›</button><b class="mn"></b><button data-l="m-">‹</button></div>
<button class="gl fbtn" data-l="friends"><i>👥</i><span>الأصدقاء</span><span class="badge"></span></button></div>
<div class="bottom"><div class="side"><div class="gl status"></div><button class="gl sm" data-l="leave" style="display:none">مغادرة الفريق</button></div><button class="go" data-l="go">ابدأ</button></div>
<div class="panel"><h3><span>الأصدقاء</span><button data-l="pclose">✕</button></h3><div class="ptabs"><button data-t="friends">أصدقائي</button><button data-t="req">الطلبات<span class="badge"></span></button><button data-t="add">إضافة</button></div><div class="pbody"></div></div>
<div class="toast"></div><div class="conn"><div class="ct">جاري الاتصال بالسيرفر…</div><button class="gl sm" data-l="back">رجوع</button></div>`;
    document.body.appendChild(r);
    const inv = this.inv = document.createElement('div'); inv.id = 'sr-inv'; document.body.appendChild(inv);
    const stop = e => e.stopPropagation(); ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'keydown', 'click', 'wheel'].forEach(ev => { r.addEventListener(ev, e => { if (e.target.closest('.gl,.panel,.plus,.go,.acts,.conn,.lbtag')) stop(e); }); inv.addEventListener(ev, stop); });
    r.addEventListener('click', e => { const b = e.target.closest('[data-l],[data-t],[data-f]'); if (!b) return; SR_AUDIO.init(); SR_AUDIO.sfx('click'); this._act(b); });
    this.q = s => r.querySelector(s);
    const loop = () => { if (this.visible) this._frame(); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  }
  get net() { return this.S.net; }
  // ---------- open / close ----------
  open() {
    this.menu.exit(); this.c.enterLobby(); this.visible = true; this.el.classList.add('on'); this.searching = false;
    this._conn(true);
    this.S.connect().then(() => this._ensureParty()).catch(() => { if (this.S.unavailable) { this.close(); this.menu.open('main'); this.menu.openOnline(); } });
  }
  waiting(t) { const e = this.q('.ct'); if (e) e.textContent = 'السيرفر يصحى من النوم… محاولة ' + (t + 1) + ' (أول مرة تاخذ حتى دقيقة)'; }
  _conn(on) { this.q('.conn').classList.toggle('on', !!on); if (on) this.q('.ct').textContent = 'جاري الاتصال بالسيرفر…'; }
  _wire() {
    const n = this.net;
    n.on.room = () => { if (this.visible) { this._conn(false); this.render(); } };
    n.on.start = m => this.launch(m);
    n.on.error = t => this.toast(t);
    n.on.closed = () => { };
    n.on.left = () => { }; n.on.relay = () => { };
  }
  _ensureParty() {
    const n = this.net; this._wire();
    if (!n.inRoom) { n.create(Profile.d.name, Profile.d.mode); } else { this._conn(false); this.render(); }
    this.S.poll();
  }
  close() { this.visible = false; this.el.classList.remove('on'); this.panel(false); this.c.leaveLobby(); }
  back() {
    const n = this.net, many = n && n.inRoom && n.list.length > 1;
    if (many && !this._confirmBack) { this._confirmBack = true; this.toast('اضغط رجوع مرة ثانية للخروج من الفريق'); setTimeout(() => this._confirmBack = false, 2500); return; }
    if (n && n.inRoom) n.leaveRoom(); this.searching = false;
    this.close(); this.c.backToMenu(true); this.menu.open('main');
  }
  kicked() { if (this.net) { this.net.inRoom = false; } if (this.visible) { this.net.create(Profile.d.name, Profile.d.mode); } }
  onDown() { if (this.visible) { this._conn(true); this.q('.ct').textContent = 'انقطع الاتصال… جاري المحاولة'; this.S.connect().then(() => { this._ensureParty(); }).catch(() => { }); } }
  joinParty(code) {
    const go = () => { const n = this.net; this._wire(); if (n.inRoom) n.leaveRoom(); setTimeout(() => n.join(code, Profile.d.name), 150); };
    if (!this.visible) { this.menu.exit(); this.c.enterLobby(); this.visible = true; this.el.classList.add('on'); this._conn(true); this.S.connect().then(go).catch(() => { }); }
    else go();
  }
  // ---------- match flow ----------
  launch(m) {
    const n = this.net; if (!n) return; this.S.remember((n.room_ && n.room_.list) || []);
    this.searching = false; this.visible = false; this.el.classList.remove('on'); this.panel(false); this.c.leaveLobby();
    this.c.beginOnline(n, m.list, m.mode || n.roomMode);
  }
  afterMatch() {                       // back from an online match: same party (private) or a fresh party (after quick match)
    const n = this.net; this.c.backToMenu(true); this.c.enterLobby(); this.visible = true; this.el.classList.add('on');
    this._wire();
    if (!n || !n.connected) { this._conn(true); this.S.connect().then(() => this._ensureParty()).catch(() => { }); return; }
    if (n.quick || !n.inRoom) { if (n.inRoom) n.leaveRoom(); setTimeout(() => n.create(Profile.d.name, n.roomMode || Profile.d.mode), 200); this._conn(true); }
    else { n.backToLobby(); this.render(); }
  }
  // ---------- actions ----------
  _act(b) {
    const n = this.net, a = b.dataset.l, isLead = n && n.isHost;
    if (b.dataset.t) { this.tab = b.dataset.t; this.refreshFriends(); return; }
    if (b.dataset.f) { const [k, uid] = b.dataset.f.split(':');
      if (k === 'inv') this.S.invite(uid); else if (k === 'ok') this.S.accept(uid); else if (k === 'no') this.S.decline(uid); else if (k === 'rm') { if (this._rm === uid) { this.S.remove(uid); this._rm = null; } else { this._rm = uid; this.toast('اضغط ✕ مرة ثانية للحذف'); } }
      else if (k === 'add') { this.S.addFriend(uid); this.refreshFriends(); } else if (k === 'kick') n.tx({ t: 'kick', id: +uid });
      else if (k === 'send') { const i = this.q('#lb-code'); this.S.addFriend(i.value); i.value = ''; this.refreshFriends(); }
      else if (k === 'room') { const i = this.q('#lb-room'), c = (i.value || '').trim().toUpperCase(); if (c.length !== 4) return this.toast('كود الغرفة 4 حروف'); this.joinParty(c); this.panel(false); }
      else if (k === 'copy') { try { navigator.clipboard.writeText(this.S.code); this.toast('انسخ الكود ✔'); } catch (e) { this.toast(this.S.code); } }
      else if (k === 'share') { const t = 'أضفني في ساندال رويال 🩴 كودي: ' + this.S.code + '\n' + PLAY_URL; if (navigator.share) navigator.share({ text: t }).catch(() => { }); else { try { navigator.clipboard.writeText(t); this.toast('انسخ ✔ ارسله لصديقك'); } catch (e) { } } }
      return; }
    if (a === 'back') return this.back();
    if (a === 'friends') { this.panel(!this._pOn); return; }
    if (a === 'pclose') return this.panel(false);
    if (a === 'plus') { this.tab = 'friends'; this.panel(true); return; }
    if (a === 'leave') { n.leaveRoom(); setTimeout(() => n.create(Profile.d.name, Profile.d.mode), 150); return; }
    if (!n || !n.inRoom) return;
    if (a === 'm+' || a === 'm-') { if (!isLead || n.quick) return; const i = MODE_ORDER.indexOf(n.roomMode), m = MODE_ORDER[(i + (a === 'm+' ? 1 : -1) + 4) % 4]; Profile.d.mode = m; Profile.save(); n.setMode(m); return; }
    if (a === 'go') {
      if (this.searching) { this.searching = false; n.leaveRoom(); setTimeout(() => n.create(Profile.d.name, n.roomMode), 150); return; }
      if (n.quick) return;
      const me = n.list.find(p => p.id === n.id) || {}, others = n.list.filter(p => p.id !== n.id);
      if (!isLead) { n.tx({ t: 'ready', v: !me.ready }); return; }
      if (!others.length) { this.searching = true; this._sT = performance.now(); const m = n.roomMode; n.leaveRoom(); setTimeout(() => n.quickMatch(Profile.d.name, m), 150); this.render(); return; }
      const notReady = others.filter(p => !p.ready); if (notReady.length) { this.toast('بانتظار جاهزية: ' + notReady.map(p => p.name).join('، ')); return; }
      n.start();
    }
    if (a === 'bots') { const m = n.roomMode; this.searching = false; n.leaveRoom(); this.close(); this.c.backToMenu(true); Profile.d.mode = m; Profile.save(); this.menu.open('main'); this.menu.startMatchmaking(); }
  }
  panel(on) { this._pOn = !!on; this.q('.panel').classList.toggle('on', this._pOn); if (on) { this.refreshFriends(); this.S.poll(); } }
  toast(t) { const e = this.q('.toast'); e.textContent = t; e.classList.add('on'); clearTimeout(this._tt); this._tt = setTimeout(() => e.classList.remove('on'), 2400); }
  invitePopup(f, I, yes, no) {
    const e = this.inv; e.innerHTML = '<div style="font-size:28px">👋</div><div><b>' + lbEsc(f.name) + ' يدعوك لفريقه</b><small>' + I.icon + ' ' + I.name + '</small></div><button class="a">قبول</button><button class="d">رفض</button>';
    e.classList.add('on'); clearTimeout(this._it);
    const done = () => { e.classList.remove('on'); clearTimeout(this._it); };
    e.querySelector('.a').onclick = () => { SR_AUDIO.sfx('click'); done(); yes(); };
    e.querySelector('.d').onclick = () => { SR_AUDIO.sfx('back'); done(); no(); };
    this._it = setTimeout(() => { done(); no(); }, 20000);
  }
  // ---------- rendering ----------
  render() {
    const n = this.net; if (!n || !this.visible) return;
    const list = n.inRoom ? n.list : [{ id: n.id, name: Profile.d.name, lv: Profile.level().level, look: Profile.d.equip, ready: false }], isLead = n.isHost;
    this.c.lobbySet(list, n.id);
    const I = MODE_INFO[n.roomMode] || MODE_INFO.classic; this.q('.mn').textContent = I.icon + ' ' + I.name; this.q('.modeSel').classList.toggle('ro', !isLead || n.quick);
    // tags
    const box = this.q('.tags'); box.innerHTML = ''; this.tags = [];
    list.forEach(p => {
      const me = p.id === n.id, d = document.createElement('div'); d.className = 'lbtag' + (me ? ' me' : '');
      const st = p.id === n.host && !n.quick ? '<span class="st lead">👑 القائد</span>' : n.quick ? '<span class="st ok">جاهز</span>' : p.ready ? '<span class="st ok">✓ جاهز</span>' : '<span class="st">غير جاهز</span>';
      let acts = '';
      if (!me && p.uid && !this.S.isFriend(p.uid) && !Profile.d.fout.includes(p.uid)) acts += '<button data-f="add:' + p.uid + '">➕ أضف صديق</button>';
      if (!me && isLead && !n.quick) acts += '<button data-f="kick:' + p.id + '">إخراج</button>';
      d.innerHTML = '<div class="nm">' + lbEsc(p.name) + ' <span class="lv">Lv.' + (p.lv || 1) + '</span>' + (p.on === false ? ' ⚠' : '') + '</div>' + st + (acts ? '<div class="acts">' + acts + '</div>' : '');
      box.appendChild(d); this.tags.push({ d, id: p.id });
    });
    if (!n.quick && list.length < 6) { const pl = document.createElement('button'); pl.className = 'plus'; pl.dataset.l = 'plus'; pl.textContent = '+'; pl.setAttribute('aria-label', 'دعوة صديق'); box.appendChild(pl); this.plusEl = pl; } else this.plusEl = null;
    // button + status
    const go = this.q('.go'), stEl = this.q('.status'), me = list.find(p => p.id === n.id) || {}, others = list.filter(p => p.id !== n.id);
    go.className = 'go'; this.q('[data-l=leave]').style.display = !isLead && !n.quick ? '' : 'none';
    let status = '';
    if (n.quick) {
      const left = n.startsAt ? Math.max(0, Math.ceil((n.startsAt - performance.now()) / 1000)) : 0, waited = Math.round((performance.now() - (this._sT || performance.now())) / 1000);
      go.textContent = 'إلغاء البحث'; go.classList.add('wait');
      status = list.length < 2 ? '🔎 جاري البحث عن لاعبين… ' + waited + ' ث<small>لاعبين حقيقيين بنفس الطور</small>' : '⏱ تبدأ المباراة خلال ' + left + ' ث<small>' + list.length + ' لاعبين · ينتظر أكثر</small>';
      if (list.length < 2 && waited > 20) status += '<button class="gl sm" data-l="bots" style="margin-top:6px">العب مع بوتات بدلًا من الانتظار</button>';
    } else if (isLead) {
      if (!others.length) { go.textContent = '⚡ لعب سريع'; status = 'ادعُ أصدقاءك بزر ➕ أو العب سريع مع لاعبين عشوائيين'; }
      else { const nr = others.filter(p => !p.ready).length; go.textContent = 'ابدأ المباراة'; if (nr) go.classList.add('wait'); status = nr ? 'بانتظار جاهزية ' + nr + ' من الفريق' : 'الكل جاهز! ابدأ'; }
    } else { go.textContent = me.ready ? 'إلغاء الجاهزية' : 'جاهز ✓'; if (!me.ready) go.classList.add('rdy'); status = 'بانتظار القائد يبدأ المباراة'; }
    stEl.innerHTML = status + '<small>🟢 متصل: ' + (n.online || 1) + (n.rtt ? ' · 📶 ' + Math.round(n.rtt) + 'ms' : '') + '</small>';
    this.refreshFriends(true);
  }
  refreshFriends(badgeOnly) {
    const S = this.S, d = Profile.d, inc = S.inc.length, onl = d.friends.filter(f => S.pres[f.uid] && S.pres[f.uid].on).length;
    const b = this.q('.fbtn .badge'); b.textContent = inc || ''; b.classList.toggle('on', inc > 0);
    const tb = this.q('.ptabs [data-t=req] .badge'); tb.textContent = inc || ''; tb.classList.toggle('on', inc > 0);
    this.q('.fbtn span').textContent = 'الأصدقاء' + (onl ? ' (' + onl + ' 🟢)' : '');
    if (badgeOnly && !this._pOn) return;
    this.el.querySelectorAll('.ptabs [data-t]').forEach(x => x.classList.toggle('on', x.dataset.t === this.tab));
    const n = this.net, inParty = n && n.inRoom ? n.list.map(p => p.uid) : [];
    let h = '';
    if (this.tab === 'friends') {
      const fs = d.friends.slice().sort((a, b) => ((S.pres[b.uid] || {}).on ? 1 : 0) - ((S.pres[a.uid] || {}).on ? 1 : 0));
      if (!fs.length) h = '<div class="empty">ما عندك أصدقاء للحين.<br>من تبويب «إضافة» أرسل كودك لأصحابك أو اكتب كودهم.</div>';
      fs.forEach(f => {
        const p = S.pres[f.uid] || {}, here = inParty.includes(f.uid), stx = !p.on ? 'غير متصل' : here ? 'معك بالفريق' : p.st === 'match' ? 'في مباراة' : p.st === 'search' ? 'يدوّر مباراة' : p.st === 'party' ? 'في فريق' : 'متصل';
        h += '<div class="fr"><div class="av">' + lbEsc((f.name || '?').slice(0, 1)) + '</div><div class="nf"><b>' + lbEsc(f.name) + '</b><small><span class="dot ' + (p.on ? (p.st === 'match' ? 'busy' : 'on') : '') + '"></span>' + stx + ' · Lv.' + (f.lv || 1) + '</small></div>' +
          '<button class="inv" data-f="inv:' + f.uid + '"' + (!p.on || here || p.st === 'match' || !(n && n.inRoom && !n.quick) ? ' disabled' : '') + ' aria-label="دعوة">+</button><button class="x" data-f="rm:' + f.uid + '" aria-label="حذف">✕</button></div>';
      });
    } else if (this.tab === 'req') {
      if (!S.inc.length && !d.fout.length) h = '<div class="empty">ما فيه طلبات.</div>';
      S.inc.forEach(f => { h += '<div class="fr"><div class="av">' + lbEsc((f.name || '?').slice(0, 1)) + '</div><div class="nf"><b>' + lbEsc(f.name) + '</b><small>يبي يصير صديقك · Lv.' + (f.lv || 1) + '</small></div><button class="ok" data-f="ok:' + f.uid + '">قبول</button><button class="no" data-f="no:' + f.uid + '">رفض</button></div>'; });
      if (d.fout.length) { h += '<div class="lbl">طلبات أرسلتها (بانتظار الموافقة)</div>'; d.fout.forEach(u => { h += '<div class="fr"><div class="av">⏳</div><div class="nf"><b style="direction:ltr;text-align:right">' + u + '</b><small>بانتظار</small></div><button class="x" data-f="rm:' + u + '">✕</button></div>'; }); }
    } else {
      h = '<div class="lbl">كود الصداقة حقك</div><div class="mycode"><b>' + S.code + '</b><span style="display:flex;gap:6px"><button data-f="copy:1">نسخ</button><button data-f="share:1">مشاركة</button></span></div>' +
        '<div class="lbl">أضف صديق بكوده</div><div class="row"><input id="lb-code" maxlength="6" placeholder="ABC234" autocomplete="off" spellcheck="false"><button data-f="send:1">إرسال طلب</button></div>' +
        '<div class="lbl">دخول غرفة بكود (4 حروف)</div><div class="row"><input id="lb-room" maxlength="4" placeholder="ABCD" autocomplete="off" spellcheck="false"><button data-f="room:1">دخول</button></div>';
      const rec = d.recent.filter(r => !S.isFriend(r.uid));
      if (rec.length) { h += '<div class="lbl">لعبت معهم مؤخرًا</div>'; rec.slice(0, 6).forEach(r => { const sent = d.fout.includes(r.uid); h += '<div class="fr"><div class="av">' + lbEsc((r.name || '?').slice(0, 1)) + '</div><div class="nf"><b>' + lbEsc(r.name) + '</b><small>Lv.' + (r.lv || 1) + '</small></div>' + (sent ? '<small>انرسل ✔</small>' : '<button class="ok" data-f="add:' + r.uid + '">➕ أضف</button>') + '</div>'; }); }
    }
    const body = this.q('.pbody'), act = document.activeElement, keep = act && act.id && body.contains(act) ? { id: act.id, v: act.value } : null;
    if (keep) return;                       // don't wipe what the user is typing
    body.className = 'pbody plist'; body.innerHTML = h;
    body.querySelectorAll('input').forEach(i => i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { const b = i.parentElement.querySelector('button'); b && b.click(); } }));
  }
  _frame() {
    const c = this.c, cam = c.lobbyCamObj, n = this.net; if (!cam || !this.tags) return;
    const W = innerWidth, H = innerHeight, v = new THREE.Vector3();
    const place = (el, x, y, z, ox) => { v.set(x, y, z).project(cam); if (v.z > 1) { el.style.opacity = 0; return; } el.style.opacity = 1; el.style.transform = 'translate(' + ((v.x * 0.5 + 0.5) * W).toFixed(1) + 'px,' + ((-v.y * 0.5 + 0.5) * H).toFixed(1) + 'px) ' + (ox || 'translate(-50%,-100%)'); };
    this.tags.forEach(t => { const a = c.lobbyActor(t.id === n.id ? 'me' : t.id); if (a) place(t.d, a.pos.x, 1.62, a.pos.z); });
    if (this.plusEl && c.lobbyPlus) place(this.plusEl, c.lobbyPlus.x, 1.0, c.lobbyPlus.z, 'translate(-50%,-50%)');
    if (n && n.quick && (this._rt = (this._rt || 0) + 1) % 30 === 0) this.render();
  }
}
const lbEsc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
window.Social = Social;
