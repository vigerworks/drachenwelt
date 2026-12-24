# Drachenwelt

Rundenbasiertes 3D-Drachenabenteuer im Browser mit offener Welt. Gebaut mit Three.js. Alle Drachen, das Gelände, die Gebäude und die Klänge erzeugt das Programm selbst; es gibt keine fertigen 3D-Modelle und keine Audiodateien.

**Spielen und als App installieren:** https://vigerworks.github.io/drachenwelt/
Auf dem Handy (Android) oder unter ChromeOS im Chrome-Menü „App installieren“ bzw. „Zum Startbildschirm hinzufügen“ wählen. Die App startet dann im Vollbild und läuft auch offline.

## Steuerung
- **PC:** W A S D laufen · Umschalt rennen · Leertaste abheben und landen · R/F hoch und runter · E sprechen oder handeln · T Drachen wechseln · M Weltkarte · Esc Menü · Maus ziehen dreht die Kamera · im Kampf die Tasten 1 bis 4, 5 für eine Drachenfrucht, 6 zum Wechseln
- **Handy:** Joystick links, Knöpfe rechts, Wischen dreht die Kamera, der orange Knopf unten zum Sprechen und Handeln

## Version 2.0.0 – Paket 30: Kampagne „Die Legende von Aurion“
Sind alle acht Bossdrachen besiegt, bebt die Erde und die Kampagne beginnt (Fortschritt im Questbuch, Kompass „Verfolgen“). Sechs neue Ruinen in der Welt (eingeebnet, mit Säulenring und leuchtendem Altar):
1. **Die Seherin** – Ruinen von Aldor: Maren erzählt von Aurion, dem neunten Urdrachen, und stellt eine Frage zu den Elementen (z. B. „Welches Element ist stark gegen Eis?“).
2. **Die drei Runen** – Glutaltar, Frostsiegel, Sandschrein: Jedes Siegel öffnet nur ein Drache, dessen Element stark gegen das Siegel ist (auch Mischdrachen zählen). Wer keinen passenden hat, muss einen fangen oder züchten.
3. **Der Wächter** – Tor der Wächter: Kampf gegen Solun (Stein/Sturm, wechselt das Element).
4. **Das Sternenrätsel** – am Tor: Reihenfolge der Runen aus einem Vers erraten.
5. **Aurion** – Krater des Ursprungs: Endkampf mit drei Gestalten (Feuer → Eis → Schatten), 3-fache Lebenspunkte. Belohnung: 1000 Gold, 10 Urschuppen und **Aurions Ei**.
6. **Epilog** – aus dem Ei schlüpft der legendäre Mischdrache **Aurion** (Feuer/Schatten).
- Mehrphasige Kämpfe sind jetzt allgemein möglich (`phases` beim Kampfstart).
- 3 neue Erfolge (52 insgesamt): Runenleser, Bezwinger Aurions, Legende von Drachenwelt.

## Version 1.9.0 – Paket 29: Weltereignisse
Etwa alle 5 bis 9 Minuten Spielzeit passiert etwas in der Welt (immer nur ein Ereignis zur Zeit):
- **Angriff des Schattenheers:** Drei Schattendrachen kreisen über dem nächsten Dorf, schwarzer Rauch steigt auf, der Kompass zeigt den Weg. Am Dorf „verteidigen“: drei Kämpfe hintereinander (zuletzt der Schattenhauptmann), dazwischen 25 % Heilung. Belohnung: Gold, Schuppen, +5 Ruf im Dorf. Nach 7 Minuten zieht das Heer ab.
- **Meteoritenschauer** (nur nachts): 6 bis 8 Meteore schlagen in der Nähe ein und hinterlassen leuchtende Sternensteine (Kompass zeigt den nächsten). Jeder Stein: 3 Schuppen und 20 Gold oder mit etwas Glück eine Urschuppe.
- **Drachenwanderung:** Ein Schwarm aus sieben Drachen eines Elements fliegt in V-Formation über dich hinweg; einer landet als Wanderdrache in der Nähe (2 Level über deinem, 30 % schillernd) und kann besiegt oder gezähmt werden.
- 3 neue Erfolge (49 insgesamt): Retter des Dorfes, Sternensammler, Zugvogel.

