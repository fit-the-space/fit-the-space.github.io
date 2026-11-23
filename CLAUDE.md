# FIT THE SPACE – Hinweise für Claude

Neue Web-App aus zwei eigenen Prototypen: Fill the Space (`../fill-the-space.github.io`, Basis, bleibt unverändert) und Shape the Scan (`../stl-parametrisch-app`, nur Quelle für Logik und Testdaten).

**Zuerst lesen:** `docs/design-und-uebernahme.md` (verbindliche Spezifikation: Design, Dateien, offene FRAGEN, Etappen) und `Fit-the-Space_Aufgabe-6.pdf` (Lastenheft und Design Brief).

## Arbeitsweise

- Antworten auf Deutsch. Lioba arbeitet nicht mit dem Terminal, sondern mit GitHub Desktop – keine Terminal-Befehle von ihr verlangen, Klickanleitungen geben.
- **Protokoll (immer, ohne Nachfrage):** Jeder Prompt, der etwas ändert oder eine wichtige Entscheidung auslöst, wird in `prompt-log.md` im genauen Wortlaut eingetragen (Skill `app-prompt-protokoll`; Vorlage auch in `../fill-the-space.github.io/docs/DOKUMENTATION-VORGABE.md`). Das Protokoll ist Grundlage für den Projektbericht an der FH. Nummern laufen weiter, Fehler ehrlich festhalten, Screenshots nach `prompt-log-bilder/<Nr>-….png`, nach 3–8 Prompts eine Etappen-Zusammenfassung.
- **Commit und Push:** Nach jeder Änderung selbst committen („Prompt <Nr.>: <Titel>“ + Co-Authored-By-Zeile) und selbst pushen; die Commit-Nachricht in der Antwort nennen.

## Repository und Push-Zugang

- Repository: https://github.com/fit-the-space/fit-the-space.github.io (Organisation „fit-the-space“, gehört zu lioba-source), **vorerst privat**; GitHub Pages erst, wenn es öffentlich wird.
- Git ist nicht im PATH – das Git von GitHub Desktop benutzen: `%LOCALAPPDATA%\GitHubDesktop\app-<Version>\resources\app\git\cmd\git.exe`.
- Push über **Deploy Key** nur für dieses Repository: Schlüssel `C:\Users\Admin\.ssh\fit-the-space_deploy` (auf GitHub „Claude Code (Windows-Rechner)“, mit Schreibrecht), Remote `claude` = `git@github.com:fit-the-space/fit-the-space.github.io.git`, lokale Einstellung `core.sshCommand` zeigt auf den Schlüssel.
- Pushen: `git push claude main`, danach `git update-ref refs/remotes/origin/main refs/remotes/claude/main`, damit GitHub Desktop den Stand kennt (`git fetch origin` geht nicht, HTTPS braucht die Anmeldung von GitHub Desktop). `origin` (HTTPS) bleibt für GitHub Desktop, nicht umstellen.
- Schlägt der Push fehl: Lioba bitten, in GitHub Desktop auf „Push origin“ zu klicken.
- Das PDF der Aufgabe 6 steht in `.gitignore` und darf nie ins Repository.
- Kein Framework, kein Build-Schritt, Geometrie nur im Browser, Netze nie hochladen; einziger Server ist der Vermittler für das Sprachmodell.
