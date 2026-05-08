# SPEC.md - Flag Rush Racer

## 1. Projektkern

**Arbeitstitel:** Flag Rush Racer
**Genre:** Arcade-Autoracer
**Plattform:** Browser, Desktop zuerst, Mobile später optional
**Technik:** Vanilla HTML, CSS, JavaScript, Canvas 2D, Bildassets

Flag Rush Racer ist ein kleiner Browser-Arcade-Racer im Stil von Buggy Boy und OutRun. Das Spiel soll leichtgewichtig, schnell spielbar, farbenfroh und zugänglich sein.

Priorität: **Arcade-Gefühl vor Simulation**. Die Technik und der Code sollen klein, direkt, modular und gut lesbar bleiben.

### Spielziel
- Möglichst lange auf der Strecke fahren
- Fahnen einsammeln
- Punkte erzielen
- Nicht zu weit von der Straße abkommen
- Ein flüssiges, schnelles Arcade-Fahrgefühl erleben

### Kurzfassung

Das Spiel nutzt eine **Pseudo-3D-Straße** mit Geraden, Kurven, sanften Hügeln, Steigungen und Gefällen. Der Spieler steuert ein **2D-Fahrzeug** horizontal über die Straße. Fahnen liegen auf der Strecke, können eingesammelt werden und erhöhen den Score.

---

## 2. Aktueller Stand

### Gameplay
- Canvas-Spiel startet im Browser.
- `menu`, `playing`, `paused` und `gameover` existieren.
- Starttext: `Press Enter to Start`
- Score-HUD: `Score 000000`
- Fahne = 100 Punkte.
- Fahnen werden perspektivisch gerendert, eingesammelt, deaktiviert und gezählt.
- Game Over wird ausgelöst, wenn das Auto zu lange deutlich außerhalb der Fahrbahn bleibt.

### Steuerung
- Links/Rechts: Pfeiltasten links/rechts oder `A` / `D`
- Beschleunigen/Bremsen: Pfeiltasten hoch/runter oder `W` / `S`
- Direkte Arcade-Bewegung mit leichter seitlicher Geschwindigkeit
- Kurven drücken das Fahrzeug sanft seitlich.
- Offroad verursacht zuerst Speed-Drop, zusätzliche Reibung und Shake.

### Strecke
- Segmentbasierte Pseudo-3D-Straße
- Gerade Abschnitte
- Linkskurven und Rechtskurven
- Mehrere sanfte, deutlich sichtbare Steigungen und Gefälle
- Wiederholbare Endlosrunde über `roadPosition % TRACK_LENGTH`
- Aktuelle Höhenrange der Teststrecke: ungefähr `-38` bis `+36`
- Das Auto folgt vertikal der nahen Fahrbahnhöhe über `getRoadElevationAt()`.

### Grafik
- Seite schwarz
- Canvas / Spielfläche helles Himmelblau
- Heller Himmelverlauf
- Sonne
- Zwei graue Parallax-Bergebenen aus gleichseitigen Dreiecken
- Hintere Berge heller und langsamer, vordere Berge dunkler und größer
- Berge orientieren sich langsam an Fahrtrichtung/Kurvenrichtung und dürfen nicht wie ein laufendes Band wirken.
- HUD und Starttext sind weiß, ohne Rahmen und ohne Hintergrund.
- Aktuelles Auto: `assets/images/buggy.png` mit Alpha
- `renderer.js` rendert `assets/images/buggy.png` mit konstanter Gameplay-Breite; die Höhe folgt dem nativen Sprite-Seitenverhältnis, damit ein Sprite-Wechsel die sichtbare Breite nicht verändert.
- Canvas-Fallback für das Auto, falls das Sprite noch nicht geladen ist
- Kein rechteckiger Overlay oder Hintergrund über die Sprite-Bounding-Box zeichnen.

---

## 3. Technik und Struktur

### Stack
- Vanilla HTML, CSS, JavaScript
- ES-Module
- Canvas 2D
- `requestAnimationFrame()` für die Game Loop
- Update-Logik und Rendering getrennt halten
- Keine schweren Libraries

### Aktuelle Projektstruktur

```text
index.html
css/style.css
js/main.js
js/road.js
js/player.js
js/renderer.js
js/input.js
js/collectibles.js
assets/images/
assets/audio/
```