## Version 1.8.0 – Paket 28: Duell per Drachen-Code
- Unter „Herausforderungen“ → **Duell**: Drachen-Code eintippen oder QR-Code scannen, Gegner ansehen und gegen ihn kämpfen. Der fremde Drache tritt mit seinen Fähigkeiten, seinem Aussehen, Mischelement und seiner Ausrüstung an; der Computer steuert ihn.
- Schalter „Gleiches Level“ für faire Kämpfe (ist bei großem Levelunterschied vorausgewählt). Beide Drachen starten voll geheilt, Wechseln ist im Duell nicht erlaubt.
- Belohnung: halbe Erfahrung, 50 Gold für den ersten Sieg am Tag gegen denselben Code. Bilanz und die letzten Duelle werden angezeigt; „Meinen Code zeigen“ gibt den eigenen Code zum Weitergeben.
- Drachen-Codes enthalten jetzt auch die Ausrüstung (Code-Version 3, nur wenn Ausrüstung angelegt ist; ältere Codes bleiben gültig).
- 2 neue Erfolge (46 insgesamt): Herausforderer, Duellmeister.

## Version 1.7.0 – Paket 27: Drachenturm
- Ein Turm mit leuchtenden Fenstern steht am Nest (auch unter „Herausforderungen“). **50 Etagen**, jede mit festem Gegner (Stufe 4 bis 63), ab Etage 26 auch Mischdrachen, jede dritte Etage mit Sonderregel (wie bei der Täglichen Herausforderung), jede zehnte mit einem **Turmwächter** (Ignar, Vaelis, Korrun, Sythra, Morgath).
- Lebenspunkte bleiben zwischen den Etagen erhalten (+20 % Heilung), Wechseln im Kampf ist erlaubt. Nach jeder Etage: weiter oder aufhören.
- **Zwischenstände** alle 5 Etagen: Ein neuer Lauf kann am letzten erreichten Zwischenstand beginnen.
- **Belohnungen** beim ersten Erreichen: Gold und Schuppen (Etage 5, 15, 35), Ausrüstung (10, 20, 30, 40), Urschuppen (25, 45), das Urherz und 10 Urschuppen (50).
- **Rekordliste** der besten Läufe. 3 neue Erfolge (44 insgesamt): Turmläufer, Turmstürmer, Herr des Turms.

## Version 1.6.0 – Paket 26: Ausrüstung
- **Drei Plätze je Drache:** Sattel, Rüstung, Amulett – angelegt im Stall über „Ausrüstung“, sichtbar am Drachen (Sattel mit Decke, Schulter- und Brustplatten, leuchtender Edelstein an der Brust).
- **11 Stücke in drei Stufen:** Ledersattel, Reitsattel, Drachenreitersattel (schneller in der Welt, mehr Kampftempo), Schuppen-, Eisen- und Urpanzer (Abwehr, Lebenspunkte), Lebens-, Kraft-, Glücks- und Energiestein sowie das Urherz (Lebenspunkte, Angriff, kritische Treffer).
- **Woher:** Schmiede als fünfter Nest-Ausbau (300 Gold, 10 Schuppen) – Stufe 1: 150 Gold, 5 Schuppen; Stufe 2: 400 Gold, 15 Schuppen; Ur-Stufe: 700 Gold, 20 Schuppen, 3 Urschuppen. Dazu Funde in Truhen (15 %) und bei wiederholten Siegen über erwachte Urdrachen.
- 2 neue Erfolge (41 insgesamt): Gut gerüstet, Urzeitrüstung.

