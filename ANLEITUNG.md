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
