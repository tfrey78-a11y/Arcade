// Spielhalle: Lobby + Relay-Server.
process.on('uncaughtException', e => console.error('Unerwarteter Fehler:', e)); process.on('unhandledRejection', e => console.error('Unerwarteter Fehler:', e));
// Liefert die Webseiten aus ./public aus und vermittelt Online-Spiele zwischen zwei Spielern.
// Der Server rechnet nichts: Er leitet nur Nachrichten vom Host an den Gast weiter und umgekehrt.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 8080;
const PUB = path.join(__dirname, 'public');
const GAMES = new Set(['blubbies', 'quarkon', 'nitrodrome', 'skat', 'superskat', 'extreme', 'romme', 'hundert', 'minigolf', 'kruemel', 'hofintrige', 'ritterschaft', 'dreiklang', 'asphalt']);
const MAXP = { blubbies: 4, quarkon: 2, nitrodrome: 6, skat: 3, superskat: 6, extreme: 5, romme: 6, hundert: 5, minigolf: 8, kruemel: 4, hofintrige: 4, ritterschaft: 8, dreiklang: 6, asphalt: 6 };
const MAX_ROOMS = 200;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.json': 'application/json' };

// Einfache Live-Statistik (nur im Arbeitsspeicher; geht bei Neustart/Einschlafen verloren, enthält keine personenbezogenen Daten).
const STATS_KEY = process.env.STATS_KEY || '';
const stats = { since: Date.now(), peak: 0, views: 0, starts: { blubbies: 0, quarkon: 0 } };
const MIGRATE = new Set(['skat', 'superskat', 'extreme', 'romme', 'hundert', 'hofintrige', 'ritterschaft']);
const PAGES = ['/', '/index.html', '/blubbies.html', '/quarkon.html', '/nitrodrome.html', '/kuestenglut.html', '/skat.html', '/superskat.html', '/extreme.html', '/romme.html', '/hundert.html', '/minigolf.html', '/kruemel.html', '/hofintrige.html', '/ritterschaft.html', '/dreiklang.html', '/asphalt.html', '/rts.html', '/en', '/fr', '/es', '/zh'];
const pv = {}, uniq = new Set();
const LANGS = {
  de: { loc: 'de_DE', title: 'Spielhalle – kostenlose Retro-Arcade-Spiele im Browser, online zu zweit', desc: 'Kostenlose Retro-Arcade-Spiele direkt im Browser: Blasen-Plattformer, Run-and-Gun-Shooter und Top-Down-Rennspiel. Allein oder online zu zweit, ohne Anmeldung und ohne Download.' },
  en: { loc: 'en_US', title: 'Arcade Hall – free retro arcade games in your browser, online for two', desc: 'Free retro arcade games right in your browser: bubble platformer, run-and-gun shooter and top-down racing game. Play solo or online with a friend, no sign-up, no download.' },
  fr: { loc: 'fr_FR', title: "Salle d'arcade – jeux d'arcade rétro gratuits dans le navigateur, en ligne à deux", desc: "Jeux d'arcade rétro gratuits dans votre navigateur : plateformer à bulles, shoot'em up run-and-gun et jeu de course vu de dessus. En solo ou en ligne à deux, sans inscription ni téléchargement." },
  es: { loc: 'es_ES', title: 'Salón recreativo – juegos arcade retro gratis en el navegador, online para dos', desc: 'Juegos arcade retro gratis en tu navegador: plataformas de burbujas, shooter run-and-gun y carreras vistas desde arriba. Solo o en línea con un amigo, sin registro ni descargas.' },
  zh: { loc: 'zh_CN', title: '游戏厅 – 免费网页复古街机游戏，支持双人在线', desc: '直接在浏览器中玩免费复古街机游戏：泡泡平台跳跃、横版射击和俯视赛车。单人游玩或与好友在线对战，无需注册，无需下载。' }
};
const LPATH = { de: '/', en: '/en', fr: '/fr', es: '/es', zh: '/zh' };
const esc = x => x.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
function renderIndex(lang, base, cb) {
  fs.readFile(path.join(PUB, 'index.html'), 'utf8', (err, t) => {
    if (err) return cb(err);
    const L = LANGS[lang];
    const hl = Object.keys(LANGS).map(k => '<link rel="alternate" hreflang="' + k + '" href="' + base + LPATH[k] + '">').join('\n') + '\n<link rel="alternate" hreflang="x-default" href="' + base + '/">';
    cb(null, t.replace(/\{\{LANG\}\}/g, lang).replace(/\{\{TITLE\}\}/g, esc(L.title)).replace(/\{\{DESC\}\}/g, esc(L.desc)).replace(/\{\{CANON\}\}/g, base + LPATH[lang]).replace(/\{\{LOC\}\}/g, L.loc).replace(/\{\{BASE\}\}/g, base).replace('{{HREFLANG}}', hl));
  });
}