## Version 1.5.0 – Paket 25: Drachenzucht
In der Brutstätte lassen sich zwei Drachen ab Level 10 mit verschiedenen Elementen kreuzen (200 Gold, 5 Schuppen, bis zu 3 Zuchten am Tag; die Eltern bleiben unverändert). Das Ei schlüpft wie jedes andere.
- **28 Mischdrachen**, je einer pro Elementpaar: Dampf, Magma, Plasma, Glas, Glutwind, Frostfeuer, Höllen, Gletscher, Taifun, Schlamm, Gewitter, Korallen, Tiefsee, Blizzard, Tundra, Polarlicht, Permafrost, Nordnacht, Sandsturm, Donnersturm, Gipfel, Nebel, Fulgurit, Canyon, Mumien, Erz, Irrlicht, Obsidian.
- **Kampf:** Körper, Werte und Fähigkeiten vom ersten Elternteil; der zweite Angriff kommt vom zweiten Element (z. B. Dampfdrache: Feuer mit Wasserstrahl). Abwehr zu zwei Dritteln wie das erste und zu einem Drittel wie das zweite Element.
- **Aussehen:** Körperbau des ersten Elements, Flügel, Streifen, Hörner und Schwanzspitze vom zweiten.
- Drachen-Codes speichern jetzt auch Mischelement und „legendär“ (alte Codes bleiben gültig).
- 2 neue Erfolge (39 insgesamt): Züchter, Meisterzüchter (10 verschiedene Mischdrachen).

## Version 1.4.0 – Paket 24: Nest ausbauen
Am Nest gibt es „Nest ausbauen“ (der Platz um das Nest ist dafür größer und eben). Vier Bauten (ab 1.6.0 fünf mit der Schmiede), bezahlt mit Gold, Schuppen und Urschuppen:
- **Heilbecken** (250 Gold, 8 Schuppen): Hineinsteigen heilt sofort alle Drachen; im Stall erholen sie sich doppelt so schnell.
- **Trainingsplatz** (400 Gold, 15 Schuppen): Die Drachen im Stall bekommen ein Drittel der Erfahrung aus jedem Sieg. Übungskämpfe gegen einen Golem mit zufälligem Element (weniger Erfahrung, kein Gold, Verlieren kostet nichts).
- **Trophäenhalle** (600 Gold, 20 Schuppen, 1 Urschuppe): Säulenhalle mit acht Sockeln – leuchtender Kristall für jeden besiegten Boss, goldene Krone für jeden erwachten. Übersicht über Siege, Erfolge und legendäre Drachen.
- **Brutstätte** (800 Gold, 25 Schuppen, 3 Urschuppen): Eier liegen sichtbar im Strohnest und schlüpfen schon nach 3 Siegen. Grundlage für die Drachenzucht.
- 2 neue Erfolge (37 insgesamt): Baumeister, Drachenburg.

## Version 1.3.0 – Paket 23: Rückkehr der Urdrachen
- Sind alle acht Bossdrachen besiegt, erwachen sie in ihren Horten in einer Urzeit-Gestalt (lila Schild „Erwacht“, größer, leuchtend). Stufe: 3 über deinem Drachen (mindestens Boss-Stufe + 5), 2,6-fache Lebenspunkte, 1,25-facher Angriff. Simulation: ein gleich starker Drache gewinnt allein etwa 4 von 10 Kämpfen – Wechseln und Früchte sind gefragt.
- **Zweite Gestalt:** Bei halben Lebenspunkten verwandelt sich der Urdrache, heilt sich ein wenig und wechselt das Element (Wasser→Eis, Sand→Stein, Feuer→Blitz, Eis→Sturm, Blitz→Feuer, Sturm→Schatten, Stein→Sand, Schatten→Feuer).
- **Belohnung:** Beim ersten Sieg ein **Boss-Ei** und 3 **Urschuppen** (für die spätere Ausrüstung), danach je 1 Urschuppe. Jeder erwachte Urdrache kann einmal am Tag besiegt werden.
- **Legendäre Drachen:** Das Boss-Ei schlüpft nach 5 Siegen (Aschenerbe, Tiefenkind, Dünenprinz, Frostfunke, Donnerkind, Himmelssohn, Bergkern, Nachtsplitter). Legendäre Drachen sind etwas größer, leuchten und haben 10 % mehr Lebenspunkte und 8 % mehr Angriff und Abwehr; im Stall mit ♛.
- 3 neue Erfolge (35 insgesamt): Urzeitjäger, Bezwinger der Urzeit, Legendärer Hüter.

