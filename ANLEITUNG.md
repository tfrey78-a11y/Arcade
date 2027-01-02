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

## Besucherzahlen
- Dauerhafte Gesamtzahlen (Besucher, Seitenaufrufe, Aufrufe pro Spiel-Seite) liefert GoatCounter: Code in `public/site.js` eintragen, dann siehst du unter `https://DEINCODE.goatcounter.com` alles seit dem ersten Tag. Aufrufe von blubbies.html, quarkon.html und nitrodrome.html entsprechen „gespielt“.
- `/stats?key=…` zeigt nur Live-Werte seit dem letzten Serverstart (Render-Free vergisst sie beim Einschlafen), jetzt auch Aufrufe pro Seite und verschiedene Online-Besucher.

## Blubbies online zu viert
- `server.js` (Raumgröße Blubbies jetzt 4), `public/blubbies.html`, `public/index.html` hochladen.
- Der Host wartet in der Wartehalle auf bis zu 3 Mitspieler und startet mit Enter oder dem Knopf „Spiel starten“. Danach ist der Raum zu; nach Game Over öffnet er sich wieder.
- Farben: Host rosa, dann blau, grün, gelb (nach Beitrittsreihenfolge/Platz).

## Skat (1–3 Spieler)
Neue Dateien: `public/skat.html`, `public/skat-engine.js`, `public/skat-ai.js`; geändert: `server.js`, `public/index.html`. Alles hochladen wie gehabt. Gastgeber stellt Stärke (leicht/mittel/schwer) und die drei Ramsch-Regeln ein; freie Plätze übernimmt der Computer, verlässt ein Gast das Spiel, übernimmt ebenfalls der Computer.

## Superskat (1–6 Spieler)
Neue Dateien: `public/superskat.html`, `public/superskat-core.js`; geändert: `server.js`, `public/index.html`. Stichansage-Spiel mit 60 Karten (52 Farbkarten, 4 Zauberer, 4 Narren). Gastgeber wählt 3–6 Plätze, Stärke und Regeln; freie Plätze füllt der Computer.

## Superskat Extreme (3–5 Spieler)
Neue Dateien: `public/extreme.html`, `public/extreme-core.js`; geändert: `server.js`, `public/index.html`. Regeln nach dem Vorbild von Wizard Extreme (Chips aus der Tischmitte, Rot ist Trumpf, Fiesling). Eigene Karten- und Chipgrafik, eigener Name.

## Update: Zähler, Gastgeber-Wechsel, Skat-Oberfläche
- **GoatCounter:** In `public/site.js` steht nur der Name, nicht der HTML-Code: `goat: 'arcade'`. Der Code-Schnipsel von GoatCounter gehört NICHT in diese Datei (das ist HTML, in einer JS-Datei bricht er das Skript). Nach dem Hochladen die Seite öffnen; im GoatCounter-Dashboard erscheint der erste Aufruf nach wenigen Minuten. Werbeblocker blockieren den Zähler.
- **Gastgeber geht (Skat, Superskat, Extreme):** Der erste Gast übernimmt automatisch, das Spiel läuft weiter, der Platz des alten Gastgebers geht an den Computer. Bei Blubbies, Quarkon und Nitrodrome (Echtzeit) endet das Spiel weiterhin, weil dort der Gastgeber die Spielwelt berechnet.
- Neue Datei `public/fx.js` (Töne, Avatare, Kartenoptik). Geänderte Dateien: `server.js`, `lobbyclient.js`, `site.js`, `nitrodrome.html`, `skat.html`, `skat-engine.js`, `skat-ai.js`, `superskat.html`, `extreme.html`.

## Update: Kartenoptik, Avatare, Spitzen
Neue Kartenfarben als Vektorgrafiken, Bildkarten mit Figuren, Avatar-Figuren als Vektorgrafik (alles in `public/fx.js`, keine Bilddateien). Superskat zeigt die aufgedeckte Trumpfkarte. Server fängt unerwartete Fehler ab, damit er nicht abstürzt.


## Update: Rommé (neues Spiel)

Neue Dateien: `public/romme.html`, `public/romme-core.js`. Geändert: `server.js`, `public/index.html`.

