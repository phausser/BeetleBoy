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
js/game.js
js/road.js
js/player.js
js/collectibles.js
js/renderer.js
js/input.js
js/ui.js
assets/images/
assets/audio/
```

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

## Kernregeln

- Nutze einfache Segmentdaten fuer die Strecke (`curve`, `hill`, Farbe, Collectibles).
- Fahne = 100 Punkte.
- Kollision darf simpel sein: passendes Segment plus nahe horizontale Position.
- Render-Reihenfolge: Hintergrund, Landschaft, Strasse, Fahnen, Auto, HUD.
- Strecke, Rendering, Input, Player, Collectibles und UI getrennt halten.
- Platzhaltergrafiken sind fuer den MVP okay, solange Auto und Fahnen klar erkennbar sind.

## Arbeitsweise

- Vor Aenderungen `SPEC.md`, `TODO.md` und relevante Dateien lesen.
- Kleine, pruefbare Schritte umsetzen.
- Bestehende Nutzerarbeit nicht ungefragt loeschen oder zuruecksetzen.
- Bei visuellen Aenderungen im Browser/Screenshot pruefen, dass Canvas, HUD und Text sauber wirken.
- `TODO.md` aktualisieren, wenn groessere Punkte vollstaendig erledigt sind.
