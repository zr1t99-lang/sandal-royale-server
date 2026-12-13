/* ===== 08zac accounts, trophies (كؤوس) and the world ranking
   Online data lives in Supabase (project "sandal-royale"). The game talks to it straight over HTTPS with the public
   (publishable) key; every change goes through database functions that only touch the caller's own row
   (me_sync, report_match, leaderboard, save_put/save_get, make_xfer/merge_guest).
   - Everyone starts as a guest (an anonymous account made on the first launch), so trophies count from the first match.
   - Signing in (Apple on the iPhone, Google, or e-mail + password anywhere) keeps the trophies and saves the profile
     (coins, items, progress) to the account, so it comes back on a new phone.
   - Trophies: online match won +30 / lost -20, vs computer won +10 / lost -5, never below 0 (worked out in the database).
   - Leagues by trophies, like the big mobile games: bronze, silver, gold, crystal, diamond, legend. ===== */
const SB = { url: 'https://ldgiumstjlvlgavxjlqs.supabase.co', key: 'sb_publishable_XVaOsPV3hB9HDUrMMIOExA_cdZQCWtA' };
// Google sign-in (Google Cloud project "Sandal Royale" on the studio account): the web client signs in on the website,
// the iOS client inside the iPhone app. Both ids are public; Supabase accepts tokens made for either.
const GOOGLE = { web: '1022660900579-r19cvf1f85tnemhma2v6qppt6auqc5mm.apps.googleusercontent.com', ios: '1022660900579-m8lveolehjlvvptp7i6qglou6m4tgml4.apps.googleusercontent.com' };
const LEAGUES = [[0, 'برونزي', '#e0a060'], [400, 'فضي', '#d8e2ee'], [800, 'ذهبي', '#ffd23c'], [1400, 'كريستالي', '#d39bff'], [2000, 'ماسي', '#7fe8ff'], [3000, 'أسطوري', '#ff7a6a']];
const CUP = 'ui/menu/ic_board.webp';
const BACK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>';
const Acct = {
  s: null, me: null, board: null, boardAt: 0, _busy: null,
  league(t) { let L = LEAGUES[0]; for (const x of LEAGUES) if ((t || 0) >= x[0]) L = x; return { name: L[1], color: L[2] }; },
  native() { const C = window.Capacitor; return !!(C && C.isNativePlatform && C.isNativePlatform()); },
  apple() { const C = window.Capacitor; return this.native() && C.getPlatform && C.getPlatform() === 'ios' && C.Plugins && C.Plugins.SignInWithApple || null; },
  signed() { return !!(this.s && this.s.user && !this.s.user.anon); },
  load() { try { this.s = JSON.parse(localStorage.getItem('sr_auth') || 'null'); } catch (e) { this.s = null; } },
  _store(s) { this.s = s; try { if (s) localStorage.setItem('sr_auth', JSON.stringify(s)); else localStorage.removeItem('sr_auth'); } catch (e) { } },
  async _auth(path, body, token) {
    const h = { apikey: SB.key, 'content-type': 'application/json' }; if (token) h.authorization = 'Bearer ' + token;
    const r = await fetch(SB.url + '/auth/v1/' + path, { method: 'POST', headers: h, body: JSON.stringify(body || {}) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.msg || j.error_description || j.message || ('HTTP ' + r.status)); e.code = j.error_code || j.code || ''; throw e; }
    return j;
  },
  _keep(j) {
    const u = j.user || {}, am = u.app_metadata || {};
    this._store({ access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() / 1000 + (j.expires_in || 3600),
      user: { id: u.id, anon: !!u.is_anonymous, email: u.email || '', provider: am.provider || '' } });
  },
  async guest() { this._keep(await this._auth('signup', { data: {} })); },
  async token() {
    if (!this.s) await this.guest();
    else if (this.s.expires_at - 90 < Date.now() / 1000) {
      try { this._keep(await this._auth('token?grant_type=refresh_token', { refresh_token: this.s.refresh_token })); }
      catch (e) { if (/refresh|invalid|not found|expired|revoked/i.test(e.message + ' ' + e.code)) { const was = this.signed(); this._store(null); if (was) throw new Error('signed out'); await this.guest(); } else throw e; }
    }
    return this.s.access_token;
  },
  async rpc(fn, args) {
    const t = await this.token();
    const r = await fetch(SB.url + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: SB.key, authorization: 'Bearer ' + t, 'content-type': 'application/json' }, body: JSON.stringify(args || {}) });
    const j = await r.json().catch(() => null);
    if (!r.ok) throw new Error((j && (j.message || j.msg)) || 'HTTP ' + r.status);
    return j;
  },
  // my row: name / character / level in, trophies / rank out
  sync() {
    if (this._busy) return this._busy;
    const d = Profile.d;
    this._busy = this.rpc('me_sync', { p_name: d.name, p_char: (d.equip && d.equip.char) || 'boy', p_lv: Profile.level().level })
      .then(r => { this.me = r && r[0] || this.me; this.paint(); return this.me; })
      .finally(() => { this._busy = null; });
    return this._busy;
  },
  onMatch(won, kind) {
    const go = () => this.rpc('report_match', { p_won: !!won, p_kind: kind }).then(r => {
      const x = r && r[0]; if (!x) return;
      this.me = Object.assign({}, this.me || {}, { trophies: x.trophies, rnk: x.rnk }); this.board = null; this.paint();
      if (x.delta) this.lastDelta = x.delta;
    });
    (this.me ? go() : this.sync().then(go)).catch(e => console.warn('trophies', e.message));
  },
  // ---- the profile saved to the account (signed-in players only) ----
  _saveT: null,
  queueSave() { if (!this.signed()) return; clearTimeout(this._saveT); this._saveT = setTimeout(() => this.pushSave(), 15000); },
  pushSave() { if (!this.signed()) return Promise.resolve(); return this.rpc('save_put', { p: { v: 1, at: Date.now(), d: Profile.d } }).catch(e => console.warn('cloud save', e.message)); },
  // guest -> account: carry the guest's trophies over, then take the account's saved profile (or save this phone's one to it)
  async _switch(getSession) {
    let code = null;
    if (this.s && this.s.user && this.s.user.anon) { try { code = await this.rpc('make_xfer'); } catch (e) { } }
    this._keep(await getSession()); this.me = null; this.board = null;
    await this.sync();
    if (code) { try { await this.rpc('merge_guest', { p_code: code }); } catch (e) { } }
    let row = null; try { row = (await this.rpc('save_get'))[0]; } catch (e) { }
    if (row && row.save && row.save.v === 1 && row.save.d && typeof row.save.d === 'object') {
      try { localStorage.setItem('sr_profile', JSON.stringify(row.save.d)); } catch (e) { }
      return 'reload';
    }
    await this.pushSave(); await this.sync(); return 'ok';
  },
  async email(email, pass) {
    return this._switch(async () => {
      try { return await this._auth('token?grant_type=password', { email, password: pass }); }
      catch (e) {
        if (!/invalid login credentials|invalid_credentials/i.test(e.message + ' ' + e.code)) throw e;
        try { const j = await this._auth('signup', { email, password: pass }); if (!j.access_token) throw new Error('confirm'); return j; }
        catch (e2) { if (/already registered|user_already_exists|email_exists/i.test(e2.message + ' ' + e2.code)) throw new Error('wrong password'); throw e2; }
      }
    });
  },
  // a fresh nonce: the provider gets the SHA-256 (it goes into the token), Supabase gets the raw value and checks the two match
  async _nonce() {
    const raw = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
    const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw))), b => b.toString(16).padStart(2, '0')).join('');
    return { raw, hash };
  },
  async withApple() {
    const P = this.apple(); if (!P) throw new Error('no apple');
    const { raw, hash } = await this._nonce();
    const res = await P.authorize({ clientId: 'com.doonstudios.sandalroyale', redirectURI: SB.url + '/auth/v1/callback', scopes: 'email', state: raw.slice(0, 8), nonce: hash });
    const tok = res && res.response && res.response.identityToken; if (!tok) throw new Error('cancelled');
    return this._switch(() => this._auth('token?grant_type=id_token', { provider: 'apple', id_token: tok, nonce: raw }));
  },
  // ---- Google: the native Google sheet in the iPhone app, Google's own button on the website ----
  gNative() { const C = window.Capacitor; return this.native() && C.Plugins && C.Plugins.SocialLogin || null; },
  async withGoogleNative() {
    const P = this.gNative(); if (!P) throw new Error('no google');
    if (!this._gInit) this._gInit = P.initialize({ google: { iOSClientId: GOOGLE.ios, iOSServerClientId: GOOGLE.web, mode: 'online' } });
    await this._gInit;
    const { raw, hash } = await this._nonce();
    // forcePrompt: always a fresh sign-in, so the token carries this nonce (not one from an older sign-in)
    const res = await P.login({ provider: 'google', options: { scopes: ['email', 'profile'], nonce: hash, forcePrompt: true } });
    const tok = res && res.result && res.result.idToken; if (!tok) throw new Error('cancelled');
    return this._switch(() => this._auth('token?grant_type=id_token', { provider: 'google', id_token: tok, nonce: raw }));
  },
  _gis() {   // Google Identity Services, loaded only when a website player opens the Google sign-in
    if (window.google && google.accounts && google.accounts.id) return Promise.resolve();
    if (this._gisP) return this._gisP;
    this._gisP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = ok; s.onerror = () => { this._gisP = null; no(new Error('network')); }; document.head.appendChild(s); });
    return this._gisP;
  },
  // draws Google's button into `box`; `done` gets the sign-in result ('ok' / 'reload') or an error
  async googleButton(box, done) {
    await this._gis();
    const { raw, hash } = await this._nonce();
    google.accounts.id.initialize({ client_id: GOOGLE.web, nonce: hash, ux_mode: 'popup', itp_support: true, use_fedcm_for_button: true,
      callback: r => { if (!r || !r.credential) return done(new Error('cancelled')); this._switch(() => this._auth('token?grant_type=id_token', { provider: 'google', id_token: r.credential, nonce: raw })).then(x => done(null, x), e => done(e)); } });
    google.accounts.id.renderButton(box, { type: 'standard', theme: 'filled_blue', size: 'large', shape: 'pill', text: 'continue_with', locale: document.body.classList.contains('lang-en') ? 'en' : 'ar', width: 280 });
  },
  async deleteMe() { await this.rpc('delete_me'); this._store(null); this.me = null; this.board = null; this.sync().catch(() => { }); },
  async signOut() { const t = this.s && this.s.access_token; this._store(null); this.me = null; this.board = null; try { if (t) await this._auth('logout', {}, t); } catch (e) { } this.sync().catch(() => { }); },
  errText(e) {
    const m = (e && (e.message + ' ' + (e.code || ''))) || '';
    if (/wrong password/.test(m)) return 'كلمة السر غلط';
    if (/password.*(6|short|weak)|weak_password/i.test(m)) return 'كلمة السر لازم 6 حروف أو أكثر';
    if (/email.*(invalid|format)|validation_failed|email_address_invalid/i.test(m)) return 'الإيميل مو صحيح';
    if (/cancel|1001/i.test(m)) return 'تم الإلغاء';
    if (/confirm/i.test(m)) return 'لازم تأكيد الإيميل — جرّب بعد شوي';
    if (/provider.*(disabled|not enabled)|anonymous_provider_disabled/i.test(m)) return 'تسجيل الدخول هذا مو مفعّل بعد';
    if (/fetch|network|load failed/i.test(m)) return 'ما في اتصال بالإنترنت';
    return 'ما زبط — جرّب مرة ثانية';
  },
  // the trophy count next to the level on the main menu
  paint() {
    const t = this.me ? this.me.trophies : null;
    document.querySelectorAll('[data-v=tro]').forEach(e => { e.textContent = t == null ? '—' : t.toLocaleString('en-US'); });
  }
};