- 2 bis 6 Spieler (Mensch oder Computer), online mit Gastgeber-Wechsel wie bei den anderen Kartenspielen.
- Vor dem Start wählbar: **Umlegen erlaubt** (Rummikub-artig, nur bis 4 Spieler) oder klassisch nur **Anlegen**; Auslegen ab 40 Punkten (ja/nein); 1/3/5/10 Runden; Stärke der Computer.
- Ablauf in beiden Varianten: Karte ziehen (Stapel oder Ablage), ausspielen, eine Karte ablegen.
- Bedienung: Karten anklicken (Hand oder Tisch), dann „Neue Kombination" oder auf eine Kombination auf dem Tisch klicken. Rote Umrandung = Kombination noch ungültig. „Zurücksetzen" stellt den Zugbeginn wieder her.
- Der Computer legt aus und an, baut aber den Tisch im Umlege-Modus nicht um.

## Update: Hundert (kooperatives Kartenspiel) und Umbauen im Rommé

Neu: `public/hundert.html`, `public/hundert-core.js`. Geändert: `server.js`, `public/index.html`, `public/romme-core.js`.
- Hundert: 1 bis 5 Spieler, Karten 2 bis 99, zwei aufsteigende und zwei absteigende Stapel, −10-Trick, Hinweisknöpfe (🙏/✋) unter den Stapeln. Computer-Mitspieler füllen freie Plätze. Online mit Gastgeber-Wechsel.
- Rommé: Im Umlege-Modus tauscht der Computer Joker aus und nimmt Karten aus Kombinationen heraus, um neue zu bilden.

## Update: Minigolf

Neu: `public/minigolf.html`, `public/minigolf-core.js`. Geändert: `server.js`, `public/index.html`.
- 18 Bahnen (Auswahl 6/9/12/18 vom Anfang), bis 8 Spieler, alle spielen gleichzeitig, Bälle stoßen sich an (abschaltbar).
- Der Gastgeber rechnet die Physik, die Gäste bekommen 20 Bilder pro Sekunde. Der Gastgeber-Tab sollte im Vordergrund bleiben. Verlässt der Gastgeber das Spiel, endet es für alle (kein Gastgeber-Wechsel).
- Computergegner (leicht/mittel/schwer) probieren viele Schläge in der Simulation durch.
- Bahnen sind in `minigolf-core.js` als Daten beschrieben (Wände als Rechtecke, Zonen, Bumper, Windmühlen, Schieber, Teleporter) und lassen sich leicht ändern oder ergänzen.

## Update: Krümeljagd

Neu: `public/kruemel.html`, `public/kruemel-core.js`. Geändert: `server.js`, `public/index.html`.
- Labyrinth-Jagd für 1 bis 4 Spieler (alle gleichzeitig, eigene Punkte und Leben, gemeinsame Krümel). Eigene Figuren, eigener Name.
- Die Labyrinthe werden aus einem Startwert erzeugt (symmetrisch, ohne Sackgassen, mit Tunnel). Jedes Level sieht anders aus.
- Der Gastgeber rechnet das Spiel, Gäste bekommen 20 Bilder pro Sekunde. Verlässt der Gastgeber das Spiel, endet es für alle.

## Update: Rommé, Minigolf, Grafik
- Rommé: Die Ablagekarte muss nicht mehr sofort ausgespielt werden. Neue Option „Klopfen erlaubt“ (Ablagekarte nehmen + 2 Strafkarten, nur wenn man nicht der Nächste ist). Der Computer klopft nicht.
- Minigolf: neuer Standard „Reihum spielen“ (75 s pro Zug, nach 3 verpassten Zügen wird die Bahn beendet); ohne Haken = Crazy-Modus (alle gleichzeitig). 18 neue, größere Bahnen, kein Schlaglimit mehr (Computer geben bei 30 Schlägen auf). Neue Bälle kollidieren erst nach ihrem ersten Schlag.
- Grafik (fx.js): größere, hellere Karten, bunte Rückseite, leuchtende „NEU“-Karte, Flug-Animation der Karten in Rommé, atmende Avatare mit Stimmungsblasen (Rommé, Skat).
- Dateien: public/fx.js, romme.html, romme-core.js, skat.html, minigolf.html, minigolf-core.js, ANLEITUNG.md

