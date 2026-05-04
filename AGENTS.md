# AGENTS.md - Kurzbriefing

## Projekt

**Flag Rush Racer** ist ein kleiner Browser-Arcade-Racer im Stil von Buggy Boy / OutRun.

Ziel: ein schnell spielbarer Canvas-2D-Prototyp mit Pseudo-3D-Strasse, Kurven, kleinen Huegeln, einem 2D-Auto, einsammelbaren Fahnen und Score.

Prioritaet: **Arcade-Gefuehl vor Simulation**. Halte alles klein, direkt, modular und gut lesbar.

## Technik

- Vanilla HTML, CSS, JavaScript
- Canvas 2D, keine schweren Libraries
- `requestAnimationFrame()` fuer die Game Loop
- Update-Logik und Rendering trennen
- Desktop zuerst, Mobile spaeter optional

## Empfohlene Struktur

```text
index.html
css/style.css
js/main.js
js/road.js
js/player.js
js/renderer.js
js/input.js
js/game.js
js/collectibles.js
js/ui.js
assets/images/
assets/audio/
```

Aktueller Stand: `main.js`, `road.js`, `renderer.js`, `player.js`, `input.js` und `collectibles.js` sind vorhanden. `game.js` und `ui.js` erst anlegen, wenn deren Verantwortung wirklich gebraucht wird.

## MVP

Der erste spielbare Stand muss enthalten:

- Canvas-Spiel startet im Browser
- Pseudo-3D-Strasse scrollt fluessig
- Gerade, Links-/Rechtskurven und kleine Huegel sind sichtbar
- Sanfte Steigungen und Gefaelle sind sichtbar; das Auto passt seine Hoehe an die nahe Fahrbahnhoehe an
- Auto ist links/rechts per Tastatur steuerbar
- Fahnen erscheinen auf der Strecke und geben beim Einsammeln Punkte
- HUD zeigt Score
- `menu`, `playing` und `gameover` funktionieren
- Game Over, wenn das Auto deutlich von der Strasse abkommt

Zunaechst nicht bauen: Gegner, Sound, Highscore, Mobile-Steuerung, mehrere Strecken, komplexe Physik.

## Aktuelle Design-Entscheidungen

- Seite schwarz, Spielflaeche/Canvas helles Himmelblau.
- HUD: weisse Score-Schrift oben links, ohne Rahmen und Hintergrund.
- Starttext: `Press Enter to Start`, weiss, ohne Rahmen/Hintergrund, blinkend.
- Hintergrund: hellblauer Himmel mit sehr hellem Verlauf, Sonne, zwei graue Bergebenen aus gleichseitigen Dreiecken; vorne dunkler und groesser als hinten.
- Berge duerfen nur sehr langsam parallaxen und sollen sich vor allem an der vorderen Fahrtrichtung/Kurvenrichtung orientieren. Die Parallax-Geschwindigkeit skaliert mit der Kurvenstaerke; hintere Berge bewegen sich deutlich langsamer als vordere Berge. Sie duerfen nicht wie ein permanent laufendes Band wirken.
- Strasse muss immer bis unter den unteren Canvas-Rand gezeichnet werden, damit bei Gefaellen kein Hintergrund durchblinkt.
- Road-Rendering nutzt getrennte Zeichenpaesse: erst Gras, dann Seitenstreifen, dann Fahrbahn, dann Mittelmarkierung. So darf kein Gras zwischen Segmenten durchblitzen.
- Segmentkanten werden beim vertikalen Overlap entlang der Kante extrapoliert, damit Fahrbahn- und Seitenstreifenraender glatt bleiben.
- Mittelmarkierung ist weiss und laeuft synchron mit dem restlichen Segment-/Streifenmuster.
- `renderer.js` trennt die Strassen-Span-Berechnung in klar benannte Helfer wie `createRoadSpan`, `createRoadSurfacePoints`, `createRumbleStripPoints` und `createLaneStripePoints`.
- Die Teststrecke enthaelt mehrere sanfte, aber deutlich sichtbare Steigungen und Gefaelle. Hoehen werden als Zielhoehen pro Abschnitt mit `smoothStep()` interpoliert, nicht als harte Spruenge.
- Das Auto wird mit `getRoadElevationAt()` vertikal an die aktuelle Fahrbahnhoehe gekoppelt.

