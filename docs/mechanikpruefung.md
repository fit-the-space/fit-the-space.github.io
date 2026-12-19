# Mechanische Prüfung – Fit the Space

Stand: 19.12.2026 · App-Version 238 · Prompt 240 · Es wurde nur geprüft, nichts an der App geändert.

**So wurde geprüft:** Claude hat den echten App-Code mit Prüfskripten laufen lassen und die fertigen Druckmodelle nachgemessen: Ist das Modell
rundum geschlossen? Ist es ein Stück? Stimmen die Maße? Passt der Gegenstand hinein und wieder heraus? Es gab keinen Probedruck,
kein echtes Handy und keinen Test im Slicer.

**Ergebnis:** 8 Befunde: 4 schwer, 1 mittel, 3 klein.

## Befunde

| Nr. | Schwere | Befund | Gemessen | Stelle |
|---|---|---|---|---|
| 1 | schwer | Das eingestellte Spiel stimmt nicht. Je länger der Gegenstand, desto ungenauer ist der Umriss. Betrifft Mulde in der Box, Mulde im Köcher und „In seiner Form“. Nicht betroffen: Fach und „Lose im Köcher“. | Eingestellt 0,3 mm. Spielwürfel: meist 0,05 mm. Skatkarten: meist 0,11 mm. TV-Fernbedienung: bis 0,33 mm zu eng, auf 40 % des Randes. Gabel: stellenweise über 1 mm zu eng. | js/netz/abstandsfeld.js, feldSilhouette (Raster = Länge / 160) |
| 2 | schwer | „In seiner Form“ bei Löffeln: Die Hülle ist vorne abgeschnitten, die Druckdatei ist dort offen. | Esslöffel und Teelöffel, über 1.200 offene Kanten | js/halterungen/formhalter.js (Rechenkasten zu knapp, Folge von Nr. 1) |
| 3 | schwer | Türhaken länger als das Teil hoch ist: Der Haken wird unten abgeschnitten, das Modell ist dort offen. Es gibt keine Warnung. Auch ein SKÅDIS-Haken an einem sehr niedrigen Köcher (mit Warnung). | Köcher mit 15 mm Schale und 25 mm Haken (Standard), Schild 25 mm mit 40-mm-Haken, Leiste 45 mm mit 60-mm-Haken | js/halterungen/befestigung.js, mountApply (bb unten fehlt) |
| 4 | schwer | Box mit geladenem Gegenstand: „Rückgängig“ tut nichts mehr, sobald die Box sich angepasst hat. Der ältere Stand passt sich sofort wieder an und wird als neuer Schritt gespeichert. Auch „Wiederholen“ ist dann weg. Beim Köcher geht es. | 6 von 6 Klicks ohne Wirkung | js/kette/verlauf.js |
| 5 | mittel | Modell ändern: Nach „Dicker oder dünner“, „Fase“, „Loch oder Mulde“ oder „Fuß“ kann ein winziger Zapfen aus der Oberfläche stehen. Steht er unten, liegt das Teil nicht flach auf dem Druckbett. | „Dicker“ an 34 Modellen: 8 mit Zapfen, 6 davon bis 0,2 mm, Köcher 0,4 mm, Regalkonsole 0,9 mm (unten) | js/netz/feld-worker.js (innen/außen an scharfen Kanten) |
| 6 | klein | Einzelne Dreiecke zeigen in die falsche Richtung (z. B. Konsole 30 mm tief, 40 mm breit). Slicer reparieren das meist selbst. | 2 von 179 Teilen | js/geometrie/netz.js, quad |
| 7 | klein | Sehr große Teile rechnen lange, dabei steht die Seite still. | Druckdatei Box 400 × 400 × 300 mm: 19 s. Box 300 × 300 × 200 mm mit 1 mm Wand: Vorschau 6 s, Druckdatei 23 s. Vier gleiche Teilstücke werden viermal gerechnet: 29 s. | js/ui/export.js, feinesNetz |
| 8 | klein | Schraubendreher in der Box mit Mulde steht aufrecht, die Box wird 110 bis 125 mm hoch. Über „Standfläche“ lässt er sich hinlegen. | 2 Schraubendreher | js/netz/netze.js, lageArtVon |

## Behoben mit Prompt 241 (App-Version 241)