## Kristallfront (Echtzeitstrategie, Etappe 1)
- Dateien: public/rts.html (Oberfläche, Eingabe), rts-core.js (Regeln, Karte, KI), rts-gfx.js (gesamte Optik).
- Optik nachjustieren: in rts-gfx.js oben `THEME` (Farben), `DRAW.<einheit>` und `BDRAW.<gebäude>` (je eine Zeichenfunktion pro Art), `buildTerrain` (Gelände), Effekte in `consume`/`drawParts`. Werte (Leben, Schaden, Kosten, Geschwindigkeit) stehen in `DEF` in rts-core.js.
- Etappe 1: ein Volk (Die Union), 1 bis 3 Computergegner (leicht/normal/schwer), 96x96-Karte, vierfach gespiegelt und damit fair. Spiegelung der Startpositionen: links oben gegen rechts unten.
- Der Spielkern nutzt nur seeded Zufall und Befehle (`RTS.cmd`), damit später Mehrspieler (Lockstep) möglich ist.
- Test: `node /tmp/rtssim.js normal 900 5` (KI gegen KI, ohne Browser).
- Grafik-Stufen (Knopf „✨“ oben rechts, wird bei Ruckeln automatisch gesenkt): Hoch = Rauschen-Gelände mit Reliefschatten, vorgebackene Okklusion, animiertes Wasser mit Lichtmuster, wehendes Gras, Wolkenschatten, dynamische Lichter (Mündungsfeuer, Explosionen, Fenster), Glühen (Bloom), Lichtstrahlen, Farbkorrektur und Vignette, Feuerbälle, Trümmer, bleibende Krater. Mittel = ohne Glühen/Strahlen/Wolken/Gras. Niedrig = ohne Licht und Wasseranimation. Alles in rts-gfx.js (Funktionen buildTerrain, drawWater, drawGrass, lightPass, post).
- Sprites: Einheiten (24 Richtungen, 4 Lauf-/Kettenbilder, Panzerturm getrennt drehbar) und Gebäude werden beim ersten Bedarf in rts-gfx.js vorgerendert (`PAINT`, `paintInf`, `paintTankHull`, `paintTankTurret`, `BP`). Zum Nachjustieren einer Einheit nur die jeweilige Zeichenfunktion ändern; Lichtrichtung steht in `lightV`.

## Nachtrag (31.12.): Minigolf-Tore, Bahnwahl, Siegesanimation
- Minigolf-Bahnen mit Toren: `doors:[{r:[x0,y0,x1,y1],sw:[x,y],c:'#farbe'}]` – Ball über den Schalter `sw` öffnet das Tor.
- Eisreibung: `ZF.ice` in minigolf-core.js. Bahnen 19–26 sind die neuen großen. „Auswahl“ im Setup wählt Bahnen frei.
- `FX.victory({key,me,title,sub})` in fx.js spielt Konfetti und Feuerwerk.
- Kristallfront: `HPMUL`/`BHPMUL` in rts-core.js steuern die Haltbarkeit (Gefechtstempo).
- Neue Minigolf-Elemente (minigolf-core.js, Bahnen als Daten): Zonen `belt`/`slope`/`wind`/`mud`/`ramp` (`d` = Richtung, `a` = Kraft, Wind mit `per`/`ph`), `wells:[{c,r,g}]` (g>0 zieht an, g<0 stößt ab), `gates:[{r,per,duty,ph}]` (Zeittore), `tp` mit `v` (Kanone), `fly` (nur für die KI: Sprungziel). Reibung: `ZF` ganz oben, Einlochgeschwindigkeit `SINKV`.
- Minigolf-Editor: Button „Bahn-Editor“ im Setup. Bahnen liegen im Browser (localStorage `mg_custom`), lassen sich exportieren/importieren und erscheinen in „Auswahl“. `MG.sanitize` in minigolf-core.js prüft jede fremde Bahn. Schlagstärke: `MAXV`.