## Version 1.2.1 – Paket 22: Stabilität auf dem Handy
- **Speicherleck behoben:** Truhen, Heilquellen, Schlafplätze und der Händler bauten bei jedem Nachladen neue 3D-Formen, ohne die alten freizugeben. Sie teilen sich jetzt ihre Formen (`cached()` in `game.js`). Ein Dauertest (120 Reisen, 12 Kämpfe) zeigt keinen wachsenden Grafikspeicher mehr.
- **Neue Grafikstufe „Handy“:** Standard auf Touch-Geräten. 3 × 3 Abschnitte statt 21, mittlere Sichtweite, weniger Bodendetails. Stufen jetzt: Niedrig, Handy, Mittel, Hoch (alte Einstellung wird umgerechnet).
- **3D-Abbruch abgefangen:** Beendet der Browser die 3D-Grafik, speichert das Spiel sofort, zeigt einen Hinweis mit „Neu starten“ und nimmt beim nächsten Start eine sparsamere Stufe. Kommt die Grafik von selbst zurück, läuft das Spiel weiter.
- **Speichern beim Verlassen:** zusätzlich beim Wechsel in eine andere App und beim Schließen.

## Version 1.2.0 – Pakete 19 bis 21: Landschaft und Kollision
- **Neue Bäume (19):** Eichen (auch herbstlich), Birken, Tannen, verschneite Tannen, windschiefe Kiefern, Palmen mit Kokosnüssen, knorrige Schattenbäume mit Ranken, kahle und verkohlte Bäume mit Glut, Akazien, drei Kaktusarten, Beerensträucher, Felsen mit Moos. Jede Art hat mehrere Varianten, jeder Baum einen leicht eigenen Farbton. Kronen und Gräser wiegen sich im Wind, bei Sturm stärker. Alle Formen stehen in `js/nature.js`.
- **Wälder und Boden (20):** Bäume wachsen in Gruppen (Wälder und Lichtungen). Gräser, Blumen, Farne, Steinchen, Eissplitter, Glutsteine, leuchtende Pilze und Schilf am Ufer je nach Gebiet; umgestürzte Baumstämme. Bodendetails werden nur in der Nähe gezeichnet, auf „Niedrig“ deutlich weniger.
- **Objektkollision (21):** Bäume, Felsen und Stämme stehen mit Abstand und nie in Dörfern, Ställen, Heilquellen, Schlafplätzen, Questorten, Truhen oder Hindernissen. Der Drache stößt am Stamm an (Brust und Rumpf werden geprüft) und gleitet entlang; beim Fliegen weicht er Baumkronen und hohen Felsen aus. Auch Zelt, Höhle, Truhen und Händlerwagen sind fest. Wilde Drachen und Tiere laufen um Hindernisse herum. Steht ein Baum zwischen Kamera und Drache, wird er durchsichtig.
- **Prüfung:** automatischer Test über 8 Gebiete (keine Überschneidungen bei 2745 Objekten), Anlauf gegen 12 Bäume, Flug gegen eine Krone, Tiere und Drachen nach 8 Sekunden Bewegung, Handy-Durchlauf ohne Fehler.