## Kernregeln

- Nutze einfache Segmentdaten fuer die Strecke (`curve`, `elevation`, Farbe, Collectibles).
- Fahne = 100 Punkte.
- Kollision darf simpel sein: passendes Segment plus nahe horizontale Position.
- Render-Reihenfolge: Hintergrund, Landschaft, Strasse, Fahnen, Auto, HUD.
- Strecke, Rendering, Input, Player, Collectibles und UI getrennt halten.
- Platzhaltergrafiken sind fuer den MVP okay, solange Auto und Fahnen klar erkennbar sind.
- Das aktuelle Auto nutzt `assets/images/buggy.png` als Sprite mit Alpha. Keinen rechteckigen Overlay oder Hintergrund ueber die Sprite-Bounding-Box zeichnen.
- Beim Sprite-Rendering bleibt die Gameplay-Breite an `player.width` gekoppelt; die Render-Hoehe folgt dem nativen Seitenverhaeltnis des geladenen Sprites, damit ein Asset-Wechsel die sichtbare Breite nicht veraendert.
- Fahrgefuehl: Grundgeschwindigkeit im Game-State halten, Strecke per `roadPosition` bewegen, Kurven duerfen das Auto leicht seitlich druecken.
- Offroad vor Game Over erst als Effekt behandeln: leichter Speed-Drop, mehr Reibung und wackelndes Auto. Kein dunkles `fillRect()` ueber dem Auto verwenden.
- Aktuelle Road-Werte: `SEGMENT_LENGTH = 150`, `DRAW_DISTANCE = 450`, `game.baseSpeed = 5000`.
- Aktuelle Hoehenrange der Teststrecke liegt grob bei `-38` bis `+36`.

## Code-Verstaendlichkeit

Oberstes Ziel: Code muss auf den ersten Blick verstaendlich sein — durch Struktur und Naming, nicht durch Kommentare.

- Variablen- und Funktionsnamen muessen klar aussagen, wofuer sie stehen.
- Keine kryptischen Abkuerzungen wie `p`, `d`, `r`, `tmp`, wenn ein sprechender Name moeglich ist.
- Namen wie `roadPosition`, `visibleSegments`, `segmentPercent`, `roadHalfWidth`, `farDirectionOffset`, `nearDirectionOffset`, `collisionRadius` sind der gewuenschte Stil.
- Konstanten in `SCREAMING_SNAKE_CASE` benennen, damit sofort klar ist, dass es feste Werte sind (z.B. `SEGMENT_LENGTH`, `DRAW_DISTANCE`, `CURVE_FORCE`, `PLAYER_MAX_SPEED`).
- Modul-Verantwortlichkeiten strikt einhalten: `road.js` kennt nur Streckendaten, `renderer.js` zeichnet, `player.js` berechnet Spielerbewegung, `input.js` kapselt Tasteneingaben.
- Hilfsfunktionen verwenden, wenn dadurch Rendering- oder Bewegungslogik lesbarer wird.
- Jede Funktion hat genau eine klar umrissene Aufgabe. Bei mehr als ~25 Zeilen pruefen, ob sie aufgeteilt werden soll.
- Kommentare nur dort setzen, wo die Absicht sonst nicht sofort klar ist; besser zuerst Namen und Struktur verbessern.
- Keine clevere Kurzschreibweise, wenn eine explizite, gut lesbare Variante einfacher zu pruefen ist.

## Arbeitsweise

- Vor Aenderungen `SPEC.md`, `TODO.md` und relevante Dateien lesen.
- Kleine, pruefbare Schritte umsetzen.
- Bestehende Nutzerarbeit nicht ungefragt loeschen oder zuruecksetzen.
- Bei visuellen Aenderungen im Browser/Screenshot pruefen, dass Canvas, HUD und Text sauber wirken.
- Wegen ES-Modulen visuelle Pruefung ueber lokalen HTTP-Server machen, nicht per `file://`.
- Standardpruefung: `python3 -m http.server 4173`, dann Playwright Chromium Screenshot gegen `http://127.0.0.1:4173/index.html`.
- `TODO.md` aktualisieren, wenn groessere Punkte vollstaendig erledigt sind.
