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