## Version 1.1.1 – Paket 18: Schwanzspitzen je Element
Jedes Element hat eine eigene, sofort erkennbare Schwanzspitze: Feuer eine Flammenklinge mit lodernden Zungen, Wasser einen zweilappigen Flossenfächer, Eis ein durchscheinendes Kristallbündel, Sturm einen Federfächer wie ein Vogelschwanz, Sand einen Skorpionstachel mit glühender Spitze, Blitz eine gezackte, flackernde Blitzgabel, Stein eine Felskeule mit Zacken (ab Stufe 3 mit glühenden Rissen) und Schatten eine Sichel mit violett glimmender Schneide. Die Spitze wächst mit der Stufe und bekommt mehr Zungen, Federn, Kristalle oder Zacken. Flammen und Blitze flackern, Federn spreizen sich im Flug, die Flosse schlägt beim Laufen, und bei Angriffen leuchtet die Spitze auf. Im Editor ist jede Spitze auch für andere Elemente wählbar („Element“ nimmt die passende). Gespeicherte Drachen und Drachencodes bleiben gültig.

## Version 1.1.0 – Pakete 13 bis 16
- **Drachen wechseln (13):** Knopf „Drachen“ oben rechts oder Taste T, Ställe als Orte (Gehege mit Scheune neben dem Nest, kleine Ställe in jedem Dorf, Zeichen „S“). Die anderen Drachen laufen im Gehege herum. **Im Kampf** „Drachen wechseln“ (kostet den Zug) und nach einem K.o. einen anderen Drachen schicken. Alle Drachen erholen sich langsam von selbst.
- **Tiere (14):** Rehe und Schafe, Hasen und Pinguine, Kamele, Eidechsen, Krabben, Bergziegen, Bisons und Wölfe je nach Gebiet; sie fliehen vor Drachen. Vogelschwärme am Tag, Glühwürmchen nachts.
- **Heilquellen und Schlafplätze (15):** In jedem Gebiet eine leuchtende Heilquelle (heilt den aktiven Drachen schnell, ruht danach 2 Minuten) und ein Schlafplatz (Lagerplatz mit Zelt und Feuer, Schlafhöhle oder Drachenhorst). Schlafen heilt alle Drachen, lässt die Zeit vergehen, speichert und setzt den **Rückkehrpunkt**: Nach einer Niederlage wacht man dort auf. Alles auf der Weltkarte und per Kompass erreichbar.
- **Mehr Abwechslung (16):** Drachenschuppen zum Sammeln und Eintauschen in den Dörfern, Schatztruhen, ein wandernder Händler mit seltenen Waren, Sternschnuppen bei Nacht (Wunsch erfüllt sich), Dracheneier, die nach 5 Siegen schlüpfen; 7 neue Erfolge (insgesamt 32).

## Version 1.0.0 – alle 12 Pakete

### 1 · Der Drache
- Aus Querschnitten gebaut, mit Gelenkketten für Hals, Schwanz und Beine; Flügel mit Arm- und Fingerknochen, die Flughaut wird jedes Bild neu berechnet
- **5 Erscheinungsstufen** (Jungdrache bis Urdrache) mit Hörnern, Stacheln, Narben, Streifen, glühenden Augen, Aura, zerfetzten Flügeln und geduckter Haltung
- **Eigener Körperbau je Element:** Wasser lang und flach mit kurzen Beinen, Eis hochbeinig, Sturm als Wyvern ohne Vorderbeine, Sand gedrungen mit Nackenkragen, Blitz läuft auf zwei Beinen, Stein mit Rückenpanzer, Schatten mit langem, geduckt getragenem Hals. Dazu kleine Unterschiede bei jedem wilden Drachen.
- Die Füße stehen rechnerisch immer auf dem Boden; alle Knie knicken in dieselbe Richtung, und beim Laufen hebt sich der Fuß beim Vorschwingen.

