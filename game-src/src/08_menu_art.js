/* ===== 08d menu art: SANDAL ROYALE logo + button icons, drawn as SVG (no raster assets) =====
   Every graphic goes through MArt.get(name). To swap in real artwork later, set before the game starts:
     window.SR_ART_PNG = { logo: 'data:image/png;base64,…', play: '…', gear: '…' }   (any key below)
   and that image replaces the SVG everywhere, nothing else changes. */
const MArt = {
  P: {
    gear: '<path d="M12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8zm8.2 4.4v-2l-2.1-.7a6.6 6.6 0 0 0-.7-1.7l1-2-1.4-1.4-2 1a6.6 6.6 0 0 0-1.7-.7L12.6 3.4h-2l-.7 2.1a6.6 6.6 0 0 0-1.7.7l-2-1-1.4 1.4 1 2a6.6 6.6 0 0 0-.7 1.7l-2.1.7v2l2.1.7c.2.6.4 1.2.7 1.7l-1 2 1.4 1.4 2-1c.5.3 1.1.5 1.7.7l.7 2.1h2l.7-2.1c.6-.2 1.2-.4 1.7-.7l2 1 1.4-1.4-1-2c.3-.5.5-1.1.7-1.7z" fill="currentColor"/>',
    person: '<circle cx="12" cy="7.6" r="4" fill="currentColor"/><path d="M4 21c0-4.6 3.6-7.4 8-7.4s8 2.8 8 7.4z" fill="currentColor"/>',
    trophy: '<path d="M7 3h10v5a5 5 0 0 1-10 0zM7 4.6H3.6c0 3.2 1.2 5 3.6 5.4M17 4.6h3.4c0 3.2-1.2 5-3.6 5.4" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M10.4 13h3.2l.5 4h-4.2z M7.5 21h9l-.8-3.4H8.3z" fill="currentColor"/>',
    bag: '<path d="M5 8h14l-1 12.2a1.6 1.6 0 0 1-1.6 1.4H7.6A1.6 1.6 0 0 1 6 20.2z" fill="currentColor"/><path d="M8.6 10V7.4a3.4 3.4 0 0 1 6.8 0V10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    coin: '<circle cx="12" cy="12" r="10" fill="#c97d12"/><circle cx="12" cy="11.4" r="9.4" fill="url(#mg-coin)"/><circle cx="12" cy="11.4" r="6.4" fill="none" stroke="#b86e0a" stroke-width="1.5"/><path d="M12 7.6v7.6M9.8 9.6c.4-.8 1.2-1.1 2.2-1.1 1.3 0 2.2.5 2.2 1.4 0 2-4.4.9-4.4 3 0 1 1 1.5 2.3 1.5 1 0 1.8-.3 2.2-1.1" fill="none" stroke="#a85f06" stroke-width="1.5" stroke-linecap="round"/>',
    gem: '<path d="M6.2 3.6h11.6l4 5.4L12 21.4 2.2 9z" fill="url(#mg-gem)" stroke="#2b7fd0" stroke-width="1"/><path d="M2.2 9h19.6M9 3.6 7.4 9 12 21.4M15 3.6 16.6 9 12 21.4" fill="none" stroke="#e8f6ff" stroke-width=".9" opacity=".75"/>',
    plus: '<path d="M12 6v12M6 12h12" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/>',
    back: '<path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>',
    chev: '<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>',
    people: '<circle cx="8.2" cy="8" r="3.2" fill="currentColor"/><circle cx="16.4" cy="8.8" r="2.7" fill="currentColor" opacity=".8"/><path d="M2 19.4c0-3.8 2.8-6 6.2-6s6.2 2.2 6.2 6zM14.6 14c3.3-.4 7.4.9 7.4 5.4h-6.2c0-2-.5-3.6-1.2-5.4z" fill="currentColor"/>',
    target: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="12" r="4.6" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/>',
    heart: '<path d="M12 21C5 15.6 2.4 12.2 2.4 8.6a4.9 4.9 0 0 1 9.6-1.4 4.9 4.9 0 0 1 9.6 1.4c0 3.6-2.6 7-9.6 12.4z" fill="currentColor"/>',
    pencil: '<path d="M4 20l1-4.6L16.6 3.8a1.8 1.8 0 0 1 2.6 0l1 1a1.8 1.8 0 0 1 0 2.6L8.6 19z" fill="currentColor"/><path d="M14.8 5.6l3.6 3.6" stroke="#0006" stroke-width="1.4"/>',
    bulb: '<path d="M12 2.6a6.6 6.6 0 0 0-3.8 12c.8.6 1.2 1.4 1.2 2.4h5.2c0-1 .4-1.8 1.2-2.4A6.6 6.6 0 0 0 12 2.6z" fill="currentColor"/><path d="M9.6 19h4.8M10.4 21.2h3.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    play: '<path d="M7 4.4v15.2a1 1 0 0 0 1.5.9l12-7.6a1 1 0 0 0 0-1.7L8.5 3.5A1 1 0 0 0 7 4.4z" fill="currentColor"/>',
    crown: '<path d="M3 19.6 4.6 7l5 5 2.4-7.6L14.4 12l5-5L21 19.6z" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>',
    lock: '<rect x="5" y="10.6" width="14" height="10" rx="2.4" fill="currentColor"/><path d="M8 10.6V8a4 4 0 0 1 8 0v2.6" fill="none" stroke="currentColor" stroke-width="2.4"/>',
    check: '<path d="M5 12.6l4.4 4.4L19 7.4" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>',
    close: '<path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>',
    sandal: '<path d="M7.6 2.4c2.8-.6 5.4.2 6.6 3 1 2.4.6 4.6.2 7.2-.4 2.8.2 5.4-.6 7.2-.8 1.8-2.6 2.4-4.4 2.2-2.4-.2-3.4-2-3.6-4.2-.4-4.2-1.6-6.2-1.6-9 0-2.8 1.4-5.8 3.4-6.4z" fill="#d9a25a" stroke="#7a4216" stroke-width="1.5"/><path d="M8.4 10.6c1.6-1.2 3.8-1.2 5.4 0" fill="none" stroke="#4a2810" stroke-width="2.2" stroke-linecap="round"/><circle cx="11" cy="7.4" r="1.2" fill="#4a2810"/>'
  },
  svg(name, cls) { return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (this.P[name] || '') + '</svg>'; },
  // shared gradients (coin / gem fills) – injected once into the document
  defs() {
    return '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
      '<linearGradient id="mg-coin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe88a"/><stop offset=".55" stop-color="#ffc233"/><stop offset="1" stop-color="#f0951a"/></linearGradient>' +
      '<linearGradient id="mg-gem" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9be7ff"/><stop offset=".5" stop-color="#3da8f0"/><stop offset="1" stop-color="#1f66d6"/></linearGradient>' +
      '<linearGradient id="mg-lw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#fff3d2"/><stop offset="1" stop-color="#f3d79a"/></linearGradient>' +
      '<linearGradient id="mg-lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0a0"/><stop offset=".5" stop-color="#ffc83a"/><stop offset="1" stop-color="#e58a10"/></linearGradient>' +
      '</defs></svg>';
  },
  // 3D-look wordmark: dark extrusion layers, gold outline, white / gold face. Crown above, sandal below.
  logo(small) {
    const F = "font-family:'Lilita One','Lalezar',Impact,sans-serif;font-weight:900;text-anchor:middle;letter-spacing:2px";
    const layer = (txt, y, size, dx, dy, fill, stroke, sw) => '<text x="' + (230 + dx) + '" y="' + (y + dy) + '" font-size="' + size + '" style="' + F + '" fill="' + fill + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="' + sw + '" stroke-linejoin="round"' : '') + '>' + txt + '</text>';
    const word = (txt, y, size, face, edge) => {
      let s = ''; for (let i = 9; i >= 1; i--) s += layer(txt, y, size, 0, i * 1.1, i > 4 ? '#3a1606' : '#6b2a0c', '#3a1606', 11);   // extrusion
      s += layer(txt, y, size, 0, 0, face, edge, 7);
      s += layer(txt, y, size, 0, 0, face, null);
      return s;
    };
    return '<svg class="logo' + (small ? ' sm' : '') + '" viewBox="0 0 460 250" aria-label="SANDAL ROYALE">' +
      '<g transform="translate(160 0)"><path d="M10 52 18 14 38 32 70 4 102 32 122 14 130 52z" fill="url(#mg-lg)" stroke="#8a4a08" stroke-width="5" stroke-linejoin="round"/><rect x="10" y="48" width="120" height="12" rx="5" fill="#e58a10" stroke="#8a4a08" stroke-width="4"/><circle cx="18" cy="12" r="6" fill="#fff3b8" stroke="#8a4a08" stroke-width="3"/><circle cx="70" cy="3" r="7" fill="#fff3b8" stroke="#8a4a08" stroke-width="3"/><circle cx="122" cy="12" r="6" fill="#fff3b8" stroke="#8a4a08" stroke-width="3"/><circle cx="70" cy="46" r="5" fill="#d92b3a"/><circle cx="40" cy="46" r="3.6" fill="#3da8f0"/><circle cx="100" cy="46" r="3.6" fill="#3da8f0"/></g>' +
      word('SANDAL', 130, 84, 'url(#mg-lw)', '#e89a1e') +
      word('ROYALE', 206, 74, 'url(#mg-lg)', '#fff3c4') +
      '<g transform="translate(404 128) rotate(24) scale(2.6)"><path d="M7.6 2.4c2.8-.6 5.4.2 6.6 3 1 2.4.6 4.6.2 7.2-.4 2.8.2 5.4-.6 7.2-.8 1.8-2.6 2.4-4.4 2.2-2.4-.2-3.4-2-3.6-4.2-.4-4.2-1.6-6.2-1.6-9 0-2.8 1.4-5.8 3.4-6.4z" fill="#e3a65a" stroke="#4a2008" stroke-width="1.4"/><path d="M8.4 10.6c1.6-1.2 3.8-1.2 5.4 0" fill="none" stroke="#3a1606" stroke-width="2.4" stroke-linecap="round"/><circle cx="11" cy="7.4" r="1.2" fill="#3a1606"/></g>' +
      '</svg>';
  },
  // image for a key: PNG override if provided, else the SVG
  get(name, cls) {
    const o = (typeof window !== 'undefined' && window.SR_ART_PNG) || {};
    if (o[name]) return '<img class="ic ' + (cls || '') + '" src="' + o[name] + '" alt="">';
    if (name === 'logo') return this.logo(false);
    if (name === 'logo-sm') return this.logo(true);
    return this.svg(name, cls);
  },
  // Kuwait flag (green / white / red bands, black trapezoid on the hoist)
  flag() {
    return '<svg class="flag" viewBox="0 0 36 24"><rect width="36" height="8" fill="#0a8a3c"/><rect y="8" width="36" height="8" fill="#fff"/><rect y="16" width="36" height="8" fill="#d62a2a"/><path d="M0 0 11 8v8L0 24z" fill="#111"/><rect x=".5" y=".5" width="35" height="23" fill="none" stroke="#0004"/></svg>';
  }
};