## Hofintrige (Karten, 2–4 Spieler)
- `hofintrige.html` + `hofintrige-core.js` (reine Logik, KI leicht/mittel/schwer, `HI.*`). Architektur wie Rommé (Host autoritativ, Views verbergen Hände, Snapshot für Host-Wechsel; `G.rng` wird beim Wechsel neu erzeugt).
- Karten werden als SVG per Code gezeichnet (`ART[1..8]`, `cardSVG`); Hover-Zonen `.zv/.za/.zt` (Wert/Bild/Text), 3D-Neigung und Glanz per Mausposition, Infofenster rechts (`#tip`).
- Regeln (Mechanik des bekannten Spiels, Namen/Bilder eigen): 16 Karten 1×5, 2–5 je ×2, 6–8 je ×1; Gunstbeweise bis 7/5/4 (2/3/4 Spieler).
- In server.js: GAMES, MAXP, MIGRATE, PAGES, Sitemap, Statistik.

## Zoff am Königshof (Datei ritterschaft.html) (mittelalterliche Umsetzung eines Rollen-Kartenspiels, 4–8 Spieler)
- `rb-data.js` (Karten, Figuren, Ereignisse), `rb-core.js` (Regeln, Zustandsautomat mit Rahmenstapel `G.st` und Eingabeaufforderung `G.pr`), `rb-ai.js` (Computergegner), `ritterschaft.html` (Oberfläche). Testskript-Idee: Zufallspartien mit `aiAct` bis `G.over`.
- Erweiterungen per Schalter (`ex.dodge/hn/fc/ww/hnNew`). Nicht umgesetzt: 3 Spieler, Gold Rush, Valley of Shadows, Armed & Dangerous, Ereignis „Einmischung“ (dorothy); Figuren Viviane/Oberon vereinfacht.
- Kartenanzahlen/-farben der Erweiterungen sind teils aus dem Gedächtnis und nicht amtlich; Anpassung in `rb-data.js` (`DECK`).

