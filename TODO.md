# TODO – Fun Autoracer

## 1. Projektgrundlage
- [x] Projektordner anlegen
- [x] `index.html` erstellen
- [x] `css/style.css` erstellen
- [x] `js/main.js` erstellen
- [x] Ordner `assets/images/` anlegen
- [x] Ordner `assets/audio/` optional anlegen
- [x] Grundlayout mit Spielbereich und HUD aufbauen

## 2. Rendering-Grundsystem
- [x] Canvas für das Spiel einbauen
- [x] Render-Loop mit `requestAnimationFrame()` erstellen
- [x] Spiel-Update und Render-Schritt trennen
- [x] Bildschirmgröße und Skalierung festlegen
- [x] Delta-Time oder feste Tickrate definieren

## 3. Straßen-System
- [x] Streckensegmente als Datenstruktur anlegen
- [x] Perspektivische 3D-Straße als Pseudo-3D rendern
- [x] Gerade Streckenabschnitte darstellen
- [x] Linkskurven hinzufügen
- [x] Rechtskurven hinzufügen
- [x] Kleine Hügel und Steigungen hinzufügen
- [x] Straßenränder und Mittelmarkierung zeichnen
- [x] Hintergrund mit Parallax-Effekt vorbereiten

## 4. Fahrzeug
- [x] Fahrzeug als klare Canvas-Platzhaltergrafik rendern
- [x] Fahrzeug mittig auf der Straße starten
- [x] Links-/Rechtssteuerung per Tastatur umsetzen
- [x] Begrenzung der Fahrzeugposition definieren
- [x] Leichte Lenk-Animation oder Neigung ergänzen
- [x] Kollisionsbereich für das Fahrzeug festlegen

## 5. Fahrgefühl
- [x] Grundgeschwindigkeit definieren
- [x] Vorwärtsbewegung der Strecke umsetzen
- [ ] Optional Beschleunigen und Bremsen ergänzen
- [x] Kurvengefühl durch seitliche Verschiebung simulieren
- [x] Offroad-Effekt außerhalb der Fahrbahn überlegen

## 6. Sammelobjekte
- [ ] Fahnen-Sprite erstellen oder einbinden
- [ ] Fahnen auf Streckensegmenten platzieren
- [ ] Fahnen perspektivisch mit der Straße rendern
- [ ] Einsammeln per Kollisionserkennung umsetzen
- [ ] Nach Einsammeln Fahne entfernen oder deaktivieren
- [ ] Punkte beim Einsammeln erhöhen

## 7. HUD und Spielstatus
- [x] Punkteanzeige einbauen
- [x] Startzustand definieren
- [ ] Spiel läuft / pausiert / game over Zustände vorbereiten
- [ ] Debug-Anzeige optional ergänzen
- [ ] Kurze Sammel- oder Trefferanzeige einblenden

## 8. Strecke und Spielinhalt
- [ ] Erste Teststrecke definieren
- [ ] Mischung aus Geraden, Kurven und Hügeln bauen
- [ ] Fahnen sinnvoll über die Strecke verteilen
- [ ] Schwierigkeit für Kurven abstimmen
- [ ] Wiederholbare Runde oder Endlosmodus festlegen

## 9. Grafik und Stil
- [ ] Farbpalette im Arcade-Stil festlegen
- [x] Hintergrund mit Himmel, Sonne und grauen Parallax-Bergen ergänzen
- [ ] Fahrbahn, Randzonen und Gras visuell unterscheiden
- [ ] Menü- oder Startscreen optional gestalten
- [ ] UI im Stil klassischer Arcade-Racer halten

## 10. Sound optional
- [ ] Hintergrundmusik vorbereiten
- [ ] Einsammel-Sound für Fahnen ergänzen
- [ ] Fahrgeräusch optional hinzufügen
- [ ] Sound ein-/ausschaltbar machen

## 11. Feinschliff
- [ ] Kollisionen sauber testen
- [ ] Steuerung feinjustieren
- [ ] Schwierigkeit balancieren
- [ ] Performance im Browser prüfen
- [ ] Code aufräumen und kommentieren
- [ ] Assets komprimieren

## 12. MVP-Check
- [ ] Straße wirkt räumlich und scrollt flüssig
- [ ] Kurven und kleine Höhenänderungen sind sichtbar
- [ ] Fahrzeug lässt sich nach links und rechts steuern
- [ ] Fahnen können eingesammelt werden
- [ ] Punkte werden korrekt gezählt
- [ ] Spiel läuft stabil im Browser

## 13. Nice-to-have danach
- [ ] Highscore speichern
- [ ] Mobile Touch-Steuerung ergänzen
- [ ] Mehr Fahrzeuggrafiken anbieten
- [ ] Hindernisse auf der Straße ergänzen
- [ ] Countdown am Start einbauen
- [ ] Mehrere Streckenvarianten erstellen
- [ ] Boost oder Turbo-Mechanik ergänzen