### Optionale spätere Struktur

```text
js/game.js
js/ui.js
assets/images/car_left.png
assets/images/car_right.png
assets/images/flag.png
assets/images/bg_sky.png
assets/images/bg_hills.png
```

`game.js` und `ui.js` erst anlegen, wenn deren Verantwortung wirklich gebraucht wird.

### Modulgrenzen

#### `index.html`
- Canvas oder Haupt-Spielbereich definieren
- UI-Container für Punkte, Startscreen und Game Over
- JavaScript-Module einbinden

#### `css/style.css`
- Seitenlayout
- Zentrierung des Spiels
- HUD-/Overlay-Stile
- Hintergrundfarben
- Optionale CRT-/Arcade-Effekte

#### `main.js`
- Einstiegspunkt
- Kleiner Game-State
- Game Loop
- State-Transitions
- Reset / Start / Pause / Game Over
- UI-Sync

#### `road.js`
- Streckendaten
- Segmentdaten
- Positionsnormalisierung
- Sichtbare Segmente
- Kurven- und Höhen-Lookup

#### `renderer.js`
- Hintergrund zeichnen
- Straße projizieren und zeichnen
- Fahnen zeichnen
- Player-Sprite zeichnen
- HUD-Zeichnung nur, falls sie später vom DOM wegwandert

#### `player.js`
- Spielerposition
- Seitliche Bewegung
- Lenkung
- Offroad-State
- Kollisionsradius

#### `input.js`
- Tastaturzustand kapseln
- Später leicht auf Touch oder Gamepad erweiterbar

#### `collectibles.js`
- Flaggenlayout
- Reset
- Kollisionsprüfung
- Punktevergabe
- Einsammeln / Deaktivieren

---

## 4. Kernsysteme

### 4.1 Road-System

Die Straße basiert auf einfachen Segmentdaten.

```js
{
  index: 0,
  curve: 0.2,
  elevation: 10,
  color: 0
}
```

Jedes Segment kann enthalten:
- `curve`: Stärke und Richtung der Kurve
- `elevation`: Höhe / Steigung
- `color`: Farbvariation für Fahrbahn, Rand oder Gras
- optional später `length` oder weitere Streckendaten

Anforderungen:
- Mehrere Segmente bilden Abschnitte.
- Abschnitte bilden den gesamten Kurs.
- Streckenskripte sollen einfach lesbar bleiben, z. B. gerade, Kurve, Hügel hoch, Hügel runter.
- Neue Level oder Layouts sollen durch einfache Zahlenwerte definierbar sein.

Aktuelle Konstanten:

```js
{
  SEGMENT_LENGTH: 150,
  DRAW_DISTANCE: 450
}
```

Road- und Höhenregeln:
- Höhenabschnitte interpolieren Zielhöhen mit `smoothStep()`.
- Keine abrupten Höhensprünge.
- Die nahe Straßenkante wird bis unter den unteren Canvas-Rand projiziert, damit bei Gefällen kein Hintergrund durchscheint.
- Segmentkanten werden beim vertikalen Overlap entlang der tatsächlichen Kantenlinie extrapoliert, damit Fahrbahn- und Seitenstreifenränder glatt bleiben.

### 4.2 Kamera und Fortschritt

Die Spielwelt bewegt sich scheinbar nach vorne, indem `roadPosition` entlang der Segmente fortschreitet.

Anforderungen:
- Fortlaufende Vorwärtsbewegung
- Sauberer Übergang zwischen Segmenten
- Endlosschleife oder Rundkurs möglich

MVP-Entscheidung:
- Wiederholbare Endlosstrecke mit Segmentmustern
- `roadPosition` läuft modulo `TRACK_LENGTH`.
- `game.baseSpeed` definiert die Grundgeschwindigkeit.
- `game.speed` bewegt `roadPosition` pro Frame.
- Offroad reduziert die effektive Geschwindigkeit leicht.
- Kurven werden über die aktuelle Segmentkurve auf das Fahrzeug übertragen.

Aktuelle Werte:

```js
{
  gameBaseSpeed: 5000,
  SEGMENT_LENGTH: 150,
  DRAW_DISTANCE: 450
}
```

### 4.3 Spielerbewegung

Player-State:

```js
{
  x: 0,
  speedX: 0,
  steering: 0,
  isOffroad: false,
  width: 102,
  height: 79,
  collisionRadius: 0.13
}
```

