# SPEC.md — Fun Autoracer im Stil von Buggy Boy / OutRun

## 1. Projektübersicht

**Arbeitstitel:** Flag Rush Racer  
**Genre:** Arcade-Autoracer  
**Plattform:** Browser (Desktop, optional Mobile später)  
**Technologien:** HTML, CSS, JavaScript, Bilder/Sprites

Ziel ist ein leichtgewichtiges, spaßiges Arcade-Rennspiel im Browser. Der visuelle Stil orientiert sich an klassischen Fun-Racern wie **Buggy Boy** oder **OutRun**: farbenfroh, schnell, zugänglich und mit deutlichem Arcade-Gefühl.

Die Straße wird als **Pseudo-3D-Fahrbahn** dargestellt. Sie verläuft nach vorne in die Tiefe, enthält **Links- und Rechtskurven** sowie **kleine Steigungen/Gefälle**. Das Fahrzeug des Spielers ist ein **2D-Sprite**, das horizontal gesteuert wird. Auf der Strecke liegen **kleine Fahnen**, die eingesammelt werden können und Punkte geben.

---

## 2. Spielziel

Der Spieler fährt möglichst lange auf der Strecke, sammelt Fahnen ein und erzielt einen hohen Punktestand.

### Kernziel des Spielers
- Fahnen einsammeln
- Nicht von der Straße abkommen
- Möglichst viele Punkte erreichen
- Ein flüssiges, schnelles Arcade-Fahrgefühl erleben

---

## 3. Gameplay-Kern

### 3.1 Spielersteuerung
Der Spieler steuert das Auto nur auf der **horizontalen Achse**:
- **Links** bewegen
- **Rechts** bewegen

Optionale Erweiterungen später:
- Beschleunigen
- Bremsen
- Turbo / Boost

### 3.2 Punkte sammeln
Auf der Straße liegen Fahnen als Sammelobjekte.
- Beim Berühren einer Fahne erhält der Spieler Punkte.
- Die Fahne verschwindet nach dem Einsammeln.
- Optional: kleiner Sound- oder Partikeleffekt.

### 3.3 Strecke
Die Strecke scrollt kontinuierlich auf den Spieler zu.
Sie enthält:
- Gerade Abschnitte
- Linkskurven
- Rechtskurven
- Kleine Hügel / Steigungen / Gefälle

Die Strecke soll lebendig wirken, ohne physikalisch realistisch sein zu müssen. Priorität hat **Arcade-Feeling statt Simulation**.

---

## 4. Visuelle und technische Zielrichtung

### 4.1 Perspektive
Die Fahrbahn wird in einer **Pseudo-3D-Road-Engine** dargestellt:
- Straßen-Segmente werden von hinten nach vorne projiziert.
- Segmente näher an der Kamera erscheinen größer.
- Kurven entstehen durch seitliche Verschiebung der Segmente.
- Hügel entstehen durch vertikale Verschiebung der Segmentprojektion.

### 4.2 Fahrzeugdarstellung
Das Fahrzeug ist ein **2D-Sprite**, das vor der Fahrbahn gerendert wird.
- Das Auto bleibt grundsätzlich im unteren Bildschirmbereich.
- Bewegung nach links/rechts verschiebt die X-Position.
- Optional können leichte Sprite-Varianten für Links-/Rechtslenken genutzt werden.

### 4.3 Art-Stil
Empfohlener Stil:
- Kräftige Farben
- Klar erkennbare Sprites
- Lesbare UI
- Arcade-Look statt Realismus

Assets:
- Auto-Sprite
- Fahnen-Sprite
- Hintergrund (z. B. Himmel, Berge, Sonne)
- Straßendetails optional (Randmarkierungen, Gras, Schilder)

---

## 5. Technische Architektur

## 5.1 Empfohlene Projektstruktur

```text
/project-root
  index.html
  /css
    style.css
  /js
    main.js
    game.js
    road.js
    player.js
    collectibles.js
    renderer.js
    input.js
    ui.js
  /assets
    /images
      car.png
      car_left.png
      car_right.png
      flag.png
      bg_sky.png
      bg_hills.png
```

### 5.2 Verantwortlichkeiten der Dateien

#### `index.html`
- Canvas oder Haupt-Spielbereich definieren
- UI-Container für Punkte / Startscreen / Game Over
- JavaScript-Module einbinden

#### `style.css`
- Seitenlayout
- Zentrierung des Spiels
- HUD/Overlay-Stile
- Hintergrundfarben und optionale CRT/Arcade-Effekte

#### `main.js`
- Einstiegspunkt
- Initialisierung des Spiels
- Start der Game Loop

#### `game.js`
- Game State verwalten
- Update- und Render-Ablauf koordinieren
- Reset / Start / Pause / Game Over steuern

#### `road.js`
- Streckensegmente definieren
- Kurven und Hügel verwalten
- Segmentdaten für Rendering bereitstellen

#### `player.js`
- Position des Fahrzeugs
- Eingaben verarbeiten
- Kollisionen vorbereiten

