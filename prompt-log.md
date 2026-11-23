# Prompt-Protokoll: Fit the Space

Ziel der App: Aus eigenem Scan, Online-Modell (STL) oder Maßen ein passendes, druckbares Bauteil erzeugen – der Wunsch wird im Chat beschrieben, die Anwendung schlägt eine sichtbare, bearbeitbare Kette aus Eingaben, Operationen und Bausteinen vor.
Start: 23.11.2026
Werkzeuge: Claude (Desktop-App), GitHub Desktop
Grundlage: Aufgabe 6 (`Fit-the-Space_Aufgabe-6.pdf`: Ideenfindung, Benchmarking, Lastenheft, Design Brief); Prototypen Fill the Space (`../fill-the-space.github.io`, eigenes Protokoll bis Prompt 103) und Shape the Scan (`../stl-parametrisch-app`, eigenes Protokoll bis Prompt 49)

---

## Prompt 1 – Design und Übernahme beschreiben (23.11.2026)

**Prompt:** (Start-Prompt aus dem Design Brief, Seite 24 der Aufgabe 6, plus ein Satz zur Dokumentation)
> <rolle>Du bist UI-Designer und Frontend-Entwickler für 3D-Webanwendungen. Du baust auf vorhandenem Code auf und beginnst nicht von vorn.</rolle>
> <kontext>Wir entwickeln Fit the Space für Maker mit 3D-Drucker ohne CAD-Kenntnisse. Ziel: aus eigenem Scan, Online-Modell (STL) oder Maßen ein passendes, druckbares Bauteil erzeugen. Der Anwender beschreibt seinen Wunsch im Chat, die Anwendung schlägt eine Kette aus Eingaben, Operationen und Bausteinen vor, die sichtbar und bearbeitbar bleibt. Wichtig, weil es dafür bisher nur Einsätze aus Foto-Konturen gibt. Die Anwendung führt zwei eigene Prototypen zusammen: Fill the Space (Browser, Basis) und Shape the Scan (Python, Quelle für Viewer, Testdaten und Flächenerkennung).</kontext>
> <material>Lies zuerst CLAUDE.md, README.md und prompt-log.md beider Projekte. Fill the Space: index.html, css/style.css, js/geometrie/, js/halterungen/, js/boxen/, js/ui/, js/export/. Shape the Scan: frontend/main.js, backend/primitives.py, testdaten/. Dazu dieser Design Brief mit Bildvorlage und Zielbild sowie das Lastenheft mit Fähigkeiten-Katalog (Abschnitt 1.4) und Anwendungsszenarien (Abschnitt 3).</material>
> <aufgabe>Beschreibe das Design und die Übernahme so genau, dass die Umsetzung ohne Rückfrage möglich ist: welche Dateien unverändert bleiben, welche angepasst werden und was neu entsteht.</aufgabe>
> <vorgaben>Stil, Farben, Schriften, Radien und Schatten von Fill the Space beibehalten, heller und dunkler Modus, Handy bis Laptop. Aufbau wie im Zielbild: Schrittleiste Wunsch, Eingaben, Anpassen, Export; Chat schlägt vor, die Kette entscheidet; Grenzen dort anzeigen, wo sie auftreten. Bildmarke aus den Zeichen beider Prototypen. Nur die Muss-Anforderungen aus dem Lastenheft.</vorgaben>
> <grenzen>Kein Neuaufbau, kein Framework, kein Build-Schritt, kein Python-Server; Geometrie nur im Browser, keine Netze hochladen. Einziger Server ist der Vermittler für das Sprachmodell. Keine Operation außerhalb des Katalogs. Keine Funktionen außerhalb des Briefs. Offenes als FRAGE markieren.</grenzen>
> <format>JSON mit Kommentaren (theme, layout, colors, typography, components, icons) und eine Tabelle Datei, Herkunft, Änderung. Zum Schluss ein kurzer Umsetzungs-Prompt für die erste Etappe.</format>
>
> Alle Promts sollen dokumentiert werden, damit ich das später in meinen Abgabe-projekt-Bericht für die FH reinschreiben kann. Designbrief, Benchmark und Lastenheft liegen in dem pdf Dokument im Ordner Fit the Space.

