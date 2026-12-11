# Sandal Royale server

One Render web service: serves the game (`game.zip`, unpacked at boot) and runs the online lobby on the same port (WebSocket).

- Quick match: per-mode queue, rooms auto-start with 2-6 real players.
- Private rooms: 4-letter code; the host picks the mode and starts.
- Resume: a dropped connection can re-attach to its seat for 20 s.
- `/health` and `/stats` show rooms and players online.
- Friends: 6-letter friend codes, requests/accepts routed by the server (friend lists are saved on each phone), presence.
- Party lobby: invite friends with +, everyone stands in the lobby until the leader starts (members mark ready).
- Region: the main address is https://sandal-royale-eu.onrender.com (Frankfurt, closest Render region to the Gulf). An older address can set `MOVED_TO` so its home page forwards players there and carries their saved profile over.

## Game source (`game-src/`)
The full source of the game that ships inside `game.zip`:
- `src/` — the game, split into parts (Three.js + React, joined in file-name order into one page).
- `build.sh` — joins the parts into `dist/index.html` and checks the JavaScript.
- `make_zip.py` / `make_zip.ps1` — put `index.html`, `vendor/`, `pages/`, `ui/`, `assets/` and `art/L/` into `game.zip`.
- `art/` — the approved menu screens (`art/src`) and the scripts that prepared the menu images.

To ship a change: `cd game-src && ./build.sh && python3 make_zip.py`, then commit `game.zip` to `main` (Render deploys it).

## Game source and build
- Source: `game-src/src/*` (joined in order by `game-src/build.sh`), then `python3 game-src/make_zip.py` puts it into `game.zip` together with `game-src/vendor/` (Three.js r128, React 18.3.1, the Arabic/Latin fonts — the game loads nothing from the internet) and `game-src/pages/` (`privacy.html`, `support.html`).
- Privacy policy: `/privacy.html` · Support: `/support.html` (needed for the App Store page).

## iPhone app («حرب النعال» / Sandal Royale)
- `mobile/` = Capacitor 7 shell. The game is copied INTO the app (`node mobile/build-www.mjs` → `mobile/www` from `game.zip`), so it opens instantly and plays vs computer offline; online play connects to `wss://sandal-royale-eu.onrender.com`.
- Landscape only, iPhone only, status bar hidden (`mobile/ios-customize.mjs`). Checks: `node mobile/test-mobile.mjs`.
- Built by `.github/workflows/ios-build.yml` (manual; modes unsigned / signed / testflight), the same route that works for «منو تقصد؟». Needs repository variables `BUNDLE_ID`, `APPLE_TEAM_ID` and secrets `ASC_KEY_P8`, `ASC_KEY_ID`, `ASC_ISSUER_ID`.
- `mobile/resources/icon-only.png` is a TEMPORARY icon cropped from the menu art.

## Rewards (game-src/src/08_rewards.js)
- Daily gift chest on the main menu (7-day streak; day 3/5/7 give gems, day 7 a guaranteed rare-or-better item), chests in the shop: «صندوق النعال» 300 coins, «الصندوق الملكي» 20 gems. Odds are shown in the shop. Items never repeat; a level-up gives +5 gems.
- Tap-to-crack chest show (3 taps, rising shakes, flash, confetti, rarity stamp), flying coins/gems into the counters, painted menu buttons lift and bounce on press, haptics in the iPhone app (`@capacitor/haptics`).
- Chest art: painted PNGs in `game-src/ui/` (`chest_daily.png`, `chest_wood.png`, `chest_royal.png`, 512 px, transparent), made with ChatGPT image generation. Each picture is shown twice and cut at the lid seam with `clip-path` (`CHEST_ART[kind].lid` = seam height in %), so the lid still flies off when the chest opens. To swap a chest, keep the same front view and size and adjust `lid` if the seam moves.

