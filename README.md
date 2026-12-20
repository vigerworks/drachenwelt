# Drachenwelt

Rundenbasiertes 3D-Drachenspiel im Browser mit offener Welt. Eine einzige HTML-Datei auf Basis von Three.js; alle Drachen, das Gelände und die Klänge werden im Programm erzeugt, es gibt keine fertigen Modelle oder Audiodateien.

## Spielen
`index.html` im Browser öffnen (Chrome empfohlen).

**Steuerung am PC:** W A S D laufen · Umschalt rennen · Leertaste abheben und landen · R/F hoch und runter · Maus ziehen dreht die Kamera · Esc öffnet das Menü · im Kampf die Tasten 1 bis 4
**Am Handy:** Joystick links, Knöpfe rechts, Wischen dreht die Kamera

## Stand: Version 0.4.0 (Pakete 1 bis 4)

### Paket 1 – Der Drache
- Der Drache wird aus Querschnitten gebaut, mit Gelenkketten für Hals, Schwanz und Beine. Die Flügel bestehen aus Arm- und Fingerknochen, die Flughaut wird bei jedem Bild neu berechnet.
- **5 Erscheinungsstufen:** Jungdrache → Junger Drache → Drache → Kampfdrache → Urdrache. Mit jeder Stufe:
  - wächst der Drache und sein Kopf wird kantiger,
  - werden die Augen kleiner, dazu kommen Stirnwülste und ein glühender Blick,
  - kommen Hörner, Stacheln, Narben, Streifen, eine Element-Aura und zerfetzte Flügelränder dazu,
  - geht er stärker in eine geduckte Haltung, und sein Brüllen wird tiefer.
- Animationen: Atmen, Laufen, Fliegen, Brüllen, Klauenhieb, Elementatem, Spezialangriff, Treffer, Ausweichen, Umfallen
- Die Füße stehen immer auf dem Boden: Die Beinwinkel werden so berechnet, dass Vorder- und Hinterbeine den Boden berühren. Damit ist der Fehler aus der Urzeit-Arena (Tiere sinken ein) hier von Anfang an gelöst.
- **Drachen-Galerie** zum Ansehen aller Elemente und Stufen

### Paket 2 – Die Welt
- Unendliche Welt, die aus einem Seed erzeugt und in Abschnitten von 64 × 64 Einheiten nachgeladen wird
- **4 Gebiete:** Grüne Täler mit Seen, Vulkanland mit Vulkankegeln und Lavafeldern, Gletscher und Wüste mit Dünen. Die Übergänge sind fließend.
- Bäume, Felsen, Kakteen, Eiszapfen und Basaltsäulen; man kann nicht durch sie hindurchlaufen
- Laufen, Rennen, Schwimmen, Abheben, Fliegen und Landen; Kamera hinter dem Drachen
- Nest am Startpunkt: Dort werden die Lebenspunkte voll aufgefüllt.
- **Grafikstufen** Niedrig, Mittel und Hoch (Hoch mit echten Schatten). Läuft das Spiel zu langsam, wird die Stufe automatisch gesenkt.

### Paket 3 – Acht Elementdrachen
| Element | Kernkraft | stark gegen | schwach gegen |
|---|---|---|---|
| Feuer | Glutsturm: Brand über 3 Runden | Eis, Schatten | Wasser, Sturm |
| Wasser | Quellheilung: heilt und löscht Brand | Feuer, Stein | Sand, Blitz |
| Eis | Frosthauch: friert eine Runde ein | Sturm, Sand | Feuer, Stein |
| Sturm | handelt immer zuerst; Rückenwind lässt Angriffe oft verfehlen | Feuer, Schatten | Eis, Blitz |
| Sand | Sandschleier: Gegner trifft schlechter | Blitz, Wasser | Eis, Schatten |
| Blitz | Ladung: der nächste Blitztreffer springt über (+70 %) | Wasser, Sturm | Sand, Stein |
| Stein | Panzer wächst mit jedem Treffer; Felsenhaut | Blitz, Eis | Wasser, Schatten |
| Schatten | Seelenraub: Lebensraub und Tarnung | Stein, Sand | Feuer, Sturm |

Jedes Element hat 2 Stärken und 2 Schwächen. Die Werte wurden über 16.800 simulierte Kämpfe abgestimmt (KI gegen KI, Level 10). Alle Elemente gewinnen zwischen 45 und 55 % ihrer Kämpfe.

### Paket 4 – Rundenkampf in der Welt
- Wilde Drachen leben passend zum Gebiet. Ihr Level steigt mit der Entfernung vom Nest, dadurch sehen sie in der Ferne bedrohlicher aus.
- **Alpha-Drachen** (selten) sind 4 Level stärker, haben mehr Lebenspunkte und jagen den Spieler.
- Der Kampf findet am Ort der Begegnung statt. Die Kamera schwenkt zur Seite, und Bäume zwischen Kamera und Drachen werden ausgeblendet.
- 4 Fähigkeiten pro Drache mit Energie und Abklingzeit; die Knöpfe zeigen „stark“ oder „schwach“ gegen den Gegner an.
- Zustände: Brand, Eingefroren, Geblendet, Rückenwind, Treibsand, Geladen, Panzer, Getarnt
- Effekte pro Element: Feuerstrahl, Wasserstrahl, Eissplitter, Windwirbel, Sand, Blitze, Felsbrocken und Schattenwolke
- Erfahrung, Level und automatischer Wechsel der Erscheinungsstufe (Level 5, 10, 15 und 20)
- Fliehen ist möglich; nach einer Niederlage zieht sich der Drache zurück und erholt sich.

## Technik
- Three.js 0.170 (Import über jsDelivr)
- Spielstand im Browser (localStorage)
- Testschnittstelle `window.DW` für automatisierte Tests: `DW.simulate()`, `DW.battle()`, `DW.tp()`, `DW.setLevel()`
- Getestet mit Playwright auf dem Desktop (1280 × 760) und als Pixel 7 im Hochformat

## Nächste Pakete
5 Fähigkeitsbaum · 6 restliche Biome, Tag und Nacht, Wetter · 7 Quests mit Lösungswegen · 8 Editor und Drachen-Code mit QR · 9 Sammelkarten · 10 Balance · 11 Langzeitziele · 12 App-Version
