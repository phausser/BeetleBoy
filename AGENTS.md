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

Aktueller Stand: `main.js`, `road.js`, `renderer.js`, `player.js` und `input.js` sind vorhanden. `game.js`, `collectibles.js` und `ui.js` erst anlegen, wenn deren Verantwortung wirklich gebraucht wird.

## MVP

Der erste spielbare Stand muss enthalten:

- Canvas-Spiel startet im Browser
- Pseudo-3D-Strasse scrollt fluessig
- Gerade, Links-/Rechtskurven und kleine Huegel sind sichtbar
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
- Hintergrund: hellblauer Himmel, Sonne, zwei graue Parallax-Bergebenen aus gleichseitigen Dreiecken; vorne dunkler und groesser als hinten.
- Strasse muss immer bis unter den unteren Canvas-Rand gezeichnet werden, damit bei Gefaellen kein Hintergrund durchblinkt.
- Mittelmarkierung muss an der Streckenposition haengen, nicht am sichtbaren Render-Index, damit sie sauber scrollt.

## Kernregeln

- Nutze einfache Segmentdaten fuer die Strecke (`curve`, `elevation`, Farbe, Collectibles).
- Fahne = 100 Punkte.
- Kollision darf simpel sein: passendes Segment plus nahe horizontale Position.
- Render-Reihenfolge: Hintergrund, Landschaft, Strasse, Fahnen, Auto, HUD.
- Strecke, Rendering, Input, Player, Collectibles und UI getrennt halten.
- Platzhaltergrafiken sind fuer den MVP okay, solange Auto und Fahnen klar erkennbar sind.
- Fahrgefuehl: Grundgeschwindigkeit im Game-State halten, Strecke per `roadPosition` bewegen, Kurven duerfen das Auto leicht seitlich druecken.
- Offroad vor Game Over erst als Effekt behandeln: leichter Speed-Drop, mehr Reibung, dunkleres/wackelndes Auto.

## Arbeitsweise

- Vor Aenderungen `SPEC.md`, `TODO.md` und relevante Dateien lesen.
- Kleine, pruefbare Schritte umsetzen.
- Bestehende Nutzerarbeit nicht ungefragt loeschen oder zuruecksetzen.
- Bei visuellen Aenderungen im Browser/Screenshot pruefen, dass Canvas, HUD und Text sauber wirken.
- Wegen ES-Modulen visuelle Pruefung ueber lokalen HTTP-Server machen, nicht per `file://`.
- Standardpruefung: `python3 -m http.server 4173`, dann Playwright Chromium Screenshot gegen `http://127.0.0.1:4173/index.html`.
- `TODO.md` aktualisieren, wenn groessere Punkte vollstaendig erledigt sind.
