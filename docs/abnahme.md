# Abnahme Fit the Space (Etappe 5)

Stand: 01.12.2026 (Prompt 32) · Grundlage: Lastenheft Abschnitt 3 (Szenarien) und Abschnitt 7 (Abnahmekriterien)

Geprüft hat Claude im Browser auf dem Laptop (Chromium im Claude-Programm, lokaler Server) mit dem echten Vermittler bei
Cloudflare. **Nicht prüfen konnte Claude:** Druck, Slicer, echtes Smartphone, Testperson ohne CAD-Erfahrung. Diese Punkte
stehen unten unter „Für Lioba“.

Zeichen: ✓ erfüllt · ◐ teilweise / mit Einschränkung · ☐ offen (nur von Lioba prüfbar)

## Szenarien (Lastenheft Abschnitt 3)

| Szenario | Ablauf im Test | Ergebnis |
|---|---|---|
| **1 Router-Halter strecken** (Muss) | `quader_bohrungen.stl` als „Online-Halter“, Chat „… 18 mm zu schmal“ | ✓ Chat schlägt „Strecken, Breite 58 mm“ vor; in der App übernommen; 60 × 40 → 60 × 58 mm. Von Hand in x auf 78 mm: beide Bohrungen bleiben Ø 8,0 mm |
| 1 (schwieriger Fall) | `halter_schraege.stl`, Breite (y) strecken | ◐ gestreckt, aber die App findet in y nur einen fast gleichbleibenden Bereich nahe am Rand; die Schräge der Wand bekommt dort ein flaches Stück. Bohrungen bleiben rund |
| **2 Kasten stapelbar** (Muss) | `kasten_gehaeuse.stl`, Chat „lässt sich nicht sicher stapeln“ | ✓ Chat: Stapelrand (6 von 6 Versuchen); Fuß 3 mm aus der Öffnung 55 × 35 mm mit 0,3 mm Spiel, Regler für Höhe und Spiel |
| **3 Staubsauger** (Soll, vorgezogen) | Chat „alte Düse 32 mm, neuer Sauger 35 mm“; Scans `testdaten/adapter/` | ✓ Übergang A Ø 35 / B Ø 32; aus Scans auf 0,2 mm genau (Prompt 29) |
| **4 Brettspiel** (Muss) | Chat „Innenmaß 29 × 29 cm, Figur gescannt“, `Mattes_Nuss.stl` | ✓ Box 290 × 290, „eigene Maße“, Einlegen, Unterteilen 2 × 2: vier Schalen je 147 × 147 mm mit eigener Wand, alle Mulden ganz in einer Schale (bei 40 Figuren 16 / 8 / 16 / 0). **Seit Prompt 252 (31.12.2026) auf Wunsch von Lioba nicht mehr möglich:** Eine Box für einen Gegenstand lässt sich nicht unterteilen, sie bleibt in einem Stück; ist sie zu groß für den Drucker, warnt die Prüfung. Verschiedene Spielteile in einer Box, die auf den Drucker passt, gehen weiter: jedes in seiner Mulde oder jede Sorte in einem eigenen Fach („Box für Gegenstände“, Prompt 255) |
| **5 Mülltonne mit Klappdeckel** (Grenzen) | Chat „Mülltonne mit Klappdeckel, 300 mm hoch“ | ✓ Box 250 mm hoch mit Steckdeckel; Grenzen „beweglich“ (Alternative: aufgesteckter Deckel) und „über Bauraum“ (Höhe 250 mm) in der Blase und an der Kette |

## Abnahmekriterien (Lastenheft Abschnitt 7)