Verhalten:
- Das Fahrzeug startet bei `x = 0` in der Straßenmitte.
- `x` ist eine relative Straßenposition: `0` Mitte, `-1` linker Rand, `1` rechter Rand.
- Das Fahrzeug bleibt horizontal auf der Bildschirmmitte; `x` verschiebt die Straße perspektivisch unter dem Auto.
- Für Offroad darf `x` leicht über den Rand hinaus, das Fahrzeug bleibt aber sichtbar.
- Links/Rechts steuert horizontal.
- Kurven drücken das Auto dezent seitlich.
- Das Auto folgt visuell der nahen Fahrbahnhöhe.
- Optional später: stärkere Drift, Sprite-Varianten für Links-/Rechtslenken, Boost oder Sprungmechanik.

Aktuelle Bewegungskonstanten aus `player.js` und `main.js`:

```js
{
  baseSpeed: 5000,
  offroadSpeedFactor: 0.82,
  PLAYER_ACCELERATION: 7.2,
  PLAYER_FRICTION: 9.5,
  PLAYER_MAX_SPEED: 2.6,
  PLAYER_LIMIT: 1.18,
  OFFROAD_FRICTION_BONUS: 5.5,
  CURVE_FORCE: 0.34
}
```

### 4.4 Sammelobjekte

Fahnen sind Objekte auf Fahrbahnsegmenten.

```js
{
  type: "flag",
  segmentIndex: 42,
  roadX: -0.3,
  points: 100,
  collected: false
}
```

Eigenschaften:
- Segment-Zuordnung
- Seitenposition auf der Straße
- Punktewert
- Status: aktiv / eingesammelt

Anforderungen:
- Fahnen erscheinen perspektivisch korrekt auf der Straße.
- Kollision mit dem Auto wird erkannt.
- Nach Einsammeln werden Punkte erhöht.
- Danach wird die Fahne deaktiviert oder entfernt.
- Standardwert: **1 Fahne = 100 Punkte**

### 4.5 Kollisionslogik

Für den MVP reicht eine einfache Kollision:
- Prüfen, ob Auto und Fahne im gleichen relevanten Straßenbereich sind.
- Prüfen, ob die horizontale Position nahe genug ist.

Später erweiterbar:
- Genauere Bounding-Box-Kollision
- Hindernisse
- Gegnerfahrzeuge

### 4.6 Spielzustände

Pflichtzustände:
- `menu`
- `playing`
- `gameover`

Aktuell zusätzlich:
- `paused`

Verhalten:
- `menu`: Startbildschirm, wartet auf Eingabe
- `playing`: normales Gameplay
- `paused`: pausiert, kann fortgesetzt werden
- `gameover`: Spiel ist beendet, Neustart möglich

### 4.7 Fail-State

MVP-Entscheidung:
- Das Spiel endet, wenn der Spieler zu weit von der Straße abkommt.
- Vor Game Over wirkt Offroad zunächst als Effekt.

Offroad-Feedback:
- leichter Speed-Drop
- zusätzliche Reibung
- wackelndes Auto
- kein dunkles `fillRect()` über dem Auto

Alternative für später:
- Spiel läuft mit Strafpunkten oder stärkerer Verlangsamung weiter.

---

## 5. Rendering und UI

### 5.1 Perspektive

Die Fahrbahn wird als Pseudo-3D-Road-Engine dargestellt:
- Straßensegmente werden von hinten nach vorne projiziert.
- Nahe Segmente erscheinen größer.
- Kurven entstehen durch seitliche Verschiebung der Segmente.
- Hügel entstehen durch vertikale Verschiebung der Segmentprojektion.

### 5.2 Render-Reihenfolge

Pro Frame:

1. Himmel / Hintergrund
2. Ferne Landschaft
3. Fahrbahnsegmente
4. Streckenobjekte / Fahnen
5. Spielerfahrzeug
6. HUD / Punkteanzeige

### 5.3 Road-Rendering

Aktuelle Regeln:
- Straße wird als Segment-Trapeze von fern nach nah gezeichnet.
- Road-Rendering nutzt getrennte Zeichenpässe:
  - Grasbänder
  - Seitenstreifen / Rumble Strips
  - Fahrbahnflächen
  - Mittelmarkierung