/* ---- v2 art for screens 1 and 3 (closer to the reference renders): big 3D wordmark with laurels, glossy 3D tile icons, wooden banner pieces ---- */
MArt.defs2 = function () {
  const g = (id, a, b, c) => '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a + '"/>' + (c ? '<stop offset=".55" stop-color="' + b + '"/><stop offset="1" stop-color="' + c + '"/>' : '<stop offset="1" stop-color="' + b + '"/>') + '</linearGradient>';
  return '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
    g('v-cream', '#ffffff', '#efe3cf', '#c9b79c') + g('v-gold', '#fff08a', '#ffc12e', '#e07f0a') + g('v-crown', '#ffe98a', '#ffc12e', '#d97a08') +
    g('v-leaf', '#ffe27a', '#f0a81c', '#c2740a') + g('v-sand', '#e9b676', '#c98a48', '#8f5a26') + g('v-sandt', '#f4cf98', '#dca566') +
    g('v-gearb', '#bfe6ff', '#58aef0', '#2a6fd0') + g('v-shirt', '#ffffff', '#ece4f8', '#b9a8dc') + g('v-cup', '#fff08a', '#ffc12e', '#d97a08') +
    g('v-roof', '#ffffff', '#f4eaea', '#d8c8c8') + g('v-wood', '#e9b676', '#b97a3a', '#7a4620') + g('v-gem', '#ff9bff', '#c43cf0', '#7a1fc0') +
    '</defs></svg>';
};
MArt.logo2 = function (sm) {
  const F = "font-family:'Lilita One','Lalezar',Impact,sans-serif;text-anchor:middle;letter-spacing:3px";
  const T = (txt, x, y, size, extra) => '<text x="' + x + '" y="' + y + '" font-size="' + size + '" textLength="' + (txt === 'SANDAL' ? 400 : 390) + '" lengthAdjust="spacingAndGlyphs" style="' + F + '" ' + (extra || '') + '>' + txt + '</text>';
  const word = (txt, y, size, face, skew) => {
    const tr = skew ? ' transform="translate(300 0) skewX(' + skew + ') translate(-300 0)"' : '';
    let s = '<g' + tr + '>' + T(txt, 300, y + 14, size, 'fill="#1d0f33" stroke="#1d0f33" stroke-width="30" stroke-linejoin="round"');   // dark purple outline slab
    s += T(txt, 300, y + 9, size, 'fill="#3a2260" stroke="#3a2260" stroke-width="22" stroke-linejoin="round"');                         // lighter rim
    for (let i = 7; i >= 1; i--) s += T(txt, 300, y + i, size, 'fill="' + (face === 'c' ? '#8a7a64' : '#b96a08') + '"');                  // extrusion
    s += T(txt, 300, y, size, 'fill="url(#' + (face === 'c' ? 'v-cream' : 'v-gold') + ')" stroke="' + (face === 'c' ? '#fffaf0' : '#fff2a8') + '" stroke-width="2.5" stroke-linejoin="round"');
    return s + '</g>';
  };
  // laurel branches
  const branch = (flip) => {
    let s = '<g' + (flip ? ' transform="translate(600 0) scale(-1 1)"' : '') + '>';
    for (let i = 0; i < 7; i++) {
      const t = i / 6, ang = 168 - t * 118, cx = 62 + Math.sin(t * 1.7) * 22 + t * 6, cy = 292 - t * 188;
      s += '<g transform="translate(' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ') rotate(' + (ang - 90).toFixed(0) + ')"><path d="M0 0C22-10 34-34 20-56 4-44-10-22 0 0Z" fill="url(#v-leaf)" stroke="#2a1646" stroke-width="6" stroke-linejoin="round"/><path d="M2-6C10-18 14-30 16-44" fill="none" stroke="#a45f06" stroke-width="2.5"/></g>';
      s += '<g transform="translate(' + (cx + 10).toFixed(1) + ' ' + (cy + 8).toFixed(1) + ') rotate(' + (ang + 40).toFixed(0) + ') scale(.78)"><path d="M0 0C22-10 34-34 20-56 4-44-10-22 0 0Z" fill="url(#v-leaf)" stroke="#2a1646" stroke-width="6" stroke-linejoin="round"/></g>';
    }
    return s + '</g>';
  };
  const crown = '<g transform="translate(206 0)"><path d="M12 110 4 30 62 66 94 4 126 66 184 30 176 110Z" fill="#3a2008" stroke="#3a2008" stroke-width="16" stroke-linejoin="round"/><path d="M12 110 4 30 62 66 94 4 126 66 184 30 176 110Z" fill="url(#v-crown)" stroke="#fff0a0" stroke-width="3" stroke-linejoin="round"/><path d="M62 66 94 4 126 66 94 100Z" fill="#fff2a0" opacity=".35"/><rect x="12" y="92" width="164" height="22" rx="8" fill="url(#v-gold)" stroke="#7a4208" stroke-width="5"/><circle cx="94" cy="62" r="9" fill="#e5283a" stroke="#7a1010" stroke-width="3"/><circle cx="56" cy="104" r="6" fill="#3da8f0"/><circle cx="132" cy="104" r="6" fill="#3da8f0"/><circle cx="94" cy="104" r="6" fill="#e5283a"/></g>';
  const sandal = '<g transform="translate(300 388) rotate(-4)"><ellipse cx="0" cy="26" rx="112" ry="14" fill="rgba(0,0,0,.35)"/><path d="M-118 10C-122-18-70-30 0-30S118-18 114 10C112 30 70 40 0 40S-114 32-118 10Z" fill="#3a2008" stroke="#3a2008" stroke-width="14" stroke-linejoin="round"/><path d="M-118 10C-122-18-70-30 0-30S118-18 114 10C112 30 70 40 0 40S-114 32-118 10Z" fill="url(#v-sand)"/><path d="M-104 4C-100-16-60-24 0-24S100-16 104 4C100 18 60 26 0 26S-100 18-104 4Z" fill="url(#v-sandt)"/><path d="M-70-8C-40-34 40-34 70-8L58 8C34-12-34-12-58 8Z" fill="url(#v-sand)" stroke="#5a3210" stroke-width="5" stroke-linejoin="round"/><path d="M-58-4C-30-22 30-22 58-4" fill="none" stroke="#fff0c8" stroke-width="2" stroke-dasharray="6 5" opacity=".7"/></g>';
  return '<svg class="logo2' + (sm ? ' sm' : '') + '" viewBox="0 0 600 430" aria-label="SANDAL ROYALE">' + branch(false) + branch(true) + word('SANDAL', 218, 150, 'c', 0) + word('ROYALE', 330, 138, 'g', -9) + crown + sandal + '</svg>';
};
MArt.P2 = {
  gear: '<g stroke="#1b3c8a" stroke-width="3.5" stroke-linejoin="round"><path d="M12 1.6l1.9 2.6 3.1-.9.9 3.1 3.1.9-.9 3.1 2.6 1.9-2.6 1.9.9 3.1-3.1.9-.9 3.1-3.1-.9L12 22.4l-1.9-2.6-3.1.9-.9-3.1-3.1-.9.9-3.1L1.4 11.8l2.6-1.9-.9-3.1 3.1-.9.9-3.1 3.1.9z" fill="url(#v-gearb)"/><circle cx="12" cy="12" r="4.4" fill="#2a58b0"/></g>',
  shirt: '<path d="M8.4 2.4 2 5.6l2.4 4.4 2.4-1.2V21h10.4V8.8l2.4 1.2L22 5.6l-6.4-3.2C15 4 13.6 4.8 12 4.8S9 4 8.4 2.4Z" fill="url(#v-shirt)" stroke="#5a4a8a" stroke-width="1.6" stroke-linejoin="round"/>',
  cup: '<path d="M6 2.4h12v6.4a6 6 0 0 1-12 0Z" fill="url(#v-cup)" stroke="#7a4208" stroke-width="1.6" stroke-linejoin="round"/><path d="M6 4H2.4c0 3.6 1.4 5.6 4 6M18 4h3.6c0 3.6-1.4 5.6-4 6" fill="none" stroke="#d97a08" stroke-width="2"/><path d="M10.6 14.4h2.8l.6 3.4h-4Z" fill="#e0900c" stroke="#7a4208" stroke-width="1.2"/><rect x="6.4" y="18.2" width="11.2" height="3.6" rx="1" fill="url(#v-cup)" stroke="#7a4208" stroke-width="1.6"/>',
  shop: '<path d="M2.4 8.2 4.4 2.8h15.2l2 5.4Z" fill="#fff" stroke="#7a2a2a" stroke-width="1.4" stroke-linejoin="round"/><path d="M2.4 8.2h4v-5.4M10.4 8.2V2.8M14.4 8.2l.0-5.4M18.4 8.2h3.2L19.6 2.8" fill="none"/><path d="M4.4 2.8h3.3l-.6 5.4h-4.7ZM11 2.8h3l.3 5.4H10.7ZM16.3 2.8h3.3l2 5.4h-4.7Z" fill="#e5283a"/><rect x="3.6" y="8.6" width="16.8" height="12.6" fill="url(#v-wood)" stroke="#4a2a10" stroke-width="1.4"/><rect x="8.6" y="12.6" width="6.8" height="8.6" rx="1" fill="#3a2008"/><rect x="5" y="10" width="3" height="3" fill="#f6dca0"/><rect x="16" y="10" width="3" height="3" fill="#f6dca0"/>',
  clock: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M12 6.6V12l3.6 2.2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  arrowL: '<path d="M20 12H5M11.5 5.5 5 12l6.5 6.5" fill="none" stroke="#3a2a4a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 12H5M11.5 5.5 5 12l6.5 6.5" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>',
  chevG: '<path d="M15 4.5 7.5 12l7.5 7.5" fill="none" stroke="#7a4208" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 4.5 7.5 12l7.5 7.5" fill="none" stroke="#ffc83a" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>',
  star: '<circle cx="12" cy="12" r="9.6" fill="#f0a010" stroke="#fff3b0" stroke-width="1.6"/><path d="M12 5.6l1.8 4 4.4.4-3.3 3 1 4.3-3.9-2.3-3.9 2.3 1-4.3-3.3-3 4.4-.4Z" fill="#ffe27a" stroke="#b86a06" stroke-width="1"/>',
  gem2: '<path d="M6.2 3.6h11.6l4 5.4L12 21.4 2.2 9z" fill="url(#v-gem)" stroke="#5a1596" stroke-width="1.2" stroke-linejoin="round"/><path d="M2.2 9h19.6M9 3.6 7.4 9 12 21.4M15 3.6 16.6 9 12 21.4" fill="none" stroke="#ffd8ff" stroke-width=".9" opacity=".7"/>',
  playW: '<path d="M7 3.6v16.8l14-8.4Z" fill="#fff" stroke="#4a2808" stroke-width="2.6" stroke-linejoin="round"/>'
};
MArt.v = function (k, cls) { return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + this.P2[k] + '</svg>'; };
MArt.leaves = function () {   // blurred foreground plant in a bottom corner (decor)
  let s = '<svg class="plant" viewBox="0 0 120 140"><defs><linearGradient id="v-lf" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#1c5a22"/><stop offset="1" stop-color="#6cc040"/></linearGradient></defs>';
  [[-50, 1], [-25, 1.15], [0, 1.2], [25, 1.1], [50, .95]].forEach(([a, k]) => { s += '<g transform="translate(60 140) rotate(' + a + ') scale(' + k + ')"><path d="M0 0C-22-34-18-80 0-118 18-80 22-34 0 0Z" fill="url(#v-lf)"/></g>'; });
  return s + '</svg>';
};
