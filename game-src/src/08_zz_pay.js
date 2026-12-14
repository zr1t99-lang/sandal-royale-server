/* ===== 08zzp real-money purchases (iPhone app only) =====
   Connects the coin / gem store (08_zstore.js) to Apple's StoreKit 2 through @capgo/native-purchases.
   The store calls SR_PAY.buy(productId) -> Promise<true when paid> and SR_PAY.price(productId) -> Apple's own price text.
   Product ids (all CONSUMABLE in App Store Connect): sr.coins.500/1100/3000/6500/14000 and sr.gems.20/44/120/270/600.
   In the browser (no plugin) SR_PAY is not defined, so the store keeps showing "coming soon" and gives nothing.
   Every paid transaction id is remembered (sr_paid), so a purchase that arrives twice is only given once.
   Purchases that finish outside the buy button (Ask to Buy approved later, a purchase interrupted by a crash)
   arrive through the plugin's "transactionUpdated" event and are given from there. ===== */
(function () {
  const C = window.Capacitor, NP = C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.NativePurchases;
  if (!NP) return;
  const IDS = [];
  for (const k of ['coins', 'gems']) STORE_PACKS[k].forEach((p, i) => IDS.push('sr.' + k + '.' + p.n));
  const prices = {};
  const paid = (() => { try { return JSON.parse(localStorage.getItem('sr_paid') || '[]'); } catch (e) { return []; } })();
  const remember = tx => { paid.push(String(tx)); while (paid.length > 300) paid.shift(); try { localStorage.setItem('sr_paid', JSON.stringify(paid)); } catch (e) { } };
  const parse = pid => { const m = /^sr\.(coins|gems)\.(\d+)$/.exec(pid || ''); if (!m) return null; const n = +m[2]; return STORE_PACKS[m[1]].some(p => p.n === n) ? { kind: m[1], n } : null; };

  // Apple's price text for every pack (in the player's own store currency); the store shows it when it is known
  NP.getProducts({ productIdentifiers: IDS, productType: 'inapp' }).then(r => {
    (r.products || []).forEach(p => { if (p && p.identifier && p.priceString) prices[p.identifier] = p.priceString; });
  }).catch(() => { });

  window.SR_PAY = {
    price(pid) { return prices[pid] || null; },
    async buy(pid) {
      const pk = parse(pid); if (!pk) return false;
      let tx;
      try { tx = await NP.purchaseProduct({ productIdentifier: pid, productType: 'inapp', quantity: 1 }); }
      catch (e) {
        const m = String(e && (e.message || e) || '');
        if (/cancel/i.test(m)) return false;            // the player closed Apple's sheet: nothing to say
        throw e;                                          // the store shows "didn't go through"
      }
      const id = String(tx && (tx.transactionId || tx.originalTransactionId) || '');
      if (id) { if (paid.includes(id)) return false; remember(id); }
      return true;
    }
  };

  // purchases that finish later (Ask to Buy approved, interrupted purchase, bought on another device with the same id)
  NP.addListener('transactionUpdated', tx => {
    try {
      const pk = parse(tx && tx.productIdentifier), id = String(tx && tx.transactionId || '');
      if (!pk || !id || paid.includes(id)) return;
      if (tx.isRevoked || tx.revocationDate) return;
      remember(id);
      Profile.d[pk.kind] += pk.n; Profile.save();
      const menu = window.combat && combat.menu;
      if (menu) { try { menu._sync && menu._sync(); } catch (e) { } menu.toast('شكرًا! وصلتك ' + pk.n.toLocaleString('en-US') + ' ' + (pk.kind === 'gems' ? 'جوهرة' : 'عملة')); }
    } catch (e) { }
  }).catch(() => { });
})();