- Durch die getrennten Zeichenpässe darf kein Gras zwischen Fahrbahnsegmenten durchblitzen.
- Die Mittelmarkierung ist weiß und läuft synchron mit dem Segment-/Streifenmuster.
- Die Mittelmarkierung nutzt keine eigene unabhängige Dash-Phase mehr.
- Die Straßen-Span-Berechnung ist in klar benannte Helfer getrennt:
  - `createRoadSpan`
  - `createRoadSurfacePoints`
  - `createRumbleStripPoints`
  - `createLaneStripePoints`

### 5.4 Hintergrund

Aktuelle Stilentscheidung:
- Heller Himmelverlauf
- Sonne
- Zwei graue Bergebenen aus gleichseitigen Dreiecken
- Vordere Berge dunkler und größer
- Hintere Berge heller und langsamer
- Berge parallaxen nur sehr langsam.
- Die Parallax-Geschwindigkeit skaliert mit der Kurvenstärke.
- Berge orientieren sich zusätzlich seitlich an der vorderen Fahrtrichtung/Kurvenrichtung.
- Berge dürfen nicht wie ein permanent laufendes Band wirken.

### 5.5 Fahrzeugdarstellung

- 2D-Sprite vor der Fahrbahn
- Aktuelles Sprite: `assets/images/buggy.png`
- Die Breite des Autos bleibt beim Rendern an `player.width` gekoppelt; die Höhe wird aus dem geladenen Sprite-Seitenverhältnis abgeleitet.
- Das Sprite nutzt Alpha.
- Kein rechteckiger Overlay oder Hintergrund über der Sprite-Bounding-Box.
- Canvas-Fallback bleibt erlaubt, solange Auto klar erkennbar ist.
- Auto bleibt grundsätzlich im unteren Bildschirmbereich.
- Bewegung links/rechts verschiebt die X-Position.
- Vertikale Position folgt der nahen Fahrbahnhöhe.

### 5.6 UI / HUD

Mindestbestandteile:
- Punktestand
- Start-Hinweis
- Game-Over-Text oder Neustart-Hinweis
- Optional Geschwindigkeitsanzeige

Aktueller MVP-HUD:
- Oben links: `Score 000000`, weiß, ohne Rahmen und Hintergrund
- Start: `Press Enter to Start`, weiß, blinkend, ohne Rahmen und Hintergrund
- Game Over: `Game Over - Press Enter to Restart`
- Pause: `Paused - Press Escape to Resume`
- Kurze Sammelanzeige, z. B. `+100`

### 5.7 Rendering-Anforderungen

- Flüssige Darstellung mit `requestAnimationFrame`
- Ziel: 60 FPS
- Akzeptabel: 30+ FPS
- Canvas 2D ist die bevorzugte Technik, weil sie für Pseudo-3D-Straße und Sprites ausreichend performant und einfacher als WebGL ist.

---

## 6. MVP-Umfang

Der MVP soll klein, schnell umsetzbar und spielbar sein.

### Muss enthalten
- Browser-Spiel mit HTML/CSS/JS
- Canvas-basierte Darstellung
- Pseudo-3D-Straße
- Gerade, linke und rechte Kurven
- Kleine Hügel, Steigungen und Gefälle
- 2D-Auto als klares Sprite mit Canvas-Fallback
- Steuerung links/rechts
- Fahnen zum Einsammeln
- Punktesystem
- Startscreen
- Game Over oder klarer Fail-State

### Darf zunächst fehlen
- Gegnerfahrzeuge
- Sound
- Mehrere Strecken
- Highscore-Speicherung
- Mobile-Steuerung
- Partikeleffekte
- komplexe Physik

### Akzeptanzkriterien

Das Projekt gilt als erfolgreich, wenn:
- das Spiel im Browser startet,
- die Straße räumlich wirkt,
- Kurven und kleine Hügel sichtbar sind,
- das Auto nach links und rechts steuerbar ist,
- Fahnen eingesammelt werden können,
- Punkte korrekt gezählt werden,
- das Spiel einen klaren Anfang und ein klares Ende hat.

---

## 7. Balancing

### Anfangswerte
- Fahne: 100 Punkte
- Moderate Vorwärtsgeschwindigkeit
- Kurven zunächst eher sanft
- Hügel und Gefälle sichtbar, aber lesbar

