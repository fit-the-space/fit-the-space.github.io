# Datenbank einrichten (Supabase, Frankfurt)

Alles im Browser, ohne Terminal. Bis zu Schritt 7 ist in der App nichts von der Datenbank zu sehen.

## 1. Konto und Projekt anlegen
1. Auf https://supabase.com ein Konto anlegen. Danach in den Kontoeinstellungen die Zwei-Faktor-Anmeldung einschalten: Wer in dieses Konto kommt, sieht alle Daten.
2. „New project“: Name `fit-the-space`, Plan **Free**, ein langes Datenbank-Passwort (im Passwortmanager speichern).
3. Bei der Region genau **Central EU (Frankfurt)** wählen, nicht nur „Europe“. Das lässt sich später nicht ändern.

## 2. Tabellen und Regeln anlegen
Links „SQL Editor“ öffnen, den ganzen Inhalt von `datenbank/schema.sql` einfügen und „Run“ klicken. Es muss „Success“ erscheinen.

## 3. Anmeldung einstellen („Authentication“)
1. „URL Configuration“: Site URL `https://fit-the-space.github.io/`, dieselbe Adresse auch unter „Redirect URLs“ eintragen.
2. Beim Anbieter „Email“: „Confirm email“ eingeschaltet lassen, Mindestlänge des Passworts auf **10** stellen.

## 4. Dein Administratorkonto
1. „Authentication“ → „Users“ → „Add user“: deine E-Mail und ein eigenes Passwort eintragen, „Auto Confirm User“ anhaken.
2. Im „SQL Editor“ ausführen, mit deiner E-Mail-Adresse:

```sql
update public.profile set rolle='admin'
where id=(select id from auth.users where email='DEINE-E-MAIL');
```

Alle anderen Konten sind automatisch einfache Nutzerkonten. Ändern lässt sich die Rolle nur hier, nie in der App.

## 5. Mails für neue Nutzer
Ohne eigenen Mail-Dienst schickt Supabase Mails nur an Mitglieder deines Supabase-Teams. Damit sich andere selbst registrieren können, braucht es einen Mail-Dienst, z. B. Brevo (Firma in Frankreich). Brevo verlangt eine bestätigte Absender-Adresse, für zuverlässige Zustellung eine eigene Domain.
Eintragen unter „Authentication“ → „Emails“ → „SMTP Settings“: Host `smtp-relay.brevo.com`, Port `587`, Benutzername = Brevo-Login, Passwort = SMTP-Schlüssel (nicht der API-Schlüssel).
**Erst einschalten, wenn Schritt 6 erledigt ist.**
Bis dahin: „Allow new users to sign up“ ausschalten und Testkonten wie in Schritt 4 selbst anlegen (ohne das SQL).

## 6. Datenschutz
**Bevor die Registrierung eingeschaltet wird, müssen in `datenschutz.html` eingetragen sein (Prompt 279):**
- unter „Wer ist verantwortlich?“: Name, ladungsfähige Anschrift und eine Kontaktmöglichkeit (E-Mail),
- unter „Wo liegen die Kontodaten?“: der Vertragspartner laut Supabase-Vertrag und der Mail-Dienst, der die Bestätigungs-Mails verschickt,
- unter „Mit Konto“: der Satz „Zurzeit können keine neuen Konten angelegt werden.“ kommt weg.

Seit Prompt 279 nennt die Seite auf Liobas Wunsch weder Name noch Kontakt (Studienprojekt, nur ein eigenes Admin-Konto). Art. 13 DSGVO verlangt beides auch ohne Konten, denn die App verarbeitet IP-Adressen und Chat-Texte. Das mit der Datenschutzstelle der FH klären.

Außerdem:
- Den Vertrag zur Auftragsverarbeitung (DPA) von Supabase speichern: https://supabase.com/legal/dpa. Mit dem Mail-Dienst ebenso.
- Den Text von der Datenschutzstelle der FH prüfen lassen.

## 7. Mit der App verbinden
Claude die Projekt-Adresse (`https://….supabase.co`) und den **Publishable key** (`sb_publishable_…`, unter „Settings“ → „API Keys“) geben. Beide sind öffentlich und kommen in `js/konfig.js`.
**Nie weitergeben:** den „secret key“ (`sb_secret_…`), „service_role“ und das Datenbank-Passwort.

## 8. Startteile hochladen
In der App als Administratorin anmelden → „Teile“ → „Teile hinzufügen“ → alle Dateien aus dem Ordner `datenbank/startteile` auf einmal auswählen (42 STL und `teile.json`). Der Ordner liegt nur auf deinem Rechner. Teile, die schon in der Datenbank sind, überspringt die App; nach einer Ergänzung (Prompt 126: 19 neue Teile, Prompt 127: 15 Teile für Nutprofile) also einfach wieder alle Dateien wählen.

## 9. Teile ohne Anmeldung zeigen (Prompt 238)
In `schema.sql` schon enthalten. Für die bestehende Datenbank genügt einmal im „SQL Editor“:

```sql
grant select on public.teile to anon;
alter policy "Teile lesen" on public.teile to anon, authenticated;
alter policy "fts Teile lesen" on storage.objects to anon, authenticated;
```

Damit kann jeder die Teile ansehen und laden, aber nichts ändern. Projekte und eigene Dateien bleiben privat. Wieder schließen:

```sql
revoke select on public.teile from anon;
alter policy "Teile lesen" on public.teile to authenticated;
alter policy "fts Teile lesen" on storage.objects to authenticated;
```

## Gut zu wissen
- Kostenlos sind 0,5 GB Datenbank und 1 GB Dateien. Je Konto sind 20 Projekte und 30 STL-Dateien möglich.
- Nach einer Woche ohne Nutzung pausiert Supabase das Projekt. Im Dashboard lässt es sich wieder starten; vor einer Vorführung prüfen.
- Tests: `tests/datenbank-test.html` (Zugriffsregeln), `tests/konto-mock.js` (Konto-Fenster ohne echte Datenbank).
