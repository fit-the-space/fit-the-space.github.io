# Unabhängiger Gesamttest – Fit the Space

Stand: 19.12.2026 · Version 215 · Prompt 216 · Es wurde nur geprüft, nichts an der App geändert.

**So wurde geprüft:** Drei Prüfer (KI-Agenten von Claude) haben unabhängig voneinander getestet, ohne die früheren Prüfberichte zu kennen: Mechanik,
Chat und Wege, Design und Bedienbarkeit. Danach hat Claude die wichtigsten Funde selbst nachgestellt. Das ersetzt keinen Test mit Menschen.

**Ergebnis:** 38 Befunde: 8 schwer, 16 mittel, 14 klein. Dazu ein Punkt, den nur Lioba erledigen kann (Datenschutzseite).

## Das klappt gut

- 315 schnelle Eingaben in Maßfelder und 286 Stellungen von Reglern und Knöpfen: Bauteil und Zahl stimmten, außer bei Nr. 16 und 27.
- STL und 3MF von sieben Grundkörpern: geschlossene Netze, gültige Dateien.
- Sechs kaputte STL-Dateien wurden sauber abgewiesen.
- Rückgängig und Wiederholen: 12 von 12 Schritten.
- Alle acht Grundkörper in vier Ansichten: kein seitliches Scrollen, alle Knöpfe und Felder haben Namen.
- Fünf Aufgaben ohne Chat waren auf Laptop und Handy lösbar (5 bis 15 Klicks; am Laptop endete der Handyhalter in der Exportliste, ohne Speichern).

## Befunde

„Nachgestellt“ heißt: Claude hat den Fund nach dem Prüfer selbst wiederholt. „nein“ heißt: nur vom Prüfer gemeldet.