const server = http.createServer((req, res) => {
  const u = (req.url || '/').split('?');
  let p = decodeURIComponent(u[0]);
  const base = process.env.SITE_URL || ('https://' + (req.headers.host || 'localhost'));
  if (p === '/health') { res.writeHead(200); return res.end('ok'); }
  if (p === '/robots.txt') { res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('User-agent: *\nAllow: /\nSitemap: ' + base + '/sitemap.xml\n'); }
  if (p === '/sitemap.xml') {
    const urls = ['/', '/en', '/fr', '/es', '/zh', '/blubbies.html', '/quarkon.html', '/nitrodrome.html', '/kuestenglut.html', '/skat.html', '/superskat.html', '/extreme.html', '/romme.html', '/hundert.html', '/minigolf.html', '/kruemel.html', '/hofintrige.html', '/ritterschaft.html', '/hofintrige.html', '/ritterschaft.html', '/dreiklang.html', '/rts.html', '/impressum.html', '/datenschutz.html'];
    res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8' });
    return res.end('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.map(x => '<url><loc>' + base + x + '</loc></url>').join('\n') + '\n</urlset>\n');
  }
  if (p === '/stats') {
    const k = new URLSearchParams(u[1] || '').get('key') || '';
    if (!STATS_KEY || k !== STATS_KEY) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Nicht gefunden'); }
    const open = [...rooms.values()].filter(r => r.max > 2 ? !r.started : !r.guest).length, playing = [...rooms.values()].filter(r => r.max > 2 ? r.started : r.guest).length;
    const up = Math.round((Date.now() - stats.since) / 60000);
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end('<!DOCTYPE html><meta charset="utf-8"><meta name="robots" content="noindex"><title>Statistik</title><body style="font:18px system-ui;background:#0d0828;color:#fff;padding:24px;line-height:1.8"><h1>Spielhalle – Live-Statistik</h1>'
      + '<p>Jetzt online: <b>' + liveCount() + '</b><br>Offene Spiele: <b>' + open + '</b> · laufende Online-Spiele: <b>' + playing + '</b><br>Höchststand seit Serverstart: <b>' + stats.peak + '</b><br>'
      + 'Seitenaufrufe seit Serverstart: <b>' + stats.views + '</b> (' + Object.keys(pv).map(k => k + ': ' + pv[k]).join(' · ') + ')<br>Verschiedene Online-Besucher seit Serverstart: <b>' + uniq.size + '</b><br>Gestartete Online-Spiele seit Serverstart: Blubbies <b>' + stats.starts.blubbies + '</b>, Quarkon <b>' + stats.starts.quarkon + '</b>, Nitrodrome <b>' + (stats.starts.nitrodrome || 0) + '</b>, Skat <b>' + (stats.starts.skat || 0) + '</b>, Superskat <b>' + (stats.starts.superskat || 0) + '</b>, Extreme <b>' + (stats.starts.extreme || 0) + '</b>, Rommé <b>' + (stats.starts.romme || 0) + '</b>, Hundert <b>' + (stats.starts.hundert || 0) + '</b>, Minigolf <b>' + (stats.starts.minigolf || 0) + '</b>, Krümeljagd <b>' + (stats.starts.kruemel || 0) + '</b> · Hofintrige: <b>' + (stats.starts.hofintrige || 0) + '</b> · Ritterschaft: <b>' + (stats.starts.ritterschaft || 0) + '</b></p>'
      + '<p style="opacity:.6;font-size:14px">Seit Serverstart vor ' + up + ' Minuten. Der kostenlose Tarif schläft ein und startet neu, dann beginnen diese Zähler bei 0. Dauerhafte Besucherzahlen siehst du bei GoatCounter.</p></body>');
  }
  if (PAGES.includes(p) && req.method === 'GET') { stats.views++; pv[p] = (pv[p] || 0) + 1; }
  const lm = { '/': 'de', '/index.html': 'de', '/en': 'en', '/fr': 'fr', '/es': 'es', '/zh': 'zh' }[p];
  if (lm) {
    return renderIndex(lm, base, (e, html) => {
      if (e) { res.writeHead(500); return res.end('Fehler'); }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin' });
      res.end(html);
    });
  }
  const f = path.normalize(path.join(PUB, p));
  if (!f.startsWith(PUB)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, buf) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Nicht gefunden'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin' });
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
  rooms.forEach(r => {
    if (r.max > 2) { if (!r.started && r.guests.length < r.max - 1) out.push({ id: r.id, game: r.game, host: r.host.name, n: 1 + r.guests.length, max: r.max }); }
    else if (!r.guest) out.push({ id: r.id, game: r.game, host: r.host.name, n: 1, max: 2 });
  });
  return out;
}
function liveCount() { let n = 0; wss.clients.forEach(w => { if (w.readyState === 1 && !w.gone) n++; }); return n; }
function kill(w) { w.gone = true; w.pname = null; watchers.delete(w); leave(w); try { w.terminate(); } catch (e) {} }
function playersList() {
  const out = [];
  wss.clients.forEach(ws => {
    if (!ws.pname || ws.readyState !== 1 || ws.gone) return;
    const r = ws.room;
    out.push({ n: ws.pname, s: !r ? 'l' : (r.max > 2 ? (r.started ? 'p' : 'w') : (r.guest ? 'p' : (r.host.ws === ws ? 'w' : 'p'))), g: r ? r.game : '' });
  });
  return out.slice(0, 200);
}
function status() { return { t: 'rooms', rooms: roomList(), online: liveCount(), players: playersList() }; }
function pushRooms() { const m = JSON.stringify(status()); watchers.forEach(w => { if (w.readyState === 1) w.send(m); }); }

