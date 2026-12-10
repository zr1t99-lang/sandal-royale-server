/* ===== 08h online: WebSocket link to the Sandal Royale server (quick match + private rooms), or the claude.ai 'room'
   capability when the page runs as an Artifact (friends rooms only). Real players only — the lobby never invents anyone.
   Authority model: every client owns its own fighter (movement, getting hit, hearts); the room host owns the shared mode
   state (hot-sandal fuse / holder rounds, sandal-rain drops, golden-sandal items, scores and timer). ===== */
const NET_URL = (() => { try { const m = /[?&]net=([^&]+)/.exec(location.search); if (m) return decodeURIComponent(m[1]); } catch (e) { } if (window.__NET_URL) return window.__NET_URL; try { if (/\.onrender\.com$/.test(location.hostname) || /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && location.port && location.port !== '8765') return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host; } catch (e) { } return 'wss://sandal-royale-eu.onrender.com'; })();
const PLAY_URL = 'https://sandal-royale-eu.onrender.com';     // Frankfurt (closest Render region to the Gulf)
class Net {
  constructor() { this.mode = ''; this.room = null; this.lobby = null; this.ws = null; this.id = 0; this.code = ''; this.host = 0; this.list = []; this.on = {}; this.rtt = 0; this.online = 0; this.quick = false; this.roomMode = 'classic'; this.started = false; this.startsAt = 0; this.inMatch = false; this.token = ''; }
  get connected() { return this.mode === 'room' ? !!this.lobby : (!!this.ws && this.ws.readyState === 1); }
  get isHost() { return !!this.id && this.host === this.id; }
  get canQuick() { return this.mode === 'ws'; }
  // The page's own 'room' capability (claude.ai) is used when it exists: no server, no sleeping. Otherwise the WebSocket server.
  async connect(onWait) {
    if (this.connected) return;
    try { const c = window.claude; const r = c && c.use ? await c.use('room') : null; if (r && typeof r.join === 'function' && !/[?&]net=/.test(location.search)) { this.mode = 'room'; this.room = r; return; } } catch (e) { }
    this.mode = 'ws'; return this._wsConnect(onWait);
  }
  // ---------- claude.ai room capability ----------
  async _enter(code, name, host) {
    const lobby = await this.room.join('sr-' + code.toLowerCase());
    this.lobby = lobby; this.code = code; this._me = null;
    lobby.on('g', m => { if (m.isMe) return; const d = m.data; if (d && d.k === 'start') { this._start({ list: d.list, mode: d.mode, map: d.map, host: m.peer }); return; } if (d && d.k === 'rmode') { this.roomMode = d.mode; this.on.room && this.on.room({}); return; } this.on.relay && this.on.relay(m.peer, d); });
    lobby.onPeers(ch => this._peers(ch.peers));
    await lobby.presence({ name, host: !!host });
    return lobby;
  }
  _peers(peers) {
    const ps = peers.filter(p => p.kind === 'viewer' && p.presence && typeof p.presence.name === 'string');
    ps.sort((a, b) => (b.presence.host ? 1 : 0) - (a.presence.host ? 1 : 0) || (a.peer < b.peer ? -1 : 1));
    const me = ps.find(p => p.isMe && p.sameTab); if (me) this.id = me.peer;
    const before = this.list.map(p => p.id);
    this.list = ps.map(p => ({ id: p.peer, name: String(p.presence.name).slice(0, 12), on: true }));
    const h = ps.find(p => p.presence.host); this.host = h ? h.peer : (ps[0] ? ps[0].peer : 0);
    if (this.inMatch) before.forEach(id => { if (!this.list.some(p => p.id === id)) this.on.left && this.on.left(id); });
    this.on.room && this.on.room({});
  }
  // ---------- WebSocket server ----------
  _wsConnect(onWait) {                                // free hosting sleeps: the first connection can take up to a minute, so retry a few times
    if (this.connected) return Promise.resolve();
    return new Promise((res, rej) => {
      let tries = 0;
      const go = () => {
        let ws, opened = false; try { ws = new WebSocket(NET_URL); } catch (e) { return rej(e); }
        const to = setTimeout(() => { try { ws.close(); } catch (e) { } }, 20000);
        ws.onopen = () => { opened = true; clearTimeout(to); this.ws = ws; this._bind(ws); this._pinger(); res(); };
        ws.onerror = () => { };
        ws.onclose = () => { clearTimeout(to); if (!opened) { if (++tries < 6) { onWait && onWait(tries); setTimeout(go, 3000); } else rej(new Error('connect')); } };
      };
      go();
    });
  }
  _bind(ws) {
    ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } this._msg(m); };
    ws.onclose = () => { if (this.ws !== ws) return; this.ws = null; if (this._leaving) return; if (this.inMatch && this.token) this._resume(0); else { this.inRoom = false; this.list = []; this.onLink && this.onLink('down'); this.on.closed && this.on.closed(); } };
  }
  _resume(n) {                       // mobile hiccup during a match: re-attach to our seat (server keeps it 20 s)
    if (n >= 5) { this.inRoom = false; this.inMatch = false; this.onLink && this.onLink('down'); this.on.closed && this.on.closed(); return; }
    this.on.status && this.on.status('reconnecting');
    let ws; try { ws = new WebSocket(NET_URL); } catch (e) { return setTimeout(() => this._resume(n + 1), 2000); }
    ws.onopen = () => { ws.send(JSON.stringify({ t: 'resume', token: this.token })); };
    ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; }
      if (m.t === 'resume') { if (m.ok) { this.ws = ws; this._bind(ws); this.on.status && this.on.status('ok'); this.onLink && this.onLink('resumed'); } else { try { ws.close(); } catch (x) { } this.inRoom = false; this.onLink && this.onLink('down'); this.on.closed && this.on.closed(); } } };
    ws.onclose = () => { if (this.ws !== ws) setTimeout(() => this._resume(n + 1), 2000); };
  }
  _pinger() { clearInterval(this._pi); this._pi = setInterval(() => { if (this.mode === 'ws' && this.connected) this._tx({ t: 'ping', c: performance.now() }); }, 2000); this._tx({ t: 'ping', c: performance.now() }); }
  _msg(m) {
    if (m.t === 'hello') { this.id = m.id; this.token = m.token; this.online = m.online || 0; this.onLink && this.onLink('up'); }
    else if (m.t === 'pong') { const r = performance.now() - m.c; this.rtt = this.rtt ? this.rtt * 0.7 + r * 0.3 : r; this.online = m.online || this.online; }
    else if (m.t === 'stats') { this.online = m.online; this.statsData = m; this.on.room && this.on.room(m); }
    else if (m.t === 'room') { this.room_ = m; this.code = m.code; this.quick = m.quick; this.host = m.host; this.list = m.list || []; this.roomMode = m.mode; this.started = m.started; this.startsAt = m.startsAt ? performance.now() + m.startsAt : 0; this.online = m.online || this.online; this.inRoom = true; this.on.room && this.on.room(m); }
    else if (m.t === 'start') this._start(m);
    else if (m.t === 'left') { this.host = m.host; this.list = this.list.filter(p => p.id !== m.id); this.on.left && this.on.left(m.id); }
    else if (m.t === 'error') this.on.error && this.on.error(m.msg);
    else if (m.t === 'relay') this.on.relay && this.on.relay(m.from, m.d);
    else this.onSocial && this.onSocial(m);            // friends / presence / party invites (08_social.js)
  }
  _start(m) { this.map = m.map || 'majlis'; this.started = true; this.inMatch = true; if (m.host) this.host = m.host; this.roomMode = m.mode || this.roomMode; this.on.start && this.on.start(m); }
  _tx(o) { if (this.mode === 'ws' && this.connected) this.ws.send(JSON.stringify(o)); }
  tx(o) { this._tx(o); }
  meta() { return { name: Profile.d.name, lv: Profile.level().level, look: Profile.d.equip }; }
  _code() { const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let code = ''; for (let i = 0; i < 4; i++) code += c[Math.random() * c.length | 0]; return code; }
  create(name, mode) {
    this.roomMode = mode || 'classic';
    if (this.mode === 'room') { this._enter(this._code(), name, true).then(() => { this.inRoom = true; this.on.room && this.on.room({}); }).catch(() => this.on.error && this.on.error('تعذّر إنشاء الغرفة')); return; }
    this._tx(Object.assign({ t: 'create', mode }, this.meta()));
  }
  join(code, name) {
    if (this.mode === 'room') {
      this._enter(code, name, false).then(() => setTimeout(() => { if (this.lobby && !this.list.some(p => p.id !== this.id)) { this.on.error && this.on.error('الكود غير موجود'); this.leave(); } else { this.inRoom = true; } }, 3500)).catch(() => this.on.error && this.on.error('تعذّر الدخول للغرفة'));
      return;
    }
    this._tx(Object.assign({ t: 'join', code }, this.meta()));
  }
  tourMatch(tier) { this.roomMode = 'classic'; this._tx(Object.assign({ t: 'tour', tier }, this.meta())); }
  quickMatch(name, mode) { this.roomMode = mode; this._tx(Object.assign({ t: 'quick', mode }, this.meta())); }
  // leave the room but keep the connection (friends / invites keep working)
  leaveRoom() { this.inMatch = false; this.inRoom = false; this.code = ''; this.list = []; this.started = false; if (this.mode === 'ws') this._tx({ t: 'leave' }); else this.leave(); }
  setMode(mode) { this.roomMode = mode; if (this.mode === 'room') { this.send({ k: 'rmode', mode }); this.on.room && this.on.room({}); } else this._tx({ t: 'mode', mode }); }
  start() {
    if (this.mode === 'room') { const list = this.list.map(p => ({ id: p.id, name: p.name })); const map = Maps.resolve(Profile.d.map); this.send({ k: 'start', list, mode: this.roomMode, map }); this._start({ list, mode: this.roomMode, map, host: this.id }); return; }
    this._tx({ t: 'start', map: Profile.d.map });
  }
  backToLobby() { this.inMatch = false; this.started = false; if (this.mode === 'ws') this._tx({ t: 'lobby' }); }
  stats() { this._tx({ t: 'stats' }); }
  send(d) {
    if (this.mode === 'room') { if (this.lobby) this.lobby.emit('g', d).catch(e => { if (e && e.code === 'not_permitted' && !this._warned) { this._warned = true; this.on.error && this.on.error('تحتاج صلاحية «مشارك» أو أعلى لتلعب أونلاين (من زر Share)'); } }); return; }
    this._tx({ t: 'relay', d });
  }
  leave() {
    this.inMatch = false; this.inRoom = false; clearInterval(this._pi);
    if (this.mode === 'room') { const l = this.lobby; this.lobby = null; this.code = ''; this.list = []; if (l) l.leave().catch(() => { }); return; }
    this._leaving = true; this._tx({ t: 'leave' }); this.code = ''; this.list = []; if (this.ws) { try { this.ws.close(); } catch (e) { } this.ws = null; }
  }
}
window.Net = Net;