| Nr. | Schwere | Befund | Nachgestellt | Stelle |
|---|---|---|---|---|
| 1 | schwer, **behoben (Prompt 217)** | Maßfelder bei Köcher und Schild: „150“ in normalem Tempo tippen. Das Feld springt nach der ersten Ziffer auf das Minimum, die nächsten hängen sich an. Ergebnis 300 oder 400 mm statt 150. | ja | js/ui/formular.js:97, js/main.js:42 |
| 2 | schwer, **behoben (Prompt 217)** | „Dicker oder dünner“ auf −3: Das Bauteil verschwindet ganz. Gespeichert wird eine leere STL (84 Byte), die App meldet „Gespeichert“. | ja | js/operationen/operationen.js:290–297, js/ui/export.js:150 |
| 3 | schwer, **behoben (Prompt 217)** | Chat: „Boxen für meine Schublade 40 × 30 × 6 cm“ übernimmt das Maß der Schublade als Maß der Box. Der Kasten bleibt bei 500 × 400 × 200. Zweimal mit der echten KI. | teilweise | js/chat/chat.js:109–118 |
| 4 | schwer, **behoben (Prompt 217)** | Chat: „meine Schublade“ wird als „eine“ gelesen, also Stückzahl 1. Aus drei Boxen wird eine (gemeldet nur als „Abweichung“). | ja | js/chat/chat.js:68 und 78 |
| 5 | schwer, **behoben (Prompt 217)** | Chat: „Adapter 40 auf 50 mm“ stellt beide Anschlüsse auf „Aus dem Scan“, es gibt kein Feld für den Durchmesser. | ja | js/chat/chat.js:262 |
| 6 | schwer, **behoben (Prompt 217)** | Chat am Laptop: Nach dem Sprung zu Anpassen liegt die Antwort unter dem sichtbaren Bereich. | ja | js/chat/chat.js:36 |
| 7 | schwer, **behoben (Prompt 217)** | Chat: „Neu beginnen“, während die Antwort noch kommt. Die alte Antwort baut danach trotzdem ein Teil. | ja | js/chat/chat.js:18–38 |
| 8 | schwer, **behoben (Prompt 217)** | Dunkelmodus: „Ohne Chat weiter“ und „Unterteilen“ sind fast weiß auf Gelb (Kontrast 1,22 zu 1). „Unterteilen“ kam erst mit Prompt 214 dazu. | ja | css/style.css:113, 361 |
| 9 | mittel, **behoben (Prompt 218)** | Box mit Deckel, dann „Loch oder Mulde ausschneiden“: In der Mitte entsteht kein Loch. | ja | js/operationen/operationen.js:286 |
| 10 | mittel, **behoben (Prompt 218)** | Box mit Deckel, dann „Unterteilen“: Die Deckelteile stehen im Export mit den Maßen der Box. | ja | js/operationen/operationen.js:330, js/ui/export.js:30 |
| 11 | mittel, **behoben (Prompt 218)** | Box mit Beschriftung, dann „Dicker“: Die Schrift verschwindet in der Wand, ohne Hinweis. | ja | js/operationen/operationen.js:291 |
| 12 | mittel, **behoben (Prompt 218)** | Beschriftete Box unterteilen: Die Schrift fällt ohne Hinweis weg. | nein | js/operationen/operationen.js:335 |
| 13 | mittel, **behoben (Prompt 218)** | Köcher, 300 mm breit: „✓ Bauraum“, obwohl er nicht auf das Druckbett passt. Erst der Export warnt. | ja | js/halterungen/empfehlung.js:40 |
| 14 | mittel, **behoben (Prompt 218)** | Köcher mit Gegenstand: Der Regler „Höhe der Schale“ hat keine Wirkung. | nein | js/operationen/operationen.js:382, 423 |
| 15 | mittel, **behoben (Prompt 218)** | Box mit Gegenstand und eigenen Maßen: Passt der Gegenstand nicht, steht dort „wartet auf geladene Gegenstände“. | nein | js/operationen/operationen.js:477 |
| 16 | mittel, **behoben (Prompt 218)** | Adapter: angezeigt 42,4 mm, gebaut 39,4 mm. Die Form stimmt, die Zahl nicht. | ja | js/operationen/uebergang.js:90 |
| 17 | mittel, **behoben (Prompt 218)** | Chat: Wer beim Warten selbst weiterbaut, dessen Teil wird von der Antwort ohne Meldung ersetzt. | nein | js/chat/chat.js:25 |
| 18 | mittel, **behoben (Prompt 218)** | Chat: Eine zweite Nachricht nach etwa 8 Sekunden ergab „nicht erreichbar“, Minuten später ging es. Es fehlt „In etwa einer Minute geht es wieder“. | nein | Vermittler und js/chat/vermittler.js |
| 19 | mittel, **behoben (Prompt 218)** | „Im Kasten“ am Laptop: Die Maße der Schublade liegen unter dem Bildrand. | nein | Reihenfolge in index.html |
| 20 | mittel, **behoben (Prompt 218)** | Tastatur: Nach „+“ bei der Stückzahl oder „Bauschritt hinzufügen“ ist die Stelle verloren, man fängt oben an. | ja | js/ui/kette-liste.js:42 |
| 21 | mittel, **behoben (Prompt 218)** | Export am Handy: Der Hinweis nach dem Speichern liegt zum Teil hinter der unteren Leiste. | ja | js/ui/export.js:150 |
| 22 | mittel, **behoben (Prompt 218)** | Handy: Regler sind nur 16 Pixel hoch, empfohlen sind 44. | ja | css/style.css:71, 755 |
| 23 | mittel, **behoben (Prompt 218)** | Handy quer: Es erscheint die Laptop-Ansicht mit kleinen Knöpfen. | nein | css/style.css:212, 755 |
| 24 | mittel, **behoben (Prompt 218)** | Kasten in 844 bis 960 Pixel breiten Fenstern: Hinweis zum Drehen und Legende liegen übereinander. | ja | css/style.css:92 |
| 25 | klein, **behoben (Prompt 220)** | Geladene STL mit Deckel: Maß in Liste und Dateiname zählt den Deckel mit. | nein | js/ui/export.js:35 |
| 26 | klein, **behoben (Prompt 220)** | Box mit Stapelrand und Deckel: Maß des Deckels in der Liste stimmt nicht. | nein | js/ui/export.js:31 |
| 27 | klein, **behoben (Prompt 220)** | Maßfeld steht auf 400 und wird geleert: Die Meldung spricht von „mehr als 400 mm“. | nein | js/ui/formular.js:39 |
| 28 | klein, **behoben (Prompt 220)** | Nach dem Merken direkt zum Export: gelbe Warnung „es fehlt eine Eingabe“, obwohl die Liste stimmt. | nein | js/ui/pruefung.js:89 |
| 29 | klein, **behoben (Prompt 220)** | „Die Liste bleibt nur, solange die Seite offen ist“ stimmt nicht mehr, sie übersteht das Neuladen. | im Code | js/ui/export.js:212 |
| 30 | klein, **behoben (Prompt 220)** | Schild mit langem Namen: Der Regler zeigt 14 mm, gebaut werden 5,5 mm. Der Hinweis liegt unter dem Bildrand. | nein | js/geometrie/schrift.js:121 |
| 31 | klein, **behoben (Prompt 220)** | Meldung nennt die „Ausgangslage“, die in der App nirgends so heißt. | nein | js/operationen/operationen.js:12, 14 |
| 32 | klein, **behoben (Prompt 220)** | Chat am Minutenlimit: kein Knopf „Nochmal versuchen“. | nein | js/chat/chat.js:399 |
| 33 | klein, **behoben (Prompt 220)** | Film bei niedrigem Fenster: zweite Textzeile abgeschnitten. | nein | css/startbild.css:69 |
| 34 | klein, **behoben (Prompt 220)** | „Eingaben“, „Bauschritte“ und andere sind für Vorleseprogramme keine Überschriften. | nein | index.html |
| 35 | klein, **behoben (Prompt 220)** | Druckerzeile auf 320 Pixel: Das Maß bricht mitten in der Zeile um. | nein | css/style.css:492 |
| 36 | klein, **behoben (Prompt 220)** | „In den nächsten Etappen“: „Etappe“ ist laut Wortliste nur intern. | nein | js/ui/schritte.js:214 |
| 37 | klein, **behoben (Prompt 220)** | Grenze im Chat nennt „Operation“, ein nicht erlaubtes Wort. | nein | js/katalog/katalog.js:117 |
| 38 | klein, **behoben (Prompt 220)** | „Passwort vergessen“: Titel bleibt „Anmelden“, der Cursor springt auf „Schließen“. | nein | js/konto/konto.js:29–58 |

**Nur Lioba:** Die Datenschutzseite ist öffentlich, aber als „Entwurf“ markiert. Name, Anschrift, E-Mail und der Vertragspartner bei Supabase sind Platzhalter (datenschutz.html:21–47).

## Ideen der Prüfer (keine Fehler)

- Schublade: Kasten auf die genannten Maße stellen, Boxgröße ausrechnen, Boxen gleich hineinlegen; im Kasten „Gleichmäßig aufteilen“.
- Beim Warten auf den Chat ein Knopf „Abbrechen“.
- Nach „Rückgängig“ die Chat-Antwort als zurückgenommen kennzeichnen.
- Alltagswörter ergänzen: „Köcher (z. B. Handy, Fernbedienung)“, „Strecken (länger oder kürzer)“.
- Foto-Fenster: sagen, dass die Tiefe noch fehlt, solange „Übernehmen“ grau ist.

## Nicht geprüft

Anmelden und Speichern im Konto, Online-Suche, echte Handys und andere Browser als Chrome, Kamera-Ansicht, Teilen, echte Fotos und große Scans,
Öffnen der Dateien im Slicer, Vorleseprogramme. Echte KI: 12 Anfragen, Antworten können jedes Mal anders ausfallen.
