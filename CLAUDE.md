# FIT THE SPACE – Hinweise für Claude

Neue Web-App aus zwei eigenen Prototypen: Fill the Space (`../fill-the-space.github.io`, Basis, bleibt unverändert) und Shape the Scan (`../stl-parametrisch-app`, nur Quelle für Logik und Testdaten).

**Zuerst lesen:** `docs/design-und-uebernahme.md` (verbindliche Spezifikation: Design, Dateien, offene FRAGEN, Etappen) und `Fit-the-Space_Aufgabe-6.pdf` (Lastenheft und Design Brief).

**Wortwahl:** `docs/wortliste.md` ist verbindlich für jeden sichtbaren Text (ein Wort für eine Sache, z. B. Bauplan, Bauschritt, Box, Kasten, Gegenstand, Modell, „Scan oder STL“; du-Form, „30 mm“, „×“). Neue oder geänderte Wörter zuerst dort eintragen.

## Arbeitsweise

- Antworten auf Deutsch. Lioba arbeitet nicht mit dem Terminal, sondern mit GitHub Desktop – keine Terminal-Befehle von ihr verlangen, Klickanleitungen geben.
- **Protokoll (immer, ohne Nachfrage):** Jeder Prompt, der etwas ändert oder eine wichtige Entscheidung auslöst, wird in `prompt-log.md` im genauen Wortlaut eingetragen (Skill `app-prompt-protokoll`; Vorlage auch in `../fill-the-space.github.io/docs/DOKUMENTATION-VORGABE.md`). Das Protokoll ist Grundlage für den Projektbericht an der FH. Nummern laufen weiter, Fehler ehrlich festhalten, Screenshots nach `prompt-log-bilder/<Nr>-….png`, nach 3–8 Prompts eine Etappen-Zusammenfassung.
- **Commit und Push:** Nach jeder Änderung selbst committen („Prompt <Nr.>: <Titel>“ + Co-Authored-By-Zeile) und selbst pushen; die Commit-Nachricht in der Antwort nennen.

## Repository und Push-Zugang

- Repository: https://github.com/fit-the-space/fit-the-space.github.io (Organisation „fit-the-space“, gehört zu lioba-source), **öffentlich** seit 10.12.2026 (Prompt 111); die App läuft über GitHub Pages unter https://fit-the-space.github.io/ – jeder Push auf `main` ist nach wenigen Minuten dort sichtbar. Nichts Geheimes committen.
- Git ist nicht im PATH – das Git von GitHub Desktop benutzen: `%LOCALAPPDATA%\GitHubDesktop\app-<Version>\resources\app\git\cmd\git.exe`.
- Push über **Deploy Key** nur für dieses Repository: Schlüssel `C:\Users\Admin\.ssh\fit-the-space_deploy` (auf GitHub „Claude Code (Windows-Rechner)“, mit Schreibrecht), Remote `claude` = `git@github.com:fit-the-space/fit-the-space.github.io.git`, lokale Einstellung `core.sshCommand` zeigt auf den Schlüssel.
- Pushen: `git push claude main`, danach `git update-ref refs/remotes/origin/main refs/remotes/claude/main`, damit GitHub Desktop den Stand kennt (`git fetch origin` geht nicht, HTTPS braucht die Anmeldung von GitHub Desktop). `origin` (HTTPS) bleibt für GitHub Desktop, nicht umstellen.
- Schlägt der Push fehl: Lioba bitten, in GitHub Desktop auf „Push origin“ zu klicken.
- Das PDF der Aufgabe 6 steht in `.gitignore` und darf nie ins Repository.
- Kein Framework, kein Build-Schritt, Geometrie nur im Browser. Netze nie hochladen – einzige Ausnahme (Prompt 116): Ein angemeldeter Nutzer speichert ein Projekt ausdrücklich in seinem Konto. Server sind der Vermittler für das Sprachmodell und die Datenbank bei Supabase (Frankfurt).
- **Datenbank:** Wer was darf, steht nur in `datenbank/schema.sql` (Row Level Security); nach jeder Änderung `tests/datenbank-test.html` öffnen, alles muss bestehen. In `js/konfig.js` nur den „publishable key“, nie einen „secret key“. Liobas Scans und verrauschte Teile kommen nicht in die Datenbank; die Startteile (`datenbank/startteile/`) nicht ins Repository.
- **Versionsnummer:** Alle eigenen Dateien werden in `index.html` mit `?v=<Prompt-Nr.>` geladen; bei jeder Änderung an CSS oder JS überall hochsetzen.
- **Testen:** Server `fit-windows` aus `.claude/launch.json` (Port 8770; 8766 ist Fill the Space). Immer Laptop (1280 × 800) und Handy (390 × 844, kleinste 320 × 568), hell und dunkel, Konsole ohne Fehler.
- `js/katalog/katalog.js` muss reines JSON nach `const KATALOG =` bleiben (keine Funktionen, keine Kommentare) – der Vermittler liest dieselbe Datei.
- Etappe 1 rechnet weiter mit den Bauteilarten von Fill the Space: Die Kette bestimmt `state.type` und schaltet in `state.v[type]` die Zusätze ein (siehe Kopf von `js/kette/kette.js`).
