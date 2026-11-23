# FIT THE SPACE – Hinweise für Claude

Neue Web-App aus zwei eigenen Prototypen: Fill the Space (`../fill-the-space.github.io`, Basis, bleibt unverändert) und Shape the Scan (`../stl-parametrisch-app`, nur Quelle für Logik und Testdaten).

**Zuerst lesen:** `docs/design-und-uebernahme.md` (verbindliche Spezifikation: Design, Dateien, offene FRAGEN, Etappen) und `Fit-the-Space_Aufgabe-6.pdf` (Lastenheft und Design Brief).

## Arbeitsweise

- Antworten auf Deutsch. Lioba arbeitet nicht mit dem Terminal, sondern mit GitHub Desktop – keine Terminal-Befehle von ihr verlangen, Klickanleitungen geben.
- **Protokoll (immer, ohne Nachfrage):** Jeder Prompt, der etwas ändert oder eine wichtige Entscheidung auslöst, wird in `prompt-log.md` im genauen Wortlaut eingetragen (Skill `app-prompt-protokoll`; Vorlage auch in `../fill-the-space.github.io/docs/DOKUMENTATION-VORGABE.md`). Das Protokoll ist Grundlage für den Projektbericht an der FH. Nummern laufen weiter, Fehler ehrlich festhalten, Screenshots nach `prompt-log-bilder/<Nr>-….png`, nach 3–8 Prompts eine Etappen-Zusammenfassung.
- Am Ende jeder Antwort die Commit-Nachricht „Prompt <Nr.>: <Titel>“ nennen.
- Kein Framework, kein Build-Schritt, Geometrie nur im Browser, Netze nie hochladen; einziger Server ist der Vermittler für das Sprachmodell.