function leave(ws) {
  watchers.delete(ws);
  const r = ws.room;
  if (!r) return;
  ws.room = null;
  if (r.max > 2) {
    if (r.host.ws === ws) {
      if (MIGRATE.has(r.game) && r.started && r.snap && r.guests.length) {
        // Kartenspiele: erster Gast übernimmt als neuer Gastgeber, der Spielstand kommt aus dem letzten Schnappschuss.
        const g = r.guests.shift();
        r.host = { ws: g.ws, name: g.name };
        send(g.ws, { t: 'promoted', slot: g.slot, snap: r.snap });
        r.guests.forEach(o => send(o.ws, { t: 'hostchange', name: g.name }));
      } else { rooms.delete(r.id); r.guests.forEach(g => { g.ws.room = null; send(g.ws, { t: 'left', who: 'host' }); }); }
    }
    else { const k = r.guests.findIndex(g => g.ws === ws); if (k >= 0) { const g = r.guests.splice(k, 1)[0]; send(r.host.ws, { t: 'left', who: 'guest', slot: g.slot }); } }
    pushRooms(); return;
  }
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
  if (liveCount() > stats.peak) stats.peak = liveCount();
  ws.on('pong', () => { ws.alive = true; });
  ws.on('message', (data, isBinary) => {
    const s = isBinary ? '' : data.toString();
    if (!s) return;
    const c = s.charCodeAt(0);
    // Spieldaten: 's' = Snapshot (Host -> Gast), 'i' = Eingabe (Gast -> Host). Unverändert weiterleiten.
    if (c === 115 || c === 105) {
      const r = ws.room; if (!r) return;
      if (r.max > 2) {
        if (c === 115 && r.host.ws === ws) { for (const g of r.guests) if (g.ws.readyState === 1 && g.ws.bufferedAmount < 200000) g.ws.send(s); }
        else if (c === 105) { const g = r.guests.find(x => x.ws === ws); if (g && r.host.ws.readyState === 1) r.host.ws.send('i' + g.slot + ':' + s.slice(1)); }
        return;
      }
      if (c === 115 && r.host.ws === ws && r.guest) { if (r.guest.ws.readyState === 1 && r.guest.ws.bufferedAmount < 200000) r.guest.ws.send(s); }
      else if (c === 105 && r.guest && r.guest.ws === ws) { if (r.host.ws.readyState === 1) r.host.ws.send(s); }
      return;
    }
    let m; try { m = JSON.parse(s); } catch (e) { return; }
    if (!m || typeof m.t !== 'string') return;
    if (typeof m.cid === 'string' && m.cid && !ws.cid) {
      ws.cid = m.cid.slice(0, 24); uniq.add(ws.cid);
      wss.clients.forEach(o => { if (o !== ws && o.cid === ws.cid) kill(o); });
    }
    if (m.t === 'watch') { watchers.add(ws); if (m.name) ws.pname = clean(m.name); send(ws, status()); pushRooms(); }
    else if (m.t === 'start' || m.t === 'open') {
      const r = ws.room;
      if (r && r.max > 2 && r.host.ws === ws) {
        if (m.t === 'start' && !r.started) { r.started = true; r.snap = null; stats.starts[r.game] = (stats.starts[r.game] || 0) + 1; }
        else if (m.t === 'open') r.started = false;
        pushRooms();
      }
    }
    else if (m.t === 'snap') {
      const r = ws.room;
      if (r && r.max > 2 && r.host.ws === ws && MIGRATE.has(r.game) && m.d) { const j = JSON.stringify(m.d); if (j.length < 300000) r.snap = j; }
    }
    else if (m.t === 'name') { ws.pname = clean(m.name); pushRooms(); }
    else if (m.t === 'unwatch') { watchers.delete(ws); }
    else if (m.t === 'create') {
      if (ws.room) leave(ws);
      if (!GAMES.has(m.game)) return send(ws, { t: 'err', m: 'Unbekanntes Spiel.' });
      if (rooms.size >= MAX_ROOMS) return send(ws, { t: 'err', m: 'Die Spielhalle ist voll. Bitte später noch einmal versuchen.' });
      ws.pname = clean(m.name);
      const r = { id: String(nextId++), game: m.game, host: { ws, name: ws.pname }, guest: null, max: MAXP[m.game] || 2, guests: [], started: false };
      rooms.set(r.id, r); ws.room = r;
      send(ws, { t: 'created', id: r.id });
      pushRooms();
    } else if (m.t === 'join') {
      if (ws.room) leave(ws);
      const r = rooms.get(String(m.id));
      if (r && r.max > 2) {
        if (r.started || r.guests.length >= r.max - 1 || r.host.ws.readyState !== 1) return send(ws, { t: 'err', m: 'Dieses Spiel gibt es nicht mehr, ist voll oder läuft schon.' });
        if (m.game && m.game !== r.game) return send(ws, { t: 'err', m: 'Falsches Spiel.' });
        let slot = 1; while (r.guests.some(g => g.slot === slot)) slot++;
        ws.pname = clean(m.name);
        r.guests.push({ ws, name: ws.pname, slot }); ws.room = r;
        send(ws, { t: 'joined', host: r.host.name, game: r.game, slot, max: r.max });
        send(r.host.ws, { t: 'peer', name: ws.pname, slot });
        pushRooms(); return;
      }
      if (!r || r.guest || r.host.ws.readyState !== 1) return send(ws, { t: 'err', m: 'Dieses Spiel gibt es nicht mehr oder es ist schon voll.' });
      if (m.game && m.game !== r.game) return send(ws, { t: 'err', m: 'Falsches Spiel.' });
      ws.pname = clean(m.name);
      r.guest = { ws, name: ws.pname }; ws.room = r;
      stats.starts[r.game] = (stats.starts[r.game] || 0) + 1;
      send(ws, { t: 'joined', host: r.host.name, game: r.game });
      send(r.host.ws, { t: 'peer', name: r.guest.name });
      pushRooms();
    } else if (m.t === 'leave') { ws.gone = true; ws.pname = null; leave(ws); pushRooms(); try { ws.terminate(); } catch (e) {} }
  });
  ws.on('close', () => { leave(ws); pushRooms(); });
  ws.on('error', () => {});
});

// Heartbeat: tote Verbindungen aufräumen, Hoster (z. B. Render) schlafen nicht ein.
setInterval(() => {
  wss.clients.forEach(ws => { if (!ws.alive) return ws.terminate(); ws.alive = false; try { ws.ping(); } catch (e) {} });
}, 15000);

server.listen(PORT, () => console.log('Spielhalle läuft auf Port ' + PORT));
