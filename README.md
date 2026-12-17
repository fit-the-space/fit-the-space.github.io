# FIT THE SPACE

Web-App für Maker mit 3D-Drucker ohne CAD-Kenntnisse: aus eigenem Scan, Online-Modell (STL) oder Maßen ein passendes, druckbares Bauteil erzeugen. Der Wunsch wird im Chat beschrieben; die Anwendung schlägt eine Kette aus Eingaben, Operationen und Bausteinen vor, die sichtbar und bearbeitbar bleibt.

Entsteht aus zwei eigenen Prototypen: [Fill the Space](https://fill-the-space.github.io/) (Basis) und Shape the Scan (Quelle für Viewer, Testdaten und Flächenerkennung). Projekt im Modul Interaktionstechnologien, FH Südwestfalen.

**Stand:** Etappe 1 umgesetzt – Ablauf in vier Schritten (Wunsch, Eingaben, Anpassen, Export) mit sichtbarer, bearbeitbarer Kette aus Maßen, Grundkörper (Box, Schale, Köcher, Konsole, Leiste) und Bausteinen (Deckel, Stapelrand, Befestigung, Beschriftung); laufende Prüfung (Wandstärke, Bauraum, Überhang), Druckerwahl mit Vorlagen, Rückgängig, Anordnung, Export als STL/3MF und Teilen. Etappe 2: eigene Scans und Online-Modelle als STL laden (nur im Browser), große Netze auf höchstens 100.000 Dreiecke ausdünnen, ausrichten, kleine Löcher schließen, Abstandsfeld und gemessene Wandstärke; Netz als Bauteil speichern (mit Lizenz und Urheber) oder als grauer Gegenstand im Köcher bzw. in der Box. Etappe 3 (Teil 1): Strecken an einer Schnittebene, Stapelrand und Deckel aus dem oberen Rand eines Netzes, Bauteil für einen Gegenstand auf drei Wegen – Kiste mit Inlay für mehrere Gegenstände, Halter um den Gegenstand, Köcher mit Mulde –, Unterteilen zu großer Schalen für den Bauraum. Etappe 3 (Teil 2): Bohrung per Klick in der Vorschau erkennen und auf M3–M8 vergrößern (mit Randabstand), Fase unter breiten Überhängen, Fuß oder Wandplatte an ein geladenes Teil. Noch nicht: Chat (Etappe 4).

**Lokal ausprobieren:** Im Ordner einen Webserver starten (Claude: `.claude/launch.json`, Eintrag `fit-windows`, Port 8770) und http://localhost:8770 öffnen.

## Aufbau

```
index.html                 Seitenaufbau: Kopf mit Schrittleiste, links Chat/Eingaben/Kette/Dateien, rechts Vorschau und Prüfung
css/style.css              Stil aus Fill the Space, am Ende die Ergänzungen für Fit the Space
js/katalog/katalog.js      Fähigkeiten-Katalog (reines JSON): Eingaben, Operationen, Bausteine, Grenzen, Normteile
js/kette/kette.js          Kette: Grundkörper wählen, Bausteine ergänzen/entfernen/verschieben, Prüfung gegen den Katalog
js/kette/verlauf.js        Rückgängig / Wiederholen
js/drucker/vorlagen.js     Bauraum häufiger Drucker
js/netz/…                  STL lesen, ausdünnen, ausrichten und Löcher schließen, Abstandsfeld (Hintergrund-Rechnung), geladene Netze, Schnitte
js/operationen/operationen.js   Operationen der Kette: Strecken, Stapelrand/Deckel aus dem Rand, Gegenstück, Unterteilen
testdaten/                 Test-STLs mit Sollmaßen aus Shape the Scan (große Scans nur lokal in testdaten-gross/)
js/ui/…                    Schrittleiste, Ketten-Liste mit Katalog, Eingaben, Prüfung, Drucker, Export, Symbole
js/geometrie, halterungen, boxen, export   aus Fill the Space übernommen (Rechnen, Bauteilarten, STL/3MF)
js/konto, datenbank/       Anmeldung, Teile-Datenbank und eigene Projekte (Supabase); Einrichtung: datenbank/README.md
docs/design-und-uebernahme.md   verbindliche Spezifikation
```

- Spezifikation (Design, Dateien, Entscheidungen, Etappen): [docs/design-und-uebernahme.md](docs/design-und-uebernahme.md)
- Prompt-Protokoll: [prompt-log.md](prompt-log.md)
- Hinweise für Claude: [CLAUDE.md](CLAUDE.md)