const ACCT_CSS = `
.mmodal .mcard.wide:has(.pf3),.mmodal .mcard.wide:has(.lb3){width:min(96vw,calc(var(--m)*640));padding-top:0}
.pf3top{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:calc(var(--m)*10);margin:0 calc(var(--m)*-16) calc(var(--m)*10);padding:calc(var(--m)*10) calc(var(--m)*14) calc(var(--m)*8);
  background:linear-gradient(rgba(70,34,100,.98),rgba(52,24,76,.96));border-bottom:calc(var(--m)*2) solid rgba(255,206,90,.45)}
.pf3top h2{margin:0;flex:1;text-align:start;font-size:calc(var(--m)*24)}
.pf3back{flex:none;width:calc(var(--m)*44);height:calc(var(--m)*44);border-radius:50%;display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer;color:#5b2a05;
  background:radial-gradient(circle at 40% 30%,#fff3b0,#ffcf3a 55%,#e8930c);border:calc(var(--m)*3) solid #fff2b0;box-shadow:0 calc(var(--m)*4) 0 #8a4a06}
.pf3back svg{width:62%;height:62%}
body.lang-en .pf3back svg{transform:scaleX(-1)}
.pf3back:active{transform:translateY(calc(var(--m)*2));box-shadow:0 calc(var(--m)*2) 0 #8a4a06}
.pf3top .mtabs{margin:0;flex-wrap:nowrap;overflow-x:auto}
.pf3hero{display:flex;align-items:center;gap:calc(var(--m)*14);padding:calc(var(--m)*12);border-radius:calc(var(--m)*18);background:linear-gradient(rgba(30,12,46,.7),rgba(18,6,28,.7));border:calc(var(--m)*2) solid rgba(230,190,240,.3)}
.pf3av{flex:none;width:calc(var(--m)*104);height:calc(var(--m)*104);border-radius:50%;overflow:hidden;border:calc(var(--m)*4) solid #ffd23c;background:radial-gradient(#6a3a92,#2a0e46)}
.pf3av img{width:100%;height:100%;object-fit:cover;object-position:top}
.pf3id{flex:1;min-width:0;display:flex;flex-direction:column;gap:calc(var(--m)*6);text-align:start}
.pf3id input{width:100%;max-width:calc(var(--m)*220);font-size:calc(var(--m)*20)}
.pf3lv{display:flex;align-items:center;gap:calc(var(--m)*8);font-weight:800;font-size:calc(var(--m)*15)}
.pf3lv .pbar{flex:1;max-width:calc(var(--m)*140)}
.pf3acc{font-size:calc(var(--m)*13);opacity:.85}
.pf3tro{flex:none;display:flex;flex-direction:column;align-items:center;gap:calc(var(--m)*2);min-width:calc(var(--m)*150)}
.pf3tro .lg{font-weight:800;font-size:calc(var(--m)*15)}
.pf3tro .tv{display:flex;align-items:center;gap:calc(var(--m)*6);font-family:'Lilita One',sans-serif;font-size:calc(var(--m)*38);color:#ffd23c;direction:ltr;text-shadow:0 calc(var(--m)*3) 0 #6a3a00}
.pf3tro .tv img{width:calc(var(--m)*46);height:calc(var(--m)*46);object-fit:contain}
.pf3tro .wr{font-weight:800;font-size:calc(var(--m)*16);padding:calc(var(--m)*3) calc(var(--m)*12);border-radius:99px;background:rgba(0,0,0,.35)}
.pf3sec{margin:calc(var(--m)*10) 0;padding:calc(var(--m)*10) calc(var(--m)*12);border-radius:calc(var(--m)*14);background:rgba(0,0,0,.25);display:flex;align-items:center;gap:calc(var(--m)*10);flex-wrap:wrap;justify-content:center}
.pf3sec p{margin:0;flex:1 1 calc(var(--m)*260);text-align:start;font-size:calc(var(--m)*14)}
.pf3sec .btns{display:flex;gap:calc(var(--m)*8);flex-wrap:wrap}
.lgbtn{display:flex;align-items:center;justify-content:center;gap:calc(var(--m)*8);height:calc(var(--m)*42);padding:0 calc(var(--m)*16);border-radius:calc(var(--m)*12);font:800 calc(var(--m)*15) 'Baloo Bhaijaan 2','Tajawal',sans-serif;cursor:pointer;border:calc(var(--m)*2) solid rgba(255,255,255,.3)}
.lgbtn.ap{background:#000;color:#fff}.lgbtn.ap svg{width:calc(var(--m)*18);height:calc(var(--m)*18)}
.lgbtn.em{background:linear-gradient(#5aa0ff,#2a62d0);color:#fff}
.lgbtn.go{background:#fff;color:#1f1f1f;border-color:#dadce0}.lgbtn.go svg{width:calc(var(--m)*20);height:calc(var(--m)*20)}
.gbox{display:flex;justify-content:center;min-height:calc(var(--m)*60);padding:calc(var(--m)*10) 0;direction:ltr}
.lgbtn.out{background:rgba(0,0,0,.35);color:#ffb0b0}
.pf3 h3{margin:calc(var(--m)*12) 0 calc(var(--m)*6);font-size:calc(var(--m)*17);text-align:start}
.pf3 .rgrid{grid-template-columns:repeat(4,1fr)}
.lbl{display:flex;flex-direction:column;gap:calc(var(--m)*6)}
.lbr{display:flex;align-items:center;gap:calc(var(--m)*10);padding:calc(var(--m)*6) calc(var(--m)*10);border-radius:calc(var(--m)*14);background:rgba(20,8,30,.5);border:calc(var(--m)*2) solid rgba(230,190,240,.2);cursor:default}
.lbr.me{background:rgba(90,60,10,.55);border-color:#ffcf4a;box-shadow:0 0 calc(var(--m)*8) rgba(255,200,70,.4);cursor:pointer}
.lbr .rk{flex:none;width:calc(var(--m)*42);height:calc(var(--m)*42);border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:'Lilita One',sans-serif;font-size:calc(var(--m)*18);background:rgba(0,0,0,.35);direction:ltr}
.lbr .rk.r1{background:radial-gradient(circle at 35% 30%,#fff3a0,#ffbf1f 60%,#b06a00);color:#4a2a00}
.lbr .rk.r2{background:radial-gradient(circle at 35% 30%,#ffffff,#c8d2de 60%,#7a8696);color:#2a2a3a}
.lbr .rk.r3{background:radial-gradient(circle at 35% 30%,#ffd9b0,#d88a4a 60%,#7a3a10);color:#3a1a00}
.lbr .av{flex:none;width:calc(var(--m)*44);height:calc(var(--m)*44);border-radius:50%;overflow:hidden;background:radial-gradient(#6a3a92,#2a0e46);border:calc(var(--m)*2) solid rgba(255,255,255,.35)}
.lbr .av img{width:100%;height:150%;object-fit:cover;object-position:top}
.lbr .nm{flex:1;min-width:0;text-align:start;font-weight:800;font-size:calc(var(--m)*17);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;unicode-bidi:plaintext}
.lbr .nm small{display:block;font-size:calc(var(--m)*12);font-weight:700;opacity:.8}
.lbr .tr{flex:none;display:flex;align-items:center;gap:calc(var(--m)*5);font-family:'Lilita One',sans-serif;font-size:calc(var(--m)*20);color:#ffd23c;direction:ltr}
.lbr .tr img{width:calc(var(--m)*26);height:calc(var(--m)*26);object-fit:contain}
.lbgap{text-align:center;opacity:.6;line-height:1}
.lbwait{padding:calc(var(--m)*30) 0;opacity:.85}
.lbme{position:sticky;bottom:calc(var(--m)*-14);z-index:4;margin-top:calc(var(--m)*8);padding-bottom:calc(var(--m)*6);background:linear-gradient(rgba(52,24,76,0),rgba(52,24,76,.98) 30%)}
.m4tro{display:flex;align-items:center;gap:calc(var(--u)*6);font-family:'Lilita One',sans-serif;font-size:calc(var(--u)*30);color:#ffd62e;text-shadow:0 calc(var(--u)*3) 0 #6a3a00;line-height:1}
.m4tro img{width:calc(var(--u)*36);height:calc(var(--u)*36);object-fit:contain}
.m3tl .xp{width:calc(var(--u)*120)!important}
.lgf .mrow input,.pf3id input{height:calc(var(--m)*40);border-radius:calc(var(--m)*20);border:calc(var(--m)*2) solid rgba(255,214,150,.55);background:rgba(0,0,0,.4);color:#fff;font:inherit;font-weight:800;font-size:max(16px,calc(var(--m)*17));padding:0 calc(var(--m)*14);outline:none;-webkit-user-select:text;user-select:text;box-sizing:border-box}
.lgf .mrow input{flex:1;min-width:0;max-width:calc(var(--m)*360);text-align:left}
.pf3id input{text-align:start}
.lgf .mrow input:focus,.pf3id input:focus{border-color:#ffc233}
`;