## Änderungen 01.01.2027
- Minigolf: Rasen-Reibung leicht gesenkt; neue Bahnen 40–44 mit freien Formen (Aussparungen `voids`); Editor-Werkzeuge „Aussparung" und „Drehen" (ändert die Richtung vorhandener Gefälle/Rampen/Wind/Bänder; „Richtung" gilt nur für NEUE Elemente); Setup-Option „Zufällige Reihenfolge".
- Hofintrige: Geschützte Spieler sind wählbar, die Wirkung verpufft; langsameres Tempo, fliegende Karten.
- Zoff am Königshof (ehem. Ritterschaft): Umbenannt, langsameres Tempo, Meldungsbanner, fliegende Karten.
- Krümeljagd: Extra-Leben für jeden 3. gefressenen Käfer; Labyrinthe freispielen (Startauswahl) und Fortsetzen-Speicherstand (Einzelspiel, localStorage `kr_lvl`/`kr_save`); Pause (P/Esc/Knopf; online nur Gastgeber); Gast-Ansicht geglättet (30 Snapshots/s, Vorausberechnung); Käfer, die nach dem Fressen die Höhle verlassen, bleiben blau und harmlos, solange die Angstzeit läuft.

## Dreiklang (Muster-Kartenspiel, 1–6 Spieler)
Neu: `public/dreiklang.html`, `public/dreiklang-core.js`. Geändert: `server.js`, `public/index.html`.
- 81 Karten mit 4 Merkmalen; drei Karten, bei denen jedes Merkmal überall gleich oder überall verschieden ist, bilden einen Dreiklang (Regeln sind frei, der Spielname ist eigen).
- Klopfen (Leertaste), dann 3 Karten wählen (8 s Zeit). Richtig +1, falsch oder zu langsam −1 und 5 s Sperre (sie läuft erst, nachdem der Fehlgriff angezeigt und gewertet wurde). Kein Dreiklang: „3 Karten nachlegen". Nach 30 s ohne Fund werden automatisch drei Karten nachgelegt.
- Computergegner (leicht/mittel/schwer), bis 6 Spieler insgesamt, online mit Gastgeber. Kein Gastgeberwechsel: Verlässt der Gastgeber das Spiel, endet es.
- Zoff am Königshof: Bei der Rauferei wählt jeder Spieler selbst, welche Karte (Hand oder Auslage) er ablegt; Viviane wählt die zu kopierende Figur selbst (Computer zufällig).

## Asphalt & Strom (Aufbau- und Handelsspiel, 3–6 Spieler)
Neu: `public/asphalt.html`, `asphalt-core.js`, `asphalt-ai.js`. Geändert: `server.js`, `public/index.html`.
- Zufallsbrett (19 Felder, bei 5–6 Spielern 30), Rohstoffe Öl, Strom, Stahl, Beton, Daten; Highways, Stationen, Kraftwerke, Entwicklungskarten (Inspektion, Schnellbau, Patent, Marktmacht, Forschung), Längster Highway, Sicherheitsdienst, Stromausfall (Räuber), Häfen, Handel mit Bank und Mitspielern, Sonderbauphase ab 5 Spielern.
- Computergegner (eine Stärke). Kein Gastgeberwechsel. 
- **Seefahrt** (Schalter im Setup, Sieg bei 12 Punkten): Inselkarte. Fähren (🔩💾) verbinden Küsten und laufen nur auf Wasserkanten; Highways und Fähren wechseln nur an eigenen Gebäuden. Eine offene Fähre darf pro Zug einmal versetzt werden. Goldadern geben Rohstoffe nach Wahl. Neue Insel = +2 Punkte. Der Pirat (Meer-Feld beim Stromausfall) blockiert Fähren und erlaubt Klauen. Eigene Zufallsvariante, keine offiziellen Szenarien. Bots setzen Fähren, versetzen sie aber nicht und nutzen den Piraten nicht.
- Eigene Namen und Grafik; die Regelmechanik eines Aufbauspiels ist frei. Der Name Catan wird nirgends verwendet.

### Asphalt & Strom: Kampagne und Siegpunkte
- Einzelspieler-Kampagne mit 10 festen Karten, die nacheinander freigespielt werden (Fortschritt im Browser, `as_camp`). Schwierigkeit: leicht (Bots verpassen manchmal Bauzüge, setzen den Stromausfall zufällig), normal, hart (Bots spielen klüger: Stromausfall gegen den Führenden, keine 7-Karten-Falle; keine Regel- oder Kursvorteile).
- Siegpunkte im freien Spiel einstellbar (10 bis 20).
- Bots versetzen Fähren (selten) und nutzen den Piraten.

### Asphalt & Strom: Netzausbau (Etappe 1 der Erweiterung)
- Schalter im Setup. Eigene Variante, keine offizielle Regelübernahme.
- Kraftwerke liefern auf Öl-, Stahl- und Daten-Feldern 1 Rohstoff + 1 Ware (⛽ Treibstoff, ⚙️ Maschinen, 📜 Lizenzen) statt 2 Rohstoffe. Waren zählen für das 7er-Limit, Klauen, Handel und Bank.
- Ausbau in drei Bereichen (Verkehr ⛽, Technik ⚙️, Netz 📜), Stufe n kostet n Waren, braucht ein Kraftwerk. Ab Stufe 4: Großstation (+2) auf einem Kraftwerk; höhere Stufe nimmt sie dem Besitzer weg.
- Siegpunkte 13 (Seefahrt 14). Noch offen: Ritter und Barbaren (Etappe 2), Fortschrittskarten (Etappe 3).

### Asphalt & Strom: Netzausbau Etappe 2 (Wachen und Bedrohung)
- Ereigniswürfel (nur Netzausbau): bei 3 von 6 Seiten wächst die Bedrohung um 1; bei 7 folgt der Angriff. Die anderen 3 Seiten sind für die Fortschrittskarten (Etappe 3) reserviert und tun noch nichts.
- Angriff: Stärke = Zahl aller Kraftwerke (inkl. Großstationen). Abwehr = Summe der Stufen aller aktiven Wachen. Abwehr >= Stärke: abgewehrt, wer allein am meisten beiträgt, bekommt +1 Punkt (🎖). Sonst verlieren die Spieler mit dem geringsten Beitrag (nur mit einem Kraftwerk ohne Großstation) ihr schwächstes Kraftwerk (wird zur Station). Danach werden alle Wachen deaktiviert, die Bedrohung beginnt bei 0.
- Wachen: bauen 🔩🛢️ (Platz an eigenem Highway-Netz, max. 2 einfache), verstärken 🔩🛢️ (Stufe I–III, je Stufe max. 2, Stufe III braucht Technik 3), aktivieren 💾. Eine Wache blockiert den Bauplatz.
