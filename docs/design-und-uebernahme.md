# Fit the Space – Design und Übernahme

Stand: 23.11.2026 · Grundlage: Aufgabe 6 (Ideenfindung, Benchmarking, Lastenheft, Design Brief mit Bildvorlage und Zielbild),
Fill the Space (Stand Prompt 103, `fill-the-space.github.io`), Shape the Scan (Stand Prompt 49, verschachtelter Ordner
`stl-parametrisch-app/stl-parametrisch-app`, bestätigt). FRAGEN 1–11 geklärt am 23.11.2026 (Prompt 2), siehe Abschnitt 5.

Umfang: die **Muss-Anforderungen F1–F19** und die Muss-Punkte aus Lastenheft Abschnitt 5, dazu auf Wunsch vorgezogen:
**F24** (Überhang anzeigen und durch Fase ersetzen) und **F25** (Drucker wählen, mit Vorlagen, für spätere Projekte
gespeichert), dazu vor der Abnahme **F23** (zwei Anschlüsse über einen Übergang verbinden, Beispiel 3 „Staubsauger“,
Prompt 28; Querschnitt aus dem Scan seit Prompt 29, FRAGE 15). Aus F20: Der Chat darf einen Suchbegriff nennen; seit Prompt 69 sucht die App damit in Wikimedia Commons (siehe Abschnitt 5). Alle übrigen Soll- und Kann-Fähigkeiten
stehen im Katalog, sind aber als „später“ markiert und nicht wählbar.

---

## 1. Leitlinien für die Umsetzung

1. **Kein Neuaufbau.** Das neue Repository startet als Kopie von Fill the Space. Was dort funktioniert, bleibt Code für
   Code erhalten; neue Teile hängen sich an die vorhandenen Muster an (Registry-Objekte wie `HALTERUNGEN.<id>`,
   SDF-Funktionen `f(x,y,z)`, Modellobjekt `{f, bb, dims, teile, minWand, warn, alerts, ghost, text, dir}`).
2. **Kein Framework, kein Build-Schritt.** Klassische `<script>`-Tags in fester Reihenfolge, globale Funktionen,
   three.js **r128** von cdnjs wie bisher. Aus Shape the Scan (three 0.170 als ES-Module) wird nur Logik portiert, kein
   Modul-Code übernommen. Ein Web Worker (`js/netz/feld-worker.js`, per `importScripts`) ist erlaubt – er braucht keinen Build.
3. **Geometrie nur im Browser.** Netze verlassen den Browser nie (Ausnahme seit Prompt 116: eigenes Projekt ausdrücklich im
   Konto speichern, siehe Abschnitt 5). Einziger Server neben der Datenbank ist der Vermittler `vermittler/`
   für das Sprachmodell; er bekommt nur Wunschtext und Eckdaten der Kette.
4. **Der Katalog ist die einzige Quelle.** `js/katalog/katalog.js` beschreibt Eingaben, Operationen, Bausteine,
   Grenzen und Normteile. Chat-Vorschläge, Katalog-Auswahl, Regler-Grenzen und Prüfung lesen nur daraus.
   Nichts, was nicht im Katalog steht, kann in eine Kette.
5. **Der Chat schlägt vor, die Kette entscheidet.** Jeder Vorschlag läuft durch `pruefeKette()`, bevor er übernommen wird.
   Die Kette ist in jedem Schritt sichtbar und ohne Chat vollständig bedienbar (Ausfall-Anforderung).
6. **Grenzen dort, wo sie auftreten:** an der Chat-Antwort, am betroffenen Glied der Kette, am Regler, in der laufenden
   Prüfung und noch einmal beim Export.
7. **Sprache:** sachlich, Begriffe aus dem 3D-Druck (Wandstärke, Spiel, Überhang, Slicer, Bauraum), keine CAD-Begriffe
   (nicht „Extrusion“, „Boolesche Operation“, „Feature“). Großbuchstaben-Stellen ohne „ß“ (Regel aus Fill the Space).
   Welche Wörter gelten (Bauplan, Bauschritt, Box, Gegenstand, Modell …), steht in `docs/wortliste.md` (Prompt 160).

---

## 2. Design als JSON mit Kommentaren

