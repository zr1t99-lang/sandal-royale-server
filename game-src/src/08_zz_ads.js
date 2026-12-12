/* ===== 08zza real rewarded ads (Google AdMob) inside the iPhone app
   «شاهد إعلان» plays a real AdMob rewarded video when the game runs inside the iPhone app (Capacitor plugin
   @capacitor-community/admob). The coins are given only when the player watched to the end.
   In the browser there is no AdMob, so the game keeps its own 15-second ad.
   ADS_CFG.rewarded is the real "watch_ad" rewarded unit of the Sandal Royal iOS app in AdMob.
   Set test: true (Google's test ads) while developing on your own phone, so your own views don't count as invalid traffic. ===== */
const ADS_CFG = {
  rewarded: 'ca-app-pub-8670845591744242/2192598114',   // AdMob: Sandal Royal (iOS) → watch_ad (Rewarded, 30 coins)
  test: false
};
const Ads = {
  // owner's phone: Google's test ads only (so the owner's own views never count as invalid traffic).
  // Switched on/off by tapping the «الإعدادات» title 7 times; remembered on this device.
  devTest() { try { return localStorage.getItem('sr_testads') === '1'; } catch (e) { return false; } },
  setDevTest(on) { try { on ? localStorage.setItem('sr_testads', '1') : localStorage.removeItem('sr_testads'); } catch (e) { } },
  test() { return ADS_CFG.test || this.devTest(); },
  plugin() { const C = window.Capacitor; return C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.AdMob || null; },
  // ask once: Apple's tracking question, Google's consent form where the law needs one, then start the SDK
  init() {
    if (this._init) return this._init; const A = this.plugin(); if (!A) return Promise.resolve(false);
    return (this._init = (async () => {
      try { await A.requestTrackingAuthorization(); } catch (e) { }
      await A.initialize({ initializeForTesting: this.test() });
      try { const c = await A.requestConsentInfo(); if (c.isConsentFormAvailable && c.status === 'REQUIRED') await A.showConsentForm(); } catch (e) { }
      return true;
    })().catch(() => { this._init = null; return false; }));
  },
  // -> 'reward' (watched to the end), 'none' (closed early) or 'fail' (no ad to show)
  async rewarded() {
    const A = this.plugin(); if (!A || !(await this.init())) return 'fail';
    return new Promise(async res => {
      let got = false, over = false; const hs = [];
      const done = v => { if (over) return; over = true; hs.forEach(h => { try { h.remove(); } catch (e) { } }); try { if (SR_AUDIO.ctx) SR_AUDIO.ctx.resume(); } catch (e) { } res(v); };
      try {
        hs.push(await A.addListener('onRewardedVideoAdReward', () => { got = true; }));
        hs.push(await A.addListener('onRewardedVideoAdDismissed', () => done(got ? 'reward' : 'none')));
        hs.push(await A.addListener('onRewardedVideoAdFailedToShow', () => done('fail')));
        await A.prepareRewardVideoAd({ adId: ADS_CFG.rewarded, isTesting: this.test() });
        try { if (SR_AUDIO.ctx) SR_AUDIO.ctx.suspend(); } catch (e) { }       // the game goes quiet while the ad plays
        await A.showRewardVideoAd();
      } catch (e) { done(got ? 'reward' : 'fail'); }
    });
  }
};
(function () {
  const ta = Tour.act;
  Tour.act = function (menu, a, el) {
    if (a !== 'ad' || !Ads.plugin()) return ta.call(this, menu, a, el);
    if (Ads._busy) return true; Ads._busy = true;
    menu._modal('<h2>إعلان</h2><p>جاري تحميل الإعلان…</p>');
    Ads.rewarded().then(r => {
      Ads._busy = false; menu.closeModal();
      if (r === 'reward') menu._act('adok');
      else menu.toast(r === 'none' ? 'لازم تكمل الإعلان لين آخره عشان تاخذ العملات' : 'ما في إعلان الحين — جرّب بعد شوي');
    });
    return true;
  };
  // settings: 7 taps on the title switch test ads for this phone; while on, a row shows it (and can switch it off)
  const os = MenuController.prototype.openSettings;
  MenuController.prototype.openSettings = function () {
    os.apply(this, arguments);
    try {
      const menu = this, c = this.mcard, h = c.querySelector('h2'); if (!h) return;
      const row = () => {
        let r = c.querySelector('#st-tads-row');
        if (!Ads.devTest()) { if (r) r.remove(); return; }
        if (!r) { r = document.createElement('div'); r.className = 'mrow'; r.id = 'st-tads-row';
          r.innerHTML = '<label>إعلانات تجريبية<small>هذا الجهاز يشوف إعلانات جوجل التجريبية بس</small></label><button class="tg on" id="st-tads" aria-label="إعلانات تجريبية"></button>';
          h.after(r); r.querySelector('#st-tads').addEventListener('click', () => { Ads.setDevTest(false); row(); menu.toast('رجعت الإعلانات الحقيقية لهذا الجهاز'); }); }
      };
      let n = 0, t0 = 0;
      h.addEventListener('click', () => {
        const now = Date.now(); n = now - t0 < 800 ? n + 1 : 1; t0 = now;
        if (n >= 7) { n = 0; Ads.setDevTest(!Ads.devTest()); row(); menu.toast(Ads.devTest() ? 'وضع المطوّر: إعلانات تجريبية على هذا الجهاز' : 'رجعت الإعلانات الحقيقية لهذا الجهاز'); }
      });
      row();
    } catch (e) { }
  };
  Object.assign(LANG_EN, {
    'إعلانات تجريبية': 'Test ads',
    'هذا الجهاز يشوف إعلانات جوجل التجريبية بس': "This device only gets Google's test ads",
    'وضع المطوّر: إعلانات تجريبية على هذا الجهاز': 'Developer mode: test ads on this device',
    'رجعت الإعلانات الحقيقية لهذا الجهاز': 'Real ads are back on this device',
    'جاري تحميل الإعلان…': 'Loading the ad…',
    'لازم تكمل الإعلان لين آخره عشان تاخذ العملات': 'Watch the ad to the end to get the coins',
    'ما في إعلان الحين — جرّب بعد شوي': 'No ad right now — try again soon'
  });
  if (typeof Lang !== 'undefined') Lang._re = null;
  // start the SDK (and ask the tracking question) shortly after the app opens, not in the middle of a tap
  if (Ads.plugin()) setTimeout(() => Ads.init(), 4000);
})();
window.Ads = Ads;
