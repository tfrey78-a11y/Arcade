# Spielhalle: Anleitung zum Online-Stellen

Die Spielhalle besteht aus einem kleinen Server (`server.js`), der zugleich die Webseiten im Ordner `public` ausliefert.
Du brauchst dafür ein kostenloses Konto bei einem Hoster. Hier der Weg über **Render** (render.com).

## Variante A: Über GitHub (empfohlen, ca. 10–15 Minuten)
1. Konto bei github.com anlegen (kostenlos), dort ein neues, leeres Repository erstellen, z. B. `spielhalle`.
2. Den Inhalt dieses Ordners hochladen („Add file → Upload files“): `server.js`, `package.json`, `render.yaml` und den Ordner `public`. Den Ordner `node_modules` NICHT hochladen.
3. Konto bei render.com anlegen (mit GitHub anmelden).
4. „New +“ → „Web Service“ → dein Repository wählen.
5. Einstellungen: Runtime „Node“, Build Command `npm install`, Start Command `npm start`, Instance Type „Free“.
6. „Create Web Service“. Nach ein bis zwei Minuten bekommst du eine Adresse wie `https://spielhalle-xxxx.onrender.com`.
7. Diese Adresse im Browser öffnen: Das ist deine Spielhalle.

## Auf die Wix-Seite bringen
- Am einfachsten: Auf der Wix-Seite einen Button oder Link „Spielhalle“ setzen, der auf die Render-Adresse zeigt.
- Alternativ per „Einbetten → Website-Adresse (iframe)“ einbinden. Den iframe großzügig groß machen (z. B. 100 % Breite, 900 px Höhe).

## Gut zu wissen
- Der kostenlose Render-Dienst schläft nach etwa 15 Minuten ohne Besucher ein. Der erste Aufruf danach dauert rund eine Minute, danach läuft alles flüssig.
- Der Server speichert nichts (keine Konten, keine Daten). Spielernamen bleiben nur im Browser.
- Spiele laufen beim Host. Der Server leitet nur Tastendrücke und Bildschirmdaten weiter.
- Zum lokalen Ausprobieren: Node.js installieren, im Ordner `npm install` und `npm start` ausführen, dann `http://localhost:8080` öffnen.

## Update einspielen
Bei einem Update ersetzt du auf GitHub nur die geänderten Dateien: `public/index.html`, `public/quarkon.html`, `public/blubbies.html` (und bei Server-Änderungen `server.js`). Über „Add file → Upload files“ hochladen, die alte Datei wird dabei überschrieben. Render baut danach automatisch neu.

## Rechtliches, Zähler, Discord (bitte vor dem Bekanntmachen erledigen)
1. **Impressum und Datenschutz:** In `public/impressum.html` und `public/datenschutz.html` alle gelb markierten Stellen `[...]` mit deinen echten Angaben ersetzen (Name, Anschrift, E-Mail, Server-Region). Die Texte sind eine solide Vorlage, aber keine Rechtsberatung. Vergleiche sie bei Bedarf mit einem Generator (z. B. von eRecht24) oder lass sie einmal prüfen.
2. **Auftragsverarbeitung:** Prüfe bei Render (Website/Account-Einstellungen), ob du die Datenverarbeitungs-Vereinbarung (DPA) annehmen kannst, und tu das.
3. **Besucherzähler (GoatCounter):** Kostenloses Konto auf goatcounter.com anlegen, einen Code wählen (z. B. `meine-spielhalle`). Diesen Code in `public/site.js` bei `goat:` eintragen. Die Zahlen siehst du dann unter `https://CODE.goatcounter.com`. Er arbeitet ohne Cookies, daher ist kein Banner nötig. Wichtig: Der kostenlose Tarif gilt für nicht-kommerzielle Nutzung. Sobald du Geld verdienst, brauchst du einen bezahlten Tarif oder ein anderes Tool.
4. **Live-Statistik:** Render erzeugt beim nächsten Deploy automatisch einen geheimen Schlüssel `STATS_KEY` (Render → dein Dienst → Environment). Die Seite `https://DEINE-ADRESSE/stats?key=SCHLÜSSEL` zeigt dir, wie viele Spieler gerade online sind, offene Spiele und den Höchststand. Diese Zähler beginnen nach jedem Einschlafen/Neustart bei 0.
5. **Discord:** Eigenen Discord-Server anlegen, Einladungslink erstellen (ohne Ablaufdatum) und in `public/site.js` bei `discord:` eintragen. Solange das Feld leer ist, wird der Hinweis nicht angezeigt.
6. **Eigene Adresse später:** Wenn du eine eigene Domain nutzt, ersetze in allen `public/*.html` und in `render.yaml` die Adresse `https://arcade-i7qw.onrender.com` (Suchen und Ersetzen) und setze bei Render die Variable `SITE_URL` auf die neue Adresse. Danach bei der Google Search Console anmelden und die `sitemap.xml` einreichen.
7. **Google Search Console:** Auch mit der Render-Adresse kannst du `https://arcade-i7qw.onrender.com/sitemap.xml` dort einreichen, damit Google die Seite schneller findet.

Hinweis: Die externen Schriftarten (Google Fonts) habe ich aus den Spielen entfernt, damit keine Daten an Google gehen. Die Spiele nutzen jetzt die Systemschrift.

## Lobby und Sprachen
- Die Startseite hat jetzt die Auswahl „Einzelspieler“ / „Mehrspieler“. Im Mehrspieler-Bereich siehst du wartende Spiele und die Spieler, die online sind.
- Sprachen: Deutsch, Englisch, Französisch, Spanisch, Chinesisch (vereinfacht). Alle Texte stehen oben in `public/index.html` im Objekt `T`. Eine Sprache ergänzt du dort und im Auswahlfeld, in `server.js` (Tabelle `LANGS`/`LPATH`) und in der Sitemap.
- Jede Sprache hat eine eigene Adresse für Suchmaschinen: `/`, `/en`, `/fr`, `/es`, `/zh`.
- Neue Spiele trägst du in `index.html` in der Liste `GAMES` ein (mit Datum `added`, dann erscheint 14 Tage lang die Marke „NEU“) und in `server.js` bei `GAMES`, wenn sie online spielbar sind.
- Die Spiele selbst und Impressum/Datenschutz sind weiterhin deutsch.

## Nitrodrome Online (bis 6 Spieler)
- Neue Dateien/Änderungen: `server.js`, `public/index.html`, `public/lobbyclient.js`, `public/nitrodrome.html` – alle hochladen.
- Ablauf: In der Spielhalle unter „Mehrspieler“ → Nitrodrome hosten. Andere treten über die Raumliste bei (Anzeige „n/6“). In der Wartehalle wählt der Gastgeber Strecke (alle 12) und Runden und startet; freie Plätze füllt die KI auf.
- Jeder Spieler fährt sein eigenes Auto lokal (keine Lenkverzögerung); der Host verwaltet KI, Fässer und Ergebnis. Andere Autos erscheinen leicht zeitversetzt.
- render.yaml setzt die Region auf Frankfurt. Bei einem bereits bestehenden Render-Dienst lässt sich die Region nicht ändern – dann den Dienst neu anlegen (Ping nach Europa sonst teils > 150 ms). Preisgeld bekommt jeder auf seinen eigenen Spielstand.
- Die Version im Claude-Artefakt ist nur Einzelspieler (Online geht dort technisch nicht).