```jsonc
{
  // ─────────────────────────────────────────────────────────────────────────────
  // THEME – unverändert aus Fill the Space (css/style.css, :root und Dark-Mode-Blöcke)
  // ─────────────────────────────────────────────────────────────────────────────
  "theme": {
    "name": "Plakat / Aufkleber (wie Fill the Space)",
    "modes": ["hell", "dunkel"],
    "modeSwitch": "nach Systemeinstellung (prefers-color-scheme); data-theme=\"light|dark\" auf <html> überschreibt – Mechanik aus style.css bleibt",
    "surfaceStyle": {
      "border": "2px solid var(--line)",          // harte Ränder überall
      "radiusPanel": "14px",                      // .panel, .bed, .plan, .specs
      "radiusField": "10px",                      // Zahlenfelder, Titel-Aufkleber, Kettenglieder, kleine Kästen (--ecke-feld, Prompt 209)
      "radiusSmall": "6px",                       // kleine Bilder in Listen (--ecke-klein)
      "radiusPill": "999px",                      // Knöpfe, Segmentschalter, Schrittleiste, Chips
      "shadowPanel": "5px 5px 0 var(--shadow)",   // versetzter Schatten wie Aufkleber
      "shadowButton": "4px 4px 0 var(--shadow)",
      "shadowSmall": "3px 3px 0 var(--shadow)",   // kleine Knöpfe, aktive Chips
      "buttonHover": "translate(-1px,-1px) + Schatten 5px",
      "buttonActive": "translate(3px,3px) + Schatten 1px",
      "reducedMotion": "alle Übergänge aus (vorhandene Regel)"
    },
    "tone": "sachlich, Du-Form wie im Zielbild („von dir“, „Ich schlage dir … vor“)"
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // COLORS – Tokens aus style.css bleiben wörtlich; NEU nur die markierten
  // ─────────────────────────────────────────────────────────────────────────────
  "colors": {
    "hell": {
      "--bg": "#efefea",        // Hintergrund (Brief)
      "--panel": "#efefea",
      "--soft": "#e2e2db",      // Flächen (Brief): Chat-Blasen der App, „von dir“-Marke, Hinweisflächen
      "--ink": "#111111",       // Schrift und Linien
      "--line": "#111111",
      "--muted": "#55554f",     // Nebentext
      "--accent": "#a4d63a",    // aktiver/erledigter Schritt, Hauptaktion, Bauteil in der Vorschau, Wunsch-Blase
      "--accent-ink": "#111111",
      "--model": "#a4d63a",     // Bauteil grün
      "--ghost": "#2b2b2b",     // Gegenstand grau (durchscheinend 0.28 wie bisher)
      "--bed": "#e6e6df", "--grid": "#c8c8bf", "--shadow": "#111111",
      "--alert-bg": "#ff7a59",  // Warnung / Grenze
      "--alert": "#111111",
      "--placed": "#9d9d94", "--wall": "#d6d6ce",
      "--unsicher": "#ff7a59",  // NEU: unsichere Scan-Bereiche (3D: Eckpunktfarbe; 2D: Schraffur aus --unsicher/transparent)
      "--erkannt": "#a4d63a",   // NEU: erkannte Bezüge (Auflage, Rand, Schnittebene, Bohrung) – = --accent
      "--schnitt": "#111111"    // NEU: Schnittebene in der Vorschau (gestrichelter Rahmen, Fläche --accent 25 %)
    },
    "dunkel": {
      "--bg": "#111111", "--panel": "#161616", "--soft": "#232323",
      "--ink": "#efefea", "--line": "#efefea", "--muted": "#a9a9a0",
      "--accent": "#b4e64a", "--model": "#b4e64a", "--ghost": "#c9c9c0",
      "--bed": "#1b1b1b", "--grid": "#3a3a3a", "--shadow": "#b4e64a",   // grüner Schatten im Dunkeln (wie bisher)
      "--alert-bg": "#ff8a6b", "--alert": "#111111",
      "--placed": "#6c6c66", "--wall": "#2c2c2c",
      "--unsicher": "#ff8a6b", "--erkannt": "#b4e64a", "--schnitt": "#efefea"
    },
    "rules": [
      "Orange nie als Textfarbe auf hellem Grund (Kontrast < 3:1). Grenze/Warnung = orangefarbener Rand oder Fläche, Text immer --ink bzw. #111 (wie .alert in Fill the Space).",
      "Grün = vom Programm bestätigt/aktiv; Orange = Grenze/Warnung; Grau = Gegenstand oder nicht geprüft. Keine weiteren Signalfarben.",
      "Die Erkennungsfarben aus Shape the Scan (Blau/Orange/Lila je Flächentyp) und die Blau-Weiß-Rot-Farbkarte werden NICHT übernommen."
    ]
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // TYPOGRAPHY – unverändert
  // ─────────────────────────────────────────────────────────────────────────────
  "typography": {
    "fontsLink": "derselbe Google-Fonts-Link wie index.html von Fill the Space (Unbounded, Space Grotesk; Bebas Neue, Roboto Slab, Nunito bleiben für die Beschriftung)",
    "display": "var(--display) = Unbounded 700/800 – Titel, Schrittleiste, Knöpfe, Gruppentitel (uppercase)",
    "body": "var(--body) = Space Grotesk 400–700 – Text, Chat, Zahlen (font-variant-numeric: tabular-nums)",
    "scale": {
      "h1Titel": "Unbounded 800, clamp(22px,5.1vw,50px); Handy clamp(28px,6.4vw,62px); ≤360px 7.4vw",
      "schrittleiste": "Unbounded 800, 12px uppercase, letter-spacing .02em (Handy 11px)",
      "gruppentitel": "Unbounded 700, 13px uppercase, .04em (Klasse legend/.group-label) – z. B. KETTE, EINGABEN, OPERATIONEN · REIHENFOLGE ZÄHLT, LAUFENDE PRÜFUNG",
      "knopf": "Unbounded 800, 14px (klein 12–13px) uppercase",
      "text": "Space Grotesk 15px/1.5",
      "chat": "Space Grotesk 14px/1.45",
      "kettenglied": "Space Grotesk 600 13px; Nummer tabular",
      "hinweis": "Space Grotesk 12px var(--muted) (.hint)",
      "zahlen": "Space Grotesk 600 15px tabular; Einheit im Feld rechts (.inp[data-u])"
    },
    "numberFormat": "de-DE, Dezimalkomma, Längen immer mit „mm“, Spiel mit einer Nachkommastelle mehr (0,3 mm)"
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // LAYOUT
  // ─────────────────────────────────────────────────────────────────────────────
  "layout": {
    "container": ".wrap max-width 1180px, Rand max(16px, safe-area) – unverändert",
    "breakpoints": {
      "laptop": "> 820px: zwei Spalten .grid = minmax(0,370px) | minmax(0,1fr) (unverändert)",
      "handy": "≤ 820px: eine Spalte, Vorschau sticky oben (38vh, min 220px) – Mechanik aus style.css",
      "klein": "≤ 620px Kopf kleiner; ≤ 480px Knöpfe kleiner; ≤ 360px (iPhone SE) Titel in einer Zeile",
      "testgroessen": ["1280×800", "390×844", "320×568"]
    },
    "header": {
      "links": "Titel-Aufkleber „FIT THE SPACE“ (grün, 2px #111, Radius 10px, Schatten 5px, rotate(-1.5deg))",
      "rechts": "Bildmarke: Zeichen „Quadrat mit Kreis“ (Shape the Scan) und Op-Art-Kreise (Fill the Space) nebeneinander; Op-Art als vorhandenes header::after, Quadrat als <svg> links davon",
      "hintergrund": "Dreiecksnetz als Hintergrundgrafik in der rechten Kopfhälfte: inline-SVG, Linien var(--grid) 1px, opacity .6, pointer-events none, hinter Bildmarke und Titel",
      "darunter": "Schrittleiste (ersetzt die Bereichswahl Halterungen/Boxen an derselben Stelle, margin-top 28px)"
    },
    "schrittleiste": {
      "laptop": "vier Pillen in einer Reihe: „1 · WUNSCH“ „2 · EINGABEN“ „3 · ANPASSEN“ „4 · EXPORT“; rechts davon „↶ Rückgängig“ (klein, --muted); darunter eine Zeile .schritt-hint mit der Erklärung des aktiven Schritts",
      "zustaende": {
        "erledigt": "Hintergrund --accent, Text #111, „✓ WUNSCH“",
        "aktiv": "Hintergrund --ink, Text --bg, Schatten 3px",
        "offen": "transparent, Rand 2px --line",
        "nichtErreichbar": "wie offen, opacity .5, aria-disabled (z. B. Export ohne Kette)"
      },
      "handy": "eine Pille „SCHRITT 2 VON 4 · EINGABEN“ (Hintergrund --ink); Tippen öffnet eine Liste der vier Schritte (gleiche Zustände); daneben rund „↶“",
      "regel": "Jeder Schritt lässt sich jederzeit über die Leiste wieder öffnen; Rückgängig wirkt immer auf die Kette (inkl. Eingabewerte)."
    },
    "schritte": {
      "wunsch": {
        "laptop": "links Chat-Panel (370px), rechts Ketten-Panel „KETTE“ (entsteht beim Gespräch); sobald eine Eingabe geladen ist, darüber die Vorschau",
        "handy": "Chat, darunter Ketten-Panel; Vorschau erst, wenn es ein Bauteil gibt",
        "fusszeile": "rechts „WEITER“ (primär), aktiv sobald die Kette mindestens ein Glied hat; links Link „Kette selbst zusammenstellen“ → Anpassen mit leerer Kette"
      },
      "eingaben": {
        "laptop": "links Eingabe-Karten (eine je Eingabe der Kette), rechts Vorschau mit Markierungen + Liste „ERKANNT UND GEPRÜFT“",
        "handy": "Vorschau oben, darunter Karten, darunter Erkannt-Liste"
      },
      "anpassen": {
        "laptop": "links Ketten-Panel mit Reglern des gewählten Glieds, „+ OPERATION“, Katalog, „Änderung per Chat“; rechts Umschalter EINZELTEIL/ANORDNUNG, Vorschau, „LAUFENDE PRÜFUNG“ (wie Zielbild, Markierungen 1–6)",
        "handy": "Vorschau oben (sticky, Umschalter als Pille auf der Vorschau wie in Fill the Space), darunter Kette; Prüfung als einklappbare Zeile direkt unter der Vorschau („✓ 2 · ! 1“)"
      },
      "export": {
        "laptop": "links Dateien je Teil, Format STL/3MF, Farben (nur 3MF mit Beschriftung), „SPEICHERN“, „TEILEN“; rechts Vorschau, Prüfergebnis, Nicht geprüft, Abweichungen vom Wunsch, Lizenz, Kennzahlen (Abmessungen, Filament, Druckrichtung) und Druckempfehlung",
        "handy": "Vorschau oben, darunter dieselben Blöcke untereinander"
      }
    },
    "fusszeile": "pro Schritt unten im Panel: links „ZURÜCK“ (Rand), rechts „WEITER ZU <NÄCHSTER SCHRITT>“ (primär). Handy: Leiste sticky am unteren Rand mit Hintergrund --bg und 2px Linie oben, safe-area-inset-bottom",
    "anordnung": "Umschalter EINZELTEIL / ANORDNUNG wie .viewmode; ANORDNUNG zeigt die vorhandene Ansicht aus anordnung.js (Wand, SKÅDIS, Tür, Kasten) mit den gespeicherten Ergebnissen"
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // COMPONENTS – vorhandene werden wiederverwendet, neue im selben Stil
  // ─────────────────────────────────────────────────────────────────────────────
  "components": {
    "vorhanden": {
      ".btn / .btn.primary / .btn.small": "unverändert – Hauptaktion immer grün, genau eine pro Bereich",
      ".seg": "Segmentschalter (Bildvorlage 3, 11) – Format STL/3MF, Varianten in Reglern, Katalog-Bereiche",
      ".nums / label.num / .inp[data-u]": "Zahlenfelder mit Einheit (Bildvorlage 4) – Maße-Eingabe",
      ".slider": "Schieberegler mit Wert (Bildvorlage 5) – erweitert um Grenzmarken, siehe regler",
      ".viewmode": "Einzelteil/Anordnung (Bildvorlage 6)",
      ".bed + .legend": "3D-Vorschau mit Legende „Bauteil“ grün / „Gegenstand“ grau (Bildvorlage 7)",
      ".alert / .alerts": "Warnkasten orange, Details aufklappbar – für Grenzen und Prüfung",
      ".specs / .spec / .reco": "Kennzahlen und Druckempfehlung im Export",
      ".info": "zugeklappte Erklärungen (i)",
      ".plan*": "Anordnung, unverändert"
    },
    "neu": {
      "bildmarke": {
        "markup": "<div class=\"marke\" aria-hidden=\"true\"><svg class=\"marke-quadrat\">…</svg></div> neben header::after",
        "quadrat": "Quadrat 2px Rand --line, Radius 12/64, Füllung transparent, Kreis r=12/64 2px – Form aus frontend/icon.svg von Shape the Scan, Füllung aber --bg statt #b6d85f, damit der grüne Aufkleber das einzige Grün im Kopf bleibt",
        "groesse": "Laptop 72px, Handy 44px"
      },
      "schritt-pille": "button.schritt[aria-current=step] in nav.schritte; Klassen .erledigt/.offen; Tastatur: Pfeiltasten wechseln den Fokus",
      "chat": {
        "verlauf": "div.chat-verlauf[role=log][aria-live=polite], max-height laptop calc(100vh - 360px), scrollt für sich",
        "intro": "erste Nachricht immer fest (nicht vom Sprachmodell): „Ich erzeuge druckbare Teile aus deinem Modell, einem Scan oder Maßen. Bewegliche Teile und freies Modellieren kann ich nicht.“ + .info „Was kann Fit the Space?“ (Kurzliste aus dem Katalog)",
        "blase-du": "rechtsbündig, max 85 %, Hintergrund --accent, Rand 2px #111, Radius 12px 12px 4px 12px, Text #111",
        "blase-app": "linksbündig, Hintergrund --panel, Rand 2px --line, Radius 12px 12px 12px 4px",
        "grenze-in-blase": "unter dem Antworttext je Grenze ein .grenze (siehe unten)",
        "warten": "drei Punkte in --muted in einer App-Blase, „Ich schlage etwas vor …“ als Screenreader-Text",
        "eingabe": "form.chat-eingabe: Textfeld (Radius 999px, 2px Rand, placeholder „Wunsch beschreiben …“ bzw. im Schritt Anpassen „Änderung beschreiben …“), runder Sende-Knopf 36px mit Pfeil nach oben (primär); Enter sendet, Umschalt+Enter Zeilenumbruch; max. 600 Zeichen",
        "ausfall": ".alert mit „Der Chat ist gerade nicht erreichbar. Du kannst die Kette selbst zusammenstellen.“ + Knopf „ZU ANPASSEN“"
      },
      "kette": {
        "panel": "section.kette (wie .panel), Kopf „KETTE“ links, „+ OPERATION“ rechts (.btn.small)",
        "gruppen": "Gruppentitel EINGABEN · BAUSCHRITTE · ERGEBNIS (Prompt 138, vorher „OPERATIONEN · REIHENFOLGE ZÄHLT“: Lioba fand den Titel unverständlich; die Reihenfolge zählt nur bei mindestens zwei Operationen, die ein Modell nacheinander verändern – nur dann ↑ ↓ und eine Erklärung hinter dem „i“. Zusätze wirken unabhängig von der Reihenfolge, Konflikte meldet die Prüfung. Prompt 137: ERGEBNIS ohne Kasten, nur Stückzahl und Hinweis)",
        "glied": "button.glied: Rand 2px --line, Radius 10px, Padding 7px 10px; Inhalt „<Nr>. <Name> · <Bezug>“ + Herkunftsmarke; ausgewählt: Schatten 3px --shadow und darunter aufgeklappte Regler",
        "eingabe-fehlt": "Rand 2px gestrichelt, Text --muted, z. B. „Netz · noch nicht geladen“",
        "herkunft": {
          "vom Chat": "Marke: Pille 1.5px Rand --line, 11px, transparent",
          "von dir": "Marke: Pille Hintergrund --soft, 11px",
          "regel": "Herkunft wechselt auf „von dir“, sobald der Nutzer einen Wert des Glieds ändert"
        },
        "aktionen": "am ausgewählten Glied: ↑ ↓ (verschieben), ✕ (entfernen) als .btn.icon 32px; Handy zusätzlich lange drücken nicht nötig – Knöpfe immer sichtbar am gewählten Glied",
        "neu-markiert": "neu vom Chat übernommene Glieder 1,2 s mit 2px --accent-Rahmen (bei reduced motion ohne Animation, nur Rahmen bis zur nächsten Aktion)",
        "grenze-am-glied": "Rand 2px --alert-bg + kleines „!“ (wie .alert summary::before) + Text darunter"
      },
      "katalog": {
        "auswahl": "aufklappender Bereich unter „+ OPERATION“, Vorbild Bereichswahl (Bildvorlage 2): .seg OPERATIONEN | BAUSTEINE, darunter Chips (.chip) mit Symbol",
        "spaeter": "Soll/Kann-Fähigkeiten als Chip mit gestricheltem Rand, Text --muted, „· SPÄTER“, disabled, Tooltip „kommt in einer späteren Ausbaustufe“",
        "nicht-passend": "Chips, deren Voraussetzung fehlt (z. B. Strecken ohne Netz), disabled mit Hinweis „braucht: Netz“"
      },
      "regler": {
        "basis": "vorhandenes .slider-Markup; min/max/step/Standard aus dem Katalog",
        "grenzmarke": "wenn eine Grenze innerhalb des Wertebereichs liegt (z. B. Bauraumhöhe): Strich in --alert-bg über der Spur + Text „Bauraum 250 mm“ darüber (Szenario Mülltonne)",
        "zahl": "rechts neben dem Wert ein kleines Zahlenfeld zum Tippen (MakerWorld-Vorbild), gleiche Grenzen",
        "hilfe": ".info mit Kurztext aus dem Katalog je Parameter"
      },
      "eingabe-karte": {
        "netz": "Ablagefeld (Rand 2px gestrichelt, Radius 14px) „STL hier ablegen oder AUSWÄHLEN“; danach: Name, Dreiecke vorher → nachher, „ausgerichtet“, „n Löcher geschlossen“, Lizenz (.seg CC0 | CC BY | CC BY-SA | ANDERE) und Urheber (Textfeld), Knopf „ERSETZEN“",
        "masse": ".nums mit den Feldern der Eingabe aus dem Katalog",
        "normteil": ".seg mit den Größen (M3 … M8) + Hinweis auf Durchgangsloch nach ISO 273",
        "rolle": "je Netz .seg „WIRD VERÄNDERT“ | „GEGENSTAND“ (Vorschlag kommt aus der Kette; bestimmt grün oder grau)"
      },
      "erkannt-liste": "ul.erkannt: Zeilen wie .plan-list (1.5px Rand, Radius 8px): ✓ „Boden eben“, ✓ „Rand oben 2,0 mm erkannt“, Grenzen als Zeile mit --alert-bg-Rand („18 mm zu schmal“, „Bereich unsicher gescannt“)",
      "pruefung": {
        "liste": "ul.pruefung unter der Vorschau, Gruppentitel LAUFENDE PRÜFUNG",
        "ok": "Zeile mit ✓, Rand 1.5px --line: „Wandstärke 1,6 mm“, „Außenmaß 124 × 84 mm passt in den Bauraum“",
        "warnung": "Zeile mit !, Rand 2px --alert-bg, Text --ink, aufklappbar wie .alert",
        "ueberhang": "Warnzeile „Überhang 2 mm an der Unterseite des Fußes“ + Knopf „FASE EINFÜGEN“ (fügt das Glied fase mit Herkunft „von dir“ ein); die Stellen leuchten in der Vorschau in --alert-bg",
        "nicht-geprueft": "letzte Zeile 12px --muted, ohne Rand: „Nicht geprüft: Festigkeit, Passung am echten Gegenstand“ – immer sichtbar"
      },
      "drucker": {
        "zeile": "erste Zeile der laufenden Prüfung und im Export: „Drucker: Bambu Lab A1 · 256 × 256 × 256 mm“ + .btn.small „ÄNDERN“",
        "auswahl": "aufklappender Bereich (wie Katalog): Liste der Vorlagen als .plan-list-Knöpfe (Name + Bauraum), darunter „MEINE DRUCKER“ (gespeicherte eigene) und „Eigene Maße“ mit .nums Länge/Breite/Höhe; Knopf „ALS MEINEN DRUCKER SPEICHERN“ (Name eingeben)",
        "speicher": "localStorage-Schlüssel fit-the-space-drucker = {gewaehlt, eigene:[{name,x,y,z}]} – unabhängig vom Projektzustand, gilt für alle künftigen Projekte; Lesen/Schreiben in try/catch",
        "handy": "Zeile unter der Vorschau, Auswahl als Liste im Ketten-Bereich"
      },
      "grenze": "div.grenze: Rand 2px --alert-bg, Radius 10px, Kopf „! GRENZE · <GLIED>“ (Unbounded 11px), Text „<was nicht geht>“, Zeile „Stattdessen: <Alternative>“ fett",
      "datei-zeile": "li.datei: Name (z. B. kasten_stapelbar.3mf), Größe, Knopf ↓; „ALLE SPEICHERN“ primär darunter; „TEILEN“ (Web Share API mit Dateien, nur wenn navigator.canShare({files}) – sonst ausgeblendet)",
      "markierungen-3d": "Schnittebene als halbtransparente Ebene (--accent 25 %) mit gestricheltem Rand --schnitt; erkannte Bezüge als Eckpunktfarbe --erkannt; unsichere Bereiche --unsicher; angeklickte Bohrung als Ring + Achse in --ink"
    },
    "zugaenglichkeit": [
      "alle Knöpfe ≥ 44 × 44 px Trefferfläche auf dem Handy",
      "Fokus sichtbar: outline 2px --accent, offset 2px (vorhanden)",
      "Chat-Verlauf aria-live=polite; Prüfung role=status",
      "Grenzen und Warnungen nie nur über Farbe – immer „!“ und Text"
    ]
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // ICONS – keine Bibliothek. Unicode-Zeichen wie bisher + kleines Inline-SVG-Set
  // (24×24, stroke currentColor 1.8, round caps – Stil von SCHRITT_ICONS aus Shape the Scan)
  // in js/ui/symbole.js als SYMBOLE.<id>
  // ─────────────────────────────────────────────────────────────────────────────
  "icons": {
    "zeichen": {
      "erledigt": "✓", "warnung": "!", "info": "i", "aufklappen": "▸ / ▾",
      "rueckgaengig": "↶", "hoch": "↑", "runter": "↓", "entfernen": "✕",
      "hinzufuegen": "+", "senden": "↑ (im runden Knopf)", "speichern": "↓", "extern": "↗"
    },
    "svg": {
      "eingabe.netz": "Dreieck aus drei Dreiecken (Netz)",
      "eingabe.masse": "Lineal",
      "eingabe.normteil": "Schraube von der Seite",
      "eingabe.querschnitt": "Kreis + Rechteck (später)",
      "op.grundformen": "Fadenkreuz (Kreis mit vier Strichen, wie SCHRITT_ICONS.bohrung)",
      "op.strecken": "zwei Pfeile auseinander mit senkrechter Linie",
      "op.gegenstueck": "Form und passende Mulde, versetzt",
      "op.vereinigen": "zwei überlappende Quadrate, gefüllt",
      "op.abziehen": "Quadrat mit ausgeschnittenem Kreis",
      "op.versetzen": "Rechteck mit gestricheltem Rechteck außen",
      "op.unterteilen": "Rechteck mit Gitter 2×2",
      "op.fase": "Stufe mit 45°-Schräge darunter",
      "op.uebergang / op.glaetten / op.spiegeln": "Platzhalter-Symbole für „später“-Chips",
      "drucker": "Drucker von vorn (Rahmen mit Druckkopf)",
      "baustein.wandplatte": "Platte mit zwei Löchern",
      "baustein.box": "offener Kasten",
      "baustein.schale": "flacher Kasten",
      "baustein.fuss": "Platte mit Stufe",
      "baustein.deckel": "Platte mit Rand nach unten",
      "baustein.stapelrand": "zwei Kästen übereinander",
      "baustein.befestigung": "Schraube in Wand",
      "baustein.beschriftung": "„Aa“",
      "baustein.halter": "Köcher-Umriss (für Köcher, Konsole, Leiste)",
      "teilen": "Kasten mit Pfeil nach oben"
    },
    "app": {
      "favicon / apple-touch / 192 / 512 / maskable": "verschmolzen (FRAGE 10): grünes Quadrat (#a4d63a, Rand #111, Radius 12/64) mit drei konzentrischen Op-Art-Ringen statt einem Kreis; maskable mit 20 % Sicherheitsrand; ersetzt icons/ von Fill the Space",
      "theme-color": "#a4d63a (wie bisher)"
    }
  }
}
```