#### `collectibles.js`
- Fahnen erzeugen
- Positionen verwalten
- Einsammeln erkennen
- Punktevergabe auslösen

#### `renderer.js`
- Fahrbahn zeichnen
- Hintergrund zeichnen
- Sprites zeichnen
- HUD zeichnen oder an UI-Modul delegieren

#### `input.js`
- Tastatur-Input kapseln
- Später leicht auf Touch / Gamepad erweiterbar

#### `ui.js`
- Punkteanzeige
- Startscreen
- Game-Over-Anzeige

---

## 6. Kernsysteme

## 6.1 Road-System
Die Straße basiert auf Segmenten.

Jedes Segment kann Eigenschaften haben wie:
- `curve`: Stärke der Kurve
- `hill`: Höhe / Steigung
- `length`: Länge des Abschnitts
- `color`: Farbvariation für Fahrbahn oder Rand

### Anforderungen
- Segmentbasierte Datenstruktur
- Mehrere Segmente bilden Abschnitte
- Abschnitte bilden den gesamten Kurs
- Support für einfache Streckenskripte wie:
  - 20 Segmente gerade
  - 30 Segmente leichte Rechtskurve
  - 15 Segmente Hügel hoch
  - 20 Segmente Hügel runter

### Ziel
Die Strecke soll mit einfachen Zahlenwerten definierbar sein, damit neue Level/Layouts leicht gebaut werden können.

---

## 6.2 Spielerbewegung
Der Spieler hat mindestens folgende Zustände:
- horizontale Position auf der Fahrbahn
- Geschwindigkeit der seitlichen Bewegung
- aktives Sprite / Richtung

### Anforderungen
- Reaktion auf Pfeiltasten oder `A` / `D`
- Weiche, direkte Steuerung
- Begrenzung nach links und rechts
- Optional leichte Drift-/Trägheitswirkung

### MVP-Verhalten
- Links/Rechts-Tasten bewegen das Auto sofort
- Das Fahrzeug darf nicht unendlich aus dem sichtbaren Bereich fahren

---

## 6.3 Sammelobjekte (Fahnen)
Fahnen sind Objekte, die auf Fahrbahnsegmenten platziert werden.

### Eigenschaften
- Segment-Zuordnung
- Seitenposition auf der Straße
- Punktewert
- Status: aktiv / eingesammelt

### Anforderungen
- Fahnen erscheinen perspektivisch korrekt auf der Straße
- Kollision mit dem Auto wird erkannt
- Nach Einsammeln:
  - Punkte erhöhen
  - Fahne deaktivieren oder entfernen

### Standardwert
- **1 Fahne = 100 Punkte**

---

## 6.4 Kollisionslogik
Für den MVP reicht eine vereinfachte Kollision:
- Prüfen, ob sich Auto und Fahne im gleichen relevanten Straßenbereich befinden
- Prüfen, ob die horizontale Position nahe genug ist

### Später erweiterbar
- Genauere Bounding-Box-Kollision
- Hindernisse
- Gegnerfahrzeuge

---

## 6.5 Kamera und Fortschritt
Die Spielwelt bewegt sich scheinbar nach vorne, indem die Kamera entlang der Segmente fortschreitet.

### Anforderungen
- Fortlaufende Vorwärtsbewegung
- Endlosschleife oder Rundkurs möglich
- Sauberer Übergang zwischen Segmenten

### Entscheidung für MVP
**Empfohlen:** Endlosstrecke mit wiederverwendbaren Segmentmustern  
Das ist einfacher umzusetzen als ein komplexer Rundkurs.

---

## 7. Rendering

## 7.1 Render-Reihenfolge
Empfohlene Zeichenreihenfolge pro Frame:
1. Himmel / Hintergrund
2. Ferne Landschaft
3. Fahrbahnsegmente
4. Streckenobjekte / Fahnen
5. Spielerfahrzeug
6. HUD / Punkteanzeige

## 7.2 Rendering-Anforderungen
- Flüssige Darstellung mit `requestAnimationFrame`
- Ziel: **60 FPS**, akzeptabel: **30+ FPS**
- Keine schweren Libraries notwendig

## 7.3 Technische Empfehlung
**Canvas 2D** ist für dieses Projekt die beste Wahl.

Begründung:
- Gut geeignet für Arcade-Rendering
- Einfacher als WebGL
- Genug Leistung für Pseudo-3D-Straße und Sprites

---

## 8. UI / HUD

### Mindestbestandteile
- Punktestand
- Optional Geschwindigkeitsanzeige
- Start-Hinweis
- Game-Over-Text oder Neustart-Hinweis

### MVP-HUD
- Oben links: `Score: 000000`
- Mitte beim Start: `Press Enter to Start`
- Nach Game Over: `Game Over - Press Enter`

---

## 9. Spielzustände

Das Spiel soll mindestens diese States haben:
- `menu`
- `playing`
- `gameover`
- optional `paused`