## Look and full-screen (December 2026)
- **3D room theme** matches the painted menu art: plum walls, dark slatted ceiling with warm LED lines, glossy purple floor, red/purple/gold majlis rug, purple ping-pong table, pink and violet light. Palette lives in `04_room.js` (`MAT`, walls), `03_tex_modern.js` (floor, rug), `06_props.js` (`setupLights`). `06_lounge.js` adds the wood-slat wall panels with neon signs (crown, stars, dallah) and the LED cove lines.
- **Full-screen menus**: `game-src/ui/wide/*_wide.jpg` (2196x941) are the four menu pictures extended sideways with ChatGPT image generation (the original 1672 px is the exact middle). `08_menu_ui.js` shows them behind the 16:9 art box on screens wider than 16:9, so phones (about 19.5:9) have no side bars. They are only downloaded on wide screens. To redo one: pad the jpg to 2196 px with grey strips, ask for an outpaint of the strips only, resize the result to 2196x941.
- **Home-screen app**: `manifest.json` + `apple-mobile-web-app-capable` — "Add to Home Screen" on iPhone/Android opens the game without the browser bars (Safari itself cannot hide them from a web page).
- **Shop**: new sandals (sadu, ice, neon), trails (ice, pink, royal) and dishdasha colours (mint, maroon, purple, black, gold) — all data in `SANDAL_SKINS` / `TRAILS` (`08_combat.js`), `THOBE_TINT` (`08_cosmetics.js`) and `SHOP_ITEMS` (`08_menu_data.js`).
- No Python on the dev PC: `game-src/make_zip.ps1` does the same job as `make_zip.py`.

## Characters, locker, shop and maps (December 2026)
- **Characters**: boy (حمّود), grandma (أمي العودة), uncle (عمّي جاسم), girl (نوّير). Models and moves come from Meshy; one `game-src/assets/char_<id>_v1.glb` each, listed in `CHARS` (`08_char_c_glb.js`). All use the same skeleton and clip names. Outfit colours are done in `08_cosmetics.js`.
- **Locker «خزانتي» and shop**: `08_shop_a_css.js` (look), `08_shop_b_stage.js` (the 3D stage), `08_shop_c_pages.js` (pages). Item pictures are `game-src/ui/shop/<category>_<key>.webp`, taken from the real 3D items.
- **Maps**: `08_maps.js` switches the map (it swaps the contents of the one collision world and of `ROOM`). `majlis` = the room, `camp` = «الكشتة» (`07_zcamp.js`, built when first needed). The waiting room has the map button; online, the server sends the map with `start`. In the camp a sand storm bends flying sandals; it depends only on the fight clock, so every player gets the same wind.
- **No country flag or landmark** is shown anywhere in the game: it is for the whole Gulf. (The unshipped originals in `game-src/art/src` still have the old flag.)
- Pictures in `game-src/art/L` named `mode_*.jpg` and `map_*.jpg` are taken from inside the game. When a file there changes, raise its `?v=` number in the code, because phones keep files for a day.

## Coin and gem store (game-src/src/08_zstore.js)
- The green + next to coins / gems opens the store on that page: 5 coin packs (500 → 14,000) and 5 gem packs (20 → 600) on the App Store price points $0.99, $1.99, $4.99, $9.99, $19.99.
- Prices show in the player's own currency (AED, SAR, KWD, QAR, BHD, OMR, EGP, JOD, EUR, GBP, TRY, INR, PKR, else USD), picked from the phone's time zone, then its language region. The local prices are in `STORE_CUR`.
- Real payment is not connected yet. The app connects it by setting `window.SR_PAY = { buy(productId) → Promise<true when paid>, price(productId) → store price text }`; product ids are `sr.coins.<amount>` / `sr.gems.<amount>`. Without it the price button shows "coming soon" and gives nothing.

## Rewarded ads (game-src/src/08_zz_ads.js, iPhone app only)
- «شاهد إعلان» plays a Google AdMob rewarded video inside the iPhone app (`@capacitor-community/admob` 7.2.0); coins only when watched to the end. In the browser the game keeps its own 15-second ad.
- Until the real AdMob account is set up everything uses Google's TEST ids (test ads, no money):
  - app id: GitHub repository variable `ADMOB_APP_ID` (`ca-app-pub-…~…`), written into Info.plist by `mobile/ios-customize.mjs`;
  - rewarded ad unit: `ADS_CFG.rewarded` (`ca-app-pub-…/…`) in `08_zz_ads.js` — put the real one there and set `test: false`.
- The app asks Apple's tracking question once (text in `ios-customize.mjs`) and shows Google's consent form where the law needs it. The privacy page describes the ads.