---

## 3. Verhalten, das zum Design gehört

### 3.1 Datenmodell der Kette (`js/kette/kette.js`)

```jsonc
{
  "version": 1,
  "wunsch": "Meine Kästen aus dem Internet rutschen beim Stapeln ab.",
  "eingaben": [
    { "id": "e1", "art": "netz", "rolle": "modell",        // modell = wird verändert (grün), gegenstand = nur Bezug (grau)
      "name": "kasten.stl", "lizenz": "CC BY-SA", "urheber": "…", "herkunft": "chat" }
  ],
  "glieder": [                                              // Reihenfolge zählt, von oben nach unten ausgewertet
    { "id": "g1", "typ": "op", "op": "grundformen", "auf": "e1", "herkunft": "chat", "p": {} },
    { "id": "g2", "typ": "op", "op": "gegenstueck", "auf": "e1", "bezug": "rand", "herkunft": "chat", "p": { "spiel": 0.3 } },
    { "id": "g3", "typ": "baustein", "baustein": "stapelrand", "herkunft": "du", "p": { "randhoehe": 4 } }
  ],
  "grenzen": [ { "grenze": "beweglich", "glied": "ergebnis", "alternative": "aufgesteckter Deckel" } ]
}
```

Auswertung (`werteKetteAus(kette, netze) → modell`): Ein Arbeitskörper A (SDF) läuft durch die Glieder.
Eingabe „modell“ setzt A = Netzfeld; ein Grundkörper-Baustein vereinigt sich mit A (oder startet A).
`grundformen` ändert keine Form, legt aber Bezüge in den Kontext (Auflage, Rand oben, Schnittebene, angeklickte Bohrungen);
Glieder, die einen Bezug brauchen, prüfen das über `braucht` im Katalog. `gegenstueck` mit `bezug:"ganz"` zieht
den versetzten Gegenstand von A ab (`max(A, -(G - spiel))`), mit `bezug:"rand"` legt es ein 2D-Profil (Innenkontur − Spiel)
in den Kontext, das `stapelrand` oder `deckel` verwendet. Ergebnis ist ein Modellobjekt **im Format von Fill the Space**,
damit `update()`, Vorschau, Prüfung, Anordnung und Export unverändert weiterarbeiten.

### 3.2 Katalog (`js/katalog/katalog.js`)

Die Datei enthält nur `const KATALOG = { … };` mit **reinem JSON** (keine Funktionen, keine Kommentare), damit der Vermittler
dieselbe Datei lesen kann (siehe 3.4). Abhängige Grenzen (z. B. „Strecken höchstens bis Bauraum“) rechnet `pruefen.js`.

| Bereich | Einträge (Muss, wählbar) | Später (sichtbar, nicht wählbar) |
|---|---|---|
| Eingaben | `netz`, `masse`, `normteil` | `querschnitt`, `raumscan` |
| Operationen | `grundformen` (Auflage, Rand oben, Schnittebene, angeklickte Bohrung), `strecken`, `gegenstueck`, `vereinigen`, `abziehen` (Mulde, Bohrung, Kanal, Normteil-Bohrung), `versetzen`, `unterteilen` (Fächer, getrennte Schalen), `fase` (Überhang durch 45°-Fase ersetzen, vorgezogen aus F24) | `uebergang`, `glaetten`, `spiegeln` |
| Bausteine | Grundkörper `wandplatte`, `box`, `schale`, `fuss`, Halter `koecher`/`konsole`/`leiste` (Grundkörper nach Maßen), `deckel`, `stapelrand`, `befestigung`, `beschriftung` | `scharnier`, `verbinder` |
| Grenzen | `beweglich`, `ueber_bauraum`, `freies_modellieren`, `keine_eingabe`, `feine_details`, `lizenz_keine_aenderung`, `unsicher_gescannt`, `freiform`, `nicht_geprueft` | – |
| Normteile | Durchgangslöcher ISO 273 mittel aus Shape the Scan: M3 3,4 · M4 4,5 · M5 5,5 · M6 6,6 · M8 9 mm | – (keine Magnete) |

Jeder Eintrag hat: `id`, `name`, `glied` (eingabe/operation/ergebnis), `stufe` (`muss`/`spaeter`), `braucht`
(z. B. `["netz","schnittebene"]`), `p` (Parameter mit `l`, `u`, `min`, `max`, `step`, `std`, `hilfe`), `hint`.
Standardwerte aus Fill the Space: Spiel 0,3 mm (`BOX_SPIEL`), Stapelfuß 3 mm (`BOX_FUSS`), Wand 1–5 mm, Druckraum 250 mm.

### 3.3 Prüfung (`js/katalog/pruefen.js`)

- `pruefeKette(kette)` vor jeder Übernahme (Chat und Hand): nur Katalog-IDs, Stufe `muss`, `braucht` erfüllt,
  Parameter in Grenzen (sonst auf Grenze setzen und als Abweichung merken). Ergebnis
  `{ok, fehler:[{glied, index, text, alternative}]}`. Ein Vorschlag mit Fehlern wird **nicht** übernommen.
- Laufende Prüfung nach jeder Neuberechnung (F14):
  **Wandstärke** – an Stichproben der Vorschau-Eckpunkte nach innen laufen, bis das Feld wieder positiv ist; Minimum
  anzeigen, Warnung unter **1,2 mm** (Konstante `WAND_MIN` im Katalog). **Bauraum** – `bedAlert()` aus `empfehlung.js`
  unverändert, mit `state.bed` aus der Druckerwahl (3.6). **Überhang** – Dreiecke der Vorschau, deren Normale mehr als 45°
  von der Senkrechten nach unten zeigt (`n.z < -cos 45°`), die nicht auf dem Druckbett liegen (z > 0,3 mm) und
  zusammen mehr als 4 mm² ergeben; Meldung mit größter Breite und Lage, Stellen in der Vorschau markiert, Alternative
  „Fase einfügen“. Druckrichtung wie in Fill the Space (`model.dir`). **Nicht geprüft** – feste Zeile.
  **Randabstand** bei Normteil-Bohrung (Abnahme F16): Abstand Achse ↔ Außenfläche < 1,5 × Durchmesser → Warnung.
- Operation **Fase** (`js/operationen/fase.js`): auf dem Rechenraster der Vorschau Schicht für Schicht von oben nach unten
  `gefuellt[z] = innen[z] ∪ schrumpfe(gefuellt[z+1], h)` – füllt unter jedem Überhang einen 45°-Keil (waagerechte
  Bohrungen werden oben spitz, wie ein Tropfen). Parameter: `breite` max. Fasenbreite 0–10 mm (Standard 5),
  `bereich` „alle Überhänge“ | „nur gemeldete“. Das Ergebnis wird als Abstandsfeld weitergegeben wie ein Netz.

### 3.4 Chat und Vermittler (F1, F3, Ausfall, Daten)

- Browser → `POST <VERMITTLER_URL>/kette` mit `{wunsch, verlauf (die letzten 6 Texte), eckdaten}`. `eckdaten` sind nur:
  Eingabe-Arten und Rollen, Außenmaße der geladenen Netze (Begrenzungsbox, gerundet auf 1 mm), die aktuelle Kette
  (IDs und Parameter), Druckraum. **Keine Netzdaten, keine Dateinamen, kein Druckername.**
- Vermittler (`vermittler/worker.js` + `kern.js`, **Cloudflare Worker**, kostenlose Stufe bis 100.000 Anfragen am Tag;
  geändert in Prompt 23, siehe FRAGE 12): mehrere Anbieter nacheinander, Reihenfolge und Modelle als Worker-Variablen
  (`ANBIETER_REIHENFOLGE`, `MODELLE`). Antwortet ein Anbieter nicht (9 s), ist sein Limit erreicht, kommt ein Fehler oder
  passt die Antwort nicht ins feste Format bzw. nennt ein Glied außerhalb des Katalogs, fragt er den nächsten; wer
  ausgefallen ist oder sein Limit erreicht hat, wird 3 bzw. 15 Minuten übersprungen (Wächter als Durable Object). Jeder
  Anbieter hat einen eigenen Schlüssel als Cloudflare-Secret, der nur im Kopf der Anfrage an den Anbieter geht.
  Schutz: nur der Ursprung der App (CORS), Limit pro Minute und Tag, Wunschtext höchstens 600 Zeichen, Anfrage höchstens
  8 KB, Zeitlimit insgesamt 20 s. `katalog.js` wird beim Bereitstellen als Text eingebunden (dieselbe Datei wie in der App);
  daraus entstehen Systemtext und JSON-Schema (Enums = Katalog-IDs der Stufe `muss`, die schon `bereit` sind).
  Die App erfährt, welcher Anbieter geantwortet hat, und zeigt es klein unter der Antwort.
- Antwortschema: `{ antwort: string, kette: {lage, eingaben:[{art, rolle}], glieder:[{id, werte:[{name, zahl, text}]}]}, grenzen: [{grenze, glied, alternative}], fehlt: [eingabeArt], suchbegriff: string }`
  (alle Felder Pflicht, damit es auch mit strengem JSON-Schema der Anbieter geht; `suchbegriff` leer, wenn keiner nötig ist).
  `suchbegriff` nur, wenn ein Modell fehlt; er erscheint als Text in der Blase („Suchbegriff: router wandhalter“) –
  ohne Plattformliste, ohne Links (Rest von F20 bleibt „später“). Der Systemtext verlangt, auf Modelle hinzuweisen,
  deren Lizenz Änderungen erlaubt.
- Im Browser: Antwort → `pruefeKette` → übernehmen (Herkunft „vom Chat“) oder ablehnen mit Nennung des Glieds.
  Grenzen erscheinen in der Blase, am Glied und – sofern messbar (Bauraum) – als Grenzmarke am Regler.
- Zeitlimit 20 s; Fehler/Offline → Ausfall-Hinweis; die Kette bleibt im Schritt Anpassen voll bedienbar.

### 3.5 Netz-Pipeline (F4–F6, F8–F11, F16)

1. **Laden** `stl-lesen.js`: binär und ASCII, eigene kleine Lese-Funktion (kein STLLoader nötig, r128 bleibt).
2. **Ausdünnen** `ausduennen.js`: Eckpunkt-Raster (Vertex Clustering), Rastergröße so gewählt, dass ≤ 100.000 Dreiecke bleiben.
3. **Ausrichten und Löcher schließen** `ausrichten.js`: größte ebene Fläche (flächengewichtetes Normalen-Histogramm) nach
   unten, auf z = 0, in x/y zentriert und nach der kleinsten Grundfläche gedreht; offene Randschleifen bis 30 mm Umfang
   mit einem Fächer schließen, größere als „unsicher gescannt“ markieren.
4. **Abstandsfeld** `abstandsfeld.js` + `feld-worker.js`: Rasterweite `max(0,5 mm, größtes Maß / 160)`, schmales Band
   (3 Zellen) mit exaktem Punkt-Dreieck-Abstand, Vorzeichen über gewichtete Normalen, außen per Flutfüllung; Abfrage
   trilinear als normale SDF-Funktion `f(x,y,z)` – passt damit direkt zu `formen.js`, `polygonize()` und `snapToSurface()`.
5. **Grundformen** `grundformen.js`: Auflage (aus Schritt 3), Rand oben, Schnittebene (längster Abschnitt mit
   gleichbleibendem Querschnitt über `schnitt.js`, ohne Bohrung, dessen Mitte), angeklickte Bohrung (Strahl aus der
   Vorschau → Dreiecke im Umkreis → Zylinder-Anpassung nach `_cylinder_from` / `_refine_cylinder` aus `primitives.py`).
6. **Operationen** `js/operationen/<id>.js`, Muster wie `HALTERUNGEN`: `OPERATIONEN.<id> = { anwenden(A, p, ctx) }`.
   Strecken: Bereich hinter der Schnittebene verschieben, Lücke mit dem Querschnitt an der Ebene füllen – Bohrungen
   bleiben dadurch unverzerrt.

### 3.6 Drucker und Bauraum (F25, vorgezogen)

- `js/drucker/vorlagen.js`: `DRUCKER_VORLAGEN = [{id, name, x, y, z}]` mit häufigen Druckern, z. B. Bambu Lab A1 mini
  (180³), Bambu Lab A1 / P1S / X1C (256³), Prusa MINI+ (180³), Prusa MK4S (250 × 210 × 220), Prusa CORE One
  (250 × 220 × 270), Creality Ender-3 V3 SE (220 × 220 × 250), Creality K1 (220 × 220 × 250), Anycubic Kobra 3
  (250 × 250 × 260), Elegoo Neptune 4 (225 × 225 × 265). **Werte vor der Umsetzung mit den Herstellerangaben abgleichen.**
