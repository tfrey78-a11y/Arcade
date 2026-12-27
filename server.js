// Spielhalle: Lobby + Relay-Server.
// Liefert die Webseiten aus ./public aus und vermittelt Online-Spiele zwischen zwei Spielern.
// Der Server rechnet nichts: Er leitet nur Nachrichten vom Host an den Gast weiter und umgekehrt.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 8080;
const PUB = path.join(__dirname, 'public');
const GAMES = new Set(['blubbies', 'quarkon']);
const MAX_ROOMS = 200;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.json': 'application/json' };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent((req.url || '/').split('?')[0]);
  if (p === '/health') { res.writeHead(200); return res.end('ok'); }
  if (p === '/') p = '/index.html';
  const f = path.normalize(path.join(PUB, p));
  if (!f.startsWith(PUB)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, buf) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Nicht gefunden'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(buf);
  });
});

const wss = new WebSocketServer({ server, maxPayload: 256 * 1024, perMessageDeflate: false });
const rooms = new Map();   // id -> {id, game, host:{ws,name}, guest:{ws,name}|null}
const watchers = new Set();
let nextId = 1;

function clean(s) { return String(s || '').replace(/[^\p{L}\p{N} _.\-]/gu, '').trim().slice(0, 16) || 'Spieler'; }
function send(ws, o) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }
function roomList() {
  const out = [];
  rooms.forEach(r => { if (!r.guest) out.push({ id: r.id, game: r.game, host: r.host.name }); });
  return out;
}
function status() { return { t: 'rooms', rooms: roomList(), online: wss.clients.size }; }
function pushRooms() { const m = JSON.stringify(status()); watchers.forEach(w => { if (w.readyState === 1) w.send(m); }); }

function leave(ws) {
  watchers.delete(ws);
  const r = ws.room;
  if (!r) return;
  ws.room = null;
  if (r.host.ws === ws) {
    rooms.delete(r.id);
    if (r.guest) { r.guest.ws.room = null; send(r.guest.ws, { t: 'left', who: 'host' }); }
  } else if (r.guest && r.guest.ws === ws) {
    r.guest = null;
    send(r.host.ws, { t: 'left', who: 'guest' });
  }
  pushRooms();
}

wss.on('connection', ws => {
  ws.alive = true; ws.room = null; ws.role = null;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('message', (data, isBinary) => {
    const s = isBinary ? '' : data.toString();
    if (!s) return;
    const c = s.charCodeAt(0);
    // Spieldaten: 's' = Snapshot (Host -> Gast), 'i' = Eingabe (Gast -> Host). Unverändert weiterleiten.
    if (c === 115 || c === 105) {
      const r = ws.room; if (!r) return;
      if (c === 115 && r.host.ws === ws && r.guest) { if (r.guest.ws.readyState === 1 && r.guest.ws.bufferedAmount < 200000) r.guest.ws.send(s); }
      else if (c === 105 && r.guest && r.guest.ws === ws) { if (r.host.ws.readyState === 1) r.host.ws.send(s); }
      return;
    }
    let m; try { m = JSON.parse(s); } catch (e) { return; }
    if (!m || typeof m.t !== 'string') return;
    if (m.t === 'watch') { watchers.add(ws); send(ws, status()); }
    else if (m.t === 'unwatch') { watchers.delete(ws); }
    else if (m.t === 'create') {
      if (ws.room) leave(ws);
      if (!GAMES.has(m.game)) return send(ws, { t: 'err', m: 'Unbekanntes Spiel.' });
      if (rooms.size >= MAX_ROOMS) return send(ws, { t: 'err', m: 'Die Spielhalle ist voll. Bitte später noch einmal versuchen.' });
      const r = { id: String(nextId++), game: m.game, host: { ws, name: clean(m.name) }, guest: null };
      rooms.set(r.id, r); ws.room = r;
      send(ws, { t: 'created', id: r.id });
      pushRooms();
    } else if (m.t === 'join') {
      if (ws.room) leave(ws);
      const r = rooms.get(String(m.id));
      if (!r || r.guest || r.host.ws.readyState !== 1) return send(ws, { t: 'err', m: 'Dieses Spiel gibt es nicht mehr oder es ist schon voll.' });
      if (m.game && m.game !== r.game) return send(ws, { t: 'err', m: 'Falsches Spiel.' });
      r.guest = { ws, name: clean(m.name) }; ws.room = r;
      send(ws, { t: 'joined', host: r.host.name, game: r.game });
      send(r.host.ws, { t: 'peer', name: r.guest.name });
      pushRooms();
    } else if (m.t === 'leave') { leave(ws); }
  });
  ws.on('close', () => leave(ws));
  ws.on('error', () => {});
});

// Heartbeat: tote Verbindungen aufräumen, Hoster (z. B. Render) schlafen nicht ein.
setInterval(() => {
  wss.clients.forEach(ws => { if (!ws.alive) return ws.terminate(); ws.alive = false; try { ws.ping(); } catch (e) {} });
}, 25000);

server.listen(PORT, () => console.log('Spielhalle läuft auf Port ' + PORT));
