/* ===== 08zst coin and gem store (real money)
   The green + next to the coins / gems opens this store on the coins or gems page.
   Five packs each, on the App Store price points $0.99 $1.99 $4.99 $9.99 $19.99, shown in the player's own currency
   (country guessed from the phone's time zone, then its language region; anything else shows US dollars).
   Paying goes through window.SR_PAY when the app provides it: SR_PAY.buy(productId) -> Promise<true when paid>,
   and optionally SR_PAY.price(productId) -> the store's own price text. Until then the price button says buying opens soon,
   and nothing is given for free. ===== */
const STORE_PACKS = {
  coins: [{ n: 500 }, { n: 1100, b: 10 }, { n: 3000, b: 20, tag: 'pop' }, { n: 6500, b: 30 }, { n: 14000, b: 40, tag: 'best' }],
  gems: [{ n: 20 }, { n: 44, b: 10 }, { n: 120, b: 20, tag: 'pop' }, { n: 270, b: 35 }, { n: 600, b: 50, tag: 'best' }]
};
// local price of each price point, per currency: [Arabic sign, decimals, prices]
const STORE_CUR = {
  USD: ['$', 2, [0.99, 1.99, 4.99, 9.99, 19.99]],
  AED: ['درهم', 2, [3.99, 7.99, 19.99, 39.99, 79.99]],
  SAR: ['ريال', 2, [3.99, 7.99, 19.99, 39.99, 79.99]],
  QAR: ['ر.ق', 2, [3.99, 7.99, 19.99, 39.99, 79.99]],
  KWD: ['د.ك', 3, [0.3, 0.6, 1.5, 3, 6]],
  BHD: ['د.ب', 3, [0.4, 0.8, 1.9, 3.9, 7.9]],
  OMR: ['ر.ع', 3, [0.4, 0.8, 1.9, 3.9, 7.9]],
  EGP: ['ج.م', 2, [49.99, 99.99, 249.99, 499.99, 999.99]],
  JOD: ['د.أ', 2, [0.79, 1.49, 3.79, 7.49, 14.99]],
  EUR: ['€', 2, [0.99, 1.99, 4.99, 9.99, 19.99]],
  GBP: ['£', 2, [0.99, 1.99, 4.99, 9.99, 19.99]],
  TRY: ['₺', 2, [49.99, 99.99, 249.99, 499.99, 999.99]],
  INR: ['₹', 0, [99, 199, 499, 999, 1999]],
  PKR: ['Rs', 0, [300, 600, 1500, 3000, 6000]]
};
const STORE_CSS = `
.mmodal .mcard.wide:has(.st2){width:min(97vw,calc(var(--m)*700));padding:calc(var(--m)*8) calc(var(--m)*12) calc(var(--m)*8)}
.st2tabs{display:flex;justify-content:center;gap:calc(var(--m)*10);margin:0 0 calc(var(--m)*14)}
.st2tabs button{display:flex;align-items:center;gap:calc(var(--m)*6);height:calc(var(--m)*38);padding:0 calc(var(--m)*18);border-radius:99px;border:calc(var(--m)*2) solid rgba(255,255,255,.25);background:rgba(0,0,0,.3);color:#fff;font:800 calc(var(--m)*17) 'Baloo Bhaijaan 2','Tajawal',sans-serif;cursor:pointer}
.st2tabs button img{height:calc(var(--m)*24)}
.st2tabs button.on{background:linear-gradient(#ffd84a,#f29a0c);color:#4a1a04;border-color:#fff3b0;box-shadow:0 calc(var(--m)*3) 0 #7a3a04}
.st2row{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:calc(var(--m)*8);padding-top:calc(var(--m)*6)}
.st2c{position:relative;display:flex;flex-direction:column;align-items:center;border-radius:calc(var(--m)*14);padding:calc(var(--m)*14) calc(var(--m)*6) calc(var(--m)*7);
  background:linear-gradient(#5a2a86,#2a0e46);border:calc(var(--m)*2) solid #9a6ad0;box-shadow:0 calc(var(--m)*4) 0 rgba(0,0,0,.4),inset 0 calc(var(--m)*2) 0 rgba(255,255,255,.15)}
.st2.gems .st2c{background:linear-gradient(#1e5ab8,#0c2660);border-color:#6ab0ff}
.st2c.pop{border-color:#ffd84a;box-shadow:0 0 calc(var(--m)*12) rgba(255,216,74,.55),0 calc(var(--m)*4) 0 rgba(0,0,0,.4)}
.st2c.best{border-color:#5cf07a;box-shadow:0 0 calc(var(--m)*12) rgba(92,240,122,.5),0 calc(var(--m)*4) 0 rgba(0,0,0,.4)}
.st2c .rb{position:absolute;top:calc(var(--m)*-11);left:50%;transform:translateX(-50%);white-space:nowrap;padding:calc(var(--m)*3) calc(var(--m)*9);border-radius:99px;font-size:calc(var(--m)*11);font-weight:900;color:#fff;background:linear-gradient(#ff5a5a,#c8102e);box-shadow:0 calc(var(--m)*2) 0 rgba(0,0,0,.35)}
.st2c.best .rb{background:linear-gradient(#4ade6a,#14903a)}
.st2c .bn{position:absolute;top:calc(var(--m)*16);right:calc(var(--m)*5);font:900 calc(var(--m)*12) 'Lilita One',sans-serif;color:#ffe34a;text-shadow:0 calc(var(--m)*2) 0 #5a2604;direction:ltr}
.st2c .pic{position:relative;width:100%;height:calc(var(--m)*70);margin:calc(var(--m)*2) 0}
.st2c .pic img{position:absolute;left:50%;bottom:0;object-fit:contain;filter:drop-shadow(0 calc(var(--m)*3) calc(var(--m)*2) rgba(0,0,0,.45))}
.st2c .am{font:calc(var(--m)*24) 'Lilita One','Baloo Bhaijaan 2',sans-serif;color:#fff;line-height:1.1;text-shadow:0 calc(var(--m)*3) 0 rgba(0,0,0,.45);direction:ltr}
.st2c .nm{font-size:calc(var(--m)*11);font-weight:800;color:rgba(255,255,255,.75);margin-bottom:calc(var(--m)*7)}
.st2c .pr{width:100%;height:calc(var(--m)*36);margin:0;border:0;border-radius:calc(var(--m)*10);cursor:pointer;background:linear-gradient(#8af25a,#3cc423 55%,#24961a);box-shadow:0 calc(var(--m)*4) 0 #0e5a14,inset 0 calc(var(--m)*2) 0 rgba(255,255,255,.45);
  color:#fff;font:900 calc(var(--m)*15) 'Baloo Bhaijaan 2','Tajawal',sans-serif;text-shadow:0 calc(var(--m)*2) 0 #0e5a14;white-space:nowrap;padding:0 calc(var(--m)*3)}
.st2c .pr:active{transform:translateY(calc(var(--m)*3));box-shadow:0 calc(var(--m)*1) 0 #0e5a14}
.st2foot{display:flex;align-items:center;justify-content:center;gap:calc(var(--m)*10);margin-top:calc(var(--m)*12)}
.mmodal .mcard .st2foot .gold{width:auto;height:calc(var(--m)*40);margin:0;padding:0 calc(var(--m)*22);font-size:calc(var(--m)*17);white-space:nowrap}
.st2note{font-size:calc(var(--m)*11);opacity:.7;margin:calc(var(--m)*8) 0 0}
`;
const Store = {
  // the player's currency: time zone first (where the phone is), then the language region, else dollars
  cur() {
    if (this._cur) return this._cur;
    const TZ = { 'Asia/Dubai': 'AED', 'Asia/Riyadh': 'SAR', 'Asia/Kuwait': 'KWD', 'Asia/Qatar': 'QAR', 'Asia/Bahrain': 'BHD', 'Asia/Muscat': 'OMR', 'Africa/Cairo': 'EGP', 'Asia/Amman': 'JOD',
      'Europe/London': 'GBP', 'Europe/Istanbul': 'TRY', 'Asia/Istanbul': 'TRY', 'Asia/Kolkata': 'INR', 'Asia/Calcutta': 'INR', 'Asia/Karachi': 'PKR' };
    const EURO = ['AT', 'BE', 'HR', 'CY', 'EE', 'FI', 'FR', 'DE', 'GR', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PT', 'SK', 'SI', 'ES'];
    const EURO_TZ = /^Europe\/(Vienna|Brussels|Zagreb|Nicosia|Tallinn|Helsinki|Paris|Berlin|Athens|Dublin|Rome|Riga|Vilnius|Luxembourg|Malta|Amsterdam|Lisbon|Bratislava|Ljubljana|Madrid)$/;
    const REG = { AE: 'AED', SA: 'SAR', KW: 'KWD', QA: 'QAR', BH: 'BHD', OM: 'OMR', EG: 'EGP', JO: 'JOD', GB: 'GBP', TR: 'TRY', IN: 'INR', PK: 'PKR', US: 'USD' };
    let c = null;
    try { const z = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; c = TZ[z] || (EURO_TZ.test(z) ? 'EUR' : null); } catch (e) { }
    if (!c) for (const l of (navigator.languages || [navigator.language || ''])) { const r = (String(l).split(/[-_]/)[1] || '').toUpperCase(); if (REG[r]) { c = REG[r]; break; } if (EURO.includes(r)) { c = 'EUR'; break; } }
    return (this._cur = c || 'USD');
  },
  id(kind, i) { return 'sr.' + kind + '.' + STORE_PACKS[kind][i].n; },
  price(kind, i) {
    const pid = this.id(kind, i);
    try { if (window.SR_PAY && SR_PAY.price) { const p = SR_PAY.price(pid); if (p) return String(p); } } catch (e) { }
    const k = this.cur(), [sign, dec, list] = STORE_CUR[k], v = list[i].toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    const en = typeof Lang !== 'undefined' && Lang.cur === 'en', pre = sign.length === 1 || sign === 'Rs';
    return pre ? sign + v : en ? k + ' ' + v : v + ' ' + sign;
  },
  // the pile of coins / gems grows with the pack
  pic(kind, i) {
    const src = kind === 'gems' ? 'ui/gem.png' : 'ui/coin.png', P = [[[0, 0, 1]], [[-14, 0, .85], [14, 0, .85]], [[-20, 0, .8], [20, 0, .8], [0, 10, .95]], [[-26, 0, .75], [26, 0, .75], [-10, 12, .85], [12, 12, .85]], [[-30, 0, .75], [30, 0, .75], [-16, 14, .82], [16, 14, .82], [0, 26, .95]]][i];
    return P.map(([x, y, s]) => '<img alt="" src="' + src + '" style="width:calc(var(--m)*' + Math.round(54 * s) + ');height:calc(var(--m)*' + Math.round(54 * s) + ');transform:translateX(calc(-50% + var(--m)*' + x + '));bottom:calc(var(--m)*' + y + ')">').join('');
  },
  open(menu, kind) {
    const P = STORE_PACKS[kind];
    const word = kind === 'gems' ? 'جوهرة' : 'عملة';
    const cards = P.map((p, i) => '<div class="st2c' + (p.tag ? ' ' + p.tag : '') + '">' + (p.tag ? '<span class="rb">' + (p.tag === 'pop' ? 'الأكثر شعبية' : 'أفضل قيمة') + '</span>' : '') +
      (p.b ? '<span class="bn">+' + p.b + '%</span>' : '') + '<div class="pic">' + this.pic(kind, i) + '</div><div class="am">' + p.n.toLocaleString('en-US') + '</div><div class="nm">' + word + '</div>' +
      '<button class="pr" data-act="stbuy" data-k="' + kind + '" data-i="' + i + '"><bdi>' + this.price(kind, i) + '</bdi></button></div>').join('');
    const tab = (k, ic, t) => '<button data-act="st' + k + '"' + (k === kind ? ' class="on"' : '') + '><img alt="" src="ui/' + ic + '.png">' + t + '</button>';
    menu._modal('<div class="st2 ' + kind + '"><div class="st2tabs">' + tab('coins', 'coin', 'عملات') + tab('gems', 'gem', 'جواهر') + '</div><div class="st2row">' + cards + '</div>' +
      '<div class="st2foot"><button class="gold sm" data-act="close">رجوع</button>' + (kind === 'coins' ? '<button class="gold sm" data-act="earn">🎁 عملات مجانية</button>' : '') + '</div></div>', true);
  },
  buy(menu, kind, i, el) {
    const p = STORE_PACKS[kind][i];
    if (!(window.SR_PAY && SR_PAY.buy)) {
      menu._modal('<h2>قريبًا</h2><p>الشراء بالفلوس بيفتح قريب جدًا.</p><p>لين ذاك الوقت تقدر تجمع ' + (kind === 'gems' ? 'جواهر من هدية اليوم وكل مستوى جديد' : 'عملات مجانية من اللعب والهدايا') + '.</p>' +
        '<div class="mbtns"><button class="gold sm" data-act="st' + kind + '">رجوع للمتجر</button></div>');
      return;
    }
    const r = el.getBoundingClientRect(), from = { x: r.left + r.width / 2, y: r.top };
    el.disabled = true;
    Promise.resolve(SR_PAY.buy(this.id(kind, i))).then(ok => {
      el.disabled = false; if (!ok) return;
      Profile.d[kind] += p.n; Profile.save(); menu.closeModal(); SR_AUDIO.sfx('coin');
      menu.flyTo(kind, p.n, from); menu.toast('شكرًا! وصلتك ' + p.n.toLocaleString('en-US') + ' ' + (kind === 'gems' ? 'جوهرة' : 'عملة'));
    }).catch(() => { el.disabled = false; menu.toast('ما تم الشراء — جرّب مرة ثانية'); });
  },
  act(menu, a, el) {
    if (a === 'stcoins' || a === 'buycoins') this.open(menu, 'coins');
    else if (a === 'stgems' || a === 'buygems' || a === 'soon') this.open(menu, 'gems');
    else if (a === 'stbuy') this.buy(menu, el.dataset.k, +el.dataset.i, el);
    else return false;
    return true;
  }
};
(function () {
  const st = document.createElement('style'); st.textContent = STORE_CSS; document.head.appendChild(st);
  const ta = Tour.act; Tour.act = function (menu, a, el) { return Store.act(menu, a, el) || ta.call(this, menu, a, el); };

  Object.assign(LANG_EN, {
    'الأكثر شعبية': 'Most popular', 'أفضل قيمة': 'Best value', 'شراء عملات': 'Buy coins', 'شراء جواهر': 'Buy gems',
    'رجوع للمتجر': 'Back to store', 'الشراء بالفلوس بيفتح قريب جدًا.': 'Buying with real money opens very soon.',
    'لين ذاك الوقت تقدر تجمع': 'Until then you can collect', 'جواهر من هدية اليوم وكل مستوى جديد': 'gems from the daily gift and every new level',
    'عملات مجانية من اللعب والهدايا': 'free coins from playing and gifts', 'ما تم الشراء — جرّب مرة ثانية': "Purchase didn't go through — try again",
    'شكرًا! وصلتك': 'Thanks! You got'
  });
  if (typeof Lang !== 'undefined') Lang._re = null;
})();
window.Store = Store;