### Ziel
- Das Spiel soll sofort Spaß machen.
- Schwierigkeit soll nicht frustrierend hart sein.
- Arcade-Gefühl ist wichtiger als realistische Physik.

---

## 8. Nicht-funktionale Anforderungen

### Performance
- Flüssiges Spielgefühl
- Ziel 60 FPS auf normalem Desktop-Browser
- Keine schweren Libraries

### Wartbarkeit
- Klare Modultrennung
- Streckendefinition getrennt von Renderlogik
- Update-Logik getrennt vom Rendering
- Code muss auf den ersten Blick verständlich sein, durch Struktur und Naming statt durch viele Kommentare.
- Variablen und Funktionen müssen klar aussagen, wofür sie stehen.
- Keine kryptischen Kurzvariablen wie `p`, `d`, `r` oder `tmp`, wenn ein sprechender Name möglich ist.
- Bevorzugte Namensform:
  - `roadPosition`
  - `visibleSegments`
  - `segmentPercent`
  - `roadHalfWidth`
  - `farDirectionOffset`
  - `nearDirectionOffset`
  - `collisionRadius`
- Konstanten in `SCREAMING_SNAKE_CASE`, z. B. `SEGMENT_LENGTH`, `DRAW_DISTANCE`, `CURVE_FORCE`, `PLAYER_MAX_SPEED`.
- Kleine Hilfsfunktionen sind erwünscht, wenn sie Rendering- oder Bewegungslogik lesbarer machen.
- Jede Funktion hat genau eine klar umrissene Aufgabe.
- Bei mehr als etwa 25 Zeilen prüfen, ob eine Aufteilung sinnvoll ist.
- Kommentare nur setzen, wenn die Absicht sonst nicht sofort klar ist.
- Keine clevere Kurzschreibweise, wenn expliziter Code einfacher zu prüfen ist.

### Erweiterbarkeit

Das Projekt soll leicht ausbaubar sein für:
- Gegnerfahrzeuge
- weitere Collectibles
- Boost-Pads
- unterschiedliche Level-Themes
- Highscore-System
- Touch-Steuerung
- mehrere Fahrzeug-Sprites
- Streckenhintergründe je Thema

---

## 9. Audio

Audio ist optional für den MVP und eher Phase 2.

Mögliche Sounds:
- Fahne eingesammelt
- Motorloop
- Game Over
- UI-Klick / Startsound

Später:
- Hintergrundmusik
- Fahrgeräusch
- Sound ein-/ausschaltbar

---

## 10. Roadmap

### Milestone 1 - Grundgerüst
- HTML-Seite mit Canvas
- Game Loop
- Eingabe links/rechts
- Auto-Sprite sichtbar

### Milestone 2 - Straße
- Pseudo-3D-Segmente rendern
- Gerade Strecke darstellen
- Kamera/Fortschritt integrieren

### Milestone 3 - Kurven und Hügel
- Segmentkurven
- Kleine Steigungen/Gefälle
- Lesbarkeit tunen

### Milestone 4 - Gameplay
- Fahnen platzieren
- Kollisionen
- Punkte vergeben

### Milestone 5 - Spielzustände und Polish
- Menu / Startscreen
- Game Over
- HUD
- Feintuning von Geschwindigkeit und Steuerung

### Erweiterungen nach MVP
- Gegnerfahrzeuge
- Mehrere Fahrzeug-Sprites
- Boost oder Sprungmechanik
- Zeitlimit statt Game Over
- Highscore in `localStorage`
- Streckenhintergründe je Thema
- Sound und Musik
- Mobile Buttons / Touch-Steuerung
- Titelbildschirm im Retro-Look

---

## 11. Arbeitsweise

- Vor Änderungen `SPEC.md`, `TODO.md` und relevante Dateien lesen.
- Kleine, prüfbare Schritte umsetzen.
- Bestehende Nutzerarbeit nicht ungefragt löschen oder zurücksetzen.
- Bei visuellen Änderungen im Browser oder per Screenshot prüfen.
- Wegen ES-Modulen lokale HTTP-Prüfung nutzen, nicht `file://`.
- Standardprüfung: `python3 -m http.server 4173`, dann Playwright-Screenshot gegen `http://127.0.0.1:4173/index.html`.
- `TODO.md` nur aktualisieren, wenn größere Punkte vollständig erledigt sind.