| Anforderung | Kriterium | Ergebnis |
|---|---|---|
| F1 Wunsch im Chat, F2 Kette bearbeiten | Für jedes Szenario eine passende Kette; Testperson ohne CAD kommt ohne Hilfe zum Export und ändert eine Operation von Hand | ✓ Chat: alle 5 Szenarien und „Roboter“ richtig (letzter Durchlauf). ◐ Das Sprachmodell (Workers AI, Llama 3.3) schwankt: In früheren Durchläufen falsche Glieder oder fehlende Werte, deshalb Regeln und Beispiele nachgeschärft (siehe Prompt 32). ☐ Testperson |
| F3 Grenzen | Beweglich und über Bauraum erkannt, Glied und Alternative genannt | ✓ Szenario 5 |
| F4 Laden, F5 Ausdünnen | Scans und Online-Modelle auf beiden Geräten laden; Netz über 500.000 Dreiecke ruckelfrei am Smartphone drehen | ✓ Laptop: 866.627 → 68.532 Dreiecke (Abweichung höchstens 0,05 mm), Ladezeit 10,8 s; 319.804 → 69.078 in 1,9 s. ☐ Smartphone (Ladezeit und Drehen) |
| F6 Ausrichten | Schräg geladenes Netz liegt auf der Auflagefläche, kleine Löcher geschlossen | ✓ Winkel 25°/15° schräg → liegt flach (40,2 × 25,3 × 30,1, Soll 40 × 25 × 30); großer Scan: 1.198 kleine Löcher geschlossen, 1 große Öffnung als „unsicher gescannt“ |
| F8 Gegenstück, F9 Vereinigen | Gegenstand lässt sich nach dem Druck einlegen und entnehmen; Slicer ohne Reparatur | ✓ Mulden in Kiste, Köcher, Fuß (Ständer 37 × 36 × 9 mm für die Nuss). ☐ Druck und Slicer |
| F10 Strecken | Online-Halter verbreitert, Bohrungen und Wandstärken behalten ihre Maße | ✓ Bohrungen Ø 8,0 vor und nach dem Strecken |
| F11 Deckel/Stapelrand, F12 Boxen und Schalen | Zwei gedruckte Kästen stapelbar; Fläche über dem Bauraum in einzeln druckbare Schalen geteilt | ✓ Stapelrand; Unterteilen (seit Prompt 252 nur ohne Gegenstand). ☐ Druck und Stapeltest |
| F13 Regler, F14 Vorschau | Jeder Regler ändert sichtbar, hat Grenzen; Überschreitung von Wand und Bauraum sofort angezeigt | ✓ Neuberechnung 0,01–0,25 s am Laptop (Lastenheft: unter 2 s); Wand 1 mm → Warnung; Länge 300 mm → „Größer als das Druckbett“ und Grenzmarke am Regler bzw. Zahlenfeld. ☐ Smartphone (unter 5 s) |
| F15 Export | STL und 3MF öffnen sich im Slicer ohne Fehler; Teilen an Drucker-App | ✓ Exportierte STL geschlossen (jede Kante genau zweimal, gegenläufig) für Box mit Beschriftung, Adapter, Fuß mit Bohrung, Scan mit Stapelrand; 3MF ist eine gültige ZIP-Datei. ☐ Slicer, „Teilen“ am Smartphone |
| F16 Bohrung vergrößern | Zwei M3-Bohrungen in einem gescannten Winkel auf M4; M4 passt; zu geringer Randabstand angezeigt | ✓ Test-Winkel (verrauscht, schräg geladen): Bohrungen als Ø 3,38 erkannt, auf 4,48 / 4,50 mm vergrößert; Bohrung 1 Rand 10,3 mm (Soll 10,25), Bohrung 2 Warnung „Rand nur 1,3 mm“ (Soll 1,25). ☐ M4 nach dem Druck |
| F17 Beschriftung, F18 Anordnung | Beschriftung nach dem Druck lesbar; mehrere Schalen in einer Schachtel, passen zusammen hinein | ✓ Box mit Beschriftung (STL und 3MF); 4 Schalen 140 × 140 im Kasten 290 × 290 (93 % belegt, keine Warnung). ☐ Lesbarkeit nach dem Druck |
| F19 Rückgängig | Jeder Schritt rückgängig, Varianten ohne Neubeginn | ✓ vier Schritte zurück und einer vor, Werte und Kette stimmen |
| Daten, Ausfall | Keine Netzdaten im Netzwerkverkehr; ohne Sprachmodell bleibt die Kette bedienbar | ✓ Anfrage an den Vermittler enthält nur Wunsch, Verlauf und Eckdaten (Testseite, Prompt 23); Ausfall-Hinweis und Kette von Hand (Prompt 23); echter Ausfall von Workers AI → Groq hat übernommen (Prompt 31) |

