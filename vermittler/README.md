# Vermittler für Fit the Space

Der einzige Server der App. Er nimmt den Wunschtext und die Eckdaten der Kette an, fragt einen KI-Dienst und gibt einen
Vorschlag im festen Format zurück (`antwort`, `kette`, `grenzen`, `fehlt`, `suchbegriff`). Er hält die Schlüssel der
Anbieter – die App kennt keinen. Netze, Dateinamen und der Druckername kommen nie hier an.

| Datei | Inhalt |
|---|---|
| `kern.js` | Prüfungen, Anbieter-Reihenfolge, Ausfall und Überspringen, Antwortformat, Limits (ohne Cloudflare-Abhängigkeit) |
| `worker.js` | Einstieg für Cloudflare: Katalog der App einbinden, Wächter (Durable Object) für Limits und Sperren |
| `wrangler.toml` | Einstellungen für Cloudflare (keine Schlüssel) |
| `../tests/vermittler-test.html` | Test im Browser: Teil 1 mit vorgetäuschten Anbietern, Teil 2 mit den echten |

## Anbieter (Stand 26.11.2026, Begründung in `docs/design-und-uebernahme.md`, FRAGE 12)

**Reihenfolge (Entscheidung FRAGE 12a): Workers AI → Groq.** Nur kostenlose Anbieter, keine Zahlungsdaten.

| ID | Anbieter | Modell (Standard) | Schlüssel (Secret) | Kosten |
|---|---|---|---|---|
| `workersai` | Cloudflare Workers AI | `@cf/meta/llama-3.3-70b-instruct-fp8-fast` | keiner (läuft im eigenen Cloudflare-Konto) | kostenlos bis 10.000 Neurons am Tag (≈ 35 Wünsche), danach Fehler statt Kosten |
| `groq` | Groq | `openai/gpt-oss-120b` | `GROQ_API_KEY` | kostenlose Stufe ohne Karte |
| `mistral` | Mistral | `mistral-small-latest` | `MISTRAL_API_KEY` | **nur mit Abrechnung** (sehr günstig) – nicht in der Reihenfolge |
| `gemini` | Google Gemini | `gemini-3.5-flash-lite` | `GEMINI_API_KEY` | kostenlose Stufe ist für Apps mit Nutzern in der EU **nicht erlaubt** – nur mit bezahlter Stufe in die Reihenfolge nehmen |

GitHub Models gibt es seit dem 30.07.2026 nicht mehr. Claude (Anthropic) lässt sich später als weitere Art `anthropic` in
`kern.js` ergänzen (eine Funktion in `frage()`, Eintrag in `STANDARD.anbieter`, Secret `ANTHROPIC_API_KEY`).

## Einstellungen ohne Code-Änderung

Cloudflare-Dashboard → **Workers & Pages** → `fit-the-space-github-io` → **Einstellungen** (Settings) → **Variablen und Geheimnisse**
(Variables and Secrets) → **Hinzufügen**, Typ **Text** (nicht Secret):

| Variable | Beispiel | Wirkung |
|---|---|---|
| `ANBIETER_REIHENFOLGE` | `workersai,groq` (Standard) | Reihenfolge; wer fehlt, wird nie gefragt |
| `MODELLE` | `groq=openai/gpt-oss-20b, mistral=mistral-small-latest` | Modell je Anbieter |
| `ERLAUBTE_URSPRUENGE` | `https://fit-the-space.github.io` | Nur von hier werden Anfragen angenommen (CORS). Standard enthält zusätzlich `http://localhost:8770` zum Testen |
| `LIMIT_MINUTE` / `LIMIT_TAG_ADRESSE` / `LIMIT_TAG` | `6` / `60` / `500` | Wünsche pro Minute je Adresse, pro Tag je Adresse, pro Tag gesamt |
| `SPERRE_LIMIT_MIN` / `SPERRE_FEHLER_MIN` | `15` / `3` | So lange wird ein Anbieter nach Limit bzw. Ausfall übersprungen (falscher Schlüssel: 60 min) |
| `AUSFALL_TESTEN` | `workersai=limit` | Nur zum Testen: täuscht einen Ausfall vor. Danach wieder löschen |
| `TEST_EINZELN` | `an` | Nur zum Testen: Die Testseite darf einen einzelnen Anbieter wählen. Danach wieder löschen |

Fest im Code: Wunschtext höchstens 600 Zeichen, Anfrage höchstens 8 KB, Zeitlimit insgesamt 20 s (9 s je Anbieter).

## Einrichten – Klick-Anleitung (ohne Terminal)

**Vorher:** Bei Cloudflare, GitHub und jedem Anbieter die **Zwei-Faktor-Anmeldung** einschalten (jeweils unter Konto →
Sicherheit / Security). Keine Zahlungsdaten hinterlegen, solange nur kostenlose Anbieter genutzt werden.

