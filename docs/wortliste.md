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
| **Schritt** | eine der drei Seiten: „Schritt 1 von 3 · Wunsch“, „Anpassen“, „Export“; am Handy in Anpassen und Export kurz „2/3 · Anpassen“, „3/3 · Export“ (Prompt 201) | – |
| **Bauplan** | die ganze Liste aus Eingaben, Bauschritten und Ergebnis: „Dein Bauplan“ (Schritt Wunsch), „in den Bauplan übernommen“; im Schritt Anpassen ohne eigene Überschrift, Ortsangaben dort „unten bei den Bauschritten“ (Prompt 174) | Arbeitsschritte, Kette |
| **Eingaben** | Gruppe im Bauplan: Maße, Gegenstand, Modell, Querschnitt, Normteil; am Handy ohne Überschrift, Ortsangaben deshalb nur „oben“ (Prompt 260) | „Oben unter „Eingaben““ |
| **STL laden · Fotografieren** | die beiden Knöpfe in der Karte „Gegenstand“ (beim Modell nur „STL laden“), am Handy und am Computer gleich; am Computer steht im Feld klein dazu „oder Datei hier ablegen“ (Prompt 260, 263) | STL hier ablegen oder auswählen |
| **Feineinstellungen** | am Handy zugeklappt beim Gegenstand: Größe, Standfläche, Luft, Spiel, Tiefe, Fingermulde (Prompt 260) | Erweitert, Mehr |
| **Bauschritt** | ein Eintrag im Bauplan, der das Teil formt (Grundkörper, Zusatz, Unterteilen, Mulde …); Gruppe „Bauschritte“; neue über „+ Bauschritt hinzufügen“ am Ende der Gruppe (ohne Grundkörper: „+ Grundkörper wählen“) | Arbeitsschritt, Operation, Glied, Baustein, „+ Ergänzen“ |
| **Grundkörper** | die Grundform: Box, Box mit Fächern, Köcher, Konsole, Leiste, Schild, Adapter, Fuß | – |
| **Box mit Fächern** | flache Box mit Trennwänden für Kleinteile, bis Prompt 254 „Schale“ (im Code weiter `schale`); in den Maßen und in Meldungen nur „Box“ (Prompt 255) | Schale, Sortierbox |
| **Box für Gegenstände** | Knopf im Schritt Wunsch: Box, in die man einen oder mehrere Gegenstände legt, jeder in seiner Mulde oder jede Sorte in einem eigenen Fach (Prompt 255) | Anpassen, Inlay |
| **Eine Box / Mehrere Boxen** | Schalter oben bei „Box für Gegenstände“: alles zusammen in einer Box, oder einzelne Boxen, die zusammen eine Schachtel füllen und einzeln gefüllt werden; am Anfang gleich groß (Prompt 262, 266) | Inlay, Einsätze |
| **Box 1, Box 2 …** | die einzelnen Boxen im Plan, von oben gesehen, hinten links beginnend; Meldungen beginnen damit: „Box 1: „Spielkarten“ ist 6 mm zu lang“ (Prompt 262) | Fach 1, Kachel |
| **Nebeneinander · Hintereinander** | Zähler für die Anzahl der Boxen im Plan (Prompt 262) | Spalten, Reihen |
| **Länge · Breite (einer Box)** | Felder unter dem Plan für die angetippte Box; die Breite gilt für die ganze **Reihe** (Boxen nebeneinander) (Prompt 266) | Größe X/Y, Spalte |
| **Alle gleich groß** | Knopf darunter: alle Boxen der Schachtel wieder gleich lang und breit (Prompt 266) | Zurücksetzen |
| **Gruppe 1, Gruppe 2 …** | mehrere Boxen, die zusammen als ein Teil im Kasten stehen; die Nummer ist die im Kasten. Ab zwei Teilen im Kasten steht links „Du änderst: Gruppe 2“ und „Gruppe 2 · Box 1“, bei „Alle gleich“ „Alle Gruppen“ (Prompt 268) | Teil 2, Schachtel 2, Baugruppe, Boxengruppe |
| **Mehrere Stücke: Automatisch · Übereinander · Nebeneinander · Beides** | wie mehrere gleiche Gegenstände lose im Fach liegen; „Automatisch“ gibt es nur bei mehreren Boxen: Die App verteilt die Stücke nach Platz (Prompt 144, 267) | Verteilung, Anordnung |
| **Schachtel** | die Verpackung, in die mehrere Boxen gestellt werden, z. B. die eines Spiels: „Maße · Schachtel“ (Prompt 262) | für das gedruckte Teil |
| **Zusatz** | was zum Grundkörper dazukommt: Deckel, Stapelrand, Befestigung, Beschriftung; Knöpfe bei „Maße“; mit Gegenstand oder ohne Maße-Karte unter „+ Bauschritt hinzufügen“ (Prompt 206, 234) | Baustein |
| **Box** | das gedruckte Behältnis („In einer Box einlegen“, „Größe der Box“) | Kiste (für das gedruckte Teil) |
| **Kasten** | der Ort, in dem Boxen stehen („Im Kasten“) | – |
| **Schublade, Kiste, Regalfach** | nur als echte Orte, als Beispiel („z. B. einer Schublade, Kiste oder eines Regalfachs“) | für das gedruckte Teil |
| **Gegenstand** | eine geladene Datei oder ein Foto-Umriss, der gehalten oder eingelegt wird („Gegenstand · loeffel“, „Gegenstand vom Foto“) | Netz |
| **Modell** | eine geladene Datei, die selbst verändert wird und zum Bauteil wird („Modell · halter“, Weg „Modell ändern“) | Netz |
| **Scan** | nur, wenn sicher ein gescannter Gegenstand gemeint ist („offene Stellen im Scan“) | – |
| **Scan oder STL** | die Datei, solange ihr Zweck offen ist, und als Name der Eingabe im Katalog | Netz |
| **STL** | das Dateiformat; die App nimmt nur STL an („+ Modell (STL) laden“, „STL-Dateien werden nicht gespeichert“) | – |
| **Bauteil** | was am Ende gedruckt wird | – |
| **Teil** | Kurzform von Bauteil, vor allem im Kasten und an der Wand („Teil hinzufügen“, „Alle Teile entfernen“) | – |
| **Halterung** | Oberbegriff für alles, was an Wand, SKÅDIS-Platte oder Tür hängt | – |
| **Dicker oder dünner** | Bauschritt: alle Wände gleichmäßig dicker oder dünner, z. B. für mehr Spiel (Prompt 173) | Versetzen |
| **Loch oder Mulde ausschneiden** | Bauschritt: Bohrung, Mulde oder Kanal aus dem Teil schneiden; im Bauplan kurz „Ausschneiden · …“ (Prompt 173) | Abziehen |
| **Ausschnitt** | Legende der Vorschau: der dunkle Körper, der gerade weggeschnitten wird; trifft er nichts, steht in der Vorschau „Schneidet das Bauteil nicht“ (Prompt 221) | Schnittkörper |
| **Fingermulde** | runde Vertiefung neben dem eingelegten Gegenstand, damit man ihn herausnehmen kann; je Gegenstand an/aus, Lage und Größe (Prompt 223) | Griffmulde, Fingerloch |
| **Ausschnitt ausblenden / einblenden** | Knopf in der Vorschau über „Maße ausblenden“; bei „Einlegen“ heißt er „Fingermulde ausblenden / einblenden“ (Prompt 226) | ausschalten, verstecken |
| **Größe der Bohrung** | Auswahl M3 bis M8 im Bauschritt mit der Bohrung, darunter „Schraube M4 → Loch 4,5 mm“; keine eigene Karte bei den Eingaben (Prompt 224) | Karte „Normteil · Schraube“ |
| **Senkung** | die schräge Erweiterung eines Lochs für den Schraubenkopf; „Senkung bleibt“, „die Senkung geht darin auf“ (Prompt 275) | Kegel, Ansenkung |
| **Halter** | eine bestimmte Halterung, z. B. „Halter um den Gegenstand“ (Formhalter) | – |
| **In seiner Form** | dritte Art im Köcher mit Gegenstand (neben „In einer Mulde“ und „Lose im Köcher“): Hülle in der Form des Gegenstands auf einer Rückwand; im Bauplan heißt der Grundkörper dann „Halter um den Gegenstand“ (Prompt 171) | Formhalter (nur intern) |
| **Maße** | Zahlen in mm („Maße · Box“, „Eigene Maße“) | – |
| **Größe** | wie groß etwas insgesamt ist, ohne Einzelmaße („Größe der Box: Passend“; bis Prompt 260 „Passend zum Gegenstand“) | – |
| **Grenze** | was die App nicht kann; Kasten „! Grenze · Eingabe / Bauschritt / Ergebnis“, „! Grenze vom Chat · …“ | Operation |
| **Neu beginnen** | untere Leiste: alles zurücksetzen; am Handy kurz „+ Neu“ (Prompt 205). „So geht’s“ steht am Handy in der Schrittliste (Prompt 202) | Neu anfangen |
| **Zum Export** | grüner Knopf in der unteren Leiste, nur im Schritt Anpassen; im Schritt Wunsch führt die Auswahl selbst oder „Bearbeiten“ weiter. Zurück geht es oben über die Schritte (Prompt 253, 254) | Weiter, Zurück (als Knöpfe für die Schritte) |
| **Rückgängig ↶ / Wiederholen ↷** | die beiden Pfeile in der unteren Leiste: letzte Änderung zurücknehmen und wieder herstellen; die Wörter stehen in Meldungen (Prompt 253) | Zurück, Vor |
| **Bearbeiten · Duplizieren · Drehen · Stapeln · Entfernen** | Knöpfe direkt am ausgewählten Teil im Kasten oder an der Wand; „Bearbeiten“ nur am Handy, am Computer stehen die Maße links daneben. Zurück geht es über den Umschalter „Einzelteil | Kasten“ oben (Prompt 269) | Teil bearbeiten |
| **Alle Teile entfernen** | alle Teile von Wand oder Kasten nehmen, die Größe bleibt; „Rückgängig“ holt sie zurück (Prompt 196) | Neu anfangen |
| **Entfernen** | ein Teil, einen Bauschritt, einen Gegenstand oder ein Modell herausnehmen | – |
| **Löschen** | endgültig: Konto, gespeicherter Drucker, gespeichertes Projekt | – |
| **Mit der Kamera ansehen** | Knopf für die Kamera-Ansicht (Wand und Schublade) | An meiner Wand ansehen |
| **Größer als das Druckbett** | Teil passt in der Fläche nicht auf den Drucker; „Zu hoch für den Drucker“, wenn nur die Höhe nicht passt; beides: „Größer als das Druckbett und zu hoch“ – in Anpassen und Export gleich (Prompt 194) | Zu groß für den Drucker, Größer als der Drucker |
| **L · B · H** und **B · T · H** | Maßlinien und Maßanzeige in der Vorschau, immer wie die Felder links: bei Box, Box mit Fächern, Fuß und geladenen Modellen Länge, Breite, Höhe (L, B, H), sonst Breite, Tiefe, Höhe (B, T, H). Bei Box mit Deckel nur die Box (Prompt 194, 212) | B und T bei der Box |
| **+ Gegenstand hineinlegen** | Karte bei Box, Box mit Fächern, Köcher und Fuß; bei Konsole, Leiste und Halter „+ Gegenstand halten“ (Prompt 194) | + Gegenstand dazu |
| **Außenmaße der Box** | Überschrift der Maße bei jeder Box, auch mit Fächern (Prompt 194, 255) | – |
| **Modell ändern** | Weg im Schritt Wunsch (Prompt 194) | STL ändern |
| **Im Kasten** | Umschalter der Vorschau am Computer; am Handy aus Platzgründen kurz „Kasten“ | – |
| **Im Kasten ansehen** | Knopf unter der Chat-Antwort am Handy, wenn der Chat mehrere Boxen gebaut hat (Prompt 271) | Zur Anordnung |
| **Kamera-Ansicht** | in Meldungen; Fenstertitel „An meiner Wand“ bzw. „In meiner Schublade“ | Wandansicht |
| **im Kasten / an der Wand** | sichtbarer Ort der Teile, je nach Wandart auch „an der SKÅDIS-Platte“, „an der Tür“ („alle 3 Teile im Kasten“) – „Anordnung“ nur intern (Prompt 196) | Anordnung |
| **Adapter** | Grundkörper und Bauschritt („Adapter · Übergang 15 mm …“); „Übergang“ nur für das schräge Mittelstück zwischen den Steckenden („Länge des Übergangs“) (Prompt 196) | Übergang (als Name des Grundkörpers) |
| **Stückzahl** | wie oft das Teil gedruckt wird (unter „Ergebnis“); liegt es schon im Kasten oder an der Wand: „Stückzahl im Kasten“, „Stückzahl an der Wand“ = Anzahl gleicher Teile dort (Prompt 207) | Anzahl (als Name des Feldes) |
| **Boxen im Kasten: Alle gleich / Unterschiedlich** | Schalter ab zwei Boxen im Kasten: Eine Änderung gilt für alle Boxen oder nur für die ausgewählte (Prompt 213); bei mehreren Boxen „Gruppen im Kasten“, in der Karte „Boxen“ (Prompt 268) | Nur dieses Teil, Änderungen gelten für |
| **Kein Bild** | Feld in den Suchergebnissen, wenn ein Treffer kein Vorschaubild hat (Prompt 250) | Name der Plattform im Bildfeld |
| **Alle Filme** | Überschrift über der Filmauswahl am Handy (Prompt 208) | Weitere Filme |
| **Wandhalter · Ordnung nach Maß · Adapter für Rohre · Modell ändern** | Namen der vier Filme, im Startbild und in der Auswahl gleich (Prompt 273, 274) | Mit dem Chat, Foto und Kamera, Halter (als Filmname) |
| **SKÅDIS-Platte** | die Lochplatte von IKEA, überall gleich: Titel, Knopf „An der SKÅDIS-Platte“, „Teil 2 an der SKÅDIS-Platte“; „SKÅDIS“ allein nur als Name der Befestigung (Schrauben · Türhaken · SKÅDIS) und als Kurzform am Handy (Prompt 198) | SKÅDIS-Lochplatte, Lochplatte, IKEA-Lochplatte |
| **Maße mit Tiefe** | Einheit an jedem Maß: „48 × 12 mm, 3,9 mm tief“, „Ø 8 mm, 5 mm tief“ (Prompt 198) | „48 × 12, 3,9 tief mm“ |
| **Beispiel** | Legende der Vorschau: durchscheinender Platzhalter, solange kein Gegenstand geladen ist – bei Köcher, Konsole, Leiste, Halter und Fuß gleich (Prompt 200) | Gegenstand (solange nichts geladen ist) |
| **Passt nicht** | Legende für gelbe Teile im Kasten und an der Wand; der Grund steht direkt unter den Maßen (Prompt 214). Mit rotem Punkt: ein Gegenstand, der nicht in seine Box passt (Prompt 270) | – |
| **Vorschlag übernehmen** | Knopf im Chat, wenn man beim Warten selbst weitergebaut hat: Erst der Klick ändert den Bauplan (Prompt 218) | Überschreiben |
| **Boden unten, Rückwand unten, Oberseite unten, Seitlich liegend** | Drucklage: welche Seite des Bauteils auf dem Druckbett liegt (Oberseite unten seit Prompt 219) | kopfüber |
| **In der Datenbank und online suchen** | Suche in den Karten „Gegenstand“ und „Modell“; findet zuerst eigene Teile der Datenbank, dann Modelle im Netz (Prompt 244) | Modell online suchen (in den Karten) |
| **Weiteres Bauteil bauen** | Knopf im Export: legt das Bauteil in die Liste und fängt ein neues an (Prompt 261) | Merken und weiteres Bauteil bauen |
| **Kreis · Rechteck · Langloch · Scan** | Form eines Anschlusses beim Adapter; in Sätzen „aus dem Scan“ (Prompt 261) | Aus dem Scan (als Knopf) |
| **Im Köcher · Lasche oben · Seitlich** | wo die Schraublöcher beim Köcher sitzen; „Seitlich“ = Laschen links und rechts (Prompt 261) | Laschen seitlich |
| **Bauschritt wird berechnet …** | Meldung unter „Laufende Prüfung“, solange ein Bauschritt am Modell rechnet (Prompt 244) | Fuß, Bohrung, Aussparung oder Fase werden berechnet |
| **Bohrung 3 fehlt** | Hinweis, wenn „Strecken“ das Modell genau an einer gewählten Bohrung kürzer macht (Prompt 276) | Bohrung ungültig, weggefallen |
| **Nicht alles geladen · Neu laden** | Hinweis statt der App, wenn beim Start eine Datei fehlt und auch das Neuladen nicht hilft (Prompt 278) | Ladefehler |
| **−3 bis 5 mm** | Grenzen unter einem Regler, mit echtem Minuszeichen und „bis“ (Prompt 244) | -3 mm – 5 mm |
| **Teil suchen** | Suchfeld in der Datenbank; darunter die Gruppen „Alle · Gegenstände · Boxen und Gehäuse · Aufhängen · Nutprofile · Verbinder und Winkel · Rohr, Kabel, Möbel · Weitere“ mit der Anzahl, dann „58 Teile · zum Laden antippen“. Nichts gefunden: „Nichts gefunden. Versuch ein anderes Wort.“ (Prompt 246) | – |
| **Legende am Handy** | Leiste unten im Bild: „Bauteil · Gegenstand · Fingermulde“ (oder Beispiel, Modell, Ausschnitt, Überhang); Antippen blendet aus und ein. „Beides“ und „… ausblenden“ gibt es nur am Laptop (Prompt 245) | – |
| **Slicer** | das Programm, das die Datei für den 3D-Drucker vorbereitet; beim ersten Nennen mit Erklärung „dem Programm deines 3D-Druckers“ (Prompt 214) | Druckprogramm, Druckersoftware |
| **Drucker wählen** | Knopf unter „Laufende Prüfung“, solange kein Drucker gewählt ist; danach „Ändern“ (Prompt 200) | unter „Drucker“ |
| **Beides · Bauteil · Modell** | Umschalter der Vorschau beim Weg „Modell ändern“: das veränderte Bauteil und das geladene Modell; bei einem Gegenstand „Beides · Bauteil · Gegenstand“ (Prompt 196) | Gegenstand (für das Modell) |