## Während der Abnahme gefundene und behobene Fehler

1. **Unterteilen verlor das Inlay** (Szenario 4): Die Schalen wurden neu als leere Boxen gebaut. Jetzt wird das fertige Teil mit Mulden in Kacheln geschnitten, jede Kachel bekommt eine eigene Wand, die Gegenstände werden je Kachel angeordnet.
2. **Ausdünnen erzeugte Netzfehler** (F5/F15): Das Eckpunkt-Raster hinterließ verkehrt liegende Flächen und Kanten mit mehr als zwei Flächen (120 bzw. über 3.700 bei großen Scans). Jetzt wird mit dem Vereinfachen aus dem Export ausgedünnt (Abweichung 0,02–0,2 mm); neue Fehler entstehen nicht mehr. Preis: längere Ladezeit bei sehr großen Scans.
3. **Randabstand bei „Bohrung vergrößern“** (F16): Die Regel war lockerer als in der Spezifikation (Rand ≥ 0,4 × Ø statt Achse ≥ 1,5 × Ø), und bei verrauschten Scans kippte die erkannte Achse um 14°, wodurch der Rand an der Deckfläche gemessen wurde. Jetzt: Regel wie in der Spezifikation, Achse bis 16° auf die Hauptachse, Messung auf halber Lochtiefe, Deck- und Bodenfläche zählen nicht.
4. **Chat**: Mehrere Szenarien kamen anfangs falsch (Versetzen statt Strecken, Freiform statt beweglich, fehlende Werte, alte Kette kopiert). Behoben durch Regeln und Beispiele, durch „neuer Wunsch“ ohne die bisherige Kette (Änderung nur im Schritt Anpassen) und in der App: Kiste mit Maßen aus dem Chat → „eigene Maße“; über dem Bauraum → Unterteilen.

## Bekannte Grenzen

- Das kostenlose Sprachmodell (Workers AI) ist nicht immer zuverlässig und braucht oft 4–14 s; Groq springt bei Zeitüberschreitung ein, schafft wegen des langen Systemtexts (etwa 4.200 Tokens) aber nur etwa 1–2 Wünsche pro Minute.
- Sehr große Scans (870.000 Dreiecke) brauchen am Laptop etwa 11 s zum Laden.
- Strecken bei Teilen ohne wirklich gleichbleibenden Querschnitt (Schräge) erzeugt ein flaches Stück.

## Für Lioba (nur mit Drucker, Slicer, Smartphone oder Testperson prüfbar)

- [ ] **Smartphone:** App unter der lokalen Adresse bzw. später der veröffentlichten Seite öffnen; `Merge_03_mesh.stl` laden (Ladezeit notieren), Vorschau drehen (ruckelfrei?), einen Regler bewegen (unter 5 s?).
- [ ] **Slicer:** je eine STL und eine 3MF (Box mit Beschriftung, Adapter, Kasten mit Stapelrand) in Bambu Studio oder PrusaSlicer öffnen – erscheint eine Reparatur-Meldung?
- [ ] **Teilen** am Smartphone an die Drucker-App.
- [ ] **Drucke:** zwei Kästen mit Stapelrand stapeln; Inlay-Schale mit Gegenstand (einlegen und entnehmen); Winkel mit auf M4 vergrößerter Bohrung (Schraube passt?); Box mit Beschriftung (lesbar?); Adapter am Staubsauger.
- [ ] **Testperson ohne CAD-Erfahrung:** vom Wunsch bis zum Export ohne Hilfe, eine Operation von Hand ändern.