| Nr. | Was geändert wurde | Nachgemessen |
|---|---|---|
| 1 | Der Umriss wird mit meist 0,1 mm Raster gerechnet statt mit bis zu 1,3 mm. Spalte unter 1,8 mm im Umriss werden geschlossen. | 8 Gegenstände, eingestellt 0,3 mm: meist 0,30 bis 0,35 mm, engste Stelle 0,23 mm, nirgends zu eng |
| 2 | Durch Nr. 1 erledigt. | Esslöffel und Teelöffel: geschlossen, ein Stück |
| 3 | Der Haken wird höchstens so lang wie das Teil hoch ist, mit Hinweis. | Köcher, Schild, Leiste: geschlossen |
| 4 | Passt die App die Maße selbst an, zählt das nicht mehr als eigener Schritt. | Box und Köcher: zurück bis zum Anfang; Box: auch wieder vor |
| 5 | Innen und außen werden an scharfen Kanten richtig bestimmt, einzelne Ausreißer korrigiert. | „Dicker“ an 35 Modellen: kein Zapfen. Fünf Bauschritte an vier Modellen: geschlossen, keine Hohlräume |

## Behoben mit Prompt 242 (App-Version 242)

| Nr. | Was geändert wurde | Nachgemessen |
|---|---|---|
| 6 | Die Richtung jedes Dreiecks folgt jetzt direkt aus innen und außen. | 190 Teile in Druckqualität: alle geschlossen, kein Dreieck falsch herum |
| 7 | Gerechnet wird nur nahe der Oberfläche, das Vereinfachen läuft im Hintergrund, gleiche Stücke werden einmal gerechnet. | Siehe Zeiten unten. Form gegen die alte Rechnung verglichen, im Browser 180 Netze: kein Unterschied |
| 8 | Lange, schmale Gegenstände liegen in der Mulde der Box, statt zu stehen. | 16 Gegenstände der Datenbank: nur die beiden Schraubendreher liegen anders als vorher |

| Box | Druckdatei vorher | Druckdatei jetzt | Seite steht höchstens still |
|---|---|---|---|
| 250 × 200 × 100 mm | 7,7 s | 3,8 s | 0,5 s |
| 400 × 400 × 300 mm | 19 s | 15 s | 2,8 s |
| 300 × 300 × 200 mm, 1 mm Wand | 23 s (Vorschau 6 s) | 12 s (Vorschau 1,8 s) | 2,9 s |
| In vier gleiche Stücke unterteilt | 29 s | 2 s (andere Maße: 400 × 300 × 80 mm) | 0,3 s |

Die Zeiten sind nur ungefähr vergleichbar, weil nebenher andere Prüfungen liefen.

**Bleibt so:** Beim Adapter ist die Außenkante am Anschlagring bis 0,9 mm kleiner als angezeigt. Vermutlich wird dort nur die schräge Kante
abgerundet. Die Steckenden sind davon nach der Formel nicht betroffen, einzeln nachgemessen wurden sie nicht.

## Das klappt gut

- **Bauteile:** 1.666 zufällige Bauteile aller acht Arten, auch mit kleinsten und größten Werten: kein Absturz, nur der Haken (Nr. 3) ragt heraus.
- **Druckqualität:** 179 Bauteile fertig gerechnet: 174 ohne Befund, jedes ein Stück, Maße stimmen.
- **Gegenstände:** 59 Kombinationen aus Gegenstand und Halteart. Im Fach und lose im Köcher steckt nichts fest, überall bleibt mindestens 1 mm Luft.
- **Beschriftung:** 446 Kombinationen. Passt die Schrift nicht, sagt die App es.
- **Modelle ändern:** 41 Bauschritte an fünf Modellen. Strecken, Spiegeln und Deckel stimmen genau. Was nicht passt, lehnt die App mit Begründung ab.
- **Export:** STL ist geschlossen und liegt auf dem Bett, 3MF ist gültig und in Millimetern, auf den Druckbetten überlappt nichts.
- **Neuladen:** Bauplan und Gegenstand sind danach unverändert da.
- **Bedienung:** 1.069 zufällige Klicks und Eingaben an Laptop, Handy und kleinstem Handy, hell und dunkel: kein Skriptfehler, kein seitliches Scrollen.

## Nicht geprüft

Probedruck, Slicer, echte Handys, andere Browser als Chrome, Kamera, Chat mit echter KI, sehr große Scans. Sechs sehr feine Modelle der Datenbank
(z. B. Gehäusekasten, Halter schräg) wurden beim Zapfen-Test ausgelassen, weil sie zu lange rechnen.