Interne Wörter bleiben im Code und in Kommentaren erlaubt (Kette, Glied, Netz, Operation, Baustein, Etappe), erscheinen
aber nie in der Oberfläche oder in der Chat-Antwort.

## Schreibweisen

- **Anrede:** immer „du“ (du, dein, dir) – nie „Sie“. Der Vermittler wandelt Sie-Wendungen des Sprachmodells um.
- **Maße:** Zahl, Leerzeichen, Einheit: „30 mm“, „20 × 15 cm“ mit „×“, nicht „x“, auch ohne Einheit mit Leerzeichen („220 × 220“). Komma als Dezimalzeichen: „2,4 mm“.
- **Anführungszeichen:** deutsch „…“, Namen von Knöpfen in Anführungszeichen: „+ Bauschritt hinzufügen“.
- **Striche:** Gedankenstrich „–“ mit Leerzeichen, Auslassung „…“, Apostroph ’ („So geht’s“).
- **Großbuchstaben:** Knöpfe der Klasse `.btn` stehen per CSS in Großbuchstaben, deshalb dort kein „ß“ (Grundsatz 7).
- **Meldungen:** erst was ist, dann was man tun kann („Stattdessen: …“); bei korrigierten Zahlen „! Mindestens 30 mm – auf
  30 mm gesetzt.“ (Prompt 157).
- **Erklärungen** stehen hinter dem „i“; sichtbar bleiben nur Name und Kerndaten.