1. **Cloudflare-Konto:** dash.cloudflare.com → kostenlos registrieren (Plan „Free“ / Workers Free). Im Free-Plan entstehen
   keine Kosten: Ist das Tageskontingent erreicht, kommt ein Fehler, keine Rechnung.
2. **Worker aus dem Repository anlegen:** Links **Compute (Workers)** bzw. **Workers & Pages** → **Erstellen** (Create) →
   **Repository importieren** (Import a repository) → **GitHub verbinden**. Im GitHub-Fenster nur die Organisation
   `fit-the-space` und nur das Repository `fit-the-space.github.io` freigeben.
3. Einstellungen beim Import:
   - Projektname: `fit-the-space-github-io`
   - **Stammverzeichnis (Root directory): `vermittler`**
   - Build-Befehl: leer lassen · Bereitstellungsbefehl (Deploy command): `npx wrangler deploy` (Vorgabe)
   → **Speichern und bereitstellen**. Nach ein bis zwei Minuten steht oben die Adresse, z. B.
   `https://fit-the-space-github-io.<dein-name>.workers.dev`. **Diese Adresse schickst du mir** – sie ist kein Geheimnis.
4. **Groq-Schlüssel holen:** console.groq.com → anmelden → **API Keys** → **Create API Key**, Name `fit-the-space-github-io`
   → Schlüssel kopieren (er wird nur einmal gezeigt). Nirgends sonst speichern, nicht an mich schicken.
5. **Schlüssel bei Cloudflare eintragen:** Worker `fit-the-space-github-io` → **Einstellungen** → **Variablen und Geheimnisse**
   → **Hinzufügen** → Typ **Secret** → Name `GROQ_API_KEY` → Wert einfügen → **Bereitstellen** (Deploy).
   Danach die Zwischenablage leeren (z. B. ein Wort kopieren).
6. Mistral und Gemini brauchst du nicht (Entscheidung: nur kostenlose Anbieter).
7. Fertig. Ändert sich etwas im Ordner `vermittler/` oder am Katalog, stellt Cloudflare nach jedem Push automatisch neu bereit.

**Schlüssel tauschen oder sperren:** beim Anbieter den alten Schlüssel löschen, neuen anlegen und in Schritt 5 ersetzen.
Ein falscher Schlüssel fällt nicht auf die App zurück: Der Anbieter wird 60 Minuten übersprungen, die anderen antworten.

## Modellsuche bei MyMiniFactory (Prompt 73)

Der Vermittler hat eine zweite Adresse `/suche` (POST `{q, seite}`). Er fragt die Such-Schnittstelle von MyMiniFactory
(`/api/v2/search`) mit `remix=1` und `store=0` und gibt nur Modelle weiter, die kostenlos und veränderbar sind
(Lizenz „remix“ erlaubt, kein Shop-Modell). Zurück gehen nur Name, Bild, Link zur Modellseite, Urheber, Maße und zwei
Lizenzangaben (Namensnennung, gewerblich). **Keine Dateien:** Das Herunterladen braucht eine Anmeldung bei MyMiniFactory,
deshalb öffnet die App die Modellseite in einem neuen Tab.

**Schlüssel einrichten (Klick-Anleitung):**
1. myminifactory.com → anmelden → Profil → **Settings** → **Developer** → eigene Anwendung registrieren → **API Keys** →
   **Generate new API key**. Den Wert kopieren, nirgends sonst speichern, nicht an Claude schicken.
2. Cloudflare → Worker `fit-the-space-github-io` → **Einstellungen** → **Variablen und Geheimnisse** → **Hinzufügen** →
   Typ **Secret** → Name `MMF_API_KEY` → Wert einfügen → **Bereitstellen**.
3. Ohne Schlüssel antwortet `/suche` mit `nicht_eingerichtet`; die App blendet den Bereich dann aus und zeigt nur Commons.
   Lehnt MyMiniFactory den Schlüssel ab (`schluessel`, Status 401/403), ebenso.

| Variable | Standard | Wirkung |
|---|---|---|
| `SUCHE_MINUTE` / `SUCHE_TAG_ADRESSE` / `SUCHE_TAG` | `20` / `300` / `3000` | Suchen pro Minute je Adresse, pro Tag je Adresse, pro Tag gesamt (eigene Zähler, unabhängig von den Chat-Wünschen) |

Thingiverse ist nicht eingebunden: Jede Anfrage braucht dort eine Anmeldung (OAuth), und die Bedingungen verbieten,
Inhalte weiterzugeben.

## Websuche über Tavily (Prompt 80)