### Verhalten
- **menu**: Startbildschirm, wartet auf Eingabe
- **playing**: normales Gameplay
- **gameover**: Spiel ist beendet, Neustart möglich

---

## 10. Audio (optional für MVP, empfohlen für Phase 2)

Mögliche Sounds:
- Fahne eingesammelt
- Motorloop
- Game Over
- UI-Klick / Startsound

Für den ersten funktionierenden Prototyp kann Audio noch fehlen.

---

## 11. MVP-Umfang

Der MVP soll **klein, schnell umsetzbar und spielbar** sein.

### Muss enthalten
- Browser-Spiel mit HTML/CSS/JS
- Canvas-basierte Darstellung
- Pseudo-3D-Straße
- Linke und rechte Kurven
- Kleine Hügel/Steigungen
- 2D-Auto-Sprite
- Steuerung links/rechts
- Fahnen zum Einsammeln
- Punktesystem
- Startscreen
- Game-Over oder Fail-State

### Darf zunächst fehlen
- Gegnerfahrzeuge
- Sound
- Mehrere Strecken
- Highscore-Speicherung
- Mobile-Steuerung
- Partikeleffekte
- komplexe Physik

---

## 12. Fail-State / Spielende

Für den MVP wird ein einfacher Fehlerzustand empfohlen.

### Option A (empfohlen)
Spiel endet, wenn der Spieler zu weit von der Straße abkommt.

### Option B
Spiel läuft mit Strafpunkten oder Verlangsamung weiter.

### Entscheidung für MVP
**Empfohlen:** Wenn das Fahrzeug die Fahrbahn deutlich verlässt, wird ein `gameover` ausgelöst.  
Das ist technisch einfach und für den Start klar verständlich.

---

## 13. Balancing

### Anfangswerte
- Fahne: 100 Punkte
- Moderate Vorwärtsgeschwindigkeit
- Kurven zunächst eher sanft
- Hügel nur leicht, damit die Strecke lesbar bleibt

### Ziel
Das Spiel soll sofort Spaß machen und nicht frustrierend schwer sein.

---

## 14. Nicht-funktionale Anforderungen

### Performance
- Flüssiges Spielgefühl
- Ziel 60 FPS auf normalem Desktop-Browser

### Wartbarkeit
- Saubere Modultrennung
- Verständliche Variablennamen
- Streckendefinition getrennt von Renderlogik

### Erweiterbarkeit
Das Projekt soll leicht ausbaubar sein für:
- Gegnerfahrzeuge
- weitere Collectibles
- Boost-Pads
- unterschiedliche Level-Themes
- Highscore-System
- Touch-Steuerung

---

## 15. Beispiel-Datenmodell

## 15.1 Road Segment

```js
{
  index: 0,
  curve: 0.2,
  hill: 10,
  worldY: 0,
  color: "light",
  collectibles: []
}
```

## 15.2 Player

```js
{
  x: 0,
  laneOffset: 0,
  moveSpeed: 0.05,
  sprite: "car.png",
  score: 0,
  alive: true
}
```

## 15.3 Collectible

```js
{
  type: "flag",
  segmentIndex: 42,
  offsetX: -0.3,
  points: 100,
  collected: false
}
```

---

## 16. Empfohlene Milestones

## Milestone 1 — Grundgerüst
- HTML-Seite mit Canvas
- Game Loop
- Eingabe links/rechts
- Auto-Sprite sichtbar

## Milestone 2 — Straße
- Pseudo-3D-Segmente rendern
- Gerade Strecke darstellen
- Kamera/Fortschritt integrieren

## Milestone 3 — Kurven und Hügel
- Segmentkurven
- Kleine Steigungen/Gefälle
- Tunen der Lesbarkeit

## Milestone 4 — Gameplay
- Fahnen platzieren
- Kollisionen
- Punkte vergeben

## Milestone 5 — Spielzustände und Polish
- Menu / Startscreen
- Game Over
- HUD
- Feintuning von Geschwindigkeit und Steuerung

---

## 17. Akzeptanzkriterien

Das Projekt gilt als erfolgreich, wenn:
- das Spiel im Browser startet,
- die Straße räumlich wirkt,
- Kurven und kleine Hügel sichtbar sind,
- das Auto nach links und rechts steuerbar ist,
- Fahnen eingesammelt werden können,
- Punkte korrekt gezählt werden,
- das Spiel einen klaren Anfang und ein klares Ende hat.

---

## 18. Erweiterungen nach MVP

Mögliche nächste Features:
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

## 19. Kurzfassung für die Umsetzung

Dieses Projekt ist ein **kleiner Arcade-Racer für den Browser** mit einer **Pseudo-3D-Straße**, **Kurven**, **leichten Hügeln**, einem **2D-Spielerfahrzeug** und **einsammelbaren Fahnen** als Hauptziel. Die Technik basiert auf **HTML, CSS, JavaScript und Bildassets**, idealerweise mit **Canvas 2D**. Für den MVP liegt der Fokus auf **flüssigem Fahrgefühl**, **klarer Struktur** und **schneller Umsetzbarkeit**.
