/* ===== 08e menu data: locally saved profile + progression + settings + cosmetics ownership =====
   Everything here is real saved state (localStorage). Coins, gems and XP start at zero. Premium gems are never awarded automatically
   and nothing can be bought with real money. Rewards are granted once per completed match (Combat.finish -> Profile.finishMatch). */
const SHOP_ITEMS = [
  // sandal skins (the thrown sandal)
  { id: 'sandal:classic', cat: 'sandal', key: 'classic', name: 'النعال الكلاسيك', price: 0 },
  { id: 'sandal:black', cat: 'sandal', key: 'black', name: 'نعال أسود', price: 150 },
  { id: 'sandal:white', cat: 'sandal', key: 'white', name: 'زنوبة بيضا', price: 150 },
  { id: 'sandal:pink', cat: 'sandal', key: 'pink', name: 'نعال وردي', price: 250 },
  { id: 'sandal:camo', cat: 'sandal', key: 'camo', name: 'نعال عسكري', price: 300 },
  { id: 'sandal:kuwait', cat: 'sandal', key: 'kuwait', name: 'نعال الكويت', price: 400 },
  { id: 'sandal:royal', cat: 'sandal', key: 'royal', name: 'النعال الملكي', price: 900 },
  // throw trails
  { id: 'trail:none', cat: 'trail', key: 'none', name: 'بدون أثر', price: 0 },
  { id: 'trail:sparkle', cat: 'trail', key: 'sparkle', name: 'لمعة ذهبية', price: 300 },
  { id: 'trail:mint', cat: 'trail', key: 'mint', name: 'نسمة نعناع', price: 300 },
  { id: 'trail:fire', cat: 'trail', key: 'fire', name: 'أثر ناري', price: 500 },
  { id: 'trail:rainbow', cat: 'trail', key: 'rainbow', name: 'قوس قزح', price: 700 },
  // dishdasha colours
  { id: 'thobe:white', cat: 'thobe', key: 'white', name: 'دشداشة بيضا', price: 0 },
  { id: 'thobe:beige', cat: 'thobe', key: 'beige', name: 'دشداشة بيج', price: 200 },
  { id: 'thobe:grey', cat: 'thobe', key: 'grey', name: 'دشداشة رصاصي', price: 250 },
  { id: 'thobe:sky', cat: 'thobe', key: 'sky', name: 'دشداشة سماوي', price: 250 },
  { id: 'thobe:brown', cat: 'thobe', key: 'brown', name: 'دشداشة قهوائي', price: 350 },
  { id: 'thobe:navy', cat: 'thobe', key: 'navy', name: 'دشداشة كحلي', price: 400 },
  // accessories
  { id: 'acc:none', cat: 'acc', key: 'none', name: 'بدون', price: 0 },
  { id: 'acc:shades', cat: 'acc', key: 'shades', name: 'نظارة شمسية', price: 350 }
];
const DAILY_POOL = [
  { id: 'play3', t: 'العب 3 مباريات', goal: 3, coins: 60 },
  { id: 'win2', t: 'اربح مباراتين', goal: 2, coins: 120 },
  { id: 'hits15', t: 'اضرب 15 ضربة نعال', goal: 15, coins: 90 },
  { id: 'dodge5', t: 'تفادَ 5 نعالات بالانحناء', goal: 5, coins: 80 },
  { id: 'hot1', t: 'اربح جولة النعال الحار', goal: 1, coins: 120 },
  { id: 'rain60', t: 'اصمد 60 ثانية في مطر النعال', goal: 60, coins: 100 },
  { id: 'gold12', t: 'اجمع 12 نعال ذهبي', goal: 12, coins: 100 },
  { id: 'modes3', t: 'جرّب 3 أطوار مختلفة', goal: 3, coins: 90 }
];
const ACHIEVEMENTS = [
  { id: 'first_win', t: 'أول فوز', d: 'اربح أول مباراة', coins: 100 },
  { id: 'wins10', t: 'عشرة انتصارات', d: 'اربح 10 مباريات', coins: 300 },
  { id: 'hits100', t: 'يد من ذهب', d: '100 ضربة نعال', coins: 250 },
  { id: 'dodge25', t: 'ملك التفادي', d: 'تفادَ 25 نعال', coins: 150 },
  { id: 'flawless', t: 'ولا خدش', d: 'اربح الدوانية بدون ما تخسر قلب', coins: 200 },
  { id: 'hot_win', t: 'ما يحترق', d: 'اربح النعال الحار', coins: 150 },
  { id: 'rain_win', t: 'سيد المطر', d: 'اربح مطر النعال', coins: 150 },
  { id: 'gold15', t: 'جامع الذهب', d: '15 نقطة في مباراة النعال الذهبي', coins: 200 },
  { id: 'lvl5', t: 'المستوى 5', d: 'وصل للمستوى 5', coins: 200 },
  { id: 'buy1', t: 'أول شراء', d: 'اشترِ أي غرض من المتجر', coins: 50 }
];
const Profile = {
  d: null,
  defaults() {
    return { name: 'اللاعب', coins: 0, gems: 0, xp: 0, matches: 0, wins: 0, players: 4, mode: 'classic',
      settings: { quality: 'high', lockPref: false, music: 70, sfx: 80, diff: 'normal', vibrate: true, shake: true },
      stats: { throws: 0, hits: 0, dodges: 0, elims: 0, gold: 0, bestGold: 0, bestRain: 0, streak: 0, bestStreak: 0, modes: {} },
      ach: {}, daily: { day: '', list: [] }, owned: { 'sandal:classic': 1, 'trail:none': 1, 'thobe:white': 1, 'acc:none': 1 },
      equip: { sandal: 'classic', trail: 'none', thobe: 'white', acc: 'none' },
      sid: null, friends: [], fout: [], recent: [] };
  },
  load() {
    // moved server address: the old page hands the saved profile over in the link (#mig=...). It is only used when this site
    // has no profile yet, so it can never overwrite progress already here.
    try { const m = /[#&]mig=([^&]+)/.exec(location.hash); if (m) { const o = JSON.parse(decodeURIComponent(escape(atob(decodeURIComponent(m[1])))));
      if (o && !localStorage.getItem('sr_profile')) { if (typeof o.sr_profile === 'string' && JSON.parse(o.sr_profile)) localStorage.setItem('sr_profile', o.sr_profile); if (typeof o.sr_name === 'string') localStorage.setItem('sr_name', o.sr_name.slice(0, 40)); }
      history.replaceState(null, '', location.pathname + location.search); } } catch (e) { }
    const D = this.defaults(); this.d = D;
    try {
      const j = JSON.parse(localStorage.getItem('sr_profile') || 'null');
      if (j) {
        Object.assign(this.d, j);
        ['settings', 'stats', 'owned', 'equip', 'daily', 'ach'].forEach(k => { this.d[k] = Object.assign({}, D[k], j[k] || {}); });
        this.d.stats.modes = Object.assign({}, (j.stats && j.stats.modes) || {});
        if (this.d.settings.quality === 'ultra' || this.d.settings.quality === 'high' || this.d.settings.quality === 'medium' || this.d.settings.quality === 'low') { } else this.d.settings.quality = 'high';
      } else { const old = localStorage.getItem('sr_name'); if (old) this.d.name = old; }
    } catch (e) { }
    this.d.players = Math.max(2, Math.min(6, this.d.players | 0 || 4));
    if (!MODE_ORDER.includes(this.d.mode)) this.d.mode = 'classic';
    this.daily();
    return this;
  },
  save() { try { localStorage.setItem('sr_profile', JSON.stringify(this.d)); } catch (e) { } },
  // level n needs 100 + 50*(n-1) XP
  level(xp) {
    let lv = 1, rem = xp == null ? this.d.xp : xp, need = 100;
    while (rem >= need) { rem -= need; lv++; need = 100 + 50 * (lv - 1); }
    return { level: lv, cur: rem, need, frac: rem / need };
  },
  // today's 3 challenges (same for the whole day, picked from the pool by date)
  daily() {
    const day = new Date().toISOString().slice(0, 10), D = this.d.daily;
    if (D.day !== day) {
      let seed = 0; for (const ch of day) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
      const pool = DAILY_POOL.slice(), list = [];
      while (list.length < 3) { seed = (seed * 1103515245 + 12345) >>> 0; const i = seed % pool.length; list.push({ id: pool[i].id, prog: 0, done: false, modes: [] }); pool.splice(i, 1); }
      this.d.daily = { day, list }; this.save();
    }
    return this.d.daily.list.map(x => Object.assign({}, DAILY_POOL.find(p => p.id === x.id), x));
  },
  _ach(id, news) { if (this.d.ach[id]) return; const a = ACHIEVEMENTS.find(x => x.id === id); if (!a) return; this.d.ach[id] = Date.now(); this.d.coins += a.coins; news.push('إنجاز: ' + a.t + ' (+' + a.coins + ')'); },
  // r: { mode, won, opponents, stats:{throws,hits,dodges,elims,gold}, score, flawless, survived, rank }
  finishMatch(r) {
    const d = this.d, S = d.stats, st = r.stats || {}, news = [], lv0 = this.level();
    const coins = 20 + 8 * r.opponents + (r.won ? 60 : 0) + Math.min(30, (st.hits || 0) * 3) + (r.mode === 'gold' ? Math.min(40, (r.score || 0) * 2) : 0) + (r.mode === 'rain' ? Math.min(30, Math.floor((r.survived || 0) / 4)) : 0);
    const xp = 30 + 5 * r.opponents + (r.won ? 50 : 0) + Math.min(40, (st.hits || 0) * 4) + Math.min(20, (st.dodges || 0) * 3);
    d.coins += coins; d.xp += xp; d.matches++; if (r.won) d.wins++;
    ['throws', 'hits', 'dodges', 'elims', 'gold'].forEach(k => S[k] = (S[k] || 0) + (st[k] || 0));
    const M = S.modes[r.mode] || (S.modes[r.mode] = { m: 0, w: 0 }); M.m++; if (r.won) M.w++;
    if (r.won) { S.streak = (S.streak || 0) + 1; S.bestStreak = Math.max(S.bestStreak || 0, S.streak); } else S.streak = 0;
    if (r.mode === 'gold') S.bestGold = Math.max(S.bestGold || 0, r.score || 0);
    if (r.mode === 'rain') S.bestRain = Math.max(S.bestRain || 0, Math.round(r.survived || 0));
    // daily challenges
    this.daily(); d.daily.list.forEach(x => {
      if (x.done) return; const P = DAILY_POOL.find(p => p.id === x.id);
      if (x.id === 'play3') x.prog++; else if (x.id === 'win2' && r.won) x.prog++; else if (x.id === 'hits15') x.prog += st.hits || 0;
      else if (x.id === 'dodge5') x.prog += st.dodges || 0; else if (x.id === 'hot1' && r.mode === 'hot' && r.won) x.prog++;
      else if (x.id === 'rain60' && r.mode === 'rain') x.prog = Math.max(x.prog, Math.round(r.survived || 0)); else if (x.id === 'gold12') x.prog += st.gold || 0;
      else if (x.id === 'modes3') { x.modes = x.modes || []; if (!x.modes.includes(r.mode)) x.modes.push(r.mode); x.prog = x.modes.length; }
      if (x.prog >= P.goal) { x.prog = P.goal; x.done = true; d.coins += P.coins; news.push('تحدي اليوم: ' + P.t + ' (+' + P.coins + ')'); }
    });
    // achievements
    if (r.won) this._ach('first_win', news); if (d.wins >= 10) this._ach('wins10', news); if (S.hits >= 100) this._ach('hits100', news); if (S.dodges >= 25) this._ach('dodge25', news);
    if (r.won && r.mode === 'classic' && r.flawless) this._ach('flawless', news); if (r.won && r.mode === 'hot') this._ach('hot_win', news);
    if (r.won && r.mode === 'rain') this._ach('rain_win', news); if (r.mode === 'gold' && (r.score || 0) >= 15) this._ach('gold15', news);
    const lv1 = this.level(); if (lv1.level >= 5) this._ach('lvl5', news);
    if (lv1.level > lv0.level) news.unshift('ترقية للمستوى ' + lv1.level + '! 🎉');
    this.save();
    return { coins, xp, levelUp: lv1.level > lv0.level, fromFrac: lv1.level > lv0.level ? 0 : lv0.frac, news, survived: r.survived, mode: r.mode, won: r.won };
  },
  // kept for older callers
  award(won, opponents) { return this.finishMatch({ mode: 'classic', won, opponents, stats: {} }); },
  owns(id) { return !!this.d.owned[id]; },
  buy(id) {
    const it = SHOP_ITEMS.find(x => x.id === id); if (!it || this.owns(id)) return { ok: false };
    if (this.d.coins < it.price) return { ok: false, need: it.price - this.d.coins };
    this.d.coins -= it.price; this.d.owned[id] = 1; const news = []; this._ach('buy1', news); this.equip(it); this.save(); return { ok: true, news };
  },
  equip(it) { if (!this.owns(it.id)) return false; this.d.equip[it.cat] = it.key; this.save(); return true; },
  QUALITY: { low: 1, medium: 1.5, high: 2, ultra: 3 }       // device-pixel-ratio cap per graphics quality
};
Profile.load();
window.__profile = Profile;