Dritte Adresse `/websuche` (POST `{q}`). Der Vermittler fragt die Suchmaschine Tavily (`api.tavily.com/search`,
`search_depth: advanced` = 2 Credits, seit Prompt 84: liefert viel öfter ein Vorschaubild), eingeschränkt auf MakerWorld, Printables, Thingiverse, Cults und Thangs. Zurück gehen
nur **Modellseiten** (keine Such-, Tag- oder Profilseiten) mit Plattform, Name, Urheber (falls im Titel), kurzem Text und
Vorschaubild. **Keine Dateien und keine Lizenz:** Die Suchmaschine kennt die Lizenz nicht; die App schreibt deshalb
„Lizenz dort prüfen“. MyMiniFactory ist ausgenommen, weil es über `/suche` schon mit Lizenzfilter kommt.
Die App fragt nur, wenn man auf **„Auch im Web suchen“** tippt – so reicht das kostenlose Kontingent.

**Kosten (Stand 06.12.2026):** kostenlos 1000 Credits im Monat (gründlich = 500 Suchen), **ohne Kreditkarte**. Danach liefert Tavily einen Fehler
(Status 432) statt einer Rechnung; die App zeigt dann „Die kostenlosen Websuchen für diesen Monat sind aufgebraucht“.
Ein Tageslimit gibt es nicht (Entscheidung Prompt 85): Ist das Monatskontingent leer, kommt der Hinweis, bis Tavily am
Monatsanfang wieder auffüllt. Nur 5 Websuchen pro Minute je Adresse sind erlaubt, damit ein Skript das Kontingent nicht
in kurzer Zeit leert. Wer doch ein Tageslimit will, setzt die Variablen unten.

**Schlüssel einrichten (Klick-Anleitung):**
1. app.tavily.com → mit E-Mail oder GitHub registrieren (Plan „Researcher“, kostenlos). Keine Kreditkarte eintragen
   und „Pay as you go“ **nicht** einschalten.
2. Auf der Übersicht (Overview) steht unter **API Keys** ein Schlüssel `tvly-…` (sonst **+** → Name `fit-the-space-github-io`).
   Mit dem Kopier-Symbol kopieren. Nirgends sonst speichern, nicht an Claude schicken.
3. Cloudflare → Worker `fit-the-space-github-io` → **Einstellungen** → **Variablen und Geheimnisse** → **Hinzufügen** →
   Typ **Secret** → Name `TAVILY_API_KEY` → Wert einfügen → **Bereitstellen**. Danach die Zwischenablage leeren.
4. Ohne Schlüssel antwortet `/websuche` mit `nicht_eingerichtet`; die App zeigt dann keinen Knopf „Auch im Web suchen“.

| Variable | Standard | Wirkung |
|---|---|---|
| `WEBSUCHE_MINUTE` / `WEBSUCHE_TAG_ADRESSE` / `WEBSUCHE_TAG` | `5` / unbegrenzt / unbegrenzt | Websuchen pro Minute je Adresse, pro Tag je Adresse, pro Tag gesamt (eigene Zähler). Mit `WEBSUCHE_TAG` = `16` reicht das Kontingent sicher bis Monatsende (16 × 2 × 31 = 992 Credits) |

Später auf Brave wechseln (5 $ je 1000 Suchen, 5 $ Guthaben im Monat, Kreditkarte nötig): eine zweite Funktion neben
`tavilySuchen` in `kern.js`, die dieselben Felder liefert.

## Testen

1. Für den Test die Variable `TEST_EINZELN` = `an` setzen (Schritt „Einstellungen ohne Code-Änderung“).
2. Claude öffnet `tests/vermittler-test.html` auf dem lokalen Server, trägt die Worker-Adresse ein und schickt die
   Testwünsche an jeden Anbieter einzeln.
3. Ausfall vortäuschen: `AUSFALL_TESTEN` = `workersai=limit` → der nächste Anbieter muss antworten, `workersai` erscheint
   in den nächsten 15 Minuten als „übersprungen“.
4. Danach `TEST_EINZELN` und `AUSFALL_TESTEN` wieder löschen und `ERLAUBTE_URSPRUENGE` auf `https://fit-the-space.github.io`
   setzen, sobald die Seite öffentlich ist.

## Sicherheit

- Schlüssel nur als Cloudflare-Secret; nie in Code, Repository, App, Prompt-Protokoll oder auf Screenshots. `.dev.vars` steht in `.gitignore`.
- Der Schlüssel geht nur im Kopf `Authorization` an den Anbieter (Ausnahme MyMiniFactory: dort verlangt die Schnittstelle
  ihn als Parameter `key` in der Adresse; Tavily bekommt ihn im Kopf `Authorization`; die Anfrage geht nur vom Vermittler aus, nie vom Browser); Fehlermeldungen der Anbieter werden nie weitergegeben;
  jede Antwort an den Browser wird zusätzlich nach allen Schlüsseln durchsucht.
- CORS schützt nur vor fremden Webseiten im Browser. Gegen Skripte, die den Kopf `Origin` fälschen, helfen die Limits
  pro Minute und Tag – und dass alle Anbieter kostenlos sind bzw. ein Ausgabenlimit haben.
- Protokolle (Observability) sind ausgeschaltet; Adressen werden nur im Arbeitsspeicher gezählt, nie gespeichert.
