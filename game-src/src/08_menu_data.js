/* ===== 08e menu data: locally saved profile + progression + settings + cosmetics ownership =====
   Everything here is real saved state (localStorage). Coins, gems and XP start at zero. Premium gems are never awarded automatically
   and nothing can be bought with real money. Rewards are granted once per completed match (Combat.finish -> Profile.finishMatch). */
const SHOP_ITEMS = [
  // characters
  { id: 'char:boy', cat: 'char', key: 'boy', name: 'حمّود', price: 0 },
  { id: 'char:grandma', cat: 'char', key: 'grandma', name: 'أمي العودة', price: 800 },
  { id: 'char:girl', cat: 'char', key: 'girl', name: 'نوّير', price: 1000 },
  { id: 'char:uncle', cat: 'char', key: 'uncle', name: 'عمّي جاسم', price: 1200 },
  // sandal skins (the thrown sandal)
  { id: 'sandal:classic', cat: 'sandal', key: 'classic', name: 'نعال البيت', price: 0 },
  { id: 'sandal:black', cat: 'sandal', key: 'black', name: 'نعال الدوام', price: 150 },
  { id: 'sandal:white', cat: 'sandal', key: 'white', name: 'زنوبة بيضا', price: 150 },
  { id: 'sandal:pink', cat: 'sandal', key: 'pink', name: 'نعال أختي', price: 250 },
  { id: 'sandal:camo', cat: 'sandal', key: 'camo', name: 'نعال الجيش', price: 300 },
  { id: 'sandal:sadu', cat: 'sandal', key: 'sadu', name: 'نعال السدو', price: 350 },
  { id: 'sandal:kuwait', cat: 'sandal', key: 'kuwait', name: 'نعال خليجي', price: 400 },
  { id: 'sandal:ice', cat: 'sandal', key: 'ice', name: 'نعال مثلّج', price: 450 },
  { id: 'sandal:neon', cat: 'sandal', key: 'neon', name: 'نعال نيون', price: 600 },
  { id: 'sandal:royal', cat: 'sandal', key: 'royal', name: 'نعال الشيوخ', price: 900 },
  // throw trails
  { id: 'trail:none', cat: 'trail', key: 'none', name: 'سادة', price: 0 },
  { id: 'trail:sparkle', cat: 'trail', key: 'sparkle', name: 'شرار ذهب', price: 300 },
  { id: 'trail:mint', cat: 'trail', key: 'mint', name: 'نعناع', price: 300 },
  { id: 'trail:ice', cat: 'trail', key: 'ice', name: 'هوا بارد', price: 400 },
  { id: 'trail:pink', cat: 'trail', key: 'pink', name: 'نجوم', price: 400 },
  { id: 'trail:fire', cat: 'trail', key: 'fire', name: 'جمر', price: 500 },
  { id: 'trail:rainbow', cat: 'trail', key: 'rainbow', name: 'قوس قزح', price: 700 },
  { id: 'trail:royal', cat: 'trail', key: 'royal', name: 'غبار ذهب', price: 850 },
  // dishdasha colours
  { id: 'thobe:white', cat: 'thobe', key: 'white', name: 'دشداشة بيضا', price: 0 },
  { id: 'thobe:beige', cat: 'thobe', key: 'beige', name: 'دشداشة بيج', price: 200 },
  { id: 'thobe:grey', cat: 'thobe', key: 'grey', name: 'دشداشة رصاصي', price: 250 },
  { id: 'thobe:sky', cat: 'thobe', key: 'sky', name: 'دشداشة سماوي', price: 250 },
  { id: 'thobe:brown', cat: 'thobe', key: 'brown', name: 'دشداشة قهوائي', price: 350 },
  { id: 'thobe:mint', cat: 'thobe', key: 'mint', name: 'دشداشة نعناعي', price: 300 },
  { id: 'thobe:navy', cat: 'thobe', key: 'navy', name: 'دشداشة كحلي', price: 400 },
  { id: 'thobe:maroon', cat: 'thobe', key: 'maroon', name: 'دشداشة عنابي', price: 400 },
  { id: 'thobe:purple', cat: 'thobe', key: 'purple', name: 'دشداشة بنفسجي', price: 500 },
  { id: 'thobe:black', cat: 'thobe', key: 'black', name: 'دشداشة أسود', price: 550 },
  { id: 'thobe:gold', cat: 'thobe', key: 'gold', name: 'دشداشة ذهبية', price: 900 },
  // outfits of the other characters (char = whose outfit it is)
  { id: 'thobe:g_base', cat: 'thobe', char: 'grandma', key: 'g_base', name: 'دراعة بنفسجي', price: 0 },
  { id: 'thobe:g_green', cat: 'thobe', char: 'grandma', key: 'g_green', name: 'دراعة خضرا', price: 250 },
  { id: 'thobe:g_teal', cat: 'thobe', char: 'grandma', key: 'g_teal', name: 'دراعة فيروزي', price: 300 },
  { id: 'thobe:g_blue', cat: 'thobe', char: 'grandma', key: 'g_blue', name: 'دراعة زرقا', price: 300 },
  { id: 'thobe:g_red', cat: 'thobe', char: 'grandma', key: 'g_red', name: 'دراعة حمرا', price: 400 },
  { id: 'thobe:g_black', cat: 'thobe', char: 'grandma', key: 'g_black', name: 'دراعة سودا', price: 450 },
  { id: 'thobe:g_gold', cat: 'thobe', char: 'grandma', key: 'g_gold', name: 'دراعة ذهبية', price: 800 },
  { id: 'thobe:u_base', cat: 'thobe', char: 'uncle', key: 'u_base', name: 'وزار أزرق', price: 0 },
  { id: 'thobe:u_red', cat: 'thobe', char: 'uncle', key: 'u_red', name: 'وزار أحمر', price: 250 },
  { id: 'thobe:u_orange', cat: 'thobe', char: 'uncle', key: 'u_orange', name: 'وزار برتقالي', price: 300 },
  { id: 'thobe:u_purple', cat: 'thobe', char: 'uncle', key: 'u_purple', name: 'وزار بنفسجي', price: 350 },
  { id: 'thobe:u_pink', cat: 'thobe', char: 'uncle', key: 'u_pink', name: 'وزار وردي', price: 450 },
  { id: 'thobe:u_black', cat: 'thobe', char: 'uncle', key: 'u_black', name: 'وزار أسود', price: 600 },
  // premium: bought with gems (cur: 'gems'); never in daily offers, chests, random gifts or friend gifts
  { id: 'thobe:u_gold', cat: 'thobe', char: 'uncle', key: 'u_gold', name: 'وزار ذهبي', price: 100, cur: 'gems' },
  { id: 'thobe:k_base', cat: 'thobe', char: 'girl', key: 'k_base', name: 'أفرول أصفر', price: 0 },
  { id: 'thobe:k_blue', cat: 'thobe', char: 'girl', key: 'k_blue', name: 'أفرول أزرق', price: 250 },
  { id: 'thobe:k_pink', cat: 'thobe', char: 'girl', key: 'k_pink', name: 'أفرول وردي', price: 300 },
  { id: 'thobe:k_green', cat: 'thobe', char: 'girl', key: 'k_green', name: 'أفرول أخضر', price: 300 },
  { id: 'thobe:k_purple', cat: 'thobe', char: 'girl', key: 'k_purple', name: 'أفرول بنفسجي', price: 400 },
  { id: 'thobe:k_red', cat: 'thobe', char: 'girl', key: 'k_red', name: 'أفرول أحمر', price: 500 },
  // glasses
  { id: 'acc:none', cat: 'acc', key: 'none', name: 'بدون', price: 0 },
  { id: 'acc:shades', cat: 'acc', key: 'shades', name: 'نظارة شمسية', price: 350 },
  { id: 'acc:cinema', cat: 'acc', key: 'cinema', name: 'نظارة 3D', price: 250 },
  { id: 'acc:heart', cat: 'acc', key: 'heart', name: 'نظارة قلوب', price: 400 },
  { id: 'acc:star', cat: 'acc', key: 'star', name: 'نظارة نجوم', price: 450 },
  { id: 'acc:gold', cat: 'acc', key: 'gold', name: 'نظارة الشايب', price: 550 },
  { id: 'acc:ski', cat: 'acc', key: 'ski', name: 'نظارة تزلج', price: 600 },
  { id: 'acc:pixel', cat: 'acc', key: 'pixel', name: 'نظارة الكشخة', price: 700 },
  // hats
  { id: 'hat:none', cat: 'hat', key: 'none', name: 'بدون', price: 0 },
  { id: 'hat:party', cat: 'hat', key: 'party', name: 'طربوش الحفلة', price: 250 },
  { id: 'hat:cone', cat: 'hat', key: 'cone', name: 'كون الشارع', price: 350 },
  { id: 'hat:sandal', cat: 'hat', key: 'sandal', name: 'نعال على الراس', price: 400 },
  { id: 'hat:propeller', cat: 'hat', key: 'propeller', name: 'كاب بو مروحة', price: 450 },
  { id: 'hat:dallah', cat: 'hat', key: 'dallah', name: 'دلة على الراس', price: 650 },
  { id: 'hat:halo', cat: 'hat', key: 'halo', name: 'الملاك', price: 700 },
  { id: 'hat:crown', cat: 'hat', key: 'crown', name: 'التاج', price: 1200 },
  // victory dances
  { id: 'dance:hip', cat: 'dance', key: 'hip', name: 'هيب هوب', price: 0 },
  { id: 'dance:jump', cat: 'dance', key: 'jump', name: 'طاير من الفرحة', price: 200 },
  { id: 'dance:funny', cat: 'dance', key: 'funny', name: 'خبال', price: 300 },
  { id: 'dance:funny2', cat: 'dance', key: 'funny2', name: 'مصرقع', price: 400 },
  { id: 'dance:gang', cat: 'dance', key: 'gang', name: 'الخيّال', price: 500 },
  { id: 'dance:ymca', cat: 'dance', key: 'ymca', name: 'يدّين فوق', price: 600 },
  { id: 'dance:break', cat: 'dance', key: 'break', name: 'بريك دانس', price: 900 },
  // emotes (taunt button)
  { id: 'emote:wave', cat: 'emote', key: 'wave', name: 'هلا والله', price: 0 },
  { id: 'emote:wag', cat: 'emote', key: 'wag', name: 'لا يبه لا', price: 200 },
  { id: 'emote:rub', cat: 'emote', key: 'rub', name: 'يا ويلك', price: 300 },
  { id: 'emote:chest', cat: 'emote', key: 'chest', name: 'أنا لها', price: 350 },
  { id: 'emote:funny', cat: 'emote', key: 'funny', name: 'قهر', price: 450 },
  { id: 'emote:ymca', cat: 'emote', key: 'ymca', name: 'وينكم؟', price: 500 },
  { id: 'emote:genie', cat: 'emote', key: 'genie', name: 'شبيك لبيك', price: 800 },
  // dodge styles (same speed and same protection, only the look changes)
  { id: 'dodge:duck', cat: 'dodge', key: 'duck', name: 'دنّق', price: 0 },
  { id: 'dodge:side', cat: 'dodge', key: 'side', name: 'ميلة', price: 300 },
  { id: 'dodge:spin', cat: 'dodge', key: 'spin', name: 'فرّة', price: 400 },
  { id: 'dodge:roll', cat: 'dodge', key: 'roll', name: 'شقلبة', price: 600 },
  { id: 'dodge:flip', cat: 'dodge', key: 'flip', name: 'باك فليب', price: 900 }
];
const DAILY_POOL = [
  { id: 'play3', t: 'العب 3 مباريات', goal: 3, coins: 60 },
  { id: 'win2', t: 'اربح مباراتين', goal: 2, coins: 120 },
  { id: 'hits15', t: 'صيب 15 ضربة', goal: 15, coins: 90 },
  { id: 'dodge5', t: 'تفادى 5 نعل وأنت مدنّق', goal: 5, coins: 80 },
  { id: 'hot1', t: 'اربح جولة النعال الحار', goal: 1, coins: 120 },
  { id: 'rain60', t: 'اصمد 60 ثانية في مطر النعال', goal: 60, coins: 100 },
  { id: 'gold12', t: 'لمّ 12 نعال ذهبي', goal: 12, coins: 100 },
  { id: 'modes3', t: 'جرّب 3 أطوار مختلفة', goal: 3, coins: 90 }
];
const ACHIEVEMENTS = [
  { id: 'first_win', t: 'أول فوز', d: 'اربح أول مباراة', coins: 100 },
  { id: 'wins10', t: 'عشرة انتصارات', d: 'اربح 10 مباريات', coins: 300 },
  { id: 'hits100', t: 'يد من ذهب', d: '100 ضربة نعال', coins: 250 },
  { id: 'dodge25', t: 'ملك التفادي', d: 'تفادى 25 نعال', coins: 150 },
  { id: 'flawless', t: 'ولا خدش', d: 'اربح حرب النعال وصحتك كاملة', coins: 200 },
  { id: 'hot_win', t: 'ما يحترق', d: 'اربح النعال الحار', coins: 150 },
  { id: 'rain_win', t: 'سيد المطر', d: 'اربح مطر النعال', coins: 150 },
  { id: 'gold15', t: 'جامع الذهب', d: '15 نقطة في مباراة النعال الذهبي', coins: 200 },
  { id: 'lvl5', t: 'المستوى 5', d: 'اوصل للمستوى 5', coins: 200 },
  { id: 'buy1', t: 'أول شراء', d: 'اشترِ أي غرض من المتجر', coins: 50 }
];
const Profile = {
  d: null,
  defaults() {
    return { name: 'اللاعب', coins: 50, gems: 0, xp: 0, matches: 0, wins: 0, players: 4, mode: 'classic', map: 'random',
      settings: { quality: 'high', lockPref: false, music: 70, sfx: 80, diff: 'normal', vibrate: true, shake: true },
      stats: { throws: 0, hits: 0, dodges: 0, elims: 0, gold: 0, bestGold: 0, bestRain: 0, streak: 0, bestStreak: 0, modes: {} },
      ach: {}, daily: { day: '', list: [] }, owned: Object.assign({}, ...SHOP_ITEMS.filter(x => !x.price).map(x => ({ [x.id]: 1 }))),
      equip: Object.assign({}, BLANK_LOOK), fits: {}, offers: null, seen: {},
      sid: null, friends: [], fout: [], recent: [] };
  },
  load() {
    // moved server address: the old page hands the saved profile over in the link (#mig=...). It is only used when this site
    // has no profile yet, so it can never overwrite progress already here.
    try { const m = /[#&]mig=([^&]+)/.exec(location.hash); if (m) { const o = JSON.parse(decodeURIComponent(escape(atob(decodeURIComponent(m[1])))));
      if (o && !localStorage.getItem('sr_profile')) { if (typeof o.sr_profile === 'string' && JSON.parse(o.sr_profile)) localStorage.setItem('sr_profile', o.sr_profile); if (typeof o.sr_name === 'string') localStorage.setItem('sr_name', o.sr_name.slice(0, 40)); }
      history.replaceState(null, '', location.pathname + location.search); } } catch (e) { }
    const D = this.defaults(); this.d = this.defaults();      // two separate copies: the saved profile is merged over one, the other keeps the free items
    
    try {
      const j = JSON.parse(localStorage.getItem('sr_profile') || 'null');
      if (j) {
        Object.assign(this.d, j);
        ['settings', 'stats', 'owned', 'equip', 'daily', 'ach', 'fits', 'seen'].forEach(k => { this.d[k] = Object.assign({}, D[k], j[k] || {}); });
        this.d.stats.modes = Object.assign({}, (j.stats && j.stats.modes) || {});
        if (!this.d.fits[this.d.equip.char]) this.d.fits[this.d.equip.char] = this.d.equip.thobe;      // older saves: remember the outfit that is being worn
        if (this.d.settings.quality === 'ultra' || this.d.settings.quality === 'high' || this.d.settings.quality === 'medium' || this.d.settings.quality === 'low') { } else this.d.settings.quality = 'high';
      } else { const old = localStorage.getItem('sr_name'); if (old) this.d.name = old; }
    } catch (e) { }
    this.d.players = Math.max(2, Math.min(6, this.d.players | 0 || 4));
    if (!MODE_ORDER.includes(this.d.mode)) this.d.mode = 'classic'; if (!MAP_ORDER.includes(this.d.map)) this.d.map = 'random';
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
  _ach(id, news) { if (this.d.ach[id]) return; const a = ACHIEVEMENTS.find(x => x.id === id); if (!a) return; this.d.ach[id] = Date.now(); this.d.xp += a.coins; news.push('إنجاز: ' + a.t + ' (+' + a.coins + ' XP)'); },
  // r: { mode, won, opponents, stats:{throws,hits,dodges,elims,gold}, score, flawless, survived, rank }
  finishMatch(r) {
    const d = this.d, S = d.stats, st = r.stats || {}, news = [], lv0 = this.level();
    const coins = 0;      // coins come only from the hourly coin, the ad, the vs-computer ladder and tournaments (08_tour.js)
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
      if (x.prog >= P.goal) { x.prog = P.goal; x.done = true; d.xp += P.coins; news.push('تحدي اليوم: ' + P.t + ' (+' + P.coins + ' XP)'); }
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
    const cur = it.cur || 'coins', price = this.priceOf(it); if (this.d[cur] < price) return { ok: false, need: price - this.d[cur], cur };
    this.d[cur] -= price; this.d.owned[id] = 1; const news = []; this._ach('buy1', news); this.equip(it); this.save(); return { ok: true, news };
  },
  // the outfit is remembered per character: switching character brings its own outfit back
  equip(it) {
    if (!this.owns(it.id)) return false; const d = this.d;
    if (it.cat === 'char') { d.equip.char = it.key; d.equip.thobe = d.fits[it.key] || CHARS[it.key].def; }
    else if (it.cat === 'thobe') { const c = it.char || 'boy'; d.fits[c] = it.key; if (d.equip.char === c) d.equip.thobe = it.key; }
    else d.equip[it.cat] = it.key;
    this.save(); return true;
  },
  // what the player would look like wearing `it` (used for trying things on before buying)
  lookWith(it) {
    const L = Object.assign({}, this.d.equip); if (!it) return L;
    if (it.cat === 'char') { L.char = it.key; L.thobe = this.d.fits[it.key] || CHARS[it.key].def; }
    else if (it.cat === 'thobe') { L.char = it.char || 'boy'; L.thobe = it.key; }
    else L[it.cat] = it.key;
    return L;
  },
  // today's shop: one big featured item and six offers (some discounted), the same for the whole day
  shopToday() {
    const day = new Date().toISOString().slice(0, 10);
    let seed = 7; for (const ch of day) seed = (seed * 33 + ch.charCodeAt(0)) >>> 0;
    const rnd = () => (seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296;
    const big = SHOP_ITEMS.filter(x => x.price >= 700 && !x.cur), rest = SHOP_ITEMS.filter(x => x.price > 0 && x.price < 900 && x.cat !== 'char' && !x.cur), pick = a => a.splice((rnd() * a.length) | 0, 1)[0];
    const hero = pick(big), list = [], used = {};
    while (list.length < 6 && rest.length) { const it = pick(rest); if (it.id === hero.id || (used[it.cat] || 0) >= 2) continue; used[it.cat] = (used[it.cat] || 0) + 1; list.push(it); }
    const off = {}; off[hero.id] = 15; off[list[0].id] = 30; off[list[2].id] = 20;
    const end = new Date(day + 'T00:00:00Z').getTime() + 864e5;
    return { day, hero, list, off, left: Math.max(0, end - Date.now()) };
  },
  priceOf(it) { if (it.cur) return it.price; const o =this.shopToday().off[it.id]; return o ? Math.round(it.price * (100 - o) / 1000) * 10 : it.price; },
  QUALITY: { low: 1, medium: 1.5, high: 2, ultra: 3 }       // device-pixel-ratio cap per graphics quality
};
Profile.load();
window.__profile = Profile; window.__items = SHOP_ITEMS;
