/* ===== 08s shop + locker, part 3: the two pages ===== */
Object.assign(MenuController.prototype, {
  _sxRoot() {
    if (this.sx) return this.sx; const e = this.sx = document.createElement('div'); e.className = 'sx'; this.el.appendChild(e);
    e.addEventListener('click', ev => {
      const t = ev.target.closest('[data-sx]'); if (!t) return; const [a, v] = t.dataset.sx.split('|'), find = () => SHOP_ITEMS.find(x => x.id === v); SR_AUDIO.init();
      if (a === 'buy' || a === 'chest') { if (a === 'buy') this._lkBuy(); else this._sxChest(v, t); return; }
      SR_AUDIO.sfx(a === 'back' ? 'back' : 'click');
      if (a === 'back') this._sxClose(); else if (a === 'shop') this.openShop(); else if (a === 'locker') this.openChars(); else if (a === 'jump') this._sxJump(v);
      else if (a === 'open') this.openChars(find(), true); else if (a === 'cat') this._lkCat(v); else if (a === 'pick') this._lkPick(find());
    });
    window.addEventListener('keydown', ev => { if (ev.key === 'Escape' && this.active && this.sxPage) { this._sxClose(); ev.stopImmediatePropagation(); } }, true);
    return e;
  },
  _sxClose() {
    if (this.sxPage === 'locker' && this._lkFromShop) { this.openShop(this._lkFromShop); return; }
    this.sxPage = null; document.body.classList.remove('sx-locker'); this._sxRoot().classList.remove('on'); clearInterval(this._sxT);
    if (this.stage) this.stage._trailOff();
    this._lookChanged(); this._sync(); if (this.screen === 'room') this._roomHero();
  },
  _sxShow(page) { const e = this._sxRoot(); this.closeModal(); if (this.sxPage !== page) { e.classList.remove('on'); void e.offsetWidth; } this.sxPage = page; document.body.classList.toggle('sx-locker', page === 'locker'); e.classList.add('on'); clearInterval(this._sxT); return e; },
  _sxTop(title, act, label) {
    const P = Profile.d, D = this._disp || {}, v = k => shopNum(Math.round(D[k] != null ? D[k] : P[k]));
    return '<div class="sx-top"><button class="sx-btn sx-back" data-sx="back" aria-label="رجوع"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button><h2>' + title + '</h2><button class="sx-btn sx-go" data-sx="' + act + '">' + label + '</button><div class="sx-sp"></div>' +
      '<div class="sx-pill" data-k="coins">' + COIN_I + '<span>' + v('coins') + '</span></div><div class="sx-pill" data-k="gems">' + GEM_I + '<span>' + v('gems') + '</span></div></div>';
  },
  _sxWorn(it) { const E = Profile.d.equip; return it.cat === 'thobe' ? (it.char || 'boy') === E.char && E.thobe === it.key : E[it.cat] === it.key; },
  _sxCard(it, act, o) {
    o = o || {}; const own = Profile.owns(it.id), p = Profile.priceOf(it), off = !own && Profile.shopToday().off[it.id], r = it.price ? rarityOf(it) : 'common';
    const foot = this._sxWorn(it) ? '<div class="sx-p eq">✔ لابسه</div>' : own ? '<div class="sx-p own">عندك</div>' : '<div class="sx-p' + (Profile.d[it.cur || 'coins'] < p ? ' no' : '') + '">' + (it.cur === 'gems' ? GEM_I : COIN_I) + shopNum(p) + (off ? ' <s>' + shopNum(it.price) + '</s>' : '') + '</div>';
    return '<div class="sx-c ' + r + (o.big ? ' big' : '') + (o.sel ? ' sel' : '') + '" data-sx="' + act + '|' + it.id + '" data-id="' + it.id + '">' + (off ? '<div class="sx-off">-' + off + '%</div>' : '') +
      '<div class="sx-in">' + (o.big ? '<div class="sx-tag">' + RARITY[r].n + '</div>' : '') + '<div class="sx-im">' + shopPic(it) + '</div><div class="sx-n">' + it.name + '</div>' + foot + '</div></div>';
  },
  // ---------- shop ----------
  openShop(at) {
    const e = this._sxShow('shop'), T = Profile.shopToday(), P = Profile.d;
    const odds = k => ['common', 'rare', 'legend'].filter(r => CHESTS[k].odds[r]).map(r => RARITY[r].n + ' ' + CHESTS[k].odds[r] + '٪').join(' · ');
    const chest = k => { const C = CHESTS[k]; return '<div class="sx-c sx-chest big ' + (k === 'royal' ? 'legend' : 'rare') + '" data-sx="chest|' + k + '"><div class="sx-in"><div class="chv">' + chestSVG(k) + '</div><div class="sx-n">' + C.n + '</div><div class="sx-odds">' + odds(k) + '<br>غرض ما عندك + عملات</div><div class="sx-p' + (P[C.cur] < C.price ? ' no' : '') + '">' + (C.cur === 'gems' ? GEM_I : COIN_I) + C.price + '</div></div></div>'; };
    const sec = (id, h, body, cls) => '<div class="sx-sec" data-sec="' + id + '"><div class="sx-h">' + h + '</div><div class="sx-grid ' + (cls || '') + '">' + body + '</div></div>';
    const cats = SHOP_CATS.map(([k, t]) => { const L = SHOP_ITEMS.filter(i => i.cat === k && i.price > 0).sort((a, b) => Profile.owns(a.id) - Profile.owns(b.id) || (a.cur ? 1e6 : 0) + a.price - (b.cur ? 1e6 : 0) - b.price); return sec(k, t, L.map(i => this._sxCard(i, 'open', { big: k === 'char' })).join(''), k === 'char' ? 'wide' : ''); }).join('');
    const tabs = [['today', 'عروض اليوم'], ['chest', 'الصناديق']].concat(SHOP_CATS);
    e.innerHTML = this._sxTop('المتجر', 'locker', 'خزانتي') + '<div class="sx-strip">' +
      sec('today', 'عروض اليوم <span class="t" data-left></span>', this._sxCard(T.hero, 'open', { big: true }) + T.list.map(i => this._sxCard(i, 'open')).join(''), 'today') +
      sec('chest', 'الصناديق', chest('wood') + chest('royal'), 'wide') + cats + '</div>' +
      '<div class="sx-tabs">' + tabs.map(c => '<button data-sx="jump|' + c[0] + '" data-tab="' + c[0] + '">' + c[1] + '</button>').join('') + '</div>';
    const st = e.querySelector('.sx-strip'), left = e.querySelector('[data-left]'), secs = [...e.querySelectorAll('.sx-sec')], btns = [...e.querySelectorAll('.sx-tabs button')];
    const tick = () => { const s = Math.floor(Profile.shopToday().left / 1000), p = n => String(n).padStart(2, '0'); left.textContent = p(Math.floor(s / 3600)) + ':' + p(Math.floor(s / 60) % 60) + ':' + p(s % 60); };
    tick(); this._sxT = setInterval(tick, 1000);
    const mark = () => {              // light up the tab of the section under the right-hand third of the screen
      const R = st.getBoundingClientRect(), x = R.right - R.width * 0.3, o = Math.abs(st.scrollLeft); let cur = 'today';
      for (const s of secs) { const r = s.getBoundingClientRect(); if (r.right > x) cur = s.dataset.sec; }
      if (o > 10 && o + st.clientWidth >= st.scrollWidth - 4) cur = secs[secs.length - 1].dataset.sec;
      btns.forEach(b => b.classList.toggle('on', b.dataset.tab === cur));
    };
    st.addEventListener('scroll', mark, { passive: true });
    st.addEventListener('wheel', ev => { if (Math.abs(ev.deltaY) > Math.abs(ev.deltaX)) { st.scrollLeft -= ev.deltaY; ev.preventDefault(); } }, { passive: false });
    if (typeof at === 'string') this._sxJump(at, true);
    mark();
  },
  openChestShop() { this.openShop('chest'); },
  _sxJump(k, now) {
    const st = this.sx.querySelector('.sx-strip'), s = this.sx.querySelector('[data-sec=' + k + ']'); if (!s) return;
    const d = s.getBoundingClientRect().right - st.getBoundingClientRect().right + parseFloat(getComputedStyle(st).paddingRight);
    st.scrollBy({ left: d, behavior: now ? 'auto' : 'smooth' });
  },
  _sxShake(el) { SR_AUDIO.sfx('warn'); el.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 220 }); },
  _sxChest(k, el) {
    const r = Rewards.buy(k);
    if (!r.ok) { this._sxShake(el); this.toast(r.cur === 'gems' ? 'ناقصك ' + r.need + ' 💎 — خذها من هدية اليوم وكل مستوى جديد' : 'ناقصك ' + shopNum(r.need) + ' عملة — العب مباريات واجمع'); return; }
    this._sync(); this._showChest(r);
  },
  // ---------- locker ----------
  _stage() { return this.stage || (this.stage = new LockerStage(this.r, this.scene)); },
  // the waiting room shows the player's own character on the podium; its arrows go through the characters they own
  _roomHero() { const s = this._stage(); s.mode('podium'); s.wear(Profile.lookWith(null)); s._hello = true; },
  _charStep(d) {
    const own = CHAR_ORDER.filter(k => Profile.owns('char:' + k)); if (own.length < 2) { this.toast('عندك شخصية وحدة — شوف الباقي بالمتجر'); return this.openChars(SHOP_ITEMS.find(x => x.id === 'char:' + CHAR_ORDER.find(k => !Profile.owns('char:' + k)))); }
    const k = own[(own.indexOf(Profile.d.equip.char) + d + own.length) % own.length]; Profile.equip(SHOP_ITEMS.find(x => x.id === 'char:' + k)); this._lookChanged(); this._roomHero();
  },
  openChars(item, fromShop) {
    this._stage().mode('locker');
    this._lkFromShop = fromShop ? (item ? item.cat : 'today') : null;
    const e = this._sxShow('locker');
    e.innerHTML = this._sxTop('خزانتي', 'shop', 'المتجر') + '<div class="sx-stage"><canvas></canvas><div class="sx-hint">اسحب عشان تلف الشخصية</div><div class="sx-bar"></div></div><div class="sx-cats">' +
      SHOP_CATS.map(([k, t, i]) => '<button data-sx="cat|' + k + '" data-cat="' + k + '"><img alt="" src="ui/shop/' + i + '.webp"><span>' + t + '</span></button>').join('') + '</div><div class="sx-items"></div>';
    const s = this.stage, box = e.querySelector('.sx-stage'); this._lkCv = box.querySelector('canvas'); s.yaw = 0; s.vy = 0; s.drag = false;
    let px = 0, pt = 0;
    box.addEventListener('pointerdown', ev => { if (ev.target.closest('.sx-bar')) return; s.drag = true; s.vy = 0; px = ev.clientX; pt = performance.now(); try { box.setPointerCapture(ev.pointerId); } catch (x) { } const h = e.querySelector('.sx-hint'); if (h) h.remove(); });
    box.addEventListener('pointermove', ev => { if (!s.drag) return; const dx = ev.clientX - px, n = performance.now(); s.yaw += dx * 0.011; s.vy = Math.max(-8, Math.min(8, dx * 0.011 / Math.max(0.008, (n - pt) / 1000))); px = ev.clientX; pt = n; });
    ['pointerup', 'pointercancel'].forEach(n => box.addEventListener(n, () => { s.drag = false; if (performance.now() - pt > 90) s.vy = 0; }));
    this._lkSel = null; s.wear(Profile.lookWith(null)); s._hello = true;
    this._lkCat(item ? item.cat : 'char', item);
  },
  _lkItems(k) { const s = this._lkSel, ch = s && s.cat === 'thobe' ? s.char || 'boy' : Profile.d.equip.char; return SHOP_ITEMS.filter(i => i.cat === k && (k !== 'thobe' || (i.char || 'boy') === ch)); },
  _lkCat(k, item) {
    this._lkK = k; const e = this.sx; e.querySelectorAll('.sx-cats button').forEach(b => b.classList.toggle('on', b.dataset.cat === k));
    this._lkSel = item || null; if (!item) { const L = this._lkItems(k); this._lkSel = L.find(i => this._sxWorn(i)) || L[0]; }
    this.stage.show(k); const hint = e.querySelector('.sx-hint'); if (hint && this._lkHint) hint.remove(); this._lkHint = true; this._lkGrid(); this._lkTry();
    const g = e.querySelector('.sx-items'), sel = g.querySelector('.sel'); g.scrollTop = sel ? Math.max(0, sel.offsetTop - g.clientHeight / 3) : 0;
  },
  _lkGrid() { const g = this.sx.querySelector('.sx-items'), y = g.scrollTop; g.innerHTML = this._lkItems(this._lkK).map(i => this._sxCard(i, 'pick', { sel: i.id === this._lkSel.id })).join(''); g.scrollTop = y; },
  _lkTry() {                       // dress the 3D character and fill the name bar
    const it = this._lkSel, s = this.stage, own = Profile.owns(it.id), p = Profile.priceOf(it), r = it.price ? rarityOf(it) : 'common';
    s.wear(Profile.lookWith(it));
    if (s.char) s.char.revive(); s.demoT = 0; s._trailOff(); if (it.cat === 'char') s._hello = true;
    this.sx.querySelector('.sx-bar').innerHTML = '<div class="nm">' + it.name + '<small style="color:' + RARITY[r].c + '">' + (it.price ? RARITY[r].n : 'مجاني') + '</small></div>' +
      (this._lkNeeds(it) ? '<button class="sx-btn sx-buy" data-sx="open|char:' + it.char + '">خذ شخصية ' + CHARS[it.char].name + '</button>' : this._sxWorn(it) ? '<div class="sx-buy eq">✔ لابسه</div>' : own ? '<button class="sx-btn sx-buy" data-sx="buy">البسه</button>' : '<button class="sx-btn sx-buy' + (Profile.d[it.cur || 'coins'] < p ? ' no' : '') + '" data-sx="buy">شراء ' + (it.cur === 'gems' ? GEM_I : COIN_I) + '<b>' + shopNum(p) + '</b></button>');
  },
  _lkEquip(it) { if (it.cat === 'thobe' && Profile.d.equip.char !== (it.char || 'boy') && Profile.owns('char:' + (it.char || 'boy'))) Profile.equip(SHOP_ITEMS.find(x => x.id === 'char:' + (it.char || 'boy'))); Profile.equip(it); },
  // an outfit of a character the player does not have yet: the character comes first
  _lkNeeds(it) { return it.cat === 'thobe' && it.char && !Profile.owns('char:' + it.char); },
  _lkPick(it) {                    // owned things are put on straight away, the rest is only tried on
    this._lkSel = it; if (Profile.owns(it.id) && !this._sxWorn(it)) this._lkEquip(it);
    this._lkGrid(); this._lkTry(); const c = this.sx.querySelector('[data-id="' + it.id + '"]'); if (c) c.classList.add('sx-pop');
  },
  _lkBuy() {
    const it = this._lkSel, s = this.stage; if (!it) return;
    if (Profile.owns(it.id)) { this._lkEquip(it); SR_AUDIO.sfx('click'); this._lkGrid(); this._lkTry(); return; }
    const r = Profile.buy(it.id);
    if (!r.ok) { this._sxShake(this.sx.querySelector('.sx-buy')); this.toast(r.cur === 'gems' ? 'ناقصك ' + r.need + ' 💎 — اشترِ جواهر من زر + فوق' : 'ناقصك ' + shopNum(r.need) + ' عملة — العب واجمع!'); return; }
    this._lkEquip(it); SR_AUDIO.sfx('coin'); Buzz('medium'); this.toast('مبروك! صار عندك: ' + it.name); (r.news || []).forEach((n, i) => setTimeout(() => this.toast(n), 1800 * (i + 1)));
    this.sx.querySelector('[data-k=coins] span').textContent = shopNum(Profile.d.coins); const gp = this.sx.querySelector('[data-k=gems] span'); if (gp) gp.textContent = shopNum(Profile.d.gems);
    this._lkGrid(); this._lkTry(); s._hello = false;
    if (!['dance', 'emote', 'dodge', 'trail'].includes(it.cat) && s.char.ready) s.char.playSequence([{ key: 'd_jump', t0: 0.3, t1: 1.9, rate: 1.3 }]);      // a happy jump
  }
});
(function () {                    // the stage is drawn only while the locker is open
  const f = MenuController.prototype.frame, sy = MenuController.prototype._sync;
  MenuController.prototype.frame = function (dt) { if (this.sxPage === 'locker' && this.stage) { this.stage.frame(dt, this._lkCv); return; } if (this.sxPage) return; f.call(this, dt); if (this.screen === 'room' && this.stage && this.stage.hero) this.stage.frame(dt, this._rhCv || (this._rhCv = this.el.querySelector('.rhero'))); };
  // the shop has its own coin / gem counters and "can I afford it" colours
  MenuController.prototype._sync = function () { sy.call(this); if (this.sxPage === 'shop' && this.sx.querySelector('.sx-strip')) { const st = this.sx.querySelector('.sx-strip'), x = st.scrollLeft; this.openShop(); this.sx.querySelector('.sx-strip').scrollLeft = x; } };
  const go = MenuController.prototype.go; MenuController.prototype.go = function (n) { if (this.sxPage) { this._lkFromShop = null; this.sxPage = null; document.body.classList.remove('sx-locker'); this.sx.classList.remove('on'); clearInterval(this._sxT); } const r = go.call(this, n); if (n === 'room') this._roomHero(); else if (this.stage) this.stage.hero = false; return r; };
  // coins fly to the counter that is on screen
  const ff = MenuController.prototype.flyTo; MenuController.prototype.flyTo = function (k, a, from) { if (!this.sxPage) return ff.call(this, k, a, from); const S = this.secs, sc = this.screen; this.secs = { [sc]: this.sx }; try { ff.call(this, k, a, from); } finally { this.secs = S; } };
})();
