# Wortliste – Fit the Space

Verbindlich für alle sichtbaren Texte der App: Knöpfe, Hinweise, Meldungen, Hilfetexte hinter dem „i“, Datenschutzseite
und die Antworten des Chats (Regel im Vermittler, `vermittler/kern.js`). Entstanden in Prompt 159 nach der Prüfung mit dem
Leitfaden „Feinschliff“. Grundsatz 7 in `docs/design-und-uebernahme.md` gilt weiter: sachlich, Begriffe aus dem 3D-Druck,
keine CAD-Begriffe.

**Regel:** Ein Wort für eine Sache. Kommt ein neues Wort dazu oder ändert sich eines, zuerst hier eintragen, dann in der
App ändern – und ganze Wendungen ersetzen, nicht nur das Wort, damit die Grammatik stimmt.

## Begriffe

| Wort | Bedeutung | Nicht verwenden |
|---|---|---|
| **Schritt** | eine der drei Seiten: „Schritt 1 von 3 · Wunsch“, „Anpassen“, „Export“ | – |
| **Bauplan** | die ganze Liste aus Eingaben, Bauschritten und Ergebnis: „Dein Bauplan“ (Schritt Wunsch), „in den Bauplan übernommen“; im Schritt Anpassen ohne eigene Überschrift, Ortsangaben dort „unten bei den Bauschritten“ (Prompt 174) | Arbeitsschritte, Kette |
| **Eingaben** | Gruppe im Bauplan: Maße, Gegenstand, Modell, Querschnitt, Normteil | – |
| **Bauschritt** | ein Eintrag im Bauplan, der das Teil formt (Grundkörper, Zusatz, Unterteilen, Mulde …); Gruppe „Bauschritte“; neue über „+ Bauschritt hinzufügen“ am Ende der Gruppe (ohne Grundkörper: „+ Grundkörper wählen“) | Arbeitsschritt, Operation, Glied, Baustein, „+ Ergänzen“ |
| **Grundkörper** | die Grundform: Box, Schale, Köcher, Konsole, Leiste, Schild, Adapter, Fuß | – |
| **Zusatz** | was zum Grundkörper dazukommt: Deckel, Stapelbar (Stapelrand), Befestigung, Beschriftung | Baustein |
| **Box** | das gedruckte Behältnis („In einer Box einlegen“, „Größe der Box“) | Kiste (für das gedruckte Teil) |
| **Kasten** | der Ort in der Anordnung, in dem Boxen stehen („Im Kasten“) | – |
| **Schublade, Kiste, Regalfach** | nur als echte Orte, als Beispiel („z. B. einer Schublade, Kiste oder eines Regalfachs“) | für das gedruckte Teil |
| **Gegenstand** | eine geladene Datei oder ein Foto-Umriss, der gehalten oder eingelegt wird („Gegenstand · loeffel.stl“, „Gegenstand vom Foto“) | Netz |
| **Modell** | eine geladene Datei, die selbst verändert wird und zum Bauteil wird („Modell · halter.stl“, Weg „Modell ändern“) | Netz |
| **Scan** | nur, wenn sicher ein gescannter Gegenstand gemeint ist („offene Stellen im Scan“) | – |
| **Scan oder STL** | die Datei, solange ihr Zweck offen ist, und als Name der Eingabe im Katalog | Netz |
| **STL** | das Dateiformat; die App nimmt nur STL an („+ Modell (STL) laden“, „STL-Dateien werden nicht gespeichert“) | – |
| **Bauteil** | was am Ende gedruckt wird | – |
| **Teil** | Kurzform von Bauteil, vor allem in der Anordnung („Teil hinzufügen“, „Alle Teile entfernen“) | – |
| **Halterung** | Oberbegriff für alles, was an Wand, SKÅDIS-Platte oder Tür hängt | – |
| **Dicker oder dünner** | Bauschritt: alle Wände gleichmäßig dicker oder dünner, z. B. für mehr Spiel (Prompt 173) | Versetzen |
| **Loch oder Mulde ausschneiden** | Bauschritt: Bohrung, Mulde oder Kanal aus dem Teil schneiden; im Bauplan kurz „Ausschneiden · …“ (Prompt 173) | Abziehen |
| **Halter** | eine bestimmte Halterung, z. B. „Halter um den Gegenstand“ (Formhalter) | – |
| **In seiner Form** | dritte Art im Köcher mit Gegenstand (neben „In einer Mulde“ und „Lose im Köcher“): Hülle in der Form des Gegenstands auf einer Rückwand; im Bauplan heißt der Grundkörper dann „Halter um den Gegenstand“ (Prompt 171) | Formhalter (nur intern) |
| **Maße** | Zahlen in mm („Maße · Box“, „Eigene Maße“) | – |
| **Größe** | wie groß etwas insgesamt ist, ohne Einzelmaße („Größe der Box: Passend zu den Gegenständen“) | – |
| **Grenze** | was die App nicht kann; Kasten „! Grenze · Eingabe / Bauschritt / Ergebnis“, „! Grenze vom Chat · …“ | Operation |
| **Neu beginnen** | untere Leiste: alles zurücksetzen | Neu anfangen |
| **Alle Teile entfernen** | Anordnung: alle Teile von Wand oder Kasten nehmen, die Größe bleibt | Neu anfangen |
| **Entfernen** | ein Teil, einen Bauschritt, einen Gegenstand oder ein Modell herausnehmen | – |
| **Löschen** | endgültig: Konto, gespeicherter Drucker, gespeichertes Projekt | – |
| **Mit der Kamera ansehen** | Knopf für die Kamera-Ansicht (Wand und Schublade) | An meiner Wand ansehen |
| **Kamera-Ansicht** | in Meldungen; Fenstertitel „An meiner Wand“ bzw. „In meiner Schublade“ | Wandansicht |

Interne Wörter bleiben im Code und in Kommentaren erlaubt (Kette, Glied, Netz, Operation, Baustein, Etappe), erscheinen
aber nie in der Oberfläche oder in der Chat-Antwort.

## Schreibweisen

- **Anrede:** immer „du“ (du, dein, dir) – nie „Sie“. Der Vermittler wandelt Sie-Wendungen des Sprachmodells um.
- **Maße:** Zahl, Leerzeichen, Einheit: „30 mm“, „20 × 15 cm“ mit „×“, nicht „x“. Komma als Dezimalzeichen: „2,4 mm“.
- **Anführungszeichen:** deutsch „…“, Namen von Knöpfen in Anführungszeichen: „+ Bauschritt hinzufügen“.
- **Striche:** Gedankenstrich „–“ mit Leerzeichen, Auslassung „…“, Apostroph ’ („So geht’s“).
- **Großbuchstaben:** Knöpfe der Klasse `.btn` stehen per CSS in Großbuchstaben, deshalb dort kein „ß“ (Grundsatz 7).
- **Meldungen:** erst was ist, dann was man tun kann („Stattdessen: …“); bei korrigierten Zahlen „! Mindestens 30 mm – auf
  30 mm gesetzt.“ (Prompt 157).
- **Erklärungen** stehen hinter dem „i“; sichtbar bleiben nur Name und Kerndaten.
