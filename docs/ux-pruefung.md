# User-Experience-Prüfung – Fit the Space, Teil 1: Probelauf

Stand: 19.12.2026 · Version 209 · Prompt 210 · Es wurde nur geprüft, nichts an der App geändert.

**So wurde geprüft:** Claude hat sechs typische Aufgaben in einem leeren Testbrowser durchgespielt, gesteuert über die sichtbaren Knöpfe und
Felder, Laptop 1280 × 800 und Handy 390 × 844. Das ersetzt keinen Test mit Menschen (Teil 2): Wo jemand wirklich stockt, ist hier eine Einschätzung.
Was die App tut (Maße, Texte, Antworten), ist gemessen.

**Aufgaben:** 1 Boxen für eine Schublade · 2 Halter für eine Fernbedienung · 3 Schild mit Text · 4 eigene STL strecken · 5 dasselbe per Chat ·
6 zu große Box bemerken, speichern, neu beginnen.

**Chat:** 13 kurze Sätze gingen über die veröffentlichte Seite an den KI-Dienst, ohne persönliche Daten. Antworten können jedes Mal anders ausfallen.

**Nicht geprüft:** echtes Handy und Safari, Foto mit echtem Bild, Modellsuche, Konto, Kamera-Ansicht, Adapter, Leiste und Fuß, Vorlesefunktion.

## Das klappt gut

- Schild: Text eintippen, fertig. Zu lange Texte werden kleiner, und die App sagt es.
- Der Weg Wunsch → Anpassen → Export ist klar, „Weiter“ war in den durchgespielten Wegen an derselben Stelle.
- „Länge zu groß: max. 250 mm“ steht direkt am Feld, im Export steht es noch einmal.
- „Neu beginnen“ fragt nach und sagt, wie man den Bauplan zurückholt.
- Per Chat klappten Box mit Maßen, „höher“ bei der Box, Schild mit Namen und „Schrift größer“ (14 → 18 mm).

## Befunde

Wichtig = man kommt nicht ans Ziel oder bekommt ein falsches Ergebnis. Mittel = man stockt. Klein = Feinschliff.

| Nr. | Gewicht | Was passiert | Vorschlag |
|---|---|---|---|
| 1 | wichtig, **behoben (Prompt 211)** | Chat: „Halter für meine Fernbedienung, 5 cm breit und 2 cm dick“ → Er verlangt eine STL und zeigt einen Halter mit Tasse. Die Maße gehen verloren. In 3 von 3 Versuchen, auch mit drei Maßen. Dabei kann der Köcher genau das. | Nennt jemand Maße und hat keine STL: Köcher mit diesen Maßen bauen. |
| 2 | wichtig, **behoben (Prompt 211)** | Danach „Mach ihn etwas höher“: Der Chat sagt „Der Halter ist jetzt höher“ und „In den Bauplan übernommen“. Die Höhe bleibt 59 mm. In 2 von 2 Versuchen. | Nach dem Chat vergleichen, ob sich etwas geändert hat. Wenn nicht, das ehrlich sagen. |
| 3 | wichtig, **behoben (Prompt 211)** | Köcher: Über den Feldern steht „Maße des Bauteils“, hinter dem „i“ „Maße des Gegenstands“. Richtig ist das zweite: 45 mm eingetragen ergibt 50,8 mm. | „Maße des Gegenstands“ über die Felder schreiben. |
| 4 | wichtig, **behoben (Prompt 212)** | Box: Links heißen die Felder Länge und Breite, im Bild steht dafür B und T. „B“ ist also die Länge, nicht die Breite. Erklärt wird das nur hinter dem „i“. | Links und im Bild dieselben Wörter. |
| 5 | wichtig, **behoben (Prompt 213)** | Im Kasten liegen drei gleiche Boxen, alle zu hoch. Eine neue Höhe gilt nur für die ausgewählte Box, die anderen muss man einzeln ändern. | „Für alle gleichen Teile ändern“ anbieten. |
| 6 | mittel, **behoben (Prompt 214)** | Wer eine Schublade füllen will, misst zuerst die Schublade. Die App fragt erst nach der Box, der Kasten kommt danach und heißt nirgends „Schublade“, außer im Hilfetext. | Beim Kasten „z. B. Schublade“ dazuschreiben; später vielleicht ein eigener Einstieg „Schublade füllen“. |
| 7 | mittel, **behoben (Prompt 214)** | Passt eine Box nicht in den Kasten, wird sie gelb. Der Grund („90 mm hoch, der Kasten nur 60 mm“) steht weit unten unter der Teileliste, Gelb fehlt in der Legende. | Den Grund direkt unter die Maße des Kastens setzen. |
| 8 | mittel, **behoben (Prompt 214)** | Chat: Für die Schublade 400 × 300 mm schlägt er eine Schale in voller Größe vor. Sie passt nicht auf das Druckbett, die Antwort sagt das nicht. Am Handy ist die Warnung nach der Antwort nicht im Bild. | Die Warnung auch unter die Chat-Antwort setzen und „Unterteilen“ oder mehrere Boxen vorschlagen. |
| 9 | mittel, **behoben (Prompt 214)** | Export: Den Unterschied zwischen STL und 3MF und was nach dem Speichern kommt, erklärt nur ein langer Text ganz unten. | Ein „i“ neben STL/3MF und nach dem Speichern ein Satz: „Öffne die Datei jetzt in deinem Slicer.“ |
| 10 | mittel, **behoben (Prompt 214)** | Konsole: Die Felder heißen „Griffbreite“ und „Schlitztiefe“. Dass das graue Beispiel ein Akkuschrauber ist und was man messen soll, steht nicht dabei. | Kurzer Satz über den Feldern, Beispiel benennen. |
| 11 | mittel, **behoben (Prompt 214)** | Ist der Chat nicht erreichbar, ist das Feld leer, und es gibt nur „Ohne Chat weiter“. Man muss den Wunsch neu tippen. | Knopf „Nochmal versuchen“. |
| 12 | klein, **behoben (Prompt 215)** | Als Beispiel für den Wunsch gibt es nur „stapelbare Box 20 × 15 cm“. Man ahnt nicht, dass auch Schild oder Halter gehen. | Zwei bis drei Beispiele zum Antippen. |
| 13 | klein, **behoben (Prompt 215)** | Wer nur „Neu bauen“ aufklappt, kann danach „Rückgängig“ drücken. Das klappt bloß das Menü zu. | Aufklappen nicht als Schritt zählen. |
| 14 | klein, **behoben (Prompt 215)** | Unter jeder Chat-Antwort steht „über Cloudflare Workers AI · llama-3.3-70b-instruct-fp8-fast“. | Hinter das „i“ beim KI-Hinweis. |

**Empfohlene Reihenfolge:** zuerst 1 bis 5, dann 6 bis 11, zum Schluss 12 bis 14. Danach der Test mit drei bis fünf Menschen.

**Bilder:** prompt-log-bilder/210-ux-chat.png (Nr. 1, 2), 210-ux-masse.png (Nr. 3, 4), 210-ux-kasten.png (Nr. 5, 7)