### 2 · Offene Welt
- Unendliche Welt, die aus einem Seed entsteht und in Abschnitten von 64 × 64 Einheiten nachgeladen wird
- Laufen, Rennen, Schwimmen und Fliegen; Bäume, Felsen und Häuser sind Hindernisse
- Grafikstufen Niedrig, Mittel und Hoch; läuft es zu langsam, schaltet das Spiel selbst eine Stufe herunter

### 3 · Acht Elemente
| Element | Kernkraft | stark gegen | schwach gegen |
|---|---|---|---|
| Feuer | Glutsturm: Brand über 3 Runden | Eis, Schatten | Wasser, Sturm |
| Wasser | Quellheilung: heilt und löscht Brand | Feuer, Stein | Sand, Blitz |
| Eis | Frosthauch: friert eine Runde ein | Sturm, Sand | Feuer, Stein |
| Sturm | handelt immer zuerst; Rückenwind | Feuer, Schatten | Eis, Blitz |
| Sand | Sandschleier: Gegner trifft schlechter | Blitz, Wasser | Eis, Schatten |
| Blitz | Ladung: nächster Treffer springt über | Wasser, Sturm | Sand, Stein |
| Stein | Panzer wächst mit jedem Treffer | Blitz, Eis | Wasser, Schatten |
| Schatten | Seelenraub: Lebensraub und Tarnung | Stein, Sand | Feuer, Sturm |

### 4 · Rundenkampf
- Kampf am Ort der Begegnung; die Kamera schwenkt zur Seite, Bäume und Hindernisse im Bild werden ausgeblendet
- 4 Fähigkeiten mit Energie und Abklingzeit, 8 Zustände, kritische Treffer, Drachenfrüchte als Heilung, Fliehen
- Erfahrung und Level; die Erscheinungsstufe wechselt bei Level 5, 10, 15 und 20

### 5 · Fähigkeitsbaum
- 3 Pfade je Drache mit eigenen Namen (z. B. Feuer: Inferno, Glutpanzer, Phönix), je 5 Stufen
- Ein Punkt pro Level; Stufen ab Level 2, 5, 9, 13 und 17; höhere Stufen kosten 2 bis 3 Punkte
- Abschlussfähigkeiten: Vernichter (doppelte kritische Treffer), Dornenhaut (Schaden zurück), Zweites Leben
- Umschulen am Nest kostenlos

### 6 · Neun Gebiete, Tag und Nacht, Wetter
- Grüne Täler, Vulkanland, Gletscher, Wüste, Küste, Sturmgipfel, Gewittersteppe, Felsengebirge (Terrassen) und Schattenwald (leuchtende Pilze)
- Ein Tag dauert 14 Minuten, mit Sonnenaufgang, Sternen, Mondlicht und beleuchteten Dörfern
- Wetter je Gebiet: Regen, Gewitter mit Blitz und Donner, Schneefall, Sandsturm, Ascheregen, Nebel
- **Wirkung im Kampf:** tagsüber Feuer und Sand +10 %, nachts Schatten +15 % und Eis +10 %; Regen schwächt Feuer und stärkt Wasser, Gewitter stärkt Blitz und Sturm usw.

### 7 · Quests, Elementkräfte, Ruf, Zähmen
- 6 Dörfer mit eigenem Baustil und je einer Hauptquest. Jede Quest hat **3 Lösungswege**: Kampf, Elementkraft (passender Drache nötig) oder Gespräch bzw. Handel. Jeder Weg gibt eine andere Belohnung.
- Danach geben die Dörfer wiederholbare Aufträge (Kopfgeld) und verkaufen Drachenfrüchte und Lockfrüchte
- **Ruf** im Dorf (macht den Händler billiger) und bei den Drachen (wilde Drachen schließen sich eher an; öffnet Gesprächslösungen)
- **Hindernisse** in der Welt (Eiswand, Lavafeld, Dornenhecke, Felsblock …) lassen sich nur mit dem passenden Element räumen; dahinter wartet ein Schatz
- **Zähmen:** Besiegte wilde Drachen schließen sich manchmal an (mit Lockfrucht öfter); Stall mit bis zu 12 Drachen, jederzeit wechselbar
- Kompass zum verfolgten Ziel