**Was sich geändert hat:**
- Noch kein App-Code. Claude hat das PDF (24 Seiten), die Dokumentation und den Code beider Prototypen gelesen und daraus die Spezifikation `docs/design-und-uebernahme.md` geschrieben: Design als JSON mit Kommentaren (theme, colors, typography, layout, components, icons), Verhalten von Kette, Katalog, Prüfung, Chat und Netz-Verarbeitung, eine Tabelle mit allen Dateien (unverändert / angepasst / portiert / neu / nicht übernommen), 12 offene Punkte als FRAGE und ein Umsetzungs-Prompt für Etappe 1.
- Wichtige Entscheidungen: Fill the Space wird kopiert und nur ergänzt (Farben, Schriften, Schatten bleiben wörtlich); aus Shape the Scan wird nur Logik übertragen (Klick-Auswahl, Schnittkontur, Zylinder-Erkennung, ISO-273-Tabelle), kein Python und kein Modul-Code; geladene Netze werden im Browser in ein Abstandsfeld umgerechnet, damit Gegenstück, Strecken und Vereinigen mit der vorhandenen SDF-Technik funktionieren; der Katalog ist reines JSON, damit App und Vermittler dieselbe Datei lesen.
- Etappe 1 ist bewusst „ohne Netz und ohne Chat“: So entsteht zuerst der Ablauf über die Kette, der auch dann funktioniert, wenn das Sprachmodell ausfällt.
- Protokoll für Fit the Space angelegt (`prompt-log.md`, `prompt-log-bilder/`) und in `CLAUDE.md` festgehalten, dass jeder Prompt protokolliert wird.

**Betroffene Dateien:** docs/design-und-uebernahme.md (neu), prompt-log.md (neu), CLAUDE.md (neu), prompt-log-bilder/1-bildvorlage.png, prompt-log-bilder/1-zielbild.png

**Screenshot:** prompt-log-bilder/1-bildvorlage.png (Bildvorlage Fill the Space), prompt-log-bilder/1-zielbild.png (Zielbild aus dem Design Brief) – Seiten 23 und 24 der Aufgabe 6 als Ausgangsbilder

**Hinweis:** Der Ordner ist noch kein Git-Repository; ein Commit ist erst möglich, wenn das Repository angelegt ist (FRAGE 7).

**Commit-Nachricht:** Prompt 1: Design und Übernahme beschreiben

## Prompt 2 – Offene Fragen klären (23.11.2026)

**Prompt:**
> Erst FRAGEN klären

**Entscheidungen** (von Claude in drei Fragerunden mit Auswahlknöpfen abgefragt; Lioba hat je eine Option gewählt oder eine eigene Antwort geschrieben):
- FRAGE 1 Vermittler: Cloudflare Worker.
- FRAGE 2 Suche: Der Chat nennt nur einen Suchbegriff im Text, ohne Liste und ohne Links.
- FRAGE 3 Überhang – eigene Antwort: „muss eingebaut werden“. Nachfrage dazu: Warnung **und** Operation Fase.
- FRAGE 4 Wandstärke: Warnung unter 1,2 mm.
- FRAGE 5 Drucker – eigene Antwort: „drucker bzw bauraum soll vom nutzer ausgewählt werden können. als vorlage eventuell häufig verwedete drucker. soll für zukünftige projekte gespeichert werden können.“
- FRAGE 6 Beschriftung/Befestigung: nur auf Grundkörper-Bausteinen.
- FRAGE 7 Repository: neue Organisation (wie bei Fill the Space) → fit-the-space.github.io.
- FRAGE 8 Shape the Scan: verschachtelter Ordner ist der aktuelle Stand.
- FRAGE 10 App-Symbol: beide Zeichen verschmolzen.
- FRAGE 11 Normteile: Schrauben M3–M8.
- FRAGE 12 Modell – eigene Antwort: „war das nicht kostenlos für eine gewisse anzahl anfragen?“ → Klarstellung: Kostenlos ist nur der Cloudflare Worker (100.000 Anfragen am Tag); das Sprachmodell wird nach Tokens abgerechnet (grob 0,1–3 ct je Wunsch). Bleibt offen bis Etappe 4.
- FRAGE 9 (große Scans) hat Claude selbst entschieden: nicht ins Repository, nur lokal.

