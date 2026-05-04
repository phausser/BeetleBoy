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
- [x] Spieler-Sprite `assets/images/buggy.png` einbinden
- [x] Sprite-Wechsel so rendern, dass die Fahrzeugbreite stabil bleibt
- [x] Fahrzeug mittig auf der Straße starten
- [x] Links-/Rechtssteuerung per Tastatur umsetzen
- [x] Begrenzung der Fahrzeugposition definieren
- [x] Leichte Lenk-Animation oder Neigung ergänzen
- [x] Kollisionsbereich für das Fahrzeug festlegen

## 5. Fahrgefühl
- [x] Grundgeschwindigkeit definieren
- [x] Vorwärtsbewegung der Strecke umsetzen
- [x] Optional Beschleunigen und Bremsen ergänzen
- [x] Kurvengefühl durch seitliche Verschiebung simulieren
- [x] Offroad-Effekt außerhalb der Fahrbahn überlegen

## 6. Sammelobjekte
- [x] Fahnen-Sprite erstellen oder einbinden
- [x] Fahnen auf Streckensegmenten platzieren
- [x] Fahnen perspektivisch mit der Straße rendern
- [x] Einsammeln per Kollisionserkennung umsetzen
- [x] Nach Einsammeln Fahne entfernen oder deaktivieren
- [x] Punkte beim Einsammeln erhöhen

## 7. HUD und Spielstatus
- [x] Punkteanzeige einbauen
- [x] Startzustand definieren
- [x] Spiel läuft / pausiert / game over Zustände vorbereiten
- [ ] Debug-Anzeige optional ergänzen
- [x] Kurze Sammel- oder Trefferanzeige einblenden

## 8. Strecke und Spielinhalt
- [x] Erste Teststrecke definieren
- [x] Mischung aus Geraden, Kurven und Hügeln bauen
- [ ] Fahnen sinnvoll über die Strecke verteilen
- [x] Schwierigkeit für Kurven abstimmen
- [x] Wiederholbare Runde oder Endlosmodus festlegen

## 9. Grafik und Stil
- [x] Farbpalette im Arcade-Stil festlegen
- [x] Hintergrund mit Himmel, Sonne und grauen Parallax-Bergen ergänzen
- [x] Fahrbahn, Randzonen und Gras visuell unterscheiden
- [ ] Menü- oder Startscreen optional gestalten
- [x] UI im Stil klassischer Arcade-Racer halten

## 10. Sound optional
- [ ] Hintergrundmusik vorbereiten
- [ ] Einsammel-Sound für Fahnen ergänzen
- [ ] Fahrgeräusch optional hinzufügen
- [ ] Sound ein-/ausschaltbar machen

## 11. Feinschliff
- [ ] Kollisionen sauber testen
- [x] Steuerung feinjustieren
- [ ] Schwierigkeit balancieren
- [ ] Performance im Browser prüfen
- [ ] Code aufräumen und kommentieren
- [ ] Assets komprimieren

## 12. MVP-Check
- [x] Straße wirkt räumlich und scrollt flüssig
- [x] Kurven und kleine Höhenänderungen sind sichtbar
- [x] Fahrzeug lässt sich nach links und rechts steuern
- [x] Fahnen können eingesammelt werden
- [x] Punkte werden korrekt gezählt
- [x] Spiel läuft stabil im Browser

## 13. Nice-to-have danach
- [ ] Highscore speichern
- [ ] Mobile Touch-Steuerung ergänzen
- [ ] Mehr Fahrzeuggrafiken anbieten
- [ ] Hindernisse auf der Straße ergänzen
- [ ] Countdown am Start einbauen
- [ ] Mehrere Streckenvarianten erstellen
- [ ] Boost oder Turbo-Mechanik ergänzen