- Ohne Wahl gilt wie bisher 250 × 250 × 250 mm (`DRUCKBETT`) mit dem Hinweis „Drucker wählen“.
- Gewählter Drucker und eigene Drucker liegen unter `fit-the-space-drucker` im Browser und gelten für alle künftigen
  Projekte; `state.bed` wird daraus gesetzt, `bedAlert()` bleibt unverändert. Das Feld „Drucker“ von Fill the Space
  (drei Zahlenfelder) wird zur Option „Eigene Maße“ in dieser Auswahl.

---

## 4. Tabelle Datei · Herkunft · Änderung

Herkunft: **FtS** = Fill the Space, **StS** = Shape the Scan (verschachtelter Stand), **neu** = entsteht neu.
Änderung: **unverändert** · **angepasst** · **portiert** (Logik übertragen, Code neu) · **neu** · **nicht übernommen**.

| Datei | Herkunft | Änderung |
|---|---|---|
| `js/geometrie/formen.js` | FtS | unverändert |
| `js/geometrie/netz.js` | FtS | unverändert |
| `js/geometrie/schrift.js` | FtS | unverändert |
| `js/halterungen/register.js` | FtS | unverändert (Registry bleibt Quelle der Halter- und Box-Bausteine) |
| `js/halterungen/befestigung.js`, `schrauben.js`, `empfehlung.js` | FtS | unverändert |
| `js/halterungen/koecher.js`, `konsole.js`, `leiste.js` | FtS | unverändert (Grundkörper nach Maßen) |
| `js/boxen/grundform.js`, `stapelbox.js`, `deckelbox.js`, `sortierkasten.js` | FtS | unverändert (Box, Schale, Deckel, Stapelfuß, Fächer) |
| `js/export/stl.js`, `vereinfachen.js`, `download.js` | FtS | unverändert |
| `js/export/dreimf.js` | FtS | angepasst: Metadaten `Title`, `Designer` (Urheber), `License` je Teil; mehrere Teile als getrennte Objekte möglich |
| `js/ui/dom.js` | FtS | unverändert |
| `js/ui/anordnung.js` | FtS | angepasst: Teile sind gespeicherte Ergebnisse `{name, kette, modell}` statt `{type, v}`; `planEntry` holt das Netz aus dem Ergebnis; Wand oder Kasten richtet sich nach dem Grundkörper der Kette |
| `js/ui/vorschau3d.js` | FtS + StS | angepasst: Gegenstand als graues Netz (neue Ghost-Art `netz`), Markierungen (Eckpunktfarben, Schnittebene, Bohrungsring), Klick-Auswahl mit Bewegungsschwelle 4 px und Raycaster (aus StS `main.js`), Kamera-Einpassung wie StS `showGeometry` |
| `js/ui/formular.js` | FtS | angepasst: `renderFields(box, felder, werte, onChange)` allgemein für Parameter eines Glieds; `renderTypes` entfällt (Katalog ersetzt die Bereichswahl); Regler bekommen Grenzmarke und Zahlenfeld |
| `js/ui/werkzeuge.js` | FtS | angepasst und umbenannt in `js/ui/schritte.js`: Werkzeugleiste → Schrittleiste; `data-tool` → `data-schritt`; Wisch-Code bleibt |
| `js/zustand.js` | FtS | angepasst: `state = {schritt, kette, auswahl, chat, bed, format, farben, plan, ansicht, verlauf}`, Speicher-Schlüssel `fit-the-space-v1`; Netze ~~werden **nicht** gespeichert~~ liegen seit Prompt 181 als Kopie auf dem Gerät (IndexedDB, `js/netz/sicherung.js`) und kommen nach dem Neuladen zurück |
| `js/main.js` | FtS | angepasst: `update()` wertet die Kette aus statt `state.type`; Rechenraster-Formel bleibt; Speichern wandert nach `js/ui/export.js` |
| `css/style.css` | FtS | angepasst: alle Tokens und vorhandenen Regeln bleiben; `.pages` → `.schritte`; Handy-Regeln für Schritte statt Werkzeuge; neue Komponenten am Ende (Abschnitt „Fit the Space“) |
| `index.html` | FtS | angepasst: neuer Kopf (Titel, Bildmarke, Dreiecksnetz, Schrittleiste), vier Schritt-Bereiche `data-schritt`, Skriptliste ergänzt, `?v=`-Nummern ab 1 |
| `manifest.webmanifest` | FtS | angepasst: Name „Fit the Space“, neue Symbole |
| `sw.js` | FtS | angepasst: neuer Cache-Name, neue Dateien; Anfragen an den Vermittler nie zwischenspeichern |
| `icons/*` | neu | neu nach Bildmarke (FRAGE 10) |
| `.claude/launch.json` | FtS | angepasst: Port 8770 (8766 bleibt Fill the Space), Windows-Eintrag mit `python` |
| `.gitattributes`, `.gitignore`, `.nojekyll` | FtS | unverändert |
| `docs/DOKUMENTATION-VORGABE.md` | FtS | unverändert (Protokoll-Vorgabe) |
| `docs/TECHNIK-NOTIZEN.md` | FtS | angepasst: Kette, Katalog, Netz-Pipeline, Vermittler ergänzt; Stolperfallen bleiben |
| `README.md`, `CLAUDE.md`, `UEBERGABE.md` | FtS | angepasst bzw. neu geschrieben für Fit the Space |
| `prompt-log.md`, `prompt-log-bilder/` | neu | neu (Fill the Space behält sein Protokoll; Verweis darauf im Kopf) |
| `js/foto/erkennung.js`, `js/ui/foto.js`, `js/halterungen/individuell.js` | FtS | nicht übernommen. Seit Prompt 118 gibt es einen eigenen Weg mit einem Blatt Papier als Maßstab: `js/foto/blatt.js`, `js/netz/umriss.js`, `js/ui/foto.js` |
| `archiv/halterung-demo.html`, `netlify.toml` | FtS | nicht übernommen |
| `js/konfig.js` | neu | `VERMITTLER_URL`, Zeitlimit |
| `js/katalog/katalog.js` | neu (Inhalt aus Lastenheft 1.4, Normteile aus StS `ISO273`) | neu |
| `js/katalog/pruefen.js` | neu | neu |
| `js/kette/kette.js` | neu | neu: Datenmodell, Auswertung zum FtS-Modellobjekt |
| `js/kette/verlauf.js` | neu | neu: Rückgängig/Wiederholen (Schnappschüsse der Kette, max. 50) |
| `js/netz/stl-lesen.js` | neu | neu |
| `js/netz/suche.js` | neu (Prompt 69, 73) | Modelle in Wikimedia Commons suchen und laden; MyMiniFactory über den Vermittler suchen (Prompt 73); Websuche über Tavily auf Knopfdruck (Prompt 80) |
| `js/netz/ausduennen.js`, `ausrichten.js` | neu | neu |
| `js/netz/abstandsfeld.js`, `feld-worker.js` | neu | neu |
| `js/netz/schnitt.js` | StS `frontend/main.js` (`schnittRichtung`, `zeigeSchnitt`) | portiert: Kontur an einer Ebene, zusätzlich zu Polygonen verbunden (für `poly2` aus `formen.js`) |
| `js/netz/grundformen.js` | StS `backend/primitives.py` (`_plane_from`, `_refine_plane`, `_cylinder_from`, `_CylinderFit`, `_refine_cylinder`, `estimate_noise`) | portiert nach JavaScript, nur Ebene und Zylinder, nur örtlich |
| `js/operationen/grundformen.js`, `strecken.js`, `gegenstueck.js`, `vereinigen.js` (inkl. Abziehen), `versetzen.js`, `unterteilen.js`, `fase.js` | neu | neu |
| `js/drucker/vorlagen.js`, `js/ui/drucker.js` | neu (Feld „Drucker“ aus FtS `index.html`/`main.js` geht darin auf) | neu: Vorlagen, Auswahl, eigene Drucker dauerhaft gespeichert |
| `js/bausteine/bausteine.js` | neu, nutzt FtS-Builder | neu: Box/Schale → `buildBox`, Halter → `HALTERUNGEN.*`, Befestigung → `mountParts`, Beschriftung → `schriftModel`; Wandplatte, Fuß, Deckel/Stapelrand aus Randprofil neu |
| `js/chat/chat.js`, `js/chat/boxen-chat.js`, `js/chat/vermittler.js` | neu | neu |
| `js/ui/kette-liste.js`, `katalog-auswahl.js`, `eingaben.js`, `pruefung.js`, `export.js`, `symbole.js` | neu (Export-Teil aus FtS `main.js`) | neu |
| `vermittler/worker.js`, `kern.js`, `wrangler.toml`, `README.md` | neu | neu (Prompt 23): mehrere Anbieter, Klick-Anleitung im README |
| `js/operationen/uebergang.js` | neu | neu (Prompt 28, F23): Bauteilart `adapter` – Rohr zwischen zwei Querschnitten (Kreis, Rechteck, Langloch), Schräge höchstens 45°; in der Kette ist der Übergang der Grundkörper (`KAT_B` übernimmt Operationen mit `"erzeugt": true`), die Querschnitte A und B sind Eingaben |
| `tests/vermittler-test.html` | neu | neu (Prompt 23, nur Entwicklung): Vermittler mit vorgetäuschten und mit echten Anbietern testen |
| `testdaten/` | StS `testdaten/` | Auswahl kopiert: `winkel`, `quader_bohrungen`, `testdaten_praxis/kasten_gehaeuse`, `platte_tasche_nut`, `halter_schraege`, je mit `_rauschen` und `.txt`-Sollmaßen; `Mattes_Nuss.stl` (1,7 MB); Erzeuger-`.py` nicht |
| `js/konto/verbindung.js`, `js/konto/konto.js`, `css/konto.css` | neu | neu (Prompt 116): Verbindung zu Supabase ohne Bibliothek; Fenster mit Anmeldung, Teilen, Projekten und Konto |
| `datenbank/` | neu | neu (Prompt 116): `schema.sql` (Tabellen, Rollen, Zugriffsregeln), `README.md` (Klickanleitung), `startteile/` (nur lokal, in `.gitignore`) |
| `datenschutz.html` | neu | neu (Prompt 116): Entwurf, Angaben in eckigen Klammern fehlen noch |
| `tests/datenbank-test.html`, `tests/konto-mock.js` | neu | neu (Prompt 116, nur Entwicklung): Zugriffsregeln in echtem Postgres prüfen; Supabase vortäuschen |
| `testdaten-gross/` | StS `reale_daten_scan/` | nur lokal, in `.gitignore`: `Merge_03_mesh.stl` (43 MB, ≈ 870.000 Dreiecke – Abnahme F4/F5 „über 500.000“) und `Merge_04_mesh.stl` (16 MB) |
| `tests/pruefseite.html` | neu | neu (nur Entwicklung): lädt Testdaten im Browser und vergleicht mit den Sollmaßen |
| StS `backend/` (außer Vorlage oben), `frontend/index.html`, `style.css`, `tests/`, `exports/`, `versuche/` | StS | nicht übernommen (Python-Server, build123d, STEP) |

---

## 5. Geklärte und offene Punkte

| Nr. | Thema | Entscheidung (23.11.2026, Prompt 2) |
|---|---|---|
| 1 | Vermittler | Cloudflare Worker (kostenlose Stufe); Schlüssel als Worker-Secret; Bereitstellung mit `wrangler deploy` |
| 2 | Suche nach Modellen | Nur ein Suchbegriff im Chat-Text, keine Plattformliste, keine Links – **geändert in Prompt 69:** Suche in Wikimedia Commons in der App, Knöpfe zu MyMiniFactory, Printables, Thingiverse |
| 3 | Überhang | Wird eingebaut: Warnung in der laufenden Prüfung **und** Operation „Fase“ (F24 vorgezogen) |
| 4 | Mindest-Wandstärke | Warnung unter 1,2 mm |
| 5 | Drucker / Bauraum | Nutzer wählt den Drucker aus Vorlagen häufiger Drucker oder gibt eigene Maße ein; wird für künftige Projekte gespeichert (F25 vorgezogen, Abschnitt 3.6) |
| 6 | Beschriftung, Befestigung | Nur auf Grundkörper-Bausteinen |
| 7 | Repository | Neue GitHub-Organisation `fit-the-space`, Repository `fit-the-space.github.io` → Adresse `https://fit-the-space.github.io/` (wie bei Fill the Space). Ob der Name frei ist, prüft Lioba beim Anlegen; Einrichtung wie in `UEBERGABE.md` von Fill the Space (Deploy Keys in der Organisation erlauben). **Stand 23.11.2026:** Organisation und Repository angelegt, Repository vorerst **privat**; GitHub Pages erst, wenn es öffentlich wird (kostenloser Plan) – bis dahin Test nur über den lokalen Server |
| 8 | Stand Shape the Scan | Verschachtelter Ordner `stl-parametrisch-app/stl-parametrisch-app` |
| 9 | Große Scans | Nicht ins Repository; `testdaten-gross/` lokal und in `.gitignore` (Entscheidung von Claude, Widerspruch jederzeit möglich) |
| 10 | App-Symbol | Verschmolzen: grünes Quadrat mit Op-Art-Ringen; im Kopf beide Zeichen nebeneinander |
| 11 | Normteile | Schrauben M3–M8 nach ISO 273, keine Magnete |
| 14 | Bauteil für einen Gegenstand (Prompt 17) | Statt eines frei kombinierbaren Glieds „Gegenstück“ drei klare Halte-Arten: **In einer Kiste einlegen** (Inlay, mehrere Gegenstände mit Anzahl, Kiste passend oder eigene Maße), **Halter um den Gegenstand** (Hülle in Gegenstandsform mit Rückwand und Befestigung, neue Bauteilart `formhalter`), **In einem Köcher stehen** (Maße aus dem Gegenstand, Mulde am Boden). „Neues nach Maß“ bleibt ohne Gegenstück. Abziehen eines zweiten eigenen Teils folgt mit „mehrere Netze“ und „Vereinigen“. |
| 13 | Lizenz (Prompt 15) | Bei selbst geladenen Dateien keine Lizenzabfrage – dafür ist der Nutzer selbst verantwortlich. Lizenz und Urheber werden erst bei Modellen aus der späteren Suche (F20) automatisch mitgeladen und in die Datei geschrieben (Export-Technik dafür ist schon vorhanden). |