**Was sich geändert hat:**
- Die Spezifikation `docs/design-und-uebernahme.md` ist an die Antworten angepasst: Zwei Soll-Anforderungen werden vorgezogen – Überhang-Prüfung mit Fase (F24) und Druckerwahl mit Vorlagen, die für alle künftigen Projekte gespeichert wird (F25, neuer Abschnitt 3.6). Der Abschnitt mit den offenen Fragen ist jetzt eine Tabelle der Entscheidungen; offen ist nur noch das Sprachmodell.
- Der Umsetzungs-Prompt für Etappe 1 enthält jetzt Druckerwahl und Überhang-Warnung; die Fase selbst folgt in Etappe 3.

**Betroffene Dateien:** docs/design-und-uebernahme.md, prompt-log.md

**Commit-Nachricht:** Prompt 2: Offene Fragen klären

## Prompt 3 – Repository anlegen (23.11.2026)

**Prompt:**
> Erst Repository anlegen

**Entscheidung:** Das PDF der Aufgabe 6 kommt nicht ins öffentliche Repository (Rückfrage von Claude, Lioba: „Nicht hochladen“).

**Was sich geändert hat:**
- Der Ordner `fit_the_space` ist jetzt ein Git-Repository (Branch `main`) mit einem ersten Commit, der die Prompts 1–3 zusammenfasst. Einzelne Commits für Prompt 1 und 2 gibt es nicht, weil es vorher noch kein Repository gab.
- Neu: `.gitignore` (PDF, große Scans, persönliche Einstellungen, Dateien des Vermittlers), `.gitattributes` (wie Fill the Space), kurze `README.md`.
- Die GitHub-Organisation und das Hochladen macht Lioba selbst über github.com und GitHub Desktop (Klickanleitung in der Antwort); Claude legt keine Konten oder Organisationen an.

**Betroffene Dateien:** .gitignore, .gitattributes, README.md, prompt-log.md

**Commit-Nachricht:** Prompt 1–3: Spezifikation, Entscheidungen und Repository

## Prompt 4 – Entscheidung: Repository vorerst privat (23.11.2026)

**Prompt:**
> Ich habe die oben genannten Punkte gemacht, allerdings habe ich das Ganze noch nicht veröffentlicht. Punkt. Ich würde das erst gerne in einem späteren Schritt machen. Ich habe den Code auch privat gehalten. Ist das ein Problem für dich?

**Entscheidung:** Organisation `fit-the-space` und Repository `fit-the-space.github.io` sind angelegt, der Code liegt dort **privat**. Für die Entwicklung ist das kein Problem: getestet wird über den lokalen Server, und ein Deploy Key für Claude funktioniert auch bei privaten Repositorys. Erst für die Live-Seite muss das Repository öffentlich werden, weil GitHub Pages im kostenlosen Plan nur öffentliche Repositorys veröffentlicht.

**Was sich geändert hat:** Stand in `docs/design-und-uebernahme.md` (Punkt 7) nachgetragen.

**Betroffene Dateien:** docs/design-und-uebernahme.md, prompt-log.md

**Commit-Nachricht:** Prompt 4: Repository vorerst privat

## Prompt 5 – Push-Zugang für Claude (23.11.2026)

**Prompt:**
> Das habe ich gemacht. Kannst du selber pushen?

(Folge-Nachrichten: „wie komme ich dahin fit-the-space/fit-the-space.github.io“ – Claude hat den direkten Link zu Settings → Deploy keys genannt –, dann „ok ist gemacht“.)

**Was sich geändert hat:**
- Claude konnte zunächst nicht pushen, weil die Anmeldung von GitHub Desktop für Claude nicht nutzbar ist. Nach Liobas Zustimmung hat Claude einen eigenen Deploy Key nur für dieses Repository erzeugt (der Schlüssel von Fill the Space geht nicht, GitHub erlaubt einen Deploy Key nur für ein Repository). Lioba hat den öffentlichen Teil auf GitHub mit Schreibrecht eingetragen.
- Remote `claude` (SSH) eingerichtet; `origin` bleibt für GitHub Desktop. Zugriff getestet, dieser Eintrag ist der erste Push durch Claude.
- `CLAUDE.md` um Repository, Push-Zugang und die Regel „selbst committen und pushen“ ergänzt (wie bei Fill the Space).

**Betroffene Dateien:** CLAUDE.md, prompt-log.md

**Commit-Nachricht:** Prompt 5: Push-Zugang für Claude