(function () {
  Acct.load();
  const st = document.createElement('style'); st.textContent = ACCT_CSS; document.head.appendChild(st);
  const MC = MenuController.prototype, esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const top = (title, extra) => '<div class="pf3top"><button class="pf3back" data-act="close" aria-label="رجوع">' + BACK_SVG + '</button><h2>' + title + '</h2>' + (extra || '') + '</div>';
  const myAv = () => { const e = document.querySelector('.m3tl .av'); return (e && e.src) || 'ui/menu/avatar.webp'; };
  const charPic = c => 'ui/shop/char_' + (['boy', 'girl', 'grandma', 'uncle'].includes(c) ? c : 'boy') + '.webp';
  const rankText = me => me && me.rnk ? '#' + Number(me.rnk).toLocaleString('en-US') + ' بالعالم' : '—';
  const G_SVG = '<svg viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
  const APPLE_SVG ='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.4 12.6c0-2.4 2-3.5 2-3.6-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.2-2.8.8-3.5.8-.7 0-1.8-.8-3-.8-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7c1.3 0 2.1-1.1 2.8-2.3.9-1.3 1.3-2.6 1.3-2.6s-2.5-1-2.5-3.6zM14.1 5.6c.6-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1 .1 2.1-.6 2.8-1.4z"/></svg>';

  // ---------- profile ----------
  MC.openProfile = function () {
    const P = Profile.d, S = P.stats, L = Profile.level(), me = Acct.me, T = me ? me.trophies : 0, lg = Acct.league(T);
    const losses = Math.max(0, P.matches - P.wins), rate = P.matches ? Math.round(P.wins / P.matches * 100) : 0, acc = S.throws ? Math.round(S.hits / S.throws * 100) : 0;
    const md = k => S.modes[k] || { m: 0, w: 0 }, u = Acct.s && Acct.s.user;
    let acct;
    if (Acct.signed()) acct = '<p>✅ مسجّل الدخول ' + (u.provider === 'apple' ? 'بحساب Apple' : u.provider === 'google' ? 'بحساب Google' + (u.email ? ' <bdi>' + esc(u.email) + '</bdi>' : '') : '<bdi>' + esc(u.email) + '</bdi>') + ' — كؤوسك وتقدّمك محفوظة بحسابك.</p><div class="btns"><button class="lgbtn out" data-act="acout">تسجيل خروج</button><button class="lgbtn out" data-act="acdel">حذف الحساب</button></div>';
    else acct = '<p>أنت تلعب كضيف. سجّل دخول عشان تنحفظ كؤوسك وتقدّمك وتقدر تلعب من أي جهاز.</p><div class="btns">' +
      (Acct.apple() ? '<button class="lgbtn ap" data-act="acapple">' + APPLE_SVG + 'الدخول بـ Apple</button>' : '') +
      '<button class="lgbtn go" data-act="acgoogle">' + G_SVG + 'الدخول بـ Google</button>' +
      '<button class="lgbtn em" data-act="acmail">✉️ الدخول بالإيميل</button></div>';
    this._modal('<div class="pf3">' + top('الملف الشخصي') +
      '<div class="pf3hero"><div class="pf3av"><img alt="" src="' + myAv() + '"></div>' +
      '<div class="pf3id"><input type="text" id="pf-name" maxlength="12" value="' + esc(P.name) + '" autocomplete="off" spellcheck="false" aria-label="الاسم">' +
      '<div class="pf3lv">المستوى ' + L.level + '<div class="pbar"><i style="width:' + (L.frac * 100).toFixed(0) + '%"></i></div><small>' + L.cur + '/' + L.need + '</small></div>' +
      '<div class="pf3acc">' + (Acct.signed() ? '✅ حساب محفوظ' : '👤 ضيف') + '</div></div>' +
      '<div class="pf3tro"><div class="lg" style="color:' + lg.color + '">دوري ' + lg.name + '</div><div class="tv"><img alt="" src="' + CUP + '"><span data-v="tro">' + (me ? T.toLocaleString('en-US') : '—') + '</span></div>' +
      '<div class="wr" data-v="wrank">' + rankText(me) + '</div></div></div>' +
      '<div class="pf3sec">' + acct + '</div>' +
      '<h3>إحصائياتي</h3><div class="rgrid">' +
      '<div><b>' + P.wins + '</b><span>فوز</span></div><div><b>' + losses + '</b><span>خسارة</span></div><div><b>' + P.matches + '</b><span>مباريات</span></div><div><b>' + rate + '%</b><span>نسبة الفوز</span></div>' +
      '<div><b>' + (me ? me.best : 0) + '</b><span>أعلى كؤوس</span></div><div><b>' + (S.bestStreak || 0) + '</b><span>أطول سلسلة فوز</span></div><div><b>' + (S.hits || 0) + '</b><span>ضربات</span></div><div><b>' + acc + '%</b><span>دقة الرمي</span></div>' +
      '<div><b>' + (S.dodges || 0) + '</b><span>تفادي</span></div><div><b>' + (S.bestGold || 0) + '</b><span>أعلى ذهب</span></div><div><b>' + (S.bestRain || 0) + 'ث</b><span>صمود بالمطر</span></div><div><b>' + L.level + '</b><span>المستوى</span></div></div>' +
      '<h3>المودات</h3><div class="alist">' + MODE_ORDER.map(k => '<div><span class="ai">' + MODE_INFO[k].icon + '</span><span class="at">' + MODE_INFO[k].name + '<small>' + md(k).m + ' مباراة</small></span><span class="ar">' + md(k).w + ' 🏆</span></div>').join('') + '</div>' +
      '<div class="mbtns"><button class="gold sm" data-act="lbworld">الترتيب العالمي</button><button class="gold sm" data-act="close">رجوع</button></div></div>', true);
    const nm = this.mcard.querySelector('#pf-name'); nm.addEventListener('input', () => this._setName(nm.value)); nm.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') nm.blur(); });
    if (!me) Acct.sync().then(() => { if (this.modal.classList.contains('on') && this.mcard.querySelector('.pf3')) this.openProfile(); }).catch(() => { });
  };
  // a new name goes to the ranking too
  const setName = MC._setName; MC._setName = function (v) { setName.call(this, v); clearTimeout(Acct._nmT); Acct._nmT = setTimeout(() => Acct.sync().catch(() => { }), 1500); };

  // ---------- e-mail sign in ----------
  MC.openMailLogin = function (msg) {
    this._modal('<div class="pf3 lgf">' + top('الدخول بالإيميل') +
      '<p>اكتب إيميلك وكلمة سر. إذا ما عندك حساب، نسوي لك واحد على طول.</p>' +
      '<div class="mrow"><label>الإيميل</label><input type="email" id="lg-em" autocomplete="email" inputmode="email" spellcheck="false" dir="ltr"></div>' +
      '<div class="mrow"><label>كلمة السر</label><input type="password" id="lg-pw" autocomplete="current-password" dir="ltr" placeholder="6 حروف أو أكثر"></div>' +
      (msg ? '<p style="color:#ffb0b0;font-weight:800">' + esc(msg) + '</p>' : '') +
      '<div class="mbtns"><button class="gold sm" data-act="acmailgo">دخول</button></div></div>', true);
    this.mcard.querySelectorAll('input').forEach(i => i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') this._act('acmailgo'); }));
  };
  // website: Google's own button (Google needs its button pressed in the page; the iPhone app uses the native sheet instead)
  MC.openGoogleLogin = function (msg) {
    this._modal('<div class="pf3 lgf">' + top('الدخول بـ Google') +
      '<p>دوس الزر واختر حساب Google حقك.</p><div class="gbox"><p class="lbwait">…</p></div>' +
      (msg ? '<p style="color:#ffb0b0;font-weight:800">' + esc(msg) + '</p>' : '') + '</div>', true);
    const box = this.mcard.querySelector('.gbox'), here = () => this.modal.classList.contains('on') && this.mcard.contains(box);
    Acct.googleButton(box, (e, r) => { if (!here() && !r) return; if (e) this.openGoogleLogin(Acct.errText(e)); else finish(this, r); })
      .then(() => { const w = box.querySelector('.lbwait'); if (w) w.remove(); })
      .catch(e => { if (here()) box.innerHTML = '<p class="lbwait">' + Acct.errText(e) + '</p>'; });
  };
  const finish = (menu, r) => {
    if (r === 'reload') { menu.toast('أهلًا فيك! جاري تحميل تقدّمك…'); setTimeout(() => location.reload(), 900); return; }
    menu.toast('تم تسجيل الدخول ✅'); menu.openProfile();
  };
  const ta = Tour.act;
  Tour.act = function (menu, a, el) {
    if (a === 'board' || a === 'lbworld') { menu.openRecords('world'); return true; }
    if (a === 'acmail') { menu.openMailLogin(); return true; }
    if (a === 'acmailgo') {
      const em = (menu.mcard.querySelector('#lg-em') || {}).value || '', pw = (menu.mcard.querySelector('#lg-pw') || {}).value || '';
      if (!/^\S+@\S+\.\S+$/.test(em.trim())) { menu.toast('الإيميل مو صحيح'); return true; }
      if (pw.length < 6) { menu.toast('كلمة السر لازم 6 حروف أو أكثر'); return true; }
      const b = menu.mcard.querySelector('[data-act=acmailgo]'); if (b) { b.disabled = true; b.textContent = '…'; }
      Acct.email(em.trim().toLowerCase(), pw).then(r => finish(menu, r)).catch(e => menu.openMailLogin(Acct.errText(e)));
      return true;
    }
    if (a === 'acapple') { Acct.withApple().then(r => finish(menu, r)).catch(e => menu.toast(Acct.errText(e))); return true; }
    if (a === 'acgoogle') {
      if (Acct.gNative()) Acct.withGoogleNative().then(r => finish(menu, r)).catch(e => menu.toast(Acct.errText(e)));
      else if (Acct.native()) menu.toast(Acct.errText(new Error('provider not enabled')));
      else menu.openGoogleLogin();
      return true;
    }
    if (a === 'acout') { Acct.signOut().then(() => { menu.toast('تم تسجيل الخروج'); menu.openProfile(); }); return true; }
    if (a === 'lbme') { menu.openProfile(); return true; }
    if (a === 'acdel') { menu._modal('<div class="pf3">' + top('حذف الحساب') + '<p>بينحذف حسابك وكؤوسك من السيرفر نهائيًا، وما نقدر نرجعها.</p><div class="mbtns"><button class="gold sm" data-act="acdelgo">احذف حسابي</button><button class="gold sm" data-act="lbme">لا، رجوع</button></div></div>', true); return true; }
    if (a === 'acdelgo') { Acct.deleteMe().then(() => { menu.toast('انحذف حسابك'); menu.openProfile(); }).catch(e => menu.toast(Acct.errText(e))); return true; }
    return ta.call(this, menu, a, el);
  };

  // ---------- world ranking (+ the old local tabs under the same top bar) ----------
  const records = MC.openRecords;
  const tabs = cur => '<div class="mtabs">' + [['world', 'العالم'], ['me', 'سجلّي'], ['daily', 'تحديات اليوم'], ['ach', 'الإنجازات']].map(([k, t]) => '<button data-tab="' + k + '"' + (k === cur ? ' class="on"' : '') + '>' + t + '</button>').join('') + '</div>';
  const bindTabs = menu => menu.mcard.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { SR_AUDIO.sfx('click'); menu.openRecords(b.dataset.tab); }));
  const row = (x, mine) => {
    const lg = Acct.league(x.trophies), r = Number(x.rnk);
    return '<div class="lbr' + (mine ? ' me' : '') + '"' + (mine ? ' data-act="lbme"' : '') + '><span class="rk' + (r <= 3 ? ' r' + r : '') + '">' + r + '</span><span class="av"><img alt="" src="' + (mine ? myAv() : charPic(x.chr)) + '"></span>' +
      '<span class="nm"><bdi>' + esc(x.name) + '</bdi><small>Lv.' + (x.lv || 1) + ' · <span style="color:' + lg.color + '">' + lg.name + '</span></small></span><span class="tr"><img alt="" src="' + CUP + '">' + Number(x.trophies).toLocaleString('en-US') + '</span></div>';
  };
  MC.openRecords = function (tab) {
    if (tab !== 'world') {
      records.call(this, tab);
      const h = this.mcard.querySelector('h2'); if (h) { const w = document.createElement('div'); w.innerHTML = top('الترتيب', tabs(tab)); h.replaceWith(w.firstChild); }
      const old = this.mcard.querySelector('.mtabs:not(.pf3top .mtabs)'); if (old) old.remove();
      this.mcard.classList.add('wide'); const wrap = document.createElement('div'); wrap.className = 'lb3'; while (this.mcard.firstChild) wrap.appendChild(this.mcard.firstChild); this.mcard.appendChild(wrap);
      bindTabs(this); return;
    }
    const draw = (body) => { this._modal('<div class="lb3">' + top('الترتيب العالمي', tabs('world')) + body + '</div>', true); bindTabs(this); };
    const show = () => {
      const list = Acct.board || [], me = Acct.me, inList = list.some(x => x.me);
      let body = '<div class="lbl">' + (list.length ? list.map(x => row(x, x.me)).join('') : '<p class="lbwait">ما في لاعبين بالترتيب للحين — العب وكن الأول! 🏆</p>') + '</div>';
      if (me && !inList) body += '<div class="lbme"><div class="lbgap">⋮</div>' + row({ rnk: me.rnk, name: Profile.d.name, lv: Profile.level().level, trophies: me.trophies }, true) + '</div>';
      body += '<p class="mnote">فوز أونلاين +30 🏆 · خسارة أونلاين −20 · فوز على الكمبيوتر +10 · خسارة −5</p>';
      draw(body);
    };
    if (Acct.board && Date.now() - Acct.boardAt < 30000) return show();
    draw('<p class="lbwait">جاري تحميل الترتيب…</p>');
    Promise.all([Acct.sync(), Acct.rpc('leaderboard', { p_limit: 100 })]).then(([, b]) => { Acct.board = b || []; Acct.boardAt = Date.now(); if (this.modal.classList.contains('on') && this.mcard.querySelector('.lb3')) show(); })
      .catch(e => { if (this.modal.classList.contains('on') && this.mcard.querySelector('.lb3')) draw('<p class="lbwait">' + Acct.errText(e) + '</p><div class="mbtns"><button class="gold sm" data-act="lbworld">حاول مرة ثانية</button></div>'); });
  };

  // ---------- trophies on the main menu, next to the level ----------
  setInterval(() => {
    const rw = document.querySelector('.m3tl .rw'); if (rw && !rw.querySelector('.m4tro')) { const s = document.createElement('span'); s.className = 'm4tro'; s.innerHTML = '<img alt="" src="' + CUP + '"><b data-v="tro"></b>'; rw.appendChild(s); Acct.paint(); }
    if (Acct.lastDelta && window.__menu && __menu.screen === 'main' && !(__menu.c && __menu.c.phase === 'fight')) { const d = Acct.lastDelta; Acct.lastDelta = 0; __menu.toast((d > 0 ? '+' : '') + d + ' 🏆'); }
  }, 1000);
  // cloud save after changes, and a first sync shortly after start
  const save = Profile.save.bind(Profile); Profile.save = function () { save(); Acct.queueSave(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden && Acct.signed() && Acct._saveT) { clearTimeout(Acct._saveT); Acct._saveT = null; Acct.pushSave(); } });
  setTimeout(() => Acct.sync().catch(e => console.warn('account', e.message)), 2500);

  Object.assign(LANG_EN, {
    'الملف الشخصي': 'Profile', 'الترتيب العالمي': 'World ranking', 'الترتيب': 'Ranking', 'العالم': 'World', 'سجلّي': 'My record', 'تحديات اليوم': "Today's challenges", 'الإنجازات': 'Achievements',
    'إحصائياتي': 'My stats', 'المودات': 'Modes', 'فوز': 'Wins', 'خسارة': 'Losses', 'مباريات': 'Matches', 'نسبة الفوز': 'Win rate', 'أعلى كؤوس': 'Best trophies',
    'أطول سلسلة فوز': 'Best win streak', 'ضربات': 'Hits', 'دقة الرمي': 'Accuracy', 'تفادي': 'Dodges', 'أعلى ذهب': 'Best gold', 'صمود بالمطر': 'Rain survival', 'المستوى': 'Level',
    'رجوع': 'Back', 'تسجيل خروج': 'Sign out', 'الدخول بـ Apple': 'Sign in with Apple', 'الدخول بـ Google': 'Sign in with Google',
    'دوس الزر واختر حساب Google حقك.': 'Tap the button and pick your Google account.', '✉️ الدخول بالإيميل': '✉️ Sign in with e-mail', 'الدخول بالإيميل': 'Sign in with e-mail',
    'أنت تلعب كضيف. سجّل دخول عشان تنحفظ كؤوسك وتقدّمك وتقدر تلعب من أي جهاز.': "You're playing as a guest. Sign in to keep your trophies and progress and play on any device.",
    '✅ حساب محفوظ': '✅ Account saved', '👤 ضيف': '👤 Guest', 'الإيميل': 'E-mail', 'كلمة السر': 'Password', 'دخول': 'Sign in', '6 حروف أو أكثر': '6 characters or more',
    'اكتب إيميلك وكلمة سر. إذا ما عندك حساب، نسوي لك واحد على طول.': "Type your e-mail and a password. If you don't have an account, we make one right away.",
    'كلمة السر غلط': 'Wrong password', 'كلمة السر لازم 6 حروف أو أكثر': 'The password needs 6 characters or more', 'الإيميل مو صحيح': "That e-mail isn't valid", 'تم الإلغاء': 'Cancelled',
    'تسجيل الدخول هذا مو مفعّل بعد': "This sign-in isn't switched on yet", 'ما في اتصال بالإنترنت': 'No internet connection', 'ما زبط — جرّب مرة ثانية': "Didn't work — try again",
    'تم تسجيل الدخول ✅': 'Signed in ✅', 'تم تسجيل الخروج': 'Signed out', 'أهلًا فيك! جاري تحميل تقدّمك…': 'Welcome back! Loading your progress…',
    'جاري تحميل الترتيب…': 'Loading the ranking…', 'حاول مرة ثانية': 'Try again', 'ما في لاعبين بالترتيب للحين — العب وكن الأول! 🏆': 'No players in the ranking yet — play and be the first! 🏆',
    'فوز أونلاين +30 🏆 · خسارة أونلاين −20 · فوز على الكمبيوتر +10 · خسارة −5': 'Online win +30 🏆 · online loss −20 · win vs computer +10 · loss −5',
    'بالعالم': 'in the world', 'حذف الحساب': 'Delete account', 'احذف حسابي': 'Delete my account', 'لا، رجوع': 'No, go back', 'انحذف حسابك': 'Your account was deleted',
    'بينحذف حسابك وكؤوسك من السيرفر نهائيًا، وما نقدر نرجعها.': 'Your account and trophies will be deleted from the server for good, and we cannot bring them back.', 'دوري': 'League', 'برونزي': 'Bronze', 'فضي': 'Silver', 'ذهبي': 'Gold', 'كريستالي': 'Crystal', 'ماسي': 'Diamond', 'أسطوري': 'Legend'
  });
  if (typeof Lang !== 'undefined') Lang._re = null;
})();
window.Acct = Acct;
