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
- `make_zip.py` — puts the new `index.html` into `game.zip` (the menu art and the character model already inside it stay).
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