- **F23 vorgezogen (Prompt 28, 01.12.2026, Lioba):** Das Staubsauger-Beispiel (Lastenheft Beispiel 3, F23, Soll) kommt
  vor der Abnahme. Umgesetzt: Eingabe Querschnitt (Kreis, Rechteck, Langloch; gemessenes Maß; Adapter steckt außen drüber
  oder innen hinein) und Operation Übergang (Länge, Wandstärke, Spiel, Länge der Steckenden; Übergang wird automatisch so
  lang, dass die Schräge höchstens 45° hat).
- **Muss-Lücken geschlossen (Prompt 30, 01.12.2026, Lioba):** Eingabe **Normteil** (Schraube M3–M8, ISO 273; kommt
  automatisch in die Kette, sobald „Bohrung vergrößern“ oder „Abziehen · Bohrung“ darin ist – die Schraube steht nicht mehr
  am Glied), Operationen **Abziehen** (Bohrung, Mulde, Kanal; von oben oder vorne; Randprüfung 1,5 × Ø nach F16),
  **Versetzen** (± mm, Wandstärke in der Prüfung mitgerechnet), Bausteine **Wandplatte** (mit Befestigung und
  Beschriftung) und **Fuß** (nach Maß oder mit Gegenstand als Ständer mit Mulde, neue Halte-Art „Auf einem Fuß stehen“),
  **Grenzmarke Bauraum** an Reglern und Zahlenfeldern (Abschnitt 2, „regler.grenzmarke“). Dazu aus „später“ vorgezogen:
  **Spiegeln** (links ↔ rechts, vorne ↔ hinten; Beschriftung bleibt lesbar; nicht bei einem Teil für einen Gegenstand)
  und am Adapter ein **Anschlag** (Ring bzw. Kragen, höchstens 2 mm breit). **Grundformen finden** ist seit Prompt 31 ein
  eigenes Glied: zeigt Auflage, oberen Rand (Kastenrand oder nur ein Loch), Schnittebene (auch in der Vorschau) und
  angeklickte Bohrungen; ändert die Form nicht. Damit sind alle Muss-Einträge des Katalogs bereit.
- **FRAGE 15 – Querschnitt aus dem Scan (entschieden 01.12.2026, Prompt 29, Lioba: jetzt einbauen):** Form „Aus dem
  Scan“ je Anschluss. Die STL wird gelesen, ausgedünnt, Löcher geschlossen, ausgerichtet; die Achse ist die mit dem längsten
  gleichbleibenden Querschnitt (`konstanterBereich`), geschnitten wird darin an mehreren leicht versetzten Lagen, genommen
  der größte geschlossene Umriss. Außenumriss für „außen drüber“, größter Umriss darin (Öffnung) für „innen hinein“. Der
  Umriss (höchstens 160 Punkte, auf die Mitte geschoben) ist das Profil; für die Vorschau als Abstandsfeld auf einem
  0,25-mm-Raster. Das Netz wird nicht behalten, nur der Umriss (bleibt im Browser, geht nicht an den Vermittler).
  Testdaten: `testdaten/adapter/` (erzeugte Scans mit Rauschen, Erzeuger `scans_bauen.py`, Sollmaße je `.txt`).
- **FRAGE 12 – Modell und Kosten (Prompt 23, 26.11.2026):** Lioba hat entschieden: drei kostenlose Anbieter im
  Hintergrund, Reihenfolge als Einstellung, Claude später als weiterer Anbieter. Gewünschte Startreihenfolge war
  GitHub Models → Google Gemini → Mistral. **Prüfung der Bedingungen am 26.11.2026 (offizielle Seiten):**

  | Anbieter | Kostenlos? | Limits | Eingaben zum Training | Ergebnis |
  |---|---|---|---|---|
  | GitHub Models | – | – | – | **seit 30.07.2026 eingestellt** (docs.github.com/en/github-models: „fully retired … inference API … no longer available“) |
  | Google Gemini | ja (u. a. `gemini-3.5-flash-lite`, `gemini-3.6-flash`) | je Projekt in AI Studio, keine festen Zahlen veröffentlicht | unbezahlt: ja, auch Prüfung durch Menschen; für Entwickler in der EU gelten die Datenregeln der bezahlten Stufe | **kostenlose Stufe nicht erlaubt**, wenn die App Nutzern in EWR/Schweiz/UK angeboten wird (Nutzungsbedingungen: „only Paid Services“) |
  | Mistral | **nein** – „Free mode … doesn’t include API access“; API nur mit Abrechnung (pay-as-you-go) | im Konto einsehbar | Verbraucher-Bedingungen: Widerspruch möglich; API-Bedingungen nicht vollständig gelesen | nur bezahlt (Mistral Small 0,15 $/0,60 $ je 1 Mio. Tokens ≈ 0,1 ct je Wunsch) |
  | Cloudflare Workers AI (zusätzlich geprüft) | ja, 10.000 Neurons am Tag, danach Fehler statt Kosten | 300 Anfragen/min | **kein Training**, keine Speicherung der Eingaben | geeignet; ≈ 35 Wünsche am Tag mit Llama 3.3 70B, kein eigener Schlüssel |
  | Groq (zusätzlich geprüft) | ja, ohne Karte | `gpt-oss-120b` u. a. 30/min, 1.000/Tag | keine Speicherung der Eingaben (Zero Data Retention einstellbar); eine ausdrückliche Aussage „kein Training“ nicht gefunden | geeignet; strenges JSON-Schema |

  **Umsetzung:** Vermittler mit beliebig vielen Anbietern (OpenAI-kompatible Schnittstelle + Workers AI), Reihenfolge und
  Modelle als Worker-Variablen. Mistral und Gemini stehen als Einträge bereit, aber nicht in der Reihenfolge.
  **FRAGE 12a (entschieden 26.11.2026, Prompt 24, Lioba):** Zwei kostenlose Anbieter reichen. **Startreihenfolge:
  Cloudflare Workers AI → Groq.** Kein bezahlter Anbieter, keine Zahlungsdaten. Ein dritter (Mistral, Gemini bezahlt oder
  später Claude) lässt sich jederzeit über `ANBIETER_REIHENFOLGE` und ein Secret ergänzen.
- **Abweichungen vom Lastenheft nach eigenem Testen (01.12.2026, Lioba):**
  - Prompt 38: Startseite mit zwei Karten „Neu bauen“ und „Modell ändern“. Die Ausgangslagen „Neues nach Maß“ und
    „Bauteil für einen Gegenstand“ (Lastenheft 1.3) waren kaum zu unterscheiden; der Gegenstand wird jetzt bei Box,
    Köcher und Fuß im Schritt Anpassen „hineingelegt“. Intern gibt es weiter drei Lagen (Kette, Chat, Prüfung).
  - Prompt 40: **drei Schritte statt vier** – Wunsch, Anpassen, Export. Lastenheft und Design Brief nennen vier Schritte
    (Wunsch, Eingaben, Anpassen, Export; Handy „Schritt n von 4“). Eingaben und Anpassen waren für Nutzer kaum zu
    unterscheiden. Die Eingaben (Maße, Netz, Querschnitt, Normteil) stehen jetzt als oberste Gruppe der Kette im Schritt
    Anpassen, als Karten zum Zuklappen. Die Kette aus Eingaben, Operationen und Ergebnis bleibt vollständig sichtbar.
- **Ergänzung (Prompt 41, 03.12.2026, Lioba):** Startbild als Comic-Seite und Comic-Film „So geht’s“ vor Schritt 1
  (`js/start/`, `css/startbild.css`). Der Film ist gezeichnetes SVG mit eigener Uhr, keine Videodatei. **Ändert sich die
  Bedienung der App, müssen Texte und Szenen in `js/start/film.js` mitgeändert werden.**