### 8 · Editor und Drachen-Code
- Farben für Körper, Bauch und Flügel, Muster, Hörner, Stacheln, Schwanzspitze, Körperbau, Flügel- und Halslänge
- Die Teile verändern die Werte leicht (z. B. kräftig: mehr Lebenspunkte, aber langsamer)
- **Drachen-Code** (z. B. `DW-082G-…`) mit Prüfsumme und QR-Code: enthält Aussehen, Level und Fähigkeiten. Eingeben per Text, QR-Bild oder Kamera (in der App).

### 9 · Sammelkarten
- Karte als Bild mit 3D-Ansicht, Werten, Kernkraft, Fähigkeiten und QR-Code
- Seltenheit Gewöhnlich, Selten, Episch, Legendär (Bossdrachen); schillernde Drachen mit Goldrahmen
- Speichern als Bild und Teilen (in der App)

### 10 · Balance
- Simulation über tausende KI-gegen-KI-Kämpfe auf Level 10, 15 und 25, mit und ohne Fähigkeiten, mit Tageszeit und Wetter. Alle Elemente gewinnen zwischen 44 und 55 % ihrer Kämpfe.
- Gleiche Kampflänge auf jedem Level; ein Level Unterschied gibt etwa 30 % Siegchance für den Schwächeren, drei Level etwa 7 %
- Bossdrachen sind mit 4 bis 6 Leveln Vorsprung oder dem passenden Element gut zu schaffen

### 11 · Langzeitziele
- **8 Bossdrachen** in ihren Horten (Tiefenkönigin, Dünenkaiser, Aschenfürst, Frostkrone, Donnergrimm, Himmelsbrecher, Bergherz, Nachtschlund), Level 10 bis 26
- **Drachenbuch** mit 40 Einträgen (8 Elemente × 5 Stufen): gesehen, besiegt, gezähmt
- **Erfolge** (seit 1.1: 32)
- **Tägliche Herausforderung** mit wechselnder Sonderregel und Serie
- **Drachenturnier** mit vier Runden
- Alpha-Drachen (stärker, jagen dich) und seltene schillernde Drachen
- Weltkarte mit Gebieten, Dörfern, Horten und Nest

### 12 · App-Version
- Installierbare Web-App (PWA) mit eigenem Symbol, Vollbild und Offline-Speicher; Three.js und der QR-Baustein liegen im Repository
- Update: Dateien ersetzen, in `sw.js` die `VERSION` hochzählen, pushen. Die App meldet dann „Neue Version verfügbar“.

## Aufbau
| Datei | Inhalt |
|---|---|
| `index.html` | Oberfläche und Gestaltung |
| `js/data.js` | Spielregeln ohne Grafik: Elemente, Fähigkeiten, Fähigkeitsbaum, Wetter, Kampf, Drachen-Code, Quests, Erfolge (auch in Node testbar) |
| `js/dragon.js` | Drachenmodell, Effekte, Klang |
| `js/nature.js` | Bäume, Pflanzen, Bodendetails mit Varianten und Wind-Shader |
| `js/game.js` | Welt, Bauwerke, Kollision, Kampfablauf, Quests, Menüs, Spielstand |
| `js/util.js` | Hilfsfunktionen und Rauschen |
| `vendor/` | Three.js 0.170 (MIT) und qrcode-generator (MIT) |
| `sw.js`, `manifest.webmanifest`, `icons/` | App-Version |

Der Spielstand liegt im Browser (localStorage); alte Spielstände aus Version 0.4 werden übernommen.
Für Tests gibt es `window.DW` (z. B. `DW.simulate()`, `DW.battle('eis',5)`, `DW.tp(x,z)`, `DW.setLevel(12)`). Getestet mit Playwright auf dem Desktop und als Pixel 7 im Hochformat, auch offline.