- **Ergänzung (Prompt 42, 03.12.2026, Lioba):** Jedes Bild des Startbilds hat einen eigenen Film (`js/start/filme.js`: Boxen, Halter, Adapter, STL ändern; je 5 bis 7 Szenen). Unter jedem Film steht derselbe Knopf „Los geht’s“; er führt nur in die App und beginnt kein Teil (Prompt 46). Auch hier gilt: Ändern sich Beschriftungen in der App, die Filmtexte mitziehen.
- **Ergänzung (Prompt 43, 03.12.2026, Lioba):** In Startbild und Filmen gibt es keine Figur mehr, sondern nur zwei große Hände mit geringeltem Ärmel (`cHand` in `js/start/zeichnen.js`: offen, halten, zeigen, daumen, griff). Sie ersetzen auch den Mauszeiger. Gedanken stehen in einem eckigen Kasten (`cNotiz`), Antworten der App in einer Sprechblase.
- **Ergänzung (Prompt 44, 03.12.2026, Lioba):** In jedem Film kommt dieselbe Druck-Szene: STL speichern, der Drucker druckt das Teil des Films. Sie ist der Schluss, außer das Teil wird danach noch benutzt (Halter aufhängen, Adapter zusammenstecken, STL „Passt“; Prompt 45) (`cfDruckSzene` in `js/start/film.js`). Boxen- und Halter-Film zeigen den Umschalter „Einzelteil | Im Kasten / An der Wand“ und „Teil hinzufügen“; der Film „So geht’s“ zeigt beide in einer Szene.
- **Ergänzung (Prompt 47, 03.12.2026, Lioba):** Das Startbild hat denselben Kopf wie die App (`header`/`h1` aus `style.css`), die Filmansicht nicht. Das Op-Art-Symbol geht von Kreisen außen (Fill the Space) in ein Quadrat in der Mitte über (Shape the Scan); es steht als Maske in `header::after` und in gleicher Form in `icons/`.
- **Ergänzung (Prompt 48, 03.12.2026, Lioba):** Das Symbol aus Prompt 47 ist ersetzt durch einen Aufkleber: abgerundetes Viereck (Shape the Scan), gefüllt mit den Kreisen von Fill the Space, mit Rand, Schatten und leichter Drehung wie der Titel (`header::after`, gleiche Form in `icons/`).
- **Ergänzung (Prompt 52, 04.12.2026, Lioba):** Der Aufkleber aus Prompt 48 ist ersetzt. Im Kopf stehen wieder die Kreise von Fill the Space, nach rechts ausgeblendet und von der Linie abgeschnitten (`header::after`). Die App-Symbole in `icons/` zeigen dieselben Kreise auf hellem Grund (#efefea) ohne Grün, Rand und Schatten: vier Ringe, im Browser-Tab zwei. Das Symbol soll nicht dominant sein.
- **Ergänzung (Prompt 53, 04.12.2026, Lioba):** Untere Leiste: links „Neu beginnen“ und „▶ So geht’s“ (nicht mehr im Kopf), rechts ↶ ↷ ohne Text, „Zurück“ und „Weiter“ (ohne Namen des nächsten Schritts). Nur „Weiter“ ist farbig. Kein Rot/Orange mehr: Die Warnfarbe `--alert-bg` ist Gelb (#ffcf33, dunkel #ffd54a), für dünne Linien gibt es `--alert-line` (#b98500, dunkel #ffd54a). Das gilt auch für Startbild und Filme (`CF.gelb`) und ersetzt ältere Angaben zu #ff7a59 und #ff8a6b in diesem Dokument.
- **Ergänzung (Prompt 253, 31.12.2026, Lioba):** „Zurück“ und „Weiter“ sind aus der unteren Leiste weg, neben ↶ ↷ wirkten sie doppelt. Stattdessen ein grüner Knopf mit dem Ziel „Zum Export“, nur im Schritt Anpassen (Prompt 254). Zurück geht es oben über die Schritte.
- **Ergänzung (Prompt 255, 31.12.2026, Lioba):** Unter „Boxen“ stehen drei Knöpfe: „Box“ (leer), „Box mit Fächern“ (bis dahin „Schale“, im Code weiter `schale`) und „Box für Gegenstände“ (gleich mit Gegenstand-Karte, Mulde oder Fach). „Gegenstand hineinlegen“ in der Box mit Fächern führt ebenfalls dorthin, mit „Lose im Fach“.
- **Ergänzung (Prompt 258, 31.12.2026, Lioba):** Die Seite lässt sich am Handy nicht mehr zoomen (`touch-action` am `html`, dazu `gesturestart` für ältere iPhones), Eingabefelder haben dort mindestens 16 px, sonst zoomt das iPhone beim Antippen heran. Zwei Finger in der Vorschau vergrößern oder verkleinern das Teil. Bewusst in Kauf genommen: Wer die Seite größer braucht, nutzt die Zoom-Funktion in den Bedienungshilfen des Handys. Die Datenschutzseite bleibt zoombar.
- **Ergänzung (Prompt 262, 31.12.2026, Lioba):** „Box für Gegenstände“ hat den Schalter „Eine Box / Mehrere Boxen“ (`js/operationen/boxen.js`). Mehrere Boxen sind ein einziges Glied `boxen` mit `nx`, `ny`, `fuge`, der Art je Box (`art`) und den Werten von `einlegen` und `fach` für alle Boxen; der Gegenstand merkt sich seine Box (`e.box`, ab 0, hinten links beginnend). „Unterteilen“ mit einem Gegenstand wird in `boxenAbgleichen` umgewandelt. Das Sprachmodell kennt `boxen` nicht (`stufe: nurApp`), in den Eckdaten steht dafür `unterteilen`.
- **Ergänzung (Prompt 54, 04.12.2026, Lioba):** Regel: Die Leiste ganz oben und die Leiste ganz unten enthalten nur Knöpfe, keine Beschreibungstexte. Die Zeile `.schritt-hint` ist entfallen; die Erklärung zu „Anpassen“ steht hinter dem „i“ neben „Kette“, die zum Export hinter dem „i“ neben „Dein Bauteil“.
- **Ergänzung (Prompt 55, 04.12.2026, Lioba):** Logo: Ein Dreiecksnetz (Shape the Scan, `#kopfNetz` in index.html, `.kopf-netz`) geht in die Kreise von Fill the Space (`header::after`) über; kräftige Linien in `--ink`, genau ein grünes Dreieck. Dieselbe Form mit drei Dreiecken steht in `icons/`. Das grüne Dreieck nie allein zeigen, es wirkt sonst wie ein Play-Knopf.
- **Ergänzung (Prompt 56, 04.12.2026, Lioba):** Jede Warnung nur einmal, und zwar dort, wo man sie beheben kann. Zu großes Maß: Feld gelb (`.ueber-bauraum`), direkt darunter ein gelber Balken mit der Erklärung zum Aufklappen (`massWarnung()` in js/ui/formular.js). Die Zeile `li.bett` der Laufenden Prüfung erscheint nur, wenn kein betroffenes Maß sichtbar ist.
- **Ergänzung (Prompt 57, 04.12.2026, Lioba):** Ersetzt das Dreiecksnetz aus Prompt 55. Im Kopf laufen zwei dünne Linien (1,5 px, `#kopfLinien`, `.kopf-linien`) hinter Titel und Kreisen durch; nur die Ecke, die sie am oberen Rand bilden, ist grün. Linien nie vor Titel oder Kreise legen, nie durch Text führen, keine weiteren Farbflächen. `icons/` zeigt die Kreise mit dünner Linie und grüner Ecke oben links.
- **Ergänzung (Prompt 58, 04.12.2026, Lioba):** Ersetzt Kreise und Linien aus Prompt 52, 55 und 57. Das Zeichen folgt der Folie von Aufgabe 5: feines graues Dreiecksnetz im Hintergrund (`#kopfNetz`, `.kopf-netz`), rechts daneben Platte mit Loch und vier Kreise als grüne Linien (`#kopfFormen`, `.kopf-formen`). Keine gefüllten Farbflächen, das Netz nie durch Text führen. `icons/` zeigt Netz und Kreise auf dem dunklen Grund der Folie (#333530).
- **Ergänzung (Prompt 59, 04.12.2026, Lioba):** Ersetzt die Formen aus Prompt 58. Die schwarzen, ausblendenden Kreise von Fill the Space (`header::after`) sind das Hauptzeichen und bleiben. Dahinter läuft das Dreiecksnetz der Folie in dünnen Linien durch (`#kopfNetz`, `.kopf-netz`), genau ein Dreieck am Übergang ist grün (`.netz-gruen`, auf dem Handy ungefüllt). Das Netz nie vor die Kreise legen und nie durch Text führen. `icons/` zeigt dasselbe auf hellem Grund.
- **Ergänzung (Prompt 60, 04.12.2026, Lioba):** Die Auswahl „Neu bauen“ steht in Zeilen nach Zweck (`START_ZEILEN` in `schritte.js`): Boxen, Wandhalter, Verbinden, Hinstellen. Teile, die erst mit einer STL Sinn ergeben, zeigen vorher ein graues Beispiel (Formhalter: Tasse, `model.beispiel`; Fuß: Figur) mit „Beispiel“ in der Legende (`model.ghostName`). Ein Formhalter-Beispiel ist nie speicherbar und zeigt keine Werte. Wandhalter erscheinen von vorne, mit Schrauben auch mit einem Stück Wand (`model.wand`). Wandplatte mit Gegenstand wird zum Formhalter.
- **Ergänzung (Prompt 61, 04.12.2026, Lioba):** Ersetzt Netz und grünes Dreieck aus Prompt 59. Das Zeichen im Kopf ist ein einziges Bild (`#kopfNetz`, `.kopf-netz`): kleines Dreiecksnetz, daraus weiche, dicker werdende Linien, die tangential und alle in derselben Drehrichtung in den äußeren schwarzen Kreis laufen. Kein Grün im Zeichen. Die Kreise sind ganz zu sehen und blenden nach rechts aus; `header::after` gibt es nicht mehr. `icons/` zeigt dasselbe.
- **Ergänzung (Prompt 62, 04.12.2026, Lioba):** Ersetzt das Zeichen aus Prompt 61. Im Kopf steht wieder der ursprüngliche Kreis aus Fill the Space (260 px, Ringe 9 px); seine Ringe laufen links von Schwarz in Grün (`--accent`) aus und verschwinden im letzten Dreieck. Davor das Dreiecksnetz aus der Präsentation, groß, dezent, links im Nichts beginnend. Grün ist im Zeichen damit wieder erlaubt, aber nur in diesem Verlauf. Position, Größe und Ringe nicht verändern. Alles ist ein Bild (`#kopfNetz`, 600 × 190); unter 1100 px wird es kleiner und der Satz auf dem Startbild liegt frei davor. `icons/` zeigt dasselbe.
- **Ergänzung (Prompt 63, 04.12.2026, Lioba):** Ersetzt das Zeichen aus Prompt 62. Unveränderter Originalkreis aus Fill the Space, dahinter eine grüne Platte mit Loch und eine gelbe mit Punkten, schwarzer Rand und Schatten wie beim Titelschild; keine Dreiecke mehr. Ein Bild (`#kopfNetz`, 600 × 190). Es läuft nie durch Text oder unter Knöpfe: in der App bis 386 px nur der Kreis, unter 350 px kein Zeichen. `icons/` zeigt dasselbe.
- **Ergänzung (Prompt 65 und 67, 04.12.2026, Lioba):** Die Wandplatte heißt „Schild“ (ID bleibt `wandplatte`) und steht in der eigenen Zeile „Beschriften“. Von Hand gewählt trägt sie den Platzhalter `SCHILD_TEXT`, das Textfeld steht in der Maße-Karte. Kein Gegenstand daran (ersetzt die Regel aus Prompt 60). Schraublöcher 8 mm vom Rand (`SCHILD_RAND`, Halter weiter 20 mm), mit Schrift nur an den Seiten oder in den Ecken, ohne angedeutete Schraubenköpfe.
- **Ergänzung (Prompt 49, 03.12.2026, Lioba):** Bestandene Prüfungen stehen in einer kleinen Zeile zum Aufklappen, „Nicht geprüft“ steht darin und ist nicht mehr immer sichtbar (ersetzt die Vorgabe in `nicht-geprueft`). Warnungen und laufende Berechnungen bleiben offen. Beschreibungen zu Feldern gehören hinter den Info-Knopf (`mitInfo`/`infoKnopf` in `js/ui/info.js`), nicht als Text unter das Feld.
- **Ergänzung (Prompt 50, 03.12.2026, Lioba):** Der Schritt Export zeigt nur noch die Teileliste (`js/ui/export.js`), nicht mehr Kasten oder Wand; die Anordnung bleibt in Anpassen (`planAn` in `js/ui/anordnung.js`). Gleiche Teile stehen einmal in der Liste, mit Anzahl. „Einzeln“ speichert eine Datei je Teil, „Auf ein Druckbett“ legt alle Druckstücke in Druckrichtung nebeneinander (`js/export/druckbett.js`, 5 mm Abstand) und verteilt sie bei Bedarf auf mehrere Betten. Box und Deckel sind dabei getrennte Druckstücke. Operationen der Kette (z. B. Mulde, Unterteilen) gelten weiter nur für das Teil, das in der Kette steht; die Anordnung merkt sie sich nicht.
- **Ergänzung (Prompt 51, 03.12.2026, Lioba):** Im Export gibt es keinen Umschalter und keine Häkchen mehr (ersetzt „Einzeln“ und „Auf ein Druckbett“ aus Prompt 50). Die Vorschau zeigt immer das Druckbett. Jede Zeile der Liste ist ein Knopf, der dieses Bauteil in Druckrichtung herunterlädt und sich „Gespeichert“ merkt; Box und Deckel sind eigene Bauteile. Der große Knopf speichert das ganze Druckbett.
- **Ergänzung (Prompt 69, 05.12.2026, Lioba):** Ändert Entscheidung 2 („nur Suchbegriff, keine Links“). In der Netz-Karte gibt es unter dem Ablagefeld die Suche „Oder ein Modell online suchen“ (`js/netz/suche.js`). Datenbank ist **Wikimedia Commons** (rund 12.000 STL, nur freie Lizenzen): ohne Anmeldung und ohne Schlüssel, die Anfrage geht direkt aus dem Browser, der Vermittler ist nicht beteiligt, gesendet wird nur der Suchbegriff. Ein Klick auf einen Treffer lädt die STL wie eine eigene Datei und übernimmt Lizenz (CC0/gemeinfrei, CC BY, CC BY-SA; andere werden nicht angezeigt), Urheber und Seite des Modells (`e.quelle`); sie stehen sichtbar in der Netz-Karte und kommen beim Export in die Datei. Nach jeder Suche öffnen Knöpfe die Suche bei MyMiniFactory, Printables und Thingiverse in einem neuen Tab (dort Anmeldung nötig bzw. keine offene Schnittstelle; herunterladen und hineinziehen). Nennt der Chat einen Suchbegriff, startet „Modell online suchen“ in der Blase diese Suche im Schritt Anpassen. Die Links in der App sind von der App gebaut; Antworten des Sprachmodells enthalten weiterhin keine Links. Seit Prompt 70 nennt der Chat den Suchbegriff auf Englisch (ein bis drei Wörter, ohne Maße und Marken), die Antwort bleibt Deutsch. Seit Prompt 71: Ein reiner Suchwunsch („such mir eine Vase“) kommt als „Modell ändern“ mit leerem Netz, ohne Glieder, mit Suchbegriff; die App wechselt zu Anpassen und sucht sofort. Die Startkarte „Modell ändern“ nennt die Suche („Eigene STL oder online suchen – dann strecken, Stapelrand …“).
- **Ergänzung (Prompt 72, 06.12.2026, Lioba):** Jede geladene Netz-Karte hat das Feld „Größe · längste Seite (mm)“ und die Knöpfe „war in cm · × 10“, „war in Zoll · × 25,4“, „war in m · × 1000“ (nach einer Änderung auch „Originalgröße“). STL hat keine Einheit, die App liest mm. Gleichmäßig skaliert wird beim Laden (`netzLaden(e, datei, melde, faktor)`, `netzGroesse` in `js/netz/netze.js`), vor Ausdünnen und Löcherschließen; die Datei bleibt dafür im Speicher (`d.datei`, `d.faktor`). Unter 5 mm (`NETZ_KLEIN`) oder größer als der Bauraum steht ein Hinweis. Rückgängig setzt die Größe nicht zurück.
- **Ergänzung (Prompt 73, 06.12.2026, Lioba):** Zweite Datenbank **MyMiniFactory**, über den Vermittler (`/suche` in `vermittler/kern.js`, Schlüssel als Secret `MMF_API_KEY`, eigene Limits `SUCHE_*`). Neben Entscheidung „einziger Server ist der Vermittler“ bleibt alles gleich: gesendet wird nur der Suchbegriff, Netze gehen nie hinaus. Nur kostenlose, veränderbare Modelle (`remix=1`, `store=0`, Lizenz „remix“); die Kachel öffnet die Modellseite in einem neuen Tab, ein Link führt zum Profil des Urhebers. Herunterladen geht nur mit Konto bei MyMiniFactory (Download-Adresse nur mit OAuth), also „herunterladen und hineinziehen“. Ohne oder mit abgelehntem Schlüssel blendet die App den Bereich aus. Thingiverse nicht eingebunden (Anmeldung für jede Anfrage nötig, Weitergabe der Inhalte verboten).
- **Ergänzung (Prompt 80, 06.12.2026, Lioba):** **Websuche über Tavily** (`/websuche` in `vermittler/kern.js`, Secret `TAVILY_API_KEY`, eigene Limits `WEBSUCHE_*`, Standard 5 / 15 / 30). Anlass: MakerWorld (Bambu Lab) hat keine offene Schnittstelle und Downloads nur mit Konto. Preise verglichen (Brave 5 $ je 1000 Suchen mit Karte, Tavily 1000 im Monat kostenlos ohne Karte), Entscheidung Lioba: Tavily. Gesucht wird nur auf MakerWorld, Printables, Thingiverse, Cults und Thangs; der Vermittler gibt nur Modellseiten weiter (Plattform, Name, Urheber aus dem Titel, kurzer Text, Bild). Die App fragt nur auf Knopfdruck (Knopf „Auch im Web suchen“), damit das Kontingent reicht. Die Kacheln öffnen die Modellseite; die Lizenz kennt die Suchmaschine nicht, daher „Lizenz dort prüfen“ – das ist eine bewusste Abweichung von „nur veränderbare Modelle“, die nur für diesen Bereich gilt. Keine Dateien über den Vermittler (Netze laufen nie über einen Server). Ohne oder mit abgelehntem Schlüssel fehlt der Knopf; ist das Monatskontingent aufgebraucht, steht ein Hinweis da. **Prompt 82:** Weniger Text im Suchbereich – Überschriften nur noch „Wikimedia Commons“, „MyMiniFactory“, „Im Web · Lizenz dort prüfen“; MyMiniFactory-Kacheln zeigen nur Name und Maße (Lizenz im Tooltip und für Screenreader); Namen höchstens drei Zeilen; „Selbst suchen auf:“ vor den Knöpfen; Erklärungen stehen im Info-Knopf. Kacheln ohne Bild bekommen eine Fläche mit dem Namen der Plattform. **Prompt 83/84 (Entscheidung Lioba: „Gründlich suchen“):** Tavily sucht mit `search_depth: advanced` (2 Credits). Im Vergleich hatten 70 % statt 31 % der Treffer ein Bild, bei etwas weniger Treffern. Limits deshalb 5 / 10 / 15 (15 × 2 × 31 = 930 Credits im Monat). **Prompt 85 (Lioba: Tageslimit unnötig):** kein Tageslimit mehr, nur 5 pro Minute je Adresse; ist das Monatskontingent leer, zeigt die App den Hinweis (keine Kosten, keine Karte hinterlegt).
- **Ergänzung (Prompt 75, 06.12.2026, Lioba):** Ein Netz „Wird verändert“ und ein Grundkörper schließen sich aus, bis es „Vereinigen“ gibt. Das gilt jetzt auf allen Wegen. Schlägt der Chat „Modell ändern“ zusammen mit einem Grundkörper vor, fällt der Grundkörper weg und die Blase nennt ihn unter „Weggelassen“. In anderen Lagen wird das Netz zum Gegenstand (`ketteAufbauen` in `js/chat/chat.js`). Der Widerspruch gilt nicht mehr als „nur Netz fehlt“ (`nurNetzFehlt`). Wird eine STL in ein Netz „Wird verändert“ geladen, während noch ein Grundkörper in der Kette steht, ist die Datei das Bauteil: Der Grundkörper geht mit Meldung aus der Kette, „Rückgängig“ holt ihn zurück (`netzVorGrund` in `js/netz/netze.js`).
- **Ergänzung (Prompt 76, 06.12.2026, Lioba):** „Rückgängig“ und „Wiederholen“ im Export führen zurück nach Anpassen (oder nach Wunsch, wenn Anpassen nicht mehr erreichbar ist), weil die Kette nur in Wunsch und Anpassen geändert wird (`verlaufLaden` in `js/kette/verlauf.js`). Der Verlauf selbst speichert weiter keinen Schritt.
- **Ergänzung (Prompt 77, 06.12.2026, Lioba):** In der Oberfläche heißt die Kette **„Arbeitsschritte“**, ein Glied **„Arbeitsschritt“**. Das gilt für Titel, Hinweise, Grenzen, Chat-Blase, Bestätigungsfrage und Seitenbeschreibung. Das Sprachmodell soll in seiner Antwort ebenfalls nie „Kette“ oder „Glied“ schreiben (Regel in `vermittler/kern.js`). Im Code, in dieser Spezifikation und im Protokoll bleiben „Kette“ und „Glied“ die Fachbegriffe. Weil der Titel länger ist, rutscht „+ Ergänzen“ bei wenig Platz in eine eigene Zeile (`.kette-kopf`).
- **Ergänzung (Prompt 78, 06.12.2026, Lioba):** „Fase unter Überhängen“ nur dort, wo sie sinnvoll ist (`faseAnwenden` in `js/operationen/sdfops.js`). Keine Fase unter einer Stelle, wenn im Keil darunter schon Material liegt, z. B. der Boden einer offenen Box (Stichproben im Keil, mehr als 15 % Treffer). Ebenso keine Fase, wenn die Schräge höher als 40 mm wäre, also bei mehr als etwa 30 mm freiem Überhang. Solche Stellen bleiben, wie sie sind. Die Prüfung meldet „Fase an … nicht möglich – Stützstruktur nötig“ und rät zur Stützstruktur im Slicer oder zu einer anderen Lage (`faseInfo`, für Box und Netz gleich).
- **Ergänzung (Prompt 79, 06.12.2026, Lioba):** „Fuß“ heißt jetzt: Die STL steht auf einer Standplatte und wird mit ihr ein Teil (Arbeitsschritt „Fuß oder Wandplatte“ mit „Fuß darunter“, Lage „Modell ändern“). Die Halte-Art „Auf einem Fuß stehen“ (Fuß mit Mulde) entfällt. Wege dorthin: „Neu bauen → Hinstellen → Fuß“ (`fussUnterModell` in `js/ui/schritte.js`), der Knopf „Fuß darunter“ in der Netz-Karte, „+ STL daraufstellen“ beim Grundkörper Fuß und der Chat (Regel 15 und Beispiel in `vermittler/kern.js`; alte Vorschläge „fuss + gegenstueck“ deutet `ketteAufbauen` um). Eine STL mit Fuß wird nicht gekippt, oben bleibt oben wie in der Datei (`ausrichten(m, aufrecht)`, `e.aufrecht`). Die Prüfung rechnet die Standfestigkeit aus Schwerpunkt und Plattenkante (`fussKippen` in `js/operationen/operationen.js`). Unter 15° Kippwinkel gibt es eine Warnung mit dem nötigen Überstand und einem Knopf, der ihn einstellt. Der Überstand reicht jetzt bis 60 mm.
- **Ergänzung (Prompt 86, 06.12.2026, Lioba):** Unter „Modell ändern“ hat das Netz mit der Rolle „Wird verändert“ keinen Umschalter „Rolle“ mehr (`js/ui/eingaben.js`). Ist die Lage noch offen, bleibt er.
- **Ergänzung (Prompt 87, 06.12.2026, Lioba):** Lässt sich eine Warnung der laufenden Prüfung mit einem vorhandenen Werkzeug beheben, steht direkt unter ihr ein Knopf. Er ist immer sichtbar, nicht erst unter „Details“ (`zeile` und `knopf…` in `js/ui/pruefung.js`). Die Knöpfe hängen vom Fehler ab:
  - Dünne Wand am Netz → „Wände verdicken (+x mm)“ (fügt „Versetzen“ ein oder erhöht den Betrag bis zu 1,2 mm Wand).
  - Dünne Wand am Grundkörper → „Wandstärke auf 1,2 mm“ (berücksichtigt Versetzen).
  - Box oder Schale größer als das Druckbett → „In Teile unterteilen“.
  - Überhang → „Fase einfügen“ (wie bisher).
  - Fehler der Kette → „Arbeitsschritt entfernen“, „<Grundkörper> entfernen“ oder „<Baustein> ergänzen“. Dafür tragen die Fehler aus `pruefeKette` die Felder `entfernen` (Glied-ID) bzw. `zusatz` (Baustein).

  Ohne passendes Werkzeug gibt es keinen Knopf. Jeder Knopf ist ein Schritt im Verlauf, „Rückgängig“ nimmt ihn zurück. Auf dem Handy sind die Knöpfe mindestens 44 px hoch.
- **Ergänzung (Prompt 88, 06.12.2026, Lioba):** Wer von „Modell ändern“ im Schritt Wunsch zu „Neu bauen“ wechselt, beginnt ein neues Bauteil. Die Arbeitsschritte der STL (Fuß darunter, Strecken, Versetzen …) werden geleert, „Rückgängig“ holt sie zurück (`lageWaehlen` in `js/ui/schritte.js`). Außerdem nimmt `ohneGegenstand` jetzt alle Operationen heraus, die ein Netz brauchen (`braucht` mit „netz…“ im Katalog), und `halteartWaehlen` die, die ein Netz „Wird verändert“ brauchen. Die Frage nach einer Liste mehrerer verschiedener Bauteile ist mit Prompt 89 beantwortet.
- **Ergänzung (Prompt 89, 06.12.2026, Lioba: „Ja, so bauen“):** **Gemerkte Bauteile.** Im Export steht der Knopf „Merken und weiteres Bauteil bauen“ (`bauteilMerken` in `js/ui/export.js`).
  - **Merken:** Er hält das Bauteil aus den Arbeitsschritten mit seinem fertigen Modell fest, jedes Stück einzeln (`GEMERKT` in `js/ui/schritte.js`). Danach beginnen die Arbeitsschritte neu im Schritt Wunsch; Drucker, Anordnung und Format bleiben.
  - **Im Schritt Wunsch** steht „✓ „…“ gemerkt · n Bauteile in der Liste“ mit dem Knopf „Zur Liste“.
  - **Im Export** stehen gemerkte Bauteile oben in der Teileliste mit dem Zusatz „gemerkt“. Sie lassen sich einzeln herunterladen, kommen mit aufs Druckbett und gehen mit „×“ wieder heraus. Ist ein gleiches Bauteil schon gemerkt, zählt die Anzahl hoch, und „×“ nimmt eins weg.
  - **Erreichbarkeit:** Der Export ist mit gemerkten Bauteilen auch ohne Arbeitsschritte erreichbar.
  - **Speicher:** ~~Die Liste liegt nur im Speicher wie die Netze und ist nach dem Neuladen leer.~~ Seit Prompt 181 übersteht sie das Neuladen: Gespeichert wird je Merken das Rezept (Kette, Bauteilart, Werte, Anordnung) im localStorage „fit-the-space-gemerkt“, die STL dazu in IndexedDB „fit-the-space-dateien“ (nur auf dem Gerät); beim Start rechnet die App die Teile nach (`js/netz/sicherung.js`). „Neu beginnen“ leert sie nach Rückfrage.
  - **Unterschied zur Anordnung:** Sie sammelt weiter nur Boxen und Halter als Einstellungen.
- **Ergänzung (Prompt 90, 06.12.2026, Lioba):** „Merken und weiteres Bauteil bauen“ steht immer da, sobald etwas in der Teileliste noch nicht gemerkt ist. Das gilt auch, wenn die Teile in der Anordnung im Kasten oder an der Wand stehen. Der Knopf merkt alle diese Teile mit ihrer Anzahl. In der Liste stehen sie dann z. B. als „3 × Box … gemerkt, im Kasten“. Danach ist die Anordnung leer, damit nichts doppelt in der Liste steht. Im Schritt Wunsch steht dann „✓ 3 Bauteile gemerkt“.
- **Ergänzung (Prompt 91, 06.12.2026, Lioba):** Das automatische Ausrichten einer STL (`ausrichten` in `js/netz/ausrichten.js`) bewertet jede mögliche Lage mit **Auflage minus Überhang**. Bisher zählte nur die Auflage, deshalb legten sich Vasen mit kleinem Fuß auf den Bauch: Ein Streifen der Rundung innerhalb der Toleranz war größer als der Fuß. Überhang heißt hier Fläche, die steiler als 45° nach unten zeigt und nicht aufliegt. Eine andere Lage gewinnt nur, wenn sie um mehr als 1 % der Oberfläche besser ist. Die Testdateien in `testdaten/` liegen unverändert. „Fuß darunter“ dreht weiterhin nicht (oben bleibt oben wie in der Datei).
- **Ergänzung (Prompt 92, 06.12.2026, Lioba):** Ändert Prompt 72. In der Netz-Karte gibt es keine Knöpfe „war in cm / Zoll / m“ mehr (verwirrend). Es bleibt das Feld „Größe · längste Seite (mm)“ und nach einer Änderung „Originalgröße“. Alles bleibt metrisch. Neu: Die Vorschau zeigt am Bauteil die Grundmaße als Linien mit Schild, „B … mm“ (Breite, x), „T … mm“ (Tiefe, y) und „H … mm“ (Höhe, z) (`masseSetzen`/`masseZeichnen` in `js/ui/vorschau3d.js`). Beim Grundkörper kommen sie aus dem Modell (`model.bb`, genau wie eingegeben), beim Netz aus dem geladenen Netz. Keine Maße in der Anordnung und im Export. Für Screenreader steht derselbe Text unsichtbar in der Legende (`#masseText`).
- **Ergänzung (Prompt 93, 06.12.2026, Lioba):** Ändert Prompt 34. Im Schritt Wunsch gibt es keine Beispiel-Knöpfe unter dem Chat mehr; das Beispiel steht nur noch im Eingabefeld („z. B. stapelbare Kiste 20 × 15 cm“). Der Chat ist ein **Fenster wie ein Messenger** (`.chat-fenster` in `index.html`):
  - **Aufbau:** Nachrichten oben, die neueste unten; Eingabe ganz unten. Ältere Nachrichten scrollen nach oben weg, `renderChat` scrollt ans Ende.
  - **Computer:** Das Fenster ist so hoch wie die Spalte „Oder wähle selbst“, mindestens 360 px. Klappt rechts „Neu bauen“ auf, wächst es mit. Der Verlauf liegt absolut im Rahmen, damit er die Höhe nicht mitbestimmt.
  - **Handy:** 60 % der Bildschirmhöhe (höchstens 520 px). Solange nichts geschrieben ist, steht nur das Eingabefeld da (Klasse `leer`).
- **Ergänzung (Prompt 94, 06.12.2026, Lioba):** Wünscht man sich einen ganzen Gegenstand, den die App nicht aus Grundkörpern bauen kann, den es aber als fertiges Modell gibt (Auto, Figur, Tier, Deko …), **sucht der Chat danach statt abzulehnen**. Das regelt Regel 21 im Systemtext (`vermittler/kern.js`), mit Beispiel „Auto bauen“ → suchbegriff „toy car“. Regel 13 („keine Bauteil-Frage“) gilt nur noch für Fragen ohne Bezug zu druckbaren Teilen. Will jemand ausdrücklich Mechanik (Räder drehen), sucht die App trotzdem und meldet die Grenze „beweglich“ dazu (`antwortPruefen` und `suchwunsch` in `js/chat/chat.js` behalten die Grenze).
- **Ergänzung (Prompt 95, 06.12.2026, Lioba):** Ein Klick auf einen Commons-Treffer zeigt **sofort in der Kachel**, dass geladen wird: grüner Rand, die anderen Kacheln grau, Text mit Prozent und Balken beim Herunterladen (stückweise gelesen), danach der jeweilige Aufbereitungsschritt mit laufendem Balken (`ladenZeigen` in `js/netz/suche.js`). Kacheln über 40 MB zeigen vorab „groß, lädt länger“.
- **Ergänzung (Prompt 96, 06.12.2026, Lioba):** **Standfläche selbst wählen.**
  - **Block „Standfläche“ in der Netz-Karte** (`standBlock` in `js/ui/eingaben.js`): Fläche in der Vorschau anklicken (nur wenn das Netz allein zu sehen ist), kippen (Vorderseite/Rückseite/links/rechts nach unten, auf den Kopf) oder zurück zu „Automatisch“.
  - **Speicherung:** Die Wahl steht als Richtung in Datei-Koordinaten in der Eingabe (`e.stand`) und läuft über Rückgängig und Speichern.
  - **Vorrang:** Sie geht vor dem automatischen Ausrichten und vor „aufrecht“ (Fuß).
  - **Neu hinstellen ohne Neuladen:** `ausrichten` liefert die gesamte Drehung `R`, damit Richtungen aus der Vorschau zurückgerechnet werden können. Das Netz vor dem Ausrichten bleibt als `basis` erhalten; `standAbgleichen` (aus `renderAll`) stellt neu hin, sobald Eingabe und Lage nicht mehr zusammenpassen.
  - **Unsicher:** wenn die ebene Auflage unter 10 % der Grundfläche liegt (Kart auf der Seite: 5 %; alle Testteile: 16 % und mehr). Dann ist der Block gelb und aufgeklappt.
  - **Fuß abwählbar:** „✓ Fuß darunter“ nimmt den Fuß beim Klick wieder weg (`fussEntfernen`).
- **Ergänzung (Prompt 114 und 115, 16.12.2026, Lioba):** Der lange Hauptfilm mit allen Themen (Prompt 41) entfällt.
  - **„So geht’s“ ist der Boxen-Film** (`FILME.box` in `js/start/filme.js`). Er beginnt mit der unordentlichen Schublade aus dem alten Hauptfilm. Das große Bild im Startbild, „Film ansehen“ und „So geht’s“ in der unteren Leiste öffnen ihn.
  - **Neuer Film „Chat“** (`FILM_CHAT` in `js/start/film.js`): ein einziges Beispiel, ein Türschild, von der Nachricht bis zur Tür. Er zeigt, dass der Chat direkt zu Schritt 2 · Anpassen führt. Beide Sätze im Film müssen im echten Chat funktionieren.
  - **„Selbst ausprobieren“** steht unter dem Chat-Film statt „Los geht’s“ (Ausnahme zu Prompt 46) und öffnet den Chat mit dem Beispielsatz. Gesendet wird erst von Hand. Wer schon an einem Teil arbeitet, sieht weiter „Los geht’s“ und bleibt bei seinem Teil.
  - „Gegenstand einlegen“ und „Prüfung“ kommen in keinem Film mehr vor.
- **Ergänzung (Prompt 273, 01.01.2027, Lioba): Drei Videos statt der gezeichneten Filme.** Ersetzt Prompt 41 bis 45, 114 und 115, soweit es um die Filme geht; `js/start/filme.js` und `js/start/zeichnen.js` gibt es nicht mehr.
  - **Filme:** „Wandhalter“ (großes Bild, auch hinter „Film ansehen“ und „So geht’s“), „Ordnung nach Maß“ und „Adapter für Rohre“. Die Videos und Bilder liegen in `filme/`, Szenen mit Beginn, Name und Text in `FILME` in `js/start/film.js`.
  - **Entfallen:** „Mit dem Chat“, „Modell ändern“, „Foto und Kamera“. Chat, Foto und Kamera kommen in den neuen Filmen vor. „Modell ändern“ kam mit Prompt 274 als Video zurück.
  - **„Selbst ausprobieren“** steht jetzt unter „Ordnung nach Maß“, mit dem Satz „Box mit 12 Fächern für mein Brettspiel“. Er muss im echten Chat funktionieren.
  - **Ändert sich die Oberfläche der App, müssen die Videos neu aufgenommen werden.** Ein geänderter Text in `film.js` reicht nicht, er steht auch im Video.
  - Videos laden erst beim Ansehen und kommen nicht in den Offline-Speicher (`sw.js`); ohne Internet steht im Filmfenster ein Hinweis. Bei „weniger Bewegung“ starten sie nicht von selbst.
  - `server.py` liefert Teilstücke (Range), sonst springt ein Video beim Testen immer an den Anfang.
- **Ergänzung (Prompt 274, 02.01.2027, Lioba): Viertes Video „Modell ändern“.** Es sind jetzt vier Videos. Die neue Kachel liegt am Computer breit unter den beiden kleinen, am Handy unter allen anderen; in der Filmauswahl stehen vier Bilder in einer Reihe. Der Film zeigt Laden aus der Datenbank, Strecken, ein neues Loch und „Aussparung ändern“.
- **Ergänzung (Prompt 275, 02.01.2027, Lioba): Löcher mit Senkung richtig erkennen.** `bohrungFinden` in `js/operationen/sdfops.js` misst mit Schnitten quer zur Achse (`lochMessen`) statt aus den Flächen um den Klick zu schätzen.
 - **Ergänzung (Prompt 276, 02.01.2027, Lioba): Gewählte Bohrungen wandern mit.** Jede Bohrung merkt sich in `weg`, wie das Modell beim Antippen gestreckt, gespiegelt oder angehoben war; `bohrungJetzt` in `js/operationen/operationen.js` rechnet sie auf den jetzigen Stand um.
 - **Ergänzung (Prompt 277, 02.01.2027, Lioba): Kürzen und Strecken lassen die Löcher heil.** Beim Kürzen liegt der zusammengeschobene Streifen mittig um die Schnittebene und ganz im gleichbleibenden Bereich (`schnittAb`). `netzStrecken` teilt das Netz an den Rändern des Streifens, bevor es verschiebt.
 - **Ergänzung (Prompt 278, 02.01.2027, Lioba): Schutz beim Laden.** Fehlt beim Start eine Skriptdatei, hält `index.html` sofort an und lädt sich bis zu zweimal neu. Danach steht „Nicht alles geladen“ mit dem Knopf „Neu laden“ da.
 - **Ergänzung (Prompt 279, 02.01.2027, Lioba): Datenschutzseite ohne Platzhalter.** Die Registrierung ist aus, es gibt nur das Admin-Konto. Bevor sie eingeschaltet wird, müssen Name, ladungsfähige Anschrift, Vertragspartner und Mail-Dienst in `datenschutz.html` stehen (Liste in `datenbank/README.md`, Schritt 6).
  - Klick auf die Senkung → das gerade Loch darunter; gespeichert werden Radius und `senk` (Radius der Senkung). Schräge Löcher über den ganzen Ring (`ringAchse`). Die alte Schätzung (`bohrungSchaetzen`) bleibt Ersatzweg für zur Seite offene Bohrungen.
  - Vergrößert wird nur, was enger ist als das gewünschte Maß; die Senkung bleibt. Gemessen wird am Netz vor dem Vergrößern.
  - `hatInnenraum` in `js/netz/netze.js` schaut enger nach, damit Löcher in dünnen Platten die Bauschritte „Bohrung vergrößern“ und „Aussparung ändern“ freischalten.
- **Ergänzung (Prompt 116, 17.12.2026, Lioba): Datenbank mit Anmeldung.**
  - **Dienst:** Supabase, kostenlose Stufe, Standort Frankfurt. Die App bleibt ohne Konto vollständig nutzbar.
  - **Rollen:** Neue Konten sind immer einfache Nutzer. Lioba ist Administratorin; die Rolle lässt sich nur im SQL Editor von Supabase ändern.
  - **Teile:** acht saubere, erzeugte Teile. Keine verrauschten Netze, keine eigenen Scans. Nicht aufgenommen: die Quader (reine Testkörper), die Schraube (Gewinde zu grob) und `winkel_rippe_rund` (unsaubere Kanten, dem Winkel mit Rippe sehr ähnlich).
  - **Eigene Projekte:** Arbeitsschritte, Werte, Anordnung und aufbereitete STL; nur das eigene Konto sieht sie. Ohne Chat-Verlauf. Grenzen je Konto: 20 Projekte, 30 STL-Dateien.
  - **DSGVO:** Auskunft als ZIP und Konto löschen direkt in der App. Vor dem Öffnen des Fensters geht nichts an Supabase.
  - **Noch offen:** Supabase-Konto und Mail-Dienst einrichten, Angaben in `datenschutz.html`, Schriften und three.js selbst ausliefern statt von Google und cdnjs. Solange `datenbankUrl` in `js/konfig.js` leer ist, ist in der App nichts davon zu sehen.
  - **Verbunden (Prompt 117, 17.12.2026):** Supabase-Projekt in Frankfurt eingetragen. „Neues Konto anlegen“ erscheint nur, wenn die Registrierung in Supabase offen ist (`/auth/v1/settings`); zurzeit ist sie zu, bis es einen Mail-Dienst gibt.
- **Ergänzung (Prompt 118, 17.12.2026, Lioba): Handy-Kamera als Ausgang.** Knopf „An meiner Wand ansehen“ (`js/ui/wandansicht.js`) für eine einzelne Halterung, nur auf Touch-Geräten. Das Modell entsteht als GLB im Gerät. Erlaubt sind nur `webxr` und `quick-look`, nie `scene-viewer` (bräuchte ein Modell auf einem Server). model-viewer liegt in `js/extern/`.
- **Ergänzung (Prompt 118, Teil 2): Handy-Kamera als Eingang.** Dritte Startkarte „Gegenstand fotografieren“ und derselbe Knopf auf jeder leeren Gegenstand-Karte. Der Gegenstand liegt auf einem Blatt Papier (A4, A5, A3), es liefert Maßstab und Entzerrung. Der Umriss steht als `umriss = {pts, tiefe, lage}` an der Netz-Eingabe und damit in den Arbeitsschritten; der Körper entsteht daraus neu (`umrissAbgleichen`). Er zählt überall wie eine geladene STL. Das Foto wird nie gespeichert oder hochgeladen. `tests/umriss-test.html` prüft die Erkennung mit künstlichen Fotos.
- **Ergänzung (Prompt 118, Teil 3): Operation `aussparung` („Aussparung ändern“)** für Netze mit Rolle „modell“ (`js/operationen/aussparung.js`). Klick in die Vorschau → Innenumriss im Schnitt quer zu x, y oder z → gerade Strecke entlang der Achse → neue Maße über das Abstandsfeld. Einträge stehen in `p.aussparungen` mit einer Marke des Netzes (`netz`): Wird das Modell gedreht, gestreckt oder getauscht, gilt der Eintrag nicht mehr. Nur gerade, ringsum geschlossene Aussparungen. Offen: Vergleich mit dem Umriss vom Foto („wo klemmt es“).
- **Ergänzung (Prompt 119): Kanten statt Schatten.** `umrissWaehlen` in `js/foto/blatt.js` probiert Helligkeit und scharfe Kanten und nimmt den Umriss, der auf scharfen Kanten liegt. Im Fotofenster gibt es dazu die Form „Rechteck, runde Ecken“ mit Länge und Breite von Hand und die Warnung „Unsicher“.

---

## 6. Etappen

1. **Gerüst und Kette ohne Netz und ohne Chat** (Ausgangslage „Neues nach Maß“, zugleich Ausfall-Weg)
2. Netz laden, ausdünnen, ausrichten, Abstandsfeld, Gegenstand in der Vorschau
3. Grundformen, Strecken, Gegenstück (ganz und Rand), Stapelrand, Deckel, Bohrung vergrößern, Unterteilen in Schalen, Fase
4. Chat und Vermittler, Grenzen an allen Stellen
5. Abnahme mit den Szenarien aus Lastenheft Abschnitt 3 auf Laptop und Smartphone – **Prompt 32: Ergebnis in
   `docs/abnahme.md`** (Laptop und Chat erfüllt; Druck, Slicer, Smartphone und Testperson prüft Lioba)

### Umsetzungs-Prompt für Etappe 1

```text
<rolle>Du bist Frontend-Entwickler für 3D-Webanwendungen und baust auf vorhandenem Code auf.</rolle>
<kontext>Fit the Space entsteht aus Fill the Space (../fill-the-space.github.io). Verbindlich ist
docs/design-und-uebernahme.md in diesem Ordner.</kontext>
<aufgabe>Etappe 1: Kopiere Fill the Space in diesen Ordner nach der Tabelle in Abschnitt 4 (nur Zeilen mit Herkunft FtS;
„nicht übernommen“ weglassen). Baue dann Kopf mit Bildmarke und Dreiecksnetz, Schrittleiste mit vier Schritten
(Laptop und „Schritt n von 4“ am Handy), Katalog (katalog.js, pruefen.js), Kette (kette.js, verlauf.js) und
Ketten-Liste mit „+ Operation“, Herkunftsmarke, Verschieben, Entfernen, Reglern aus dem Katalog und Rückgängig.
In dieser Etappe sind nur Eingabe „Maße“ und die Bausteine Box, Schale, Köcher, Konsole, Leiste, Deckel, Stapelrand,
Befestigung und Beschriftung wählbar (alles über die vorhandenen Builder); Netz-Operationen und Chat erscheinen als
„später“. Vorschau, laufende Prüfung (Drucker, Wandstärke ab 1,2 mm, Bauraum, Überhang über 45°, „Nicht geprüft“),
Druckerwahl mit Vorlagen und dauerhaft gespeicherten eigenen Druckern (Abschnitt 3.6), Anordnung und Export
(STL/3MF, Teilen) müssen mit der Kette funktionieren. Die Operation Fase folgt in Etappe 3.</aufgabe>
<grenzen>Kein Framework, kein Build-Schritt, three.js r128 wie bisher, Fill the Space bleibt unverändert.
Stil, Farben, Schriften, Radien und Schatten aus style.css nicht ändern, nur ergänzen.</grenzen>
<pruefen>Testen am Laptop (1280 × 800) und am Handy (390 × 844 und 320 × 568), hell und dunkel, Konsole ohne Fehler.
Abnahme dieser Etappe: Eine Box mit Fächern, Beschriftung und Stapelrand lässt sich nur über die Kette erstellen,
ändern, rückgängig machen und als 3MF speichern; ein Maß über dem Bauraum des gewählten Druckers erscheint sofort in
der Prüfung; der gewählte Drucker ist nach dem Neuladen noch da.</pruefen>
<doku>Prompt wörtlich in prompt-log.md protokollieren, vorher/nachher-Screenshots in prompt-log-bilder/.</doku>
```
